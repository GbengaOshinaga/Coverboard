"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { SettingsPage } from "@/components/settings/settings-page";
import { PRICING } from "@/config/pricing";

type BillingSummary = {
  plan: string;
  planName: string | null;
  planPriceGbp: number | null;
  subscriptionStatus: string | null;
  trialEndsAt: string | null;
  cardAdded: boolean;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
};

type PlanKey = "starter" | "growth" | "scale" | "pro";

// The paid plans as the pricing page describes them (src/config/pricing.ts),
// so what's listed here can't drift from what's sold.
const PAID_PLAN_KEYS: readonly PlanKey[] = ["starter", "growth", "scale", "pro"];
const PLANS: ReadonlyArray<{
  key: PlanKey;
  name: string;
  priceGbp: number;
  blurb: string;
  features: string[];
}> = PAID_PLAN_KEYS.map((key) => {
  const tier = PRICING.tiers.find((t) => t.name.toLowerCase() === key)!;
  return {
    key,
    name: tier.name,
    priceGbp: tier.price_monthly,
    blurb: tier.tagline,
    features: [tier.headcount, ...tier.features],
  };
});

const FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function currentPlanKeyFromName(name: string | null): PlanKey | null {
  if (!name) return null;
  const lower = name.toLowerCase();
  if (lower === "starter" || lower === "growth" || lower === "scale" || lower === "pro") {
    return lower;
  }
  return null;
}

export default function ChangePlanPage() {
  const router = useRouter();
  const { update: updateSession } = useSession();
  const { toast } = useToast();
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingPlan, setPendingPlan] = useState<PlanKey | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/billing/summary");
      if (!cancelled) {
        if (res.ok) setSummary(await res.json());
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const currentPlanKey = useMemo(
    () => (summary ? currentPlanKeyFromName(summary.planName) : null),
    [summary]
  );

  // Free users see the same grid but every "Switch to X" routes to the
  // add-payment page with the chosen plan preselected — they need to add
  // a card AND pick a tier in one step, which the change-plan API can't do.
  const isFreePlan = summary?.plan === "FREE";

  const blockingReason: string | null = useMemo(() => {
    if (!summary) return null;
    // Free → Paid is a different flow, not a block. Handled below.
    if (isFreePlan) return null;
    if (!summary.cardAdded) {
      return "Add a payment method before changing plan.";
    }
    if (summary.cancelAtPeriodEnd) {
      return "Reactivate your subscription before changing plan.";
    }
    const status = summary.subscriptionStatus;
    if (status === "canceled" || status === "paused" || status === "past_due") {
      return "Your subscription is not in a state that allows plan changes.";
    }
    return null;
  }, [summary, isFreePlan]);

  function startPlanChange(planKey: PlanKey) {
    if (isFreePlan) {
      // Free user upgrading — they need to pick a tier AND add a card,
      // which the change-plan endpoint can't do. Hand off to add-payment
      // with the chosen plan as a query param.
      router.push(`/settings/billing/add-payment?plan=${planKey}`);
      return;
    }
    setPendingPlan(planKey);
  }

  const isTrialing = summary?.subscriptionStatus === "trialing";
  const periodEnd = summary?.currentPeriodEnd
    ? FMT.format(new Date(summary.currentPeriodEnd))
    : null;
  const trialEnd = summary?.trialEndsAt
    ? FMT.format(new Date(summary.trialEndsAt))
    : null;

  async function handleConfirm() {
    if (!pendingPlan) return;
    setBusy(true);
    const res = await fetch("/api/billing/change-plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planKey: pendingPlan }),
    });
    setBusy(false);
    if (res.ok) {
      const data = (await res.json()) as { planName: string };
      setPendingPlan(null);
      toast(`Switched to ${data.planName}`, "success");
      // Pick up the new plan in the session, so a team held at Billing for
      // outgrowing its plan is let back in straight away.
      await updateSession();
      router.push("/settings/billing");
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      toast(data.error ?? "Could not change plan", "error");
    }
  }

  if (loading) {
    return (
      <SettingsPage
        title="Change plan"
        description="Switch tiers any time. Changes take effect immediately."
        back={{ href: "/settings/billing", label: "Back to billing" }}
        wide
      >
        <p className="text-sm text-stone">Loading plans…</p>
      </SettingsPage>
    );
  }

  if (!summary) {
    return (
      <SettingsPage
        title="Change plan"
        description="Switch tiers any time. Changes take effect immediately."
        back={{ href: "/settings/billing", label: "Back to billing" }}
        wide
      >
        <p className="text-sm text-short">Could not load billing information.</p>
      </SettingsPage>
    );
  }

  const pending = pendingPlan ? PLANS.find((p) => p.key === pendingPlan) : null;
  const currentPlanForDialog = currentPlanKey
    ? PLANS.find((p) => p.key === currentPlanKey)
    : null;
  const isUpgrade =
    pending && currentPlanForDialog
      ? pending.priceGbp > currentPlanForDialog.priceGbp
      : false;

  return (
    <SettingsPage
      title="Change plan"
      description="Switch tiers any time. Changes take effect immediately."
      back={{ href: "/settings/billing", label: "Back to billing" }}
      wide
    >
      <div className="space-y-6">
      {blockingReason && (
        <div className="rounded-md border border-rest/25 bg-rest-wash p-3 text-sm text-rest">
          {blockingReason}{" "}
          {!summary.cardAdded && (
            <Link
              href="/settings/billing/add-payment"
              className="font-medium underline underline-offset-2"
            >
              Add payment details
            </Link>
          )}
          {summary.cancelAtPeriodEnd && (
            <Link
              href="/settings/billing"
              className="font-medium underline underline-offset-2"
            >
              Reactivate on billing →
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((plan) => {
          const isCurrent = plan.key === currentPlanKey;
          return (
            <Card
              key={plan.key}
              className={`flex h-full flex-col ${isCurrent ? "border-brand" : ""}`}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{plan.name}</CardTitle>
                  {isCurrent && <Badge variant="default">Current</Badge>}
                </div>
                <CardDescription>{plan.blurb}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4">
                <div>
                  <p className="text-2xl font-semibold text-ink">
                    £{plan.priceGbp}
                    <span className="text-sm font-normal text-stone">/month</span>
                  </p>
                  <p className="text-xs text-stone">Excl. VAT where applicable</p>
                </div>
                <ul className="min-h-0 flex-1 space-y-2 text-sm text-slate">
                  {plan.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check size={16} className="mt-0.5 shrink-0 text-brand" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  onClick={() => startPlanChange(plan.key)}
                  disabled={isCurrent || Boolean(blockingReason)}
                  className="mt-auto w-full shrink-0"
                  variant={isCurrent ? "outline" : "default"}
                >
                  {isCurrent
                    ? "Current plan"
                    : isFreePlan
                    ? `Upgrade to ${plan.name}`
                    : `Switch to ${plan.name}`}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="text-xs text-stone">
        {isFreePlan
          ? "You'll be asked for a card on the next step. Your first invoice is the prorated remainder of the current month; no trial."
          : "Plan changes are prorated. Any unused time on your current plan is credited toward the new plan on your next invoice."}
      </p>

      <Dialog
        open={Boolean(pending)}
        onClose={() => (busy ? null : setPendingPlan(null))}
        title={pending ? `Switch to ${pending.name}?` : ""}
      >
        {pending && (
          <>
            <p className="text-sm text-slate">
              You&apos;ll move to{" "}
              <strong>
                {pending.name} (£{pending.priceGbp}/month)
              </strong>{" "}
              right away.
            </p>
            {isTrialing ? (
              <p className="mt-3 text-sm text-slate">
                You&apos;re still on trial{trialEnd ? ` until ${trialEnd}` : ""}, so
                you won&apos;t be charged until then. Your first invoice will reflect
                the new plan.
              </p>
            ) : (
              <p className="mt-3 text-sm text-slate">
                {isUpgrade
                  ? "You'll see a prorated charge for the rest of this billing period on your next invoice."
                  : "Unused time on your current plan will be credited toward your next invoice."}
                {periodEnd ? ` Next billing date: ${periodEnd}.` : ""}
              </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setPendingPlan(null)}
                disabled={busy}
                className="rounded-md border border-line px-4 py-2 text-sm font-medium text-slate hover:bg-mist"
              >
                Cancel
              </button>
              <Button onClick={handleConfirm} disabled={busy}>
                {busy ? "Switching…" : `Confirm switch to ${pending.name}`}
              </Button>
            </div>
          </>
        )}
      </Dialog>
      </div>
    </SettingsPage>
  );
}
