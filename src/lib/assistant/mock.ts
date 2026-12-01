/**
 * Example answers for building and testing the UI before the AI is connected.
 * Turned on by ASSISTANT_MOCK=1 (never in production, see isAssistantMock).
 * They use the same stream parts a real streamText run sends, so the panel
 * can't tell the difference. Every figure here is made up and says so.
 */
import { createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai";
import {
  GOV_UK_PAGES,
  UI_TOOL_NAMES,
  type AssistantAction,
  type AssistantContext,
  type AssistantSource,
  type FactsOutput,
} from "./contract";
import { recordAssistantGap } from "./access";

type MockTool = { name: string; output: unknown };
type MockAnswer = { tools: MockTool[]; text: string; after?: MockTool[] };

const EXAMPLE = "Example figures: the AI isn't connected yet.";

function facts(rows: [string, string][], note = EXAMPLE): FactsOutput {
  return { facts: rows.map(([label, value]) => ({ label, value })), note };
}
function cite(...sources: AssistantSource[]): MockTool {
  return { name: UI_TOOL_NAMES.citeSources, output: { sources } };
}
function act(...actions: AssistantAction[]): MockTool {
  return { name: UI_TOOL_NAMES.suggestActions, output: { actions } };
}
const law = (k: keyof typeof GOV_UK_PAGES): AssistantSource => ({ kind: "law", ...GOV_UK_PAGES[k] });

/** Monday and Tuesday at least two weeks away, as YYYY-MM-DD. */
function exampleDates(now = new Date()): [string, string] {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 14));
  while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
  const start = d.toISOString().slice(0, 10);
  d.setUTCDate(d.getUTCDate() + 1);
  return [start, d.toISOString().slice(0, 10)];
}

function lastUserText(messages: UIMessage[]): string {
  const last = [...messages].reverse().find((m) => m.role === "user");
  return (last?.parts ?? [])
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ")
    .trim();
}

export function pickMockAnswer(question: string, ctx: AssistantContext): MockAnswer {
  const q = question.toLowerCase();
  const [start, end] = exampleDates();

  if (/team|who.*off|colleague|someone|\bwhy is\b/.test(q)) {
    if (!ctx.canAskAboutTeam) {
      return {
        tools: [],
        text: "I can only answer questions about your own leave. The calendar shows when colleagues are away, but not why.",
        after: [act({ type: "open", label: "Open the calendar", href: "/calendar" })],
      };
    }
    return {
      tools: [{ name: "getTeamLeave", output: facts([["Off next week", "2 of 9"], ["Sam Okafor", "Annual leave, Mon–Wed"], ["Jo Bennett", "Annual leave, Fri"]]) }],
      text: "Two people on your team are off next week. Cover looks fine: no day has more than one person away.",
      after: [act({ type: "open", label: "Open the calendar", href: "/calendar" })],
    };
  }

  if (/sick|\bill\b|\bssp\b|unwell/.test(q)) {
    if (!ctx.sicknessAllowed) {
      return {
        tools: [],
        text: "Your team hasn't turned on sick pay questions here, so I can't look at sickness records. Your manager or HR can tell you what you'd be paid.",
        after: [act({ type: "ask-hr" })],
      };
    }
    return {
      tools: [
        { name: "getSicknessRecord", output: facts([["Sick days this leave year", "3"]]) },
        { name: "readPolicy", output: { found: ["6.1"] } },
        { name: "calculateSsp", output: facts([["Company full pay days left", "2 of 5"], ["SSP days", "8"], ["SSP for those days", "£197.20"]], `${EXAMPLE} Assumes a 5-day week.`) },
      ],
      text: "You'd get full pay for the first 2 days, because the policy gives 5 days a year and you've used 3. After that you'd get Statutory Sick Pay for the other 8 working days.",
      after: [cite({ kind: "policy", number: "6.1", title: "Company sick pay" }, law("ssp")), act({ type: "ask-hr" })],
    };
  }

  if (/patern|partner|father|dad/.test(q)) {
    return {
      tools: [
        { name: "getEmployment", output: facts([["Employed since", "4 Feb 2024"], ["Weeks of service", "Over 26"]]) },
        { name: "readPolicy", output: { found: ["7.3"] } },
        { name: "checkUkRules", output: { topic: "paternity" } },
      ],
      text: "You can take 1 or 2 weeks, together or as two separate weeks, in the year after the birth. You qualify for pay because you've worked here more than 26 weeks by the 15th week before the due week. Your company pays full salary for both weeks.",
      after: [
        cite({ kind: "policy", number: "7.3", title: "Enhanced family leave pay" }, law("paternity")),
        act({ type: "book-leave", label: "Request paternity leave" }, { type: "ask-hr" }),
      ],
    };
  }

  if (/matern|pregnan|baby/.test(q)) {
    return {
      tools: [{ name: "readPolicy", output: { found: ["7.1"] } }, { name: "checkUkRules", output: { topic: "maternity" } }],
      text: "You can take up to 52 weeks of maternity leave. Statutory Maternity Pay lasts up to 39 weeks if you qualify. The request form works out your pay from your due date.",
      after: [cite({ kind: "policy", number: "7.1", title: "Maternity leave" }, law("maternity")), act({ type: "book-leave", label: "Start a maternity request" })],
    };
  }

  if (/holiday|carry|lose|left|annual|balance|book/.test(q)) {
    return {
      tools: [
        { name: "getLeaveBalance", output: facts([["Remaining", "7.0 days"], ["Carry-over limit", "5.0 days"], ["Would be lost", "2.0 days"]]) },
        { name: "readPolicy", output: { found: ["4.2"] } },
        { name: "checkUkRules", output: { topic: "holiday" } },
      ],
      text: "Yes, 2 days, unless you book them. You have 7 days left and the policy lets you carry over up to 5 into next leave year.",
      after: [
        cite({ kind: "policy", number: "4.2", title: "Carrying over holiday" }, law("holiday")),
        act({ type: "book-leave", label: "Book 2 days", startDate: start, endDate: end }, { type: "ask-hr" }),
      ],
    };
  }

  return {
    tools: [{ name: "readPolicy", output: { found: [] } }],
    text: "I'm not sure. Your company's policy doesn't cover this, and I couldn't find a UK leave rule that does. HR can tell you what's allowed.",
    after: [{ name: UI_TOOL_NAMES.cannotAnswer, output: { recorded: true } }],
  };
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function mockAssistantResponse(messages: UIMessage[], ctx: AssistantContext): Promise<Response> {
  const question = lastUserText(messages);
  const answer = pickMockAnswer(question, ctx);
  if (answer.after?.some((t) => t.name === UI_TOOL_NAMES.cannotAnswer)) {
    await recordAssistantGap(ctx.organizationId, question);
  }

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      writer.write({ type: "start" });
      let n = 0;
      const runTool = async (t: MockTool) => {
        const toolCallId = `mock-${++n}`;
        writer.write({ type: "tool-input-available", toolCallId, toolName: t.name, input: {} });
        await pause(450);
        writer.write({ type: "tool-output-available", toolCallId, output: t.output });
      };

      writer.write({ type: "start-step" });
      for (const t of answer.tools) await runTool(t);
      writer.write({ type: "finish-step" });

      writer.write({ type: "start-step" });
      const id = "mock-text";
      writer.write({ type: "text-start", id });
      for (const word of answer.text.split(/(\s+)/)) {
        writer.write({ type: "text-delta", id, delta: word });
        await pause(12);
      }
      writer.write({ type: "text-end", id });
      for (const t of answer.after ?? []) await runTool(t);
      writer.write({ type: "finish-step" });
      writer.write({ type: "finish", finishReason: "stop" });
    },
  });
  return createUIMessageStreamResponse({ stream });
}
