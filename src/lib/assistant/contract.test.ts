import { test } from "node:test";
import assert from "node:assert/strict";
import {
  answerFromParts,
  askHref,
  bookLeaveHref,
  isAssistantAction,
  isAssistantSource,
  suggestedQuestionsFor,
  toolStepLabel,
  usageMonth,
} from "./contract";
import { assistantQuestionsForPlan, TRIAL_ASSISTANT_QUESTIONS } from "../plans";

const done = (name: string, output: unknown, id = name) => ({ type: `tool-${name}`, toolCallId: id, state: "output-available", output });

test("answerFromParts joins text and reads facts, sources and actions", () => {
  const view = answerFromParts([
    done("getLeaveBalance", { facts: [{ label: "Remaining", value: "7.0 days" }], note: "As of today", raw: 7 }),
    { type: "text", text: "Yes, 2 days." },
    done("citeSources", {
      sources: [
        { kind: "policy", number: "4.2", title: "Carrying over holiday" },
        { kind: "law", title: "GOV.UK: Holiday entitlement", url: "https://www.gov.uk/holiday-entitlement-rights" },
        { kind: "policy", number: "4.2", title: "Duplicate" },
      ],
    }),
    done("suggestActions", { actions: [{ type: "book-leave", label: "Book 2 days", startDate: "2026-12-28", endDate: "2026-12-29" }] }),
    { type: "text", text: "Book them soon." },
  ]);
  assert.equal(view.text, "Yes, 2 days.\n\nBook them soon.");
  assert.deepEqual(view.facts, [{ facts: [{ label: "Remaining", value: "7.0 days" }], note: "As of today" }]);
  assert.equal(view.sources.length, 2, "duplicate policy section dropped");
  assert.equal(view.actions[0].type, "book-leave");
  assert.equal(view.unsure, false);
  assert.deepEqual(view.steps.map((s) => s.label), ["Checking your balance", "Adding sources", "Adding next steps"]);
});

test("answerFromParts skips malformed tool output instead of drawing it", () => {
  const view = answerFromParts([
    done("getLeaveBalance", { facts: [{ label: "Remaining", value: 7 }] }),
    done("citeSources", { sources: [{ kind: "law", title: "Made up", url: "https://example.com/law" }] }),
    done("suggestActions", { actions: [{ type: "open", label: "Off site", href: "https://evil.example" }, { type: "book-leave", label: "Bad date", startDate: "28/12/2026" }] }),
  ]);
  assert.equal(view.facts.length, 0);
  assert.equal(view.sources.length, 0, "only GOV.UK links are shown");
  assert.equal(view.actions.length, 0);
});

test("answerFromParts shows running and failed steps and doesn't read their output", () => {
  const view = answerFromParts([
    { type: "tool-getLeaveBalance", toolCallId: "a", state: "input-available" },
    { type: "tool-calculateSsp", toolCallId: "b", state: "output-error" },
    { type: "dynamic-tool", toolName: "lookupThing", toolCallId: "c", state: "output-available", output: { facts: [{ label: "A", value: "B" }] } },
  ]);
  assert.deepEqual(view.steps.map((s) => s.state), ["running", "error", "done"]);
  assert.equal(view.steps[2].label, "Lookup thing");
  assert.equal(view.facts.length, 1, "dynamic tools can return facts too");
});

test("cannotAnswer marks the answer unsure and always offers Ask HR", () => {
  const view = answerFromParts([{ type: "text", text: "I'm not sure." }, done("cannotAnswer", { recorded: true })]);
  assert.equal(view.unsure, true);
  assert.deepEqual(view.actions, [{ type: "ask-hr" }]);
});

test("tool titles win over the label list", () => {
  assert.equal(toolStepLabel("getLeaveBalance", "Checking Priya's balance"), "Checking Priya's balance");
  assert.equal(toolStepLabel("getLeaveBalance"), "Checking your balance");
});

test("bookLeaveHref fills the request form and askHref encodes the question", () => {
  assert.equal(
    bookLeaveHref({ type: "book-leave", label: "Book", leaveTypeId: "lt1", startDate: "2026-12-28", endDate: "2026-12-29" }),
    "/requests/new?from=assistant&leaveType=lt1&start=2026-12-28&end=2026-12-29"
  );
  assert.equal(askHref("Can I carry over?"), "/my-time-off?ask=Can%20I%20carry%20over%3F");
});

test("sources and actions are checked", () => {
  assert.equal(isAssistantSource({ kind: "law", title: "x", url: "https://www.gov.uk/statutory-sick-pay" }), true);
  assert.equal(isAssistantSource({ kind: "law", title: "x", url: "http://www.gov.uk/statutory-sick-pay" }), false);
  assert.equal(isAssistantAction({ type: "open", label: "Calendar", href: "/calendar" }), true);
  assert.equal(isAssistantAction({ type: "open", label: "Sneaky", href: "//evil.example" }), false);
});

test("suggested questions follow the sickness and team settings", () => {
  const staff = suggestedQuestionsFor({ sicknessAllowed: false, canAskAboutTeam: false }).map((q) => q.id);
  assert.ok(!staff.includes("sick") && !staff.includes("team"));
  const manager = suggestedQuestionsFor({ sicknessAllowed: true, canAskAboutTeam: true }).map((q) => q.id);
  assert.ok(manager.includes("sick") && manager.includes("team"));
});

test("usage is counted per UTC month and each plan has a limit", () => {
  assert.equal(usageMonth(new Date("2026-11-30T23:59:59Z")), "2026-11");
  assert.equal(usageMonth(new Date("2026-12-01T00:00:00Z")), "2026-12");
  assert.equal(assistantQuestionsForPlan("FREE"), 0);
  assert.equal(assistantQuestionsForPlan("LOCKED"), 0);
  assert.equal(assistantQuestionsForPlan("TRIAL"), TRIAL_ASSISTANT_QUESTIONS);
  for (const p of ["STARTER", "GROWTH", "SCALE", "PRO"] as const) assert.ok(assistantQuestionsForPlan(p) > 0, p);
});
