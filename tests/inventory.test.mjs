// Run with Node 22.18+ or Node 24: node --test tests/inventory.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { getInventoryStock } from "../src/lib/inventory.ts";
import { fetchDashboardData } from "../src/lib/supabase/dashboard.ts";

function stockOf(quantity, daily_usage) {
  return getInventoryStock({ quantity, daily_usage });
}

test("stock thresholds match the labels shown beside each item", () => {
  assert.equal(stockOf(100, 2).status, "healthy"); // 50 days
  assert.equal(stockOf(16, 2).status, "healthy"); // 8 days, just above the low cutoff
  assert.equal(stockOf(14, 2).status, "low"); // exactly 7 days is still low
  assert.equal(stockOf(8, 2).status, "low"); // 4 days
  assert.equal(stockOf(6, 2).status, "critical"); // exactly 3 days is critical
  assert.equal(stockOf(1, 2).status, "critical"); // half a day
  assert.equal(stockOf(0, 2).status, "out");
  assert.equal(stockOf(0, 2).label, "Out of stock");
});

test("a part-day of stock is never rounded up to a full day", () => {
  // Flooring 0.5 to "0 days left" and flooring 3.9 to "3" both misstate real stock.
  assert.equal(stockOf(1, 2).daysLabel, "Less than 1 day");
  assert.equal(stockOf(1, 2).daysRemaining, 0.5);
  assert.equal(stockOf(7.8, 2).daysLabel, "3.9 days");
  assert.equal(stockOf(2, 2).daysLabel, "1 day");
});

test("zero daily usage asks for input instead of implying unlimited stock", () => {
  const stock = stockOf(50, 0);
  assert.equal(stock.status, "untracked");
  assert.equal(stock.daysRemaining, null);
  assert.equal(stock.daysLabel, "—");
  assert.equal(stock.label, "Set daily usage");
  // The previous dashboard divided by max(usage, 1), reporting a false "50 days left".
});

test("unusable numbers are flagged rather than displayed as a stock estimate", () => {
  for (const [quantity, usage] of [[-5, 2], [10, -1], [Number.NaN, 2], [10, Number.POSITIVE_INFINITY]]) {
    const stock = stockOf(quantity, usage);
    assert.equal(stock.status, "invalid", `${quantity}/${usage} should be flagged`);
    assert.equal(stock.daysLabel, "—");
  }
});

test("a failed inventory read is reported separately from an empty inventory", async () => {
  const client = {
    from(table) {
      return {
        select() { return this; },
        eq() { return this; },
        order() { return this; },
        async range() {
          if (table === "inventory") return { data: null, error: { message: "permission denied for table inventory" } };
          return { data: [], error: null };
        },
      };
    },
  };
  const failed = await fetchDashboardData(client, "company-a", 15);
  assert.match(failed.inventoryError, /permission denied/);
  assert.deepEqual(failed.inventory, []);

  const working = {
    from() {
      return {
        select() { return this; },
        eq() { return this; },
        order() { return this; },
        async range() { return { data: [], error: null }; },
      };
    },
  };
  const empty = await fetchDashboardData(working, "company-a", 15);
  assert.equal(empty.inventoryError, null, "An empty table is not an error");
});

test("inventory saved in Setup reaches the dashboard with usable numbers", async () => {
  const saved = [
    { id: "i-1", company_id: "company-a", name: "Cotton Yarn 40s", quantity: "120.5", daily_usage: "10", unit: "kg" },
    { id: "i-2", company_id: "company-a", name: "Loom Oil", quantity: "4", daily_usage: "2", unit: "litres" },
    { id: "i-3", company_id: "company-b", name: "Other mill stock", quantity: "99", daily_usage: "1", unit: "kg" },
  ];
  const client = {
    from(table) {
      let companyId;
      return {
        select() { return this; },
        eq(_column, value) { companyId = value; return this; },
        order() { return this; },
        async range(from, to) {
          if (table !== "inventory") return { data: [], error: null };
          return { data: saved.filter((row) => row.company_id === companyId).slice(from, to + 1), error: null };
        },
      };
    },
  };

  const data = await fetchDashboardData(client, "company-a", 15);
  assert.deepEqual(data.inventory.map((row) => row.name), ["Cotton Yarn 40s", "Loom Oil"]);
  assert.equal(data.inventoryError, null);
  assert.equal(getInventoryStock(data.inventory[0]).status, "healthy");
  assert.equal(getInventoryStock(data.inventory[1]).status, "critical", "4 litres at 2/day is 2 days of stock");
  assert.equal(data.inventory[0].quantity, 120.5, "Numeric strings must be converted before arithmetic");
});
