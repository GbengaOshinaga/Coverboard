import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { assistantOffResponse } from "@/lib/assistant/flag";
import { assistantBlockedReason } from "@/lib/assistant/access";
import { sendAskHr } from "@/lib/assistant/ask-hr";
import { ASSISTANT_LIMITS } from "@/lib/assistant/contract";

const schema = z.object({
  question: z.string().trim().min(1).max(ASSISTANT_LIMITS.questionChars),
  answer: z.string().max(10000).default(""),
});

/** The panel's Ask HR: emails the team's admins, replying to the person asking. */
export async function POST(request: Request) {
  const off = assistantOffResponse();
  if (off) return off;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const su = session.user as Record<string, unknown>;
  const blocked = await assistantBlockedReason(su.organizationId as string);
  if (blocked) return NextResponse.json({ error: blocked }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Add a question to send." }, { status: 400 });

  const result = await sendAskHr({
    organizationId: su.organizationId as string,
    askerId: su.id as string,
    question: parsed.data.question,
    answer: parsed.data.answer,
  });
  if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400 });
  return NextResponse.json({ sentTo: result.sentTo });
}
