"use client";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateRange, enumLabel, leaveChipStyle } from "@/lib/utils";
import { leaveTypeColor } from "@/lib/leave-colors";
import { UserX } from "lucide-react";

type AbsentPerson = {
  id: string;
  user: { name: string; memberType: string };
  leaveType: { name: string; color: string };
  startDate: string;
  endDate: string;
};

export function WhoIsOut({ absences }: { absences: AbsentPerson[] }) {
  if (absences.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserX className="h-5 w-5 text-stone" />
            Who&apos;s out today
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center py-8 text-stone">
            <p className="text-sm font-medium">Everyone is in today.</p>
            <p className="text-xs">No one has approved leave for today.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserX className="h-5 w-5 text-stone" />
          Who&apos;s out today
          <Badge variant="default">{absences.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {absences.map((absence) => (
            <div
              key={absence.id}
              className="flex items-center gap-3 rounded-lg border border-line p-3"
            >
              <Avatar name={absence.user.name} size="md" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-ink truncate">
                    {absence.user.name}
                  </p>
                  {absence.user.memberType !== "EMPLOYEE" && (
                    <Badge variant="outline">
                      {enumLabel(absence.user.memberType)}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-stone">
                  {formatDateRange(
                    new Date(absence.startDate),
                    new Date(absence.endDate)
                  )}
                </p>
              </div>
              <div
                className="flex shrink-0 items-center rounded-full px-2 py-0.5 text-caption"
                style={leaveChipStyle(leaveTypeColor(absence.leaveType))}
              >
                {absence.leaveType.name.replace(" Leave", "")}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
