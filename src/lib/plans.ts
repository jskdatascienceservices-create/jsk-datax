// Shared by the browser and by API routes. Must not import client-only code:
// the server needs these prices to verify what a customer actually paid.

export type PlanId = "basic" | "pro" | "advance";

export type PlanFeature =
  | "dashboard"
  | "csvUpload"
  | "shareReport"
  | "shiftHandover"
  | "qualityDefects"
  | "history"
  | "reports"
  | "charts"
  | "inventoryAlerts"
  | "aiInsights";

/** Each plan includes everything in the plan below it. */
const BASIC_FEATURES: PlanFeature[] = [
  "dashboard",
  "csvUpload",
  "shareReport",
  "shiftHandover",
  "qualityDefects",
];
const PRO_FEATURES: PlanFeature[] = [
  ...BASIC_FEATURES,
  "history",
  "reports",
  "charts",
  "inventoryAlerts",
];
const ADVANCE_FEATURES: PlanFeature[] = [...PRO_FEATURES, "aiInsights"];

/**
 * Prices are set to beat Excel, not to match ERP.
 *
 * A mill that types numbers into a spreadsheet is doing the same work either
 * way, so the entry tier has to be cheap enough that nobody convenes a meeting
 * about it -- a supervisor costs ~20,000/month, so 2,999 is an easy yes. The
 * moat is density in one cluster (benchmarking needs many mills in Surat, not
 * a few scattered across five industries), and density needs a low entry price.
 *
 * Sizing is by loom count because that is what the value scales with.
 */
export const PLANS = {
  basic: {
    id: "basic" as const,
    name: "Basic",
    price: 2999,
    label: "₹2,999 / month",
    bestFor: "Up to 25 looms",
    features: ["Live dashboard", "CSV upload", "WhatsApp share", "Shift handover", "Quality defects", "1 mill"],
    entitlements: BASIC_FEATURES,
  },
  pro: {
    id: "pro" as const,
    name: "Pro",
    price: 7999,
    label: "₹7,999 / month",
    bestFor: "Up to 100 looms",
    features: ["Everything in Basic", "Performance history", "Day / month / year reports", "Charts & KPIs", "Inventory alerts"],
    entitlements: PRO_FEATURES,
  },
  advance: {
    id: "advance" as const,
    name: "Advance",
    price: 24999,
    label: "₹24,999 / month",
    bestFor: "Unlimited looms, multi-unit groups",
    // "Robotics & IoT monitoring" was listed here and nothing implements it.
    // Selling it in a ₹24,999 tier is a refund waiting to happen; put it back
    // when there is code behind it.
    features: ["Everything in Pro", "Production forecasting", "Trend & moving-average analysis", "Priority support"],
    entitlements: ADVANCE_FEATURES,
    /** Advance needs this many paid months AND this much real production history. */
    requiresPaidMonths: 3,
    requiresHistoryDays: 90,
  },
} as const;

export const PLAN_IDS: PlanId[] = ["basic", "pro", "advance"];

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_IDS as string[]).includes(value);
}

/** Price in paise, which is the unit Razorpay charges in. */
export function planPriceInPaise(plan: PlanId): number {
  return PLANS[plan].price * 100;
}

export type AdvanceEligibility = {
  eligible: boolean;
  paidMonths: number;
  historyDays: number;
  reasons: string[];
};

/**
 * Advance requires BOTH three paid months and ninety days of production history,
 * so a long-running trial and a brand-new payer are each still locked out.
 */
export function checkAdvanceEligibility(
  paidMonths: number,
  historyDays: number,
): AdvanceEligibility {
  const requiredMonths = PLANS.advance.requiresPaidMonths;
  const requiredDays = PLANS.advance.requiresHistoryDays;
  const months = Number.isFinite(paidMonths) && paidMonths > 0 ? Math.floor(paidMonths) : 0;
  const days = Number.isFinite(historyDays) && historyDays > 0 ? Math.floor(historyDays) : 0;

  const reasons: string[] = [];
  if (months < requiredMonths) {
    reasons.push(
      `${requiredMonths} paid months of Basic or Pro are required. You have ${months} of ${requiredMonths}.`,
    );
  }
  if (days < requiredDays) {
    reasons.push(
      `${requiredDays} days of production history are required. You have ${days} of ${requiredDays}.`,
    );
  }
  return { eligible: reasons.length === 0, paidMonths: months, historyDays: days, reasons };
}

export function planIncludes(plan: PlanId | null, feature: PlanFeature): boolean {
  if (!plan) return false;
  return (PLANS[plan].entitlements as readonly PlanFeature[]).includes(feature);
}
