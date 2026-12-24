/**
 * Building a WhatsApp shift report and addressing it to a real person.
 *
 * Framework-free and side-effect-free so it can be unit tested, and so a
 * server-side sender can reuse it later without dragging in browser code.
 */

/** India only, which is every mill we sell to. */
const INDIA_CC = "91";

export type PhoneResult =
  | { ok: true; e164: string; display: string }
  | { ok: false; error: string };

/**
 * Turn whatever a user typed into the digits wa.me needs.
 *
 * Accepts 9876543210, 098…, +91 98765 43210, 91-9876-543210 and so on.
 * Rejects anything that is not a real Indian mobile, because a wrong number
 * does not fail loudly -- it quietly sends a mill's production figures to a
 * stranger.
 */
export function normalizeIndianPhone(input: string): PhoneResult {
  const raw = String(input ?? "").trim();
  if (!raw) return { ok: false, error: "Enter a phone number." };

  // Keep digits only. A leading + carries no information once we know it is India.
  let digits = raw.replace(/\D/g, "");

  // Strip the international prefix people paste from contacts: 0091…
  if (digits.startsWith("00" + INDIA_CC)) digits = digits.slice(4);
  // Country code already present.
  else if (digits.length === 12 && digits.startsWith(INDIA_CC)) digits = digits.slice(2);
  // Domestic trunk prefix: 09876543210
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);

  if (digits.length !== 10) {
    return { ok: false, error: "An Indian mobile number has 10 digits." };
  }
  if (!/^[6-9]/.test(digits)) {
    return { ok: false, error: "Indian mobile numbers start with 6, 7, 8 or 9." };
  }

  return {
    ok: true,
    e164: `${INDIA_CC}${digits}`,
    display: `+${INDIA_CC} ${digits.slice(0, 5)} ${digits.slice(5)}`,
  };
}

/** A stored number shown back to the user, falling back to the raw value. */
export function displayPhone(stored: string): string {
  const result = normalizeIndianPhone(stored);
  return result.ok ? result.display : String(stored ?? "");
}

export type ShiftReport = {
  companyName: string;
  /** YYYY-MM-DD, as stored. */
  date: string;
  /** "morning" | "afternoon" | "night", or "" when there is no data. */
  shift: string;
  meters: number;
  defectPct: number;
  revenue: number;
  target?: number;
  lowStock?: { name: string; days: number }[];
  dashboardUrl?: string;
};

function formatDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatINR(n: number): string {
  if (!Number.isFinite(n)) return "₹0";
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

function titleCase(s: string): string {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

/**
 * The message an owner reads on their phone before opening anything.
 *
 * Kept short on purpose: WhatsApp truncates long messages behind a "Read more"
 * tap, and the numbers that matter must survive that fold.
 */
export function buildShiftReport(r: ShiftReport): string {
  const shiftLabel = r.shift ? `${titleCase(r.shift)} shift` : "No shift data";
  const lines: string[] = [
    `*${r.companyName}*`,
    `${formatDate(r.date)} · ${shiftLabel}`,
    ``,
    `Production: ${Math.round(r.meters).toLocaleString("en-IN")} m`,
  ];

  if (typeof r.target === "number" && r.target > 0) {
    const pct = Math.round((r.meters / r.target) * 100);
    lines.push(`Target: ${Math.round(r.target).toLocaleString("en-IN")} m (${pct}%)`);
  }

  lines.push(`Defects: ${r.defectPct.toFixed(2)}%`);
  lines.push(`Revenue: ${formatINR(r.revenue)}`);

  const low = (r.lowStock || []).filter((i) => i && i.name);
  if (low.length) {
    lines.push("");
    lines.push(`⚠️ Low stock: ${low.map((i) => `${i.name} (${i.days}d)`).join(", ")}`);
  }

  if (r.dashboardUrl) {
    lines.push("");
    lines.push(r.dashboardUrl);
  }

  lines.push("");
  lines.push("— Loomvex");
  return lines.join("\n");
}

/**
 * A wa.me link that opens the chat with one person already chosen.
 *
 * Without the number wa.me opens a contact picker, which is where the old
 * "share" button lost people: every send meant hunting for the right contact.
 */
export function waLink(e164: string, text: string): string {
  const digits = String(e164 ?? "").replace(/\D/g, "");
  const query = `text=${encodeURIComponent(text)}`;
  return digits ? `https://wa.me/${digits}?${query}` : `https://wa.me/?${query}`;
}
