/**
 * The site-wide switch for Ask Coverboard. Server only.
 *
 * Off unless ASSISTANT_ENABLED=1, so the code can be deployed before the AI
 * side is ready. While it's off there is no panel, no card or page in
 * Settings, and the API answers 404. Each team's own switch in Settings
 * still applies once it's on.
 */
import { NextResponse } from "next/server";

type Env = Record<string, string | undefined>;

/**
 * Example answers while the AI isn't connected: set ASSISTANT_MOCK=1 locally.
 * Never on a deployed site, previews included, so no one is shown made-up
 * figures. VERCEL_ENV is unset locally, or "development" under `vercel dev`.
 */
export function isAssistantMock(env: Env = process.env): boolean {
  return env.ASSISTANT_MOCK === "1" && (!env.VERCEL_ENV || env.VERCEL_ENV === "development");
}

/** Example answers turn it on too, so ASSISTANT_MOCK=1 is enough locally. */
export function isAssistantReleased(env: Env = process.env): boolean {
  return env.ASSISTANT_ENABLED === "1" || isAssistantMock(env);
}

/** The response to send while it's off, or null to carry on. */
export function assistantOffResponse(): NextResponse | null {
  return isAssistantReleased() ? null : NextResponse.json({ error: "Not found" }, { status: 404 });
}
