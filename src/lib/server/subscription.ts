import type { SupabaseClient } from "@supabase/supabase-js";
import { evaluateSubscription, type SubscriptionState } from "@/lib/subscription-state";

/**
 * The company's current subscription state, read server-side.
 *
 * The pricing page checks the same thing before showing a button, but a button
 * is not a control: this is the copy that actually decides.
 */
export async function readSubscriptionState(
  client: SupabaseClient,
  companyId: string,
): Promise<SubscriptionState> {
  const { data, error } = await client
    .from("subscriptions")
    .select("plan, status, ends_at")
    .eq("company_id", companyId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Could not read your subscription: ${error.message}`);
  return evaluateSubscription(data ?? null);
}
