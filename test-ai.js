// import ollama from "ollama";
// import readline from "node:readline/promises";
// import { stdin, stdout } from "node:process";

// async function main() {
//   const rl = readline.createInterface({ input: stdin, output: stdout });
//   const question = await rl.question("Ask Coverboard: ");
//   const stream = await ollama.chat({
//     model: "gemma4:e2b",
//     messages: [
//       { role: "system", content: "You are a helpful assistant called Ask Coverboard. You answer questions about the app, how to use it, the company and leave policies and a staff's own time off.." },
//       { role: "user", content: question },
//     ],
//     stream: true,
//   });

//   for await (const chunk of stream) {
//     process.stdout.write(chunk.message.content);
//   }
// }

// main().catch(console.error);

import { streamText } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";

const ollama = createOpenAICompatible({
  name: "ollama",
  baseURL: "http://127.0.0.1:11434/v1",
});

async function main() {
  const rl = readline.createInterface({ input: stdin, output: stdout });
  const question = await rl.question("Ask Coverboard: ");
  rl.close();

  const result = streamText({
    model: ollama("gemma4:e2b"),
    instructions:
      "You are a helpful assistant called Ask Coverboard. You answer questions about the app, how to use it, the company and leave policies and a staff's own time off.",
    prompt: question,
  });

  for await (const text of result.textStream) {
    process.stdout.write(text);
  }
  process.stdout.write("\n");
}

main().catch(console.error);