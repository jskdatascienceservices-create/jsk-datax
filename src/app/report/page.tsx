"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { requireLoggedIn } from "@/lib/supabase/requireAuth";
import { fetchDashboardData } from "@/lib/supabase/dashboard";
import { checkFeature } from "@/lib/supabase/subscription";
import { fetchOpenAlerts, raiseDefectAlerts, type OperationalAlertRow } from "@/lib/supabase/alerts";
import { PlanGate } from "@/components/plan-gate";
import type { SubscriptionState } from "@/lib/subscription-state";
import {
  fetchCompanies,
  type DbCompany,
} from "@/lib/supabase/data";
import {
  Loader2, ChevronDown, Download, BarChart3, FileText, Calendar, Printer, DollarSign, AlertTriangle,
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

type ShiftHandover = {
  id: string;
  company_id: string;
  shift_date: string;
  shift: "morning" | "afternoon" | "night";
  target_production: number;
  production_meters: number;
  defect_meters: number;
  stopped_looms: number;
  status: "submitted" | "acknowledged";
};

export default function ReportPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(true);
  const [gateState, setGateState] = useState<SubscriptionState | null>(null);
  const [openAlerts, setOpenAlerts] = useState<OperationalAlertRow[]>([]);
  const [companies, setCompanies] = useState<DbCompany[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [looms, setLooms] = useState<Loom[]>([]);
  const [prodEntries, setProdEntries] = useState<ProductionEntry[]>([]);
  const [shiftHandovers, setShiftHandovers] = useState<ShiftHandover[]>([]);
  const [dateRange, setDateRange] = useState<{ from: string; to: string }>({
    from: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
    to: new Date().toISOString().slice(0, 10),
  });
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Looms come from the production data as well as the registry. Every total
  // on this page is derived from revenuePerLoom, so building it from the looms
  // table alone meant a mill that got its data in by CSV — and never
  // registered looms in Setup — saw a report of zeroes next to a dashboard
  // full of numbers. A registered loom with no production still gets its row,
  // because "this loom produced nothing" is worth seeing.
  const loomNames: string[] = [];
  const seenLoom: Record<string, true> = {};
  const addLoom = (value: string) => {
    const name = String(value || "").trim();
    if (name && !seenLoom[name]) {
      seenLoom[name] = true;
      loomNames.push(name);
    }
  };
  looms.forEach((l) => addLoom(l.loom_number));
  prodEntries.forEach((e) => addLoom(e.loom_number));
  loomNames.sort();

  // Revenue per loom (filtered by date range)
  const revenuePerLoom = loomNames.map((loomNumber) => {
    const loomEntries = prodEntries.filter((e) => e.loom_number === loomNumber);
    const totalActual = loomEntries.reduce((sum, e) => sum + e.actual_production, 0);
    const totalRevenue = loomEntries.reduce((sum, e) => sum + e.revenue, 0);
    const totalDefect = loomEntries.reduce((sum, e) => sum + e.defect_meters, 0);
    const avgDefectPct = totalActual > 0 ? (totalDefect / totalActual) * 100 : 0;
    const totalTarget = loomEntries.reduce((sum, e) => sum + e.target_production, 0);
    const efficiency = totalTarget > 0 ? (totalActual / totalTarget) * 100 : 0;
    return {
      loom: loomNumber,
      target: totalTarget,
      actual: totalActual,
      defect: totalDefect,
      defectPct: avgDefectPct,
      efficiency,
      revenue: totalRevenue,
      shifts: loomEntries.length,
    };
  });

  // Shift summary
  const shiftSummary = ["morning", "afternoon", "night"].map((shift) => {
    const entries = prodEntries.filter((e) => e.shift === shift);
    const totalActual = entries.reduce((sum, e) => sum + e.actual_production, 0);
    const totalRevenue = entries.reduce((sum, e) => sum + e.revenue, 0);
    const totalDefect = entries.reduce((sum, e) => sum + e.defect_meters, 0);
    const avgDefectPct = totalActual > 0 ? (totalDefect / totalActual) * 100 : 0;
    const totalTarget = entries.reduce((sum, e) => sum + e.target_production, 0);
    const efficiency = totalTarget > 0 ? (totalActual / totalTarget) * 100 : 0;
    return { shift, target: totalTarget, actual: totalActual, defect: totalDefect, defectPct: avgDefectPct, efficiency, revenue: totalRevenue, shifts: entries.length };
  });

  const load = async () => {
    const auth = await requireLoggedIn();
    if (!auth.ok) { router.replace("/login"); return; }
    if (!isSupabaseConfigured()) { setMsg("Supabase not configured"); setReady(true); return; }

    const list = await fetchCompanies();
    setCompanies(list || []);
    const id = localStorage.getItem("jsk_active_company") || list?.[0]?.id || "";

    // Reports are a Pro feature; check before loading any report data.
    const gate = await checkFeature(id, "reports");
    if (!gate.allowed) {
      setAllowed(false);
      setGateState(gate.state);
      setReady(true);
      return;
    }

    if (id) {
      setCompanyId(id);
      localStorage.setItem("jsk_active_company", id);
      await loadData(id);
      // The report is what gets printed and shown around; an unresolved
      // defect on a loom belongs on it, not only on a screen someone has to
      // remember to open.
      await raiseDefectAlerts(id, list || []);
      setOpenAlerts(await fetchOpenAlerts(id));
    }
    setReady(true);
  };

  const loadData = async (cid: string) => {
    setLoading(true);
    const sb = await getSupabase();

    const { data: loomsData } = await sb
      .from("looms").select("*").eq("company_id", cid).order("loom_number");
    setLooms((loomsData || []) as Loom[]);

    // Reads BOTH production tables. Reading only production_entries meant a
    // mill that got its data in by CSV saw an empty report while the dashboard
    // showed the same shifts — the bug that was already fixed on the dashboard,
    // history and share pages, still live here.
    const company = (await fetchCompanies()).find((c) => c.id === cid);
    const dash = await fetchDashboardData(sb, cid, Number(company?.price_per_metre) || 15);
    const inRange = dash.production.filter(
      (r) => r.production_date >= dateRange.from && r.production_date <= dateRange.to,
    );
    const entries: ProductionEntry[] = inRange.map((r) => ({
      id: r.id,
      company_id: r.company_id,
      production_date: r.production_date,
      shift: r.shift as ProductionEntry["shift"],
      loom_number: r.loom,
      target_production: Number(r.target_production) || 0,
      actual_production: Number(r.meters) || 0,
      defect_meters: Number(r.defect_meters) || 0,
      price_per_metre: Number(r.price_per_metre) || 0,
      revenue: Number(r.revenue) || 0,
    }));
    entries.sort((a, b) => (a.production_date < b.production_date ? 1 : -1));
    setProdEntries(entries);

    const { data: handoverData } = await sb
      .from("shift_handovers")
      .select("*")
      .eq("company_id", cid)
      .gte("shift_date", dateRange.from)
      .lte("shift_date", dateRange.to)
      .order("shift_date", { ascending: false });
    setShiftHandovers((handoverData || []) as ShiftHandover[]);

    setLoading(false);
  };

  const downloadCSV = (type: "loom" | "shift" | "detail") => {
    let headers: string[] = [];
    let rows: string[][] = [];
    let filename = "";

    if (type === "loom") {
      headers = ["Loom", "Shifts", "Target (m)", "Actual (m)", "Defect (m)", "Defect %", "Efficiency %", "Revenue (₹)"];
      rows = revenuePerLoom.map((r) => [
        r.loom, String(r.shifts), r.target.toLocaleString("en-IN"), r.actual.toLocaleString("en-IN"),
        r.defect.toFixed(1), r.defectPct.toFixed(2), r.efficiency.toFixed(2), r.revenue.toLocaleString("en-IN"),
      ]);
      filename = `revenue-per-loom-${dateRange.from}-to-${dateRange.to}.csv`;
    } else if (type === "shift") {
      headers = ["Shift", "Shifts", "Target (m)", "Actual (m)", "Defect (m)", "Defect %", "Efficiency %", "Revenue (₹)"];
      rows = shiftSummary.map((r) => [
        r.shift.charAt(0).toUpperCase() + r.shift.slice(1), String(r.shifts),
        r.target.toLocaleString("en-IN"), r.actual.toLocaleString("en-IN"),
        r.defect.toFixed(1), r.defectPct.toFixed(2), r.efficiency.toFixed(2), r.revenue.toLocaleString("en-IN"),
      ]);
      filename = `revenue-per-shift-${dateRange.from}-to-${dateRange.to}.csv`;
    } else {
      headers = ["Date", "Shift", "Loom", "Target (m)", "Actual (m)", "Defect (m)", "Defect %", "Price/m (₹)", "Revenue (₹)"];
      rows = prodEntries.map((e) => [
        e.production_date, e.shift.charAt(0).toUpperCase() + e.shift.slice(1), e.loom_number,
        e.target_production.toLocaleString("en-IN"), e.actual_production.toLocaleString("en-IN"),
        e.defect_meters.toFixed(1), e.actual_production > 0 ? ((e.defect_meters / e.actual_production) * 100).toFixed(2) : "0",
        e.price_per_metre.toFixed(2), e.revenue.toLocaleString("en-IN"),
      ]);
      filename = `production-detail-${dateRange.from}-to-${dateRange.to}.csv`;
    }

    if (rows.length === 0) return setMsg("No data to download");
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    setMsg(`✅ ${type} CSV downloaded`);
  };

  const printReport = () => {
    window.print();
  };

  useEffect(() => { load(); }, [router]);

  if (!ready) return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading…</div>;
  if (!allowed) return <PlanGate feature="reports" title="Reports" state={gateState} />;

  const totalRevenue = revenuePerLoom.reduce((s, r) => s + r.revenue, 0);
  const totalActual = revenuePerLoom.reduce((s, r) => s + r.actual, 0);
  const totalDefect = revenuePerLoom.reduce((s, r) => s + r.defect, 0);
  const overallDefectPct = totalActual > 0 ? (totalDefect / totalActual) * 100 : 0;

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <nav className="bg-[#0F1624] h-14 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-xl flex items-center justify-center text-white font-extrabold text-lg">L</div>
          <span className="text-white font-bold text-lg tracking-tight">Loomvex</span>
        </div>
        <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto">
          <Link href="/dashboard" className="text-white/70 hover:text-white text-sm font-medium">Dashboard</Link>
          <Link href="/shifts" className="text-white/70 hover:text-white text-sm font-medium">Shifts</Link>
          <Link href="/quality" className="text-white/70 hover:text-white text-sm font-medium">Quality</Link>
          <Link href="/setup" className="text-white/70 hover:text-white text-sm font-medium">Setup</Link>
          <span className="text-white/70 font-medium text-sm">Report</span>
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
        {/* Header with Date Range & Actions */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#E8820C]" />
              <span className="font-semibold text-ink">{companies.find((c) => c.id === companyId)?.name || "—"}</span>
            </div>
            <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-1">
              <input type="date" value={dateRange.from} onChange={(e) => setDateRange({...dateRange, from: e.target.value})} className="text-sm bg-transparent focus:outline-none" />
              <span className="text-slate-400">to</span>
              <input type="date" value={dateRange.to} onChange={(e) => setDateRange({...dateRange, to: e.target.value})} className="text-sm bg-transparent focus:outline-none ml-2" />
            </div>
            <button onClick={() => loadData(companyId)} disabled={loading} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors flex items-center gap-1">
              <Loader2 className="w-4 h-4" /> Refresh
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => downloadCSV("loom")} disabled={loading} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-green-700 transition-colors">
              <Download className="w-4 h-4" /> Loom CSV
            </button>
            <button onClick={() => downloadCSV("shift")} disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-blue-700 transition-colors">
              <Download className="w-4 h-4" /> Shift CSV
            </button>
            <button onClick={() => downloadCSV("detail")} disabled={loading} className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-purple-700 transition-colors">
              <Download className="w-4 h-4" /> Detail CSV
            </button>
            <button onClick={printReport} className="px-4 py-2 bg-slate-600 text-white rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-slate-700 transition-colors">
              <Printer className="w-4 h-4" /> Print
            </button>
          </div>
        </div>

        {msg && <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-sm animate-slide-in">{msg}</div>}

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
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center"><BarChart3 className="w-5 h-5 text-blue-600" /></div>
              <div>
                <p className="text-xs text-muted uppercase tracking-wider">Total Production</p>
                <p className="text-2xl font-bold text-ink">{totalActual.toLocaleString("en-IN")} m</p>
              </div>
            </div>
          </div>
          <div className="bg-white border border-border rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center"><AlertTriangle className="w-5 h-5 text-red-600" /></div>
              <div>
                <p className="text-xs text-muted uppercase tracking-wider">Total Defect</p>
                <p className="text-2xl font-bold text-ink">{totalDefect.toFixed(1)} m ({overallDefectPct.toFixed(2)}%)</p>
              </div>
            </div>
          </div>
          <div className="bg-white border border-border rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center"><FileText className="w-5 h-5 text-green-600" /></div>
              <div>
                <p className="text-xs text-muted uppercase tracking-wider">Shift Handovers</p>
                <p className="text-2xl font-bold text-ink">{shiftHandovers.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Open defect alerts. Deliberately above the revenue tables: the
            number that needs acting on should be read before the ones that
            only need noting. */}
        {openAlerts.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-8">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h2 className="font-semibold text-[#0F1624]">Unresolved Alerts</h2>
                  <p className="text-xs text-slate-500">
                    {openAlerts.filter((a) => a.severity === "critical").length} critical ·{" "}
                    {openAlerts.length} open in total
                  </p>
                </div>
              </div>
              <Link
                href="/alerts"
                className="text-sm font-semibold text-[#E8820C] hover:underline whitespace-nowrap"
              >
                Manage →
              </Link>
            </div>

            <ul className="divide-y divide-slate-100">
              {openAlerts.slice(0, 10).map((a) => (
                <li key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
                  <span
                    className={`self-start px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                      a.severity === "critical"
                        ? "bg-red-100 text-red-700"
                        : a.severity === "warning"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {a.severity}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-[#0F1624]">{a.title}</p>
                    <p className="text-sm text-slate-600">{a.message}</p>
                    {a.recommended_action && (
                      <p className="text-xs text-slate-500 mt-1">
                        <b>Action:</b> {a.recommended_action}
                      </p>
                    )}
                  </div>
                  {a.status === "in_progress" && (
                    <span className="self-start px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 whitespace-nowrap">
                      in progress
                    </span>
                  )}
                </li>
              ))}
            </ul>

            {openAlerts.length > 10 && (
              <p className="px-4 py-3 text-xs text-slate-500 border-t border-slate-100">
                Showing the 10 most recent of {openAlerts.length}.{" "}
                <Link href="/alerts" className="text-[#E8820C] font-semibold hover:underline">
                  See all
                </Link>
                .
              </p>
            )}
          </div>
        )}

        {/* Revenue per Loom */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-8">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h2 className="font-semibold text-[#0F1624]">Revenue per Loom</h2>
                <p className="text-xs text-slate-500">{dateRange.from} to {dateRange.to}</p>
              </div>
            </div>
          </div>

          {revenuePerLoom.length === 0 ? (
            <div className="p-12 text-center">
              <BarChart3 className="w-16 h-16 mx-auto mb-4 text-slate-300" />
              <h3 className="font-semibold text-[#0F1624] mb-2">No production data</h3>
              <p className="text-sm text-slate-500">Add entries in Setup → Production Entry.</p>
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

        {/* Revenue per Shift */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-8">
          <div className="p-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <h2 className="font-semibold text-[#0F1624]">Revenue per Shift</h2>
                <p className="text-xs text-slate-500">Aggregated across all looms</p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <th className="p-4">Shift</th>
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
                {shiftSummary.map((r, i) => (
                  <tr key={i} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                        r.shift === "morning" ? "bg-blue-100 text-blue-700" :
                        r.shift === "afternoon" ? "bg-purple-100 text-purple-700" :
                        "bg-slate-100 text-slate-700"
                      }`}>{r.shift}</span>
                    </td>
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
                  <td className="p-4 text-right">{shiftSummary.reduce((s, r) => s + r.shifts, 0)}</td>
                  <td className="p-4 text-right">{shiftSummary.reduce((s, r) => s + r.target, 0).toLocaleString("en-IN")}</td>
                  <td className="p-4 text-right">{totalActual.toLocaleString("en-IN")}</td>
                  <td className="p-4 text-right text-red-600">{totalDefect.toFixed(1)}</td>
                  <td className="p-4 text-right text-[#E8820C]">{overallDefectPct.toFixed(2)}%</td>
                  <td className="p-4 text-right text-green-700">{(() => { const t = shiftSummary.reduce((s, r) => s + r.target, 0); return t > 0 ? ((totalActual / t) * 100).toFixed(2) : "0.00"; })()}%</td>
                  <td className="p-4 text-right text-green-700">₹{totalRevenue.toLocaleString("en-IN")}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Shift Handovers Summary */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="font-semibold text-[#0F1624]">Shift Handovers</h2>
                <p className="text-xs text-slate-500">From Shifts page</p>
              </div>
            </div>
          </div>

          {shiftHandovers.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-16 h-16 mx-auto mb-4 text-slate-300" />
              <h3 className="font-semibold text-[#0F1624] mb-2">No shift handovers</h3>
              <p className="text-sm text-slate-500">Record handovers in Shifts page.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <th className="p-4">Date</th>
                    <th className="p-4">Shift</th>
                    <th className="p-4 text-right">Target (m)</th>
                    <th className="p-4 text-right">Actual (m)</th>
                    <th className="p-4 text-right">Defect (m)</th>
                    <th className="p-4 text-right">Defect %</th>
                    <th className="p-4 text-right">Stopped</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {shiftHandovers.map((h, i) => {
                    const defectPct = h.production_meters > 0 ? ((h.defect_meters / h.production_meters) * 100).toFixed(2) : "0.00";
                    return (
                      <tr key={i} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                        <td className="p-4 font-mono font-medium text-[#0F1624]">{new Date(h.shift_date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                            h.shift === "morning" ? "bg-blue-100 text-blue-700" :
                            h.shift === "afternoon" ? "bg-purple-100 text-purple-700" :
                            "bg-slate-100 text-slate-700"
                          }`}>{h.shift}</span>
                        </td>
                        <td className="p-4 text-right font-mono text-slate-600">{Number(h.target_production || 0).toLocaleString("en-IN")}</td>
                        <td className="p-4 text-right font-mono font-medium text-[#0F1624]">{h.production_meters.toLocaleString("en-IN")}</td>
                        <td className="p-4 text-right font-mono text-red-600">{h.defect_meters.toFixed(1)}</td>
                        <td className="p-4 text-right font-mono text-[#E8820C] font-semibold">{defectPct}%</td>
                        <td className="p-4 text-right font-mono">{h.stopped_looms}</td>
                        <td className="p-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            h.status === "submitted" ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                          }`}>
                            {h.status === "submitted" ? "● Submitted" : "✓ Acknowledged"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}