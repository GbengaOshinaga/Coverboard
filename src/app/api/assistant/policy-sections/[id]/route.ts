import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAudit, requestAuditContext } from "@/lib/audit";
import { requireAssistantAdmin, sectionSchema } from "@/lib/assistant/admin-api";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const admin = await requireAssistantAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;

  const parsed = sectionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid section" }, { status: 400 });
  }
  const current = await prisma.assistantPolicySection.findFirst({ where: { id, organizationId: admin.orgId } });
  if (!current) return NextResponse.json({ error: "Section not found" }, { status: 404 });

  if (parsed.data.number !== current.number) {
    const clash = await prisma.assistantPolicySection.findUnique({
      where: { organizationId_number: { organizationId: admin.orgId, number: parsed.data.number } },
      select: { id: true },
    });
    if (clash) return NextResponse.json({ error: `There's already a section ${parsed.data.number}.` }, { status: 409 });
  }

  const row = await prisma.assistantPolicySection.update({
    where: { id },
    data: parsed.data,
    select: { id: true, number: true, title: true, body: true, updatedAt: true },
  });
  await recordAudit({
    organizationId: admin.orgId,
    action: "organization.settings_updated",
    resource: "organization",
    resourceId: admin.orgId,
    actor: admin.actor,
    metadata: { assistantPolicySection: { updated: row.number } },
    context: requestAuditContext(request),
  });
  return NextResponse.json(row);
}

export async function DELETE(request: Request, { params }: Params) {
  const admin = await requireAssistantAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const current = await prisma.assistantPolicySection.findFirst({ where: { id, organizationId: admin.orgId } });
  if (!current) return NextResponse.json({ error: "Section not found" }, { status: 404 });
  await prisma.assistantPolicySection.delete({ where: { id } });
  await recordAudit({
    organizationId: admin.orgId,
    action: "organization.settings_updated",
    resource: "organization",
    resourceId: admin.orgId,
    actor: admin.actor,
    metadata: { assistantPolicySection: { removed: current.number } },
    context: requestAuditContext(request),
  });
  return NextResponse.json({ ok: true });
}
