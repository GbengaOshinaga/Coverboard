import { test } from "node:test";
import assert from "node:assert/strict";
import { blockedReason } from "./access";
import { isAssistantMock, isAssistantReleased } from "./flag";

test("Ask Coverboard is off unless ASSISTANT_ENABLED is exactly 1", () => {
  assert.equal(isAssistantReleased({}), false);
  assert.equal(isAssistantReleased({ ASSISTANT_ENABLED: "0" }), false);
  assert.equal(isAssistantReleased({ ASSISTANT_ENABLED: "" }), false);
  assert.equal(isAssistantReleased({ ASSISTANT_ENABLED: "1", VERCEL_ENV: "production" }), true);
});

test("example answers turn it on locally, never on a deployed site", () => {
  assert.equal(isAssistantReleased({ ASSISTANT_MOCK: "1" }), true);
  assert.equal(isAssistantReleased({ ASSISTANT_MOCK: "1", VERCEL_ENV: "development" }), true);
  assert.equal(isAssistantReleased({ ASSISTANT_MOCK: "1", VERCEL_ENV: "preview" }), false);
  assert.equal(isAssistantMock({ ASSISTANT_MOCK: "1", ASSISTANT_ENABLED: "1", VERCEL_ENV: "preview" }), false);
  assert.equal(isAssistantReleased({ ASSISTANT_MOCK: "1", VERCEL_ENV: "production" }), false);
  assert.equal(isAssistantMock({ ASSISTANT_MOCK: "1", ASSISTANT_ENABLED: "1", VERCEL_ENV: "production" }), false);
});

test("Ask HR and feedback need the plan and the team's own switch", () => {
  assert.equal(blockedReason({ enabled: true, planIncluded: true }), null);
  assert.match(blockedReason({ enabled: false, planIncluded: true })!, /turn on/);
  assert.match(blockedReason({ enabled: true, planIncluded: false })!, /plan/);
});
