/** The line under "Cover today" on the dashboard. */
export type CoverSummaryRow = {
  coverNotRequired: boolean;
  ok: boolean;
  /** Nobody there has a working pattern, so shifts can't be counted yet. */
  notSetUp: boolean;
  /** People there without a working pattern, who aren't counted on any shift. */
  withoutPattern: number;
  shifts: Array<{ available: number; required: number }>;
};

/**
 * Short on paper, but the people with no working pattern could fill every gap,
 * so it may only be missing set-up. False if a shift is short even with them.
 */
function mayOnlyLackPatterns(r: CoverSummaryRow): boolean {
  return r.withoutPattern > 0 && r.shifts.every((s) => s.available + r.withoutPattern >= s.required);
}

const locations = (n: number) => `${n} location${n === 1 ? "" : "s"}`;

/** `explain` adds how many people have no pattern: managers and admins only. */
export function coverSummary(rows: CoverSummaryRow[], explain: boolean): string {
  const needed = rows.filter((r) => !r.coverNotRequired);
  if (needed.length === 0) return "None of your locations require cover today.";

  const short = needed.filter((r) => !r.ok && !r.notSetUp);
  const maybe = short.filter(mayOnlyLackPatterns);
  const certain = short.length - maybe.length;
  if (maybe.length > 0) {
    const people = maybe.reduce((n, r) => n + r.withoutPattern, 0);
    const why = explain ? `: ${people} ${people === 1 ? "person has" : "people have"} no working pattern` : "";
    return certain > 0
      ? `${locations(certain)} below minimum cover, and ${maybe.length} more may be short${why}.`
      : `${locations(maybe.length)} may be short${why}.`;
  }
  if (certain > 0) return `${locations(certain)} below minimum cover.`;

  const notSetUp = needed.filter((r) => r.notSetUp).length;
  if (notSetUp > 0) {
    return `${locations(notSetUp)} ${notSetUp === 1 ? "needs" : "need"} working patterns before cover can be checked.`;
  }
  return "All locations meeting minimum cover.";
}
