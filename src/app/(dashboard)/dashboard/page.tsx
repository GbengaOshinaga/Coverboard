import type { Metadata } from "next";
import Link from "next/link";
import CountUp from "@/components/motion/count-up";
import { EmploymentType } from "@prisma/client";
import { requireActiveSession } from "@/lib/require-active-session";
import { leaveYearForOrg } from "@/lib/leave-year-server";
import { rightToWorkAtRiskWhere } from "@/lib/right-to-work";
import { sessionHasFeature } from "@/lib/plan-gate";
import { leaveTypeSeenBy } from "@/lib/leave-privacy";
import { prisma } from "@/lib/prisma";
import { countWorkingDays, resolveWorkingWeek, weekdaysFromPatterns } from "@/lib/working-week";
import { getUserLeaveBalances } from "@/lib/leave-balances";
import { WhoIsOut } from "@/components/dashboard/who-is-out";
import { UpcomingAbsences } from "@/components/dashboard/upcoming-absences";
import { Suspense } from "react";
import { RegionCoverWidget } from "@/components/dashboard/region-cover-widget";
import { CardSkeleton } from "@/components/ui/skeleton";
import { FitNotesDue } from "@/components/dashboard/fit-notes-due";
import { MyCoverRequests } from "@/components/dashboard/my-cover-requests";
import { CoverUpdates } from "@/components/dashboard/cover-updates";
import { canSeeCoverCandidates } from "@/lib/regionCover";
import { ActivationChecklist } from "@/components/dashboard/activation-checklist";
import { ActivationCelebration } from "@/components/dashboard/activation-celebration";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, CalendarDays, Clock, AlertTriangle, Plus, Thermometer, Wallet } from "lucide-react";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { session } = await requireActiveSession();
  const orgId = (session.user as Record<string, unknown>).organizationId as string;
  const currentUserId = (session.user as Record<string, unknown>).id as string;
  const userRole = (session.user as Record<string, unknown>).role as string;
  const canSeeComplianceAlerts = userRole === "ADMIN" || userRole === "MANAGER";
  // Right-to-work checks are a Growth feature.
  const canSeeRightToWork =
    canSeeComplianceAlerts && sessionHasFeature(session.user as Record<string, unknown>, "right_to_work");
  const isAdmin = userRole === "ADMIN";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const endOfToday = new Date(today);
  endOfToday.setHours(23, 59, 59, 999);

  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 14);

  // Parallel queries
  const [
    outToday,
    upcoming,
    teamCount,
    pendingCount,
    myBalances,
    rightToWorkRiskCount,
    zeroHoursRightToWorkRiskCount,
    anyRequestCount,
    anyApprovedCount,
  ] = await Promise.all([
    // Who's out today
    prisma.leaveRequest.findMany({
      where: {
        user: { organizationId: orgId },
        status: "APPROVED",
        startDate: { lte: endOfToday },
        endDate: { gte: today },
      },
      include: {
        user: { select: { name: true, memberType: true } },
        leaveType: { select: { name: true, color: true } },
      },
      orderBy: { startDate: "asc" },
    }),
    // Upcoming (next 14 days, not including today)
    prisma.leaveRequest.findMany({
      where: {
        user: { organizationId: orgId },
        status: { in: ["APPROVED", "PENDING"] },
        startDate: { gt: endOfToday, lte: nextWeek },
      },
      include: {
        user: {
          select: {
            name: true,
            memberType: true,
            daysWorkedPerWeek: true,
            workPatterns: { select: { weekday: true, effectiveFrom: true, effectiveTo: true } },
          },
        },
        leaveType: { select: { name: true, color: true } },
      },
      orderBy: { startDate: "asc" },
      take: 10,
    }),
    // Team size: people still here, as on the Team page and the plan limit.
    prisma.user.count({ where: { organizationId: orgId, isActive: true } }),
    // Pending requests
    prisma.leaveRequest.count({
      where: {
        user: { organizationId: orgId },
        status: "PENDING",
      },
    }),
    // Current user's leave balances
    // Their team's current leave year.
    leaveYearForOrg(orgId).then((y) => getUserLeaveBalances(currentUserId, y)),
    canSeeRightToWork
      ? prisma.user.count({
          where: {
            organizationId: orgId,
            workCountry: "GB",
            ...rightToWorkAtRiskWhere(today),
          },
        })
      : Promise.resolve(0),
    canSeeRightToWork
      ? prisma.user.count({
          where: {
            organizationId: orgId,
            workCountry: "GB",
            employmentType: EmploymentType.ZERO_HOURS,
            ...rightToWorkAtRiskWhere(today),
          },
        })
      : Promise.resolve(0),
    // Activation checklist state (admins only): has any request / approval yet.
    isAdmin
      ? prisma.leaveRequest.count({
          where: { user: { organizationId: orgId } },
        })
      : Promise.resolve(0),
    isAdmin
      ? prisma.leaveRequest.count({
          where: { user: { organizationId: orgId }, status: "APPROVED" },
        })
      : Promise.resolve(0),
  ]);

  // First-run activation: show the checklist to admins until the core loop
  // (invite → request → approve) is complete.
  const activationComplete =
    teamCount > 1 && anyRequestCount > 0 && anyApprovedCount > 0;

  const outTodayCount = outToday.length;
  const availableCount = teamCount - outTodayCount;
  const showTeamAbsencesFirst =
    userRole === "ADMIN" || userRole === "MANAGER";

  // Staff see who's off, not why (see leave-privacy).
  const viewer = { id: currentUserId, role: userRole };
  const absenceCards = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <WhoIsOut
        absences={outToday.map((r: any) => ({
          id: r.id,
          user: { name: r.user.name, memberType: r.user.memberType },
          leaveType: leaveTypeSeenBy(r.leaveType, viewer, r.userId),
          startDate: r.startDate.toISOString(),
          endDate: r.endDate.toISOString(),
        }))}
      />
      <UpcomingAbsences
        absences={upcoming.map((r: any) => ({
          id: r.id,
          user: { name: r.user.name, memberType: r.user.memberType },
          leaveType: leaveTypeSeenBy(r.leaveType, viewer, r.userId),
          startDate: r.startDate.toISOString(),
          endDate: r.endDate.toISOString(),
          status: r.status,
          workingDays: countWorkingDays(
            r.startDate,
            r.endDate,
            resolveWorkingWeek(weekdaysFromPatterns(r.user.workPatterns, r.startDate), r.user.daysWorkedPerWeek).weekdays
          ),
        }))}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-ink text-headline">Dashboard</h1>
          <p className="text-sm text-stone">
            Team overview for{" "}
            {today.toLocaleDateString("en-GB", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/my-time-off/off-sick"
            className="inline-flex items-center gap-1.5 rounded-md border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-slate transition-colors hover:bg-mist"
          >
            <Thermometer className="h-4 w-4" />
            I&apos;m off sick
          </Link>
          {canSeeCoverCandidates(userRole) && (
            <Link
              href="/requests/log-sickness"
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-slate transition-colors hover:bg-mist"
            >
              <Thermometer className="h-4 w-4" />
              Log someone&apos;s sickness
            </Link>
          )}
          <Link
            href="/requests/new"
            className="inline-flex items-center gap-1.5 rounded-md bg-brand px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pressed"
          >
            <Plus className="h-4 w-4" />
            Request time off
          </Link>
        </div>
      </div>

      {isAdmin && !activationComplete && (
        <ActivationChecklist
          team={teamCount > 1}
          request={anyRequestCount > 0}
          approve={anyApprovedCount > 0}
        />
      )}

      {isAdmin && activationComplete && <ActivationCelebration />}

      {/* Cover leads the dashboard — are we covered today, and where are we short? */}
      <Suspense fallback={null}>
        <MyCoverRequests userId={currentUserId} organizationId={orgId} />
      </Suspense>

      {/* Streams in on its own, so a slow cover calculation never holds the
          rest of the dashboard on placeholders. */}
      <Suspense fallback={<CardSkeleton />}>
        <RegionCoverWidget
          organizationId={orgId}
          today={today}
          isAdmin={isAdmin}
          showCoverCandidates={canSeeCoverCandidates(userRole)}
        />
      </Suspense>

      {canSeeComplianceAlerts && (
        <Suspense fallback={null}>
          <CoverUpdates managerId={currentUserId} organizationId={orgId} />
        </Suspense>
      )}

      {canSeeComplianceAlerts && (
        <Suspense fallback={null}>
          <FitNotesDue organizationId={orgId} />
        </Suspense>
      )}

      {showTeamAbsencesFirst && absenceCards}

      {/* Stats cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-stone">
              Team size
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-stone" />
              <CountUp to={teamCount} duration={0.8} trigger="load" className="text-headline tabular-nums" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-stone">
              Available today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-available" />
              <CountUp to={availableCount} duration={0.8} trigger="load" className="text-headline tabular-nums" />
              <span className="text-sm text-stone">/ {teamCount}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-stone">
              Out today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-leave" />
              <CountUp to={outTodayCount} duration={0.8} trigger="load" className="text-headline tabular-nums" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-stone">
              Pending requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-pending" />
              <CountUp to={pendingCount} duration={0.8} trigger="load" className="text-headline tabular-nums" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Personal leave lives on "My time off" now — nudge through to it. */}
      <Link href="/my-time-off" className="block">
        <Card className="transition-colors hover:border-brand/25">
          <CardContent className="flex items-center justify-between gap-3 py-4">
            <div className="flex items-center gap-3">
              <Wallet className="h-5 w-5 shrink-0 text-brand" />
              <p className="text-sm text-slate">
                {(() => {
                  const annual = myBalances.find((b) =>
                    /annual/i.test(b.leaveTypeName)
                  );
                  return typeof annual?.remaining === "number" ? (
                    <>
                      You have{" "}
                      <span className="font-semibold text-ink">
                        {annual.remaining} day
                        {annual.remaining === 1 ? "" : "s"}
                      </span>{" "}
                      of annual leave left.
                    </>
                  ) : (
                    "View your leave balance and request time off."
                  );
                })()}
              </p>
            </div>
            <span className="shrink-0 text-sm font-medium text-brand">
              My time off →
            </span>
          </CardContent>
        </Card>
      </Link>

      {canSeeRightToWork && rightToWorkRiskCount > 0 && (
        <Card className="border-rest/25 bg-rest-wash">
          <CardContent className="space-y-1 py-3 text-sm text-rest">
            <p>
              UK compliance warning: {rightToWorkRiskCount} team member(s)
              have no valid right-to-work check on record (not checked, or
              time-limited permission has expired).
            </p>
            {zeroHoursRightToWorkRiskCount > 0 && (
              <p className="font-medium">
                Right to work verification is especially important for
                zero-hours and bank staff.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {!showTeamAbsencesFirst && absenceCards}
    </div>
  );
}
