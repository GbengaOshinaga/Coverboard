"use client";

import { useState, useMemo, useEffect } from "react";
import { allowanceLabel } from "@/lib/leave-type-labels";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { StepCheck } from "@/components/motion/step-check";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import {
  COUNTRY_POLICIES,
  getDefaultLeaveTypes,
  getCountryPolicies,
} from "@/lib/country-policies";
import { Check, Plus, Trash2, ArrowRight, ArrowLeft, Globe, BookOpen, Users, Upload, Loader2, MailCheck } from "lucide-react";

const INDUSTRY_OPTIONS = [
  { value: "", label: "Select an industry (optional)" },
  { value: "CARE", label: "Care home or home care" },
  { value: "HEALTHCARE", label: "Healthcare" },
  { value: "EDUCATION", label: "Education" },
  { value: "TECHNOLOGY", label: "Technology" },
  { value: "FINANCE", label: "Finance" },
  { value: "RETAIL", label: "Retail" },
  { value: "HOSPITALITY", label: "Hospitality" },
  { value: "MANUFACTURING", label: "Manufacturing" },
  { value: "PROFESSIONAL_SERVICES", label: "Professional services" },
  { value: "OTHER", label: "Other" },
];

/** Shift-based teams are offered cover by location. */
const SHIFT_INDUSTRIES = new Set(["CARE", "HEALTHCARE"]);

type Invite = { name: string; email: string; countryCode: string };

const STEPS = [
  { label: "Countries", icon: Globe },
  { label: "Leave policies", icon: BookOpen },
  { label: "Invite team", icon: Users },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  // Most teams are UK-based; it's one tap to change.
  const [selectedCountries, setSelectedCountries] = useState<string[]>(["GB"]);
  const [industry, setIndustry] = useState("");
  const [regionsPromptOpen, setRegionsPromptOpen] = useState(false);
  const [regionsPromptAnswered, setRegionsPromptAnswered] = useState(false);
  const [enableRegions, setEnableRegions] = useState(false);
  const [invites, setInvites] = useState<Invite[]>([{ name: "", email: "", countryCode: "" }]);
  const [loading, setLoading] = useState(false);
  const [setupStep, setSetupStep] = useState(0);
  // The plan's room for people (null: unlimited). Finishing setup checks it too.
  const [inviteLimit, setInviteLimit] = useState<{ max: number; room: number } | null>(null);
  // Inviting needs a verified email; until then the invite fields are hidden.
  const [emailVerified, setEmailVerified] = useState(true);
  const [verifyResent, setVerifyResent] = useState<"" | "sending" | "sent" | "failed">("");

  useEffect(() => {
    fetch("/api/onboarding/invite-limit")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.max != null) setInviteLimit({ max: data.max, room: data.room });
        if (data?.emailVerified === false) setEmailVerified(false);
      })
      .catch(() => {});
  }, []);

  async function resendVerification() {
    setVerifyResent("sending");
    const res = await fetch("/api/auth/resend-verification", { method: "POST" }).catch(() => null);
    setVerifyResent(res?.ok ? "sent" : "failed");
  }
  const atInviteLimit = inviteLimit !== null && invites.length >= inviteLimit.room;

  // Cycle reassuring progress messages while the workspace is being created,
  // so "Setting up…" doesn't look frozen. (The request itself is a single call;
  // these are paced to feel like progress.)
  const setupMessages = useMemo(
    () => [
      "Creating your leave types…",
      selectedCountries.includes("GB")
        ? "Adding UK statutory leave & bank holidays…"
        : "Adding public holidays…",
      invites.some((inv) => inv.email.trim())
        ? "Inviting your team…"
        : "Preparing your dashboard…",
      "Almost there…",
    ],
    [selectedCountries, invites]
  );

  useEffect(() => {
    if (!loading) {
      setSetupStep(0);
      return;
    }
    const id = setInterval(() => {
      setSetupStep((s) => Math.min(s + 1, setupMessages.length - 1));
    }, 900);
    return () => clearInterval(id);
  }, [loading, setupMessages.length]);
  const [error, setError] = useState("");

  function continueFromCountries() {
    if (SHIFT_INDUSTRIES.has(industry) && !regionsPromptAnswered) {
      setRegionsPromptOpen(true);
      return;
    }
    setStep(1);
  }

  // Derived data
  const leaveTypes = useMemo(
    () => getDefaultLeaveTypes(selectedCountries),
    [selectedCountries]
  );
  const policies = useMemo(
    () => getCountryPolicies(selectedCountries),
    [selectedCountries]
  );

  function toggleCountry(code: string) {
    setSelectedCountries((prev) =>
      prev.includes(code)
        ? prev.filter((c) => c !== code)
        : [...prev, code]
    );
  }

  // Invites without a country are dropped on submit, so keep every blank row
  // pointed at the first selected country.
  useEffect(() => {
    const fallback = selectedCountries[0];
    if (!fallback) return;
    setInvites((prev) =>
      prev.some((inv) => !inv.countryCode || !selectedCountries.includes(inv.countryCode))
        ? prev.map((inv) =>
            !inv.countryCode || !selectedCountries.includes(inv.countryCode)
              ? { ...inv, countryCode: fallback }
              : inv
          )
        : prev
    );
  }, [selectedCountries]);

  function addInviteRow() {
    setInvites((prev) => [...prev, { name: "", email: "", countryCode: selectedCountries[0] ?? "" }]);
  }

  function updateInvite(index: number, field: keyof Invite, value: string) {
    setInvites((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  }

  function removeInvite(index: number) {
    setInvites((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleComplete() {
    setError("");
    setLoading(true);

    // Filter out empty invites
    const validInvites = emailVerified
      ? invites.filter((inv) => inv.name.trim() && inv.email.trim() && inv.countryCode)
      : [];

    try {
      const res = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          countries: selectedCountries,
          industry: industry || undefined,
          regionsEnabled: enableRegions,
          invites: validInvites.length > 0 ? validInvites : undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Something went wrong");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Progress bar */}
      <div className="flex items-center justify-between">
        {STEPS.map((s, i) => (
          <div key={s.label} className="flex flex-1 items-center">
            <div className="flex items-center gap-2" aria-current={i === step ? "step" : undefined}>
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors duration-200 ${
                  i < step
                    ? "bg-brand-600 text-white"
                    : i === step
                      ? "bg-brand-100 text-brand-700 ring-2 ring-brand-600"
                      : "bg-gray-100 text-gray-400"
                }`}
              >
                {i < step ? <StepCheck className="h-4 w-4" /> : i + 1}
              </div>
              <span
                className={`hidden text-sm font-medium sm:block ${
                  i <= step ? "text-gray-900" : "text-gray-400"
                }`}
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              // From React Bits' Stepper: the bar fills from the left with a
              // slight spring when a step is finished.
              <div className="mx-3 h-0.5 flex-1 overflow-hidden rounded-full bg-gray-200">
                <div
                  className={`h-full origin-left bg-brand-600 transition-transform duration-[560ms] ease-[cubic-bezier(0.34,1.4,0.64,1)] motion-reduce:transition-none ${
                    i < step ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Step 1: Select countries */}
      {step === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Where is your team based?</CardTitle>
            <CardDescription>
              Select every country where you have team members. We&apos;ll
              auto-configure leave policies and public holidays for each.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {COUNTRY_POLICIES.map((country) => {
                const isSelected = selectedCountries.includes(country.code);
                return (
                  <button
                    key={country.code}
                    onClick={() => toggleCountry(country.code)}
                    className={`flex items-center gap-2 rounded-lg border-2 p-3 text-left transition-all ${
                      isSelected
                        ? "border-brand-600 bg-brand-50"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <span className="text-xl">{country.flag}</span>
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          isSelected ? "text-brand-700" : "text-gray-700"
                        }`}
                      >
                        {country.name}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {country.code === "GB"
                          ? "Regional bank holidays (by nation)"
                          : `${country.holidays.length} holidays`}
                      </p>
                    </div>
                    {isSelected && (
                      <Check className="ml-auto h-4 w-4 text-brand-600" />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-6">
              <Select
                id="industry"
                label="Industry (optional)"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                options={INDUSTRY_OPTIONS}
              />
              <p className="mt-1 text-xs text-gray-500">
                Helps us tailor features to your team. You can change this later.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              {selectedCountries.length === 0 && (
                <p className="text-sm text-gray-500">Choose at least one country to continue.</p>
              )}
              <Button
                onClick={continueFromCountries}
                disabled={selectedCountries.length === 0}
              >
                Continue
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog
        open={regionsPromptOpen}
        onClose={() => {
          setRegionsPromptOpen(false);
          setRegionsPromptAnswered(true);
          setStep(1);
        }}
        title="Enable cover by location?"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            It looks like you work in {industry === "CARE" ? "care" : "healthcare"}. Would you like to set up
            cover by location? This helps you track cover levels when staff
            take leave.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              type="button"
              onClick={() => {
                setEnableRegions(true);
                setRegionsPromptAnswered(true);
                setRegionsPromptOpen(false);
                setStep(1);
              }}
            >
              Yes, enable locations
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEnableRegions(false);
                setRegionsPromptAnswered(true);
                setRegionsPromptOpen(false);
                setStep(1);
              }}
            >
              Not right now
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Step 2: Review leave policies */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Your leave policies</CardTitle>
            <CardDescription>
              Based on your selected countries, here are the leave types
              and statutory allowances we&apos;ll set up. You can customize
              these later in Settings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Leave types summary */}
            <div className="space-y-3 mb-6">
              <p className="text-sm font-medium text-gray-700">
                Leave types ({leaveTypes.length})
              </p>
              {leaveTypes.map((lt) => (
                <div
                  key={lt.name}
                  className="flex items-center justify-between rounded-lg border border-gray-100 p-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: lt.color }}
                    />
                    <span className="text-sm font-medium">{lt.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">
                      Default: {allowanceLabel(lt)}
                    </span>
                    <Badge variant={lt.isPaid ? "success" : "outline"}>
                      {lt.isPaid ? "Paid" : "Unpaid"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>

            {/* Country-specific policies */}
            <div className="space-y-4">
              <p className="text-sm font-medium text-gray-700">
                Country-specific allowances
              </p>
              {selectedCountries.map((code) => {
                const country = COUNTRY_POLICIES.find(
                  (c) => c.code === code
                );
                if (!country) return null;
                const countryRules = policies.filter(
                  (p) => p.countryCode === code
                );

                return (
                  <div
                    key={code}
                    className="rounded-lg border border-gray-200 p-3"
                  >
                    <p className="mb-2 text-sm font-medium">
                      {country.flag} {country.name}
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {countryRules.map((rule) => (
                        <div
                          key={`${rule.countryCode}-${rule.leaveType}`}
                          className="rounded bg-gray-50 px-2 py-1.5"
                        >
                          <p className="text-[11px] text-gray-500 truncate">
                            {rule.leaveType.replace(" Leave", "")}
                          </p>
                          <p className="text-sm font-semibold">
                            {allowanceLabel({
                              name: rule.leaveType,
                              defaultDays: rule.annualAllowance,
                              allowanceUnit: rule.allowanceUnit,
                            })}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex justify-between">
              <Button variant="outline" onClick={() => setStep(0)}>
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Back
              </Button>
              <Button onClick={() => setStep(2)}>
                Continue
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Invite team members */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Invite your team</CardTitle>
            <CardDescription>
              Add a few people now to get started, or skip and invite everyone
              later from the Team page. We&apos;ll email each of them a link
              to set their password.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!emailVerified ? (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900">
                <p className="flex items-start gap-2">
                  <MailCheck className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Verify your email address first, using the link we sent you.
                    Then you can invite people from the Team page. Finish setup
                    now and come back to it.
                  </span>
                </p>
                <button
                  type="button"
                  onClick={resendVerification}
                  disabled={verifyResent === "sending" || verifyResent === "sent"}
                  className="mt-2 font-medium text-amber-900 underline underline-offset-2 disabled:no-underline disabled:opacity-70"
                >
                  {verifyResent === "sent"
                    ? "Sent. Check your inbox."
                    : verifyResent === "failed"
                      ? "Couldn't send it. Try again"
                      : "Send the link again"}
                </button>
              </div>
            ) : (
            <>
            <div className="mb-4 flex items-start gap-2.5 rounded-md border border-brand-100 bg-brand-50/60 px-3 py-2.5 text-sm text-brand-800">
              <Upload className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                Got a lot of people to add? Skip this step and use{" "}
                <span className="font-medium">Bulk import</span> on the Team
                page to invite up to 100 team members at once from a CSV.
              </p>
            </div>

            {inviteLimit && (
              <p className="mb-3 text-sm text-gray-600">
                Your plan is for up to {inviteLimit.max} people, including you,
                so you can invite {inviteLimit.room === 0 ? "no one" : `up to ${inviteLimit.room}`} now.
                Choose a bigger plan from Billing to add more.
              </p>
            )}

            <div className="space-y-3">
              {invites.map((invite, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2"
                >
                  <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
                    <Input
                      placeholder="Full name"
                      value={invite.name}
                      onChange={(e) => updateInvite(i, "name", e.target.value)}
                    />
                    <Input
                      placeholder="Email"
                      type="email"
                      value={invite.email}
                      onChange={(e) =>
                        updateInvite(i, "email", e.target.value)
                      }
                    />
                    <select
                      value={invite.countryCode}
                      onChange={(e) =>
                        updateInvite(i, "countryCode", e.target.value)
                      }
                      className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                    >
                      <option value="" disabled>
                        Country
                      </option>
                      {selectedCountries.map((code) => {
                        const c = COUNTRY_POLICIES.find(
                          (p) => p.code === code
                        );
                        return (
                          <option key={code} value={code}>
                            {c?.flag} {c?.name}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  {invites.length > 1 && (
                    <button
                      onClick={() => removeInvite(i)}
                      className="mt-2 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {!atInviteLimit && (
              <button
                onClick={addInviteRow}
                className="mt-3 flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Add another person
              </button>
            )}
            </>
            )}

            <div className="mt-6 flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Back
              </Button>
              <div className="flex items-center gap-3">
                {loading && (
                  <span
                    className="flex items-center gap-2 text-sm text-gray-500"
                    aria-live="polite"
                  >
                    <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
                    {setupMessages[setupStep]}
                  </span>
                )}
                <Button
                  variant="outline"
                  onClick={handleComplete}
                  disabled={loading}
                >
                  {loading ? "Setting up…" : emailVerified ? "Skip & finish" : "Finish setup"}
                </Button>
                {emailVerified && (
                <Button onClick={handleComplete} disabled={loading}>
                  {loading
                    ? "Setting up…"
                    : `Finish setup${invites.some((inv) => inv.email.trim()) ? " & invite" : ""}`}
                </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
