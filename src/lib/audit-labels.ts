/**
 * Audit entries in plain English, for the audit trail and a person's activity
 * log. The stored codes don't change, and the CSV export keeps them as they
 * are, with every detail.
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
  "leave_request.ssp_cap_reached": "SSP cap reached",
  "leave_request.ssp_not_entitled": "No SSP: form SSP1 due",
  "leave_request.cover_overridden": "Cover override applied",
  "leave_request.sickness_viewed": "Sickness note viewed",
  "cover_offer.created": "Asked to cover a shift",
  "cover_offer.accepted": "Accepted a cover request",
  "cover_offer.declined": "Declined a cover request",
  "cover_offer.cancelled": "Cover request withdrawn by manager",
  "cover_offer.withdrawn": "Dropped out of a covered shift",
  "leave_type.created": "Leave type added",
  "leave_type.updated": "Leave type changed",
  "leave_type.deleted": "Leave type deleted",
  "leave_policy.created": "Leave policy added",
  "leave_policy.updated": "Leave policy changed",
  "leave_policy.deleted": "Leave policy deleted",
  "organization.settings_updated": "Settings changed",
  "carry_over.rollover_run": "Carry-over processed",
  "onboarding.completed": "Setup completed",
  "data_retention.anonymised": "Old records anonymised",
  "data_export.sar": "Personal data exported (SAR)",
  "audit_log.viewed": "Audit trail viewed",
  "compliance_report.viewed": "Compliance report viewed",
};

const ACRONYM: Record<string, string> = { ssp: "SSP", ssp1: "SSP1", kit: "KIT", sar: "SAR", uk: "UK", fte: "FTE", csv: "CSV" };

/** Details whose own name doesn't say enough. */
const DETAIL_LABEL: Record<string, string> = { subjectEmail: "Person", requesterEmail: "Requested by" };

/** "coversFrom" and "leave_request" to "Covers from" and "Leave request". */
function words(code: string): string {
  const text = code
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_.]+/g, " ")
    .toLowerCase()
    .replace(/organization/g, "organisation")
    .split(" ")
    .map((w) => ACRONYM[w] ?? w)
    .join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function auditActionLabel(action: string): string {
  return ACTION_LABEL[action] ?? words(action);
}

export function auditResourceLabel(resource: string): string {
  return words(resource);
}

const DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?$/;
/** Record ids mean nothing to a reader; the CSV export has them. */
const isIdKey = (key: string) => /^ids?$|Ids?$|_ids?$/.test(key);

function value(v: unknown): string | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "number") return String(v);
  if (typeof v === "string") {
    if (DATE.test(v)) {
      const d = new Date(v);
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
      }
    }
    // Codes such as FULL_TIME or shift_type.created; anything else is as typed.
    return /^[A-Z0-9]+(_[A-Z0-9]+)+$|^[a-z]+(_[a-z]+)*\.[a-z_]+$/.test(v) ? words(v) : v;
  }
  if (Array.isArray(v)) {
    if (v.length === 0) return null;
    const parts = v.map((item) =>
      item && typeof item === "object" ? value((item as Record<string, unknown>).name) : value(item)
    );
    return parts.every((p) => p !== null) ? parts.join(", ") : `${v.length} item${v.length === 1 ? "" : "s"}`;
  }
  return null;
}

/** What happened, as label and value pairs. Empty details and ids are left out. */
export function auditDetails(metadata: Record<string, unknown> | null): Array<{ label: string; value: string }> {
  const out: Array<{ label: string; value: string }> = [];
  for (const [key, v] of Object.entries(metadata ?? {})) {
    if (isIdKey(key)) continue;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const inner = v as Record<string, unknown>;
      // { id, name } is a person or a place: show the name.
      if (typeof inner.name === "string" && Object.keys(inner).every((k) => k === "name" || isIdKey(k))) {
        out.push({ label: words(key), value: inner.name });
      } else if ("from" in inner && "to" in inner && Object.keys(inner).length === 2) {
        out.push({ label: words(key), value: `${value(inner.from) ?? "Not set"} to ${value(inner.to) ?? "not set"}` });
      } else {
        out.push(...auditDetails(inner));
      }
      continue;
    }
    const text = key === "report" && typeof v === "string" ? words(v.replace(/-/g, "_")) : value(v);
    if (text !== null) out.push({ label: DETAIL_LABEL[key] ?? words(key), value: text });
  }
  return out;
}
