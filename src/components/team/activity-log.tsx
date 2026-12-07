"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, Lock } from "lucide-react";
import { enumLabel } from "@/lib/utils";

type ActivityEntry = {
  id: string;
  organizationId: string;
  actorId: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  resource: string;
  resourceId: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
};

type ApiResponse = {
  logs: ActivityEntry[];
  nextCursor: string | null;
};

/**
 * Plain-English label for each audit action. Anything not listed falls
 * back to the raw action string with underscores replaced by spaces.
 */
const ACTION_LABEL: Record<string, string> = {
  "team_member.created": "Added to team",
  "team_member.updated": "Profile updated",
  "team_member.deleted": "Removed from team",
  "team_member.role_changed": "Role changed",
  "team_member.bulk_imported": "Bulk imported",
  "team_member.invite_resent": "Invite resent",
  "team_member.viewed": "Profile viewed",
  "leave_request.created": "Leave request created",
  "leave_request.approved": "Leave request approved",
  "leave_request.rejected": "Leave request rejected",
  "leave_request.cancelled": "Leave request cancelled",
  "leave_request.kit_days_updated": "KIT days updated",
  "leave_request.dates_changed": "Absence dates changed",
  "leave_request.fit_note_recorded": "Fit note recorded",
  "leave_request.fit_note_removed": "Fit note removed",
  "cover_offer.created": "Asked to cover a shift",
  "cover_offer.accepted": "Accepted a cover request",
  "cover_offer.declined": "Declined a cover request",
  "cover_offer.cancelled": "Cover request withdrawn by manager",
  "cover_offer.withdrawn": "Dropped out of a covered shift",
  "leave_request.ssp_cap_reached": "SSP cap reached",
  "leave_request.ssp_not_entitled": "No SSP: form SSP1 due",
  "leave_request.cover_overridden": "Cover override applied",
  "leave_request.sickness_viewed": "Sickness note viewed",
};

function actionLabel(action: string): string {
  return ACTION_LABEL[action] ?? action.replace(/_/g, " ");
}

function actionTone(action: string): "default" | "outline" | "warning" {
  if (action.endsWith(".viewed")) return "outline";
  if (action.includes("rejected") || action.includes("deleted")) return "warning";
  return "default";
}

export function ActivityLog({ memberId }: { memberId: string }) {
  const [logs, setLogs] = useState<ActivityEntry[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [blocked, setBlocked] = useState<"plan" | "forbidden" | null>(null);

  const fetchPage = useCallback(
    async (cursor?: string) => {
      const qs = new URLSearchParams();
      qs.set("limit", "50");
      if (cursor) qs.set("cursor", cursor);
      return fetch(`/api/team-members/${memberId}/activity?${qs.toString()}`);
    },
    [memberId]
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setBlocked(null);
      try {
        const res = await fetchPage();
        if (cancelled) return;
        if (res.status === 403) {
          // Plan gating returns 403 with a specific message; we treat any
          // other 403 (role) the same way visually.
          const data: { error?: string } = await res.json().catch(() => ({}));
          setBlocked(/Pro plan/i.test(data.error ?? "") ? "plan" : "forbidden");
          setLogs([]);
          setNextCursor(null);
        } else if (res.ok) {
          const data: ApiResponse = await res.json();
          setLogs(data.logs);
          setNextCursor(data.nextCursor);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [fetchPage]);

  async function loadMore() {
    if (!nextCursor) return;
    setLoadingMore(true);
    try {
      const res = await fetchPage(nextCursor);
      if (res.ok) {
        const data: ApiResponse = await res.json();
        setLogs((prev) => [...prev, ...data.logs]);
        setNextCursor(data.nextCursor);
      }
    } finally {
      setLoadingMore(false);
    }
  }

  if (blocked === "plan") {
    return (
      <Card className="border-rest/25 bg-rest-wash/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="h-4 w-4 text-rest" />
            Pro plan required
          </CardTitle>
          <CardDescription>
            The per-employee activity log records who in your organisation
            viewed this profile, opened a sickness note, or changed something
            on a leave request. Available on the Pro plan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <a
            href="/settings/billing/change-plan"
            className="inline-flex rounded-md bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-pressed"
          >
            Upgrade to Pro
          </a>
        </CardContent>
      </Card>
    );
  }

  if (blocked === "forbidden") {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-stone">
          The activity log is available to admins only.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Activity className="h-4 w-4 text-brand" />
          Activity log
        </CardTitle>
        <CardDescription>
          Who looked at this profile, opened a sickness note, or changed a
          leave request, most recent first.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="py-4 text-center text-sm text-stone">Loading…</p>
        ) : logs.length === 0 ? (
          <p className="py-4 text-center text-sm text-stone">
            No activity recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {logs.map((log) => (
              <li key={log.id} className="py-3">
                <div className="flex flex-wrap items-baseline gap-2">
                  <Badge
                    variant={actionTone(log.action)}
                    className="font-normal"
                  >
                    {actionLabel(log.action)}
                  </Badge>
                  <span className="text-sm text-slate">
                    {log.actorEmail ?? "System"}
                  </span>
                  {log.actorRole && (
                    <span className="text-xs text-stone">
                      {enumLabel(log.actorRole)}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-stone">
                  <time dateTime={log.createdAt}>
                    {new Date(log.createdAt).toLocaleString("en-GB", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </time>
                  {log.ipAddress && (
                    <span className="font-mono text-xs text-stone">
                      {log.ipAddress}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {nextCursor && (
          <div className="mt-4 flex justify-center">
            <Button
              size="sm"
              variant="outline"
              onClick={loadMore}
              disabled={loadingMore}
            >
              {loadingMore ? "Loading…" : "Load more"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
