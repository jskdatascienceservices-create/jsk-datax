"use client";

import { isFounder } from "./admin";

import { getSupabase, isSupabaseConfigured } from "./client";
import { PLANS, planIncludes, type PlanFeature, type PlanId } from "@/lib/plans";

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

export async function getActiveSubscription(companyId: string): Promise<SubRow | null> {
  if (!companyId) return null;
  const { data } = await getSupabase()
    .from("subscriptions")
    .select("*")
    .eq("company_id", companyId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  // Expiry is decided at read time. The browser is deliberately not allowed to
  // write to `subscriptions` at all, so it cannot mark the row expired here.
  if (data.ends_at && new Date(data.ends_at) < new Date()) return null;
  return data as SubRow;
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
  // Holding an active Advance plan is the entitlement. The 3-month requirement
  // is enforced at purchase time, so a paying customer is not locked out here.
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
  const sub = companyId ? await getActiveSubscription(companyId) : null;
  const plan = (sub?.plan as PlanId | undefined) ?? null;
  return { plan, email, sub, allowed: canUseFeature(plan, feature, email) };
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
export async function isFeatureAllowed(
  companyId: string,
  feature: PlanFeature,
): Promise<boolean> {
  try {
    const { allowed } = await getFeatureAccess(companyId, feature);
    return allowed;
  } catch {
    return true;
  }
}

// `activatePlan` used to live here: it inserted an active subscription straight
// from the browser, which meant anyone could grant themselves the ₹90,000 plan
// from the console. Plans are now activated only by /api/payments/verify, after
// Razorpay confirms the amount actually captured.