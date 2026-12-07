"use client";

import HoldButton from "@/components/ui/hold-button";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { CoverCandidate, CoverOfferSummary, RuledOutMember } from "@/lib/shiftCover";
import { CoverOptions } from "./cover-options";
import { CoverByPerson } from "./cover-by-person";
import { AlertTriangle } from "lucide-react";

export type CoverConflict = {
  date: string;
  available: number;
  required: number;
  shortfall: number;
  staffOff: Array<{ id: string; name: string; leaveType: string | null }>;
  shiftId?: string | null;
  shiftName?: string | null;
  coverCandidates?: CoverCandidate[];
  ruledOut?: RuledOutMember[];
  offers?: CoverOfferSummary[];
};

const FMT = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

function formatDay(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return FMT.format(new Date(y, m - 1, d));
}

export function ApproveCoverModal({
  open,
  onClose,
  onConfirm,
  conflicts,
  regionName,
  requesterName,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  conflicts: CoverConflict[];
  regionName: string | null;
  requesterName: string;
  loading?: boolean;
}) {
  const unit = conflicts.some((c) => c.shiftName) ? "shift" : "day";
  return (
    <Dialog
      open={open}
      onClose={() => (loading ? null : onClose())}
      title="Approve below minimum cover?"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-md border border-line border-l-[3px] border-l-short bg-paper px-3 py-2.5 text-sm text-slate">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-short" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="font-medium text-ink">
              Approving {requesterName}&apos;s leave will leave{" "}
              <strong>{regionName ?? "this location"}</strong> below its minimum
              cover on {conflicts.length} {unit}
              {conflicts.length === 1 ? "" : "s"}.
            </p>
            {conflicts.length > 1 && conflicts.every((c) => c.shiftId) ? (
              <div className="text-xs">
                <CoverByPerson conflicts={conflicts} />
              </div>
            ) : (
            <ul className="space-y-0.5 text-xs">
              {conflicts.slice(0, 8).map((c) => (
                <li key={`${c.date}:${c.shiftId ?? ""}`}>
                  {formatDay(c.date)}
                  {c.shiftName ? ` · ${c.shiftName}` : ""}: {c.available}/
                  {c.required} available
                  {c.staffOff.length > 0 && (
                    <span className="text-slate">
                      {" "}
                      · already off:{" "}
                      {c.staffOff.map((s) => s.name).join(", ")}
                    </span>
                  )}
                  <CoverOptions
                    candidates={c.coverCandidates ?? []}
                    ruledOut={c.ruledOut ?? []}
                    shiftId={c.shiftId}
                    date={c.date}
                    offers={c.offers ?? []}
                  />
                </li>
              ))}
              {conflicts.length > 8 && (
                <li className="text-slate">
                  …and {conflicts.length - 8} more.
                </li>
              )}
            </ul>
            )}
          </div>
        </div>
        <p className="text-xs text-slate">
          Approving anyway will record a cover override against this request.
          The action is logged in your audit history.
        </p>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Holding to confirm adds a beat of friction to a decision that
              leaves a shift short and is logged as an override. */}
          <HoldButton
            onHold={onConfirm}
            disabled={loading}
            resetAfter={0}
            doneLabel="Approving…"
            className="font-semibold"
          >
            Hold to approve and override
          </HoldButton>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
