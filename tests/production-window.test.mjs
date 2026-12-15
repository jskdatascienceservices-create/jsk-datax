import test from "node:test";
import assert from "node:assert/strict";

import {
  filterToCurrentWindow,
  findCurrentWindow,
  formatShift,
  historySpanDays,
  isInWindow,
} from "../src/lib/production-window.ts";

const row = (production_date, shift, extra = {}) => ({ production_date, shift, ...extra });

test("empty data has no current window", () => {
  assert.equal(findCurrentWindow([]), null);
  assert.deepEqual(filterToCurrentWindow([], null), []);
});

test("tomorrow's entry moves the dashboard on, today's drops to history", () => {
  // The user's exact case: enter today, then enter tomorrow.
  const rows = [
    row("2026-03-10", "morning", { meters: 100 }),
    row("2026-03-11", "morning", { meters: 200 }),
  ];
  const window = findCurrentWindow(rows);
  assert.deepEqual(window, { date: "2026-03-11", shift: "morning" });

  const current = filterToCurrentWindow(rows, window);
  assert.equal(current.length, 1);
  assert.equal(current[0].meters, 200);
});

test("a new shift replaces the previous shift on the same day", () => {
  const rows = [
    row("2026-03-10", "morning", { meters: 100 }),
    row("2026-03-10", "afternoon", { meters: 150 }),
  ];
  const window = findCurrentWindow(rows);
  assert.deepEqual(window, { date: "2026-03-10", shift: "afternoon" });
  assert.deepEqual(filterToCurrentWindow(rows, window).map((r) => r.meters), [150]);
});

test("shifts order morning then afternoon then night, not alphabetically", () => {
  // Alphabetical order would wrongly pick "night" over "afternoon" only by luck,
  // and would pick "afternoon" over "morning" and "night".
  const rows = [row("2026-03-10", "night"), row("2026-03-10", "afternoon"), row("2026-03-10", "morning")];
  assert.equal(findCurrentWindow(rows).shift, "night");

  const noNight = [row("2026-03-10", "afternoon"), row("2026-03-10", "morning")];
  assert.equal(findCurrentWindow(noNight).shift, "afternoon");
});

test("a later date beats a later shift on an earlier date", () => {
  const rows = [
    row("2026-03-10", "night"),
    row("2026-03-11", "morning"),
  ];
  assert.deepEqual(findCurrentWindow(rows), { date: "2026-03-11", shift: "morning" });
});

test("the window is the newest date in the data, not today's clock date", () => {
  // A mill that has not entered anything for a week still sees its last shift
  // rather than a blank dashboard.
  const rows = [row("2020-01-01", "morning"), row("2020-01-02", "night")];
  assert.deepEqual(findCurrentWindow(rows), { date: "2020-01-02", shift: "night" });
  assert.equal(filterToCurrentWindow(rows, findCurrentWindow(rows)).length, 1);
});

test("every row of the current shift is kept, not just one", () => {
  const rows = [
    row("2026-03-11", "morning", { loom: "L1" }),
    row("2026-03-11", "morning", { loom: "L2" }),
    row("2026-03-11", "morning", { loom: "L3" }),
    row("2026-03-10", "night", { loom: "L1" }),
  ];
  const current = filterToCurrentWindow(rows, findCurrentWindow(rows));
  assert.deepEqual(current.map((r) => r.loom), ["L1", "L2", "L3"]);
});

test("timestamps and casing still match the same window", () => {
  const rows = [
    row("2026-03-11T06:00:00.000Z", "Morning"),
    row("2026-03-11", "  morning "),
  ];
  const window = findCurrentWindow(rows);
  assert.equal(window.date, "2026-03-11");
  assert.equal(filterToCurrentWindow(rows, window).length, 2);
});

test("unparseable dates are skipped instead of winning the window", () => {
  const rows = [
    row("not-a-date", "night"),
    row("2026-13-45", "night"),
    row("", "night"),
    row("2026-03-10", "morning"),
  ];
  assert.deepEqual(findCurrentWindow(rows), { date: "2026-03-10", shift: "morning" });
});

test("data with only bad dates yields no window and shows nothing", () => {
  const rows = [row("not-a-date", "night"), row("", "")];
  assert.equal(findCurrentWindow(rows), null);
  assert.deepEqual(filterToCurrentWindow(rows, null), []);
});

test("an unrecognized shift still works when it is all there is", () => {
  const rows = [row("2026-03-10", "general")];
  const window = findCurrentWindow(rows);
  assert.deepEqual(window, { date: "2026-03-10", shift: "general" });
  assert.equal(filterToCurrentWindow(rows, window).length, 1);
});

test("a known shift outranks an unrecognized one on the same day", () => {
  const rows = [row("2026-03-10", "general"), row("2026-03-10", "morning")];
  assert.equal(findCurrentWindow(rows).shift, "morning");
});

test("isInWindow needs both the date and the shift to match", () => {
  const window = { date: "2026-03-11", shift: "afternoon" };
  assert.equal(isInWindow(row("2026-03-11", "afternoon"), window), true);
  assert.equal(isInWindow(row("2026-03-11", "morning"), window), false);
  assert.equal(isInWindow(row("2026-03-10", "afternoon"), window), false);
  assert.equal(isInWindow(row("2026-03-11", "afternoon"), null), false);
});

test("history span counts calendar days inclusively", () => {
  assert.equal(historySpanDays([]), 0);
  assert.equal(historySpanDays([row("2026-03-10", "morning")]), 1);
  assert.equal(
    historySpanDays([row("2026-03-10", "morning"), row("2026-03-11", "morning")]),
    2,
  );
});

test("history span is what the 90-day Advance gate measures", () => {
  // 2026-01-01 .. 2026-03-31 inclusive is 90 days: exactly eligible.
  assert.equal(historySpanDays([{ production_date: "2026-01-01" }, { production_date: "2026-03-31" }]), 90);
  assert.equal(historySpanDays([{ production_date: "2026-01-02" }, { production_date: "2026-03-31" }]), 89);
});

test("history span uses the real oldest and newest, in any row order", () => {
  const rows = [
    { production_date: "2026-02-15" },
    { production_date: "2026-01-01" },
    { production_date: "2026-03-31" },
    { production_date: "2026-02-02" },
  ];
  assert.equal(historySpanDays(rows), 90);
});

test("history span ignores junk dates rather than inflating the span", () => {
  const rows = [
    { production_date: "1899-99-99" },
    { production_date: "2026-03-10" },
    { production_date: "2026-03-12" },
  ];
  assert.equal(historySpanDays(rows), 3);
  assert.equal(historySpanDays([{ production_date: "junk" }]), 0);
});

test("history span crosses a leap day correctly", () => {
  // 2024 is a leap year: Feb 28 -> Mar 1 is 3 inclusive days.
  assert.equal(historySpanDays([{ production_date: "2024-02-28" }, { production_date: "2024-03-01" }]), 3);
  // 2026 is not: Feb 28 -> Mar 1 is 2 inclusive days.
  assert.equal(historySpanDays([{ production_date: "2026-02-28" }, { production_date: "2026-03-01" }]), 2);
});

test("shift labels are readable", () => {
  assert.equal(formatShift("morning"), "Morning");
  assert.equal(formatShift("AFTERNOON"), "Afternoon");
  assert.equal(formatShift(" night "), "Night");
  assert.equal(formatShift("general"), "General");
  assert.equal(formatShift(""), "Unspecified");
});
