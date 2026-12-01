"use client";

import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { Check, ExternalLink, Loader2, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { bookLeaveHref, sourceLabel, type AssistantAnswerView, type AssistantStep } from "@/lib/assistant/contract";

/** What the assistant checked, one line per tool. */
export function AnswerSteps({ steps }: { steps: AssistantStep[] }) {
  if (steps.length === 0) return null;
  return (
    <ul className="space-y-0.5 text-xs text-gray-500" aria-label="What Ask Coverboard checked">
      {steps.map((s) => (
        <li key={s.id} className="flex items-center gap-1.5">
          {s.state === "running" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" aria-hidden />
          ) : s.state === "done" ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
          ) : (
            <X className="h-3.5 w-3.5 text-red-500" aria-hidden />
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
    <div className="space-y-2 text-sm leading-relaxed text-gray-900 [&_li]:ml-4 [&_ol]:list-decimal [&_ul]:list-disc">
      <ReactMarkdown allowedElements={["p", "ul", "ol", "li", "strong", "em"]} unwrapDisallowed>
        {text}
      </ReactMarkdown>
    </div>
  );
}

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
        answer.unsure ? "border-amber-200 bg-amber-50" : "border-gray-200 bg-white"
      )}
    >
      {answer.text ? <AnswerText text={answer.text} /> : streaming && <p className="text-sm text-gray-400">Thinking…</p>}

      {answer.facts.map((fact, i) => (
        <div key={i} className="rounded-md border border-brand-200 bg-brand-50 px-3 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">Your data · from Coverboard</p>
          <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 text-sm tabular-nums">
            {fact.facts.map((row) => (
              <div key={row.label} className="contents">
                <dt className="text-gray-700">{row.label}</dt>
                <dd className="text-right font-semibold text-gray-900">{row.value}</dd>
              </div>
            ))}
          </dl>
          {fact.note && <p className="mt-1.5 text-xs text-gray-500">{fact.note}</p>}
        </div>
      ))}

      {answer.sources.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Sources">
          {answer.sources.map((s) =>
            s.kind === "law" ? (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
              >
                <span className="text-[10px] uppercase tracking-wide text-gray-500">UK law</span>
                {sourceLabel(s)}
                <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
            ) : (
              <span key={s.number} className="inline-flex items-center gap-1 rounded bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">
                <span className="text-[10px] uppercase tracking-wide text-violet-500">Policy</span>
                {sourceLabel(s).replace(/^Policy /, "")}
              </span>
            )
          )}
        </div>
      )}

      {!streaming && (
        <div className="flex flex-wrap items-center gap-2">
          {answer.actions.map((a, i) => {
            const primary = i === 0 && a.type !== "ask-hr";
            const cls = cn(
              "inline-flex h-8 items-center rounded-md px-3 text-xs font-medium transition-colors",
              primary ? "bg-brand-600 text-white hover:bg-brand-700" : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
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
              className={cn("rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700", rating === "UP" && "bg-gray-100 text-gray-900")}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Not helpful"
              aria-pressed={rating === "DOWN"}
              onClick={() => onRate(rating === "DOWN" ? null : "DOWN")}
              className={cn("rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700", rating === "DOWN" && "bg-gray-100 text-gray-900")}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>
          </span>
        </div>
      )}
      {!streaming && <p className="text-[11px] text-gray-500">Guidance only, not legal advice.</p>}
    </div>
  );
}
