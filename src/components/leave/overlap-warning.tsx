"use client";

import { AlertTriangle, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { leaveChipStyle } from "@/lib/utils";
import { leaveTypeColor } from "@/lib/leave-colors";

type OverlapData = {
  overlapping: {
    id: string;
    user: { id: string; name: string; memberType: string };
    leaveType: { name: string; color: string };
    startDate: string;
    endDate: string;
    status: string;
  }[];
  teamCount: number;
  uniqueUsersOut: number;
  coverageRatio: number;
  isHighOverlap: boolean;
};

export function OverlapWarning({
  data,
  loading,
}: {
  data: OverlapData | null;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="rounded-lg border border-line p-4">
        <p className="text-sm text-stone">Checking for overlaps...</p>
      </div>
    );
  }

  if (!data || data.overlapping.length === 0) {
    return (
      <div className="rounded-lg border border-available/25 bg-available-wash p-4">
        <div className="flex items-center gap-2 text-available">
          <Users className="h-4 w-4" />
          <p className="text-sm font-medium">No overlaps found</p>
        </div>
        <p className="mt-1 text-xs text-available">
          No one else is scheduled off during these dates.
        </p>
      </div>
    );
  }

  const coveragePercent = Math.round(data.coverageRatio * 100);

  return (
    <div
      className={`rounded-lg border p-4 ${
        data.isHighOverlap
          ? "border-short/25 bg-short-wash"
          : "border-rest/25 bg-rest-wash"
      }`}
    >
      <div className="flex items-center gap-2">
        <AlertTriangle
          className={`h-4 w-4 ${
            data.isHighOverlap ? "text-short" : "text-rest"
          }`}
        />
        <p
          className={`text-sm font-medium ${
            data.isHighOverlap ? "text-short" : "text-rest"
          }`}
        >
          {data.uniqueUsersOut} team member{data.uniqueUsersOut !== 1 ? "s" : ""}{" "}
          {data.uniqueUsersOut !== 1 ? "are" : "is"} already off
        </p>
        <Badge variant={data.isHighOverlap ? "error" : "warning"}>
          {coveragePercent}% coverage
        </Badge>
      </div>

      {data.isHighOverlap && (
        <p className="mt-1 text-xs text-short">
          Warning: Team coverage will drop below 50% during these dates.
        </p>
      )}

      <div className="mt-3 space-y-2">
        {data.overlapping.map((overlap) => (
          <div key={overlap.id} className="flex items-center gap-2">
            <Avatar name={overlap.user.name} size="sm" />
            <span className="text-xs text-slate">
              {overlap.user.name}
            </span>
            <div
              className="rounded-full px-2 py-0.5 text-caption"
              style={leaveChipStyle(leaveTypeColor(overlap.leaveType))}
            >
              {overlap.leaveType.name.replace(" Leave", "")}
            </div>
            {overlap.status === "PENDING" && (
              <Badge variant="warning">
                Pending
              </Badge>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
