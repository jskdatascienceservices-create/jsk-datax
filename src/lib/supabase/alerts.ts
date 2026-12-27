"use client";

import { getSupabase } from "./client";
import { fetchDashboardData } from "./dashboard";
import { buildDefectAlerts, type DefectAlert } from "@/lib/defect-alerts";
import type { DbCompany } from "./data";

export type OperationalAlertRow = {
  id: string;
  company_id: string;
  alert_key: string;
  alert_type: string;
  severity: "info" | "warning" | "critical";
  title: string;
  message: string;
  recommended_action?: string;
  related_loom?: string;
  related_item?: string;
  status: "open" | "in_progress" | "resolved";
  resolution_note?: string;
  resolved_by?: string;
  resolved_at?: string;
  created_at: string;
};

/**
 * Raise a defect alert for every loom that went over the threshold recently.
 *
 * Safe to call on every page load. The table has a unique constraint on
 * (company_id, alert_key) and we ignore duplicates, so re-running never
 * re-raises an alert — and never drags one back to "open" after a supervisor
 * has resolved it.
 */
export async function raiseDefectAlerts(
  companyId: string,
  companies: DbCompany[],
): Promise<DefectAlert[]> {
  if (!companyId) return [];

  const company = companies.find((c) => c.id === companyId);
  const data = await fetchDashboardData(
    getSupabase(),
    companyId,
    Number(company?.price_per_metre) || 15,
  );

  const alerts = buildDefectAlerts(data.production);
  if (!alerts.length) return [];

  const rows = alerts.map((a) => ({
    company_id: companyId,
    alert_key: a.alert_key,
    alert_type: a.alert_type,
    severity: a.severity,
    title: a.title,
    message: a.message,
    recommended_action: a.recommended_action,
    related_loom: a.related_loom,
  }));

  // A failure here must not take the page down with it: the alerts are a
  // derived convenience, and the production data they come from is intact
  // either way.
  const { error } = await getSupabase()
    .from("operational_alerts")
    .upsert(rows, { onConflict: "company_id,alert_key", ignoreDuplicates: true });
  if (error) console.error("Could not raise defect alerts:", error.message);

  return alerts;
}

/** Open and in-progress alerts, worst first. Used by the report. */
export async function fetchOpenAlerts(companyId: string): Promise<OperationalAlertRow[]> {
  if (!companyId) return [];
  const { data, error } = await getSupabase()
    .from("operational_alerts")
    .select("*")
    .eq("company_id", companyId)
    .in("status", ["open", "in_progress"])
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Could not read alerts:", error.message);
    return [];
  }
  const rows = (data || []) as OperationalAlertRow[];
  return rows.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "critical" ? -1 : 1;
    return 0;
  });
}
