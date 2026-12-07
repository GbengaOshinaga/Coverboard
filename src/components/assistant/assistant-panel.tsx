"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { MessageCircleQuestion, RotateCcw, Send, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { ASSISTANT_LIMITS, answerFromParts, suggestedQuestionsFor } from "@/lib/assistant/contract";
import { ANSWER_IN, AnswerCard, AnswerSteps, FOCUS_RING } from "./answer-card";
import { useAssistantSettings, type PreviewUser } from "./assistant-provider";

/** Header icon buttons: 44px to tap on phones, 32px on desktop. */
const ICON_BUTTON = cn(
  "inline-flex h-11 w-11 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 md:h-8 md:w-8",
  FOCUS_RING
);

function textOf(m: UIMessage): string {
  return m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
}

/** The route sends { error } as JSON; show that, not the raw body. */
function errorMessage(err: Error | undefined): string | null {
  if (!err) return null;
  try {
    const parsed = JSON.parse(err.message) as { error?: unknown };
    if (typeof parsed.error === "string") return parsed.error;
  } catch {
    // not JSON
  }
  return "Something went wrong. Try asking again.";
}

export function AssistantPanel() {
  const ctx = useAssistantSettings();
  if (!ctx || !ctx.isOpen) return null;
  if (!ctx.config.available && !(ctx.preview && ctx.config.planIncluded)) return null;
  // A fresh conversation for each person previewed.
  return <PanelBody key={ctx.preview?.id ?? "self"} preview={ctx.preview} />;
}

function PanelBody({ preview }: { preview: PreviewUser | null }) {
  const ctx = useAssistantSettings()!;
  const { config, close, pendingQuestion, stopPreview } = ctx;
  const { toast } = useToast();
  const [input, setInput] = useState("");
  const [ratings, setRatings] = useState<Record<string, "UP" | "DOWN" | null>>({});
  const [askHr, setAskHr] = useState<{ question: string; answer: string } | null>(null);
  const [sending, setSending] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const handledPending = useRef(0);

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/assistant/chat", body: preview ? { previewUserId: preview.id } : {} }),
    [preview]
  );
  const { messages, sendMessage, status, error, stop, setMessages, clearError } = useChat({ transport });
  const busy = status === "submitted" || status === "streaming";

  // Previewing as staff shows what staff would see.
  const scopeTeam = preview ? preview.roleLabel !== "Staff" && config.canAskAboutTeam : config.canAskAboutTeam;
  const suggestions = suggestedQuestionsFor({ sicknessAllowed: config.sicknessAllowed, canAskAboutTeam: scopeTeam });

  const ask = (text: string) => {
    const q = text.trim().slice(0, ASSISTANT_LIMITS.questionChars);
    if (!q || busy) return;
    clearError();
    sendMessage({ text: q });
    setInput("");
  };

  // Questions from links on the page, Slack and ?ask=.
  // Sent a tick later, and cancelled on cleanup, so a panel that mounts and
  // remounts straight away (React's dev double mount) sends it once.
  useEffect(() => {
    if (!pendingQuestion || pendingQuestion.id === handledPending.current || busy) return;
    const t = setTimeout(() => {
      handledPending.current = pendingQuestion.id;
      ask(pendingQuestion.text);
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuestion, busy]);

  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight });
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close]);

  const rate = async (messageId: string, rating: "UP" | "DOWN" | null) => {
    setRatings((r) => ({ ...r, [messageId]: rating }));
    try {
      const res = await fetch("/api/assistant/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, rating }),
      });
      if (rating && res.ok) toast("Thanks for the feedback.", "success");
    } catch {
      // Feedback is optional; don't interrupt.
    }
  };

  const sendToHr = async () => {
    if (!askHr) return;
    setSending(true);
    try {
      const res = await fetch("/api/assistant/ask-hr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(askHr),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast(typeof data.error === "string" ? data.error : "Couldn't send that. Try again.", "error");
        return;
      }
      toast("Sent to HR. They'll reply by email.", "success");
      setAskHr(null);
    } finally {
      setSending(false);
    }
  };

  // Phones: the panel covers the page, so leaving it closes it.
  const closeOnPhone = () => {
    if (window.matchMedia("(max-width: 767px)").matches) close();
  };

  const err = errorMessage(error);
  const lastIsAnswer = messages[messages.length - 1]?.role === "assistant";
  const announcement = busy ? "Ask Coverboard is answering" : lastIsAnswer ? "Answer ready" : "";
  const scopeLabel = preview ? `${preview.name} (${preview.roleLabel.toLowerCase()})` : scopeTeam ? "you and your team" : "you";

  return (
    <aside
      aria-label="Ask Coverboard"
      className="fixed inset-0 z-40 flex flex-col bg-paper md:static md:z-auto md:w-[400px] md:shrink-0 md:border-l md:border-line"
    >
      <div className="space-y-1.5 border-b border-line px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <MessageCircleQuestion className="h-4 w-4 text-brand" aria-hidden />
            Ask Coverboard
          </h2>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  stop();
                  setMessages([]);
                  clearError();
                }}
                className="rounded-md p-2 text-stone hover:bg-mist hover:text-slate"
                aria-label="Start a new conversation"
                title="New conversation"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={close}
              className="rounded-md p-2 text-stone hover:bg-mist hover:text-slate"
              aria-label="Close Ask Coverboard"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <p className="text-xs text-stone">
          Answering about <span className="rounded-full border border-line bg-mist px-2 py-0.5 font-medium text-slate">{scopeLabel}</span>
        </p>
        {preview && (
          <div className="flex items-center justify-between gap-2 rounded-md border border-rest/25 bg-rest-wash px-2.5 py-1.5 text-xs text-rest">
            <span>Previewing with their records and permissions.</span>
            <button
              type="button"
              className={cn("shrink-0 rounded py-1 font-medium underline hover:no-underline", FOCUS_RING)}
              onClick={stopPreview}
            >
              Stop preview
            </button>
          </div>
        )}
        {config.mock && (
          <p className="rounded-md bg-mist px-2.5 py-1.5 text-xs text-slate">Example answers: the AI isn&apos;t connected yet.</p>
        )}
      </div>

      {/* One short announcement per answer, not every streamed word. */}
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div ref={threadRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-stone">Try asking</p>
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.id}
                type="button"
                onClick={() => ask(suggestion.text)}
                className="block w-full rounded-md border border-line bg-mist px-3 py-2 text-left text-sm text-slate transition-colors hover:border-brand/25 hover:bg-brand-wash"
              >
                {suggestion.text}
              </button>
            ))}
          </div>
        )}

        {messages.map((message, i) => {
          if (message.role === "user") {
            return (
              <div key={message.id} className="ml-auto w-fit max-w-[85%] rounded-md rounded-br-sm bg-brand px-5 py-3 text-sm text-white">
                {textOf(message)}
              </div>
            );
          }
          if (message.role !== "assistant") return null;
          const answer = answerFromParts(message.parts);
          const streaming = busy && i === messages.length - 1;
          const question = i > 0 ? textOf(messages[i - 1]) : "";
          return (
            <div key={message.id} className="space-y-2">
              <AnswerSteps steps={answer.steps} />
              <AnswerCard
                answer={answer}
                streaming={streaming}
                rating={ratings[message.id] ?? null}
                onRate={(r) => rate(message.id, r)}
                onAskHr={() => setAskHr({ question, answer: answer.text })}
                onNavigate={closeOnPhone}
              />
            </div>
          );
        })}

        {status === "submitted" && messages[messages.length - 1]?.role === "user" && (
          <p className="text-xs text-stone">Thinking…</p>
        )}
        {err && <div className="rounded-md border border-short/25 bg-short-wash px-3 py-2 text-sm text-short">{err}</div>}
      </div>

      <form
        className="flex items-end gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <label htmlFor="assistant-question" className="sr-only">
          Your question
        </label>
        <textarea
          id="assistant-question"
          ref={inputRef}
          rows={1}
          value={input}
          maxLength={ASSISTANT_LIMITS.questionChars}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              ask(input);
            }
          }}
          placeholder={preview ? `Ask as ${preview.name}…` : "Ask about your leave…"}
          className="max-h-32 min-h-[40px] flex-1 resize-none rounded-md border border-line px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
        />
        {/* One button that turns from Ask into Stop, so the icon can swap in place. */}
        <Button
          type={busy ? "button" : "submit"}
          variant={busy ? "outline" : "default"}
          onClick={busy ? () => stop() : undefined}
          disabled={!busy && !input.trim()}
          aria-label={busy ? "Stop answering" : "Ask"}
          className="h-11 w-11 shrink-0 px-0 md:h-10 md:w-10"
        >
          <span key={busy ? "stop" : "send"} className="motion-safe:animate-icon-in">
            {busy ? <Square className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          </span>
        </Button>
      </form>
      <p className={cn("px-4 pb-3 text-xs leading-snug text-stone")}>
        Answers use UK statutory rules, your company&apos;s policy and {preview ? "their" : "your"} own leave record. Guidance only, not legal advice.
      </p>

      <Dialog open={!!askHr} onClose={() => setAskHr(null)} title="Ask HR">
        {askHr && (
          <div className="space-y-4">
            <p className="text-sm text-slate">
              Your question and what Ask Coverboard said go to your team&apos;s admins by email, so they can see what you were told. They&apos;ll reply to your email address.
            </p>
            <div>
              <p className="text-xs font-medium text-stone">Your question</p>
              <p className="mt-1 rounded-md border border-line bg-mist px-3 py-2 text-sm text-ink">{askHr.question}</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAskHr(null)}>
                Cancel
              </Button>
              <Button onClick={sendToHr} disabled={sending || !!preview}>
                {sending ? "Sending…" : "Send to HR"}
              </Button>
            </div>
            {preview && <p className="text-xs text-stone">Sending is off while previewing.</p>}
          </div>
        )}
      </Dialog>
    </aside>
  );
}
