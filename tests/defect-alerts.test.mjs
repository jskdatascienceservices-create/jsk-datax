import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDefectAlerts,
  defectPct,
  DEFECT_CRITICAL_PCT,
  MIN_METERS_FOR_ALERT,
} from "../src/lib/defect-alerts.ts";

const row = (over = {}) => ({
  production_date: "2026-12-20",
  loom: "L-01",
  shift: "morning",
  meters: 500,
  defect_meters: 5,
  ...over,
});

test("a clean loom raises nothing", () => {
  assert.deepEqual(buildDefectAlerts([row({ defect_meters: 5 })]), []);
});

test("a loom just over the target is a warning, not a crisis", () => {
  const [a] = buildDefectAlerts([row({ defect_meters: 10 })]); // 2%
  assert.equal(a.severity, "warning");
  assert.equal(a.related_loom, "L-01");
  assert.equal(a.defectPct, 2);
});

test("a loom over the hard limit is critical and says to stop it", () => {
  const [a] = buildDefectAlerts([row({ defect_meters: 25 })]); // 5%
  assert.equal(a.severity, "critical");
  assert.match(a.recommended_action, /stop loom L-01/i);
});

test("exactly on the threshold does not alert — only above it", () => {
  assert.deepEqual(buildDefectAlerts([row({ meters: 1000, defect_meters: 15 })]), []); // exactly 1.5%
  assert.equal(buildDefectAlerts([row({ meters: 1000, defect_meters: 16 })]).length, 1);
});

test("a tiny run is ignored, because the percentage is noise", () => {
  // 2 defective metres out of 15 is 13%, and means nothing.
  assert.deepEqual(buildDefectAlerts([row({ meters: 15, defect_meters: 2 })]), []);
  assert.ok(MIN_METERS_FOR_ALERT > 15);
});

test("rows for the same loom and shift become one alert, not several", () => {
  const alerts = buildDefectAlerts([
    row({ meters: 300, defect_meters: 15 }),
    row({ meters: 300, defect_meters: 15 }),
  ]);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].meters, 600);
  assert.equal(alerts[0].defect_meters, 30);
});

test("the same loom on two shifts is two separate alerts", () => {
  const alerts = buildDefectAlerts([
    row({ shift: "morning", defect_meters: 25 }),
    row({ shift: "night", defect_meters: 25 }),
  ]);
  assert.equal(alerts.length, 2);
  assert.notEqual(alerts[0].alert_key, alerts[1].alert_key);
});

test("the key is stable, so re-running never raises a duplicate", () => {
  const once = buildDefectAlerts([row({ defect_meters: 25 })]);
  const twice = buildDefectAlerts([row({ defect_meters: 25 })]);
  assert.equal(once[0].alert_key, twice[0].alert_key);
  assert.equal(once[0].alert_key, "defect:2026-12-20:morning:L-01");
});

test("old history does not flood the list — a year of CSV raises only the recent week", () => {
  const rows = [];
  for (let d = 1; d <= 28; d++) {
    rows.push(row({ production_date: `2026-12-${String(d).padStart(2, "0")}`, defect_meters: 25 }));
  }
  const alerts = buildDefectAlerts(rows);
  assert.equal(alerts.length, 7, "only the newest 7 days of data should alert");
  assert.equal(alerts[0].production_date, "2026-12-28");
});

test("the window is measured from the newest data, not from today", () => {
  // Entering last week's shifts today must still raise their alerts.
  const alerts = buildDefectAlerts([
    row({ production_date: "2020-01-01", defect_meters: 25 }),
    row({ production_date: "2020-01-02", defect_meters: 25 }),
  ]);
  assert.equal(alerts.length, 2);
});

test("the worst loom is first so the top of the list is what to act on", () => {
  const alerts = buildDefectAlerts([
    row({ loom: "L-01", defect_meters: 10 }), // 2%, warning
    row({ loom: "L-02", defect_meters: 40 }), // 8%, critical
  ]);
  assert.equal(alerts[0].related_loom, "L-02");
  assert.equal(alerts[0].severity, "critical");
});

test("rows with no loom or no date are skipped rather than crashing", () => {
  const alerts = buildDefectAlerts([
    row({ loom: "", defect_meters: 25 }),
    row({ production_date: "", defect_meters: 25 }),
    row({ loom: "L-09", defect_meters: 25 }),
  ]);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].related_loom, "L-09");
});

test("no production means no alerts and no exception", () => {
  assert.deepEqual(buildDefectAlerts([]), []);
});

test("zero metres never divides by zero", () => {
  assert.equal(defectPct(0, 5), 0);
  assert.deepEqual(buildDefectAlerts([row({ meters: 0, defect_meters: 5 })]), []);
});

test("the message names the loom, the shift and both numbers", () => {
  const [a] = buildDefectAlerts([row({ defect_meters: 25 })]);
  assert.match(a.message, /Morning shift/);
  assert.match(a.message, /loom L-01/);
  assert.match(a.message, /500 m/);
  assert.match(a.message, /25 m/);
  assert.match(a.message, new RegExp(`${DEFECT_CRITICAL_PCT}%`));
});
