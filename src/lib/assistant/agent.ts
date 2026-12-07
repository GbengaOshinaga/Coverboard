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
import { createUIMessageStreamResponse, streamText, toUIMessageStream } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { buildInstructions } from "./instructions";

function lastUserText(messages: UIMessage[]): string {
  const last = [...messages].reverse().find((m) => m.role === "user");
  return (last?.parts ?? [])
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ")
    .trim();
}

const ollama = createOpenAICompatible({
  name: "ollama",
  baseURL: "http://127.0.0.1:11434/v1",
});

export async function handleAssistantChat(input: {
  messages: UIMessage[];
  context: AssistantContext;
}): Promise<Response> {
  const { messages, context } = input;
  const text = lastUserText(messages);

  const result = streamText({
    model: ollama("gemma4:e2b"),
    instructions: buildInstructions(context, new Date().toISOString()),
    prompt: text,
  });
  
  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}
