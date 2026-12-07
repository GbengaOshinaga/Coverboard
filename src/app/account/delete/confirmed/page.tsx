"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

const FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export default function DeletionConfirmedPage() {
  const [scheduledFor, setScheduledFor] = useState<string | null>(null);

  useEffect(() => {
    const iso = sessionStorage.getItem("deletion-scheduled-for");
    if (iso) {
      try {
        setScheduledFor(FMT.format(new Date(iso)));
      } catch {
        setScheduledFor(null);
      }
    }
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-linen p-4">
      <div className="w-full max-w-lg rounded-xl bg-paper p-8  border border-flax">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-available-wash">
          <CheckCircle2 className="h-7 w-7 text-available" />
        </div>
        <h1 className="text-center text-ink text-headline">
          Deletion scheduled
        </h1>
        <p className="mt-3 text-center text-sm text-slate">
          Your Coverboard account is scheduled for permanent deletion
          {scheduledFor ? (
            <>
              {" "}
              on <strong>{scheduledFor}</strong>.
            </>
          ) : (
            " in 30 days."
          )}
        </p>
        <div className="mt-6 space-y-2 rounded-md bg-brand-wash p-4 text-sm text-brand-pressed">
          <p className="font-medium">Changed your mind?</p>
          <p>
            Sign back in and go to <strong>Settings</strong> to cancel the
            deletion and keep your data. After the scheduled date
            this option will no longer be available.
          </p>
        </div>
        <div className="mt-6 flex flex-col gap-2">
          <Link
            href="/login"
            className="flex w-full items-center justify-center rounded-md bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-pressed"
          >
            Sign back in to cancel
          </Link>
          <Link
            href="/"
            className="flex w-full items-center justify-center rounded-md border border-flax px-4 py-2.5 text-sm font-medium text-slate hover:bg-mist"
          >
            Back to home
          </Link>
        </div>
        <p className="mt-6 text-center text-xs text-stone">
          Questions? Email{" "}
          <a
            href="mailto:support@coverboard.io"
            className="text-brand-pressed hover:underline"
          >
            support@coverboard.io
          </a>
        </p>
      </div>
    </div>
  );
}
