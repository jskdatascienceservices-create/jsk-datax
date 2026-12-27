/**
 * What a subscription is worth right now: access, warnings, and whether the
 * customer is allowed to buy.
 *
 * Framework-free and clock-injectable so it can be unit tested, and so the
 * payment routes can reach the same verdict as the browser.
 */

import type { PlanId } from "./plans";

/** Days of access after `ends_at` passes, so nobody loses a shift's data entry. */
export const GRACE_DAYS = 7;
/** How long before expiry the customer is warned. */
export const WARN_DAYS = 1;

const DAY_MS = 86_400_000;

export type SubLike = {
  plan: string;
  status: string;
  ends_at: string | null;
} | null;

export type SubStatus = "none" | "active" | "expiring" | "grace" | "expired";

export type SubscriptionState = {
  status: SubStatus;
  plan: PlanId | null;
  /** May the customer use the product at all? */
  hasAccess: boolean;
  /** Whole days until expiry; 0 once it has passed. */
  daysLeft: number;
  /** Whole days of grace remaining; 0 when not in grace. */
  graceDaysLeft: number;
  /**
   * Renewing the same plan is only allowed once the term has actually run out,
   * so a customer cannot stack two months by paying twice in one cycle.
   */
  canRenew: boolean;
  /** Changing to a different plan is allowed at any time. */
  canChangePlan: boolean;
};

function parseEnds(value: string | null): number | null {
  if (!value) return null;
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : t;
}

export function evaluateSubscription(sub: SubLike, now: Date = new Date()): SubscriptionState {
  const nowMs = now.getTime();

  const none: SubscriptionState = {
    status: "none",
    plan: null,
    hasAccess: false,
    daysLeft: 0,
    graceDaysLeft: 0,
    canRenew: false,
    canChangePlan: true,
  };

  if (!sub || sub.status !== "active") return none;

  const plan = sub.plan as PlanId;
  const endsMs = parseEnds(sub.ends_at);

  // A row with no end date is open-ended rather than instantly expired:
  // treating a missing date as "expired" would lock out a paying customer
  // over a data problem that is not theirs.
  if (endsMs === null) {
    return { ...none, status: "active", plan, hasAccess: true, canRenew: false, canChangePlan: true };
  }

  const msLeft = endsMs - nowMs;

  if (msLeft > 0) {
    const daysLeft = Math.ceil(msLeft / DAY_MS);
    return {
      status: msLeft <= WARN_DAYS * DAY_MS ? "expiring" : "active",
      plan,
      hasAccess: true,
      daysLeft,
      graceDaysLeft: 0,
      // Still inside the paid term, so renewing the same plan is refused.
      canRenew: false,
      canChangePlan: true,
    };
  }

  const graceEnds = endsMs + GRACE_DAYS * DAY_MS;
  if (nowMs < graceEnds) {
    return {
      status: "grace",
      plan,
      hasAccess: true,
      daysLeft: 0,
      graceDaysLeft: Math.ceil((graceEnds - nowMs) / DAY_MS),
      canRenew: true,
      canChangePlan: true,
    };
  }

  return {
    status: "expired",
    plan,
    hasAccess: false,
    daysLeft: 0,
    graceDaysLeft: 0,
    canRenew: true,
    canChangePlan: true,
  };
}

/** The line shown in the banner, or null when there is nothing to say. */
export function subscriptionNotice(state: SubscriptionState): string | null {
  switch (state.status) {
    case "expiring":
      return state.daysLeft <= 1
        ? "Your plan expires tomorrow. You can renew once it ends."
        : `Your plan expires in ${state.daysLeft} days.`;
    case "grace":
      return state.graceDaysLeft <= 1
        ? "Your plan has expired. Renew today to keep your dashboard."
        : `Your plan has expired. You have ${state.graceDaysLeft} days left to renew before access stops.`;
    case "expired":
      return "Your plan has expired. Renew to get your dashboard back — your production history is safe.";
    case "none":
      return null;
    default:
      return null;
  }
}

/**
 * Whether a purchase is allowed, and why not when it is refused.
 * The pricing page and the payment routes both ask this, so the button and
 * the server can never disagree.
 */
export function canPurchase(
  state: SubscriptionState,
  wanted: PlanId,
): { ok: true } | { ok: false; reason: string } {
  if (state.plan && state.plan === wanted && !state.canRenew) {
    const when = state.daysLeft > 0 ? ` It ends in ${state.daysLeft} day${state.daysLeft === 1 ? "" : "s"}.` : "";
    return {
      ok: false,
      reason: `You are already on ${wanted === "pro" ? "Pro" : "Basic"} and it has not expired yet.${when} You can renew once it ends, or switch to the other plan now.`,
    };
  }
  return { ok: true };
}
