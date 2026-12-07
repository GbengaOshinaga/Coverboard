"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PRICING, type PricingTier } from "@/config/pricing";

function tierSignupHref(tier: PricingTier) {
  return `/signup?plan=${tier.name.toLowerCase()}`;
}

export function PricingCard({ tier }: { tier: PricingTier }) {
  const isFree = tier.price_monthly === 0;
  const signupHref = tierSignupHref(tier);
  // The recommended plan inverts to harbour instead of wearing a coloured edge.
  const dark = tier.highlighted;
  const strong = dark ? "text-white" : "text-ink";
  const quiet = dark ? "text-white/80" : "text-slate";

  return (
    <div
      className={`flex h-full flex-col rounded-lg border p-6 sm:p-8 ${
        dark ? "border-harbour bg-harbour" : "border-flax bg-paper"
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className={`text-title-sm ${strong}`}>{tier.name}</h3>
          {tier.badge && (
            <span className="rounded-full bg-white px-2.5 py-0.5 text-caption text-harbour">{tier.badge}</span>
          )}
        </div>
        <p className={`mt-1 text-sm ${quiet}`}>{tier.tagline}</p>

        <div className="mt-4 flex items-baseline gap-1">
          <span className={`text-display-md tabular-nums ${strong}`}>
            {PRICING.currency}
            {tier.price_monthly}
          </span>
          <span className={`text-sm ${quiet}`}>/mo</span>
        </div>
        <p className={`mt-1 text-caption ${strong}`}>{tier.headcount}</p>
        {!isFree && (
          <p className={`text-xs ${quiet}`}>Excl. VAT where applicable</p>
        )}
      </div>

      <ul className={`mt-5 flex-1 space-y-2.5 border-t pt-5 text-sm ${dark ? "border-white/15 text-white" : "border-flax text-slate"}`}>
        {tier.features.map((f) => (
          <li key={f} className="flex items-start gap-2">
            <Check size={16} className={`mt-0.5 shrink-0 ${dark ? "text-harbour-muted" : "text-brand-pressed"}`} aria-hidden />
            <span className="leading-snug">{f}</span>
          </li>
        ))}
      </ul>

      <Link
        href={signupHref}
        className={`mt-6 flex h-11 items-center justify-center rounded-md text-button transition-colors ${
          dark
            ? "bg-brand text-white hover:bg-brand-pressed"
            : "border border-flax bg-paper text-ink hover:bg-mist"
        }`}
      >
        {tier.cta}
      </Link>
    </div>
  );
}

const HOMEPAGE_TIERS = ["Free", "Starter", "Growth"];

export function PricingSection() {
  const tiers = PRICING.tiers.filter((t) => HOMEPAGE_TIERS.includes(t.name));

  return (
    <section id="pricing" className="py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="mb-3 text-eyebrow text-brand-pressed">Pricing</p>
          <h2 className="text-display-md text-ink lg:text-display-lg">
            Cover is included on every plan.
          </h2>
          <p className="mt-4 text-body-lg text-slate">
            Pay for team size and the HR extras you need. Month-to-month, no
            contract.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tiers.map((tier) => (
            <PricingCard key={tier.name} tier={tier} />
          ))}
        </div>

        <p className="mt-8 text-center text-sm text-slate">
          Running several locations? Every plan handles cover across them.
          Scale adds analytics across locations, and Pro adds the audit log
          and priority support.{" "}
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1 font-medium text-brand-pressed hover:underline"
          >
            Compare all plans
            <ArrowRight size={14} aria-hidden />
          </Link>
        </p>

        <p className="mt-10 text-center text-sm text-slate">
          Free up to 5 employees, no card required. Paid plans include a 14-day
          free trial.
        </p>
      </div>
    </section>
  );
}
