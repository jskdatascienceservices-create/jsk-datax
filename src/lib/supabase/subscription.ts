"use client";

import { isFounder } from "./admin";

import { getSupabase, isSupabaseConfigured } from "./client";
import { PLANS, planIncludes, type PlanFeature, type PlanId } from "@/lib/plans";
import {
  evaluateSubscription,
  type SubscriptionState,
} from "@/lib/subscription-state";

// Prices and entitlements live in @/lib/plans so the server can verify payments
// against them. Re-exported here to keep existing imports working.
export { PLANS };
export type { PlanId, PlanFeature };

export type SubRow = {
  id: string;
  company_id: string;
  plan: PlanId;
  status: string;
  price_inr: number;
  starts_at: string | null;
  ends_at: string | null;
  paid_months: number;
};

/** Headers that prove to our API routes who is calling. */
export async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Your session has expired. Sign in again.");
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}

export async function getProfile() {
  if (!isSupabaseConfigured()) return null;
  const { data: { user } } = await getSupabase().auth.getUser();
  if (!user) return null;
  const { data } = await getSupabase()
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  return data ? { ...data, email: user.email } : { id: user.id, email: user.email, company_id: null };
}

/** The newest row marked active, expired or not. Judge it with readSubscriptionState. */
export async function fetchLatestSubscription(companyId: string): Promise<SubRow | null> {
  if (!companyId) return null;
  const { data } = await getSupabase()
    .from("subscriptions")
    .select("*")
    .eq("company_id", companyId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as SubRow) ?? null;
}

/**
 * The subscription that currently grants access, which includes one inside the
 * grace period. Returns null once access has actually stopped.
 */
export async function getActiveSubscription(companyId: string): Promise<SubRow | null> {
  const row = await fetchLatestSubscription(companyId);
  if (!row) return null;
  return evaluateSubscription(row).hasAccess ? row : null;
}

/** Full state: access, warning, and whether buying is allowed. */
export async function readSubscriptionState(
  companyId: string,
): Promise<{ state: SubscriptionState; sub: SubRow | null; email: string | null }> {
  const profile = await getProfile();
  const row = companyId ? await fetchLatestSubscription(companyId) : null;
  return { state: evaluateSubscription(row), sub: row, email: profile?.email ?? null };
}

export function canUseHistory(plan: PlanId | null, email?: string | null) {
  if (isFounder(email)) return true;
  return planIncludes(plan, "history");
}

export function canUseReports(plan: PlanId | null, email?: string | null) {
  if (isFounder(email)) return true;
  return planIncludes(plan, "reports");
}

export function canUseAI(plan: PlanId | null, _paidMonths: number, email?: string | null) {
  if (isFounder(email)) return true;
  // Forecasting ships with Pro since the third tier was dropped.
  return planIncludes(plan, "aiInsights");
}

/** One place to ask "may this company use this feature?" */
export function canUseFeature(
  plan: PlanId | null,
  feature: PlanFeature,
  email?: string | null,
) {
  if (isFounder(email)) return true;
  return planIncludes(plan, feature);
}

/** Resolve the active plan and the gate for one feature in a single call. */
export async function getFeatureAccess(companyId: string, feature: PlanFeature) {
  const profile = await getProfile();
  const email = profile?.email ?? null;
  const row = companyId ? await fetchLatestSubscription(companyId) : null;
  const state = evaluateSubscription(row);
  // No access means no features, whatever the row says the plan is.
  const plan = state.hasAccess ? state.plan : null;
  return { plan, email, sub: row, state, allowed: canUseFeature(plan, feature, email) };
}

/**
 * The gate for a page, which must never leave it stuck on a spinner.
 *
 * A failed lookup opens the UI rather than closing it: this gate is about what
 * a customer is shown, not about what they can take. Their own data is still
 * fenced off by Row Level Security, and anything that costs money is checked
 * again on the server. Locking out a paying customer over a network blip is the
 * worse failure.
 */
export async function checkFeature(
  companyId: string,
  feature: PlanFeature,
): Promise<{ allowed: boolean; state: SubscriptionState | null }> {
  try {
    const { allowed, state } = await getFeatureAccess(companyId, feature);
    return { allowed, state };
  } catch {
    // `state: null` makes the gate fall back to its generic wording rather
    // than claiming a plan expired when we could not read one.
    return { allowed: true, state: null };
  }
}

// `activatePlan` used to live here: it inserted an active subscription straight
// from the browser, which meant anyone could grant themselves the top plan
// from the console. Plans are now activated only by /api/payments/verify, after
// Razorpay confirms the amount actually captured.