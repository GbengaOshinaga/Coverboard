"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useAssistantSettings } from "@/components/assistant/assistant-provider";

type Settings = {
  enabled: boolean;
  sicknessEnabled: boolean;
  teamQuestions: boolean;
  planIncluded: boolean;
  usage: { used: number; limit: number; resetsOn: string };
  mock: boolean;
};
type Section = { id: string; number: string; title: string; body: string; updatedAt: string };
type Gap = { question: string; count: number; lastAsked: string };
type Member = { id: string; name: string; role: "ADMIN" | "MANAGER" | "MEMBER" };

const ROLE_LABEL: Record<Member["role"], string> = { ADMIN: "Admin", MANAGER: "Manager", MEMBER: "Staff" };

function Toggle({
  id,
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-md border border-gray-100 p-3">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="text-sm font-medium text-gray-900">
          {label}
        </label>
        <p className="mt-1 text-xs text-gray-500">{description}</p>
      </div>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 text-brand-600 focus:ring-brand-500 disabled:opacity-50"
      />
    </div>
  );
}

export default function AssistantSettingsPage() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as Record<string, unknown> | undefined)?.role === "ADMIN";
  const { toast } = useToast();
  const router = useRouter();
  const assistant = useAssistantSettings();

  const [settings, setSettings] = useState<Settings | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [gaps, setGaps] = useState<Gap[]>([]);
  const [gapDays, setGapDays] = useState(90);
  const [members, setMembers] = useState<Member[]>([]);
  const [previewId, setPreviewId] = useState("");
  const [editing, setEditing] = useState<Partial<Section> | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    const [s, p, g, m] = await Promise.all([
      fetch("/api/assistant/settings"),
      fetch("/api/assistant/policy-sections"),
      fetch("/api/assistant/gaps"),
      fetch("/api/team-members"),
    ]);
    if (s.ok) setSettings(await s.json());
    if (p.ok) setSections(await p.json());
    if (g.ok) {
      const data = await g.json();
      setGaps(data.questions);
      setGapDays(data.retentionDays);
    }
    if (m.ok) {
      const list = (await m.json()) as Member[];
      setMembers(list.map((x) => ({ id: x.id, name: x.name, role: x.role })));
    }
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const save = async (patch: Partial<Pick<Settings, "enabled" | "sicknessEnabled" | "teamQuestions">>) => {
    // Show the change straight away; put it back if saving fails.
    const before = settings;
    setSettings((s) => (s ? { ...s, ...patch } : s));
    const res = await fetch("/api/assistant/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setSettings(await res.json());
      // Re-reads the layout, so this admin's own panel and Ask button update too.
      router.refresh();
      toast("Saved. Staff see the change when they next open a page.", "success");
    } else {
      setSettings(before);
      toast("Couldn't save that. Try again.", "error");
    }
  };

  const saveSection = async () => {
    if (!editing) return;
    setSaving(true);
    setFormError("");
    try {
      const res = await fetch(editing.id ? `/api/assistant/policy-sections/${editing.id}` : "/api/assistant/policy-sections", {
        method: editing.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number: editing.number ?? "", title: editing.title ?? "", body: editing.body ?? "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(typeof data.error === "string" ? data.error : "Couldn't save the section.");
        return;
      }
      setEditing(null);
      toast(editing.id ? `Section ${data.number} updated` : `Section ${data.number} added`, "success");
      load();
    } finally {
      setSaving(false);
    }
  };

  const removeSection = async (s: Section) => {
    const res = await fetch(`/api/assistant/policy-sections/${s.id}`, { method: "DELETE" });
    if (res.ok) {
      toast(`Section ${s.number} removed`, "success");
      load();
    } else toast("Couldn't remove the section.", "error");
  };

  const dismissGap = async (g: Gap) => {
    const res = await fetch(`/api/assistant/gaps?question=${encodeURIComponent(g.question)}`, { method: "DELETE" });
    if (res.ok) setGaps((list) => list.filter((x) => x.question !== g.question));
  };

  if (session && !isAdmin) {
    return (
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-gray-600">Only admins can change Ask Coverboard.</p>
      </div>
    );
  }

  const usagePct = settings && settings.usage.limit > 0 ? Math.min(100, (settings.usage.used / settings.usage.limit) * 100) : 0;
  const resets = settings
    ? new Date(settings.usage.resetsOn).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
    : "";
  const previewMember = members.find((m) => m.id === previewId);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/settings" className="mb-3 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
          <ArrowLeft className="h-4 w-4" /> Settings
        </Link>
        <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Ask Coverboard</h1>
        <p className="text-sm text-gray-500">
          A leave assistant for your team in Coverboard and Slack. It answers from UK statutory rules, the policy sections below and each person&apos;s own leave record.
        </p>
      </div>

      {!settings ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <>
          {!settings.planIncluded && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Ask Coverboard isn&apos;t included in your plan.{" "}
              <Link href="/settings/billing/change-plan" className="font-medium underline hover:no-underline">
                See plans
              </Link>
            </div>
          )}
          {settings.mock && (
            <div className="rounded-md bg-gray-100 px-4 py-3 text-sm text-gray-600">
              Example answers are on (ASSISTANT_MOCK). The AI isn&apos;t connected yet.
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Access</CardTitle>
              <CardDescription>Off until you turn it on. It never books or changes leave: its buttons open the normal forms.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Toggle
                id="assistant-enabled"
                label="Turn on Ask Coverboard"
                description="Everyone on your team sees it in the app, and in Slack if it's connected."
                checked={settings.enabled}
                disabled={!settings.planIncluded}
                onChange={(v) => save({ enabled: v })}
              />
              <Toggle
                id="assistant-sickness"
                label="Answer questions about sickness"
                description="Lets it read a person's own sickness record to answer sick pay questions. Sickness is health data, so this is off unless you turn it on. When off, it points people to their manager."
                checked={settings.sicknessEnabled}
                disabled={!settings.planIncluded}
                onChange={(v) => save({ sicknessEnabled: v })}
              />
              <Toggle
                id="assistant-team"
                label="Managers and admins can ask about their team"
                description="For example, who is off next week. Staff can only ever ask about themselves."
                checked={settings.teamQuestions}
                disabled={!settings.planIncluded}
                onChange={(v) => save({ teamQuestions: v })}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-2.5">
                  <CardTitle>Company policy</CardTitle>
                  <CardDescription>
                    Add your leave policy in numbered sections. Answers cite them by number, like Policy §4.2, so people can check.
                  </CardDescription>
                </div>
                <Button size="sm" onClick={() => setEditing({})}>
                  <Plus className="mr-1 h-4 w-4" /> Add section
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {sections.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No sections yet. Without them it can only answer from UK statutory rules and your Coverboard settings.
                </p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {sections.map((s) => (
                    <li key={s.id} className="flex items-center gap-3 py-2.5">
                      <code className="w-12 shrink-0 font-mono text-xs text-violet-700">§{s.number}</code>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900">{s.title}</p>
                        <p className="truncate text-xs text-gray-500">{s.body}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditing(s)}
                        className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                        aria-label={`Edit section ${s.number}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSection(s)}
                        className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Remove section ${s.number}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Questions it couldn&apos;t answer</CardTitle>
              <CardDescription>
                Names are never kept. Add a policy section to cover these, then dismiss them. Kept for {gapDays} days.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {gaps.length === 0 ? (
                <p className="text-sm text-gray-500">None yet.</p>
              ) : (
                <ul className="space-y-2">
                  {gaps.map((g) => (
                    <li key={g.question} className="flex items-center gap-3 rounded-md bg-gray-50 px-3 py-2 text-sm">
                      <span className="min-w-0 flex-1 text-gray-800">{g.question}</span>
                      <span className="shrink-0 text-xs text-gray-500">
                        {g.count} {g.count === 1 ? "time" : "times"}
                      </span>
                      <button
                        type="button"
                        onClick={() => dismissGap(g)}
                        className="rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                        aria-label={`Dismiss: ${g.question}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-6 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Preview as a team member</CardTitle>
                <CardDescription>Ask questions using their records and permissions, before or after you turn it on.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Select
                  id="preview-member"
                  label="Ask as"
                  placeholder="Choose someone"
                  options={members.map((m) => ({ value: m.id, label: `${m.name} (${ROLE_LABEL[m.role].toLowerCase()})` }))}
                  value={previewId}
                  onChange={(e) => setPreviewId(e.target.value)}
                />
                <Button
                  disabled={!previewMember || !settings.planIncluded || !assistant}
                  onClick={() =>
                    previewMember &&
                    assistant?.startPreview({ id: previewMember.id, name: previewMember.name, roleLabel: ROLE_LABEL[previewMember.role] })
                  }
                >
                  Open preview
                </Button>
                <p className="text-xs text-gray-500">Preview questions count towards this month&apos;s total.</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>This month</CardTitle>
                <CardDescription>Each plan includes a number of questions a month.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div
                  className="h-2 overflow-hidden rounded-full bg-gray-100"
                  role="meter"
                  aria-valuemin={0}
                  aria-valuemax={settings.usage.limit}
                  aria-valuenow={settings.usage.used}
                  aria-label="Questions used this month"
                >
                  <div className={usagePct >= 90 ? "h-full bg-amber-500" : "h-full bg-brand-600"} style={{ width: `${usagePct}%` }} />
                </div>
                <div className="flex justify-between text-sm tabular-nums">
                  <span className="text-gray-900">
                    {settings.usage.used} of {settings.usage.limit} questions
                  </span>
                  <span className="text-gray-500">Resets {resets}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <Dialog open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? `Edit section ${editing.number}` : "Add a policy section"}>
        {editing && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveSection();
            }}
          >
            {formError && <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{formError}</div>}
            <div className="grid grid-cols-[96px_1fr] gap-3">
              <Input
                id="section-number"
                label="Number"
                placeholder="4.2"
                value={editing.number ?? ""}
                onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                required
              />
              <Input
                id="section-title"
                label="Title"
                placeholder="Carrying over holiday"
                value={editing.title ?? ""}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="section-body" className="block text-sm font-medium text-gray-700">
                Policy text
              </label>
              <textarea
                id="section-body"
                rows={8}
                value={editing.body ?? ""}
                onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                placeholder="Up to 5 days of unused holiday can be carried into the next leave year, and must be taken by 31 March."
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                required
              />
              <p className="text-xs text-gray-500">Paste it as written in your handbook. Keep one topic per section.</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save section"}
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
