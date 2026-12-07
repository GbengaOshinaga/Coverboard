"use client";

import { Suspense, useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { GoogleButton } from "@/components/ui/google-button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PRICING } from "@/config/pricing";
import { TRIAL_DAYS } from "@/lib/plans";
import { trackClient, AnalyticsEvents } from "@/lib/analytics";

type PlanKey = "free" | "starter" | "growth" | "scale" | "pro";

const PLAN_TIER_NAMES: Record<PlanKey, string> = {
  free: "Free",
  starter: "Starter",
  growth: "Growth",
  scale: "Scale",
  pro: "Pro",
};

const ALL_PLAN_KEYS: PlanKey[] = ["free", "starter", "growth", "scale", "pro"];

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupInner />
    </Suspense>
  );
}

function SignupInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // "Start free" buttons link to plain /signup, so no plan means Free. Paid
  // plans arrive with ?plan= from the pricing cards.
  const preselected = (searchParams.get("plan") ?? "free").toLowerCase();
  const initialPlan: PlanKey = ALL_PLAN_KEYS.includes(preselected as PlanKey)
    ? (preselected as PlanKey)
    : "free";

  const [orgName, setOrgName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [plan, setPlan] = useState<PlanKey>(initialPlan);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Surface OAuth errors redirected back here (e.g. unverified Google email).
  useEffect(() => {
    if (searchParams.get("error") === "GoogleEmail") {
      setError(
        "We couldn't verify your Google email. Try signing up with your email and password."
      );
    }
  }, [searchParams]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          orgName,
          plan,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errorMsg = data.error ?? "Signup failed";
        setError(errorMsg);
        trackClient(AnalyticsEvents.SIGNUP_FAILED, {
          reason: errorMsg,
          selected_plan: plan,
        });
        setLoading(false);
        return;
      }

      const signInResult = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (signInResult?.ok) {
        router.push("/onboarding");
      } else {
        router.push("/login");
      }
    } catch {
      setError("Something went wrong");
      trackClient(AnalyticsEvents.SIGNUP_FAILED, {
        reason: "network_error",
        selected_plan: plan,
      });
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-linen p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white font-semibold text-lg">
            CB
          </div>
          <h1 className="mt-4 text-ink text-headline">
            Start managing your team&apos;s leave
          </h1>
          <p className="mt-1 text-sm text-stone">
            {plan === "free"
              ? `Free for up to 5 employees. No card required. Or choose a paid plan below to try everything free for ${TRIAL_DAYS} days.`
              : `${TRIAL_DAYS}-day free trial with everything included. No card required.`}
          </p>
          {plan !== "free" && (
            <p className="mt-1 text-xs text-stone">
              If you don&apos;t subscribe, all data is permanently deleted within
              30 days.
            </p>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Create your team</CardTitle>
            <CardDescription>
              We&apos;ll set up your organisation and make you the admin
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4 space-y-4">
              <GoogleButton
                label="Sign up with Google"
                onClick={() => signIn("google", { callbackUrl: `/welcome?plan=${plan}` })}
                disabled={loading}
              />
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-sand" />
                <span className="text-xs text-stone">or</span>
                <div className="h-px flex-1 bg-sand" />
              </div>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-md bg-short-wash p-3 text-sm text-short">
                  {error}
                </div>
              )}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate">
                  Choose a plan
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {ALL_PLAN_KEYS.map((k) => {
                    const tier = PRICING.tiers.find(
                      (t) => t.name === PLAN_TIER_NAMES[k]
                    );
                    const selected = plan === k;
                    const isFreeTier = k === "free";
                    return (
                      <button
                        type="button"
                        key={k}
                        onClick={() => setPlan(k)}
                        className={`rounded-lg border p-3 text-left transition-colors ${
                          selected
                            ? "border-brand bg-brand-wash ring-2 ring-brand"
                            : "border-flax bg-paper hover:bg-mist"
                        }`}
                      >
                        <div className="text-sm font-semibold text-ink">
                          {PLAN_TIER_NAMES[k]}
                        </div>
                        <div className="text-xs text-stone">
                          {isFreeTier ? "Free" : `£${tier?.price_monthly}/month`}
                        </div>
                        <div className="mt-0.5 text-xs text-stone">
                          {tier?.headcount}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-stone">
                  {plan === "free"
                    ? `Upgrade any time from Settings → Billing. Paid plans start with a ${TRIAL_DAYS}-day free trial.`
                    : `You can change this later. Nothing charged during the ${TRIAL_DAYS}-day trial.`
                    + " Prices shown are exclusive of VAT or local taxes, which we calculate at checkout based on your billing country."}
                </p>
              </div>
              <Input
                id="orgName"
                label="Team / company name"
                type="text"
                autoComplete="organization"
                placeholder="e.g. Acme Inc."
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                required
              />
              <div className="border-t border-flax pt-4">
                <p className="mb-3 text-xs font-medium text-stone">
                  Your account
                </p>
                <div className="space-y-4">
                  <Input
                    id="name"
                    label="Full name"
                    type="text"
                    autoComplete="name"
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                  <Input
                    id="email"
                    label="Work email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  <PasswordInput
                    id="password"
                    label="Password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading
                  ? "Creating your team..."
                  : plan === "free"
                  ? "Get started"
                  : `Start ${TRIAL_DAYS}-day free trial`}
              </Button>
              <p className="text-center text-xs text-stone">
                By creating an account you agree to our{" "}
                <Link
                  href="/terms"
                  target="_blank"
                  className="font-medium text-brand-pressed hover:underline"
                >
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy"
                  target="_blank"
                  className="font-medium text-brand-pressed hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </form>
            <div className="mt-4 text-center text-sm text-stone">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-brand-pressed hover:underline"
              >
                Sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
