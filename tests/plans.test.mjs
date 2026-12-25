import test from "node:test";
import assert from "node:assert/strict";

import {
  PLANS,
  checkAdvanceEligibility,
  isPlanId,
  planIncludes,
  planPriceInPaise,
} from "../src/lib/plans.ts";

test("prices match what the pricing page advertises", () => {
  assert.equal(PLANS.basic.price, 2999);
  assert.equal(PLANS.pro.price, 7999);
  assert.equal(PLANS.advance.price, 24999);
});

test("paise conversion is what Razorpay is charged", () => {
  assert.equal(planPriceInPaise("basic"), 299_900);
  assert.equal(planPriceInPaise("pro"), 799_900);
  assert.equal(planPriceInPaise("advance"), 2_499_900);
});

test("the label shown to the customer matches the price charged", () => {
  // A mismatch here means the page advertises one number and Razorpay takes
  // another, which is the kind of thing that ends in a chargeback.
  for (const id of ["basic", "pro", "advance"]) {
    const plan = PLANS[id];
    const digitsInLabel = plan.label.replace(/[^0-9]/g, "");
    assert.equal(digitsInLabel, String(plan.price), `${id} label vs price`);
  }
});

test("tiers get more expensive as they get more capable", () => {
  assert.ok(PLANS.basic.price < PLANS.pro.price);
  assert.ok(PLANS.pro.price < PLANS.advance.price);
});

test("isPlanId rejects anything a browser could invent", () => {
  assert.equal(isPlanId("basic"), true);
  assert.equal(isPlanId("advance"), true);
  assert.equal(isPlanId("free"), false);
  assert.equal(isPlanId("BASIC"), false);
  assert.equal(isPlanId(""), false);
  assert.equal(isPlanId(null), false);
  assert.equal(isPlanId(90000), false);
});

test("a ₹30,000 plan does not unlock ₹60,000 features", () => {
  // The whole point of the user's request: Basic gets Basic only.
  assert.equal(planIncludes("basic", "dashboard"), true);
  assert.equal(planIncludes("basic", "shiftHandover"), true);
  assert.equal(planIncludes("basic", "qualityDefects"), true);

  assert.equal(planIncludes("basic", "history"), false);
  assert.equal(planIncludes("basic", "reports"), false);
  assert.equal(planIncludes("basic", "inventoryAlerts"), false);
  assert.equal(planIncludes("basic", "aiInsights"), false);
});

test("a ₹60,000 plan gets Basic plus Pro, but not AI", () => {
  assert.equal(planIncludes("pro", "dashboard"), true);
  assert.equal(planIncludes("pro", "history"), true);
  assert.equal(planIncludes("pro", "reports"), true);
  assert.equal(planIncludes("pro", "inventoryAlerts"), true);

  assert.equal(planIncludes("pro", "aiInsights"), false);
  assert.equal(planIncludes("pro", "robotics"), false);
});

test("Advance gets everything", () => {
  for (const feature of PLANS.advance.entitlements) {
    assert.equal(planIncludes("advance", feature), true, feature);
  }
  assert.equal(planIncludes("advance", "aiInsights"), true);
});

test("no plan sells a feature that is not built", () => {
  // "robotics" was an entitlement with no code behind it, advertised in the
  // top tier. Anything listed here must have a page or a gate backing it.
  const BUILT = new Set([
    "dashboard", "csvUpload", "shareReport", "shiftHandover", "qualityDefects",
    "history", "reports", "charts", "inventoryAlerts", "aiInsights",
  ]);
  for (const id of ["basic", "pro", "advance"]) {
    for (const feature of PLANS[id].entitlements) {
      assert.ok(BUILT.has(feature), `${id} sells unbuilt feature: ${feature}`);
    }
  }
});

test("plans are strictly nested, so an upgrade never takes a feature away", () => {
  for (const feature of PLANS.basic.entitlements) {
    assert.equal(planIncludes("pro", feature), true, `pro lost ${feature}`);
  }
  for (const feature of PLANS.pro.entitlements) {
    assert.equal(planIncludes("advance", feature), true, `advance lost ${feature}`);
  }
});

test("no plan at all unlocks nothing", () => {
  assert.equal(planIncludes(null, "dashboard"), false);
  assert.equal(planIncludes(null, "aiInsights"), false);
});

test("Advance needs both three paid months and ninety days of history", () => {
  assert.equal(checkAdvanceEligibility(3, 90).eligible, true);
  assert.equal(checkAdvanceEligibility(6, 200).eligible, true);

  // Long-running free trial: plenty of data, never paid.
  const unpaid = checkAdvanceEligibility(0, 365);
  assert.equal(unpaid.eligible, false);
  assert.equal(unpaid.reasons.length, 1);
  assert.match(unpaid.reasons[0], /paid months/);

  // Paid up front, no data: cannot have "3 months of usage".
  const noData = checkAdvanceEligibility(3, 10);
  assert.equal(noData.eligible, false);
  assert.equal(noData.reasons.length, 1);
  assert.match(noData.reasons[0], /production history/);

  // Brand-new account fails both, and is told both.
  assert.equal(checkAdvanceEligibility(0, 0).reasons.length, 2);
});

test("eligibility boundaries are inclusive at exactly the requirement", () => {
  assert.equal(checkAdvanceEligibility(2, 90).eligible, false);
  assert.equal(checkAdvanceEligibility(3, 89).eligible, false);
  assert.equal(checkAdvanceEligibility(3, 90).eligible, true);
});

test("eligibility treats junk input as zero instead of letting it through", () => {
  // These are the shapes a hostile or broken client could send.
  for (const bad of [NaN, Infinity, -5, undefined, null]) {
    const result = checkAdvanceEligibility(bad, bad);
    assert.equal(result.eligible, false, String(bad));
    assert.equal(result.paidMonths, 0);
    assert.equal(result.historyDays, 0);
  }
});

test("fractional counts round down rather than up", () => {
  // 2.9 paid months is not 3 paid months.
  const result = checkAdvanceEligibility(2.9, 89.9);
  assert.equal(result.paidMonths, 2);
  assert.equal(result.historyDays, 89);
  assert.equal(result.eligible, false);
});

test("the message tells the customer the real numbers", () => {
  const { reasons } = checkAdvanceEligibility(1, 40);
  assert.match(reasons.join(" "), /You have 1 of 3/);
  assert.match(reasons.join(" "), /You have 40 of 90/);
});
