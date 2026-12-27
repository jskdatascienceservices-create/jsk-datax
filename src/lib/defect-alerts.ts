/**
 * Turning production rows into defect alerts for a loom.
 *
 * The dashboard already colours a defect rate red; this raises it as something
 * a supervisor has to act on and close, with a note saying what the cause was.
 *
 * Framework-free and clock-free so it can be unit tested.
 */

/** Matches the dashboard's own colour thresholds, so one screen cannot say "watch" while another says nothing. */
export const DEFECT_WARNING_PCT = 1.5;
export const DEFECT_CRITICAL_PCT = 3;

/**
 * Below this, the percentage is noise: two bad metres out of fifteen is 13%
 * and means nothing. A full shift on one loom is several hundred metres.
 */
export const MIN_METERS_FOR_ALERT = 50;

/**
 * Only the most recent days of data raise alerts. Without this, uploading a
 * year of CSV history would raise thousands of alerts for shifts that ended
 * months ago and that nobody can do anything about.
 */
export const ALERT_WINDOW_DAYS = 7;

export type ProductionRow = {
  production_date: string;
  loom: string;
  shift: string;
  meters: number;
  defect_meters: number;
};

export type DefectAlert = {
  alert_key: string;
  alert_type: "quality";
  severity: "warning" | "critical";
  title: string;
  message: string;
  recommended_action: string;
  related_loom: string;
  /** Not stored; used to sort and to show the shift the alert came from. */
  production_date: string;
  shift: string;
  defectPct: number;
  meters: number;
  defect_meters: number;
};

export function defectPct(meters: number, defect: number): number {
  if (!(meters > 0)) return 0;
  return (defect / meters) * 100;
}

/** One line a mill owner can read on a phone. */
function shiftLabel(shift: string): string {
  if (!shift) return "";
  return shift.charAt(0).toUpperCase() + shift.slice(1).toLowerCase();
}

function severityFor(pct: number): "warning" | "critical" | null {
  if (pct > DEFECT_CRITICAL_PCT) return "critical";
  if (pct > DEFECT_WARNING_PCT) return "warning";
  return null;
}

function toDayNumber(date: string): number {
  const t = Date.parse(date);
  return Number.isNaN(t) ? NaN : Math.floor(t / 86_400_000);
}

/**
 * Alerts for every loom whose defect rate in a shift crossed the threshold.
 *
 * Grouped by date, shift and loom, so one bad shift on one loom is one alert
 * rather than one per row. The window is measured from the newest date present
 * in the data rather than from the clock, which is the same rule the dashboard
 * uses — a mill entering yesterday's shifts this morning still gets its alerts.
 */
export function buildDefectAlerts(
  rows: ProductionRow[],
  options: { windowDays?: number; minMeters?: number } = {},
): DefectAlert[] {
  const windowDays = options.windowDays ?? ALERT_WINDOW_DAYS;
  const minMeters = options.minMeters ?? MIN_METERS_FOR_ALERT;

  if (!rows.length) return [];

  const grouped = new Map<string, { date: string; shift: string; loom: string; meters: number; defect: number }>();
  for (const row of rows) {
    const loom = String(row.loom ?? "").trim();
    const date = String(row.production_date ?? "").trim();
    if (!loom || !date) continue;
    const shift = String(row.shift ?? "").trim();
    const key = `${date}|${shift}|${loom}`;
    const bucket = grouped.get(key) ?? { date, shift, loom, meters: 0, defect: 0 };
    bucket.meters += Number(row.meters) || 0;
    bucket.defect += Number(row.defect_meters) || 0;
    grouped.set(key, bucket);
  }

  // forEach rather than spreading the iterator: this project builds to ES5.
  const buckets: { date: string; shift: string; loom: string; meters: number; defect: number }[] = [];
  grouped.forEach((g) => buckets.push(g));

  const days = buckets.map((g) => toDayNumber(g.date)).filter((n) => !Number.isNaN(n));
  if (!days.length) return [];
  const newest = Math.max(...days);
  const cutoff = newest - (windowDays - 1);

  const alerts: DefectAlert[] = [];
  for (const g of buckets) {
    const day = toDayNumber(g.date);
    if (Number.isNaN(day) || day < cutoff) continue;
    if (g.meters < minMeters) continue;

    const pct = defectPct(g.meters, g.defect);
    const severity = severityFor(pct);
    if (!severity) continue;

    const label = shiftLabel(g.shift);
    const rounded = Math.round(pct * 10) / 10;

    alerts.push({
      // Stable, so the same bad shift is never raised twice and a resolved
      // alert stays resolved.
      alert_key: `defect:${g.date}:${g.shift}:${g.loom}`,
      alert_type: "quality",
      severity,
      title: `Loom ${g.loom} — ${rounded}% defects`,
      message:
        `${label ? label + " shift on " : ""}${g.date}: loom ${g.loom} produced ` +
        `${Math.round(g.meters)} m with ${Math.round(g.defect)} m defective (${rounded}%). ` +
        `${severity === "critical" ? `Above the ${DEFECT_CRITICAL_PCT}% limit.` : `Above the ${DEFECT_WARNING_PCT}% target.`}`,
      recommended_action:
        severity === "critical"
          ? `Stop loom ${g.loom} and inspect warp tension, shuttle and reed before the next shift. Log the cause in Quality.`
          : `Check loom ${g.loom} at the next changeover and log the defect type in Quality.`,
      related_loom: g.loom,
      production_date: g.date,
      shift: g.shift,
      defectPct: rounded,
      meters: Math.round(g.meters),
      defect_meters: Math.round(g.defect),
    });
  }

  // Worst first, then newest, so the top of the list is what to act on.
  return alerts.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "critical" ? -1 : 1;
    if (a.production_date !== b.production_date) return a.production_date < b.production_date ? 1 : -1;
    return b.defectPct - a.defectPct;
  });
}
