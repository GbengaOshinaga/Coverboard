"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";

/** Every leave record with holiday pay, SSP, SMP and SPP, for the last 6 years. */
function holidayRecordsHref(): string {
  const to = new Date();
  const from = new Date(to);
  from.setFullYear(from.getFullYear() - 6);
  const day = (d: Date) => d.toISOString().slice(0, 10);
  return `/api/reports/payroll?format=excel&from=${day(from)}&to=${day(to)}`;
}

export default function DeleteAccountPage() {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (confirmation !== "DELETE") {
      setError("You must type DELETE exactly to confirm.");
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Deletion failed");
        setSubmitting(false);
        return;
      }
      sessionStorage.setItem(
        "deletion-scheduled-for",
        typeof data.scheduledFor === "string"
          ? data.scheduledFor
          : new Date(data.scheduledFor).toISOString()
      );
      router.push("/account/delete/confirmed");
      setTimeout(() => {
        signOut({ redirect: false });
      }, 100);
    } catch {
      setError("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-linen p-4">
      <div className="w-full max-w-xl">
        <Card className="border-short/25">
          <CardHeader>
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-short-wash">
              <AlertTriangle className="h-6 w-6 text-short" />
            </div>
            <CardTitle className="text-center text-short">
              Delete account and all data
            </CardTitle>
            <CardDescription className="text-center">
              This will permanently delete your organisation, all team members,
              and every leave record.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md border border-rest/25 bg-rest-wash p-4 text-sm text-rest">
              <p className="font-semibold">Download your holiday records first</p>
              <p className="mt-1 text-rest">
                As an employer you must keep records of holiday taken, carried
                over and holiday pay for 6 years. Deleting your account here
                doesn&apos;t remove that duty, so keep a copy.
              </p>
              <a
                href={holidayRecordsHref()}
                className="mt-2 inline-block font-medium text-rest underline hover:no-underline"
              >
                Download leave and pay records for the last 6 years (Excel)
              </a>
            </div>
            <div className="rounded-md border border-short/25 bg-short-wash p-4 text-sm text-short">
              <p className="font-semibold">What happens next</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-short">
                <li>Your subscription will be cancelled immediately.</li>
                <li>Your data will be scheduled for deletion in 30 days.</li>
                <li>
                  During that 30 days you can cancel the deletion from
                  Settings and restore your account.
                </li>
                <li>
                  After 30 days, all data is permanently and irrecoverably
                  deleted. This includes leave requests, sickness notes, and
                  earnings history.
                </li>
              </ul>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-md bg-short-wash p-3 text-sm text-short">
                  {error}
                </div>
              )}
              <Input
                id="confirmation"
                label="Type DELETE to confirm"
                type="text"
                placeholder="DELETE"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                autoComplete="off"
                required
              />
              <div className="flex gap-3">
                <Link
                  href="/settings/billing"
                  className="flex-1 rounded-md border border-flax px-4 py-2 text-center text-sm font-medium text-slate hover:bg-mist"
                >
                  Cancel
                </Link>
                <Button
                  type="submit"
                  className="flex-1 bg-short hover:bg-sick"
                  disabled={submitting || confirmation !== "DELETE"}
                >
                  {submitting ? "Scheduling deletion..." : "Delete my account"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
