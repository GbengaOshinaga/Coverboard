import Link from "next/link";
import { computeTrialState } from "@/lib/trial";

const DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function TrialBanner({
  trialEndsAt,
  subscriptionStatus,
  cardAdded,
  isAdmin,
}: {
  trialEndsAt: Date | null;
  subscriptionStatus: string | null;
  cardAdded: boolean;
  isAdmin: boolean;
}) {
  if (!isAdmin) return null;
  if (subscriptionStatus !== "trialing") return null;
  if (cardAdded) return null;

  const state = computeTrialState(trialEndsAt);
  if (!state) return null;

  const { daysLeft, tone, endsAt } = state;

  let bg = "bg-brand-wash border-brand/25 text-brand-pressed";
  let linkCls = "text-brand-pressed hover:underline";
  let label: string;

  if (tone === "ended") {
    bg = "bg-short-wash border-short/25 text-short";
    linkCls = "text-short hover:text-short";
    label = `Your trial ended on ${DATE_FMT.format(endsAt)}. Add your card now to continue using Coverboard.`;
  } else if (tone === "danger") {
    bg = "bg-short-wash border-short/25 text-short";
    linkCls = "text-short hover:text-short";
    label = "Your trial ends today. Add your card now to continue using Coverboard.";
  } else if (tone === "warn") {
    bg = "bg-rest-wash border-rest/25 text-rest";
    linkCls = "text-rest hover:text-rest";
    label = `Your trial ends in ${daysLeft} ${
      daysLeft === 1 ? "day" : "days"
    }. Add your card now to avoid losing access.`;
  } else {
    label = `${daysLeft} days left in your free trial. Add your card now to keep access after ${DATE_FMT.format(endsAt)}.`;
  }

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-sm ${bg}`}
    >
      <span>
        {label}{" "}
        <span className="hidden sm:inline">
          Your data is always safe.{" "}
          <Link
            href="/settings/billing"
            className={`underline underline-offset-2 ${linkCls}`}
          >
            Learn about data deletion
          </Link>
          .
        </span>
      </span>
      <Link
        href="/settings/billing/add-payment"
        className={`font-medium underline underline-offset-2 ${linkCls}`}
      >
        Add payment details →
      </Link>
    </div>
  );
}
