type StockStatus = "out" | "critical" | "low" | "healthy" | "untracked" | "invalid";

type InventoryStock = {
  daysRemaining: number | null;
  daysLabel: string;
  status: StockStatus;
  label: string;
};

/** Use the same stock thresholds in the inventory table and dashboard alerts. */
export function getInventoryStock(item: { quantity: number; daily_usage: number }): InventoryStock {
  const { quantity, daily_usage: usage } = item;
  if (!Number.isFinite(quantity) || !Number.isFinite(usage) || quantity < 0 || usage < 0) {
    return { daysRemaining: null, daysLabel: "—", status: "invalid", label: "Check quantities" };
  }
  if (quantity === 0) {
    return { daysRemaining: 0, daysLabel: "0 days", status: "out", label: "Out of stock" };
  }
  if (usage === 0) {
    return { daysRemaining: null, daysLabel: "—", status: "untracked", label: "Set daily usage" };
  }

  const daysRemaining = quantity / usage;
  const daysLabel = daysRemaining < 1
    ? "Less than 1 day"
    : `${daysRemaining.toLocaleString("en-IN", { maximumFractionDigits: 2 })} ${daysRemaining === 1 ? "day" : "days"}`;
  if (daysRemaining <= 3) {
    return { daysRemaining, daysLabel, status: "critical", label: "Critical stock" };
  }
  if (daysRemaining <= 7) {
    return { daysRemaining, daysLabel, status: "low", label: "Low stock" };
  }
  return { daysRemaining, daysLabel, status: "healthy", label: "In stock" };
}
