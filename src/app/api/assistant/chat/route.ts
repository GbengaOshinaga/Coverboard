import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { safeValidateUIMessages, type UIMessage } from "ai";
import { authOptions } from "@/lib/auth";
import { assistantOffResponse, isAssistantMock } from "@/lib/assistant/flag";
import { prisma } from "@/lib/prisma";
import {
  canAskAboutTeam,
  countAssistantQuestion,
  getAssistantAccess,
} from "@/lib/assistant/access";
import { ASSISTANT_LIMITS, type AssistantContext } from "@/lib/assistant/contract";
import { handleAssistantChat } from "@/lib/assistant/agent";
import { mockAssistantResponse } from "@/lib/assistant/mock";

/**
 * Ask Coverboard in the app. Checks who's asking and the team's settings,
 * counts the question, then hands over to the AI side (agent.ts), or to the
 * example answers when ASSISTANT_MOCK=1.
 */
export async function POST(request: Request) {
  const off = assistantOffResponse();
  if (off) return off;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in to use Ask Coverboard." }, { status: 401 });
  const su = session.user as Record<string, unknown>;
  const orgId = su.organizationId as string;
  const sessionUserId = su.id as string;
  const sessionRole = su.role as AssistantContext["role"];

  const org = await prisma.organization.findUnique({ where: { id: orgId }, select: { name: true, plan: true } });
  if (!org) return NextResponse.json({ error: "Team not found." }, { status: 404 });

  const access = await getAssistantAccess(orgId, org.plan);
  if (!access.planIncluded) {
    return NextResponse.json({ error: "Ask Coverboard isn't included in your plan." }, { status: 403 });
  }

  let body: { messages?: unknown; previewUserId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "That request couldn't be read." }, { status: 400 });
  }

  // Admins can preview before turning it on for everyone.
  const adminPreview = sessionRole === "ADMIN" && typeof body.previewUserId === "string";
  if (!access.enabled && !adminPreview) {
    return NextResponse.json({ error: "An admin needs to turn on Ask Coverboard in Settings." }, { status: 403 });
  }

  const checked = await safeValidateUIMessages({ messages: body.messages });
  if (!checked.success) return NextResponse.json({ error: "That conversation couldn't be read." }, { status: 400 });
  const messages: UIMessage[] = checked.data.slice(-ASSISTANT_LIMITS.historyMessages);

  const last = messages[messages.length - 1];
  const question = last?.role === "user" ? last.parts.map((p) => (p.type === "text" ? p.text : "")).join("") : "";
  if (!question.trim()) return NextResponse.json({ error: "Type a question first." }, { status: 400 });
  if (question.length > ASSISTANT_LIMITS.questionChars) {
    return NextResponse.json(
      { error: `Questions can be up to ${ASSISTANT_LIMITS.questionChars} characters.` },
      { status: 400 }
    );
  }

  // Who the answer is about: the person asking, or (admins in Settings) the
  // team member they're previewing as, with that person's permissions.
  let subject = { id: sessionUserId, name: (su.name as string) ?? "", role: sessionRole };
  let previewBy: AssistantContext["previewBy"];
  if (typeof body.previewUserId === "string" && body.previewUserId !== sessionUserId) {
    if (sessionRole !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can preview as someone else." }, { status: 403 });
    }
    const target = await prisma.user.findFirst({
      where: { id: body.previewUserId, organizationId: orgId, isActive: true },
      select: { id: true, name: true, role: true },
    });
    if (!target) return NextResponse.json({ error: "That team member wasn't found." }, { status: 404 });
    subject = { id: target.id, name: target.name, role: target.role };
    previewBy = { userId: sessionUserId, name: (su.name as string) ?? "" };
  }

  if (!(await countAssistantQuestion(orgId, access.limit))) {
    return NextResponse.json(
      { error: "Your team has used this month's questions. The count starts again on the 1st." },
      { status: 429 }
    );
  }

  const context: AssistantContext = {
    organizationId: orgId,
    organizationName: org.name,
    userId: subject.id,
    userName: subject.name,
    role: subject.role,
    canAskAboutTeam: canAskAboutTeam(subject.role, access),
    sicknessAllowed: access.sicknessAllowed,
    plan: org.plan,
    surface: "app",
    previewBy,
  };

  if (isAssistantMock()) return mockAssistantResponse(messages, context);
  return handleAssistantChat({ messages, context });
}
