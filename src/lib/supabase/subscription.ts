"use client";

import { isFounder } from "./admin";

import { getSupabase, isSupabaseConfigured } from "./client";

export type PlanId = "basic" | "pro" | "advance";

export const PLANS = {
  basic: {
    id: "basic" as const,
    name: "Basic",
    price: 30000,
    label: "₹30,000 / month",
    features: ["Dashboard", "CSV upload", "Share report", "1 company"],
  },
  pro: {
    id: "pro" as const,
    name: "Pro",
    price: 60000,
    label: "₹60,000 / month",
    features: ["Everything in Basic", "Performance history", "Day / month / year reports", "Charts & KPIs"],
  },
  advance: {
    id: "advance" as const,
    name: "Advance",
    price: 90000,
    label: "₹90,000 / month",
    features: ["Everything in Pro", "AI predictions", "Data-scientist style insights", "Robotics & IoT monitoring"],
    requiresMonths: 3,
  },
};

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
  // expired?
  if (data.ends_at && new Date(data.ends_at) < new Date()) {
    await getSupabase().from("subscriptions").update({ status: "expired" }).eq("id", data.id);
    return null;
  }
  return data as SubRow;
}

export function canUseHistory(plan: PlanId | null, email?: string | null) {
  if (isFounder(email)) return true;
  return plan === "pro" || plan === "advance";
}

export function canUseReports(plan: PlanId | null, email?: string | null) {
  if (isFounder(email)) return true;
  return plan === "pro" || plan === "advance";
}

export function canUseAI(
  plan: PlanId | null,
  paidMonths: number,
  email?: string | null
) {
  if (isFounder(email)) return true;
  return plan === "advance" && paidMonths >= 3;
}

/** Activate plan for 30 days (test mode — replace with Razorpay later) */
export async function activatePlan(companyId: string, plan: PlanId, previousPaidMonths = 0) {
  const planConfig = PLANS[plan];
  const price = planConfig.price;
  const starts = new Date();
  const ends = new Date();
  ends.setDate(ends.getDate() + 30);

  // expire old active
  await getSupabase()
    .from("subscriptions")
    .update({ status: "expired" })
    .eq("company_id", companyId)
    .eq("status", "active");

  const { data, error } = await getSupabase()
    .from("subscriptions")
    .insert({
      company_id: companyId,
      plan,
      status: "active",
      price_inr: price,
      starts_at: starts.toISOString(),
      ends_at: ends.toISOString(),
      paid_months: previousPaidMonths + 1,
    })
    .select()
    .single();

  if (error) throw error;
  return data as SubRow;
}