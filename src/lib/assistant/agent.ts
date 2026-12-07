/**
 * YOUR FILE: the AI side of Ask Coverboard.
 *
 * The route at src/app/api/assistant/chat/route.ts has already checked the
 * session, that the team turned the assistant on, the plan, the monthly
 * limit and the message size. It calls this with the conversation and who
 * is asking. Return a UI message stream response, for example:
 *
 *   const result = streamText({ model, instructions, messages: await convertToModelMessages(messages), tools, stopWhen });
 *   return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
 *
 * To have the app draw your results, follow src/lib/assistant/contract.ts:
 * - data tools return { facts: [{ label, value }] } (the "Your data" box)
 * - citeSources returns { sources } (the chips)
 * - suggestActions returns { actions } (the buttons)
 * - cannotAnswer marks the answer "not sure"; call recordAssistantGap() in it
 *
 * Until this is built, set ASSISTANT_MOCK=1 in .env.local to see example
 * answers from src/lib/assistant/mock.ts.
 */
import type { UIMessage } from "ai";
import type { AssistantContext } from "./contract";

export async function handleAssistantChat(input: {
  messages: UIMessage[];
  context: AssistantContext;
}): Promise<Response> {
  void input;
  return Response.json(
    { error: "Ask Coverboard isn't connected yet. Set ASSISTANT_MOCK=1 to try example answers." },
    { status: 501 }
  );
}
