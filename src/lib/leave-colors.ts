/**
 * The colour a leave type is shown in. DESIGN.md gives each colour one
 * meaning: blue-grey is leave, dark red is sickness, whatever the type is
 * called. The type's name is always shown beside it.
 *
 * Teams were created with a mix of built-in colours (seven UK types shared one
 * blue), so any built-in colour is read as "leave" or "sick" here rather than
 * changed in the database. A colour an admin picked themselves is kept.
 */
import { AWAY_LEAVE_TYPE } from "@/lib/leave-privacy";
import { isSicknessLeaveTypeName } from "@/lib/leave-requests/rules";

/** `leave` and `sick` in tailwind.config.ts. */
export const LEAVE_COLOR = "#4A5D8F";
export const SICK_COLOR = "#9B2C2C";

/** Colours Coverboard has given leave types itself, so nobody chose them. */
const BUILT_IN = new Set(
  [
    LEAVE_COLOR,
    SICK_COLOR,
    "#3b82f6",
    "#ef4444",
    "#8b5cf6",
    "#06b6d4",
    "#7c3aed",
    "#14b8a6",
    "#f59e0b",
    "#6b7280",
    "#84cc16",
    "#ec4899",
    "#0ea5e9",
    "#64748b",
    "#6366f1", // the colour picker's old starting value
  ].map((c) => c.toLowerCase())
);

export function leaveTypeColor(type: { name: string; color?: string | null }): string {
  if (type.name === AWAY_LEAVE_TYPE.name && type.color === AWAY_LEAVE_TYPE.color) return AWAY_LEAVE_TYPE.color;
  if (type.color && !BUILT_IN.has(type.color.toLowerCase())) return type.color;
  return isSicknessLeaveTypeName(type.name) ? SICK_COLOR : LEAVE_COLOR;
}

/** The calendar key: leave, sick, then any type on screen in its own colour. */
export function leaveColorKey(types: Array<{ name: string; color: string }>): Array<{ label: string; color: string }> {
  const own = new Map<string, string>();
  for (const t of types) {
    const color = leaveTypeColor(t);
    if (color === LEAVE_COLOR || color === SICK_COLOR || color === AWAY_LEAVE_TYPE.color) continue;
    own.set(t.name, color);
  }
  return [
    { label: "On leave", color: LEAVE_COLOR },
    { label: "Sick", color: SICK_COLOR },
    ...[...own].map(([label, color]) => ({ label, color })),
  ];
}
