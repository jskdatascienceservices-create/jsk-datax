"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { requireLoggedIn } from "@/lib/supabase/requireAuth";
import {
  fetchCompanies,
  type DbCompany,
} from "@/lib/supabase/data";
import { checkFeature } from "@/lib/supabase/subscription";
import { raiseDefectAlerts } from "@/lib/supabase/alerts";
import { PlanGate } from "@/components/plan-gate";
import type { SubscriptionState } from "@/lib/subscription-state";
import {
  Loader2, X, Check, AlertTriangle, Bell, ChevronDown, Shield, Wrench, Truck, Factory,
} from "lucide-react";

type OperationalAlert = {
  id: string;
  company_id: string;
  alert_key: string;
  alert_type: "inventory" | "quality" | "production" | "maintenance" | "system";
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

const ALERT_TYPE_ICONS: Record<string, React.ReactNode> = {
  inventory: <Truck className="w-4 h-4" />,
  quality: <Shield className="w-4 h-4" />,
  production: <Factory className="w-4 h-4" />,
  maintenance: <Wrench className="w-4 h-4" />,
  system: <Bell className="w-4 h-4" />,
};

const SEVERITY_COLORS: Record<string, string> = {
  info: "bg-blue-100 text-blue-700",
  warning: "bg-amber-100 text-amber-700",
  critical: "bg-red-100 text-red-700",
};

const STATUS_COLORS: Record<string, string> = {
  open: "bg-red-100 text-red-700",
  in_progress: "bg-amber-100 text-amber-700",
  resolved: "bg-green-100 text-green-700",
};

export default function AlertsPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(true);
  const [gateState, setGateState] = useState<SubscriptionState | null>(null);
  const [userId, setUserId] = useState("");
  const [companies, setCompanies] = useState<DbCompany[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [alerts, setAlerts] = useState<OperationalAlert[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [filterStatus, setFilterStatus] = useState<"all" | "open" | "in_progress" | "resolved">("all");

  useEffect(() => {
    (async () => {
      const auth = await requireLoggedIn();
      if (!auth.ok) {
        router.replace("/login");
        return;
      }
      setUserId(auth.userId || "");

      if (!isSupabaseConfigured()) {
        setMsg("Supabase not configured");
        setReady(true);
        return;
      }

      const list = await fetchCompanies();
      setCompanies(list || []);

      const id = auth.email ? localStorage.getItem("jsk_active_company") || list?.[0]?.id || "" : "";
      if (id) {
        setCompanyId(id);
        localStorage.setItem("jsk_active_company", id);
      }

      const gate = await checkFeature(id, "inventoryAlerts");
      if (!gate.allowed) {
        setAllowed(false);
        setGateState(gate.state);
        setReady(true);
        return;
      }

      if (id) {
        // Nothing used to write to this table, so the page was permanently
        // empty. Defect alerts are derived from the production already
        // entered, raised once per loom per shift, and then live here as
        // something to work through and close.
        await raiseDefectAlerts(id, list || []);

        const { data, error } = await (await getSupabase())
          .from("operational_alerts")
          .select("*")
          .eq("company_id", id)
          .order("created_at", { ascending: false });
        if (!error && data) setAlerts(data as OperationalAlert[]);
      }

      setReady(true);
    })();
  }, [router]);

  const resolveAlert = async (id: string) => {
    const note = prompt("Enter resolution note (optional):");
    setBusy(true);
    try {
      const { error } = await (await getSupabase())
        .from("operational_alerts")
        .update({
          status: "resolved",
          resolution_note: note,
          resolved_by: userId,
          resolved_at: new Date().toISOString()
        })
        .eq("id", id);

      if (error) throw error;
      setMsg("✅ Alert resolved successfully");
      const { data } = await (await getSupabase())
        .from("operational_alerts")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false });
      setAlerts(data as OperationalAlert[]);
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Resolve failed");
    }
    setBusy(false);
  };

  const startProgress = async (id: string) => {
    setBusy(true);
    try {
      const { error } = await (await getSupabase())
        .from("operational_alerts")
        .update({ status: "in_progress" })
        .eq("id", id);

      if (error) throw error;
      setMsg("✅ Alert marked as in progress");
      const { data } = await (await getSupabase())
        .from("operational_alerts")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false });
      setAlerts(data as OperationalAlert[]);
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Update failed");
    }
    setBusy(false);
  };

  const filteredAlerts = alerts.filter(a => filterStatus === "all" || a.status === filterStatus);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        Checking login…
      </div>
    );
  }

  if (!allowed) return <PlanGate feature="inventoryAlerts" title="Smart Alerts" state={gateState} />;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Header */}
      <nav className="bg-[#0F1624] h-14 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-xl flex items-center justify-center text-white font-extrabold text-lg">L</div>
          <span className="text-white font-bold text-lg tracking-tight">Loomvex</span>
        </div>
        <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto">
          <Link href="/dashboard" className="text-white/70 hover:text-white text-sm font-medium transition-colors">
            Dashboard
          </Link>
          <Link href="/shifts" className="text-white/70 hover:text-white text-sm font-medium transition-colors">
            Shifts
          </Link>
          <Link href="/quality" className="text-white/70 hover:text-white text-sm font-medium transition-colors">
            Quality
          </Link>
          <Link href="/setup" className="text-white/70 hover:text-white text-sm font-medium transition-colors">
            Setup
          </Link>
          {companies.length > 0 ? (
            <div className="relative">
              <select
                value={companyId}
                onChange={(e) => {
                  setCompanyId(e.target.value);
                  localStorage.setItem("jsk_active_company", e.target.value);
                }}
                className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-[#0F1624] focus:outline-none focus:ring-2 focus:ring-[#E8820C] focus:border-transparent"
              >
                <option value="">Select company</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          ) : (
            <div className="text-sm text-slate-500">No companies yet.</div>
          )}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Current Company Info */}
        {companyId ? (
          <div className="mb-6 px-4 py-3 bg-saffron/10 border border-saffron/30 rounded-lg text-sm">
            <span className="font-semibold text-ink">{companies.find((c) => c.id === companyId)?.name || "—"}</span>
            <span className="text-muted"> · Operational alerts & notifications</span>
          </div>
        ) : (
          <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            No company selected.
          </div>
        )}

        {/* Stats Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Alerts", value: alerts.length, color: "bg-slate-100 text-slate-700", icon: Bell },
            { label: "Open", value: alerts.filter(a => a.status === "open").length, color: "bg-red-100 text-red-700", icon: AlertTriangle },
            { label: "In Progress", value: alerts.filter(a => a.status === "in_progress").length, color: "bg-amber-100 text-amber-700", icon: Wrench },
            { label: "Resolved", value: alerts.filter(a => a.status === "resolved").length, color: "bg-green-100 text-green-700", icon: Check },
          ].map((stat, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 mb-1">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${stat.color}`}>
                  <stat.icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-medium text-slate-500">{stat.label}</span>
              </div>
              <div className="text-2xl font-bold text-[#0F1624]">{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Alerts Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                <Bell className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <h2 className="font-semibold text-[#0F1624]">Operational Alerts</h2>
                <p className="text-xs text-slate-500">Automated notifications for inventory, quality, production & maintenance</p>
              </div>
            </div>
            <div className="flex gap-2 mt-2 sm:mt-0">
              {["all", "open", "in_progress", "resolved"].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    filterStatus === status
                      ? "bg-[#E8820C] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1).replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          {msg && (
            <div className="mx-4 mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-sm flex items-center gap-3 animate-slide-in">
              <span className="flex-shrink-0">⚠</span>
              <span>{msg}</span>
            </div>
          )}

          {filteredAlerts.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-2xl flex items-center justify-center">
                <Bell className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="font-semibold text-[#0F1624] mb-2">No alerts</h3>
              <p className="text-sm text-slate-500 mb-6">
                {filterStatus !== "all" ? `No ${filterStatus} alerts` : "No operational alerts generated yet."}
              </p>
            </div>
          ) : (
            <>
            {/* Phone layout. A mill owner reads this standing at the loom, and
                an eight-column table at 390px put one word on each line and
                pushed Start and Resolve off the right edge entirely. */}
            <ul className="md:hidden divide-y divide-slate-100">
              {filteredAlerts.map((a) => (
                <li key={a.id} className="p-4">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${SEVERITY_COLORS[a.severity]}`}>
                      {a.severity}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[a.status]}`}>
                      {a.status === "open" ? "Open" : a.status === "in_progress" ? "In Progress" : "Resolved"}
                    </span>
                    {a.related_loom && (
                      <span className="text-xs text-slate-500">Loom {a.related_loom}</span>
                    )}
                  </div>

                  <p className="font-semibold text-[#0F1624]">{a.title}</p>
                  <p className="text-sm text-slate-600 mt-1">{a.message}</p>
                  {a.recommended_action && (
                    <p className="text-xs text-slate-500 mt-2">
                      <b className="text-slate-600">Do this:</b> {a.recommended_action}
                    </p>
                  )}

                  {a.status !== "resolved" && (
                    <div className="flex gap-2 mt-3">
                      {a.status === "open" && (
                        <button
                          onClick={() => startProgress(a.id)}
                          className="flex-1 py-2.5 bg-amber-50 text-amber-800 rounded-xl text-sm font-semibold hover:bg-amber-100"
                        >
                          Start
                        </button>
                      )}
                      <button
                        onClick={() => resolveAlert(a.id)}
                        className="flex-1 py-2.5 bg-green-50 text-green-800 rounded-xl text-sm font-semibold hover:bg-green-100"
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <th className="p-4">Type</th>
                    <th className="p-4">Severity</th>
                    <th className="p-4">Title</th>
                    <th className="p-4">Message</th>
                    <th className="p-4">Related</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAlerts.map((a, i) => (
                    <tr key={i} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                      <td className="p-4">
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                          {ALERT_TYPE_ICONS[a.alert_type] || <Bell className="w-3 h-3" />}
                          {a.alert_type.charAt(0).toUpperCase() + a.alert_type.slice(1)}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${SEVERITY_COLORS[a.severity]}`}>
                          {a.severity.charAt(0).toUpperCase() + a.severity.slice(1)}
                        </span>
                      </td>
                      <td className="p-4 font-medium text-[#0F1624]">{a.title}</td>
                      {/* The recommended action is the reason the alert is
                          worth raising, so it is shown rather than hidden in a
                          tooltip the way the message was. */}
                      <td className="p-4 text-slate-600 max-w-md align-top">
                        <p>{a.message}</p>
                        {a.recommended_action && (
                          <p className="mt-1 text-xs text-slate-500">
                            <b className="text-slate-600">Do this:</b> {a.recommended_action}
                          </p>
                        )}
                      </td>
                      <td className="p-4 text-xs text-slate-500">
                        {a.related_loom && <span>Loom: {a.related_loom}</span>}
                        {a.related_item && <span className="ml-2">Item: {a.related_item}</span>}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[a.status]}`}>
                          {a.status === "open" ? "Open" : a.status === "in_progress" ? "In Progress" : "Resolved"}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          {a.status === "open" && (
                            <button
                              onClick={() => startProgress(a.id)}
                              className="px-3 py-1.5 bg-amber-50 text-amber-800 rounded-xl text-xs font-medium hover:bg-amber-100 transition-colors"
                            >
                              Start
                            </button>
                          )}
                          {a.status !== "resolved" && (
                            <button
                              onClick={() => resolveAlert(a.id)}
                              className="px-3 py-1.5 bg-green-50 text-green-800 rounded-xl text-xs font-medium hover:bg-green-100 transition-colors"
                            >
                              Resolve
                            </button>
                          )}
                          {a.status === "resolved" && (
                            <span className="px-3 py-1.5 bg-green-50 text-green-800 rounded-xl text-xs font-medium">
                              Resolved
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}