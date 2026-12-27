// Shared by the browser and by API routes. Must not import client-only code:
// the server needs these prices to verify what a customer actually paid.

export type PlanId = "basic" | "pro";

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
// Forecasting moved here when the third tier was dropped: the feature is
// built and working, so it ships rather than waiting for a tier to return.
const PRO_FEATURES: PlanFeature[] = [
  ...BASIC_FEATURES,
  "history",
  "reports",
  "charts",
  "inventoryAlerts",
  "aiInsights",
];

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
    features: ["Everything in Basic", "Performance history", "Day / month / year reports", "Charts & KPIs", "Defect & stock alerts", "Production forecasting"],
    entitlements: PRO_FEATURES,
  },
} as const;

export const PLAN_IDS: PlanId[] = ["basic", "pro"];

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_IDS as string[]).includes(value);
}

/** Price in paise, which is the unit Razorpay charges in. */
export function planPriceInPaise(plan: PlanId): number {
  return PLANS[plan].price * 100;
}

export function planIncludes(plan: PlanId | null, feature: PlanFeature): boolean {
  if (!plan) return false;
  // A subscription row written before the third tier was dropped still says
  // "advance". Look it up rather than indexing blind, so an old row denies
  // access instead of crashing the page that asks.
  const config = PLANS[plan as PlanId];
  if (!config) return false;
  return (config.entitlements as readonly PlanFeature[]).includes(feature);
}
