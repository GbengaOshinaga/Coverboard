import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fitNoteDueLabel,
  selectOverdueFitNotes,
  isSicknessLeaveType,
  type SicknessLeaveRow,
} from "./fit-note-alerts";

const NOW = new Date("2026-05-31T12:00:00Z");
const MS_PER_DAY = 24 * 60 * 60 * 1000;
function daysAgo(n: number): Date {
  return new Date(NOW.getTime() - n * MS_PER_DAY);
}
function daysAhead(n: number): Date {
  return new Date(NOW.getTime() + n * MS_PER_DAY);
}

function leave(
  overrides: Partial<SicknessLeaveRow> = {}
): SicknessLeaveRow {
  return {
    id: "lr_1",
    startDate: daysAgo(10),
    endDate: daysAhead(5),
    status: "APPROVED",
    evidenceProvided: false,
    user: { id: "u_1", name: "Alice", email: "alice@example.com" },
    leaveType: { name: "Statutory Sick Pay (SSP)" },
    ...overrides,
  };
}

// ---------- isSicknessLeaveType ----------

test("recognises SSP leave types", () => {
  assert.equal(isSicknessLeaveType("Statutory Sick Pay (SSP)"), true);
  assert.equal(isSicknessLeaveType("SSP"), true);
});

test("recognises Sick leave naming variants", () => {
  assert.equal(isSicknessLeaveType("Sick leave"), true);
  assert.equal(isSicknessLeaveType("Sickness Absence"), true);
});

test("does not match unrelated leave types", () => {
  assert.equal(isSicknessLeaveType("Annual Leave"), false);
  assert.equal(isSicknessLeaveType("Maternity Leave"), false);
  assert.equal(isSicknessLeaveType("Compassionate"), false);
});

// ---------- selectOverdueFitNotes: positive cases ----------

test("flags an active SSP leave at day 8 with no evidence", () => {
  const out = selectOverdueFitNotes([leave({ startDate: daysAgo(8) })], NOW);
  assert.equal(out.length, 1);
  assert.equal(out[0]!.daysElapsed, 8);
});

test("includes leaves that ended in the last 90 days (still worth chasing)", () => {
  const out = selectOverdueFitNotes(
    [
      leave({
        startDate: daysAgo(15),
        endDate: daysAgo(3), // ended 3 days ago
      }),
    ],
    NOW
  );
  assert.equal(out.length, 1);
});

// ---------- selectOverdueFitNotes: filter rules ----------

test("ignores leaves where evidence was provided", () => {
  const out = selectOverdueFitNotes(
    [leave({ evidenceProvided: true })],
    NOW
  );
  assert.equal(out.length, 0);
});

test("ignores PENDING and REJECTED leaves (admin owes nothing yet)", () => {
  const pending = selectOverdueFitNotes(
    [leave({ status: "PENDING" })],
    NOW
  );
  const rejected = selectOverdueFitNotes(
    [leave({ status: "REJECTED" })],
    NOW
  );
  assert.equal(pending.length, 0);
  assert.equal(rejected.length, 0);
});

test("ignores non-sickness leave types even if long-running with no evidence", () => {
  const annual = selectOverdueFitNotes(
    [
      leave({
        leaveType: { name: "Annual Leave" },
        startDate: daysAgo(20),
      }),
    ],
    NOW
  );
  assert.equal(annual.length, 0);
});

test("ignores leaves under the 7-day fit-note threshold", () => {
  // Day 7 exactly — still within self-certification, no fit note required yet.
  const day7 = selectOverdueFitNotes(
    [leave({ startDate: daysAgo(7) })],
    NOW
  );
  assert.equal(day7.length, 0);
  // Day 3 — clearly not overdue.
  const day3 = selectOverdueFitNotes(
    [leave({ startDate: daysAgo(3) })],
    NOW
  );
  assert.equal(day3.length, 0);
});

test("ignores a short absence once it's more than 7 days in the past", () => {
  // Marcus: off 21–22 Sept, self-certified; checked weeks later. It was
  // flagged because only the start date was compared with today.
  const twoDays = selectOverdueFitNotes(
    [leave({ startDate: daysAgo(29), endDate: daysAgo(28) })],
    NOW
  );
  assert.equal(twoDays.length, 0);
  // Exactly 7 days: still self-certified.
  const sevenDays = selectOverdueFitNotes(
    [leave({ startDate: daysAgo(20), endDate: daysAgo(14) })],
    NOW
  );
  assert.equal(sevenDays.length, 0);
  // 8 days: day 8 needs a fit note.
  const eightDays = selectOverdueFitNotes(
    [leave({ startDate: daysAgo(20), endDate: daysAgo(13) })],
    NOW
  );
  assert.equal(eightDays.length, 1);
});

test("includes a September absence that ended weeks ago", () => {
  // Frank: off 14–28 Sept, fit note due from 21 Sept, none recorded; checked
  // on 4 Oct. It used to drop off after 7 days.
  const out = selectOverdueFitNotes(
    [
      leave({
        startDate: daysAgo(20),
        endDate: daysAgo(10),
      }),
    ],
    NOW
  );
  assert.equal(out.length, 1);
});

test("ignores leaves that ended more than 90 days ago", () => {
  const longGone = selectOverdueFitNotes(
    [
      leave({
        startDate: daysAgo(120),
        endDate: daysAgo(100),
      }),
    ],
    NOW
  );
  assert.equal(longGone.length, 0);
});

// ---------- selectOverdueFitNotes: aggregation ----------

test("returns multiple overdue leaves in input order", () => {
  const out = selectOverdueFitNotes(
    [
      leave({
        id: "lr_a",
        startDate: daysAgo(10),
        user: { id: "u_a", name: "Alice", email: "a@x" },
      }),
      leave({
        id: "lr_b",
        startDate: daysAgo(8),
        user: { id: "u_b", name: "Bob", email: "b@x" },
      }),
      // This one is fine — annual leave is not sickness.
      leave({
        id: "lr_c",
        leaveType: { name: "Annual Leave" },
        startDate: daysAgo(20),
        user: { id: "u_c", name: "Carol", email: "c@x" },
      }),
    ],
    NOW
  );
  assert.equal(out.length, 2);
  assert.equal(out[0]!.userName, "Alice");
  assert.equal(out[1]!.userName, "Bob");
});

// ---------- selectOverdueFitNotes: payload shape ----------

test("output carries the leave + user fields needed to render the email", () => {
  const out = selectOverdueFitNotes(
    [
      leave({
        id: "lr_99",
        startDate: daysAgo(10),
        endDate: daysAhead(3),
        leaveType: { name: "Statutory Sick Pay (SSP)" },
        user: {
          id: "u_99",
          name: "Casey",
          email: "casey@example.com",
        },
      }),
    ],
    NOW
  );
  assert.equal(out.length, 1);
  const first = out[0]!;
  assert.equal(first.leaveId, "lr_99");
  assert.equal(first.userId, "u_99");
  assert.equal(first.userName, "Casey");
  assert.equal(first.userEmail, "casey@example.com");
  assert.equal(first.leaveTypeName, "Statutory Sick Pay (SSP)");
  assert.equal(first.daysElapsed, 10);
});

test("an absence that's over counts its own days and says it ended", () => {
  // Frank: off Mon 14 – Fri 25 Sept, checked on 5 Oct. Not "day 22".
  const now = new Date("2026-10-05T09:00:00Z");
  const [frank] = selectOverdueFitNotes(
    [leave({ startDate: new Date("2026-09-14T00:00:00Z"), endDate: new Date("2026-09-25T00:00:00Z") })],
    now
  );
  assert.equal(frank.ended, true);
  assert.equal(frank.daysOff, 12);
  assert.equal(fitNoteDueLabel(frank), "Off 14 Sept–25 Sept · 12 days including weekends · back at work");
});

test("an absence still going counts to today", () => {
  const now = new Date("2026-10-05T09:00:00Z");
  const [amy] = selectOverdueFitNotes(
    [leave({ startDate: new Date("2026-09-25T00:00:00Z"), endDate: new Date("2026-10-20T00:00:00Z") })],
    now
  );
  assert.equal(amy.ended, false);
  assert.equal(amy.daysOff, 11);
  assert.equal(fitNoteDueLabel(amy), "Off since 25 Sept · day 11");
});
