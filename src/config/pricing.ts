/**
 * Pricing tiers shown on the marketing pages and signup form.
 *
 * Feature lists here are MARKETING COPY — they describe the post-launch
 * intent. Several features (scheduled reports, leave operations dashboard,
 * multi-format export) are not yet built.
 * They will land before public launch; runtime feature gates in
 * `planFeatures.ts` only cover features actually wired into the codebase
 * today.
 *
 * What each plan lists must match what's gated in `planFeatures.ts` and
 * `plans.ts`: anything not gated is on every plan, so it belongs under Free.
 *
 * Headcount caps and admin caps live in `src/lib/plans.ts`
 * (PLAN_MAX_EMPLOYEES, PLAN_DEFAULT_MAX_ADMINS) and are enforced server-
 * side. Keep the human-readable copy here in sync with those numbers.
 */
import { SUPPORT_REPLY } from "@/lib/plans";

export type PricingTier = {
  /** Display name. Matches the `PLAN_LABELS` value in `plans.ts`. */
  name: string;
  tagline: string;
  /** GBP per month. £0 = free tier; no Stripe subscription is created. */
  price_monthly: number;
  /** Human-readable headcount note: "Up to 5 employees" or "Unlimited". */
  headcount: string;
  cta: string;
  highlighted: boolean;
  badge?: string;
  features: string[];
};

export type PricingConfig = {
  currency: string;
  tiers: PricingTier[];
};

export const PRICING: PricingConfig = {
  currency: "£",
  tiers: [
    {
      name: "Free",
      tagline: "Try Coverboard for your small team",
      price_monthly: 0,
      headcount: "Up to 5 employees",
      cta: "Start free",
      highlighted: false,
      features: [
        "Minimum cover & shift alerts",
        "See who's free to cover",
        "Holiday for every contract type, pro-rated (part-time, irregular and zero hours)",
        "All UK statutory leave types",
        "Carry-over rules and bank holidays by UK nation",
        "Sickness logging and fit notes",
        "Team calendar, leave requests & approvals",
        "Email notifications",
        `Email support, with a reply ${SUPPORT_REPLY.standard}`,
        "1 admin user",
      ],
    },
    {
      name: "Starter",
      tagline: "For small teams, with sick pay worked out",
      price_monthly: 19,
      headcount: "Up to 15 employees",
      cta: "Start free trial",
      highlighted: false,
      features: [
        "Everything in Free",
        "Statutory Sick Pay worked out, with the SSP report",
        "Weekly fit note alerts by email",
        "Weekly earnings records",
        "Up to 2 admin users",
      ],
    },
    {
      name: "Growth",
      tagline: "For a care home or busy site",
      price_monthly: 49,
      headcount: "Up to 75 employees",
      cta: "Start free trial",
      highlighted: true,
      badge: "Recommended",
      features: [
        "Everything in Starter",
        "Family leave pay worked out: SMP, SAP, SPP, ShPP, neonatal",
        "Every statutory payment in the payroll report",
        "52-week holiday pay, and what leavers are owed",
        "Bradford Factor reporting",
        "Right to work tracking",
        "Up to 5 admin users",
      ],
    },
    {
      name: "Scale",
      tagline: "For groups with several locations",
      price_monthly: 99,
      headcount: "Up to 200 employees",
      cta: "Start free trial",
      highlighted: false,
      features: [
        "Everything in Growth",
        "Absence trend analysis",
        "Cover analytics by location",
        "Custom leave types",
        "Scheduled report delivery (email)",
        "Data export in multiple formats",
        "Leave operations dashboard",
        `Faster email support, with a reply ${SUPPORT_REPLY.scale}`,
        "Unlimited admin users",
      ],
    },
    {
      name: "Pro",
      tagline: "For groups that need a record of who saw what",
      price_monthly: 179,
      headcount: "Unlimited employees",
      cta: "Start free trial",
      highlighted: false,
      features: [
        "Everything in Scale",
        "Activity log: see who viewed each profile, sickness note, and report",
        "Audit log",
        `Priority email support, with a reply ${SUPPORT_REPLY.pro}`,
        "Unlimited admin users",
      ],
    },
  ],
};
