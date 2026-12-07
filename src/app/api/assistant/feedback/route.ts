import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { assistantBlockedReason } from "@/lib/assistant/access";
import { assistantOffResponse } from "@/lib/assistant/flag";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  messageId: z.string().min(1).max(200),
  rating: z.enum(["UP", "DOWN"]).nullable(),
});

/**
 * Thumbs up or down on one answer. Only the message id and rating are kept;
 * null takes the rating back.
 */
export async function POST(request: Request) {
  const off = assistantOffResponse();
  if (off) return off;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const organizationId = (session.user as Record<string, unknown>).organizationId as string;
  const blocked = await assistantBlockedReason(organizationId);
  if (blocked) return NextResponse.json({ error: blocked }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid feedback" }, { status: 400 });
  const { messageId, rating } = parsed.data;

  const where = { organizationId_messageId: { organizationId, messageId } };
  if (rating === null) {
    await prisma.assistantFeedback.deleteMany({ where: { organizationId, messageId } });
  } else {
    await prisma.assistantFeedback.upsert({ where, create: { organizationId, messageId, rating }, update: { rating } });
  }
  return NextResponse.json({ ok: true });
}
