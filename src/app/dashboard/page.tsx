"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { requireLoggedIn } from "@/lib/supabase/requireAuth";
import { checkFeature } from "@/lib/supabase/subscription";
import { PlanGate } from "@/components/plan-gate";
import type { SubscriptionState } from "@/lib/subscription-state";
import {
  fetchCompanies,
  type DbCompany,
} from "@/lib/supabase/data";
import {
  Loader2, ChevronDown, Download, BarChart3, TrendingUp, DollarSign, AlertCircle,
} from "lucide-react";

type Loom = {
  id: string;
  company_id: string;
  loom_number: string;
  target_per_shift: number;
};

type ProductionEntry = {
  id: string;
  company_id: string;
  production_date: string;
  shift: "morning" | "afternoon" | "night";
  loom_number: string;
  target_production: number;
  actual_production: number;
  defect_meters: number;
  price_per_metre: number;
  revenue: number;
};

export default function DashboardPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(true);
  const [gateState, setGateState] = useState<SubscriptionState | null>(null);
  const [companies, setCompanies] = useState<DbCompany[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [looms, setLooms] = useState<Loom[]>([]);
  const [entries, setEntries] = useState<ProductionEntry[]>([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Computed: Revenue per loom
  const revenuePerLoom = looms.map((loom) => {
    const loomEntries = entries.filter((e) => e.loom_number === loom.loom_number);
    const totalActual = loomEntries.reduce((sum, e) => sum + e.actual_production, 0);
    const totalRevenue = loomEntries.reduce((sum, e) => sum + e.revenue, 0);
    const totalDefect = loomEntries.reduce((sum, e) => sum + e.defect_meters, 0);
    const avgDefectPct = totalActual > 0 ? (totalDefect / totalActual) * 100 : 0;
    const totalTarget = loomEntries.reduce((sum, e) => sum + e.target_production, 0);
    const efficiency = totalTarget > 0 ? (totalActual / totalTarget) * 100 : 0;
    return {
      loom: loom.loom_number,
      target: totalTarget,
      actual: totalActual,
      defect: totalDefect,
      defectPct: avgDefectPct,
      efficiency,
      revenue: totalRevenue,
      shifts: loomEntries.length,
    };
  });

  const load = async () => {
    const auth = await requireLoggedIn();
    if (!auth.ok) { router.replace("/login"); return; }
    if (!isSupabaseConfigured()) { setMsg("Supabase not configured"); setReady(true); return; }

    const list = await fetchCompanies();
    setCompanies(list || []);
    const id = localStorage.getItem("jsk_active_company") || list?.[0]?.id || "";
    if (id) {
      setCompanyId(id);
      localStorage.setItem("jsk_active_company", id);

      // This page shows the same production data as "/", so it needs the same
      // gate. Without it a lapsed plan was locked out of "/" and walked in here.
      const gate = await checkFeature(id, "dashboard");
      if (!gate.allowed) {
        setAllowed(false);
        setGateState(gate.state);
        setReady(true);
        return;
      }

      await loadData(id);
    }
    setReady(true);
  };

  const loadData = async (cid: string) => {
    setLoading(true);
    const sb = await getSupabase();

    // Looms
    const { data: loomsData } = await sb
      .from("looms").select("*").eq("company_id", cid).order("loom_number");
    const loadedLooms = (loomsData || []) as Loom[];
    setLooms(loadedLooms);

    // Production entries (last 90 days)
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 90);
    const { data: entriesData } = await sb
      .from("production_entries")
      .select("*")
      .eq("company_id", cid)
      .gte("production_date", fromDate.toISOString().slice(0, 10))
      .order("production_date", { ascending: false });
    const loadedEntries = (entriesData || []) as ProductionEntry[];
    setEntries(loadedEntries);

    setLoading(false);
  };

  // Reload when company changes
  useEffect(() => {
    if (companyId) loadData(companyId);
  }, [companyId]);

  const downloadCSV = () => {
    if (revenuePerLoom.length === 0) return setMsg("No data to download");
    const headers = ["Loom", "Shifts", "Target (m)", "Actual (m)", "Defect (m)", "Defect %", "Efficiency %", "Revenue (₹)"];
    const rows = revenuePerLoom.map((r) => [
      r.loom,
      r.shifts,
      r.target.toLocaleString("en-IN"),
      r.actual.toLocaleString("en-IN"),
      r.defect.toFixed(1),
      r.defectPct.toFixed(2),
      r.efficiency.toFixed(2),
      r.revenue.toLocaleString("en-IN"),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `revenue-per-loom-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    setMsg("✅ CSV downloaded");
  };

  useEffect(() => { load(); }, [router]);

  if (!ready) return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading…</div>;
  if (!allowed) return <PlanGate feature="dashboard" title="Production Dashboard" state={gateState} />;

  const totalRevenue = revenuePerLoom.reduce((s, r) => s + r.revenue, 0);
  const totalActual = revenuePerLoom.reduce((s, r) => s + r.actual, 0);
  const totalDefect = revenuePerLoom.reduce((s, r) => s + r.defect, 0);
  const overallDefectPct = totalActual > 0 ? (totalDefect / totalActual) * 100 : 0;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Header */}
      <nav className="bg-[#0F1624] h-14 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-xl flex items-center justify-center text-white font-extrabold text-lg">L</div>
          <span className="text-white font-bold text-lg tracking-tight">Loomvex</span>
        </div>
        <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto">
          <Link href="/" className="text-white/70 hover:text-white text-sm font-medium">Home</Link>
          <Link href="/shifts" className="text-white/70 hover:text-white text-sm font-medium">Shifts</Link>
          <Link href="/quality" className="text-white/70 hover:text-white text-sm font-medium">Quality</Link>
          <Link href="/setup" className="text-white/70 hover:text-white text-sm font-medium">Setup</Link>
          <Link href="/report" className="text-white/70 hover:text-white text-sm font-medium">Report</Link>
          {companies.length > 0 ? (
            <div className="relative">
              <select
                value={companyId}
                onChange={(e) => { setCompanyId(e.target.value); localStorage.setItem("jsk_active_company", e.target.value); loadData(e.target.value); }}
                className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-[#0F1624] focus:outline-none focus:ring-2 focus:ring-[#E8820C] focus:border-transparent"
              >
                <option value="">Select company</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          ) : null}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Company Header */}
        {companyId ? (
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-4 py-3 bg-saffron/10 border border-saffron/30 rounded-lg">
            <div>
              <span className="font-semibold text-ink">{companies.find((c) => c.id === companyId)?.name || "—"}</span>
              <span className="text-muted ml-2">· Revenue per Loom Dashboard</span>
            </div>
            <button onClick={downloadCSV} disabled={loading} className="px-4 py-2 bg-[#0F1624] text-white rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-[#1a2332] transition-colors">
              <Download className="w-4 h-4" /> Download CSV
            </button>
          </div>
        ) : (
          <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">No company selected.</div>
        )}

        {msg && <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-sm animate-slide-in">{msg}</div>}

        {/* Debug Panel - shows raw data */}
        <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono max-h-64 overflow-auto">
          <div className="font-semibold mb-2">Debug: Raw Data Loaded</div>
          <div>companyId: <span className="text-blue-600">{companyId}</span></div>
          <div>looms ({looms.length}): <span className="text-green-600">{JSON.stringify(looms.map(l => l.loom_number))}</span></div>
          <div>entries ({entries.length}):</div>
          <pre className="mt-1 text-xs bg-white p-2 rounded border">{JSON.stringify(entries.map(e => ({ loom: e.loom_number, actual: e.actual_production, date: e.production_date })), null, 2)}</pre>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white border border-border rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center"><DollarSign className="w-5 h-5 text-[#E8820C]" /></div>
              <div>
                <p className="text-xs text-muted uppercase tracking-wider">Total Revenue</p>
                <p className="text-2xl font-bold text-ink">₹{totalRevenue.toLocaleString("en-IN")}</p>
              </div>
            </div>
          </div>
          <div className="bg-white border border-border rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center"><TrendingUp className="w-5 h-5 text-blue-600" /></div>
              <div>
                <p className="text-xs text-muted uppercase tracking-wider">Total Production</p>
                <p className="text-2xl font-bold text-ink">{totalActual.toLocaleString("en-IN")} m</p>
              </div>
            </div>
          </div>
          <div className="bg-white border border-border rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center"><AlertCircle className="w-5 h-5 text-red-600" /></div>
              <div>
                <p className="text-xs text-muted uppercase tracking-wider">Total Defect</p>
                <p className="text-2xl font-bold text-ink">{totalDefect.toFixed(1)} m ({overallDefectPct.toFixed(2)}%)</p>
              </div>
            </div>
          </div>
          <div className="bg-white border border-border rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center"><BarChart3 className="w-5 h-5 text-green-600" /></div>
              <div>
                <p className="text-xs text-muted uppercase tracking-wider">Active Looms</p>
                <p className="text-2xl font-bold text-ink">{revenuePerLoom.filter(r => r.shifts > 0).length} / {looms.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Revenue per Loom Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h2 className="font-semibold text-[#0F1624]">Revenue per Loom (Last 90 Days)</h2>
                <p className="text-xs text-slate-500">Aggregated from production entries</p>
              </div>
            </div>
          </div>

          {revenuePerLoom.length === 0 ? (
            <div className="p-12 text-center">
              <BarChart3 className="w-16 h-16 mx-auto mb-4 text-slate-300" />
              <h3 className="font-semibold text-[#0F1624] mb-2">No production data</h3>
              <p className="text-sm text-slate-500">Add entries in Setup → Production Entry to see revenue per loom.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <th className="p-4">Loom</th>
                    <th className="p-4 text-right">Shifts</th>
                    <th className="p-4 text-right">Target (m)</th>
                    <th className="p-4 text-right">Actual (m)</th>
                    <th className="p-4 text-right">Defect (m)</th>
                    <th className="p-4 text-right">Defect %</th>
                    <th className="p-4 text-right">Efficiency %</th>
                    <th className="p-4 text-right">Revenue (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {revenuePerLoom.map((r, i) => (
                    <tr key={i} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-mono font-medium text-[#0F1624]">Loom {r.loom}</td>
                      <td className="p-4 text-right font-mono text-slate-600">{r.shifts}</td>
                      <td className="p-4 text-right font-mono text-slate-600">{r.target.toLocaleString("en-IN")}</td>
                      <td className="p-4 text-right font-mono font-medium text-[#0F1624]">{r.actual.toLocaleString("en-IN")}</td>
                      <td className="p-4 text-right font-mono text-red-600">{r.defect.toFixed(1)}</td>
                      <td className="p-4 text-right font-mono text-[#E8820C] font-semibold">{r.defectPct.toFixed(2)}%</td>
                      <td className="p-4 text-right font-mono text-green-700 font-semibold">{r.efficiency.toFixed(2)}%</td>
                      <td className="p-4 text-right font-mono font-semibold text-green-700">₹{r.revenue.toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 border-t-2 border-slate-200 font-semibold">
                    <td className="p-4">TOTAL</td>
                    <td className="p-4 text-right">{revenuePerLoom.reduce((s, r) => s + r.shifts, 0)}</td>
                    <td className="p-4 text-right">{revenuePerLoom.reduce((s, r) => s + r.target, 0).toLocaleString("en-IN")}</td>
                    <td className="p-4 text-right">{totalActual.toLocaleString("en-IN")}</td>
                    <td className="p-4 text-right text-red-600">{totalDefect.toFixed(1)}</td>
                    <td className="p-4 text-right text-[#E8820C]">{overallDefectPct.toFixed(2)}%</td>
                    <td className="p-4 text-right text-green-700">{(totalActual / revenuePerLoom.reduce((s, r) => s + r.target, 0) * 100).toFixed(2)}%</td>
                    <td className="p-4 text-right text-green-700">₹{totalRevenue.toLocaleString("en-IN")}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}