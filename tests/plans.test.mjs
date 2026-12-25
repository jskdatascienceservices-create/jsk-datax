import test from "node:test";
import assert from "node:assert/strict";

import {
  PLANS,
  PLAN_IDS,
  isPlanId,
  planIncludes,
  planPriceInPaise,
} from "../src/lib/plans.ts";

test("prices match what the pricing page advertises", () => {
  assert.equal(PLANS.basic.price, 2999);
  assert.equal(PLANS.pro.price, 7999);
});

test("paise conversion is what Razorpay is charged", () => {
  assert.equal(planPriceInPaise("basic"), 299_900);
  assert.equal(planPriceInPaise("pro"), 799_900);
});

test("the label shown to the customer matches the price charged", () => {
  // A mismatch here means the page advertises one number and Razorpay takes
  // another, which is the kind of thing that ends in a chargeback.
  for (const id of PLAN_IDS) {
    const plan = PLANS[id];
    const digitsInLabel = plan.label.replace(/[^0-9]/g, "");
    assert.equal(digitsInLabel, String(plan.price), `${id} label vs price`);
  }
});

test("tiers get more expensive as they get more capable", () => {
  assert.ok(PLANS.basic.price < PLANS.pro.price);
});

test("there are exactly two plans on sale", () => {
  // The third tier was dropped until there is real usage to price it against.
  assert.deepEqual(PLAN_IDS, ["basic", "pro"]);
  assert.deepEqual(Object.keys(PLANS).sort(), ["basic", "pro"]);
});

test("isPlanId rejects anything a browser could invent", () => {
  assert.equal(isPlanId("basic"), true);
  assert.equal(isPlanId("pro"), true);
  // The retired tier must not be purchasable by posting its old name.
  assert.equal(isPlanId("advance"), false);
  assert.equal(isPlanId("free"), false);
  assert.equal(isPlanId("BASIC"), false);
  assert.equal(isPlanId(""), false);
  assert.equal(isPlanId(null), false);
  assert.equal(isPlanId(7999), false);
});

test("a ₹2,999 plan does not unlock ₹7,999 features", () => {
  assert.equal(planIncludes("basic", "dashboard"), true);
  assert.equal(planIncludes("basic", "csvUpload"), true);
  assert.equal(planIncludes("basic", "shareReport"), true);
  assert.equal(planIncludes("basic", "shiftHandover"), true);
  assert.equal(planIncludes("basic", "qualityDefects"), true);

  assert.equal(planIncludes("basic", "history"), false);
  assert.equal(planIncludes("basic", "reports"), false);
  assert.equal(planIncludes("basic", "inventoryAlerts"), false);
  assert.equal(planIncludes("basic", "aiInsights"), false);
});

test("Pro gets everything, including the forecasting the old top tier had", () => {
  for (const feature of PLANS.pro.entitlements) {
    assert.equal(planIncludes("pro", feature), true, feature);
  }
  assert.equal(planIncludes("pro", "history"), true);
  assert.equal(planIncludes("pro", "reports"), true);
  assert.equal(planIncludes("pro", "inventoryAlerts"), true);
  // This moved down from Advance rather than being lost with it.
  assert.equal(planIncludes("pro", "aiInsights"), true);
});

test("no plan sells a feature that is not built", () => {
  // "robotics" was once an entitlement with no code behind it, advertised in
  // the top tier. Anything listed here must have a page or a gate backing it.
  const BUILT = new Set([
    "dashboard", "csvUpload", "shareReport", "shiftHandover", "qualityDefects",
    "history", "reports", "charts", "inventoryAlerts", "aiInsights",
  ]);
  for (const id of PLAN_IDS) {
    for (const feature of PLANS[id].entitlements) {
      assert.ok(BUILT.has(feature), `${id} sells unbuilt feature: ${feature}`);
    }
  }
});

test("plans are strictly nested, so an upgrade never takes a feature away", () => {
  for (const feature of PLANS.basic.entitlements) {
    assert.equal(planIncludes("pro", feature), true, `pro lost ${feature}`);
  }
});

test("no plan at all unlocks nothing", () => {
  assert.equal(planIncludes(null, "dashboard"), false);
  assert.equal(planIncludes(null, "aiInsights"), false);
});

test("a subscription row left on the retired tier denies rather than crashes", () => {
  // Rows written before the third tier was dropped still say "advance".
  // Indexing PLANS blind would throw and take down whichever page asked.
  assert.doesNotThrow(() => planIncludes("advance", "dashboard"));
  assert.equal(planIncludes("advance", "dashboard"), false);
  assert.equal(planIncludes("advance", "aiInsights"), false);
  assert.equal(planIncludes("nonsense", "dashboard"), false);
});
