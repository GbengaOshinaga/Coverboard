"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ASK_QUERY_PARAM, ASSISTANT_LIMITS } from "@/lib/assistant/contract";
import type { AssistantClientConfig } from "@/lib/assistant/access";

export type PreviewUser = { id: string; name: string; roleLabel: string };

type AssistantState = {
  config: AssistantClientConfig;
  isOpen: boolean;
  /** Open the panel, optionally asking a question straight away. */
  open: (question?: string) => void;
  close: () => void;
  /** A question waiting to be sent by the panel (from a link or ?ask=). The id tells repeats apart. */
  pendingQuestion: { id: number; text: string } | null;
  /** Admins: answer as this team member until stopped. */
  preview: PreviewUser | null;
  startPreview: (user: PreviewUser) => void;
  stopPreview: () => void;
};

const AssistantContext = createContext<AssistantState | null>(null);

/** The assistant, or null when the team hasn't turned it on (hide entry points). */
export function useAssistant(): AssistantState | null {
  const ctx = useContext(AssistantContext);
  return ctx?.config.available ? ctx : null;
}

/** The assistant whether or not it's on, for Settings (admins preview before turning it on). */
export function useAssistantSettings(): AssistantState | null {
  return useContext(AssistantContext);
}

export function AssistantProvider({ config, children }: { config: AssistantClientConfig; children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState<{ id: number; text: string } | null>(null);
  const [preview, setPreview] = useState<PreviewUser | null>(null);

  const open = useCallback((question?: string) => {
    setIsOpen(true);
    const q = question?.trim().slice(0, ASSISTANT_LIMITS.questionChars);
    if (q) setPendingQuestion((prev) => ({ id: (prev?.id ?? 0) + 1, text: q }));
  }, []);
  const close = useCallback(() => setIsOpen(false), []);
  const startPreview = useCallback((user: PreviewUser) => {
    setPreview(user);
    setIsOpen(true);
  }, []);
  const stopPreview = useCallback(() => setPreview(null), []);

  // Links from Slack and emails: any page with ?ask=… opens the panel and asks.
  useEffect(() => {
    if (!config.available) return;
    const url = new URL(window.location.href);
    const q = url.searchParams.get(ASK_QUERY_PARAM);
    if (!q) return;
    url.searchParams.delete(ASK_QUERY_PARAM);
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    open(q);
  }, [config.available, open]);

  const value = useMemo(
    () => ({ config, isOpen, open, close, pendingQuestion, preview, startPreview, stopPreview }),
    [config, isOpen, open, close, pendingQuestion, preview, startPreview, stopPreview]
  );
  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}
