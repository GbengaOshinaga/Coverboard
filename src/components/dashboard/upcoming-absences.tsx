"use client";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateRange, leaveChipStyle } from "@/lib/utils";
import { leaveTypeColor } from "@/lib/leave-colors";
import { CalendarClock } from "lucide-react";

type UpcomingAbsence = {
  id: string;
  user: { name: string; memberType: string };
  leaveType: { name: string; color: string };
  startDate: string;
  endDate: string;
  status: string;
  /** On their own working week, the same count as Requests. */
  workingDays: number;
};

export function UpcomingAbsences({
  absences,
}: {
  absences: UpcomingAbsence[];
}) {
  if (absences.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-stone" />
            Upcoming absences
            <span className="text-xs font-normal text-stone">next 2 weeks</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-6 text-center text-sm text-stone">
            No absences in the next 2 weeks.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="h-5 w-5 text-brand" />
          Upcoming absences
          <span className="text-xs font-normal text-stone">next 2 weeks</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {absences.map((absence) => {
            const days = absence.workingDays;

            return (
              <div
                key={absence.id}
                className="flex items-center gap-3 rounded-lg border border-line p-3"
              >
                <Avatar name={absence.user.name} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink truncate">
                    {absence.user.name}
                  </p>
                  <p className="text-xs text-stone">
                    {formatDateRange(
                      new Date(absence.startDate),
                      new Date(absence.endDate)
                    )}{" "}
                    &middot; {days} working day{days !== 1 ? "s" : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {absence.status === "PENDING" && (
                    <Badge variant="warning">Pending</Badge>
                  )}
                  <span
                    className="rounded-full px-2 py-0.5 text-caption"
                    style={leaveChipStyle(leaveTypeColor(absence.leaveType))}
                  >
                    {absence.leaveType.name.replace(" Leave", "")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
