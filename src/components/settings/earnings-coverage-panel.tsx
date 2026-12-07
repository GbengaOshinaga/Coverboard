"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SettingsRow } from "@/components/settings/settings-row";

const PAGE_SIZE = 20;
const INDIVIDUAL_WARNINGS_MAX = 3;
const PAID_WEEKS_TARGET = 52;

export type EarningsCoverageRow = {
  id: string;
  name: string;
  email: string;
  countryCode: string;
  department: string | null;
  employmentType: string;
  totalWeeks: number;
  paidWeeks: number;
  lastWeekStartDate: string | null;
  hasAnyHistory: boolean;
};

type FilterKey = "missing" | "partial" | "complete" | "all";

function rowStatus(row: EarningsCoverageRow): FilterKey {
  if (!row.hasAnyHistory) return "missing";
  if (row.paidWeeks >= PAID_WEEKS_TARGET) return "complete";
  return "partial";
}

const FILTER_LABELS: Record<FilterKey, string> = {
  missing: "No history",
  partial: "Under 52 paid weeks",
  complete: "52+ paid weeks",
  all: "All UK employees",
};

/** The earnings history rows in Settings: how it stands, who's missing, and everyone in a table. */
export function EarningsCoverageRows({ employees }: { employees: EarningsCoverageRow[] }) {
  const missing = employees.filter((e) => rowStatus(e) === "missing");
  const partial = employees.filter((e) => rowStatus(e) === "partial").length;
  const listed = missing.length <= INDIVIDUAL_WARNINGS_MAX ? missing : [];

  return (
    <>
      <SettingsRow
        title="Earnings history"
        description="UK law requires holiday pay to reflect normal pay, averaged over the last 52 paid weeks. Without earnings history it uses basic salary only."
      >
        {employees.length === 0 ? (
          <Badge>No UK employees yet</Badge>
        ) : missing.length > 0 ? (
          <Badge variant="warning">
            {missing.length} {missing.length === 1 ? "person" : "people"} missing
          </Badge>
        ) : partial > 0 ? (
          <Badge variant="warning">
            {partial} under {PAID_WEEKS_TARGET} paid weeks
          </Badge>
        ) : (
          <Badge variant="success">Up to date</Badge>
        )}
      </SettingsRow>
      {listed.map((e) => (
        <SettingsRow key={e.id} title={e.name} description="No earnings history" nested>
          <Link
            href={`/team/${e.id}#earnings-history`}
            className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-md border border-line bg-paper px-4 text-button text-ink transition-colors hover:bg-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
          >
            Add earnings
          </Link>
        </SettingsRow>
      ))}
      {employees.length > 0 && (
        <div className="p-4 last:rounded-b-[11px] sm:px-6 sm:py-[18px]">
          {/* Anyone listed above needn't be the table's first view too. */}
          <EarningsCoverageTable employees={employees} initialFilter={missing.length > listed.length ? "missing" : "all"} />
        </div>
      )}
    </>
  );
}

function EarningsCoverageTable({
  employees,
  initialFilter,
}: {
  employees: EarningsCoverageRow[];
  initialFilter: FilterKey;
}) {
  const [filter, setFilter] = useState<FilterKey>(initialFilter);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const counts = useMemo(() => {
    let missing = 0;
    let partial = 0;
    let complete = 0;
    for (const e of employees) {
      const s = rowStatus(e);
      if (s === "missing") missing++;
      else if (s === "partial") partial++;
      else complete++;
    }
    return { missing, partial, complete, total: employees.length };
  }, [employees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (filter !== "all" && rowStatus(e) !== filter) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        (e.department?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [employees, filter, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE
  );

  function selectFilter(next: FilterKey) {
    setFilter(next);
    setPage(0);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(FILTER_LABELS) as FilterKey[]).map((key) => {
            const n =
              key === "missing"
                ? counts.missing
                : key === "partial"
                  ? counts.partial
                  : key === "complete"
                    ? counts.complete
                    : counts.total;
            return (
              <button
                key={key}
                type="button"
                onClick={() => selectFilter(key)}
                className={`min-h-10 rounded-md px-3 text-sm font-medium transition-colors ${
                  filter === key
                    ? "bg-brand-wash text-brand-pressed"
                    : "text-slate hover:bg-mist"
                }`}
              >
                {FILTER_LABELS[key]} ({n})
              </button>
            );
          })}
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone" />
          <Input
            id="earningsCoverageSearch"
            type="search"
            placeholder="Search name or department…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="pl-9"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-mist text-left text-xs text-stone">
              <th className="px-3 py-2 font-medium">Employee</th>
              <th className="px-3 py-2 font-medium">Paid weeks</th>
              <th className="px-3 py-2 font-medium">Total weeks</th>
              <th className="px-3 py-2 font-medium">Last week</th>
              <th className="px-3 py-2 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-3 py-8 text-center text-stone"
                >
                  No employees match this filter.
                </td>
              </tr>
            ) : (
              pageRows.map((e) => (
                <tr key={e.id} className="border-b border-line">
                  <td className="px-3 py-2">
                    <p className="font-medium text-ink">{e.name}</p>
                    {(e.department || e.email) && (
                      <p className="text-xs text-stone">
                        {[e.department, e.email]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </td>
                  <td
                    className={`px-3 py-2 tabular-nums ${
                      e.paidWeeks >= PAID_WEEKS_TARGET
                        ? "text-available"
                        : e.paidWeeks > 0
                          ? "text-rest"
                          : "text-short"
                    }`}
                  >
                    {e.paidWeeks}
                  </td>
                  <td className="px-3 py-2 tabular-nums text-slate">
                    {e.totalWeeks}
                  </td>
                  <td className="px-3 py-2 text-slate">
                    {e.lastWeekStartDate
                      ? new Date(e.lastWeekStartDate).toLocaleDateString(
                          "en-GB"
                        )
                      : "None yet"}
                  </td>
                  <td className="px-3 py-2">
                    <Link
                      href={`/team/${e.id}#earnings-history`}
                      className="text-sm font-medium text-brand hover:text-brand-pressed"
                    >
                      {e.hasAnyHistory ? "Manage" : "Add history"}
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > PAGE_SIZE && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate">
          <p>
            Showing {safePage * PAGE_SIZE + 1}–
            {Math.min((safePage + 1) * PAGE_SIZE, filtered.length)} of{" "}
            {filtered.length}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <span className="text-xs tabular-nums">
              Page {safePage + 1} of {pageCount}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage >= pageCount - 1}
              onClick={() =>
                setPage((p) => Math.min(pageCount - 1, p + 1))
              }
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
