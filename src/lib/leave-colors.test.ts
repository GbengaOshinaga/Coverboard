import { test } from "node:test";
import assert from "node:assert/strict";
import { LEAVE_COLOR, SICK_COLOR, leaveColorKey, leaveTypeColor } from "./leave-colors";
import { AWAY_LEAVE_TYPE } from "./leave-privacy";
import { COUNTRY_POLICIES, BASE_LEAVE_TYPES } from "./country-policies";

test("every built-in leave type is the leave colour, or the sick colour for sickness", () => {
  const builtIn = [
    ...BASE_LEAVE_TYPES,
    ...COUNTRY_POLICIES.flatMap((p) => p.leaveRules.map((r) => ({ name: r.leaveType, color: r.color }))),
  ];
  for (const t of builtIn) {
    assert.equal(leaveTypeColor(t), /SSP|Sick/i.test(t.name) ? SICK_COLOR : LEAVE_COLOR, `${t.name} ${t.color}`);
  }
});

test("a colour an admin picked is kept, and colleagues stay neutral", () => {
  assert.equal(leaveTypeColor({ name: "Study leave", color: "#abcdef" }), "#abcdef");
  assert.equal(leaveTypeColor(AWAY_LEAVE_TYPE), AWAY_LEAVE_TYPE.color);
});

test("the calendar key matches what's drawn", () => {
  const key = leaveColorKey([
    { name: "Unpaid Parental Leave", color: "#3b82f6" },
    { name: "Study leave", color: "#abcdef" },
    { name: "Study leave", color: "#abcdef" },
    AWAY_LEAVE_TYPE,
  ]);
  assert.deepEqual(key.map((k) => k.label), ["On leave", "Sick", "Study leave"]);
});
