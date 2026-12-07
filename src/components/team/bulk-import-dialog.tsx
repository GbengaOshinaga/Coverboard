"use client";

import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileUp,
  Loader2,
} from "lucide-react";
import { normalizeEmploymentType } from "@/lib/employment-types";
import { enumLabel } from "@/lib/utils";

const TEMPLATE_HEADERS = [
  "name",
  "email",
  "role",
  "memberType",
  "employmentType",
  "daysWorkedPerWeek",
  "fteRatio",
  "department",
  "countryCode",
  "workCountry",
  "rightToWorkVerified",
];

const TEMPLATE_ROWS: string[][] = [
  [
    "Alice Smith",
    "alice@example.com",
    "MEMBER",
    "EMPLOYEE",
    "FULL_TIME",
    "5",
    "1",
    "Engineering",
    "GB",
    "GB",
    "yes",
  ],
  [
    "Cara Patel",
    "cara@example.com",
    "MEMBER",
    "EMPLOYEE",
    "ZERO_HOURS",
    "0",
    "0",
    "Healthcare",
    "GB",
    "GB",
    "no",
  ],
  [
    "Bob Jones",
    "bob@example.com",
    "MANAGER",
    "EMPLOYEE",
    "PART_TIME",
    "3",
    "0.6",
    "Sales",
    "GB",
    "GB",
    "",
  ],
];

// Minimal RFC-4180-ish CSV parser that handles quoted fields, escaped quotes
// and CRLF line endings. Sufficient for human-authored team-import files.
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let cur: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cur.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      cur.push(field);
      field = "";
      rows.push(cur);
      cur = [];
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || cur.length > 0) {
    cur.push(field);
    rows.push(cur);
  }

  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

function parseBool(v: string): boolean | null {
  const s = v.trim().toLowerCase();
  if (s === "" || s === "unknown") return null;
  if (["yes", "y", "true", "1", "verified"].includes(s)) return true;
  if (["no", "n", "false", "0"].includes(s)) return false;
  return null;
}

type Row = {
  name: string;
  email: string;
  role: string;
  memberType: string;
  employmentType: string;
  daysWorkedPerWeek: number;
  fteRatio: number;
  department?: string;
  countryCode: string;
  workCountry: string;
  rightToWorkVerified: boolean | null;
};

function normalizeRows(csv: string): Row[] {
  const parsed = parseCSV(csv);
  if (parsed.length === 0) return [];
  const headers = parsed[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => headers.indexOf(name.toLowerCase());

  return parsed.slice(1).map((cells) => {
    const get = (name: string): string => {
      const idx = col(name);
      return idx >= 0 ? (cells[idx] ?? "").trim() : "";
    };
    const days = parseFloat(get("daysWorkedPerWeek"));
    const fte = parseFloat(get("fteRatio"));
    return {
      name: get("name"),
      email: get("email"),
      role: (get("role") || "MEMBER").toUpperCase(),
      memberType: (get("memberType") || "EMPLOYEE").toUpperCase(),
      employmentType: normalizeEmploymentType(
        get("employmentType") || "FULL_TIME"
      ) as string,
      daysWorkedPerWeek:
        normalizeEmploymentType(get("employmentType")) === "ZERO_HOURS"
          ? 0
          : Number.isFinite(days)
            ? days
            : 5,
      fteRatio: Number.isFinite(fte) ? fte : 1,
      department: get("department") || undefined,
      countryCode: (get("countryCode") || "GB").toUpperCase(),
      workCountry:
        (get("workCountry") || get("countryCode") || "GB").toUpperCase(),
      rightToWorkVerified: parseBool(get("rightToWorkVerified")),
    };
  });
}

function downloadTemplate() {
  const lines = [
    TEMPLATE_HEADERS.join(","),
    ...TEMPLATE_ROWS.map((r) => r.join(",")),
  ];
  const blob = new Blob([lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "team-members-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

type DryRunError = { index: number; field?: string; message: string };

type Preview = {
  rows: Row[];
  valid: number;
  invalid: number;
  errors: DryRunError[];
};

export function BulkImportDialog({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvText, setCsvText] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);

  const rowErrorsByIndex = useMemo(() => {
    const m = new Map<number, string[]>();
    if (!preview) return m;
    for (const e of preview.errors) {
      if (e.index < 0) continue;
      if (!m.has(e.index)) m.set(e.index, []);
      m.get(e.index)!.push(e.field ? `${e.field}: ${e.message}` : e.message);
    }
    return m;
  }, [preview]);

  const batchErrors = useMemo(
    () => (preview ? preview.errors.filter((e) => e.index < 0) : []),
    [preview]
  );

  function reset() {
    setCsvText("");
    setPreview(null);
    setParsing(false);
    setImporting(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleClose() {
    if (importing) return;
    reset();
    onClose();
  }

  async function handleFile(file: File) {
    try {
      const text = await file.text();
      setCsvText(text);
      setPreview(null);
    } catch {
      toast("Could not read file", "error");
    }
  }

  async function handlePreview() {
    const rows = normalizeRows(csvText);
    if (rows.length === 0) {
      toast("No rows found. Check the header row and content", "error");
      return;
    }
    setParsing(true);
    try {
      const res = await fetch("/api/team-members/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows, dryRun: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Preview failed", "error");
        return;
      }
      setPreview({
        rows,
        valid: data.valid ?? 0,
        invalid: data.invalid ?? 0,
        errors: data.errors ?? [],
      });
    } catch {
      toast("Preview failed", "error");
    } finally {
      setParsing(false);
    }
  }

  async function handleConfirm() {
    if (!preview || preview.valid === 0 || batchErrors.length > 0) return;

    const skip = new Set(
      preview.errors.filter((e) => e.index >= 0).map((e) => e.index)
    );
    const rowsToSend = preview.rows.filter((_, i) => !skip.has(i));

    setImporting(true);
    try {
      const res = await fetch("/api/team-members/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: rowsToSend }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Import failed", "error");
        setImporting(false);
        return;
      }
      if (data.ukStatutorySetupSuggested) {
        const enable = window.confirm(
          "You've added a UK-based employee. Would you like to enable UK statutory leave types? This includes SSP, maternity, paternity, and all other statutory entitlements."
        );
        if (enable) {
          const seedRes = await fetch("/api/organization/uk-statutory", {
            method: "POST",
          });
          if (seedRes.ok) {
            toast("UK statutory leave types enabled", "success");
          } else {
            toast("Could not enable UK statutory leave types", "error");
          }
        }
      }
      toast(
        `Imported ${data.imported} team member${data.imported === 1 ? "" : "s"}`,
        "success"
      );
      reset();
      onImported();
      onClose();
    } catch {
      toast("Import failed", "error");
      setImporting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Bulk import team members"
      className="max-w-3xl"
    >
      <div className="space-y-4">
        {!preview && (
          <>
            <div className="rounded-md border border-line bg-mist p-3 text-sm text-slate">
              Upload a CSV to invite up to 100 team members at once. Each
              person receives an invite email with a temporary password.{" "}
              <button
                type="button"
                onClick={downloadTemplate}
                className="inline-flex items-center gap-1 font-medium text-brand hover:text-brand-pressed"
              >
                <Download className="h-3.5 w-3.5" />
                Download template
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate">
                CSV file
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                  className="block w-full text-sm text-slate file:mr-3 file:rounded-md file:border-0 file:bg-brand-wash file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-pressed hover:file:bg-brand-wash"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="bulk-csv-text"
                className="block text-sm font-medium text-slate"
              >
                Or paste CSV content
              </label>
              <textarea
                id="bulk-csv-text"
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={`${TEMPLATE_HEADERS.join(",")}\nAlice Smith,alice@example.com,MEMBER,EMPLOYEE,FULL_TIME,5,1,Engineering,GB,GB,yes\nCara Patel,cara@example.com,MEMBER,EMPLOYEE,zero hours,0,0,Healthcare,GB,GB,no`}
                rows={6}
                className="mt-1 w-full rounded-md border border-line px-3 py-2 font-mono text-xs text-slate focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
              />
              <p className="mt-1 text-xs text-stone">
                First row must be a header. Required columns:{" "}
                <code className="text-xs">name</code>,{" "}
                <code className="text-xs">email</code>,{" "}
                <code className="text-xs">countryCode</code>, and{" "}
                <code className="text-xs">workCountry</code>. Other columns
                are optional and fall back to sensible defaults.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handlePreview}
                disabled={parsing || csvText.trim() === ""}
              >
                {parsing ? (
                  <>
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    Validating…
                  </>
                ) : (
                  <>
                    <FileUp className="mr-1.5 h-4 w-4" />
                    Preview
                  </>
                )}
              </Button>
            </div>
          </>
        )}

        {preview && (
          <>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-available-wash px-3 py-1 font-medium text-available">
                <CheckCircle2 className="h-4 w-4" />
                {preview.valid} ready to invite
              </span>
              {preview.invalid > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-short-wash px-3 py-1 font-medium text-short">
                  <AlertCircle className="h-4 w-4" />
                  {preview.invalid} with errors
                </span>
              )}
              <span className="text-stone">
                {preview.rows.length} total row
                {preview.rows.length === 1 ? "" : "s"}
              </span>
            </div>

            {batchErrors.length > 0 && (
              <div className="rounded-md border border-short/25 bg-short-wash p-3 text-sm text-short">
                {batchErrors.map((e, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{e.message}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="max-h-80 overflow-auto rounded-md border border-line">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-mist text-left text-xs font-medium text-stone">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Role</th>
                    <th className="px-3 py-2">Country</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {preview.rows.map((row, i) => {
                    const issues = rowErrorsByIndex.get(i) ?? [];
                    const ok = issues.length === 0;
                    return (
                      <tr
                        key={i}
                        className={ok ? "bg-paper" : "bg-short-wash/40"}
                      >
                        <td className="px-3 py-2 text-stone">{i + 1}</td>
                        <td className="px-3 py-2">
                          {ok ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-available">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Ready
                            </span>
                          ) : (
                            <span className="inline-flex items-start gap-1 text-xs font-medium text-short">
                              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                              <span>{issues.join("; ")}</span>
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-slate">
                          {row.name || <span className="text-stone">Missing</span>}
                        </td>
                        <td className="px-3 py-2 text-slate">
                          {row.email || <span className="text-stone">Missing</span>}
                        </td>
                        <td className="px-3 py-2 text-slate">{enumLabel(row.role)}</td>
                        <td className="px-3 py-2 text-slate">
                          {row.countryCode}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPreview(null)}
                disabled={importing}
              >
                Back
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={importing}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirm}
                  disabled={
                    importing || preview.valid === 0 || batchErrors.length > 0
                  }
                >
                  {importing ? (
                    <>
                      <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                      Importing…
                    </>
                  ) : (
                    `Invite ${preview.valid} member${preview.valid === 1 ? "" : "s"}`
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
