"use client";

import { formatGBP } from "@/lib/money";
import { fteLabel, type Fte } from "@/lib/fte";

import { useState, useEffect, useCallback, useRef, use } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  Pencil,
  Trash2,
  Upload,
  Download,
  Check,
  X,
  AlertTriangle,
  Mail,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SSP1_FORM_URL, ssp1Summary, type Ssp1Due } from "@/lib/ssp1";
import { TermHint } from "@/components/ui/term-hint";
import { HolidayOnLeavingCard } from "@/components/team/holiday-on-leaving-card";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { COUNTRY_NAMES, enumLabel } from "@/lib/utils";
import { formatEmploymentType } from "@/lib/employment-types";
import { ActivityLog } from "@/components/team/activity-log";
import { WorkPatternCard } from "@/components/team/work-pattern-card";
import { ChildrenCard } from "@/components/team/children";
import { RightToWorkCard } from "@/components/team/right-to-work-card";
import { WorkingTimeOptOutCard } from "@/components/team/working-time-opt-out-card";
import { hasAuditTrail, type AnyPlan } from "@/lib/plans";
import { hasFeatureForEnum } from "@/lib/planFeatures";
import {
  parseEarningsCsv,
  findIntraFileDuplicates,
  findDuplicatesAgainstExisting,
  nearestPastMonday,
  CSV_TEMPLATE,
  type ParsedEarningsRow,
  type RowParseError,
} from "@/lib/earningsHistory";

// ─── Types ────────────────────────────────────────────────────────────

type EarningsEntry = {
  id: string;
  weekStartDate: string;
  grossEarnings: string;
  hoursWorked: string;
  isZeroPayWeek: boolean;
};

type EarningsStats = {
  entries: EarningsEntry[];
  averageDailyRate: number | null;
  weeksOnRecord: number;
  paidWeeksCount: number;
};

type Member = {
  id: string;
  /** false once they've left (records kept for 6 years). */
  isActive?: boolean;
  leftOn?: string | null;
  workingTimeOptOutFrom?: string | null;
  /** Days per week taken from their working pattern. */
  daysFromPattern?: boolean;
  workingTimeOptOutUntil?: string | null;
  name: string;
  email: string;
  role: string;
  memberType: string;
  employmentType: string;
  daysWorkedPerWeek: number;
  fteRatio: number;
  fte?: Fte;
  department: string | null;
  countryCode: string;
  workCountry: string | null;
  bradfordScore: number;
  serviceStartDate: string | null;
};

// ─── Helpers ─────────────────────────────────────────────────────────

function fmt(date: string | Date) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function fmtMoney(n: number | string) {
  return formatGBP(Number(n));
}

// Jan 1 2024 is a Monday — use it as the step anchor for the date input.
const MONDAY_ANCHOR = "2024-01-01";

function isMondayInput(dateStr: string) {
  if (!dateStr) return false;
  return new Date(`${dateStr}T00:00:00.000Z`).getUTCDay() === 1;
}

// ─── Add Week Form ────────────────────────────────────────────────────

function AddWeekForm({
  memberId,
  existingDates,
  onAdded,
}: {
  memberId: string;
  existingDates: string[];
  onAdded: (stats: EarningsStats) => void;
}) {
  const { toast } = useToast();
  const [weekStartDate, setWeekStartDate] = useState(nearestPastMonday());
  const [grossEarnings, setGrossEarnings] = useState("");
  const [hoursWorked, setHoursWorked] = useState("");
  const [isZeroPayWeek, setIsZeroPayWeek] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dateError, setDateError] = useState("");

  function handleZeroToggle(checked: boolean) {
    setIsZeroPayWeek(checked);
    if (checked) {
      setGrossEarnings("");
      setHoursWorked("");
    }
  }

  function handleDateChange(val: string) {
    setWeekStartDate(val);
    if (val && !isMondayInput(val)) {
      setDateError("Please select a Monday");
    } else {
      setDateError("");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!isMondayInput(weekStartDate)) {
      setDateError("Please select a Monday");
      return;
    }

    if (existingDates.includes(weekStartDate)) {
      setError("Earnings for this week already exist. Edit the existing record instead.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/team-members/${memberId}/earnings-history`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekStartDate,
          grossEarnings: isZeroPayWeek ? 0 : Number(grossEarnings),
          hoursWorked: isZeroPayWeek ? 0 : Number(hoursWorked),
          isZeroPayWeek,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed to add week");
        return;
      }

      toast("Week added", "success");
      setWeekStartDate(nearestPastMonday());
      setGrossEarnings("");
      setHoursWorked("");
      setIsZeroPayWeek(false);
      onAdded(await res.json());
    } catch {
      setError("Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border-t border-line pt-4">
      <p className="text-sm font-medium text-slate">Add a week</p>
      {error && (
        <div className="rounded-md bg-short-wash p-3 text-sm text-short">{error}</div>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          id="weekStartDate"
          label="Week starting (Monday)"
          type="date"
          min={MONDAY_ANCHOR}
          step="7"
          value={weekStartDate}
          onChange={(e) => handleDateChange(e.target.value)}
          error={dateError}
          required
        />
        <Input
          id="grossEarnings"
          label="Gross earnings (£)"
          type="number"
          min="0"
          step="0.01"
          value={grossEarnings}
          onChange={(e) => setGrossEarnings(e.target.value)}
          disabled={isZeroPayWeek}
          required={!isZeroPayWeek}
          placeholder="0.00"
        />
        <Input
          id="hoursWorked"
          label="Hours worked"
          type="number"
          min="0"
          max="168"
          step="0.5"
          value={hoursWorked}
          onChange={(e) => setHoursWorked(e.target.value)}
          disabled={isZeroPayWeek}
          placeholder="37.5"
        />
        <div className="flex flex-col justify-end space-y-1">
          <label className="block text-sm font-medium text-slate">
            Zero pay week
          </label>
          <label className="flex h-10 items-center gap-2 text-sm text-slate cursor-pointer">
            <input
              type="checkbox"
              checked={isZeroPayWeek}
              onChange={(e) => handleZeroToggle(e.target.checked)}
              className="h-4 w-4 rounded border-line text-brand focus:ring-brand"
            />
            Mark as zero pay
          </label>
        </div>
      </div>
      <Button type="submit" size="sm" disabled={saving}>
        {saving ? "Adding…" : "Add week"}
      </Button>
    </form>
  );
}

// ─── Editable Row ─────────────────────────────────────────────────────

function EarningsRow({
  entry,
  memberId,
  onUpdated,
  onDeleted,
}: {
  entry: EarningsEntry;
  memberId: string;
  onUpdated: (stats: EarningsStats) => void;
  onDeleted: (stats: EarningsStats) => void;
}) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [gross, setGross] = useState(Number(entry.grossEarnings).toFixed(2));
  const [hours, setHours] = useState(Number(entry.hoursWorked).toString());
  const [zero, setZero] = useState(entry.isZeroPayWeek);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(
        `/api/team-members/${memberId}/earnings-history/${entry.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            grossEarnings: zero ? 0 : Number(gross),
            hoursWorked: zero ? 0 : Number(hours),
            isZeroPayWeek: zero,
          }),
        }
      );
      if (!res.ok) {
        toast("Failed to update", "error");
        return;
      }
      toast("Updated", "success");
      setEditing(false);
      onUpdated(await res.json());
    } catch {
      toast("Something went wrong", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/team-members/${memberId}/earnings-history/${entry.id}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        toast("Failed to delete", "error");
        return;
      }
      toast("Deleted", "success");
      onDeleted(await res.json());
    } catch {
      toast("Something went wrong", "error");
    } finally {
      setDeleting(false);
    }
  }

  function handleZero(checked: boolean) {
    setZero(checked);
    if (checked) {
      setGross("0.00");
      setHours("0");
    }
  }

  if (editing) {
    return (
      <tr className="bg-rest-wash">
        <td className="px-3 py-2 text-sm text-slate">{fmt(entry.weekStartDate)}</td>
        <td className="px-3 py-2">
          <input
            type="number"
            min="0"
            step="0.01"
            value={gross}
            onChange={(e) => setGross(e.target.value)}
            disabled={zero}
            className="w-28 rounded border border-line px-2 py-1 text-sm disabled:opacity-40"
          />
        </td>
        <td className="px-3 py-2">
          <input
            type="number"
            min="0"
            max="168"
            step="0.5"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            disabled={zero}
            className="w-20 rounded border border-line px-2 py-1 text-sm disabled:opacity-40"
          />
        </td>
        <td className="px-3 py-2">
          <input
            type="checkbox"
            checked={zero}
            onChange={(e) => handleZero(e.target.checked)}
            className="h-4 w-4 rounded border-line"
          />
        </td>
        <td className="px-3 py-2">
          <div className="flex items-center gap-1">
            <button
              onClick={handleSave}
              disabled={saving}
              className="rounded p-1 text-available hover:bg-available-wash disabled:opacity-40"
              title="Save"
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              onClick={() => setEditing(false)}
              className="rounded p-1 text-stone hover:bg-mist"
              title="Cancel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="border-b border-line hover:bg-mist">
      <td className="px-3 py-2 text-sm text-ink">{fmt(entry.weekStartDate)}</td>
      <td className="px-3 py-2 text-sm text-ink">
        {entry.isZeroPayWeek ? (
          <span className="text-stone">None</span>
        ) : (
          fmtMoney(entry.grossEarnings)
        )}
      </td>
      <td className="px-3 py-2 text-sm text-ink">
        {entry.isZeroPayWeek ? (
          <span className="text-stone">None</span>
        ) : (
          Number(entry.hoursWorked).toFixed(1)
        )}
      </td>
      <td className="px-3 py-2">
        {entry.isZeroPayWeek ? (
          <Badge variant="warning">Zero pay</Badge>
        ) : (
          <span className="text-sm text-stone">No</span>
        )}
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setEditing(true)}
            className="rounded p-1 text-stone hover:bg-mist hover:text-slate"
            title="Edit"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="rounded p-1 text-short hover:bg-short-wash hover:text-short disabled:opacity-40"
            title="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ─── CSV Import ───────────────────────────────────────────────────────

function CsvImport({
  memberId,
  existingDates,
  onImported,
}: {
  memberId: string;
  existingDates: string[];
  onImported: (stats: EarningsStats) => void;
}) {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [previewRows, setPreviewRows] = useState<ParsedEarningsRow[]>([]);
  const [previewErrors, setPreviewErrors] = useState<RowParseError[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [importing, setImporting] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = (ev.target?.result as string) ?? "";
      const { valid, errors } = parseEarningsCsv(text);

      // Combine intra-file and against-existing duplicate errors
      const intraDupes = findIntraFileDuplicates(valid);
      const dbDupes = findDuplicatesAgainstExisting(valid, existingDates);
      const allErrors = [...errors, ...intraDupes, ...dbDupes];

      // Remove rows flagged by intra/db duplicates from valid list
      const dupeIndices = new Set([
        ...intraDupes.map((d) => d.rowIndex - 1),
        ...dbDupes.map((d) => d.rowIndex - 1),
      ]);
      const cleanRows = valid.filter((_, i) => !dupeIndices.has(i));

      setPreviewRows(cleanRows);
      setPreviewErrors(allErrors);
      setShowPreview(true);
    };
    reader.readAsText(file);
    // Reset the input now that we've captured the file. Browsers don't fire
    // `change` when the same file is re-selected, so without this the modal
    // wouldn't reopen after closing it (until a page refresh).
    e.target.value = "";
  }

  async function handleConfirm() {
    if (previewRows.length === 0) return;
    setImporting(true);
    try {
      const res = await fetch(
        `/api/team-members/${memberId}/earnings-history/bulk-import`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rows: previewRows }),
        }
      );
      if (!res.ok) {
        const data = await res.json();
        toast(data.error ?? "Import failed", "error");
        return;
      }
      const data = await res.json();
      toast(`${data.imported} week${data.imported !== 1 ? "s" : ""} imported`, "success");
      setShowPreview(false);
      setPreviewRows([]);
      setPreviewErrors([]);
      if (fileRef.current) fileRef.current.value = "";
      onImported(data);
    } catch {
      toast("Something went wrong", "error");
    } finally {
      setImporting(false);
    }
  }

  function downloadTemplate() {
    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "earnings-history-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="cursor-pointer">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="sr-only"
          />
          <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-paper px-3 text-sm font-medium text-slate hover:bg-mist transition-colors">
            <Upload className="h-3.5 w-3.5" />
            Import from CSV
          </span>
        </label>
        <button
          onClick={downloadTemplate}
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-brand hover:text-brand-pressed hover:bg-brand-wash transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          Download CSV template
        </button>
      </div>

      <Dialog
        open={showPreview}
        onClose={() => setShowPreview(false)}
        title="CSV import preview"
        className="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-sm">
            <span className="rounded-full bg-available-wash px-2.5 py-0.5 text-available font-medium">
              {previewRows.length} row{previewRows.length !== 1 ? "s" : ""} ready to import
            </span>
            {previewErrors.length > 0 && (
              <span className="rounded-full bg-short-wash px-2.5 py-0.5 text-short font-medium">
                {previewErrors.length} row{previewErrors.length !== 1 ? "s" : ""} with errors
              </span>
            )}
          </div>

          {previewErrors.length > 0 && (
            <div className="max-h-48 overflow-y-auto rounded-md border border-short/25 bg-short-wash p-3 space-y-1">
              {previewErrors.map((err, i) => (
                <p key={i} className="text-xs text-short">
                  <span className="font-medium">Row {err.rowIndex}:</span> {err.error}
                </p>
              ))}
            </div>
          )}

          {previewRows.length > 0 && (
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-paper">
                  <tr className="border-b border-line text-left text-stone">
                    <th className="py-2 pr-3">Week starting</th>
                    <th className="py-2 pr-3">Gross earnings</th>
                    <th className="py-2 pr-3">Hours worked</th>
                    <th className="py-2">Zero pay</th>
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, i) => (
                    <tr key={i} className="border-b border-line">
                      <td className="py-1.5 pr-3 text-ink">{fmt(row.weekStartDate)}</td>
                      <td className="py-1.5 pr-3 text-ink">
                        {row.isZeroPayWeek ? "None" : fmtMoney(row.grossEarnings)}
                      </td>
                      <td className="py-1.5 pr-3 text-ink">
                        {row.isZeroPayWeek ? "None" : row.hoursWorked.toFixed(1)}
                      </td>
                      <td className="py-1.5 text-ink">
                        {row.isZeroPayWeek ? "Yes" : "No"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-line pt-3">
            <Button variant="outline" size="sm" onClick={() => setShowPreview(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleConfirm}
              disabled={importing || previewRows.length === 0}
            >
              {importing ? "Importing…" : `Import ${previewRows.length} row${previewRows.length !== 1 ? "s" : ""}`}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────

export default function EmployeeProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: memberId } = use(params);
  const { data: session, update: updateSession } = useSession();
  const { toast } = useToast();
  const userRole = (session?.user as Record<string, unknown> | undefined)?.role as string | undefined;
  const sessionUserId = (session?.user as Record<string, unknown> | undefined)?.id as
    | string
    | undefined;
  const userPlan = (session?.user as Record<string, unknown> | undefined)?.plan as
    | AnyPlan
    | undefined;
  const canManage = userRole === "ADMIN" || userRole === "MANAGER";
  const isAdmin = userRole === "ADMIN";
  // Activity log surfaces the read-side audit trail on a per-member basis;
  // backed by the same Pro-plan gate as the org-wide audit trail.
  const canSeeActivity = isAdmin && hasAuditTrail(userPlan);
  // Growth features: earnings history and what a leaver is owed.
  const hasEarningsHistory = hasFeatureForEnum(userPlan ?? null, "earnings_history");
  const hasLeaverPay = hasFeatureForEnum(userPlan ?? null, "holiday_pay_calculator");

  const [activeTab, setActiveTab] = useState<"overview" | "activity">("overview");
  const [member, setMember] = useState<Member | null>(null);
  const [stats, setStats] = useState<EarningsStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showResendInvite, setShowResendInvite] = useState(false);
  const [resendInviteBusy, setResendInviteBusy] = useState(false);
  const [showRemoveMember, setShowRemoveMember] = useState(false);
  const [removeMemberBusy, setRemoveMemberBusy] = useState(false);
  // Their last day: today by default; past if recorded late, ahead while they
  // work their notice (src/lib/leavers.ts).
  const [lastDay, setLastDay] = useState(() =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date())
  );
  // What that date would cancel or cut short (src/lib/leavers.ts previewLeaving).
  type LeavingRow = { leaveType: string; startDate: string; endDate: string };
  const [leavingPreview, setLeavingPreview] = useState<{
    leaveCancelled: LeavingRow[];
    leaveCutShort: LeavingRow[];
    coverWithdrawn: number;
    inPast: boolean;
    /** Off sick past their last day: form SSP1 is due (src/lib/ssp1.ts). */
    ssp1: Ssp1Due | null;
  } | null>(null);
  const [leavingPreviewError, setLeavingPreviewError] = useState("");
  useEffect(() => {
    if (!showRemoveMember || !lastDay) return;
    let stale = false;
    fetch(`/api/team-members/${memberId}/leaving-preview?lastDay=${encodeURIComponent(lastDay)}`)
      .then(async (r) => {
        const data = await r.json().catch(() => null);
        if (stale) return;
        if (r.ok) {
          setLeavingPreview(data);
          setLeavingPreviewError("");
        } else {
          setLeavingPreview(null);
          setLeavingPreviewError(data?.error ?? "");
        }
      })
      .catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [showRemoveMember, lastDay, memberId]);
  const router = useRouter();

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [memberRes, earningsRes] = await Promise.all([
      fetch(`/api/team-members/${memberId}`),
      hasEarningsHistory ? fetch(`/api/team-members/${memberId}/earnings-history`) : null,
    ]);
    if (memberRes.ok) setMember(await memberRes.json());
    if (earningsRes?.ok) setStats(await earningsRes.json());
    setLoading(false);
  }, [memberId, hasEarningsHistory]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const existingDates = (stats?.entries ?? []).map((e) =>
    new Date(e.weekStartDate).toISOString().slice(0, 10)
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-32 animate-pulse rounded bg-sand" />
        <div className="h-32 animate-pulse rounded-lg bg-mist" />
        <div className="h-96 animate-pulse rounded-lg bg-mist" />
      </div>
    );
  }

  if (!member) {
    return (
      <div className="mx-auto max-w-4xl py-12 text-center">
        <p className="text-stone">Employee not found.</p>
        <Link href="/team" className="mt-4 inline-block text-sm text-brand hover:underline">
          ← Back to team
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/team"
          className="rounded-md p-1.5 text-stone hover:bg-mist hover:text-slate transition-colors"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-ink text-headline">{member.name}</h1>
          <p className="text-sm text-stone">{member.email}</p>
        </div>
      </div>

      {/* Tab strip — Activity log is Pro-plan + admin only */}
      {canSeeActivity && (
        <div
          role="tablist"
          aria-label="Employee profile sections"
          className="flex gap-1 border-b border-line"
        >
          {(
            [
              { id: "overview" as const, label: "Overview" },
              { id: "activity" as const, label: "Activity log" },
            ]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "border-b-2 border-brand text-brand-pressed"
                    : "border-b-2 border-transparent text-stone hover:text-slate"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {activeTab === "activity" && canSeeActivity && (
        <ActivityLog memberId={memberId} />
      )}

      {activeTab === "overview" && (<>
      {/* Member overview */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar name={member.name} size="lg" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={member.role === "ADMIN" ? "default" : "outline"}>
                  {enumLabel(member.role)}
                </Badge>
                <Badge variant="outline">{enumLabel(member.memberType)}</Badge>
                {member.isActive === false && (
                  <Badge variant="warning">
                    Left
                    {member.leftOn
                      ? ` ${new Date(member.leftOn).toLocaleDateString("en-GB", { timeZone: "UTC" })}`
                      : ""}
                  </Badge>
                )}
                {member.isActive !== false && member.leftOn && (
                  <Badge variant="warning">
                    Leaving {new Date(member.leftOn).toLocaleDateString("en-GB", { timeZone: "UTC" })}
                  </Badge>
                )}
                <Badge variant="outline">
                  Work country:{" "}
                  {member.workCountry
                    ? COUNTRY_NAMES[member.workCountry] ?? member.workCountry
                    : "Not set"}
                </Badge>
                {member.department && (
                  <Badge variant="outline">{member.department}</Badge>
                )}
              </div>
              <p className="mt-1 text-sm text-stone">
                {/* Wraps between facts, never inside one or before a dot. */}
                <span className="whitespace-nowrap">{formatEmploymentType(member.employmentType)} ·</span>{" "}
                <span className="whitespace-nowrap">
                  {member.fte ? fteLabel(member.fte) : `FTE ${member.fteRatio}`}
                  <TermHint term="fte" className="mx-0.5" /> ·
                </span>{" "}
                <span className="whitespace-nowrap">{member.daysWorkedPerWeek} days a week</span>
                {member.daysFromPattern ? " (from working pattern)" : ""}
              </p>
              {member.bradfordScore > 0 && (
                <p className="mt-1 text-xs text-stone">
                  Bradford Factor: {member.bradfordScore.toFixed(0)}
                </p>
              )}
            </div>
            <div className="flex w-full shrink-0 flex-wrap gap-2 sm:ml-auto sm:w-auto sm:justify-end">
              {canManage && member.isActive !== false && (sessionUserId === undefined || sessionUserId !== memberId) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowResendInvite(true)}
                  className="inline-flex h-8 items-center gap-1.5"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Resend invite email
                </Button>
              )}
              {isAdmin && (
                <a
                  href={`/api/team-members/${memberId}/export`}
                  download
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-paper px-3 text-sm font-medium text-slate hover:bg-mist transition-colors"
                  title="Subject Access Request (GDPR): download all data held about this employee"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export data (SAR)
                </a>
              )}
              {isAdmin && <TermHint term="sar" className="self-center" />}
              {isAdmin &&
                (sessionUserId === undefined || sessionUserId !== memberId) &&
                (member.isActive === false ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={removeMemberBusy}
                    onClick={async () => {
                      setRemoveMemberBusy(true);
                      const res = await fetch(`/api/team-members/${memberId}/rejoin`, { method: "POST" });
                      const data = (await res.json().catch(() => ({}))) as { error?: string };
                      setRemoveMemberBusy(false);
                      if (!res.ok) {
                        toast(data.error ?? "Couldn't mark them as rejoined", "error");
                        return;
                      }
                      toast(
                        `${member.name} is back on the team. Set their working pattern again, and rebook any leave that was cancelled when they left.`,
                        "success"
                      );
                      router.refresh();
                      window.location.reload();
                    }}
                    className="inline-flex h-8 items-center gap-1.5"
                  >
                    Mark as rejoined
                  </Button>
                ) : member.leftOn ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={removeMemberBusy}
                    onClick={async () => {
                      setRemoveMemberBusy(true);
                      const res = await fetch(`/api/team-members/${memberId}/rejoin`, { method: "POST" });
                      const data = (await res.json().catch(() => ({}))) as { error?: string };
                      setRemoveMemberBusy(false);
                      if (!res.ok) {
                        toast(data.error ?? "Couldn't cancel their leaving date", "error");
                        return;
                      }
                      toast(
                        `${member.name} is staying. Add their working pattern again; leave cancelled for after the leaving date stays cancelled.`,
                        "success"
                      );
                      window.location.reload();
                    }}
                    className="inline-flex h-8 items-center gap-1.5"
                  >
                    Cancel leaving date
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowRemoveMember(true)}
                    className="inline-flex h-8 items-center gap-1.5 border-short/25 text-short hover:bg-short-wash"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Mark as left
                  </Button>
                ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={showResendInvite}
        onClose={() => {
          if (!resendInviteBusy) setShowResendInvite(false);
        }}
        title="Resend invite email?"
      >
        <p className="text-sm text-slate">
          We will email <strong>{member.email}</strong> the same welcome message as a new invite,
          with a <strong>new temporary password</strong>. Their previous password will stop working.
        </p>
        <p className="mt-2 text-xs text-stone">
          Use this if they did not receive the first email or cannot log in. You can resend a limited
          number of times per hour.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={resendInviteBusy}
            onClick={() => setShowResendInvite(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={resendInviteBusy}
            onClick={async () => {
              setResendInviteBusy(true);
              try {
                const res = await fetch(`/api/team-members/${memberId}/resend-invite`, {
                  method: "POST",
                });
                const data = (await res.json().catch(() => ({}))) as { error?: string };
                if (!res.ok) {
                  toast(data.error ?? "Could not resend invite", "error");
                  return;
                }
                toast("Invite email sent. They will receive a new temporary password.", "success");
                setShowResendInvite(false);
              } catch {
                toast("Something went wrong", "error");
              } finally {
                setResendInviteBusy(false);
              }
            }}
          >
            {resendInviteBusy ? "Sending…" : "Send invite email"}
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={showRemoveMember}
        onClose={() => {
          if (!removeMemberBusy) setShowRemoveMember(false);
        }}
        title={`When is ${member.name}'s last day?`}
      >
        <Input
          id="lastDay"
          label="Last day of employment"
          type="date"
          value={lastDay}
          onChange={(e) => setLastDay(e.target.value)}
        />
        {leavingPreviewError && <p className="mt-2 text-sm text-short">{leavingPreviewError}</p>}
        {leavingPreview?.inPast && (
          <p className="mt-3 rounded-md border border-rest/25 bg-rest-wash px-3 py-2 text-sm text-rest">
            This date is in the past, so {member.name} becomes former staff as soon as you save:
            they can&apos;t sign in and leave from {new Date(`${lastDay}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC" })}{" "}
            onwards is treated as after they left.
          </p>
        )}
        {leavingPreview &&
          (leavingPreview.leaveCancelled.length > 0 ||
            leavingPreview.leaveCutShort.length > 0 ||
            leavingPreview.coverWithdrawn > 0) && (
            <div className="mt-3 rounded-md border border-line bg-mist px-3 py-2 text-xs text-slate">
              <p className="font-medium text-ink">This will also:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {leavingPreview.leaveCancelled.map((r) => (
                  <li key={`c${r.startDate}`}>
                    Cancel {r.leaveType}, {new Date(`${r.startDate}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC" })} –{" "}
                    {new Date(`${r.endDate}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC" })}
                  </li>
                ))}
                {leavingPreview.leaveCutShort.map((r) => (
                  <li key={`s${r.startDate}`}>
                    End {r.leaveType} (from {new Date(`${r.startDate}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC" })}) on their last day
                    {/sick/i.test(r.leaveType) ? ", and recalculate SSP" : ""}
                  </li>
                ))}
                {leavingPreview.coverWithdrawn > 0 && (
                  <li>
                    Withdraw {leavingPreview.coverWithdrawn} cover shift{leavingPreview.coverWithdrawn === 1 ? "" : "s"} they&apos;d offered or accepted
                  </li>
                )}
              </ul>
              <p className="mt-1">Cancelled leave stays cancelled if they rejoin.</p>
            </div>
          )}
        {leavingPreview?.ssp1 && (
          <p className="mt-3 rounded-md border border-rest/25 bg-rest-wash px-3 py-2 text-sm text-rest">
            {member.name} is off sick past this date. {ssp1Summary(leavingPreview.ssp1)} Tick &ldquo;
            {leavingPreview.ssp1.reason}&rdquo;{" "}
            <a href={SSP1_FORM_URL} target="_blank" rel="noopener noreferrer" className="font-medium underline">
              Form SSP1 on GOV.UK
            </a>
          </p>
        )}
        <p className="mt-3 text-sm text-slate">
          {lastDay > new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date()) ? (
            <>
              <strong>{member.name}</strong> stays on the team until then, and is marked as left
              the day after. Now: their working pattern ends after that day, leave and cover
              booked after it are cancelled, and leave running past it is cut short.
            </>
          ) : (
            <>
              <strong>{member.name}</strong> can&apos;t sign in from now and won&apos;t appear on
              the team or count towards cover. Their working pattern ends after their last day,
              leave and cover after it are cancelled, and leave running past it is cut short.
            </>
          )}
        </p>
        <p className="mt-2 text-xs text-slate">
          Their records are kept: the law requires holiday and holiday pay records for 6 years.
          They&apos;re removed automatically 6 years after leaving (right-to-work checks after 2).
          If they come back, mark them as rejoined.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={removeMemberBusy}
            onClick={() => setShowRemoveMember(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            variant="destructive"
            disabled={removeMemberBusy || !!leavingPreviewError}
            onClick={async () => {
              setRemoveMemberBusy(true);
              try {
                const res = await fetch(`/api/team-members/${memberId}`, {
                  method: "DELETE",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ lastDay }),
                });
                const data = (await res.json().catch(() => ({}))) as {
                  error?: string;
                  leftNow?: boolean;
                  ssp1?: Ssp1Due | null;
                };
                if (!res.ok) {
                  toast(data.error ?? "Could not remove member", "error");
                  return;
                }
                setShowRemoveMember(false);
                // Still off sick past their last day: the form is the next step
                // (the dialog said so too; a leaving date later reloads the page).
                const ssp1Link = data.ssp1 ? { href: SSP1_FORM_URL, label: "Form SSP1 on GOV.UK" } : undefined;
                const ssp1Text = data.ssp1 ? ` ${ssp1Summary(data.ssp1)}` : "";
                if (data.leftNow) {
                  // One fewer may bring the team within its plan (overPlan).
                  await updateSession();
                  toast(`${member.name} has been marked as left. Their records are kept.${ssp1Text}`, "success", ssp1Link);
                  router.push("/team");
                } else {
                  toast(`${member.name} is leaving on ${new Date(`${lastDay}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC" })}.`, "success");
                  window.location.reload();
                }
              } catch {
                toast("Something went wrong", "error");
              } finally {
                setRemoveMemberBusy(false);
              }
            }}
          >
            {removeMemberBusy ? "Saving…" : "Save leaving date"}
          </Button>
        </div>
      </Dialog>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
      {/* Leaving: holiday built up and owed at their last day */}
      {member.leftOn && canManage && hasLeaverPay && <HolidayOnLeavingCard memberId={memberId} />}

      <WorkPatternCard memberId={memberId} canManage={canManage} />

      {/* Right-to-work checks (UK, admins and managers) */}
      {member.workCountry === "GB" && canManage && <RightToWorkCard memberId={memberId} />}

      {/* 48-hour week opt-out (UK, admins and managers) */}
      {member.workCountry === "GB" && canManage && (
        <WorkingTimeOptOutCard
          memberId={memberId}
          optOutFrom={member.workingTimeOptOutFrom}
          optOutUntil={member.workingTimeOptOutUntil}
          onSaved={() => window.location.reload()}
        />
      )}

      {/* Unpaid parental leave is per child (UK) */}
      {member.workCountry === "GB" && <ChildrenCard memberId={memberId} />}

      </div>

      {/* Holiday pay earnings history (UK-only) */}
      {member.workCountry === "GB" && hasEarningsHistory && (
      <Card id="earnings-history">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-brand" />
            Holiday pay earnings history
          </CardTitle>
          <CardDescription>
            UK Working Time Regulations require holiday pay to reflect normal remuneration averaged
            over the last 52 paid weeks. Manage earnings history below.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {canManage && (
            <CsvImport
              memberId={memberId}
              existingDates={existingDates}
              onImported={(s) => setStats(s)}
            />
          )}

          {/* Summary stats */}
          {stats && stats.weeksOnRecord > 0 && (
            <div className="flex flex-wrap gap-4 rounded-md border border-line bg-mist px-4 py-3 text-sm">
              <div>
                <span className="text-stone">Weeks on record: </span>
                <span className="font-medium text-ink">{stats.weeksOnRecord}</span>
                {stats.paidWeeksCount < stats.weeksOnRecord && (
                  <span className="ml-1 text-stone">
                    ({stats.paidWeeksCount} paid)
                  </span>
                )}
              </div>
              <div>
                <span className="text-stone">Current average daily rate: </span>
                <span className="font-semibold text-ink">
                  {stats.averageDailyRate !== null
                    ? fmtMoney(stats.averageDailyRate)
                    : "Not known yet"}
                </span>
              </div>
            </div>
          )}

          {/* Table or empty state */}
          {!stats || stats.weeksOnRecord === 0 ? (
            <div className="rounded-md border border-dashed border-rest/25 bg-rest-wash py-8 text-center">
              <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-rest" />
              <p className="text-sm font-medium text-rest">No earnings history yet</p>
              <p className="mt-1 text-xs text-rest">
                {member.employmentType === "ZERO_HOURS"
                  ? "Zero-hours holiday pay must use the 52-week earnings average. Add weekly earnings before calculating holiday pay."
                  : "Add weekly earnings below to enable legally compliant holiday pay calculations."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-md border border-line">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-mist text-left text-xs font-medium text-stone">
                    <th className="px-3 py-2">Week starting</th>
                    <th className="px-3 py-2">Gross earnings</th>
                    <th className="px-3 py-2">Hours worked</th>
                    <th className="px-3 py-2">Zero pay week</th>
                    {canManage && <th className="px-3 py-2">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {stats.entries
                    .slice()
                    .sort(
                      (a, b) =>
                        new Date(b.weekStartDate).getTime() -
                        new Date(a.weekStartDate).getTime()
                    )
                    .map((entry) =>
                      canManage ? (
                        <EarningsRow
                          key={entry.id}
                          entry={entry}
                          memberId={memberId}
                          onUpdated={(s) => setStats(s)}
                          onDeleted={(s) => setStats(s)}
                        />
                      ) : (
                        <tr key={entry.id} className="border-b border-line">
                          <td className="px-3 py-2 text-ink">{fmt(entry.weekStartDate)}</td>
                          <td className="px-3 py-2 text-ink">
                            {entry.isZeroPayWeek ? "None" : fmtMoney(entry.grossEarnings)}
                          </td>
                          <td className="px-3 py-2 text-ink">
                            {entry.isZeroPayWeek ? "None" : Number(entry.hoursWorked).toFixed(1)}
                          </td>
                          <td className="px-3 py-2">
                            {entry.isZeroPayWeek ? (
                              <Badge variant="warning">Zero pay</Badge>
                            ) : (
                              <span className="text-stone">No</span>
                            )}
                          </td>
                        </tr>
                      )
                    )}
                </tbody>
              </table>
            </div>
          )}

          {canManage && (
            <AddWeekForm
              memberId={memberId}
              existingDates={existingDates}
              onAdded={(s) => setStats(s)}
            />
          )}
        </CardContent>
      </Card>
      )}
      </>)}
    </div>
  );
}
