// Run with Node 22.18+ or Node 24: node --test tests/dashboard.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fetchDashboardData,
  summarizeDashboardProduction,
} from "../src/lib/supabase/dashboard.ts";

function setupEntry(overrides = {}) {
  return {
    id: "setup-1",
    company_id: "company-a",
    production_date: "2026-12-15",
    loom_number: "L-01",
    shift: "morning",
    target_production: 600,
    actual_production: 540,
    defect_meters: 6,
    price_per_metre: 20,
    revenue: 10800,
    ...overrides,
  };
}

function csvEntry(overrides = {}) {
  return {
    id: "csv-1",
    company_id: "company-a",
    production_date: "2026-12-14",
    loom: "L-02",
    shift: "night",
    meters: 300,
    defect_meters: 3,
    ...overrides,
  };
}

function database(tables = {}, failures = {}) {
  const calls = [];
  const client = {
    from(table) {
      let companyId;
      let sortColumn;
      return {
        select(columns) {
          assert.equal(columns, "*");
          return this;
        },
        eq(column, value) {
          assert.equal(column, "company_id");
          companyId = value;
          return this;
        },
        order(column, options) {
          assert.deepEqual(options, { ascending: true });
          sortColumn = column;
          return this;
        },
        async range(from, to) {
          assert.ok(companyId, "Every query must include a company filter");
          assert.equal(sortColumn, "id", "Pagination must have stable ordering");
          calls.push({ table, companyId, from, to });
          if (failures[table]) return { data: null, error: failures[table] };
          const rows = (tables[table] || [])
            .filter((row) => row.company_id === companyId)
            .sort((a, b) => a.id.localeCompare(b.id));
          return { data: rows.slice(from, to + 1), error: null };
        },
      };
    },
  };
  return { client, calls };
}

test("Setup-only entries populate the dashboard without CSV or a loom lookup", async () => {
  const { client, calls } = database({ production_entries: [setupEntry()] });
  const data = await fetchDashboardData(client, "company-a", 15);

  assert.equal(data.production.length, 1);
  assert.equal(data.production[0].loom, "L-01");
  assert.equal(data.production[0].source, "setup");
  assert.equal(data.production[0].production_date, "2026-12-15");
  assert.deepEqual(data.errors, []);
  assert.deepEqual(new Set(calls.map((call) => call.table)), new Set([
    "production", "production_entries", "inventory",
  ]));
  const totals = summarizeDashboardProduction(data.production);
  assert.equal(totals.meters, 540);
  assert.equal(totals.revenue, 10800, "Use the saved rate, not the company's default rate");
  assert.equal(totals.target, 600);
  assert.equal(totals.efficiency, 90);
  assert.equal(totals.avgPct, 6 / 540 * 100);
  assert.equal(totals.byShift.morning, 540);
});

test("CSV and Setup records remain visible together, including older dates", async () => {
  const { client } = database({
    production: [csvEntry()],
    production_entries: [setupEntry({ production_date: "2025-01-01" })],
  });
  const data = await fetchDashboardData(client, "company-a", 15);
  assert.equal(data.production.length, 2);
  assert.equal(data.production[0].source, "csv");
  assert.equal(data.production[1].production_date, "2025-01-01");
  const totals = summarizeDashboardProduction(data.production);
  assert.equal(totals.meters, 840);
  assert.equal(totals.revenue, 15300);
  assert.equal(totals.target, 1100);
  assert.equal(totals.byShift.night, 300);
  assert.equal(totals.byShift.morning, 540);
});

test("all tables are scoped to the selected company", async () => {
  const { client, calls } = database({
    production: [csvEntry({ company_id: "company-b" })],
    production_entries: [setupEntry(), setupEntry({ id: "other-entry", company_id: "company-b" })],
    inventory: [
      { id: "stock-a", company_id: "company-a", name: "Yarn", quantity: 60, daily_usage: 2, unit: "kg" },
      { id: "stock-b", company_id: "company-b", name: "Oil", quantity: 15, daily_usage: 1, unit: "litres" },
    ],
  });
  const data = await fetchDashboardData(client, "company-a", 15);
  assert.equal(data.production.length, 1);
  assert.deepEqual(data.inventory.map((row) => row.id), ["stock-a"]);
  assert.ok(calls.every((call) => call.companyId === "company-a"));
});

test("numeric strings are converted and zero revenue is preserved", async () => {
  const { client } = database({
    production_entries: [setupEntry({
      actual_production: "400.5",
      defect_meters: "2.5",
      target_production: "0",
      price_per_metre: "25",
      revenue: "0",
    })],
    inventory: [{ id: "stock", company_id: "company-a", name: "Oil", quantity: "20.5", daily_usage: "0.5", unit: "litres" }],
  });
  const data = await fetchDashboardData(client, "company-a", 15);
  const totals = summarizeDashboardProduction(data.production);
  assert.equal(totals.meters, 400.5);
  assert.equal(totals.defect, 2.5);
  assert.equal(totals.revenue, 0);
  assert.equal(totals.efficiency, null);
  assert.equal(data.inventory[0].quantity, 20.5);
  assert.equal(data.inventory[0].daily_usage, 0.5);
});

test("pagination reads more than the default Supabase row limit", async () => {
  const entries = Array.from({ length: 1001 }, (_, i) => setupEntry({ id: `entry-${String(i).padStart(4, "0")}` }));
  const { client, calls } = database({ production_entries: entries });
  const data = await fetchDashboardData(client, "company-a", 15);
  assert.equal(data.production.length, 1001);
  assert.deepEqual(calls.filter((call) => call.table === "production_entries").map((call) => [call.from, call.to]), [
    [0, 499], [500, 999], [1000, 1499],
  ]);
});

test("database errors are visible without discarding other successful sources", async () => {
  const { client } = database(
    { production_entries: [setupEntry()] },
    { production: { message: "relation production does not exist" }, inventory: { message: "permission denied" } },
  );
  const data = await fetchDashboardData(client, "company-a", 15);
  assert.equal(data.production.length, 1);
  assert.equal(data.errors.length, 2);
  assert.match(data.errors[0], /CSV production.*relation production does not exist/);
  assert.match(data.errors[1], /Inventory.*permission denied/);
});

test("a Setup read error is not reported as a successful empty result", async () => {
  const { client } = database({ production: [csvEntry()] }, { production_entries: { message: "Could not find production_entries in the schema cache" } });
  const data = await fetchDashboardData(client, "company-a", 15);
  assert.equal(data.production.length, 1);
  assert.match(data.errors[0], /Setup production.*schema cache/);
});

test("refresh reads newly saved entries instead of reusing the initial result", async () => {
  const entries = [setupEntry()];
  const { client } = database({ production_entries: entries });
  const before = await fetchDashboardData(client, "company-a", 15);
  entries.push(setupEntry({ id: "setup-2", shift: "night" }));
  const after = await fetchDashboardData(client, "company-a", 15);
  assert.equal(before.production.length, 1);
  assert.equal(after.production.length, 2);
  assert.equal(summarizeDashboardProduction(after.production).revenue, 21600);
});

test("distinct records sharing loom, date, and shift are not silently dropped", async () => {
  const { client } = database({
    production: [csvEntry({ id: "same-id", production_date: "2026-12-15", loom: "L-01", shift: "morning" })],
    production_entries: [setupEntry({ id: "same-id" }), setupEntry({ id: "another-record" })],
  });
  const data = await fetchDashboardData(client, "company-a", 15);
  assert.equal(data.production.length, 3);
  assert.equal(new Set(data.production.map((row) => `${row.source}-${row.id}`)).size, 3);
});

test("empty results stay finite and do not invent an RLS diagnosis", async () => {
  const { client } = database();
  const data = await fetchDashboardData(client, "company-a", 15);
  assert.deepEqual(data.errors, []);
  const totals = summarizeDashboardProduction(data.production);
  assert.equal(totals.meters, 0);
  assert.equal(totals.revenue, 0);
  assert.equal(totals.avgPct, 0);
  assert.equal(totals.efficiency, null);
  await assert.rejects(fetchDashboardData(client, "", 15), /Select a company/);
});
