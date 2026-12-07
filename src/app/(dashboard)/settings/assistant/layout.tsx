import { notFound } from "next/navigation";
import { isAssistantReleased } from "@/lib/assistant/flag";

// Read the flag on each request, not once at build time.
export const dynamic = "force-dynamic";

export default function AssistantSettingsLayout({ children }: { children: React.ReactNode }) {
  if (!isAssistantReleased()) notFound();
  return children;
}
