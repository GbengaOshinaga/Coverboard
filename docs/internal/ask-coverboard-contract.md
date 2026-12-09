# Ask Coverboard: how the UI and the AI side fit together

The UI is built. The AI side goes in one file: `src/lib/assistant/agent.ts`.
Until it's built, run `ASSISTANT_MOCK=1 npm run dev` to see example answers
(`src/lib/assistant/mock.ts`). Example answers only run locally, never on a
preview or in production.

The whole feature is off unless `ASSISTANT_ENABLED=1` (`src/lib/assistant/flag.ts`):
no panel, no Settings card or page, and the API answers 404. `ASSISTANT_MOCK=1`
turns it on too, but only locally. To work on `agent.ts` with the real
model, set `ASSISTANT_ENABLED=1` in `.env.local`.

## The one rule

The model never writes a number. Tools work numbers out with the existing
calculators (`getUserLeaveBalances`, `computeSspForSpell`, the SMP/SPP code)
and return them as `facts`. The app draws them in the "Your data" box. The
model only writes the sentences around them.

## What's already done before your code runs

`src/app/api/assistant/chat/route.ts` checks, in order:

1. Signed in, and the plan includes it (`PLAN_ASSISTANT_QUESTIONS` in `plans.ts`).
2. The team turned it on, unless an admin is previewing from Settings.
3. The conversation is valid UI messages (`safeValidateUIMessages`), trimmed to
   the last 20, with a question of at most 1,000 characters.
4. Preview: only admins, only someone on their own team.
5. The monthly limit, counted before your code runs.

Then it calls `handleAssistantChat({ messages, context })`. `context`
(`AssistantContext` in `contract.ts`) says who the answer is about, their role,
`canAskAboutTeam`, `sicknessAllowed` and the plan. **Your tools must respect
these**: never read sickness records when `sicknessAllowed` is false, never
look at anyone else when `canAskAboutTeam` is false, and leave out pay the plan
doesn't include (`withoutGatedPay` in `plan-gate.ts`). The UI hides
suggestions, but only your tools can actually enforce it.

## Return a UI message stream

```ts
const result = streamText({ model, instructions, messages: await convertToModelMessages(messages), tools, stopWhen });
return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
```

## What the panel draws (`src/lib/assistant/contract.ts`)

| Tool output | Drawn as |
| --- | --- |
| Any tool returning `{ facts: [{ label, value }], note? }` | The "Your data" box. Other fields are ignored, so return raw data for the model alongside. |
| A tool named `citeSources` returning `{ sources }` | Source chips. Policy: `{ kind: "policy", number, title }` from `AssistantPolicySection`. Law: `{ kind: "law", ...GOV_UK_PAGES.ssp }`. Links must start `https://www.gov.uk/` or they're dropped. |
| A tool named `suggestActions` returning `{ actions }` | Buttons: `book-leave` (opens the request form filled in), `open` (an in-app path), `ask-hr`. |
| A tool named `cannotAnswer` | Amber "not sure" answer with Ask HR. Call `recordAssistantGap(orgId, question)` in it. |
| Text | The answer, as markdown (paragraphs, lists, bold only). |

Step lines ("Checking your balance…") come from the tool's `title`, then
`TOOL_STEP_LABELS`, then the tool name. Add your tool names there.

`answerFromParts(message.parts)` turns a finished message into the same
`AssistantAnswerView` the panel and Slack use. Malformed outputs are skipped,
not drawn.

## Slack

`src/lib/slack-assistant.ts` builds the blocks. You wire up the events:

- Answer with `generateText` (or collect the stream), turn the parts into a
  view with `answerFromParts`, then post `buildAssistantAnswerBlocks(view, { appUrl: getAppBaseUrl(), question, messageId })`
  in the DM or assistant thread. Use `assistantAnswerFallbackText(view)` as `text`.
- On an `@mention` in a channel, post `buildAssistantChannelReply` with
  `chat.postEphemeral`. Never post an answer as a normal channel message.
- `assistantSuggestedPrompts` → `assistant.threads.setSuggestedPrompts`;
  `assistantStatusText` → `assistant.threads.setStatus`.
- Build the `AssistantContext` with `surface: "slack"` and the same checks as
  the chat route (enabled, plan, `countAssistantQuestion`).
- Ask HR and the thumbs buttons are already handled in
  `src/app/api/slack/interactions/route.ts`.

## Data kept

- `AssistantUsage`: question count per team per month.
- `AssistantGap`: questions it couldn't answer, with no user. Kept 90 days.
- `AssistantFeedback`: message id and rating only.
- Conversations are not stored. If you add that for evals, it holds personal
  (and maybe health) data, so it needs a retention period and a privacy
  policy update first.

## Before launch (not code)

- Name the model provider as a sub-processor in the privacy policy, with where
  it processes data.
- A DPIA for sickness questions (`assistantSicknessEnabled`).
- Set the real limits in `PLAN_ASSISTANT_QUESTIONS` once the cost per question is known.
