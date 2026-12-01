import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { GAP_RETENTION_DAYS, pruneAssistantGaps } from "@/lib/assistant/access";
import { gapKey, requireAssistantAdmin } from "@/lib/assistant/admin-api";

/** Questions it couldn't answer, grouped, most asked first. No names. */
export async function GET() {
  const admin = await requireAssistantAdmin();
  if (admin instanceof NextResponse) return admin;
  await pruneAssistantGaps(admin.orgId);
  const rows = await prisma.assistantGap.findMany({
    where: { organizationId: admin.orgId },
    select: { question: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  const groups = new Map<string, { question: string; count: number; lastAsked: Date }>();
  for (const r of rows) {
    const key = gapKey(r.question);
    const g = groups.get(key);
    if (g) g.count++;
    else groups.set(key, { question: r.question, count: 1, lastAsked: r.createdAt });
  }
  const list = [...groups.values()].sort((a, b) => b.count - a.count || +b.lastAsked - +a.lastAsked).slice(0, 20);
  return NextResponse.json({ retentionDays: GAP_RETENTION_DAYS, questions: list });
}

/** Dismiss one question (every time it was asked). */
export async function DELETE(request: Request) {
  const admin = await requireAssistantAdmin();
  if (admin instanceof NextResponse) return admin;
  const question = new URL(request.url).searchParams.get("question")?.trim();
  if (!question) return NextResponse.json({ error: "Which question?" }, { status: 400 });
  const key = gapKey(question);
  const rows = await prisma.assistantGap.findMany({ where: { organizationId: admin.orgId }, select: { id: true, question: true } });
  const ids = rows.filter((r) => gapKey(r.question) === key).map((r) => r.id);
  await prisma.assistantGap.deleteMany({ where: { organizationId: admin.orgId, id: { in: ids } } });
  return NextResponse.json({ ok: true });
}
