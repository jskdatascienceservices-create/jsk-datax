import test from "node:test";
import assert from "node:assert/strict";

import {
  GRACE_DAYS,
  WARN_DAYS,
  canPurchase,
  evaluateSubscription,
  subscriptionNotice,
} from "../src/lib/subscription-state.ts";

const NOW = new Date("2026-06-15T10:00:00.000Z");
const DAY = 86_400_000;

/** A subscription ending `days` from NOW (negative = already ended). */
const sub = (days, plan = "basic", status = "active") => ({
  plan,
  status,
  ends_at: new Date(NOW.getTime() + days * DAY).toISOString(),
});

test("no subscription means no access", () => {
  const s = evaluateSubscription(null, NOW);
  assert.equal(s.status, "none");
  assert.equal(s.hasAccess, false);
  assert.equal(s.plan, null);
  // Someone with no plan must still be able to buy one.
  assert.equal(s.canChangePlan, true);
});

test("a cancelled or expired row grants nothing", () => {
  for (const status of ["expired", "cancelled", "halted", ""]) {
    const s = evaluateSubscription(sub(20, "pro", status), NOW);
    assert.equal(s.hasAccess, false, status);
    assert.equal(s.status, "none", status);
  }
});

test("mid-term is active with no warning", () => {
  const s = evaluateSubscription(sub(20), NOW);
  assert.equal(s.status, "active");
  assert.equal(s.hasAccess, true);
  assert.equal(s.daysLeft, 20);
  assert.equal(subscriptionNotice(s), null);
});

test("the warning appears one day before, not a week", () => {
  // Two days out: silent.
  assert.equal(evaluateSubscription(sub(2), NOW).status, "active");
  // Inside the final day: warned.
  const s = evaluateSubscription(sub(0.5), NOW);
  assert.equal(s.status, "expiring");
  assert.equal(s.hasAccess, true);
  assert.match(subscriptionNotice(s), /expires tomorrow/);
});

test("exactly one day out is already the warning window", () => {
  assert.equal(evaluateSubscription(sub(WARN_DAYS), NOW).status, "expiring");
});

test("access continues through the grace period", () => {
  const s = evaluateSubscription(sub(-1), NOW);
  assert.equal(s.status, "grace");
  assert.equal(s.hasAccess, true, "a lapsed customer keeps working during grace");
  assert.equal(s.graceDaysLeft, GRACE_DAYS - 1);
  assert.match(subscriptionNotice(s), /expired/);
});

test("access stops once grace runs out", () => {
  const justInside = evaluateSubscription(sub(-GRACE_DAYS + 0.5), NOW);
  assert.equal(justInside.hasAccess, true);

  const justOutside = evaluateSubscription(sub(-GRACE_DAYS - 0.5), NOW);
  assert.equal(justOutside.status, "expired");
  assert.equal(justOutside.hasAccess, false);
  assert.match(subscriptionNotice(justOutside), /production history is safe/);
});

test("renewing the same plan is refused until the term actually ends", () => {
  const midTerm = evaluateSubscription(sub(20, "basic"), NOW);
  assert.equal(midTerm.canRenew, false);
  const refused = canPurchase(midTerm, "basic");
  assert.equal(refused.ok, false);
  assert.match(refused.reason, /has not expired yet/);
  assert.match(refused.reason, /20 days/);
});

test("renewing is allowed from the moment it expires", () => {
  for (const days of [-0.1, -1, -GRACE_DAYS - 10]) {
    const s = evaluateSubscription(sub(days, "basic"), NOW);
    assert.equal(s.canRenew, true, String(days));
    assert.equal(canPurchase(s, "basic").ok, true, String(days));
  }
});

test("a Basic customer can move to Pro without waiting for expiry", () => {
  // The case that matters: upgrading mid-term must not be blocked.
  const midTerm = evaluateSubscription(sub(20, "basic"), NOW);
  assert.equal(midTerm.canChangePlan, true);
  assert.equal(canPurchase(midTerm, "pro").ok, true);
});

test("a Pro customer can move down to Basic mid-term too", () => {
  const midTerm = evaluateSubscription(sub(20, "pro"), NOW);
  assert.equal(canPurchase(midTerm, "basic").ok, true);
  assert.equal(canPurchase(midTerm, "pro").ok, false);
});

test("someone with no plan can buy either", () => {
  const s = evaluateSubscription(null, NOW);
  assert.equal(canPurchase(s, "basic").ok, true);
  assert.equal(canPurchase(s, "pro").ok, true);
});

test("the refusal names the day count in singular when it is one", () => {
  const s = evaluateSubscription(sub(1, "pro"), NOW);
  const refused = canPurchase(s, "pro");
  assert.equal(refused.ok, false);
  assert.match(refused.reason, /1 day\./);
  assert.doesNotMatch(refused.reason, /1 days/);
});

test("a row with no end date is open-ended, not instantly dead", () => {
  // Losing access over a missing timestamp would punish a paying customer for
  // a data problem that is not theirs.
  const s = evaluateSubscription({ plan: "pro", status: "active", ends_at: null }, NOW);
  assert.equal(s.hasAccess, true);
  assert.equal(s.status, "active");
});

test("an unparseable end date is treated the same way, not as expired", () => {
  const s = evaluateSubscription({ plan: "pro", status: "active", ends_at: "not-a-date" }, NOW);
  assert.equal(s.hasAccess, true);
});

test("the notice is a plain sentence the mill owner can act on", () => {
  assert.equal(subscriptionNotice(evaluateSubscription(sub(20), NOW)), null);
  for (const days of [0.5, -1, -30]) {
    const text = subscriptionNotice(evaluateSubscription(sub(days), NOW));
    assert.ok(text && text.length > 10);
    assert.doesNotMatch(text, /undefined|NaN|null/);
  }
});
