import type { SupabaseClient } from "@supabase/supabase-js";
import type { DbInventory, DbProduction } from "./data";

export type DashboardProduction = DbProduction & {
  source: "setup" | "csv";
  target_production: number;
  price_per_metre: number;
  revenue: number;
};

type SetupProduction = {
  id: string;
  company_id: string;
  production_date: string;
  loom_number: string;
  shift: string;
  target_production: number;
  actual_production: number;
  defect_meters: number;
  price_per_metre: number;
  revenue: number;
};

export type DashboardData = {
  production: DashboardProduction[];
  inventory: DbInventory[];
  inventoryError: string | null;
  errors: string[];
};

const PAGE_SIZE = 500;
export const CSV_TARGET_PER_SHIFT = 500;

function numeric(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === "") return fallback;
  const result = Number(value);
  return Number.isFinite(result) ? result : fallback;
}

function errorMessage(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    return String(error.message);
  }
  return "Unknown database error";
}

async function fetchCompanyRows<T>(
  client: SupabaseClient,
  table: "production" | "production_entries" | "inventory",
  companyId: string,
): Promise<T[]> {
  const rows: T[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await client
      .from(table)
      .select("*")
      .eq("company_id", companyId)
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const page = (data || []) as T[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}

/** Read both entry paths. Setup does not write to the CSV production table. */
export async function fetchDashboardData(
  client: SupabaseClient,
  companyId: string,
  companyPrice: number,
): Promise<DashboardData> {
  if (!companyId) throw new Error("Select a company before loading dashboard data.");

  const [csvResult, setupResult, inventoryResult] = await Promise.allSettled([
    fetchCompanyRows<DbProduction>(client, "production", companyId),
    fetchCompanyRows<SetupProduction>(client, "production_entries", companyId),
    fetchCompanyRows<DbInventory>(client, "inventory", companyId),
  ]);
  const errors: string[] = [];
  function loadedRows<T>(result: PromiseSettledResult<T[]>, label: string): T[] {
    if (result.status === "fulfilled") return result.value;
    errors.push(`${label} could not be loaded: ${errorMessage(result.reason)}`);
    return [];
  }

  const csvRows = loadedRows(csvResult, "CSV production");
  const setupRows = loadedRows(setupResult, "Setup production");
  const inventoryRows = loadedRows(inventoryResult, "Inventory");
  const defaultPrice = numeric(companyPrice, 15);

  // Keep distinct saved records, even when their loom/date/shift are the same.
  // No join to looms: deleting a loom must not hide its production history.
  const production: DashboardProduction[] = [
    ...csvRows.map((row): DashboardProduction => ({
      ...row,
      source: "csv",
      meters: numeric(row.meters),
      defect_meters: numeric(row.defect_meters),
      target_production: CSV_TARGET_PER_SHIFT,
      price_per_metre: defaultPrice,
      revenue: numeric(row.meters) * defaultPrice,
    })),
    ...setupRows.map((row): DashboardProduction => {
      const meters = numeric(row.actual_production);
      const price = numeric(row.price_per_metre, defaultPrice);
      return {
        id: row.id,
        company_id: row.company_id,
        production_date: row.production_date,
        loom: row.loom_number,
        shift: row.shift,
        source: "setup",
        meters,
        defect_meters: numeric(row.defect_meters),
        target_production: numeric(row.target_production),
        price_per_metre: price,
        revenue: numeric(row.revenue, meters * price),
      };
    }),
  ].sort((a, b) =>
    b.production_date.localeCompare(a.production_date) ||
    a.loom.localeCompare(b.loom, undefined, { numeric: true }) ||
    a.id.localeCompare(b.id)
  );

  const inventory = inventoryRows.map((row) => ({
    ...row,
    quantity: numeric(row.quantity),
    daily_usage: numeric(row.daily_usage),
  }));

  const inventoryError = inventoryResult.status === "rejected" ? errorMessage(inventoryResult.reason) : null;
  return { production, inventory, inventoryError, errors };
}

export function summarizeDashboardProduction(rows: DashboardProduction[]) {
  const meters = rows.reduce((sum, row) => sum + row.meters, 0);
  const defect = rows.reduce((sum, row) => sum + row.defect_meters, 0);
  const target = rows.reduce((sum, row) => sum + row.target_production, 0);
  const revenue = rows.reduce((sum, row) => sum + row.revenue, 0);
  const byShift: Record<string, number> = Object.create(null);
  for (const row of rows) {
    const shift = row.shift || "Unspecified";
    byShift[shift] = (byShift[shift] || 0) + row.meters;
  }
  return {
    meters,
    defect,
    target,
    revenue,
    avgPct: meters > 0 ? (defect / meters) * 100 : 0,
    efficiency: target > 0 ? (meters / target) * 100 : null,
    byShift,
  };
}
