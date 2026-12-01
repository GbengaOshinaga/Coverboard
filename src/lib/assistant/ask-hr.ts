/**
 * Ask HR: send a question, and what the assistant said, to the team's admins.
 * Used by the app panel and the Slack button. Server only.
 */
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { assistantAskHrEmail } from "@/lib/email-templates";
import { ASSISTANT_LIMITS } from "./contract";

/** How much of the answer goes in the email. */
const ANSWER_CHARS = 3000;

export async function sendAskHr(input: {
  organizationId: string;
  askerId: string;
  question: string;
  answer: string;
}): Promise<{ ok: true; sentTo: number } | { ok: false; message: string }> {
  const question = input.question
    .trim()
    .slice(0, ASSISTANT_LIMITS.questionChars);
  if (!question) return { ok: false, message: "There's no question to send." };

  const [asker, org, admins] = await Promise.all([
    prisma.user.findFirst({
      where: {
        id: input.askerId,
        organizationId: input.organizationId,
        isActive: true,
      },
      select: { name: true, email: true },
    }),
    prisma.organization.findUnique({
      where: { id: input.organizationId },
      select: { name: true },
    }),
    prisma.user.findMany({
      where: {
        organizationId: input.organizationId,
        role: "ADMIN",
        isActive: true,
      },
      select: { id: true, email: true },
    }),
  ]);
  if (!asker || !org)
    return { ok: false, message: "Your account wasn't found." };
  // An admin asking doesn't need to email themselves.
  const recipients = admins.filter((a) => a.id !== input.askerId);
  if (recipients.length === 0)
    return {
      ok: false,
      message: "Your team has no other admin to send this to.",
    };

  const email = assistantAskHrEmail({
    askerName: asker.name,
    askerEmail: asker.email,
    orgName: org.name,
    question,
    answer: input.answer.trim().slice(0, ANSWER_CHARS),
  });
  await Promise.all(
    recipients.map((r) =>
      sendEmail({
        to: r.email,
        subject: email.subject,
        html: email.html,
        replyTo: asker.email,
      }),
    ),
  );
  return { ok: true, sentTo: recipients.length };
}
