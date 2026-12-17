"use client";

import Link from "next/link";
import {
  STATUTORY_PAY_PLAN_NOTE,
  StatutoryPayTrialButton,
  StatutoryPayTrialNote,
} from "./statutory-pay-trial";
import {
  AlertTriangle,
  Phone,
  Users,
  Globe,
  ShieldCheck,
  Check,
  ArrowRight,
} from "lucide-react";
import { BlurText } from "@/components/motion/blur-text";
import { FadeIn } from "@/components/motion/fade-in";
import { LandingNavbar } from "./navbar";
import { PricingSection } from "./pricing-section";
import { LandingFooter } from "./footer";
import { PRICING } from "@/config/pricing";

function HeroSection() {
  return (
    <section className="pb-16 pt-12 md:pb-24 md:pt-24">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <p className="mb-5 text-eyebrow text-brand-pressed">Staff cover for UK shift-based teams</p>

        <h1 className="text-display-md text-ink md:text-display-lg lg:text-display-xl">
          <BlurText text="Know who's off. Know where you're short." />
        </h1>

        <p className="mt-6 mx-auto max-w-2xl text-body-lg text-slate">
          When someone calls in sick, log it and see exactly which shift is short and who&apos;s free to cover. Coverboard helps shift-based teams manage leave, absence and cover in one place.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/signup"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand px-6 text-button text-white transition-colors hover:bg-brand-pressed sm:w-auto"
          >
            Start free <ArrowRight size={18} />
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex h-12 w-full items-center justify-center rounded-md border border-flax bg-paper px-6 text-button text-ink transition-colors hover:bg-mist sm:w-auto"
          >
            See how it works
          </a>
        </div>

        {/* Trust line: kept quiet, and all factual. */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-stone">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={15} className="text-stone" aria-hidden />
            UK GDPR compliant
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Globe size={15} className="text-stone" aria-hidden />
            UK data residency
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check size={15} className="text-stone" aria-hidden />
            No card required
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check size={15} className="text-stone" aria-hidden />
            Cancel anytime
          </span>
        </div>
      </div>

      <SickCallSequence />
    </section>
  );
}

// The 7:10am story, told with what the product really does: a manager logs the
// call, the short shift shows up, and the cover list matches CoverOptions
// (contract type for who's free; the clashing shift for who isn't). No
// "notify" or "ask to cover" step: Coverboard doesn't message staff.
const reasonPill: Record<string, string> = {
  Free: "bg-available-wash text-available",
  "Needs 11h rest": "bg-rest-wash text-rest",
  "On leave": "bg-leave-wash text-leave",
};

const sickCallCandidates = [
  { name: "Sarah T.", note: "Variable hours · 22h this week", free: true, reason: "Free" },
  { name: "Priya K.", note: "Zero-hours · 8h this week", free: true, reason: "Free" },
  { name: "Tom R.", note: "Night shift until 08:00", free: false, reason: "Needs 11h rest" },
];

function SickCallSequence() {
  return (
    <div className="mx-auto mt-12 max-w-6xl px-4 sm:px-6 md:mt-16">
      <p className="mb-4 text-center text-sm font-medium text-stone">
        Tuesday, 7:10am. Your phone rings.
      </p>
      <div className="grid gap-4 md:grid-cols-3" aria-label="Example: logging a sick call and finding cover">
        <div className="flex flex-col rounded-xl border border-flax bg-paper p-6 motion-safe:animate-rise">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tabular-nums text-stone">07:10</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-mist text-slate">
              <Phone className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-3 text-title text-ink">Amara calls in sick</p>
          <p className="mt-1 text-sm text-stone">Care · Day shift, 08:00–20:00</p>
          <div className="mt-5 flex items-center gap-2 rounded-lg bg-mist px-3 py-2 text-sm text-slate md:mt-auto">
            <Check className="h-4 w-4 shrink-0 text-brand-pressed" aria-hidden />
            Logged by the manager on shift
          </div>
        </div>

        <div className="rounded-xl border border-flax bg-paper p-6 motion-safe:animate-rise motion-safe:[animation-delay:400ms]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tabular-nums text-stone">07:11</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-short-wash text-short">
              <AlertTriangle className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-3 text-title text-ink">Day shift is short</p>
          <p className="mt-1 text-sm text-stone">Care · minimum 5 on shift</p>
          <div className="mt-5 flex items-end justify-between">
            <p className="text-display-md tabular-nums text-short">
              4<span className="text-title text-stone"> / 5</span>
            </p>
            <span className="rounded-full bg-short-wash px-2.5 py-1 text-caption text-short">
              1 person needed
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-sm bg-sand">
            <div className="h-full w-4/5 rounded-sm bg-short" />
          </div>
        </div>

        <div className="rounded-xl border border-flax bg-paper p-6 motion-safe:animate-rise motion-safe:[animation-delay:800ms]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tabular-nums text-stone">07:11</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-available-wash text-available">
              <Users className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-3 text-title text-ink">Who could cover</p>
          <ul className="mt-3 divide-y divide-flax">
            {sickCallCandidates.map((c) => (
              <li key={c.name} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className={`text-sm font-medium ${c.free ? "text-ink" : "text-stone line-through"}`}>
                    {c.name}
                  </p>
                  <p className="truncate text-xs tabular-nums text-stone">{c.note}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-caption ${
                    reasonPill[c.reason]
                  }`}
                >
                  {c.reason}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-5 text-center text-sm text-stone">
        From the call to knowing who to ring, without digging through the rota.
      </p>
    </div>
  );
}

function MiniCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-paper p-4" aria-hidden>
      <p className="mb-3 text-caption text-stone">{label}</p>
      {children}
    </div>
  );
}

function LeavePreview() {
  return (
    <MiniCard label="Leave request">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-ink">Fatima K.</p>
        <span className="text-xs text-stone">Annual leave</span>
      </div>
      <p className="text-xs text-stone mt-0.5">Wed 19 – Fri 21 · 3 days</p>
      <p className="text-xs text-slate mt-3">
        Balance after: <span className="font-semibold text-ink">12 of 28 days</span>
      </p>
      <div className="mt-3 flex gap-2">
        <span className="rounded-md bg-brand px-2.5 py-1 text-xs font-medium text-white">Approve</span>
        <span className="rounded-md border border-flax px-2.5 py-1 text-xs font-medium text-slate">Decline</span>
      </div>
    </MiniCard>
  );
}

function AbsencePreview() {
  return (
    <MiniCard label="Absence">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-ink">Priya S.</p>
        <span className="rounded-full bg-sick-wash px-2.5 py-1 text-caption text-sick">Sick</span>
      </div>
      <p className="text-xs text-stone mt-0.5">Thu 20 – Fri 21 · Care staff – nights</p>
      <div className="mt-3 rounded-md bg-short-wash px-3 py-2">
        <p className="text-xs font-semibold text-short">Cover impact</p>
        <p className="text-xs text-short mt-0.5">Nights drop to 3 of 4 on 2 days</p>
      </div>
    </MiniCard>
  );
}

function CoverPreview() {
  const week = [
    { day: "M", ok: true },
    { day: "T", ok: true },
    { day: "W", ok: true },
    { day: "T", ok: false },
    { day: "F", ok: false },
    { day: "S", ok: true },
    { day: "S", ok: true },
  ];
  return (
    <MiniCard label="Cover · Care staff – nights">
      <div className="flex justify-between text-xs text-slate">
        <span>
          Minimum <span className="font-semibold text-ink">4</span>
        </span>
        <span>
          Available <span className="font-semibold text-short">3</span>
        </span>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1">
        {week.map((d, i) => (
          <div
            key={i}
            className={`rounded-sm py-1.5 text-center text-xs font-medium ${
              d.ok ? "bg-available-wash text-available" : "bg-short-wash text-short"
            }`}
          >
            {d.day}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs font-medium text-short">Below minimum Thu &amp; Fri</p>
    </MiniCard>
  );
}

const pillars = [
  {
    title: "Leave",
    description: "Manage requests, balances and approvals.",
    preview: LeavePreview,
  },
  {
    title: "Absence",
    description: "See how sickness affects your team.",
    preview: AbsencePreview,
  },
  {
    title: "Cover",
    description: "See who's available and get warned before a request leaves you short.",
    preview: CoverPreview,
  },
];

// Mirrors what CoverOptions shows (src/components/leave/cover-options.tsx),
// built on the rules in src/lib/shiftCover.ts. Hours are scheduled hours from
// working patterns. Don't add "ask to cover" or qualifications until the
// product has them.
const coverRows = [
  { name: "Leah W.", note: "Zero-hours · 12h this week", free: true, reason: "Free" },
  { name: "Ben C.", note: "Part-time · 20h this week", free: true, reason: "Free" },
  { name: "Jas P.", note: "Lunch shift until 16:00", free: false, reason: "Needs 11h rest" },
  { name: "Dan M.", note: "", free: false, reason: "On leave" },
];

const findCoverPoints = [
  {
    title: "See the gap, shift by shift",
    description:
      "Minimums are set per shift and per day of the week, so a short night shows up even when the day looks fine.",
  },
  {
    title: "See who's free, and who isn't",
    description:
      "Everyone who isn't working, isn't on leave and would still get 11 hours' rest, with their contract and hours already scheduled that week. Anyone ruled out shows why.",
  },
  {
    title: "Decide, and keep a record",
    description:
      "Arrange cover with the people listed, then approve. If you approve below minimum, the override is logged.",
  },
];

// Kept deliberately quiet: cover is the pitch. Split by plan so nothing paid
// reads as free (planFeatures.ts, plans.ts); per-plan detail lives in pricing.
const hrEssentials = ["Holiday for every contract type", "all UK statutory leave types", "fit notes", "6-year holiday records"];
const hrEssentialsOnPaidPlans = ["statutory pay", "right to work checks", "an audit log"];

function FeaturesSection() {
  return (
    <section id="features" className="py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="mb-3 text-eyebrow text-brand-pressed">Leave · Absence · Cover</p>
          <h2 className="text-display-md text-ink lg:text-display-lg">
            Everything you need to keep shifts covered.
          </h2>
          <p className="mt-4 text-body-lg text-slate">
            Leave and absence change your staffing. Coverboard shows you the
            impact before it becomes a problem.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {pillars.map((p, i) => (
            <FadeIn key={p.title} delay={i * 0.08} className="rounded-lg border border-flax bg-paper p-6">
              <p.preview />
              <h3 className="mt-6 text-title text-ink">{p.title}</h3>
              <p className="mt-1 text-base text-slate">{p.description}</p>
            </FadeIn>
          ))}
        </div>

        <p className="mt-8 text-center text-sm text-stone">
          <span className="font-medium text-slate">Plus the HR essentials:</span>{" "}
          {hrEssentials.join(" · ")}. On paid plans: {hrEssentialsOnPaidPlans.join(" · ")}.{" "}
          <Link href="/pricing" className="whitespace-nowrap text-brand-pressed hover:underline">
            See what&apos;s in each plan
          </Link>
        </p>
      </div>
    </section>
  );
}

function FindCoverSection() {
  return (
    <section id="find-cover" className="py-16 md:py-24 bg-sand">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 grid md:grid-cols-2 gap-10 md:gap-14 items-center">
        <div>
          <p className="mb-3 text-eyebrow text-brand-pressed">Finding cover</p>
          <h2 className="text-display-md text-ink lg:text-display-lg">
            Before you say yes, see the gap.
          </h2>
          <p className="mt-4 text-body-lg text-slate">
            When a holiday request would leave a shift below minimum, you see it
            before you approve, along with who could step in.
          </p>
          <ul className="mt-8 space-y-5">
            {findCoverPoints.map((p) => (
              <li key={p.title} className="flex gap-3">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-brand-pressed" />
                <div>
                  <h3 className="font-semibold text-ink">{p.title}</h3>
                  <p className="mt-0.5 text-sm text-slate leading-relaxed">{p.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-flax bg-paper p-6" aria-hidden>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-stone">Holiday request · Marcus J.</p>
              <p className="mt-1 text-sm font-semibold text-ink">Saturday · Evening</p>
              <p className="text-xs text-stone">Kitchen · 17:00–23:00</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-short-wash px-2.5 py-1 text-caption text-short">
              <AlertTriangle className="h-3 w-3" />
              1 person needed
            </span>
          </div>
          <p className="mt-1 text-xs text-stone">Approving leaves 2 of 3 on shift</p>

          <p className="mt-5 mb-1 text-xs font-medium text-stone">
            Could cover
          </p>
          <ul className="divide-y divide-flax text-sm">
            {coverRows.map((r) => (
              <li key={r.name} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className={r.free ? "text-ink" : "text-stone line-through"}>
                    {r.name}
                  </p>
                  {r.note && <p className="text-xs text-stone">{r.note}</p>}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-caption ${
                    reasonPill[r.reason]
                  }`}
                >
                  {r.reason}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 rounded-md bg-mist px-3 py-2 text-xs text-slate">
            Cover arranged? Approve the request. If you approve below minimum, the
            override is recorded in the audit history.
          </div>
        </div>
      </div>
    </section>
  );
}

// Mirrors the payroll report (src/lib/payroll-columns.ts). Figures use the
// 2026/27 rates: SSP £123.25 a week (5-day week, so £24.65 a day), SMP and
// SPP £194.32 a week, paid by calendar day (÷ 7). Keep claims to what the
// report really works out.
const payRows = [
  { name: "Priya S.", type: "SSP", detail: "6 qualifying days", amount: "£147.90" },
  { name: "Amara O.", type: "SMP", detail: "31 days at the flat rate", amount: "£860.56" },
  { name: "Tom B.", type: "Paternity pay", detail: "2 weeks from 12 Oct", amount: "£388.64" },
  { name: "Sam R.", type: "Leaver", detail: "4.5 days' holiday owed", amount: "£432.00" },
];

const statutoryPayPoints = [
  {
    title: "Sick pay from the first day off",
    description:
      "Qualifying days come from their working pattern, linked spells are joined up, and the right weekly rate is applied.",
  },
  {
    title: "Maternity, adoption, paternity, shared parental and neonatal pay",
    description:
      "Earnings and service tests at the right week, the 90% weeks then the flat rate, and the weeks left to share.",
  },
  {
    title: "Holiday pay, including for leavers",
    description:
      "A 52-week average rate on every day of holiday, and the holiday owed to anyone whose last day falls in the period.",
  },
  {
    title: "Ready for your payroll",
    description:
      "One report per pay period, as CSV or Excel, with the dates and basis behind every figure.",
  },
];

function StatutoryPaySection() {
  return (
    <section id="statutory-pay" className="py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 grid md:grid-cols-2 gap-10 md:gap-14 items-center">
        <div className="md:order-2">
          <p className="mb-3 text-eyebrow text-brand-pressed">
            Statutory pay{" "}
            <span className="ml-1 rounded-full bg-sand px-2.5 py-1 text-caption tracking-normal text-slate">
              {STATUTORY_PAY_PLAN_NOTE}
            </span>
          </p>
          <h2 className="text-display-md text-ink lg:text-display-lg">
            The pay that goes with the leave, worked out.
          </h2>
          <p className="mt-4 text-body-lg text-slate">
            Book the leave and Coverboard works out who qualifies, which weeks are paid and at
            what rate. Each pay period, the payroll report lists every statutory payment, ready
            for your payroll provider.
          </p>
          <ul className="mt-8 space-y-5">
            {statutoryPayPoints.map((p) => (
              <li key={p.title} className="flex gap-3">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-brand-pressed" />
                <div>
                  <h3 className="font-semibold text-ink">{p.title}</h3>
                  <p className="mt-0.5 text-sm text-slate leading-relaxed">{p.description}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <StatutoryPayTrialButton />
            <Link
              href="/guides/uk-statutory-leave-types"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-pressed hover:underline"
            >
              UK statutory leave types explained
              <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
          <StatutoryPayTrialNote className="mt-3 max-w-md" />
        </div>

        <div className="md:order-1 rounded-xl border border-flax bg-paper p-6" aria-hidden>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-stone">Payroll report</p>
              <p className="mt-1 text-sm font-semibold text-ink">1 – 31 October 2026</p>
            </div>
            <div className="flex gap-1.5">
              <span className="rounded-md border border-flax px-2 py-0.5 text-xs font-medium text-slate">CSV</span>
              <span className="rounded-md border border-flax px-2 py-0.5 text-xs font-medium text-slate">Excel</span>
            </div>
          </div>
          <ul className="mt-4 divide-y divide-flax text-sm">
            {payRows.map((r) => (
              <li key={r.name} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-ink">
                    {r.name} <span className="text-xs text-stone">· {r.type}</span>
                  </p>
                  <p className="text-xs text-stone">{r.detail}</p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-ink">{r.amount}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-md bg-mist px-3 py-2 text-xs text-slate">
            Every figure comes with its dates and basis, so your payroll provider can check it.
          </div>
        </div>
      </div>
    </section>
  );
}

const steps = [
  {
    step: "1",
    title: "Leave is booked or sickness is logged",
    description:
      "Staff book holiday from their phone. When someone calls in sick, a manager logs it in a few taps. Either way, a gap shows up straight away.",
  },
  {
    step: "2",
    title: "Coverboard checks cover",
    description:
      "You see, shift by shift, whether approving leaves the team below its minimum, and who else is already off.",
  },
  {
    step: "3",
    title: "Find cover",
    description:
      "For each short shift, you see who could cover it: not working, not on leave, and with 11 hours' rest either side.",
  },
  {
    step: "4",
    title: "Everyone stays in the loop",
    description:
      "Approve once cover is sorted. Balances and the team calendar update straight away, the employee hears back by email or Slack, and any override is recorded.",
  },
];

// Coverboard works next to a rota: no rota builder and no shift import
// (docs/internal/decisions.md, 1). Update these if either changes.
const rotaQuestions = [
  {
    q: "Does Coverboard replace my rota?",
    a: "No. Keep the rota you have. Coverboard works alongside it, handling leave, sickness and cover.",
  },
  {
    q: "How does it know who's working?",
    a: "You add your shifts and the days each person usually works them. It doesn't import shifts from rota software.",
  },
  {
    q: "What if our shifts change every week?",
    a: "Cover works best when people's shifts are much the same each week. If yours change a lot, the gaps it shows won't be reliable.",
  },
];

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-16 md:py-24 bg-sand">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="mb-3 text-eyebrow text-brand-pressed">How it works</p>
          <h2 className="text-display-md text-ink lg:text-display-lg">
            From &ldquo;someone&apos;s off&rdquo; to &ldquo;you&apos;re covered.&rdquo;
          </h2>
        </div>

        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((s, i) => (
            <li key={s.step}>
              <FadeIn delay={i * 0.08}>
                <p className="mb-3 text-title tabular-nums text-brand-pressed">{s.step}</p>
                <h3 className="mb-2 text-title text-ink">{s.title}</h3>
                <p className="text-base text-slate">{s.description}</p>
              </FadeIn>
            </li>
          ))}
        </ol>

        <dl className="mt-14 grid gap-8 border-t border-flax pt-10 md:grid-cols-3">
          {rotaQuestions.map((r) => (
            <div key={r.q}>
              <dt className="font-semibold text-ink">{r.q}</dt>
              <dd className="mt-1 text-base text-slate">{r.a}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-14 text-center text-sm text-slate">
          To set up, add your team, your shifts and who usually works them, then set minimum cover.{" "}
          <Link
            href="/signup"
            className="font-medium text-brand-pressed underline underline-offset-2 hover:no-underline"
          >
            Start free
          </Link>
        </p>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="bg-sand py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
        <h2 className="mx-auto max-w-3xl text-display-md text-ink lg:text-display-lg">
          Stop finding out you&apos;re <span className="whitespace-nowrap">short-staffed</span> at the last minute.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-body-lg text-slate">
          See who&apos;s off and where you&apos;re short, before you approve the
          next request.
        </p>
        <div className="mt-8 flex justify-center">
          <Link
            href="/signup"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand px-6 text-button text-white transition-colors hover:bg-brand-pressed sm:w-auto"
          >
            Start free <ArrowRight size={18} />
          </Link>
        </div>
        <p className="mt-4 text-sm text-slate">
          Free up to 5 employees. No card required. No contract.
        </p>
      </div>
    </section>
  );
}

export function LandingPage() {
  return (
    <div className="min-h-screen bg-linen">
      <LandingNavbar />
      <HeroSection />
      <FeaturesSection />
      <FindCoverSection />
      <StatutoryPaySection />
      <HowItWorksSection />
      <PricingSection />
      <CTASection />
      <LandingFooter />
    </div>
  );
}
