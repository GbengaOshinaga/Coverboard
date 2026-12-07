/** Shared checks for the Ask Coverboard admin routes. Server only. */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { assistantOffResponse } from "./flag";

export type AdminSession = { orgId: string; actor: { id: string; email: string; role: string } };

/** The signed-in admin, or the response to send instead. */
export async function requireAssistantAdmin(): Promise<AdminSession | NextResponse> {
  const off = assistantOffResponse();
  if (off) return off;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const su = session.user as Record<string, unknown>;
  if (su.role !== "ADMIN") return NextResponse.json({ error: "Only admins can change Ask Coverboard." }, { status: 403 });
  return {
    orgId: su.organizationId as string,
    actor: { id: su.id as string, email: (su.email as string) ?? "", role: "ADMIN" },
  };
}

/** "4", "4.2", "10.1.3" */
export const POLICY_NUMBER = /^\d{1,3}(\.\d{1,3}){0,3}$/;

export const sectionSchema = z.object({
  number: z.string().trim().regex(POLICY_NUMBER, "Use a section number like 4 or 4.2"),
  title: z.string().trim().min(1, "Add a title").max(120),
  body: z.string().trim().min(1, "Add the policy text").max(20000),
});

/** Sort "4.10" after "4.9". */
export function compareSectionNumbers(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? -1) - (pb[i] ?? -1);
    if (d !== 0) return d;
  }
  return 0;
}

/** How unanswered questions are grouped: case, spacing and end punctuation ignored. */
export function gapKey(question: string): string {
  return question.trim().toLowerCase().replace(/\s+/g, " ").replace(/[?.!]+$/, "");
}
