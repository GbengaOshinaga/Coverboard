import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAudit, requestAuditContext } from "@/lib/audit";
import { compareSectionNumbers, requireAssistantAdmin, sectionSchema } from "@/lib/assistant/admin-api";

export async function GET() {
  const admin = await requireAssistantAdmin();
  if (admin instanceof NextResponse) return admin;
  const rows = await prisma.assistantPolicySection.findMany({
    where: { organizationId: admin.orgId },
    select: { id: true, number: true, title: true, body: true, updatedAt: true },
  });
  return NextResponse.json(rows.sort((a, b) => compareSectionNumbers(a.number, b.number)));
}

export async function POST(request: Request) {
  const admin = await requireAssistantAdmin();
  if (admin instanceof NextResponse) return admin;
  const parsed = sectionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid section" }, { status: 400 });
  }
  const exists = await prisma.assistantPolicySection.findUnique({
    where: { organizationId_number: { organizationId: admin.orgId, number: parsed.data.number } },
    select: { id: true },
  });
  if (exists) return NextResponse.json({ error: `There's already a section ${parsed.data.number}.` }, { status: 409 });

  const row = await prisma.assistantPolicySection.create({
    data: { organizationId: admin.orgId, ...parsed.data },
    select: { id: true, number: true, title: true, body: true, updatedAt: true },
  });
  await recordAudit({
    organizationId: admin.orgId,
    action: "organization.settings_updated",
    resource: "organization",
    resourceId: admin.orgId,
    actor: admin.actor,
    metadata: { assistantPolicySection: { added: row.number } },
    context: requestAuditContext(request),
  });
  return NextResponse.json(row, { status: 201 });
}
