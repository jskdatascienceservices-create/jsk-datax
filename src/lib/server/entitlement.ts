import type { SupabaseClient } from "@supabase/supabase-js";
import { checkAdvanceEligibility, type AdvanceEligibility } from "@/lib/plans";
import { historySpanDays } from "@/lib/production-window";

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

/**
 * Days between the company's oldest and newest production entry, across both
 * the Setup entries table and the CSV uploads table.
 */
export async function readHistoryDays(
  client: SupabaseClient,
  companyId: string,
): Promise<number> {
  const [setupRows, csvRows] = await Promise.all(
    (["production_entries", "production"] as const).map(async (table) => {
      const { data, error } = await client
        .from(table)
        .select("production_date")
        .eq("company_id", companyId);
      // A missing table must not silently read as "no history" when the other
      // table does have rows; surface it instead of under-reporting.
      if (error) throw new Error(`Could not read production history: ${error.message}`);
      return (data || []) as Array<{ production_date: string }>;
    }),
  );
  return historySpanDays([...setupRows, ...csvRows]);
}

export async function readAdvanceEligibility(
  client: SupabaseClient,
  companyId: string,
): Promise<AdvanceEligibility> {
  const [paidMonths, historyDays] = await Promise.all([
    readPaidMonths(client, companyId),
    readHistoryDays(client, companyId),
  ]);
  return checkAdvanceEligibility(paidMonths, historyDays);
}
