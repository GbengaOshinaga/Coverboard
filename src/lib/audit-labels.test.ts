import { test } from "node:test";
import assert from "node:assert/strict";
import { AUDIT_ACTIONS } from "./audit";
import { auditActionLabel, auditDetails, auditResourceLabel } from "./audit-labels";

test("no action or resource is shown as a code or with US spelling", () => {
  for (const a of AUDIT_ACTIONS) {
    assert.doesNotMatch(auditActionLabel(a), /[._]|organization/i, a);
    assert.doesNotMatch(auditResourceLabel(a.split(".")[0]), /[._]|organization/i, a);
  }
});

test("details read as label and value, without ids or empty fields", () => {
  assert.deepEqual(
    auditDetails({
      employee: { id: "abc", name: "Frank" },
      fitNoteId: "xyz",
      coversFrom: "2026-09-14T00:00:00.000Z",
      coverOverride: true,
      reason: null,
      changes: { employmentType: "ZERO_HOURS", sspDaysPaid: 3 },
      role: { from: "MEMBER", to: "ADMIN" },
    }),
    [
      { label: "Employee", value: "Frank" },
      { label: "Covers from", value: "14 Sept 2026" },
      { label: "Cover override", value: "Yes" },
      { label: "Employment type", value: "Zero hours" },
      { label: "SSP days paid", value: "3" },
      { label: "Role", value: "MEMBER to ADMIN" },
    ]
  );
  assert.deepEqual(auditDetails({ filters: { action: null, from: null } }), []);
  assert.deepEqual(auditDetails(null), []);
});
