import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { daysUntil } from "@/lib/deletionScheduler";

const DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export default async function LockedPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const orgId = (session.user as Record<string, unknown>).organizationId as string;
  const org = await prisma.organization.findUnique({
    where: { id: orgId },
    select: {
      plan: true,
      trialExpiredGraceEndsAt: true,
      deletionScheduledFor: true,
    },
  });

  if (!org || org.plan !== "LOCKED") redirect("/dashboard");

  const deletionDate = org.deletionScheduledFor ?? org.trialExpiredGraceEndsAt;
  const daysLeft = daysUntil(deletionDate);
  const isImminent = typeof daysLeft === "number" && daysLeft <= 7;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-harbour/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl bg-paper p-8 shadow-raised">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white font-semibold text-lg">
          CB
        </div>
        <h1 className="text-center text-ink text-headline">
          Your trial has ended
        </h1>
        {typeof daysLeft === "number" && deletionDate ? (
          <div
            className={`mt-4 rounded-md border p-3 text-center text-sm ${
              isImminent
                ? "border-short/25 bg-short-wash text-short"
                : "border-rest/25 bg-rest-wash text-rest"
            }`}
          >
            You have <strong>{daysLeft} {daysLeft === 1 ? "day" : "days"}</strong>{" "}
            to reactivate before your data is permanently deleted on{" "}
            <strong>{DATE_FMT.format(deletionDate)}</strong>.
          </div>
        ) : (
          <p className="mt-3 text-center text-sm text-slate">
            Add your payment details to reactivate your Coverboard account.
          </p>
        )}
        <div className="mt-6 space-y-3">
          <Link
            href="/settings/billing/add-payment"
            className="flex w-full items-center justify-center rounded-md bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-pressed"
          >
            Add payment details
          </Link>
          <Link
            href="/settings/billing"
            className="flex w-full items-center justify-center rounded-md border border-line px-4 py-2.5 text-sm font-medium text-slate hover:bg-mist"
          >
            Manage billing
          </Link>
          <Link
            href="/account/delete"
            className="flex w-full items-center justify-center rounded-md px-4 py-2 text-xs font-medium text-short hover:bg-short-wash"
          >
            Delete account and all data now →
          </Link>
        </div>
        <p className="mt-6 text-center text-xs text-stone">
          Questions? Email us at{" "}
          <a
            href="mailto:support@coverboard.io"
            className="text-brand hover:underline"
          >
            support@coverboard.io
          </a>
        </p>
      </div>
    </div>
  );
}
