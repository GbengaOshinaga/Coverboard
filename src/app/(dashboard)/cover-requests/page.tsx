import type { Metadata } from "next";
import { CoverRequestsList } from "@/components/cover/cover-requests-list";
import { requireActiveSession } from "@/lib/require-active-session";
import { canSeeCoverCandidates } from "@/lib/regionCover";

export const metadata: Metadata = { title: "Cover requests" };

export default async function CoverRequestsPage() {
  const { session } = await requireActiveSession();
  // Anyone at a location can be asked to cover, managers and admins included.
  // Those who ask others also hear back by email and on the dashboard.
  const asksOthers = canSeeCoverCandidates((session.user as Record<string, unknown>).role as string | undefined);
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-ink text-headline">Cover requests</h1>
        <p className="text-sm text-stone">
          {asksOthers ? "Shifts you've been asked to cover yourself." : "Shifts you've been asked to cover."} Accept
          and you&apos;re on the shift; decline and whoever asked is told.
          {asksOthers &&
            " When people answer cover you've asked for, you get an email, and the answer shows on your dashboard for a week."}
        </p>
      </div>
      <CoverRequestsList asksOthers={asksOthers} />
    </div>
  );
}
