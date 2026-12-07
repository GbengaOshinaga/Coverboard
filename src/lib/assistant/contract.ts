/**
 * Ask Coverboard: the contract between the AI side (your route and tools in
 * src/lib/assistant/agent.ts) and the screens that show its answers (the app
 * panel and Slack).
 *
 * The rule the whole design rests on: the model never writes a number. Tools
 * work numbers out with the existing calculators and return them as `facts`;
 * the app draws those as the "Your data" box. The model only writes the
 * sentences around them.
 *
 * Nothing here imports server code, so the browser can use it too.
 * See docs/internal/ask-coverboard-contract.md for the full write-up.
 */

/** One line of the "Your data" box, e.g. { label: "Remaining", value: "7.0 days" }. */
export type AssistantFact = { label: string; value: string };

/**
 * Any tool can return `facts` in its output and the app will draw them. Other
 * fields in the output are ignored by the UI, so a tool can return raw data
 * for the model alongside.
 */
export type FactsOutput = { facts: AssistantFact[]; note?: string };

/** Where a fact came from. Server code builds these; never take a URL from the model. */
export type AssistantSource =
  | { kind: "policy"; number: string; title: string }
  | { kind: "law"; title: string; url: string };

/**
 * A button under the answer. None of them act on their own: booking opens the
 * normal request form with fields filled in, and the person still submits.
 */
export type AssistantAction =
  | {
      type: "book-leave";
      label: string;
      leaveTypeId?: string;
      /** YYYY-MM-DD */
      startDate?: string;
      /** YYYY-MM-DD */
      endDate?: string;
    }
  | { type: "ask-hr" }
  | { type: "open"; label: string; href: string };

/**
 * Tools whose results the UI draws in a special way, by name. Define tools
 * with these names (any inputs you like) and return these outputs.
 *
 * - citeSources: the source chips. Resolve section numbers and GOV.UK pages
 *   on the server (see GOV_UK_PAGES) so links are never made up.
 * - suggestActions: the buttons under the answer.
 * - cannotAnswer: marks the answer as "not sure", which styles it and offers
 *   Ask HR. Call recordAssistantGap() from it so admins see the question.
 */
export const UI_TOOL_NAMES = {
  citeSources: "citeSources",
  suggestActions: "suggestActions",
  cannotAnswer: "cannotAnswer",
} as const;

export type CiteSourcesOutput = { sources: AssistantSource[] };
export type SuggestActionsOutput = { actions: AssistantAction[] };
export type CannotAnswerOutput = { recorded: boolean };

/**
 * The step line shown while a tool runs ("Checking your balance…"). A tool's
 * own `title` wins; then this list; then the tool name made readable. Add your
 * tools here as you build them.
 */
export const TOOL_STEP_LABELS: Record<string, string> = {
  getLeaveBalance: "Checking your balance",
  getLeaveHistory: "Checking your leave record",
  getSicknessRecord: "Checking your sickness record",
  getEmployment: "Checking your start date and hours",
  getTeamLeave: "Checking your team's leave",
  calculateSsp: "Working out Statutory Sick Pay",
  calculateFamilyPay: "Working out statutory family pay",
  readPolicy: "Reading company policy",
  checkUkRules: "Checking UK leave rules",
  citeSources: "Adding sources",
  suggestActions: "Adding next steps",
  cannotAnswer: "Checking who can help",
};

/** GOV.UK pages the assistant may link to, so URLs never come from the model. */
export const GOV_UK_PAGES = {
  holiday: { title: "GOV.UK: Holiday entitlement", url: "https://www.gov.uk/holiday-entitlement-rights" },
  ssp: { title: "GOV.UK: Statutory Sick Pay", url: "https://www.gov.uk/statutory-sick-pay" },
  maternity: { title: "GOV.UK: Maternity pay and leave", url: "https://www.gov.uk/maternity-pay-leave" },
  paternity: { title: "GOV.UK: Paternity pay and leave", url: "https://www.gov.uk/paternity-pay-leave" },
  adoption: { title: "GOV.UK: Adoption pay and leave", url: "https://www.gov.uk/adoption-pay-leave" },
  sharedParental: { title: "GOV.UK: Shared Parental Leave and Pay", url: "https://www.gov.uk/shared-parental-leave-and-pay" },
  parentalUnpaid: { title: "GOV.UK: Unpaid parental leave", url: "https://www.gov.uk/parental-leave" },
  neonatal: { title: "GOV.UK: Neonatal care leave and pay", url: "https://www.gov.uk/neonatal-care-pay-leave" },
  bereavement: { title: "GOV.UK: Parental bereavement leave", url: "https://www.gov.uk/parental-bereavement-pay-leave" },
  dependants: { title: "GOV.UK: Time off for dependants", url: "https://www.gov.uk/time-off-for-dependants" },
  carers: { title: "GOV.UK: Carer's leave", url: "https://www.gov.uk/carers-leave" },
} as const;
export type GovUkPageKey = keyof typeof GOV_UK_PAGES;

/** Questions offered before anyone types, in the app and in Slack. */
export type SuggestedQuestion = {
  id: string;
  text: string;
  /** Only offered when the team lets the assistant read sickness records. */
  needsSickness?: boolean;
  /** Only offered to managers and admins who can ask about their team. */
  teamOnly?: boolean;
};

export const SUGGESTED_QUESTIONS: SuggestedQuestion[] = [
  { id: "carry", text: "Will I lose any holiday at the end of the leave year?" },
  { id: "sick", text: "What would I be paid if I'm off sick for 2 weeks?", needsSickness: true },
  { id: "paternity", text: "How much paternity leave and pay can I get?" },
  { id: "maternity", text: "How does maternity leave and pay work here?" },
  { id: "team", text: "Who on my team is off next week?", teamOnly: true },
];

export function suggestedQuestionsFor(opts: {
  sicknessAllowed: boolean;
  canAskAboutTeam: boolean;
}): SuggestedQuestion[] {
  return SUGGESTED_QUESTIONS.filter(
    (q) => (!q.needsSickness || opts.sicknessAllowed) && (!q.teamOnly || opts.canAskAboutTeam)
  );
}

/** Who and what the AI side is answering for. Built on the server only. */
export type AssistantContext = {
  organizationId: string;
  organizationName: string;
  userId: string;
  userName: string;
  role: "ADMIN" | "MANAGER" | "MEMBER";
  /** Managers and admins, when the team allows it. Staff: always false. */
  canAskAboutTeam: boolean;
  /** Whether sickness records may be read (team setting, off by default). */
  sicknessAllowed: boolean;
  /** The plan, so tools can leave out pay the plan doesn't include. */
  plan: string;
  surface: "app" | "slack";
  /** Set when an admin is previewing as this person from Settings. */
  previewBy?: { userId: string; name: string };
};

/** Limits on what the browser may send, checked by the route. */
export const ASSISTANT_LIMITS = {
  /** Characters in one question. */
  questionChars: 1000,
  /** Messages of history sent with each question. */
  historyMessages: 20,
} as const;

// ─── Reading an answer out of message parts ─────────────────────────────

/** A step line: what the assistant checked, and whether it's finished. */
export type AssistantStep = { id: string; label: string; state: "running" | "done" | "error" };

/** One answer, as the app panel and Slack both draw it. */
export type AssistantAnswerView = {
  text: string;
  steps: AssistantStep[];
  facts: FactsOutput[];
  sources: AssistantSource[];
  actions: AssistantAction[];
  /** The assistant said it couldn't answer (cannotAnswer was called). */
  unsure: boolean;
};

/** The bits of a UI message part we read. Kept loose so any tool set fits. */
type PartLike = {
  type: string;
  text?: string;
  toolName?: string;
  toolCallId?: string;
  title?: string;
  state?: string;
  output?: unknown;
};

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isFact(v: unknown): v is AssistantFact {
  return isObject(v) && typeof v.label === "string" && typeof v.value === "string";
}

export function isFactsOutput(v: unknown): v is FactsOutput {
  return isObject(v) && Array.isArray(v.facts) && v.facts.length > 0 && v.facts.every(isFact);
}

const YMD = /^\d{4}-\d{2}-\d{2}$/;

export function isAssistantSource(v: unknown): v is AssistantSource {
  if (!isObject(v)) return false;
  if (v.kind === "policy") return typeof v.number === "string" && typeof v.title === "string";
  if (v.kind === "law") {
    return typeof v.title === "string" && typeof v.url === "string" && v.url.startsWith("https://www.gov.uk/");
  }
  return false;
}

export function isAssistantAction(v: unknown): v is AssistantAction {
  if (!isObject(v)) return false;
  if (v.type === "ask-hr") return true;
  if (v.type === "open") {
    // Only links inside Coverboard.
    return typeof v.label === "string" && typeof v.href === "string" && v.href.startsWith("/") && !v.href.startsWith("//");
  }
  if (v.type === "book-leave") {
    return (
      typeof v.label === "string" &&
      (v.leaveTypeId === undefined || typeof v.leaveTypeId === "string") &&
      (v.startDate === undefined || (typeof v.startDate === "string" && YMD.test(v.startDate))) &&
      (v.endDate === undefined || (typeof v.endDate === "string" && YMD.test(v.endDate)))
    );
  }
  return false;
}

/** "getLeaveBalance" → "Get leave balance" */
function readableToolName(name: string): string {
  const words = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function toolStepLabel(toolName: string, title?: string): string {
  return title || TOOL_STEP_LABELS[toolName] || readableToolName(toolName);
}

function toolNameOf(part: PartLike): string | null {
  if (part.type === "dynamic-tool") return part.toolName ?? null;
  if (part.type.startsWith("tool-")) return part.type.slice(5);
  return null;
}

/**
 * Read an assistant message's parts into one answer. Text from every step is
 * joined; outputs are checked at run time, so a malformed tool result is
 * skipped rather than drawn.
 */
export function answerFromParts(parts: readonly PartLike[]): AssistantAnswerView {
  const view: AssistantAnswerView = { text: "", steps: [], facts: [], sources: [], actions: [], unsure: false };
  const texts: string[] = [];

  for (const part of parts) {
    if (part.type === "text") {
      if (part.text?.trim()) texts.push(part.text.trim());
      continue;
    }
    const name = toolNameOf(part);
    if (!name) continue;

    const state =
      part.state === "output-available" ? "done" : part.state === "output-error" || part.state === "output-denied" ? "error" : "running";
    view.steps.push({ id: part.toolCallId ?? `${name}-${view.steps.length}`, label: toolStepLabel(name, part.title), state });
    if (state !== "done") continue;

    const out = part.output;
    if (name === UI_TOOL_NAMES.citeSources && isObject(out) && Array.isArray(out.sources)) {
      for (const s of out.sources) {
        if (!isAssistantSource(s)) continue;
        const dup = view.sources.some((x) =>
          x.kind === "policy" && s.kind === "policy" ? x.number === s.number : x.kind === "law" && s.kind === "law" && x.url === s.url
        );
        if (!dup) view.sources.push(s);
      }
    } else if (name === UI_TOOL_NAMES.suggestActions && isObject(out) && Array.isArray(out.actions)) {
      for (const a of out.actions) if (isAssistantAction(a)) view.actions.push(a);
    } else if (name === UI_TOOL_NAMES.cannotAnswer) {
      view.unsure = true;
    } else if (isFactsOutput(out)) {
      view.facts.push({ facts: out.facts, note: typeof out.note === "string" ? out.note : undefined });
    }
  }

  view.text = texts.join("\n\n");
  // Ask HR is always offered when it couldn't answer, even if no action was suggested.
  if (view.unsure && !view.actions.some((a) => a.type === "ask-hr")) view.actions.push({ type: "ask-hr" });
  return view;
}

// ─── Links ──────────────────────────────────────────────────────────────

/** The request form with fields filled in from a book-leave action. */
export function bookLeaveHref(action: Extract<AssistantAction, { type: "book-leave" }>): string {
  const q = new URLSearchParams({ from: "assistant" });
  if (action.leaveTypeId) q.set("leaveType", action.leaveTypeId);
  if (action.startDate) q.set("start", action.startDate);
  if (action.endDate) q.set("end", action.endDate);
  return `/requests/new?${q.toString()}`;
}

/** Any app page with the panel open and a question asked, e.g. from Slack. */
export const ASK_QUERY_PARAM = "ask";
export function askHref(question: string, path = "/my-time-off"): string {
  return `${path}?${ASK_QUERY_PARAM}=${encodeURIComponent(question.slice(0, ASSISTANT_LIMITS.questionChars))}`;
}

/** "Policy §4.2 Carrying over holiday" */
export function sourceLabel(s: AssistantSource): string {
  return s.kind === "policy" ? `Policy §${s.number} ${s.title}` : s.title;
}

/** The current month's usage key, "YYYY-MM" in UTC. */
export function usageMonth(d: Date = new Date()): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
