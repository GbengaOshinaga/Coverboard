import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/require-active-session";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PlanLimitBanner } from "@/components/layout/plan-limit-banner";
import { planLimitWarning } from "@/lib/plan-headcount";
import { TrialBanner } from "@/components/layout/trial-banner";
import { PastDueBanner } from "@/components/layout/past-due-banner";
import { DeletionScheduledBanner } from "@/components/layout/deletion-scheduled-banner";
import { EmailVerificationBanner } from "@/components/layout/email-verification-banner";
import { getAssistantClientConfig } from "@/lib/assistant/access";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session, orgId } = await requireActiveSession();

  const sessionUser = session.user as Record<string, unknown>;
  const role = sessionUser.role as string | undefined;
  const userId = sessionUser.id as string;

  const [org, user] = await Promise.all([
    prisma.organization.findUnique({
      where: { id: orgId },
      select: {
        onboardingCompleted: true,
        trialEndsAt: true,
        subscriptionStatus: true,
        cardAdded: true,
        deletionScheduledFor: true,
        plan: true,
      },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, emailVerified: true },
    }),
  ]);

  if (org && !org.onboardingCompleted) {
    redirect("/onboarding");
  }

  const isAdmin = role === "ADMIN";
  const planWarning = isAdmin ? await planLimitWarning(orgId) : null;
  const banner = org ? (
    <>
      <PlanLimitBanner warning={planWarning} held={sessionUser.plan !== "TRIAL"} />
      <DeletionScheduledBanner
        deletionScheduledFor={org.deletionScheduledFor}
        isAdmin={isAdmin}
      />
      <PastDueBanner subscriptionStatus={org.subscriptionStatus} isAdmin={isAdmin} />
      <TrialBanner
        trialEndsAt={org.trialEndsAt}
        subscriptionStatus={org.subscriptionStatus}
        cardAdded={org.cardAdded}
        isAdmin={isAdmin}
      />
      {user && (
        <EmailVerificationBanner
          emailVerified={user.emailVerified}
          email={user.email}
        />
      )}
    </>
  ) : null;

  const assistant = await getAssistantClientConfig(
    orgId,
    org?.plan,
    (role as "ADMIN" | "MANAGER" | "MEMBER" | undefined) ?? "MEMBER"
  );

  return (
    <DashboardShell banner={banner} assistant={assistant}>
      {children}
    </DashboardShell>
  );
}
