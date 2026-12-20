import Link from "next/link";
import { FileWarning } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { hasFeatureForEnum } from "@/lib/planFeatures";
import { fitNoteDueDates, selectOverdueFitNotes } from "@/lib/fit-note-alerts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";


/**
 * Sickness absences past day 7 without fit notes recorded. Same rule (and
 * plan) as the Monday fit-note alert email and the leave operations report,
 * so all three agree. Renders nothing when there's nothing to chase.
 *
 * On Scale and Pro the Operations tab of Reports lists them, so the dashboard
 * shows only how many and links there. Starter and Growth can't open that
 * tab, so they keep the list here.
 */
export async function FitNotesDue({ organizationId }: { organizationId: string }) {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { plan: true },
  });
  if (!org || !hasFeatureForEnum(org.plan, "ssp_tracking")) return null;

  const now = new Date();
  const leaves = await prisma.leaveRequest.findMany({
    where: {
      user: { organizationId },
      status: "APPROVED",
      evidenceProvided: false,
      startDate: { lt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) },
    },
    select: {
      id: true,
      startDate: true,
      endDate: true,
      status: true,
      evidenceProvided: true,
      user: { select: { id: true, name: true, email: true } },
      leaveType: { select: { name: true } },
    },
  });
  const overdue = selectOverdueFitNotes(leaves, now);
  if (overdue.length === 0) return null;

  if (hasFeatureForEnum(org.plan, "absence_analytics")) {
    const people = new Set(overdue.map((o) => o.userId)).size;
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileWarning className="h-5 w-5 text-rest" />
            Fit notes due
          </CardTitle>
          <CardDescription>
            {people === 1 ? "1 person has" : `${people} people have`} been off sick for more than 7 days without a fit
            note recorded.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/reports?tab=operations"
            className="inline-block text-sm font-medium text-brand hover:text-brand-pressed"
          >
            See who in Reports →
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileWarning className="h-5 w-5 text-rest" />
          Fit notes due
        </CardTitle>
        <CardDescription>
          Off sick for more than 7 days without a fit note recorded.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-line text-sm">
          {overdue.map((o) => (
            <li key={o.leaveId} className="flex items-center justify-between gap-3 py-2">
              <span className="font-medium text-ink">{o.userName}</span>
              <span className="flex flex-wrap items-center justify-end gap-2 text-right text-xs text-slate">
                {fitNoteDueDates(o)}
                {o.ended && (
                  <span className="rounded-full bg-mist px-2 py-0.5 font-medium text-ink">Back at work</span>
                )}
              </span>
            </li>
          ))}
        </ul>
        <Link
          href="/requests"
          className="mt-2 inline-block text-sm font-medium text-brand hover:text-brand-pressed"
        >
          Record fit notes in Requests →
        </Link>
      </CardContent>
    </Card>
  );
}
