import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SLACK_ASSISTANT_ACTIONS,
  answerTextFromBlocks,
  askHrButtonValue,
  assistantStatusText,
  assistantSuggestedPrompts,
  buildAssistantAnswerBlocks,
  buildAssistantChannelReply,
  markdownToMrkdwn,
  questionFromAskHrValue,
} from "./slack-assistant";
import type { AssistantAnswerView } from "./assistant/contract";

const answer: AssistantAnswerView = {
  text: "Yes, **2 days** <unless> you book them.",
  steps: [],
  facts: [{ facts: [{ label: "Remaining", value: "7.0 days" }], note: "As of today" }],
  sources: [
    { kind: "policy", number: "4.2", title: "Carrying over holiday" },
    { kind: "law", title: "GOV.UK: Holiday entitlement", url: "https://www.gov.uk/holiday-entitlement-rights" },
  ],
  actions: [{ type: "book-leave", label: "Book 2 days", startDate: "2026-12-28", endDate: "2026-12-29" }, { type: "ask-hr" }],
  unsure: false,
};

test("answer blocks carry the text, data, sources and buttons", () => {
  const blocks = buildAssistantAnswerBlocks(answer, { appUrl: "https://app.test", question: "Will I lose holiday?", messageId: "m1" });
  const json = JSON.stringify(blocks);
  assert.match(json, /Yes, \*2 days\* &lt;unless&gt;/);
  assert.match(json, /\*Remaining\*\\n7.0 days/);
  assert.match(json, /Policy §4.2 Carrying over holiday/);
  assert.match(json, /<https:\/\/www.gov.uk\/holiday-entitlement-rights\|GOV.UK: Holiday entitlement>/);
  assert.match(json, /https:\/\/app.test\/requests\/new\?from=assistant&start=2026-12-28&end=2026-12-29/);
  assert.match(json, /https:\/\/app.test\/my-time-off\?ask=Will%20I%20lose%20holiday%3F/);
  const actions = blocks.find((b) => b.type === "actions");
  const ids = (actions as { elements: { action_id: string }[] }).elements.map((e) => e.action_id);
  assert.ok(ids.includes(SLACK_ASSISTANT_ACTIONS.askHr));
  assert.ok(ids.includes(SLACK_ASSISTANT_ACTIONS.feedbackUp) && ids.includes(SLACK_ASSISTANT_ACTIONS.feedbackDown));
  assert.equal(new Set(ids).size, ids.length, "action ids are unique within the block");
});

test("Ask HR only shows when offered or unsure", () => {
  const plain = buildAssistantAnswerBlocks({ ...answer, actions: [] }, { appUrl: "", question: "q", messageId: "m" });
  assert.doesNotMatch(JSON.stringify(plain), new RegExp(SLACK_ASSISTANT_ACTIONS.askHr));
  const unsure = buildAssistantAnswerBlocks({ ...answer, actions: [], unsure: true }, { appUrl: "", question: "q", messageId: "m" });
  assert.match(JSON.stringify(unsure), new RegExp(SLACK_ASSISTANT_ACTIONS.askHr));
});

test("the Ask HR button carries the question and the answer can be read back", () => {
  const long = "x".repeat(5000);
  const value = askHrButtonValue(long);
  assert.ok(value.length <= 2000);
  assert.ok(questionFromAskHrValue(value)!.startsWith("xxx"));
  assert.equal(questionFromAskHrValue("not json"), null);
  const blocks = buildAssistantAnswerBlocks(answer, { appUrl: "", question: "q", messageId: "m" });
  assert.equal(answerTextFromBlocks(blocks), "Yes, *2 days* <unless> you book them.");
});

test("channel replies link to the DM and say only the person sees them", () => {
  const blocks = buildAssistantChannelReply({ text: "Check your DMs.", question: "q", appUrl: "https://app.test", teamId: "T1", appId: "A1" });
  const json = JSON.stringify(blocks);
  assert.match(json, /slack:\/\/app\?team=T1&id=A1&tab=messages/);
  assert.match(json, /Only you can see this/);
});

test("markdown becomes Slack mrkdwn", () => {
  assert.equal(markdownToMrkdwn("- one\n- **two**"), "• one\n• *two*");
});

test("prompts and status lines for Slack's assistant panel", () => {
  const prompts = assistantSuggestedPrompts({ sicknessAllowed: false, canAskAboutTeam: false });
  assert.ok(prompts.length > 0 && prompts.length <= 4);
  assert.ok(prompts.every((p) => p.title.length <= 75));
  assert.equal(
    assistantStatusText({ ...answer, steps: [{ id: "1", label: "Checking your balance", state: "running" }] }),
    "is checking your balance…"
  );
  assert.equal(assistantStatusText({ ...answer, steps: [] }), "is thinking…");
});
