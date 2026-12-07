"use client";

import { useMemo } from "react";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  format,
  isSameDay,
} from "date-fns";
import { DayCell, type CalendarEvent, type HolidayEvent, type CoverIndicator, type CoverShiftEvent } from "./day-cell";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { leaveTypeColor } from "@/lib/leave-colors";

type LeaveData = {
  id: string;
  startDate: string;
  endDate: string;
  user: { name: string };
  leaveType: { name: string; color: string };
  pending?: boolean;
};

type HolidayData = {
  id: string;
  name: string;
  date: string;
  countryCode: string;
};

type DailyCoverInput = {
  date: string;
  available: number;
  required: number;
  isWeekend: boolean;
  isBankHoliday: boolean;
  coverRequired: boolean;
};

// UK weeks start on Monday.
const WEEKDAYS_FULL = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEKDAYS_SHORT = ["M", "T", "W", "T", "F", "S", "S"];
export const WEEK_STARTS_ON = 1 as const;

/** The days on screen: whole weeks covering the month, or the week of `date`. */
export function calendarRange(date: Date, view: "month" | "week"): { start: Date; end: Date } {
  return view === "week"
    ? { start: startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON }), end: endOfWeek(date, { weekStartsOn: WEEK_STARTS_ON }) }
    : {
        start: startOfWeek(startOfMonth(date), { weekStartsOn: WEEK_STARTS_ON }),
        end: endOfWeek(endOfMonth(date), { weekStartsOn: WEEK_STARTS_ON }),
      };
}

export function MonthView({
  currentDate,
  leaves,
  coverShifts = [],
  holidays,
  coverByDate,
  onPrevMonth,
  onNextMonth,
  view = "month",
}: {
  currentDate: Date;
  leaves: LeaveData[];
  /** Accepted cover shifts; `date` is YYYY-MM-DD. */
  coverShifts?: Array<{ offerId: string; userName: string; date: string; shiftName: string }>;
  holidays: HolidayData[];
  coverByDate?: Map<string, DailyCoverInput>;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  view?: "month" | "week";
}) {
  const days = useMemo(() => eachDayOfInterval(calendarRange(currentDate, view)), [currentDate, view]);
  const unit = view === "week" ? "week" : "month";

  function getEventsForDay(day: Date): CalendarEvent[] {
    return leaves
      .filter((leave) => {
        const start = new Date(leave.startDate);
        const end = new Date(leave.endDate);
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        return day >= start && day <= end;
      })
      .map((leave) => ({
        id: `${leave.id}-${day.toISOString()}`,
        userName: leave.user.name,
        leaveTypeName: leave.leaveType.name,
        color: leaveTypeColor(leave.leaveType),
        isStart: isSameDay(day, new Date(leave.startDate)),
        isEnd: isSameDay(day, new Date(leave.endDate)),
        pending: leave.pending,
      }));
  }

  function getCoverShiftsForDay(day: Date): CoverShiftEvent[] {
    const key = format(day, "yyyy-MM-dd");
    return coverShifts
      .filter((c) => c.date === key)
      .map((c) => ({ id: c.offerId, userName: c.userName, shiftName: c.shiftName }));
  }

  function getHolidaysForDay(day: Date): HolidayEvent[] {
    return holidays
      .filter((h) => isSameDay(day, new Date(h.date)))
      .map((h) => ({
        id: h.id,
        name: h.name,
        countryCode: h.countryCode,
      }));
  }

  function getCoverForDay(day: Date): CoverIndicator | undefined {
    if (!coverByDate) return undefined;
    const key = format(day, "yyyy-MM-dd");
    const c = coverByDate.get(key);
    if (!c) return undefined;
    if (!c.coverRequired) return undefined;
    return {
      ok: c.available >= c.required,
      available: c.available,
      required: c.required,
    };
  }

  // A phone's day cells only fit "Holiday", so the names are listed below.
  const holidaysOnScreen = days.flatMap((day) => getHolidaysForDay(day).map((h) => ({ ...h, day })));

  return (
    <div>
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-ink sm:text-lg">
          {view === "week"
            ? `${format(days[0], "d MMM")} – ${format(days[6], "d MMM yyyy")}`
            : format(currentDate, "MMMM yyyy")}
        </h2>
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={onPrevMonth}
            className="rounded-md border border-line p-1.5 text-slate hover:bg-mist sm:px-3 sm:py-1.5"
            aria-label={`Previous ${unit}`}
          >
            <ChevronLeft className="h-4 w-4 sm:hidden" />
            <span className="hidden sm:inline text-sm font-medium">Prev</span>
          </button>
          <button
            onClick={onNextMonth}
            className="rounded-md border border-line p-1.5 text-slate hover:bg-mist sm:px-3 sm:py-1.5"
            aria-label={`Next ${unit}`}
          >
            <ChevronRight className="h-4 w-4 sm:hidden" />
            <span className="hidden sm:inline text-sm font-medium">Next</span>
          </button>
        </div>
      </div>

      {/* Grid — horizontal scroll on very small screens */}
      <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className={`overflow-hidden rounded-lg border border-line bg-paper ${view === "week" ? "min-w-[480px]" : ""}`}>
          {/* Weekday headers */}
          <div className="grid grid-cols-7 border-b border-line">
            {WEEKDAYS_FULL.map((day, i) => (
              <div
                key={day}
                className="px-1 py-1.5 text-center text-xs font-medium text-stone sm:px-2 sm:py-2"
              >
                <span className="sm:hidden">{WEEKDAYS_SHORT[i]}</span>
                <span className="hidden sm:inline">{day}</span>
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7">
            {days.map((day) => (
              <DayCell
                key={day.toISOString()}
                date={day}
                isCurrentMonth={view === "week" || isSameMonth(day, currentDate)}
                isToday={isToday(day)}
                events={getEventsForDay(day)}
                coverShifts={getCoverShiftsForDay(day)}
                holidays={getHolidaysForDay(day)}
                cover={getCoverForDay(day)}
                expanded={view === "week"}
              />
            ))}
          </div>
        </div>
      </div>

      {holidaysOnScreen.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-slate sm:hidden" aria-label="Public holidays">
          {holidaysOnScreen.map((h) => (
            <li key={h.id}>
              <span className="font-medium text-ink">{format(h.day, "EEE d MMM")}</span> {h.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
