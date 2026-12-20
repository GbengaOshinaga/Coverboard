"use client";

import { cn, leaveChipStyle } from "@/lib/utils";

export type CalendarEvent = {
  id: string;
  userName: string;
  leaveTypeName: string;
  color: string;
  isStart: boolean;
  isEnd: boolean;
  /** Their own request, still waiting for approval. */
  pending?: boolean;
};

export type HolidayEvent = {
  id: string;
  name: string;
  countryCode: string;
};

export type CoverShiftEvent = {
  id: string;
  userName: string;
  shiftName: string;
};

export type CoverIndicator = {
  ok: boolean;
  available: number;
  required: number;
};

export function DayCell({
  date,
  isCurrentMonth,
  isToday,
  events,
  holidays,
  cover,
  coverShifts = [],
  expanded = false,
}: {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: CalendarEvent[];
  holidays: HolidayEvent[];
  cover?: CoverIndicator;
  /** Accepted cover shifts starting this day. */
  coverShifts?: CoverShiftEvent[];
  /** Week view: every absence, each with its name, in a taller cell. */
  expanded?: boolean;
}) {
  const shown = expanded ? events : events.slice(0, 2);
  const dayNumber = date.getDate();
  const isWeekend = date.getDay() === 0 || date.getDay() === 6;

  return (
    <div
      className={cn(
        "border-b border-r border-line p-0.5 sm:p-1",
        expanded ? "min-h-[160px] sm:min-h-[220px]" : "min-h-[60px] sm:min-h-[100px]",
        !isCurrentMonth && "bg-mist",
        isWeekend && isCurrentMonth && "bg-mist/50",
        isToday && "rounded-sm ring-1 ring-inset ring-brand"
      )}
    >
      <div className="flex items-center justify-between px-0.5 sm:px-1">
        <div className="flex items-center gap-1">
          <span
            className={cn(
              "inline-flex h-5 w-5 items-center justify-center rounded-full text-xs tabular-nums sm:h-6 sm:w-6",
              isToday && "font-semibold text-brand-pressed",
              !isToday && isCurrentMonth && "text-ink",
              !isToday && !isCurrentMonth && "text-stone"
            )}
          >
            {dayNumber}
          </span>
          {cover && isCurrentMonth && (
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2",
                cover.ok ? "bg-available" : "bg-short"
              )}
              title={`${cover.available}/${cover.required} available${cover.ok ? "" : ", below minimum"}`}
            />
          )}
        </div>
        {!expanded && events.length > 2 && (
          <span className="text-[11px] text-stone sm:text-xs">
            +{events.length - 2}
          </span>
        )}
      </div>

      <div className="mt-0.5 space-y-0.5">
        {holidays.map((holiday) => (
          <div
            key={holiday.id}
            className="rounded bg-sand px-0.5 py-px text-[10px] font-medium leading-tight tracking-tight text-slate sm:px-1 sm:py-0.5 sm:text-xs sm:tracking-normal"
            title={`${holiday.name} (${holiday.countryCode})`}
          >
            <span className="hidden sm:inline">{holiday.name}</span>
            <span className="block truncate sm:hidden">Holiday</span>
          </div>
        ))}
        {coverShifts.map((c) => (
          <div
            key={c.id}
            className="truncate rounded bg-available-wash px-0.5 py-px text-[11px] font-medium text-available sm:px-1 sm:py-0.5 sm:text-xs"
            title={`${c.userName}, covering the ${c.shiftName} shift`}
          >
            {c.userName} · {c.shiftName}
          </div>
        ))}
        {shown.map((event) => {
          // Named where it starts and again each Monday; in between, the same
          // chip without the name, so a long absence reads as one band.
          const named = event.isStart || expanded || date.getDay() === 1;
          return (
            <div
              key={event.id}
              className={cn(
                "truncate text-[11px] font-medium sm:text-xs",
                "px-0.5 py-px sm:px-1 sm:py-0.5",
                event.isStart && "rounded-l",
                event.isEnd && "rounded-r",
                !event.isStart && !event.isEnd && "rounded-none"
              )}
              // Pending: outlined in the type's colour rather than filled.
              style={
                event.pending
                  ? { ...leaveChipStyle(event.color), boxShadow: `inset 0 0 0 1px ${event.color}`, backgroundColor: "white" }
                  : leaveChipStyle(event.color)
              }
              title={`${event.userName}, ${event.leaveTypeName}${event.pending ? " (waiting for approval)" : ""}`}
            >
              {named ? (
                <>
                  {/* A phone's cell fits a first name. */}
                  <span className={expanded ? "hidden" : "sm:hidden"}>{event.userName.split(" ")[0]}</span>
                  <span className={expanded ? undefined : "hidden sm:inline"}>
                    {event.userName}
                    {event.pending ? " (pending)" : ""}
                  </span>
                </>
              ) : (
                <span aria-hidden>{"\u00a0"}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
