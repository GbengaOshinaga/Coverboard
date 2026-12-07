"use client";

import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { Check, ExternalLink, Loader2, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { bookLeaveHref, sourceLabel, type AssistantAnswerView, type AssistantStep } from "@/lib/assistant/contract";

/** Keyboard focus ring, matching the shared Button. */
export const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2";

/** Each piece of an answer fades up as it arrives; off with reduced motion. */
export const ANSWER_IN = "motion-safe:animate-answer-in";

/** What the assistant checked, one line per tool. */
export function AnswerSteps({ steps }: { steps: AssistantStep[] }) {
  if (steps.length === 0) return null;
  return (
    <ul className="space-y-0.5 text-xs text-stone" aria-label="What Ask Coverboard checked">
      {steps.map((s) => (
        <li key={s.id} className={cn("flex items-center gap-1.5", ANSWER_IN)}>
          {s.state === "running" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-stone" aria-hidden />
          ) : s.state === "done" ? (
            <Check className="h-3.5 w-3.5 text-available" aria-hidden />
          ) : (
            <X className="h-3.5 w-3.5 text-short" aria-hidden />
          )}
          <span>
            {s.label}
            {s.state === "running" ? "…" : s.state === "error" ? " (didn't work)" : ""}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Model text: paragraphs, lists and emphasis only. No links or headings from the model. */
function AnswerText({ text }: { text: string }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed text-ink [&_li]:ml-4 [&_ol]:list-decimal [&_ul]:list-disc">
      <ReactMarkdown allowedElements={["p", "ul", "ol", "li", "strong", "em"]} unwrapDisallowed>
        {text}
      </ReactMarkdown>
    </div>
  );
}

/** 44px to tap on phones (the panel is full screen there), 28px on desktop. */
const THUMB = cn(
  "inline-flex h-11 w-11 items-center justify-center rounded text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 md:h-7 md:w-7",
  FOCUS_RING
);

export function AnswerCard({
  answer,
  streaming,
  rating,
  onRate,
  onAskHr,
  onNavigate,
}: {
  answer: AssistantAnswerView;
  streaming: boolean;
  rating: "UP" | "DOWN" | null;
  onRate: (rating: "UP" | "DOWN" | null) => void;
  onAskHr: () => void;
  /** Called when a button leaves the panel, so phones can close it. */
  onNavigate: () => void;
}) {
  const hasBody = answer.text || answer.facts.length > 0;
  if (!hasBody && !streaming) return null;

  return (
    <div
      className={cn(
        "space-y-3 rounded-lg border p-3",
        answer.unsure ? "border-rest/25 bg-rest-wash" : "border-line bg-paper"
      )}
    >
      {answer.text ? <AnswerText text={answer.text} /> : streaming && <p className="text-sm text-stone">Thinking…</p>}

      {answer.facts.map((fact, i) => (
        <div key={i} className="rounded-md border border-brand/25 bg-brand-wash px-3 py-2">
          <p className="text-xs font-semibold text-brand-pressed">Your data · from Coverboard</p>
          <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 text-sm tabular-nums">
            {fact.facts.map((row) => (
              <div key={row.label} className="contents">
                <dt className="text-slate">{row.label}</dt>
                <dd className="text-right font-semibold text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
          {fact.note && <p className="mt-1.5 text-xs text-stone">{fact.note}</p>}
        </div>
      ))}

      {answer.sources.length > 0 && (
        <div className={cn("flex flex-wrap gap-1.5", ANSWER_IN)} aria-label="Sources">
          {answer.sources.map((s) =>
            s.kind === "law" ? (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-mist px-2 py-0.5 text-xs font-medium text-slate hover:bg-sand"
              >
                <span className="text-xs text-stone">UK law</span>
                {sourceLabel(s)}
                <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
            ) : (
              <span key={s.number} className="inline-flex items-center gap-1 rounded-full bg-leave-wash px-2 py-0.5 text-xs font-medium text-leave">
                <span className="text-xs text-leave">Policy</span>
                {sourceLabel(s).replace(/^Policy /, "")}
              </span>
            )
          )}
        </div>
      )}

      {!streaming && (
        <div className={cn("flex flex-wrap items-center gap-2", ANSWER_IN)}>
          {answer.actions.map((a, i) => {
            const primary = i === 0 && a.type !== "ask-hr";
            const cls = cn(
              "inline-flex h-10 items-center rounded-md px-3.5 text-sm font-semibold transition-colors",
              primary ? "bg-brand text-white hover:bg-brand-pressed" : "border border-line bg-paper text-slate hover:bg-mist"
            );
            if (a.type === "ask-hr") {
              return (
                <button key={i} type="button" className={cls} onClick={onAskHr}>
                  Ask HR
                </button>
              );
            }
            const href = a.type === "book-leave" ? bookLeaveHref(a) : a.href;
            return (
              <Link key={i} href={href} className={cls} onClick={onNavigate}>
                {a.label}
              </Link>
            );
          })}
          <span className="ml-auto flex gap-0.5">
            <button
              type="button"
              aria-label="Helpful"
              aria-pressed={rating === "UP"}
              onClick={() => onRate(rating === "UP" ? null : "UP")}
              className={cn("rounded p-1.5 text-stone hover:bg-mist hover:text-slate", rating === "UP" && "bg-mist text-ink")}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Not helpful"
              aria-pressed={rating === "DOWN"}
              onClick={() => onRate(rating === "DOWN" ? null : "DOWN")}
              className={cn("rounded p-1.5 text-stone hover:bg-mist hover:text-slate", rating === "DOWN" && "bg-mist text-ink")}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>
          </span>
        </div>
      )}
      {!streaming && <p className="text-xs text-stone">Guidance only, not legal advice.</p>}
    </div>
  );
}
