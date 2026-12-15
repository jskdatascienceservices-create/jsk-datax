/**
 * Which saved entries the dashboard shows "now", and how much history a company has.
 *
 * The dashboard shows only the newest date + newest shift on that date. Everything
 * else stays in the database and is read by History; nothing is deleted or hidden.
 */

export type ShiftName = "morning" | "afternoon" | "night";

/** Chronological order within a working day, so "newest shift" is well defined. */
const SHIFT_ORDER: ShiftName[] = ["morning", "afternoon", "night"];

export type DatedRow = { production_date: string; shift: string };

function normalizeShift(shift: string): string {
  return shift.trim().toLowerCase();
}

/** Later shift wins. An unrecognized shift sorts before the known ones. */
function shiftRank(shift: string): number {
  return SHIFT_ORDER.indexOf(normalizeShift(shift) as ShiftName);
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export type CurrentWindow = { date: string; shift: string } | null;

/**
 * The newest date present, and the newest shift on that date.
 *
 * Uses the newest date in the data rather than today's clock date, so a mill that
 * has not entered anything today still sees its last real shift instead of a
 * blank dashboard. Future-dated entries are included: entering tomorrow's data
 * is exactly the case where the user expects the dashboard to move on.
 */
export function findCurrentWindow(rows: DatedRow[]): CurrentWindow {
  let best: { date: string; shift: string; rank: number } | null = null;
  for (const row of rows) {
    const date = String(row.production_date || "").slice(0, 10);
    if (!isValidDate(date)) continue;
    const shift = String(row.shift || "");
    const rank = shiftRank(shift);
    if (!best || date > best.date || (date === best.date && rank > best.rank)) {
      best = { date, shift, rank };
    }
  }
  return best ? { date: best.date, shift: best.shift } : null;
}

export function isInWindow(row: DatedRow, window: CurrentWindow): boolean {
  if (!window) return false;
  return (
    String(row.production_date || "").slice(0, 10) === window.date &&
    normalizeShift(String(row.shift || "")) === normalizeShift(window.shift)
  );
}

/** Rows for the newest date + shift only. */
export function filterToCurrentWindow<T extends DatedRow>(rows: T[], window: CurrentWindow): T[] {
  if (!window) return [];
  return rows.filter((row) => isInWindow(row, window));
}

/**
 * Inclusive span between the oldest and newest entry, in days.
 * One entry is one day of history; an empty table is zero.
 */
export function historySpanDays(rows: Array<{ production_date: string }>): number {
  let oldest: string | null = null;
  let newest: string | null = null;
  for (const row of rows) {
    const date = String(row.production_date || "").slice(0, 10);
    if (!isValidDate(date)) continue;
    if (!oldest || date < oldest) oldest = date;
    if (!newest || date > newest) newest = date;
  }
  if (!oldest || !newest) return 0;
  const start = Date.parse(`${oldest}T00:00:00Z`);
  const end = Date.parse(`${newest}T00:00:00Z`);
  return Math.floor((end - start) / 86_400_000) + 1;
}

const SHIFT_LABELS: Record<string, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  night: "Night",
};

export function formatShift(shift: string): string {
  const normalized = normalizeShift(shift);
  if (!normalized) return "Unspecified";
  return SHIFT_LABELS[normalized] || shift.charAt(0).toUpperCase() + shift.slice(1);
}
