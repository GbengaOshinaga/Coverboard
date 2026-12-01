/**
 * Ask Coverboard in Slack: Block Kit for answers, built from the same
 * AssistantAnswerView as the app panel (answerFromParts in contract.ts), so
 * both show the same answer, numbers, sources and buttons.
 *
 * Answers carry personal data, so they belong in a DM, Slack's assistant
 * panel or an ephemeral reply, never a normal channel message.
 */
import type { KnownBlock } from "@slack/web-api";
import {
  ASSISTANT_LIMITS,
  askHref,
  bookLeaveHref,
  sourceLabel,
  suggestedQuestionsFor,
  type AssistantAnswerView,
} from "@/lib/assistant/contract";

/** Block action ids handled in src/app/api/slack/interactions/route.ts. */
export const SLACK_ASSISTANT_ACTIONS = {
  askHr: "assistant_ask_hr",
  feedbackUp: "assistant_feedback_up",
  feedbackDown: "assistant_feedback_down",
  /** URL buttons still send an action; these are acknowledged and ignored. */
  link: "assistant_link",
} as const;

/** Slack's limits: section text 3000, field 2000, button value 2000, 10 fields. */
const SECTION_CHARS = 3000;
const BUTTON_VALUE_CHARS = 2000;
const MAX_FIELDS = 10;

/** Escape text for mrkdwn: Slack only needs &, < and >. */
export function slackEscape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** The model's markdown to Slack mrkdwn: **bold** → *bold*, bullets kept. */
export function markdownToMrkdwn(md: string): string {
  return slackEscape(md)
    .replace(/\*\*(.+?)\*\*/g, "*$1*")
    .replace(/__(.+?)__/g, "_$1_")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/^#{1,6}\s+(.+)$/gm, "*$1*");
}

function clip(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

/** Value for the Ask HR button: the question, so the click can send it on. */
export function askHrButtonValue(question: string): string {
  return JSON.stringify({
    q: clip(
      question,
      Math.min(ASSISTANT_LIMITS.questionChars, BUTTON_VALUE_CHARS - 20),
    ),
  });
}

export function questionFromAskHrValue(value: string): string | null {
  try {
    const parsed = JSON.parse(value) as { q?: unknown };
    return typeof parsed.q === "string" && parsed.q.trim() ? parsed.q : null;
  } catch {
    return null;
  }
}

export function buildAssistantAnswerBlocks(
  answer: AssistantAnswerView,
  opts: {
    /** Coverboard's base URL, e.g. getAppBaseUrl(). */
    appUrl: string;
    /** The question it answers, for Ask HR and Open in Coverboard. */
    question: string;
    /** Your id for this answer, sent back with thumbs up or down. */
    messageId: string;
  },
): KnownBlock[] {
  const blocks: KnownBlock[] = [];
  const text =
    answer.text.trim() || (answer.unsure ? "I'm not sure about that one." : "");
  if (text) {
    blocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: clip(markdownToMrkdwn(text), SECTION_CHARS),
      },
    });
  }

  for (const f of answer.facts) {
    blocks.push({
      type: "section",
      fields: f.facts.slice(0, MAX_FIELDS).map((row) => ({
        type: "mrkdwn" as const,
        text: `*${slackEscape(row.label)}*\n${slackEscape(row.value)}`,
      })),
    });
    if (f.note)
      blocks.push({
        type: "context",
        elements: [{ type: "mrkdwn", text: slackEscape(f.note) }],
      });
  }

  const sources = answer.sources.map((s) =>
    s.kind === "law"
      ? `<${s.url}|${slackEscape(s.title)}>`
      : slackEscape(sourceLabel(s)),
  );
  blocks.push({
    type: "context",
    elements: [
      {
        type: "mrkdwn",
        text: [...sources, "Guidance only, not legal advice"].join(" · "),
      },
    ],
  });

  const buttons: Extract<KnownBlock, { type: "actions" }>["elements"] = [];
  answer.actions.forEach((a, i) => {
    if (a.type === "ask-hr") return;
    const href = a.type === "book-leave" ? bookLeaveHref(a) : a.href;
    buttons.push({
      type: "button",
      action_id: `${SLACK_ASSISTANT_ACTIONS.link}_${i}`,
      text: { type: "plain_text", text: clip(a.label, 75) },
      url: `${opts.appUrl}${href}`,
      ...(i === 0 ? { style: "primary" as const } : {}),
    });
  });
  buttons.push({
    type: "button",
    action_id: `${SLACK_ASSISTANT_ACTIONS.link}_open`,
    text: { type: "plain_text", text: "Open in Coverboard" },
    url: `${opts.appUrl}${askHref(opts.question)}`,
  });
  if (answer.unsure || answer.actions.some((a) => a.type === "ask-hr")) {
    buttons.push({
      type: "button",
      action_id: SLACK_ASSISTANT_ACTIONS.askHr,
      text: { type: "plain_text", text: "Ask HR" },
      value: askHrButtonValue(opts.question),
    });
  }
  buttons.push(
    {
      type: "button",
      action_id: SLACK_ASSISTANT_ACTIONS.feedbackUp,
      text: { type: "plain_text", text: ":thumbsup:", emoji: true },
      value: clip(opts.messageId, 200),
    },
    {
      type: "button",
      action_id: SLACK_ASSISTANT_ACTIONS.feedbackDown,
      text: { type: "plain_text", text: ":thumbsdown:", emoji: true },
      value: clip(opts.messageId, 200),
    },
  );
  blocks.push({ type: "actions", elements: buttons });
  return blocks;
}

/** Plain text for notifications and screen readers (Slack's `text` field). */
export function assistantAnswerFallbackText(
  answer: AssistantAnswerView,
): string {
  return clip(
    answer.text.trim() || "Ask Coverboard answered your question.",
    SECTION_CHARS,
  );
}

/**
 * The reply to an @mention in a channel. Post it with chat.postEphemeral so
 * only the person sees it, and keep it short: the full answer goes in a DM.
 */
export function buildAssistantChannelReply(opts: {
  /** A one or two sentence answer, or a line saying it's in their DMs. */
  text: string;
  question: string;
  appUrl: string;
  /** From the event payload: team id and the app's id, for the DM link. */
  teamId: string;
  appId: string;
}): KnownBlock[] {
  return [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: clip(markdownToMrkdwn(opts.text), SECTION_CHARS),
      },
    },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: "Only you can see this. Questions about your leave work best in a direct message.",
        },
      ],
    },
    {
      type: "actions",
      elements: [
        {
          type: "button",
          action_id: `${SLACK_ASSISTANT_ACTIONS.link}_dm`,
          style: "primary",
          text: { type: "plain_text", text: "Continue in DM" },
          url: `slack://app?team=${encodeURIComponent(opts.teamId)}&id=${encodeURIComponent(opts.appId)}&tab=messages`,
        },
        {
          type: "button",
          action_id: `${SLACK_ASSISTANT_ACTIONS.link}_open`,
          text: { type: "plain_text", text: "Open in Coverboard" },
          url: `${opts.appUrl}${askHref(opts.question)}`,
        },
      ],
    },
  ];
}

/** For assistant.threads.setSuggestedPrompts (Slack shows up to 4). */
export function assistantSuggestedPrompts(opts: {
  sicknessAllowed: boolean;
  canAskAboutTeam: boolean;
}): { title: string; message: string }[] {
  return suggestedQuestionsFor(opts)
    .slice(0, 4)
    .map((q) => ({ title: clip(q.text, 75), message: q.text }));
}

/**
 * For assistant.threads.setStatus while an answer is being worked out, e.g.
 * "is checking your balance…". Slack puts the app's name in front.
 */
export function assistantStatusText(answer: AssistantAnswerView): string {
  const running = [...answer.steps]
    .reverse()
    .find((s) => s.state === "running");
  if (!running) return "is thinking…";
  return `is ${running.label.charAt(0).toLowerCase()}${running.label.slice(1)}…`;
}

/** The answer text from the message the Ask HR button was on. */
export function answerTextFromBlocks(blocks: unknown): string {
  if (!Array.isArray(blocks)) return "";
  for (const b of blocks) {
    const block = b as { type?: string; text?: { text?: unknown } };
    if (block.type === "section" && typeof block.text?.text === "string") {
      return block.text.text
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&");
    }
  }
  return "";
}
