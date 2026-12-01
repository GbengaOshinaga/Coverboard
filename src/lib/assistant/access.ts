/**
 * Who may use Ask Coverboard, and the monthly limit. Server only.
 */
import { prisma } from "@/lib/prisma";
import { assistantQuestionsForPlan, type AnyPlan } from "@/lib/plans";
import { ASSISTANT_LIMITS, usageMonth, type AssistantContext } from "./contract";

type Role = AssistantContext["role"];

export type AssistantAccess = {
  /** The team has turned it on in Settings. */
  enabled: boolean;
  /** The plan includes it (monthly limit above 0). */
  planIncluded: boolean;
  /** enabled && planIncluded: show the panel. */
  available: boolean;
  sicknessAllowed: boolean;
  teamQuestions: boolean;
  limit: number;
  used: number;
};

/**
 * Example answers while the AI isn't connected: set ASSISTANT_MOCK=1 locally.
 * Never on in production, so customers can't be shown made-up figures.
 */
export function isAssistantMock(): boolean {
  return process.env.ASSISTANT_MOCK === "1" && process.env.VERCEL_ENV !== "production";
}

export async function getAssistantAccess(organizationId: string, plan: AnyPlan | null | undefined): Promise<AssistantAccess> {
  const [org, usage] = await Promise.all([
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: { assistantEnabled: true, assistantSicknessEnabled: true, assistantTeamQuestions: true },
    }),
    prisma.assistantUsage.findUnique({
      where: { organizationId_month: { organizationId, month: usageMonth() } },
      select: { questions: true },
    }),
  ]);
  const limit = assistantQuestionsForPlan(plan);
  const enabled = org?.assistantEnabled ?? false;
  return {
    enabled,
    planIncluded: limit > 0,
    available: enabled && limit > 0,
    sicknessAllowed: org?.assistantSicknessEnabled ?? false,
    teamQuestions: org?.assistantTeamQuestions ?? false,
    limit,
    used: usage?.questions ?? 0,
  };
}

export function canAskAboutTeam(role: Role, access: Pick<AssistantAccess, "teamQuestions">): boolean {
  return role !== "MEMBER" && access.teamQuestions;
}

/** What the panel needs to know, passed from the dashboard layout. */
export type AssistantClientConfig = {
  available: boolean;
  planIncluded: boolean;
  sicknessAllowed: boolean;
  canAskAboutTeam: boolean;
  isAdmin: boolean;
  mock: boolean;
};

export async function getAssistantClientConfig(
  organizationId: string,
  plan: AnyPlan | null | undefined,
  role: Role
): Promise<AssistantClientConfig> {
  const access = await getAssistantAccess(organizationId, plan);
  return {
    available: access.available,
    planIncluded: access.planIncluded,
    sicknessAllowed: access.sicknessAllowed,
    canAskAboutTeam: canAskAboutTeam(role, access),
    isAdmin: role === "ADMIN",
    mock: isAssistantMock(),
  };
}

/**
 * Count one question against this month's limit. Returns false, and counts
 * nothing, when the limit is already reached.
 */
export async function countAssistantQuestion(organizationId: string, limit: number): Promise<boolean> {
  const month = usageMonth();
  const row = await prisma.assistantUsage.upsert({
    where: { organizationId_month: { organizationId, month } },
    create: { organizationId, month, questions: 1 },
    update: { questions: { increment: 1 } },
    select: { questions: true },
  });
  if (row.questions <= limit) return true;
  await prisma.assistantUsage.update({
    where: { organizationId_month: { organizationId, month } },
    data: { questions: { decrement: 1 } },
  });
  return false;
}

/** How long unanswered questions are kept for admins to read. */
export const GAP_RETENTION_DAYS = 90;

/**
 * Note a question the assistant couldn't answer, for Settings → Ask
 * Coverboard. Call it from your cannotAnswer tool. No user is stored.
 */
export async function recordAssistantGap(organizationId: string, question: string): Promise<void> {
  const text = question.trim().slice(0, ASSISTANT_LIMITS.questionChars);
  if (!text) return;
  try {
    await prisma.assistantGap.create({ data: { organizationId, question: text } });
  } catch (err) {
    console.error("[assistant] could not record an unanswered question:", err);
  }
}

/** Remove unanswered questions older than GAP_RETENTION_DAYS. */
export async function pruneAssistantGaps(organizationId: string): Promise<void> {
  const cutoff = new Date(Date.now() - GAP_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.assistantGap.deleteMany({ where: { organizationId, createdAt: { lt: cutoff } } });
}

/** The 1st of next month (UTC), when the count starts again. */
export function usageResetsOn(d: Date = new Date()): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
}
