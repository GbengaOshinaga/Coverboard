import { PARENTAL_TRACKER_LEAVE_TYPES } from "@/lib/uk-compliance-columns";
import { prisma } from "@/lib/prisma";
import { hasFeatureForEnum } from "@/lib/planFeatures";
import { createSetPasswordLink, INVITE_LINK_DAYS } from "@/lib/invite-links";
import { sendEmail, resend, getFromAddress } from "@/lib/email";
import { getAppBaseUrl } from "@/lib/app-url";
import {
  teamInviteEmail,
  signupWelcomeEmail,
  leaveRequestSubmittedEmail,
  leaveRequestStatusEmail,
  leaveCancelledForYouEmail,
  sspCapReachedEmail,
  sspNotEntitledEmail,
  sicknessReportedEmail,
  esc,
} from "@/lib/email-templates";
import { countWeekdays } from "@/lib/utils";

type EmailRecipient = { email: string };
import { SessionUser } from "./types";

// ─── Signup Welcome ──────────────────────────────────────────────────

const SIGNUP_PLAN_NAMES: Record<string, string> = {
  starter: "Starter",
  growth: "Growth",
  scale: "Scale",
  pro: "Pro",
};

export async function sendSignupWelcomeEmail(data: {
  userName: string;
  orgName: string;
  email: string;
  plan: string;
  trialDays?: number;
}) {
  const { subject, html } = signupWelcomeEmail({
    userName: data.userName,
    orgName: data.orgName,
    planName: SIGNUP_PLAN_NAMES[data.plan] ?? data.plan,
    trialDays: data.trialDays ?? 14,
    dashboardUrl: `${getAppBaseUrl()}/dashboard`,
  });

  await sendEmail({ to: data.email, subject, html });
}

// ─── Team Invite ─────────────────────────────────────────────────────

export async function sendTeamInviteEmail(data: {
  inviteeName: string;
  inviterName: string;
  orgName: string;
  email: string;
  /** The invited user; a fresh one-time set-password link is created for them. */
  userId: string;
}) {
  const { subject, html } = teamInviteEmail({
    ...data,
    setPasswordUrl: await createSetPasswordLink(data.userId),
    linkDays: INVITE_LINK_DAYS,
  });

  await sendEmail({ to: data.email, subject, html });
}

/** Same template as {@link sendTeamInviteEmail}; throws if email is not configured or Resend returns an error. */
export async function sendTeamInviteEmailStrict(data: {
  inviteeName: string;
  inviterName: string;
  orgName: string;
  email: string;
  userId: string;
}): Promise<void> {
  if (!resend) {
    throw new Error("Email is not configured");
  }
  const { subject, html } = teamInviteEmail({
    ...data,
    setPasswordUrl: await createSetPasswordLink(data.userId),
    linkDays: INVITE_LINK_DAYS,
  });
  const { error } = await resend.emails.send({
    from: getFromAddress(),
    to: data.email,
    subject,
    html,
  });
  if (error) {
    const msg =
      typeof error === "object" && error !== null && "message" in error
        ? String((error as { message: unknown }).message)
        : "Resend rejected the email";
    throw new Error(msg);
  }
}

// ─── Leave Request Submitted (notify managers & admins) ──────────────

export async function emailNewRequest(data: {
  requesterName: string;
  leaveTypeName: string;
  startDate: Date;
  endDate: Date;
  note: string | null;
  organizationId: string;
}) {
  const managers: EmailRecipient[] = await prisma.user.findMany({
    where: {
      organizationId: data.organizationId,
      role: { in: ["ADMIN", "MANAGER"] },
      // People who've left don't approve or get alerts.
      isActive: true,
    },
    select: { email: true },
  });

  if (managers.length === 0) return;

  const daysRequested = countWeekdays(data.startDate, data.endDate);

  const { subject, html } = leaveRequestSubmittedEmail({
    requesterName: data.requesterName,
    leaveTypeName: data.leaveTypeName,
    startDate: data.startDate,
    endDate: data.endDate,
    daysRequested,
    note: data.note,
    dashboardUrl: `${getAppBaseUrl()}/requests`,
  });

  await Promise.all(
    managers.map((m) => sendEmail({ to: m.email, subject, html }))
  );
}

// ─── Someone reported themselves off sick (notify approvers) ─────────

export async function emailSicknessReported(data: {
  employeeName: string;
  employeeId: string;
  startDate: Date;
  endDate: Date;
  organizationId: string;
}) {
  // Admins and managers, not the person who's ill (a manager can be off sick too).
  const approvers: EmailRecipient[] = await prisma.user.findMany({
    where: {
      organizationId: data.organizationId,
      role: { in: ["ADMIN", "MANAGER"] },
      isActive: true,
      id: { not: data.employeeId },
    },
    select: { email: true },
  });
  if (approvers.length === 0) return;

  // No note: what's wrong stays with them and admins (see leave privacy).
  const { subject, html } = sicknessReportedEmail({
    employeeName: data.employeeName,
    startDate: data.startDate,
    endDate: data.endDate,
    dashboardUrl: `${getAppBaseUrl()}/dashboard`,
  });
  await Promise.all(approvers.map((m) => sendEmail({ to: m.email, subject, html })));
}

// ─── Approved Leave Cancelled (notify the other approvers) ───────────

export async function emailApprovedLeaveCancelled(data: {
  /** Whose leave it was, when an approver cancelled someone else's. */
  employeeName?: string | null;
  cancellerName: string;
  cancellerUserId: string;
  leaveTypeName: string;
  startDate: Date;
  endDate: Date;
  organizationId: string;
}) {
  // Notify the *other* admins/managers — never the person who cancelled, and
  // nobody at all in a solo-admin org (there's no one else to inform).
  const approvers: EmailRecipient[] = await prisma.user.findMany({
    where: {
      organizationId: data.organizationId,
      role: { in: ["ADMIN", "MANAGER"] },
      // People who've left don't approve or get alerts.
      isActive: true,
      id: { not: data.cancellerUserId },
    },
    select: { email: true },
  });

  if (approvers.length === 0) return;

  const days = countWeekdays(data.startDate, data.endDate);
  const range = `${data.startDate.toLocaleDateString("en-GB")} – ${data.endDate.toLocaleDateString("en-GB")}`;
  const whose = data.employeeName ? `${data.employeeName}'s` : "their";
  const subject = data.employeeName
    ? `${data.cancellerName} cancelled ${data.employeeName}'s approved leave`
    : `${data.cancellerName} cancelled approved leave`;
  // Names and leave types are user-entered: escaped for the HTML.
  const html = `
    <p>${esc(data.cancellerName)} has cancelled ${esc(whose)} leave that was previously approved:</p>
    <p><strong>${esc(data.leaveTypeName)}</strong><br/>${range} (${days} day${days !== 1 ? "s" : ""})</p>
    <p>The time has been freed up, so you may want to review team coverage.</p>
    <p><a href="${getAppBaseUrl()}/requests">View requests</a></p>
  `;

  await Promise.all(
    approvers.map((m) => sendEmail({ to: m.email, subject, html }))
  );
}

/** An admin or manager cancelled someone's leave: tell them. */
export async function emailLeaveCancelledForYou(data: {
  to: string;
  name: string;
  cancellerName: string;
  leaveTypeName: string;
  startDate: Date;
  endDate: Date;
}) {
  const { subject, html } = leaveCancelledForYouEmail({
    ...data,
    dashboardUrl: `${getAppBaseUrl()}/my-time-off`,
  });
  await sendEmail({ to: data.to, subject, html });
}

// ─── Leave Request Status Change (notify requester) ──────────────────

export async function emailRequestStatusChange(data: {
  requesterEmail: string;
  requesterName: string;
  status: "APPROVED" | "REJECTED";
  leaveTypeName: string;
  startDate: Date;
  endDate: Date;
  reviewerName: string;
  /** A manager recorded the leave for them. */
  recorded?: boolean;
  /** Why it was rejected, if the approver said. */
  reviewNote?: string | null;
}) {
  const daysRequested = countWeekdays(data.startDate, data.endDate);

  const { subject, html } = leaveRequestStatusEmail({
    recorded: data.recorded,
    reviewNote: data.reviewNote,
    requesterName: data.requesterName,
    status: data.status,
    leaveTypeName: data.leaveTypeName,
    startDate: data.startDate,
    endDate: data.endDate,
    daysRequested,
    reviewerName: data.reviewerName,
    dashboardUrl: `${getAppBaseUrl()}/requests`,
  });

  await sendEmail({ to: data.requesterEmail, subject, html });
}

// ─── Parental Leave Return Alert (notify managers 4 weeks before return) ──

export async function emailParentalLeaveReturnAlert(data: {
  employeeName: string;
  returnDate: Date;
  leaveTypeName: string;
  organizationId: string;
}) {
  const managers = await prisma.user.findMany({
    where: {
      organizationId: data.organizationId,
      role: { in: ["ADMIN", "MANAGER"] },
      // People who've left don't approve or get alerts.
      isActive: true,
    },
    select: { email: true },
  });

  if (managers.length === 0) return;

  const returnStr = data.returnDate.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const subject = `Return from ${data.leaveTypeName}: ${data.employeeName} returns on ${returnStr}`;
  const html = `<p>${esc(data.employeeName)} is due to return from ${esc(data.leaveTypeName)} on <strong>${returnStr}</strong>.</p>
<p>Please ensure their role and workspace are ready and that any flexible working requests are processed in advance.</p>
<p><a href="${getAppBaseUrl()}/team">View team calendar</a></p>`;

  await Promise.all(
    managers.map((m) => sendEmail({ to: m.email, subject, html }))
  );
}

/**
 * Find all approved parental leave requests ending within the next 4 weeks
 * and send return alerts. Designed to be called from a scheduled job daily.
 */
export async function sendUpcomingParentalReturnAlerts(): Promise<number> {
  const now = new Date();
  const windowStart = new Date(now);
  windowStart.setUTCDate(windowStart.getUTCDate() + 27); // 27–28 days out = ~4 weeks
  const windowEnd = new Date(now);
  windowEnd.setUTCDate(windowEnd.getUTCDate() + 28);

  const returning = await prisma.leaveRequest.findMany({
    where: {
      status: "APPROVED",
      endDate: { gte: windowStart, lte: windowEnd },
      leaveType: { name: { in: [...PARENTAL_TRACKER_LEAVE_TYPES, "Unpaid Parental Leave"] } },
    },
    include: {
      user: { select: { name: true, organizationId: true } },
      leaveType: { select: { name: true } },
    },
  });

  let sent = 0;
  for (const req of returning) {
    await emailParentalLeaveReturnAlert({
      employeeName: req.user.name,
      returnDate: new Date(req.endDate.getTime() + 86400_000), // day after leave ends
      leaveTypeName: req.leaveType.name,
      organizationId: req.user.organizationId,
    }).catch((err) => console.error("Parental return alert error:", err));
    sent++;
  }
  return sent;
}

// ─── SSP 28-week cap reached (notify admins) ─────────────────────────

/** Admins and managers who get SSP alerts, when the team's plan tracks SSP. */
async function sspAlertRecipients(organizationId: string): Promise<EmailRecipient[]> {
  // SSP tracking is a Growth feature: no alert on lower plans.
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { plan: true },
  });
  if (!org || !hasFeatureForEnum(org.plan, "ssp_tracking")) return [];
  return prisma.user.findMany({
    where: {
      organizationId,
      role: { in: ["ADMIN", "MANAGER"] },
      // People who've left don't approve or get alerts.
      isActive: true,
    },
    select: { email: true },
  });
}

export async function emailSspCapReached(data: {
  employeeName: string;
  sspEndDate: Date;
  organizationId: string;
}) {
  const admins = await sspAlertRecipients(data.organizationId);
  if (admins.length === 0) return;

  const { subject, html } = sspCapReachedEmail({
    employeeName: data.employeeName,
    sspEndDate: data.sspEndDate,
    dashboardUrl: `${getAppBaseUrl()}/reports?tab=uk`,
  });

  await Promise.all(
    admins.map((m) => sendEmail({ to: m.email, subject, html }))
  );
}

// ─── No SSP: give form SSP1 (notify admins) ─────────────────────────

export async function emailSspNotEntitled(data: {
  employeeName: string;
  organizationId: string;
  firstDayOff: Date;
  reason: string;
  dueBy: Date;
}) {
  const admins = await sspAlertRecipients(data.organizationId);
  if (admins.length === 0) return;

  const { subject, html } = sspNotEntitledEmail({
    employeeName: data.employeeName,
    firstDayOff: data.firstDayOff,
    reason: data.reason,
    dueBy: data.dueBy,
    dashboardUrl: `${getAppBaseUrl()}/reports?tab=uk`,
  });

  await Promise.all(
    admins.map((m) => sendEmail({ to: m.email, subject, html }))
  );
}
