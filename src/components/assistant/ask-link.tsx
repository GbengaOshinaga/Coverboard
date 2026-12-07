"use client";

import type { ReactNode } from "react";
import { MessageCircleQuestion } from "lucide-react";
import { cn } from "@/lib/utils";
import { suggestedQuestionsFor } from "@/lib/assistant/contract";
import { useAssistant } from "./assistant-provider";
import { FOCUS_RING } from "./answer-card";

/**
 * A link that opens Ask Coverboard with a question already asked. Renders
 * nothing when the team hasn't turned the assistant on.
 */
export function AskLink({ question, children, className }: { question: string; children?: ReactNode; className?: string }) {
  const assistant = useAssistant();
  if (!assistant) return null;
  return (
    <button
      type="button"
      onClick={() => assistant.open(question)}
      className={cn("inline-flex items-center gap-1 text-sm font-medium text-brand hover:text-brand-pressed", className)}
    >
      <MessageCircleQuestion className="h-4 w-4 shrink-0" aria-hidden />
      {children ?? question}
    </button>
  );
}

/** A short row of suggested questions, for pages like My time off. */
export function AskSuggestions({ ids, title = "Questions about your leave?" }: { ids: string[]; title?: string }) {
  const assistant = useAssistant();
  if (!assistant) return null;
  const all = suggestedQuestionsFor({
    sicknessAllowed: assistant.config.sicknessAllowed,
    canAskAboutTeam: assistant.config.canAskAboutTeam,
  });
  const picked = ids.map((id) => all.find((q) => q.id === id)).filter((q) => q !== undefined);
  if (picked.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-dashed border-line bg-paper px-4 py-3">
      <span className="text-sm text-slate">{title}</span>
      {picked.map((q) => (
        <AskLink key={q.id} question={q.text} />
      ))}
    </div>
  );
}

/** The header button. */
export function AskButton() {
  const assistant = useAssistant();
  if (!assistant) return null;
  return (
    <button
      type="button"
      onClick={() => (assistant.isOpen ? assistant.close() : assistant.open())}
      aria-pressed={assistant.isOpen}
      className="inline-flex items-center gap-2 rounded-md border border-line bg-paper px-3 py-2 text-sm font-medium text-slate transition-colors hover:bg-mist aria-pressed:border-brand/25 aria-pressed:bg-brand-wash aria-pressed:text-brand-pressed"
    >
      <MessageCircleQuestion className="h-4 w-4" aria-hidden />
      <span className="hidden sm:inline">Ask Coverboard</span>
      <span className="sm:hidden">Ask</span>
    </button>
  );
}
