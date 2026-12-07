"use client";

import {
  CALENDAR_LEAVE_YEAR,
  companyCarryOverExpiry,
  expiryDateError,
  lastExpiryDay,
  leaveYearBounds,
  leaveYearLabel,
  leaveYearOf,
  type LeaveYearStart,
} from "@/lib/leave-year";
import { useState, useEffect, useCallback, useMemo } from "react";
import { allowanceLabel } from "@/lib/leave-type-labels";
import { glossaryKeyForLeaveType } from "@/lib/glossary";
import { TermHint } from "@/components/ui/term-hint";
import { peopleOnSspToday, type UkComplianceReport } from "@/lib/uk-compliance-columns";
import { useSession } from "next-auth/react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { LEAVE_COLOR, leaveTypeColor } from "@/lib/leave-colors";
import { useAssistantSettings } from "@/components/assistant/assistant-provider";
import { Plus, MessageSquare, CheckCircle, XCircle, User, ChevronRight, SquareKanban, ExternalLink, Unlink, Pencil, Trash2, AlertTriangle, Banknote, MapPin, CreditCard, MessageCircleQuestion } from "lucide-react";
import { EarningsCoveragePanel } from "@/components/settings/earnings-coverage-panel";
import { Select } from "@/components/ui/select";
import { cn, enumLabel } from "@/lib/utils";

type LeaveCategory = "PAID" | "UNPAID" | "STATUTORY";

type LeaveType = {
  id: string;
  name: string;
  color: string;
  isPaid: boolean;
  defaultDays: number;
  allowanceUnit?: "DAYS" | "WEEKS";
  category: LeaveCategory;
  requiresEvidence: boolean;
  minNoticeDays: number;
  applyProRata: boolean;
  countryCode: string | null;
};

type SlackStatus = {
  configured: boolean;
  connected: boolean;
  botName: string | null;
  teamName?: string | null;
  channel: string | null;
  connectedBy?: string | null;
  error?: string;
};

type JiraStatus = {
  configured: boolean;
  connected: boolean;
  siteUrl: string | null;
  connectedBy: string | null;
};

const fmtUtcDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "2026/27, 1 April 2026 to 31 March 2027" for the year containing today. */
function describeLeaveYear(start: LeaveYearStart, opts: { short?: boolean } = {}): string {
  const year = leaveYearOf(new Date(), start);
  if (opts.short) {
    return new Date(Date.UTC(2000, start.month - 1, start.day)).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    });
  }
  const { start: from, end: to } = leaveYearBounds(year, start);
  return `${leaveYearLabel(year, start)}, ${fmtUtcDate(from)} to ${fmtUtcDate(to)}`;
}

/** A typed number as is (blank is NaN), so the API can refuse 12.5 rather than parseInt cutting it to 12. */
const typedNumber = (v: string) => (v.trim() === "" ? NaN : Number(v));

const MONTH_OPTIONS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
].map((label, i) => ({ value: String(i + 1), label }));

type OrgSettings = {
  ukBankHolidayInclusive: boolean;
  ukBankHolidayRegion: "ENGLAND_WALES" | "SCOTLAND" | "NORTHERN_IRELAND";
  ukCarryOverEnabled: boolean;
  ukCarryOverMax: number;
  ukCarryOverExpiryMonth: number;
  ukCarryOverExpiryDay: number;
  leaveYearStartMonth: number;
  leaveYearStartDay: number;
  dataResidency: "UK" | "EU" | "US";
  maxAdminUsers: number;
  regionsEnabled: boolean;
  industry: string | null;
  hasUkEmployees: boolean;
  missingWorkLocationCount: number;
  deletionScheduledFor: string | null;
};

const DELETION_DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

type LeavePolicy = {
  id: string;
  countryCode: string;
  annualAllowance: number;
  carryOverMax: number;
  leaveType: { id: string; name: string; color: string };
};

type EarningsCoverage = {
  id: string;
  name: string;
  email: string;
  countryCode: string;
  department: string | null;
  employmentType: string;
  totalWeeks: number;
  paidWeeks: number;
  lastWeekStartDate: string | null;
  hasAnyHistory: boolean;
};

type UKComplianceReport = UkComplianceReport;

export default function SettingsPage() {
  const assistant = useAssistantSettings();
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(LEAVE_COLOR);
  const [newDays, setNewDays] = useState("20");
  const [newIsPaid, setNewIsPaid] = useState(true);
  const [newCategory, setNewCategory] = useState<LeaveCategory>("PAID");
  const [newRequiresEvidence, setNewRequiresEvidence] = useState(false);
  const [newMinNoticeDays, setNewMinNoticeDays] = useState("0");
  const [newApplyProRata, setNewApplyProRata] = useState(false);
  const [newCountryCode, setNewCountryCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [slackStatus, setSlackStatus] = useState<SlackStatus | null>(null);
  const [jiraStatus, setJiraStatus] = useState<JiraStatus | null>(null);
  const [disconnectingJira, setDisconnectingJira] = useState(false);
  const [disconnectingSlack, setDisconnectingSlack] = useState(false);
  const [slackChannelInput, setSlackChannelInput] = useState("");
  const [savingSlackChannel, setSavingSlackChannel] = useState(false);
  const [orgSettings, setOrgSettings] = useState<OrgSettings | null>(null);
  // Local draft strings for number inputs in the UK compliance section so
  // the user can freely edit (delete digits, etc.) without triggering a save
  // on every keystroke. Values are committed on blur.
  const [carryOverMaxDraft, setCarryOverMaxDraft] = useState<string | null>(null);
  const [expiryDayDraft, setExpiryDayDraft] = useState<string | null>(null);
  // The leave year start is a team-wide change: picked as a draft, then
  // confirmed, and saved once (month and day together).
  const [leaveYearDraft, setLeaveYearDraft] = useState<LeaveYearStart>(CALENDAR_LEAVE_YEAR);
  const [confirmingLeaveYear, setConfirmingLeaveYear] = useState(false);
  const [savingLeaveYear, setSavingLeaveYear] = useState(false);
  const [ukReport, setUkReport] = useState<UKComplianceReport | null>(null);
  const [ukReportLoading, setUkReportLoading] = useState(false);

  const [editingType, setEditingType] = useState<LeaveType | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState(LEAVE_COLOR);
  const [editDays, setEditDays] = useState("20");
  const [editIsPaid, setEditIsPaid] = useState(true);
  const [editCategory, setEditCategory] = useState<LeaveCategory>("PAID");
  const [editRequiresEvidence, setEditRequiresEvidence] = useState(false);
  const [editMinNoticeDays, setEditMinNoticeDays] = useState("0");
  const [editApplyProRata, setEditApplyProRata] = useState(false);
  const [editCountryCode, setEditCountryCode] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  const [earningsCoverage, setEarningsCoverage] = useState<EarningsCoverage[] | null>(null);
  const [enablingUkStatutory, setEnablingUkStatutory] = useState(false);

  const [confirmRegionsEnable, setConfirmRegionsEnable] = useState(false);
  const [cancelingDeletion, setCancelingDeletion] = useState(false);

  const [policies, setPolicies] = useState<LeavePolicy[]>([]);
  const [showAddPolicy, setShowAddPolicy] = useState(false);
  const [newPolicyType, setNewPolicyType] = useState("");
  const [newPolicyCountry, setNewPolicyCountry] = useState("GB");
  const [newPolicyAllowance, setNewPolicyAllowance] = useState("28");
  const [newPolicyCarryOver, setNewPolicyCarryOver] = useState("0");
  const [savingPolicy, setSavingPolicy] = useState(false);

  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status: sessionStatus } = useSession();
  const user = session?.user as Record<string, unknown> | undefined;
  const userRole = user?.role as string | undefined;
  const orgName = user?.organizationName as string | undefined;
  const isAdmin = userRole === "ADMIN";
  const canManage =
    sessionStatus === "authenticated" &&
    (userRole === "ADMIN" || userRole === "MANAGER");
  const userPlan = user?.plan as string | undefined;
  // Custom leave type creation is gated on Scale+. Editing existing types
  // is universally allowed for admins. Trial inherits Pro-bundle access.
  const canCreateCustomLeaveType =
    userPlan === "SCALE" || userPlan === "PRO" || userPlan === "TRIAL";

  const needsUkStatutorySetup = useMemo(
    () =>
      Boolean(orgSettings?.hasUkEmployees) &&
      leaveTypes.length > 0 &&
      !leaveTypes.some((lt) => lt.name.includes("SSP")),
    [orgSettings?.hasUkEmployees, leaveTypes]
  );

  const fetchLeaveTypes = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/leave-types");
    if (res.ok) {
      setLeaveTypes(await res.json());
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isAdmin) fetchLeaveTypes();
  }, [isAdmin, fetchLeaveTypes]);

  const refreshSlackStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/slack/status");
      if (res.ok) {
        const data = await res.json();
        setSlackStatus(data);
        if (data.channel) setSlackChannelInput(data.channel);
      }
    } catch {
      // Silently fail
    }
  }, []);

  useEffect(() => {
    void refreshSlackStatus();
  }, [refreshSlackStatus]);

  useEffect(() => {
    if (searchParams.get("slack_connected") === "true") {
      toast("Slack connected", "success");
      void refreshSlackStatus();
      router.replace("/settings");
    }
    const slackError = searchParams.get("slack_error");
    if (slackError) {
      const messages: Record<string, string> = {
        forbidden: "Only admins can connect Slack",
        missing_params: "Slack authorisation was incomplete",
        invalid_state: "Slack authorisation expired. Try again",
        token_exchange_failed: "Could not complete Slack authorisation",
        invalid_response: "Unexpected response from Slack",
        workspace_already_linked:
          "This Slack workspace is already linked to another Coverboard team",
        unknown: "Something went wrong connecting Slack",
      };
      toast(messages[slackError] ?? "Could not connect Slack", "error");
      router.replace("/settings");
    }
  }, [searchParams, toast, refreshSlackStatus, router]);

  useEffect(() => {
    if (!canManage) return;
    async function fetchOrgSettings() {
      try {
        const res = await fetch("/api/organization/settings");
        if (res.ok) {
          const data = await res.json();
          setOrgSettings(data);
          setCarryOverMaxDraft(String(data.ukCarryOverMax));
          setExpiryDayDraft(String(data.ukCarryOverExpiryDay));
        }
      } catch {
        // ignore
      }
    }
    void fetchOrgSettings();
  }, [canManage]);

  useEffect(() => {
    if (!canManage) {
      setUkReport(null);
      setUkReportLoading(false);
      return;
    }
    let cancelled = false;
    async function fetchUkReport() {
      setUkReportLoading(true);
      try {
        const res = await fetch("/api/reports/uk-compliance");
        if (cancelled) return;
        if (res.ok) {
          setUkReport(await res.json());
        } else {
          setUkReport(null);
        }
      } catch {
        if (!cancelled) setUkReport(null);
      } finally {
        if (!cancelled) setUkReportLoading(false);
      }
    }
    void fetchUkReport();
    return () => {
      cancelled = true;
    };
  }, [canManage]);

  useEffect(() => {
    if (!canManage) {
      setEarningsCoverage(null);
      return;
    }
    async function fetchCoverage() {
      if (!orgSettings?.hasUkEmployees) {
        setEarningsCoverage(null);
        return;
      }
      try {
        const res = await fetch("/api/weekly-earnings/coverage");
        if (res.ok) {
          const data = await res.json();
          setEarningsCoverage(data.employees);
        }
      } catch {
        // ignore
      }
    }
    void fetchCoverage();
  }, [canManage, orgSettings?.hasUkEmployees]);

  async function refreshOrgSettings() {
    try {
      const res = await fetch("/api/organization/settings");
      if (res.ok) {
        const data = await res.json();
        setOrgSettings(data);
        setCarryOverMaxDraft(String(data.ukCarryOverMax));
        setExpiryDayDraft(String(data.ukCarryOverExpiryDay));
      }
    } catch {
      // ignore
    }
  }

  async function handleCancelDeletion() {
    setCancelingDeletion(true);
    try {
      const res = await fetch("/api/account/delete/cancel", { method: "POST" });
      if (res.ok) {
        toast("Deletion cancelled. Your data is safe", "success");
        await refreshOrgSettings();
      } else if (res.status === 409) {
        // The only 409 is a locked team: its plan has ended, and only paying
        // keeps its data.
        toast("Your plan has ended, so only adding a payment method stops the deletion.", "error", {
          href: "/settings/billing",
          label: "Go to Billing",
        });
      } else {
        toast("Could not cancel deletion", "error");
      }
    } finally {
      setCancelingDeletion(false);
    }
  }

  async function saveOrgSettings(next: Partial<OrgSettings>, savedMessage = "Settings updated"): Promise<boolean> {
    if (!orgSettings) return false;
    const previous = orgSettings;
    setOrgSettings({ ...orgSettings, ...next });
    const res = await fetch("/api/organization/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    if (!res.ok) {
      // Show what's actually saved, not the change that failed.
      setOrgSettings(previous);
      const data = await res.json().catch(() => null);
      toast(data?.error ?? "Failed to save settings", "error");
      return false;
    }
    toast(savedMessage, "success");
    return true;
  }

  const savedLeaveYear: LeaveYearStart = orgSettings
    ? { month: orgSettings.leaveYearStartMonth, day: orgSettings.leaveYearStartDay }
    : CALENDAR_LEAVE_YEAR;
  const leaveYearChanged =
    leaveYearDraft.month !== savedLeaveYear.month || leaveYearDraft.day !== savedLeaveYear.day;

  // Drafts follow the saved value when it loads or changes.
  useEffect(() => {
    if (orgSettings) {
      setLeaveYearDraft({ month: orgSettings.leaveYearStartMonth, day: orgSettings.leaveYearStartDay });
    }
  }, [orgSettings?.leaveYearStartMonth, orgSettings?.leaveYearStartDay]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    async function checkJira() {
      try {
        const res = await fetch("/api/jira/status");
        if (res.ok) {
          setJiraStatus(await res.json());
        }
      } catch {
        // Silently fail
      }
    }
    checkJira();
  }, []);

  const fetchPolicies = useCallback(async () => {
    try {
      const res = await fetch("/api/leave-policies");
      if (res.ok) setPolicies(await res.json());
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (isAdmin) fetchPolicies();
  }, [isAdmin, fetchPolicies]);

  function openEditType(lt: LeaveType) {
    setEditingType(lt);
    setEditName(lt.name);
    setEditColor(leaveTypeColor(lt));
    setEditDays(String(lt.defaultDays));
    setEditIsPaid(lt.isPaid);
    setEditCategory(lt.category);
    setEditRequiresEvidence(lt.requiresEvidence);
    setEditMinNoticeDays(String(lt.minNoticeDays));
    setEditApplyProRata(lt.applyProRata);
    setEditCountryCode(lt.countryCode ?? "");
  }

  async function handleEditLeaveType(e: React.FormEvent) {
    e.preventDefault();
    if (!editingType) return;
    setEditSaving(true);
    const res = await fetch(`/api/leave-types/${editingType.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editName,
        color: editColor,
        isPaid: editIsPaid,
        defaultDays: typedNumber(editDays),
        category: editCategory,
        requiresEvidence: editRequiresEvidence,
        minNoticeDays: typedNumber(editMinNoticeDays) || 0,
        applyProRata: editApplyProRata,
        countryCode: editCountryCode.trim() || null,
      }),
    });
    if (res.ok) {
      toast("Leave type updated", "success");
      setEditingType(null);
      fetchLeaveTypes();
    } else {
      const data = await res.json().catch(() => null);
      toast(data?.error ?? "Failed to update", "error");
    }
    setEditSaving(false);
  }

  async function handleEnableUkStatutory() {
    setEnablingUkStatutory(true);
    try {
      const res = await fetch("/api/organization/uk-statutory", { method: "POST" });
      if (res.ok) {
        toast("UK statutory leave types enabled", "success");
        await Promise.all([fetchLeaveTypes(), fetchPolicies()]);
      } else {
        toast("Could not enable UK statutory leave types", "error");
      }
    } finally {
      setEnablingUkStatutory(false);
    }
  }

  async function handleDeleteLeaveType(lt: LeaveType) {
    if (!confirm(`Delete leave type "${lt.name}"? This cannot be undone.`)) {
      return;
    }
    const res = await fetch(`/api/leave-types/${lt.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast("Leave type deleted", "success");
      fetchLeaveTypes();
      fetchPolicies();
    } else {
      const data = await res.json().catch(() => null);
      toast(data?.error ?? "Failed to delete", "error");
    }
  }

  async function handleAddPolicy(e: React.FormEvent) {
    e.preventDefault();
    setSavingPolicy(true);
    const res = await fetch("/api/leave-policies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        leaveTypeId: newPolicyType,
        countryCode: newPolicyCountry.toUpperCase(),
        annualAllowance: typedNumber(newPolicyAllowance),
        carryOverMax: typedNumber(newPolicyCarryOver),
      }),
    });
    if (res.ok) {
      toast("Policy added", "success");
      setShowAddPolicy(false);
      setNewPolicyType("");
      setNewPolicyAllowance("28");
      setNewPolicyCarryOver("0");
      fetchPolicies();
    } else {
      const data = await res.json().catch(() => null);
      toast(data?.error ?? "Failed to add policy", "error");
    }
    setSavingPolicy(false);
  }

  async function handleUpdatePolicy(
    id: string,
    patch: { annualAllowance?: number; carryOverMax?: number }
  ) {
    const res = await fetch(`/api/leave-policies/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      toast("Policy updated", "success");
      fetchPolicies();
      return true;
    }
    const data = await res.json().catch(() => null);
    toast(data?.error ?? "Failed to update", "error");
    return false;
  }

  async function handleDeletePolicy(id: string) {
    if (!confirm("Delete this country policy?")) return;
    const res = await fetch(`/api/leave-policies/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Policy deleted", "success");
      fetchPolicies();
    } else {
      toast("Failed to delete", "error");
    }
  }

  async function handleAddLeaveType(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const res = await fetch("/api/leave-types", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName,
        color: newColor,
        isPaid: newIsPaid,
        defaultDays: typedNumber(newDays),
        category: newCategory,
        requiresEvidence: newRequiresEvidence,
        minNoticeDays: typedNumber(newMinNoticeDays) || 0,
        applyProRata: newApplyProRata,
        countryCode: newCountryCode.trim() || null,
      }),
    });

    if (res.ok) {
      toast("Leave type added", "success");
      setShowAdd(false);
      setNewName("");
      setNewColor(LEAVE_COLOR);
      setNewDays("20");
      setNewIsPaid(true);
      setNewCategory("PAID");
      setNewRequiresEvidence(false);
      setNewMinNoticeDays("0");
      setNewApplyProRata(false);
      setNewCountryCode("");
      fetchLeaveTypes();
    } else {
      const data = await res.json().catch(() => null);
      toast(data?.error ?? "Failed to add leave type", "error");
    }

    setSaving(false);
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
      <div className="col-span-full">
        <h1 className="text-ink text-headline">Settings</h1>
        <p className="text-sm text-stone">
          Manage your organisation and leave policies
        </p>
      </div>

      <div className="col-span-full grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-6">
      {/* Profile link */}
      <Link href="/settings/profile" className="block">
        <Card className="h-full cursor-pointer transition-colors hover:bg-mist">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-wash text-brand">
                  <User size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">Profile &amp; account</p>
                  <p className="text-xs text-stone">Edit your name, change your password</p>
                </div>
              </div>
              <ChevronRight size={18} className="shrink-0 text-stone" />
            </div>
          </CardContent>
        </Card>
      </Link>

      {/* Billing link (admin only) */}
      {isAdmin && (
        <Link href="/settings/billing" className="block">
          <Card className="h-full cursor-pointer transition-colors hover:bg-mist">
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-wash text-brand">
                    <CreditCard size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">Billing &amp; plan</p>
                    <p className="text-xs text-stone">Manage your subscription, invoices, and payment method</p>
                  </div>
                </div>
                <ChevronRight size={18} className="shrink-0 text-stone" />
              </div>
            </CardContent>
          </Card>
        </Link>
      )}

      {/* Ask Coverboard link (admin only, once it's released) */}
      {isAdmin && assistant?.config.released && (
        <Link href="/settings/assistant" className="block">
          <Card className="h-full cursor-pointer transition-colors hover:bg-mist">
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-wash text-brand">
                    <MessageCircleQuestion size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">Ask Coverboard</p>
                    <p className="text-xs text-stone">The leave assistant: turn it on, add your policy, see questions it couldn&apos;t answer</p>
                  </div>
                </div>
                <ChevronRight size={18} className="shrink-0 text-stone" />
              </div>
            </CardContent>
          </Card>
        </Link>
      )}

      {/* Locations link */}
      {canManage && orgSettings?.regionsEnabled && (
        <Link href="/settings/regions" className="block">
          <Card className="h-full cursor-pointer transition-colors hover:bg-mist">
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-wash text-brand">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">Locations</p>
                    <p className="text-xs text-stone">Group team members by location and set minimum cover levels</p>
                  </div>
                </div>
                <ChevronRight size={18} className="shrink-0 text-stone" />
              </div>
            </CardContent>
          </Card>
        </Link>
      )}

      </div>

      {/* Short cards, packed into two columns on wide screens. */}
      <div className="col-span-full -mb-6 gap-6 xl:mb-0 xl:columns-2 [&>*]:mb-6 [&>*]:break-inside-avoid">
      {/* Organisation info */}
      <Card>
        <CardHeader>
          <CardTitle>Organisation</CardTitle>
          <CardDescription>Your team information</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-stone">Name</span>
              <span className="text-sm font-medium">{orgName ?? "Not set"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-stone">Your role</span>
              <Badge variant={userRole === "ADMIN" ? "default" : "outline"}>
                {userRole ? enumLabel(userRole) : "Not set"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {orgSettings && isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Optional features</CardTitle>
            <CardDescription>
              Toggle add-on capabilities for your organisation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start justify-between gap-4 rounded-md border border-line p-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-brand" />
                  <p className="text-sm font-medium text-ink">
                    Cover by location
                  </p>
                </div>
                <p className="mt-1 text-xs text-stone">
                  Group employees by region, set minimum cover levels, and surface cover warnings on the calendar and leave reviews.
                </p>
              </div>
              <label className="inline-flex shrink-0 items-center">
                <input
                  type="checkbox"
                  checked={orgSettings.regionsEnabled}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setConfirmRegionsEnable(true);
                    } else {
                      saveOrgSettings({ regionsEnabled: false });
                    }
                  }}
                  className="h-4 w-4 rounded border-line text-brand focus:ring-brand"
                />
              </label>
            </div>
          </CardContent>
        </Card>
      )}

      {orgSettings && orgSettings.missingWorkLocationCount > 0 && canManage && (
        <div className="rounded-md border border-rest/25 bg-rest-wash px-4 py-3 text-sm text-rest">
          We&apos;ve added work country to employee profiles. Please update your
          team&apos;s work countries to ensure the right compliance features are
          shown for your account.{" "}
          <Link href="/team" className="font-medium underline hover:no-underline">
            Update now &rarr;
          </Link>
        </div>
      )}

      {orgSettings && isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Leave year</CardTitle>
            <CardDescription>
              When your holiday year starts. Allowances, part-year starters,
              carry-over, bank holidays and usage all count from this date.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Select
                id="leaveYearStartMonth"
                label="Starts in"
                value={String(leaveYearDraft.month)}
                onChange={(e) => {
                  setLeaveYearDraft({ ...leaveYearDraft, month: parseInt(e.target.value, 10) });
                  setConfirmingLeaveYear(false);
                }}
                options={MONTH_OPTIONS}
              />
              <Select
                id="leaveYearStartDay"
                label="On day"
                value={String(leaveYearDraft.day)}
                onChange={(e) => {
                  setLeaveYearDraft({ ...leaveYearDraft, day: parseInt(e.target.value, 10) });
                  setConfirmingLeaveYear(false);
                }}
                options={Array.from({ length: 28 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))}
              />
            </div>
            <p className="text-xs text-stone">
              Your current leave year: {describeLeaveYear(savedLeaveYear)}.
            </p>
            {leaveYearChanged && !confirmingLeaveYear && (
              <div className="flex gap-2">
                <Button type="button" size="sm" onClick={() => setConfirmingLeaveYear(true)}>
                  Change leave year
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setLeaveYearDraft(savedLeaveYear)}
                >
                  Cancel
                </Button>
              </div>
            )}
            {leaveYearChanged && confirmingLeaveYear && (
              <div className="space-y-2 rounded-md border border-rest/25 bg-rest-wash p-3 text-sm text-rest">
                <p className="font-semibold">Change your leave year?</p>
                <p>
                  {describeLeaveYear(savedLeaveYear)}
                  <br />→ {describeLeaveYear(leaveYearDraft)}
                </p>
                <ul className="list-disc space-y-0.5 pl-5 text-xs">
                  <li>
                    Everyone&apos;s balance moves to the new dates straight away:
                    allowances, part-year starters, bank holidays and leave used.
                  </li>
                  <li>
                    Carry-over expiry dates that haven&apos;t passed are worked
                    out again from the new year end.
                    {orgSettings.ukCarryOverEnabled &&
                      ` Your carry-over expiry is ${new Date(
                        Date.UTC(2000, orgSettings.ukCarryOverExpiryMonth - 1, orgSettings.ukCarryOverExpiryDay)
                      ).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}: check it still suits the new year.`}
                  </li>
                  <li>Run the year-end rollover for the year that&apos;s closing first.</li>
                  <li>
                    You can change it back later, but carry-over that expires
                    in the meantime won&apos;t come back.
                  </li>
                </ul>
                <div className="flex gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    disabled={savingLeaveYear}
                    onClick={async () => {
                      setSavingLeaveYear(true);
                      const ok = await saveOrgSettings({
                        leaveYearStartMonth: leaveYearDraft.month,
                        leaveYearStartDay: leaveYearDraft.day,
                      });
                      setSavingLeaveYear(false);
                      if (ok) setConfirmingLeaveYear(false);
                    }}
                  >
                    {savingLeaveYear ? "Saving…" : "Yes, change it"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={savingLeaveYear}
                    onClick={() => {
                      setLeaveYearDraft(savedLeaveYear);
                      setConfirmingLeaveYear(false);
                    }}
                  >
                    Keep {describeLeaveYear(savedLeaveYear, { short: true })}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {canManage && (ukReportLoading || ukReport) && (
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0 space-y-1.5">
                <CardTitle>UK Compliance</CardTitle>
                <CardDescription>
                  Holiday usage, absence triggers, SSP, and parental leave tracking
                </CardDescription>
              </div>
              {ukReport && (
                <Link
                  href="/reports"
                  className="shrink-0 text-sm font-medium text-brand hover:underline"
                >
                  Open reports →
                </Link>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate">
            {ukReportLoading ? (
              <div className="space-y-2 py-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : ukReport ? (
              <>
                <p>Holiday usage rows: <strong>{ukReport.holidayUsage.length}</strong></p>
                <p className="flex flex-wrap items-center gap-1">
                  Bradford triggers above {ukReport.absenceTrigger.threshold}:{" "}
                  <strong>{ukReport.absenceTrigger.rows.filter((r) => r.flagged).length}</strong>
                  <TermHint term="bradford" />
                </p>
                <p className="flex flex-wrap items-center gap-1">
                  Employees on SSP today: <strong>{peopleOnSspToday(ukReport.sspLiability)}</strong>
                  <TermHint term="ssp" />
                </p>
                <p>Active parental leave cases: <strong>{ukReport.parentalTracker.length}</strong></p>
              </>
            ) : null}
          </CardContent>
        </Card>
      )}

      {orgSettings && orgSettings.hasUkEmployees && isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>UK compliance settings</CardTitle>
            <CardDescription>Company-level UK leave and residency controls</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="rounded-md bg-mist px-3 py-2 text-xs text-slate">
              Holiday records (leave taken, carry-over and holiday pay) are kept
              for at least 6 years, as employers have had to since 6 April 2026,
              including for people who&apos;ve left. People marked as left are
              removed 6 years after leaving.
            </p>
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-line p-4 transition-colors hover:bg-mist">
              <span className="text-sm font-semibold text-ink">
                Annual leave includes bank holidays
              </span>
              <span className="relative inline-flex shrink-0">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={orgSettings.ukBankHolidayInclusive}
                  onChange={(e) => saveOrgSettings({ ukBankHolidayInclusive: e.target.checked })}
                />
                <span className="h-6 w-11 rounded-full bg-flax transition-colors peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2" />
                <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-paper shadow-quiet transition-transform peer-checked:translate-x-5" />
              </span>
            </label>
            <Select
              id="ukRegion"
              label="UK bank holiday region"
              value={orgSettings.ukBankHolidayRegion}
              onChange={(e) => saveOrgSettings({ ukBankHolidayRegion: e.target.value as OrgSettings["ukBankHolidayRegion"] })}
              options={[
                { value: "ENGLAND_WALES", label: "England & Wales" },
                { value: "SCOTLAND", label: "Scotland" },
                { value: "NORTHERN_IRELAND", label: "Northern Ireland" },
              ]}
            />
            <div
              className={cn(
                "rounded-lg border transition-colors",
                orgSettings.ukCarryOverEnabled
                  ? "border-brand/25 bg-brand-wash/40"
                  : "border-line bg-mist/60"
              )}
            >
              <label
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-4 rounded-lg p-4 transition-colors",
                  orgSettings.ukCarryOverEnabled
                    ? "hover:bg-brand-wash"
                    : "hover:bg-mist"
                )}
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-ink">
                    Enable carry-over
                  </p>
                  <p className="text-xs text-stone">
                    Let employees roll unused annual leave into the next leave
                    year. Turn on to configure the limit and expiry below.
                  </p>
                </div>
                <span className="relative inline-flex shrink-0">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={orgSettings.ukCarryOverEnabled}
                    onChange={(e) =>
                      saveOrgSettings({
                        ukCarryOverEnabled: e.target.checked,
                        // Off keeps the limit for next time. A limit of 0 (saved
                        // when switching off used to clear it) starts at 1.
                        ...(e.target.checked && orgSettings.ukCarryOverMax === 0 ? { ukCarryOverMax: 1 } : {}),
                      })
                    }
                  />
                  <span className="h-6 w-11 rounded-full bg-flax transition-colors peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2" />
                  <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-paper shadow-quiet transition-transform peer-checked:translate-x-5" />
                </span>
              </label>

              {orgSettings.ukCarryOverEnabled && (
                <div className="space-y-4 border-t border-brand/25 p-4">
                  <Input
                    id="carryOverMax"
                    label="Carry-over max days (0-8)"
                    type="number"
                    min="0"
                    max="8"
                    value={carryOverMaxDraft ?? String(orgSettings.ukCarryOverMax)}
                    onChange={(e) => setCarryOverMaxDraft(e.target.value)}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (e.target.value.trim() === "" || !Number.isInteger(val) || val < 0 || val > 8) {
                        toast("Carry-over max has to be a whole number of days from 0 to 8.", "error");
                        setCarryOverMaxDraft(String(orgSettings.ukCarryOverMax));
                        return;
                      }
                      if (val !== orgSettings.ukCarryOverMax) {
                        saveOrgSettings({ ukCarryOverMax: val });
                      }
                    }}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Select
                      id="carryOverExpiryMonth"
                      label="Expiry month"
                      value={String(orgSettings.ukCarryOverExpiryMonth)}
                      onChange={(e) => {
                        const month = parseInt(e.target.value, 10);
                        const last = lastExpiryDay(month);
                        if (orgSettings.ukCarryOverExpiryDay > last) {
                          const label = MONTH_OPTIONS.find((o) => o.value === String(month))?.label ?? "";
                          setExpiryDayDraft(String(last));
                          void saveOrgSettings(
                            { ukCarryOverExpiryMonth: month, ukCarryOverExpiryDay: last },
                            `Expiry moved to ${last} ${label}, the last day it can fall on in ${label}.`
                          );
                        } else {
                          void saveOrgSettings({ ukCarryOverExpiryMonth: month });
                        }
                      }}
                      options={MONTH_OPTIONS}
                    />
                    <Input
                      id="carryOverExpiryDay"
                      label="Expiry day"
                      type="number"
                      min="1"
                      max={String(lastExpiryDay(orgSettings.ukCarryOverExpiryMonth))}
                      value={expiryDayDraft ?? String(orgSettings.ukCarryOverExpiryDay)}
                      onChange={(e) => setExpiryDayDraft(e.target.value)}
                      onBlur={(e) => {
                        const val = Number(e.target.value);
                        const problem =
                          e.target.value.trim() === ""
                            ? expiryDateError(orgSettings.ukCarryOverExpiryMonth, NaN)
                            : expiryDateError(orgSettings.ukCarryOverExpiryMonth, val);
                        if (problem) {
                          toast(problem, "error");
                          setExpiryDayDraft(String(orgSettings.ukCarryOverExpiryDay));
                          return;
                        }
                        if (val !== orgSettings.ukCarryOverExpiryDay) {
                          saveOrgSettings({ ukCarryOverExpiryDay: val });
                        }
                      }}
                    />
                  </div>
                  <p className="text-xs text-stone">
                    {(() => {
                      const year = leaveYearOf(new Date(), savedLeaveYear);
                      const e = companyCarryOverExpiry(
                        year,
                        savedLeaveYear,
                        orgSettings.ukCarryOverExpiryMonth,
                        orgSettings.ukCarryOverExpiryDay
                      );
                      return `Days carried out of ${leaveYearLabel(year, savedLeaveYear)} expire on ${fmtUtcDate(e.expiresOn)}.`;
                    })()}{" "}
                    Run year-end rollover from the Reports page when the leave
                    year closes.
                  </p>
                  {(() => {
                    const year = leaveYearOf(new Date(), savedLeaveYear);
                    const e = companyCarryOverExpiry(
                      year,
                      savedLeaveYear,
                      orgSettings.ukCarryOverExpiryMonth,
                      orgSettings.ukCarryOverExpiryDay
                    );
                    const next = leaveYearLabel(year + 1, savedLeaveYear);
                    if (e.wholeNextYear) {
                      return (
                        <p className="rounded-md bg-rest-wash px-3 py-2 text-xs text-rest">
                          Carried days last the whole of {next}. Many teams pick a
                          date a few months into the year, such as{" "}
                          {(() => {
                            const ns = leaveYearBounds(year + 1, savedLeaveYear).start;
                            return new Date(
                              Date.UTC(ns.getUTCFullYear(), ns.getUTCMonth() + 3, ns.getUTCDate()) - 86_400_000
                            ).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
                          })()}
                          .
                        </p>
                      );
                    }
                    if (e.withinFirstMonth) {
                      return (
                        <p className="rounded-md bg-rest-wash px-3 py-2 text-xs text-rest">
                          That&apos;s less than a month into {next}, so people have
                          little time to use carried days.
                        </p>
                      );
                    }
                    return null;
                  })()}
                </div>
              )}
            </div>
            <Select
              id="dataResidency"
              label="Data residency"
              value={orgSettings.dataResidency}
              disabled
              options={[
                { value: "UK", label: "UK" },
                { value: "EU", label: "EU" },
                { value: "US", label: "US" },
              ]}
            />
            <p className="text-xs text-stone">
              Data residency is set for your workspace and cannot be changed
              from this page.
            </p>
            {orgSettings.dataResidency === "UK" && (
              <div className="rounded bg-available-wash p-2 text-xs font-medium text-available">
                Data stored in UK servers.
              </div>
            )}
          </CardContent>
        </Card>
      )}
      </div>

      {orgSettings?.hasUkEmployees && earningsCoverage && canManage && (
        <Card className="col-span-full">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-2">
                <CardTitle className="flex items-center gap-2">
                  <Banknote className="h-5 w-5 shrink-0 text-brand" />
                  Holiday pay earnings history
                </CardTitle>
                <CardDescription>
                  UK law requires holiday pay to reflect normal remuneration
                  (basic + regular overtime + commission + shift allowances)
                  averaged over the last 52 paid weeks. Employees without
                  earnings history will fall back to basic salary only.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <EarningsCoveragePanel employees={earningsCoverage} />
          </CardContent>
        </Card>
      )}

      {/* Leave types (admin only) */}
      {isAdmin && (
        <Card className="col-span-full">
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0 flex-1 space-y-1.5">
              <CardTitle>Leave types</CardTitle>
              <CardDescription>
                Configure the types of leave available in your organisation
              </CardDescription>
            </div>
            <Button
              size="sm"
              className="shrink-0 sm:mt-0.5"
              onClick={() => setShowAdd(true)}
              disabled={!canCreateCustomLeaveType}
              title={
                canCreateCustomLeaveType
                  ? undefined
                  : "Custom leave types are a Scale-tier feature"
              }
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add type
            </Button>
          </div>
          {!canCreateCustomLeaveType && (
            <p className="mt-2 text-xs text-stone">
              Editing the leave types below is available on every plan.
              Creating new custom types is a{" "}
              <Link
                href="/settings/billing/change-plan"
                className="font-medium text-brand hover:text-brand-pressed"
              >
                Scale-plan feature
              </Link>
              .
            </p>
          )}
        </CardHeader>
        <CardContent>
          {needsUkStatutorySetup && (
            <div className="mb-4 flex flex-col gap-3 rounded-md border border-rest/25 bg-rest-wash p-4 text-sm text-rest sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rest" />
                <p>
                  UK statutory leave types (SSP, maternity, paternity, and
                  others) are not enabled yet. Enable them to match what you
                  selected during onboarding.
                </p>
              </div>
              <Button
                size="sm"
                className="shrink-0"
                disabled={enablingUkStatutory}
                onClick={() => void handleEnableUkStatutory()}
              >
                {enablingUkStatutory ? "Enabling…" : "Enable UK statutory types"}
              </Button>
            </div>
          )}
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-line p-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-4 w-4 rounded-full" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-3 w-14" />
                    <Skeleton className="h-5 w-12 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : leaveTypes.length === 0 ? (
            <p className="py-4 text-center text-sm text-stone">
              No leave types configured yet.
            </p>
          ) : (
            <div className="space-y-2">
              {leaveTypes.map((lt) => (
                <div
                  key={lt.id}
                  className="flex items-center justify-between rounded-lg border border-line p-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="h-4 w-4 rounded-full"
                      style={{ backgroundColor: leaveTypeColor(lt) }}
                    />
                    <span className="text-sm font-medium">{lt.name}</span>
                    {glossaryKeyForLeaveType(lt.name) && <TermHint term={glossaryKeyForLeaveType(lt.name)!} />}
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <span className="text-xs text-stone">
                      {allowanceLabel(lt)}
                    </span>
                    <Badge variant={lt.isPaid ? "success" : "outline"}>
                      {lt.isPaid ? "Paid" : "Unpaid"}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditType(lt)}
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteLeaveType(lt)}
                      title="Delete"
                      className="text-short hover:bg-short-wash"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
        </Card>
      )}

      {/* Country policies */}
      {isAdmin && (
        <Card className="col-span-full">
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <CardTitle>Country policies</CardTitle>
                <CardDescription>
                  Override statutory allowances and carry-over per leave type
                  and country. Applies to employees with the matching country
                  code.
                </CardDescription>
              </div>
              <Button
                size="sm"
                className="shrink-0 sm:mt-0.5"
                onClick={() => setShowAddPolicy(true)}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add policy
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {policies.length === 0 ? (
              <p className="py-4 text-center text-sm text-stone">
                No country policies defined. Leave types fall back to their
                default allowance.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs font-medium text-stone">
                      <th className="pb-2 pr-4">Leave type</th>
                      <th className="pb-2 pr-4">Country</th>
                      <th className="pb-2 pr-4 text-right">Allowance</th>
                      <th className="pb-2 pr-4 text-right">Carry-over max</th>
                      <th className="pb-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {policies.map((p) => (
                      <tr key={p.id} className="border-b border-line">
                        <td className="py-2.5 pr-4">
                          <div className="flex items-center gap-2">
                            <div
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: leaveTypeColor(p.leaveType) }}
                            />
                            <span className="font-medium text-ink">
                              {p.leaveType.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 pr-4 text-slate">
                          {p.countryCode}
                        </td>
                        <td className="py-2.5 pr-4 text-right">
                          <input
                            type="number"
                            min="0"
                            max="365"
                            defaultValue={p.annualAllowance}
                            onBlur={async (e) => {
                              const input = e.currentTarget;
                              // Number, not parseInt: 12.5 has to be refused, not saved as 12.
                              const next = typedNumber(input.value);
                              // A refused or empty value goes back to what's saved.
                              if (isNaN(next)) {
                                input.value = String(p.annualAllowance);
                                return;
                              }
                              if (next !== p.annualAllowance && !(await handleUpdatePolicy(p.id, { annualAllowance: next }))) {
                                input.value = String(p.annualAllowance);
                              }
                            }}
                            className="w-20 rounded border border-line px-2 py-1 text-right tabular-nums text-sm focus:border-brand focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 pr-4 text-right">
                          <input
                            type="number"
                            min="0"
                            max="365"
                            defaultValue={p.carryOverMax}
                            onBlur={async (e) => {
                              const input = e.currentTarget;
                              // Number, not parseInt: 12.5 has to be refused, not saved as 12.
                              const next = typedNumber(input.value);
                              // A refused or empty value goes back to what's saved.
                              if (isNaN(next)) {
                                input.value = String(p.carryOverMax);
                                return;
                              }
                              if (next !== p.carryOverMax && !(await handleUpdatePolicy(p.id, { carryOverMax: next }))) {
                                input.value = String(p.carryOverMax);
                              }
                            }}
                            className="w-20 rounded border border-line px-2 py-1 text-right tabular-nums text-sm focus:border-brand focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeletePolicy(p.id)}
                            className="text-short hover:bg-short-wash"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Integrations are set up by admins and managers, not staff. */}
      {canManage && (
        <>
        {/* Slack integration */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 mb-2">
                  <MessageSquare className="h-5 w-5" />
                  Slack Integration
                </CardTitle>
                <CardDescription>
                  Connect your team&apos;s Slack workspace for leave commands and notifications
                </CardDescription>
              </div>
              {slackStatus?.connected ? (
                <Badge variant="success" className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Connected
                </Badge>
              ) : slackStatus?.configured ? (
                <Badge variant="outline">Not connected</Badge>
              ) : (
                <Badge variant="outline">Not available</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {slackStatus?.connected ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone">Bot name</span>
                  <span className="font-medium">@{slackStatus.botName}</span>
                </div>
                {slackStatus.teamName && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-stone">Workspace</span>
                    <span className="font-medium">{slackStatus.teamName}</span>
                  </div>
                )}
                {slackStatus.connectedBy && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-stone">Connected by</span>
                    <span className="font-medium">{slackStatus.connectedBy}</span>
                  </div>
                )}
                {isAdmin ? (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate">
                      Notification channel
                    </label>
                    <div className="flex gap-2">
                      <Input
                        id="slackChannel"
                        type="text"
                        placeholder="#time-off"
                        value={slackChannelInput}
                        onChange={(e) => setSlackChannelInput(e.target.value)}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={savingSlackChannel || !slackChannelInput.trim()}
                        onClick={async () => {
                          setSavingSlackChannel(true);
                          try {
                            const res = await fetch("/api/slack/channel", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ channel: slackChannelInput.trim() }),
                            });
                            if (res.ok) {
                              toast("Notification channel updated", "success");
                              await refreshSlackStatus();
                            } else {
                              const data = await res.json();
                              toast(data.error ?? "Failed to update channel", "error");
                            }
                          } catch {
                            toast("Failed to update channel", "error");
                          } finally {
                            setSavingSlackChannel(false);
                          }
                        }}
                      >
                        {savingSlackChannel ? "Saving…" : "Save"}
                      </Button>
                    </div>
                    <p className="text-xs text-stone">
                      Invite the bot to this channel first ({`/invite @${slackStatus.botName}`}).
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-stone">Notification channel</span>
                    <span className="font-medium">{slackStatus.channel}</span>
                  </div>
                )}
                <div className="mt-3 rounded-lg bg-mist p-3">
                  <p className="text-xs font-medium text-slate mb-2">Available commands:</p>
                  <div className="space-y-1 text-xs text-stone">
                    <p><code className="rounded bg-sand px-1">/whosout</code>: see who&apos;s off today and this week</p>
                    <p><code className="rounded bg-sand px-1">/mybalance</code>: check your leave balance</p>
                    <p><code className="rounded bg-sand px-1">/requestleave</code>: submit a leave request from Slack</p>
                  </div>
                </div>
                {isAdmin && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-short hover:text-short hover:bg-short-wash"
                    disabled={disconnectingSlack}
                    onClick={async () => {
                      setDisconnectingSlack(true);
                      try {
                        const res = await fetch("/api/slack/disconnect", { method: "POST" });
                        if (res.ok) {
                          toast("Slack disconnected", "success");
                          setSlackStatus({
                            configured: true,
                            connected: false,
                            botName: null,
                            teamName: null,
                            channel: null,
                            connectedBy: null,
                          });
                        } else {
                          toast("Failed to disconnect Slack", "error");
                        }
                      } catch {
                        toast("Failed to disconnect Slack", "error");
                      } finally {
                        setDisconnectingSlack(false);
                      }
                    }}
                  >
                    <Unlink className="mr-1 h-3.5 w-3.5" />
                    {disconnectingSlack ? "Disconnecting…" : "Disconnect Slack"}
                  </Button>
                )}
              </div>
            ) : slackStatus?.configured ? (
              <div className="space-y-3">
                {slackStatus.error && (
                  <p className="text-sm text-short">{slackStatus.error}</p>
                )}
                <p className="text-sm text-stone">
                  Connect your company Slack workspace so your team can use leave commands
                  and receive approval notifications in Slack.
                </p>
                {isAdmin ? (
                  <>
                    <Button
                      size="sm"
                      onClick={() => {
                        window.location.href = "/api/slack/connect";
                      }}
                    >
                      Connect Slack
                    </Button>
                    <p className="text-xs text-stone">
                      Slack may show a &ldquo;not yet reviewed&rdquo; notice during install. That&apos;s expected and safe to continue.
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-stone">Ask an admin to connect Slack.</p>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-line bg-mist/80 p-4">
                <p className="text-sm text-slate">
                  Slack isn&apos;t available for your organisation yet.
                </p>
                <p className="mt-2 text-xs text-stone">
                  If Slack is included in your plan,{" "}
                  <Link href="/help" className="font-medium text-brand hover:text-brand-pressed">
                    contact support
                  </Link>{" "}
                  to request access. Once it&apos;s enabled, an organisation admin can connect your
                  workspace from this page.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Jira integration */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 mb-2">
                  <SquareKanban className="h-5 w-5" />
                  Jira Integration
                </CardTitle>
                <CardDescription>
                  See unfinished tasks when someone goes on leave and reassign with one click
                </CardDescription>
              </div>
              {jiraStatus?.connected ? (
                <Badge variant="success" className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Connected
                </Badge>
              ) : jiraStatus?.configured ? (
                <Badge variant="outline">Not connected</Badge>
              ) : (
                <Badge variant="outline">Not configured</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {jiraStatus?.connected ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone">Jira site</span>
                  <a
                    href={jiraStatus.siteUrl ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-brand hover:text-brand flex items-center gap-1"
                  >
                    {jiraStatus.siteUrl?.replace("https://", "")}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone">Connected by</span>
                  <span className="font-medium">{jiraStatus.connectedBy}</span>
                </div>
                <div className="mt-3 rounded-lg bg-mist p-3">
                  <p className="text-xs font-medium text-slate mb-2">What this enables:</p>
                  <div className="space-y-1 text-xs text-stone">
                    <p>Coverage warnings when someone goes on leave with open tasks</p>
                    <p>Available teammate suggestions for task reassignment</p>
                    <p>One-click issue reassignment from the leave review screen</p>
                  </div>
                </div>
                {isAdmin && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 text-short hover:text-short hover:bg-short-wash"
                    disabled={disconnectingJira}
                    onClick={async () => {
                      setDisconnectingJira(true);
                      try {
                        const res = await fetch("/api/jira/disconnect", { method: "POST" });
                        if (res.ok) {
                          toast("Jira disconnected", "success");
                          setJiraStatus({ configured: true, connected: false, siteUrl: null, connectedBy: null });
                        } else {
                          toast("Failed to disconnect Jira", "error");
                        }
                      } catch {
                        toast("Failed to disconnect Jira", "error");
                      } finally {
                        setDisconnectingJira(false);
                      }
                    }}
                  >
                    <Unlink className="mr-1 h-3.5 w-3.5" />
                    {disconnectingJira ? "Disconnecting..." : "Disconnect Jira"}
                  </Button>
                )}
              </div>
            ) : jiraStatus?.configured ? (
              <div className="space-y-3">
                <p className="text-sm text-stone">
                  Connect your Jira Cloud site to see coverage warnings when team members go on leave.
                </p>
                {isAdmin ? (
                  <Button
                    size="sm"
                    onClick={() => { window.location.href = "/api/jira/connect"; }}
                  >
                    Connect Jira
                  </Button>
                ) : (
                  <p className="text-xs text-stone">Ask an admin to connect Jira.</p>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-line bg-mist/80 p-4">
                <p className="text-sm text-slate">
                  Jira isn&apos;t available for your organisation yet.
                </p>
                <p className="mt-2 text-xs text-stone">
                  If Jira is included in your plan,{" "}
                  <Link href="/help" className="font-medium text-brand hover:text-brand-pressed">
                    contact support
                  </Link>{" "}
                  to request access. Once it&apos;s enabled, an organisation admin can connect your
                  site from this page.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
        </>
      )}

      {/* Add leave type dialog */}
      <Dialog
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add leave type"
      >
        <form onSubmit={handleAddLeaveType} className="space-y-4">
          <Input
            id="ltName"
            label="Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Study Leave"
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate">
                Colour
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={newColor}
                  onChange={(e) => setNewColor(e.target.value)}
                  className="h-10 w-14 cursor-pointer rounded border border-line"
                />
                <span className="text-xs text-stone">{newColor}</span>
              </div>
            </div>
            <Input
              id="ltDays"
              label="Default days"
              type="number"
              min="1"
              value={newDays}
              onChange={(e) => setNewDays(e.target.value)}
              required
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={newIsPaid}
              onChange={(e) => setNewIsPaid(e.target.checked)}
              className="rounded border-line text-brand focus:ring-brand"
            />
            Paid leave
          </label>

          <div className="space-y-3 rounded-md border border-line bg-mist p-3">
            <p className="text-xs font-semibold text-stone">
              Policy rules
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as LeaveCategory)
                  }
                  className="block w-full rounded-md border min-h-11 border-line bg-paper px-3.5 py-2 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  <option value="PAID">Paid</option>
                  <option value="UNPAID">Unpaid</option>
                  <option value="STATUTORY">Statutory</option>
                </select>
              </div>
              <Input
                id="ltMinNotice"
                label="Min notice (days)"
                type="number"
                min="0"
                max="365"
                value={newMinNoticeDays}
                onChange={(e) => setNewMinNoticeDays(e.target.value)}
              />
            </div>
            <Input
              id="ltCountryCode"
              label="Restrict to country (ISO 2-letter, optional)"
              value={newCountryCode}
              onChange={(e) => setNewCountryCode(e.target.value)}
              placeholder="e.g. GB. Leave blank for all countries"
              maxLength={2}
            />
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={newRequiresEvidence}
                  onChange={(e) => setNewRequiresEvidence(e.target.checked)}
                  className="rounded border-line text-brand focus:ring-brand"
                />
                Requires evidence (fit note, certificate, etc.)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={newApplyProRata}
                  onChange={(e) => setNewApplyProRata(e.target.checked)}
                  className="rounded border-line text-brand focus:ring-brand"
                />
                Pro-rate for part-time and variable-hours
              </label>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Adding..." : "Add leave type"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAdd(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Edit leave type dialog */}
      <Dialog
        open={!!editingType}
        onClose={() => setEditingType(null)}
        title="Edit leave type"
      >
        <form onSubmit={handleEditLeaveType} className="space-y-4">
          <Input
            id="editLtName"
            label="Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate">
                Colour
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={editColor}
                  onChange={(e) => setEditColor(e.target.value)}
                  className="h-10 w-14 cursor-pointer rounded border border-line"
                />
                <span className="text-xs text-stone">{editColor}</span>
              </div>
            </div>
            <Input
              id="editLtDays"
              label="Default days"
              type="number"
              min="0"
              value={editDays}
              onChange={(e) => setEditDays(e.target.value)}
              required
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={editIsPaid}
              onChange={(e) => setEditIsPaid(e.target.checked)}
              className="rounded border-line text-brand focus:ring-brand"
            />
            Paid leave
          </label>

          <div className="space-y-3 rounded-md border border-line bg-mist p-3">
            <p className="text-xs font-semibold text-stone">
              Policy rules
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate">
                  Category
                </label>
                <select
                  value={editCategory}
                  onChange={(e) =>
                    setEditCategory(e.target.value as LeaveCategory)
                  }
                  className="block w-full rounded-md border min-h-11 border-line bg-paper px-3.5 py-2 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  <option value="PAID">Paid</option>
                  <option value="UNPAID">Unpaid</option>
                  <option value="STATUTORY">Statutory</option>
                </select>
              </div>
              <Input
                id="editLtMinNotice"
                label="Min notice (days)"
                type="number"
                min="0"
                max="365"
                value={editMinNoticeDays}
                onChange={(e) => setEditMinNoticeDays(e.target.value)}
              />
            </div>
            <Input
              id="editLtCountryCode"
              label="Restrict to country (ISO 2-letter, optional)"
              value={editCountryCode}
              onChange={(e) => setEditCountryCode(e.target.value)}
              placeholder="e.g. GB. Leave blank for all countries"
              maxLength={2}
            />
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={editRequiresEvidence}
                  onChange={(e) => setEditRequiresEvidence(e.target.checked)}
                  className="rounded border-line text-brand focus:ring-brand"
                />
                Requires evidence (fit note, certificate, etc.)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={editApplyProRata}
                  onChange={(e) => setEditApplyProRata(e.target.checked)}
                  className="rounded border-line text-brand focus:ring-brand"
                />
                Pro-rate for part-time and variable-hours
              </label>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" disabled={editSaving}>
              {editSaving ? "Saving..." : "Save changes"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingType(null)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Add country policy dialog */}
      <Dialog
        open={showAddPolicy}
        onClose={() => setShowAddPolicy(false)}
        title="Add country policy"
      >
        <form onSubmit={handleAddPolicy} className="space-y-4">
          <Select
            id="policyType"
            label="Leave type"
            value={newPolicyType}
            onChange={(e) => setNewPolicyType(e.target.value)}
            required
            options={leaveTypes.map((lt) => ({
              value: lt.id,
              label: lt.name,
            }))}
            placeholder="Select a leave type"
          />
          <Input
            id="policyCountry"
            label="Country code (ISO-2)"
            value={newPolicyCountry}
            onChange={(e) =>
              setNewPolicyCountry(e.target.value.toUpperCase().slice(0, 2))
            }
            placeholder="GB"
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              id="policyAllowance"
              label="Annual allowance (days)"
              type="number"
              min="0"
              max="365"
              value={newPolicyAllowance}
              onChange={(e) => setNewPolicyAllowance(e.target.value)}
              required
            />
            <Input
              id="policyCarryOver"
              label="Carry-over max (days)"
              type="number"
              min="0"
              max="365"
              value={newPolicyCarryOver}
              onChange={(e) => setNewPolicyCarryOver(e.target.value)}
              required
            />
          </div>
          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" disabled={savingPolicy}>
              {savingPolicy ? "Adding..." : "Add policy"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAddPolicy(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={confirmRegionsEnable}
        onClose={() => setConfirmRegionsEnable(false)}
        title="Enable cover by location?"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate">
            This will add locations to your employee profiles and team
            calendar. You can turn it off at any time.
          </p>
          <div className="flex items-center gap-3 pt-2">
            <Button
              type="button"
              onClick={async () => {
                await saveOrgSettings({ regionsEnabled: true });
                setConfirmRegionsEnable(false);
              }}
            >
              Enable locations
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmRegionsEnable(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      </Dialog>

      {isAdmin && orgSettings && (
        orgSettings.deletionScheduledFor ? (
          <Card id="danger-zone" className="col-span-full scroll-mt-6 border-short/25">
            <CardHeader>
              <CardTitle className="text-short">
                Account scheduled for deletion
              </CardTitle>
              <CardDescription>
                Your organisation is in the 30-day grace period before permanent
                deletion.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-short">
                Your account is scheduled for permanent deletion on{" "}
                <strong>
                  {DELETION_DATE_FMT.format(
                    new Date(orgSettings.deletionScheduledFor)
                  )}
                </strong>
                . After that date, all team data, leave records, and billing
                history are irrecoverably deleted.
              </p>
              <Button
                type="button"
                variant="outline"
                disabled={cancelingDeletion}
                onClick={handleCancelDeletion}
                className="border-short/25 text-short hover:bg-short-wash"
              >
                {cancelingDeletion
                  ? "Cancelling…"
                  : "Cancel deletion and keep my data"}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card id="danger-zone" className="col-span-full scroll-mt-6 border-short/25">
            <CardHeader>
              <CardTitle className="text-short">Danger zone</CardTitle>
              <CardDescription>
                Permanently delete your organisation and all data. A 30-day grace
                period applies.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link
                href="/account/delete"
                className="inline-flex rounded-md border border-short/25 px-4 py-2 text-sm font-medium text-short hover:bg-short-wash"
              >
                Delete account and all data →
              </Link>
            </CardContent>
          </Card>
        )
      )}
    </div>
  );
}
