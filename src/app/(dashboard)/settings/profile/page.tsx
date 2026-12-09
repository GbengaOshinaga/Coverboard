"use client";

import { formatGBP } from "@/lib/money";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SettingsPage } from "@/components/settings/settings-page";
import { SettingsRow, SettingsSection } from "@/components/settings/settings-row";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { COUNTRY_NAMES, enumLabel } from "@/lib/utils";
import { ProfileSkeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { CheckCircle } from "lucide-react";

type Profile = {
  id: string;
  name: string;
  email: string;
  role: string;
  memberType: string;
  countryCode: string;
  workCountry: string | null;
  digestOptOut: boolean;
  createdAt: string;
  organization: { name: string };
};

type HolidayPayStats = {
  averageDailyRate: number | null;
  weeksOnRecord: number;
  paidWeeksCount: number;
};

export default function ProfilePage() {
  const { data: session, update: updateSession } = useSession();
  const { toast } = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [holidayPay, setHolidayPay] = useState<HolidayPayStats | null>(null);
  // Earnings history is a Growth feature: no holiday pay card on lower plans.
  const [holidayPayOnPlan, setHolidayPayOnPlan] = useState(true);

  // Profile form
  const [name, setName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState("");

  // Digest toggle
  const [digestOptOut, setDigestOptOut] = useState(false);
  const [savingDigest, setSavingDigest] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    async function fetchProfile() {
      const res = await fetch("/api/auth/profile");
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        setName(data.name);
        setDigestOptOut(data.digestOptOut);
        // Fetch holiday pay stats for self-service view
        if (data.workCountry === "GB") {
          const hpRes = await fetch(`/api/team-members/${data.id}/earnings-history`);
          if (hpRes.ok) setHolidayPay(await hpRes.json());
          else if (hpRes.status === 403) setHolidayPayOnPlan(false);
        } else {
          setHolidayPay(null);
        }
      }
      setLoading(false);
    }
    fetchProfile();
  }, []);

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError("");
    setProfileSuccess(false);
    setSavingProfile(true);

    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      if (!res.ok) {
        const data = await res.json();
        setProfileError(data.error ?? "Failed to update profile");
      } else {
        setProfileSuccess(true);
        toast("Profile updated", "success");
        await updateSession({ name });
        setTimeout(() => setProfileSuccess(false), 3000);
      }
    } catch {
      setProfileError("Something went wrong");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess(false);

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords don't match");
      return;
    }

    setSavingPassword(true);

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      if (!res.ok) {
        const data = await res.json();
        setPasswordError(data.error ?? "Failed to change password");
      } else {
        // Other sessions are signed out; the server re-issued this one.
        setPasswordSuccess(true);
        toast("Password changed. You've been signed out everywhere else.", "success");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => setPasswordSuccess(false), 3000);
      }
    } catch {
      setPasswordError("Something went wrong");
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading) {
    return (
      <SettingsPage title="Profile" description="Manage your account settings">
        <ProfileSkeleton />
      </SettingsPage>
    );
  }

  const field = "sm:text-[15px]";

  return (
    <SettingsPage title="Profile" description="Manage your account settings">
      <div className="space-y-9">
        <SettingsSection id="details" title="Your details">
          <SettingsRow
            title={
              <span className="flex items-center gap-3">
                <Avatar name={profile?.name ?? "User"} size="lg" />
                <span className="min-w-0 break-words">{profile?.name}</span>
              </span>
            }
          >
            <Badge>{enumLabel(profile?.role)}</Badge>
            <Badge variant="outline">{enumLabel(profile?.memberType)}</Badge>
            {profile?.countryCode && (
              <Badge variant="outline">{COUNTRY_NAMES[profile.countryCode] ?? profile.countryCode}</Badge>
            )}
          </SettingsRow>
          <form onSubmit={handleUpdateProfile}>
            <SettingsRow
              title="Full name"
              htmlFor="name"
              description="How you appear to your team."
              below={
                profileError ? (
                  <p role="alert" className="rounded-md bg-short-wash p-3 text-sm text-short">{profileError}</p>
                ) : profileSuccess ? (
                  <p className="flex items-center gap-2 rounded-md bg-available-wash p-3 text-sm text-available">
                    <CheckCircle size={16} />
                    Profile updated successfully
                  </p>
                ) : null
              }
            >
              <div className="min-w-0 flex-1">
                <Input id="name" className={field} value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <Button type="submit" className="px-4" disabled={savingProfile || name === profile?.name}>
                {savingProfile ? "Saving…" : "Save"}
              </Button>
            </SettingsRow>
          </form>
          <SettingsRow title="Email" description="It can't be changed here. Contact your admin if you need to update it.">
            <span className="min-w-0 break-all text-[15px] font-medium text-ink">{profile?.email}</span>
          </SettingsRow>
        </SettingsSection>

        <SettingsSection id="emails" title="Emails">
          <SettingsRow
            title="Weekly digest"
            description="A Monday summary of who's out this week and next week."
            compact
          >
            <Switch
              label="Weekly digest"
              checked={!digestOptOut}
              disabled={savingDigest}
              onChange={async (on) => {
                setDigestOptOut(!on);
                setSavingDigest(true);
                try {
                  const res = await fetch("/api/auth/profile", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ digestOptOut: !on }),
                  });
                  if (!res.ok) throw new Error();
                  toast(on ? "Weekly digest enabled" : "Weekly digest disabled", "success");
                } catch {
                  // Show what's actually saved, not the change that failed.
                  setDigestOptOut(on);
                  toast("Couldn't change the weekly digest. Try again.", "error");
                } finally {
                  setSavingDigest(false);
                }
              }}
            />
          </SettingsRow>
        </SettingsSection>

        {/* Holiday pay: read-only, UK only */}
        {profile?.workCountry === "GB" && holidayPayOnPlan && (
          <SettingsSection id="holiday-pay" title="Holiday pay">
            {holidayPay === null || holidayPay.weeksOnRecord === 0 ? (
              <SettingsRow
                title="Daily rate"
                description="Your holiday pay rate is calculated automatically after earnings history is recorded."
              >
                <span className="text-[15px] font-medium text-ink">Not known yet</span>
              </SettingsRow>
            ) : (
              <SettingsRow
                title="Daily rate"
                description={`Based on your average earnings over your last ${holidayPay.paidWeeksCount} recorded paid week${
                  holidayPay.paidWeeksCount === 1 ? "" : "s"
                }. This rate will apply to your next approved holiday.`}
              >
                <span className="text-[15px] font-medium text-ink">
                  {holidayPay.averageDailyRate !== null ? formatGBP(holidayPay.averageDailyRate) : "Not known yet"}
                </span>
              </SettingsRow>
            )}
          </SettingsSection>
        )}

        <SettingsSection id="password" title="Password">
          <form onSubmit={handleChangePassword} className="divide-y divide-line">
            <SettingsRow title="Current password" htmlFor="currentPassword">
              <div className="w-full">
                <Input
                  id="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  className={field}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
            </SettingsRow>
            <SettingsRow title="New password" htmlFor="newPassword" description="At least 8 characters.">
              <div className="w-full">
                <Input
                  id="newPassword"
                  type="password"
                  autoComplete="new-password"
                  className={field}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
            </SettingsRow>
            <SettingsRow title="Confirm new password" htmlFor="confirmPassword">
              <div className="w-full">
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  className={field}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </SettingsRow>
            <SettingsRow
              title="Change password"
              description="You'll be signed out everywhere else."
              below={
                passwordError ? (
                  <p role="alert" className="rounded-md bg-short-wash p-3 text-sm text-short">{passwordError}</p>
                ) : passwordSuccess ? (
                  <p className="flex items-center gap-2 rounded-md bg-available-wash p-3 text-sm text-available">
                    <CheckCircle size={16} />
                    Password changed successfully
                  </p>
                ) : null
              }
            >
              <Button
                type="submit"
                className="px-4"
                disabled={savingPassword || !currentPassword || !newPassword || !confirmPassword}
              >
                {savingPassword ? "Changing…" : "Change password"}
              </Button>
            </SettingsRow>
          </form>
        </SettingsSection>
      </div>
    </SettingsPage>
  );
}
