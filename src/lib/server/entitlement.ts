import type { SupabaseClient } from "@supabase/supabase-js";

/** Paid months carried forward from the company's own subscription rows. */
export async function readPaidMonths(
  client: SupabaseClient,
  companyId: string,
): Promise<number> {
  const { data, error } = await client
    .from("subscriptions")
    .select("paid_months")
    .eq("company_id", companyId)
    .order("paid_months", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Could not read your subscription history: ${error.message}`);
  const months = Number(data?.paid_months ?? 0);
  return Number.isFinite(months) && months > 0 ? Math.floor(months) : 0;
}
