import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recordAudit, requestAuditContext } from "@/lib/audit";
import { getAssistantAccess, usageResetsOn } from "@/lib/assistant/access";
import { isAssistantMock } from "@/lib/assistant/flag";
import { requireAssistantAdmin } from "@/lib/assistant/admin-api";

async function load(orgId: string) {
  const org = await prisma.organization.findUnique({ where: { id: orgId }, select: { plan: true } });
  const access = await getAssistantAccess(orgId, org?.plan);
  return {
    enabled: access.enabled,
    sicknessEnabled: access.sicknessAllowed,
    teamQuestions: access.teamQuestions,
    planIncluded: access.planIncluded,
    usage: { used: access.used, limit: access.limit, resetsOn: usageResetsOn().toISOString() },
    mock: isAssistantMock(),
  };
}

export async function GET() {
  const admin = await requireAssistantAdmin();
  if (admin instanceof NextResponse) return admin;
  return NextResponse.json(await load(admin.orgId));
}

const patchSchema = z
  .object({
    enabled: z.boolean(),
    sicknessEnabled: z.boolean(),
    teamQuestions: z.boolean(),
  })
  .partial();

export async function PATCH(request: Request) {
  const admin = await requireAssistantAdmin();
  if (admin instanceof NextResponse) return admin;

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid settings" }, { status: 400 });
  const parsedData = parsed.data;

  const data: { assistantEnabled?: boolean; assistantSicknessEnabled?: boolean; assistantTeamQuestions?: boolean } = {};
  if (parsedData.enabled !== undefined) data.assistantEnabled = parsedData.enabled;
  if (parsedData.sicknessEnabled !== undefined) data.assistantSicknessEnabled = parsedData.sicknessEnabled;
  if (parsedData.teamQuestions !== undefined) data.assistantTeamQuestions = parsedData.teamQuestions;

  await prisma.organization.update({ where: { id: admin.orgId }, data });
  await recordAudit({
    organizationId: admin.orgId,
    action: "organization.settings_updated",
    resource: "organization",
    resourceId: admin.orgId,
    actor: admin.actor,
    metadata: { assistant: parsedData },
    context: requestAuditContext(request),
  });
  return NextResponse.json(await load(admin.orgId));
}
