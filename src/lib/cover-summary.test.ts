import { test } from "node:test";
import assert from "node:assert/strict";
import { coverSummary, type CoverSummaryRow } from "./cover-summary";

const row = (r: Partial<CoverSummaryRow> = {}): CoverSummaryRow => ({
  coverNotRequired: false,
  ok: true,
  notSetUp: false,
  withoutPattern: 0,
  shifts: [{ available: 2, required: 2 }],
  ...r,
});
const nightShort = { ok: false, shifts: [{ available: 3, required: 2 }, { available: 0, required: 2 }] };

test("a partly set-up location may be short, and says why to managers only", () => {
  const rows = [row({ ...nightShort, withoutPattern: 8 }), row()];
  assert.equal(coverSummary(rows, true), "1 location may be short: 8 people have no working pattern.");
  assert.equal(coverSummary(rows, false), "1 location may be short.");
});

test("it's below minimum when patterns can't explain the gap", () => {
  assert.equal(coverSummary([row(nightShort)], true), "1 location below minimum cover.");
  // Short by 2 with one person unaccounted for: short either way.
  assert.equal(coverSummary([row({ ...nightShort, withoutPattern: 1 })], true), "1 location below minimum cover.");
});

test("certain and possible shortages are told apart", () => {
  assert.equal(
    coverSummary([row(nightShort), row({ ...nightShort, withoutPattern: 8 })], true),
    "1 location below minimum cover, and 1 more may be short: 8 people have no working pattern."
  );
});

test("the other states are unchanged", () => {
  assert.equal(coverSummary([row()], true), "All locations meeting minimum cover.");
  assert.equal(coverSummary([row({ coverNotRequired: true })], true), "None of your locations require cover today.");
  assert.equal(
    coverSummary([row({ ...nightShort, notSetUp: true, withoutPattern: 8 })], true),
    "1 location needs working patterns before cover can be checked."
  );
});
