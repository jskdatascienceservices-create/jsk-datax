"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, getSupabase } from "@/lib/supabase/client";
import {
  fetchCompanies,
  type DbCompany,
  type DbInventory,
} from "@/lib/supabase/data";
import {
  fetchDashboardData,
  summarizeDashboardProduction,
  type DashboardProduction,
} from "@/lib/supabase/dashboard";
import { requireLoggedIn } from "@/lib/supabase/requireAuth";
import { getProfile } from "@/lib/supabase/subscription";
import { InventorySection } from "@/components/inventory-section";
import { getInventoryStock } from "@/lib/inventory";
import { filterToCurrentWindow, findCurrentWindow, formatShift } from "@/lib/production-window";
import {
  Loader2,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Wifi,
  Waves,
  RefreshCw,
  ChevronDown,
  Menu,
  X,
  Settings,
  Download,
  Upload,
  Share2,
  BarChart3,
  Zap,
  Bot,
  Factory,
} from "lucide-react";

/** One list for both menus, so the phone can never be missing a page. */
const NAV_LINKS: { href: string; label: string }[] = [
  { href: "/upload", label: "Upload" },
  { href: "/setup", label: "Setup" },
  { href: "/shifts", label: "Shifts" },
  { href: "/quality", label: "Quality" },
  { href: "/alerts", label: "Alerts" },
  { href: "/history", label: "History" },
  { href: "/report", label: "Reports" },
  { href: "/ai", label: "AI" },
];

function formatINR(n: number) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${Math.round(n)}`;
}

function defectPct(meters: number, defect: number) {
  if (meters <= 0) return 0;
  return (defect / meters) * 100;
}

function getDefectStatus(pct: number): "optimal" | "watch" | "alert" {
  if (pct <= 1.5) return "optimal";
  if (pct <= 3) return "watch";
  return "alert";
}

function Sidebar({
  sidebarOpen,
  setSidebarOpen,
  logout,
}: {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  logout: () => void;
}) {
  return (
    <div className={`${sidebarOpen ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-xl transform transition-transform duration-300 lg:hidden`}>
      <div className="flex flex-col h-full">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#E8820C] rounded-lg flex items-center justify-center text-white font-extrabold">L</div>
            <span className="font-bold text-[#0F1624]">Loomvex</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="p-2 text-slate-500 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {[
            { href: "/", label: "Dashboard", icon: BarChart3 },
            { href: "/upload", label: "Upload CSV", icon: Upload },
            { href: "/setup", label: "Setup", icon: Settings },
            { href: "/share", label: "Share Report", icon: Share2 },
            { href: "/history", label: "History", icon: BarChart3 },
            { href: "/reports", label: "Reports", icon: Download },
            { href: "/ai", label: "AI Insights", icon: Bot },
            { href: "/pricing", label: "Subscription", icon: Zap },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-orange-50 hover:text-[#E8820C] transition-colors"
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-200">
          <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors">
            <span className="w-5 h-5">🚪</span>
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}

function KPICard({
  title,
  value,
  subtitle,
  icon,
  iconBg,
  trend,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  iconBg: string;
  trend: { value: string; positive: boolean } | null;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:border-slate-300 hover:shadow-md transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</p>
          <p className="text-2xl sm:text-3xl font-bold text-[#0F1624] mt-1">{value}</p>
          <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
          {icon}
        </div>
      </div>
      {trend && (
        <div className="mt-4 flex items-center gap-1">
          <span className={`${trend.positive ? "text-green-600" : "text-red-600"} text-sm font-semibold`}>
            {trend.positive ? "↑" : "↓"} {trend.value}
          </span>
          <span className="text-xs text-slate-500">vs last period</span>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState<DbCompany[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [production, setProduction] = useState<DashboardProduction[]>([]);
  const [inventory, setInventory] = useState<DbInventory[]>([]);
  const [inventoryError, setInventoryError] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<"connected" | "connecting" | "disconnected">("connecting");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const requestId = useRef(0);
  const company = companies.find((c) => c.id === companyId) || null;
  const price = Number(company?.price_per_metre ?? 15);

  const loadCompanyData = useCallback(async (id: string, companyPrice: number) => {
    const request = ++requestId.current;
    setConnectionStatus("connecting");
    try {
      const data = await fetchDashboardData(getSupabase(), id, companyPrice);
      // A slower request must not overwrite a newly selected company's data.
      if (request !== requestId.current) return;
      setProduction(data.production);
      setInventory(data.inventory);
      setInventoryError(data.inventoryError);
      setMsg(data.errors.length ? `Dashboard data is incomplete. ${data.errors.join(" ")}` : "");
      setConnectionStatus(data.errors.length ? "disconnected" : "connected");
      if (!data.errors.length) setLastSync(new Date());
    } catch (error: unknown) {
      if (request !== requestId.current) return;
      const message = error instanceof Error ? error.message : "Failed to load dashboard data";
      setMsg(message);
      setInventoryError(message);
      setConnectionStatus("disconnected");
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const auth = await requireLoggedIn();
        if (cancelled) return;
        if (!auth.ok) {
          router.replace("/login");
          return;
        }
        if (!isSupabaseConfigured()) throw new Error("Supabase not configured");

        const [profile, list] = await Promise.all([getProfile(), fetchCompanies()]);
        if (cancelled) return;
        setCompanies(list);
        // Honor the company selected in Setup, but only if it is accessible.
        const candidates = [localStorage.getItem("jsk_active_company"), profile?.company_id];
        const active = candidates.find((id) => list.some((c) => c.id === id)) || list[0]?.id || "";
        setCompanyId(active);
        if (active) {
          localStorage.setItem("jsk_active_company", active);
          await loadCompanyData(active, Number(list.find((c) => c.id === active)?.price_per_metre ?? 15));
        } else {
          setMsg("No company linked. Complete Sign up or Setup.");
          setConnectionStatus("disconnected");
          setLoading(false);
        }
      } catch (error: unknown) {
        if (cancelled) return;
        setMsg(error instanceof Error ? error.message : "Failed to load dashboard");
        setConnectionStatus("disconnected");
        setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
      requestId.current += 1;
    };
  }, [router, loadCompanyData]);

  const refreshData = useCallback(async () => {
    if (companyId) await loadCompanyData(companyId, price);
  }, [companyId, price, loadCompanyData]);

  useEffect(() => {
    if (!companyId) return;
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refreshData();
    };
    const timer = window.setInterval(refreshWhenVisible, 30_000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [companyId, refreshData]);

  // Escape closes the phone menu, so it is never a trap on a small screen.
  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileNavOpen]);

  // The dashboard is a "right now" view: newest date, newest shift on that date.
  // Older entries stay in the database and are read by History.
  const currentWindow = useMemo(() => findCurrentWindow(production), [production]);
  const currentRows = useMemo(
    () => filterToCurrentWindow(production, currentWindow),
    [production, currentWindow],
  );
  const archivedCount = production.length - currentRows.length;

  const rows = useMemo(() => currentRows.map((row) => {
    const pct = defectPct(row.meters, row.defect_meters);
    return { ...row, pct, status: getDefectStatus(pct) };
  }), [currentRows]);

  const totals = useMemo(() => summarizeDashboardProduction(currentRows), [currentRows]);

  // Inventory alerts use the same estimates and thresholds as the full table.
  const inventoryWithStock = useMemo(() => inventory.map((item) => ({
    ...item,
    stock: getInventoryStock(item),
  })), [inventory]);
  const lowStockItems = inventoryWithStock.filter((item) => ["out", "critical", "low"].includes(item.stock.status));
  const criticalStockItems = lowStockItems.filter((item) => item.stock.status !== "low");

  const onSelectCompany = async (id: string) => {
    const selectedCompany = companies.find((c) => c.id === id);
    if (!selectedCompany) return;
    setCompanyId(id);
    localStorage.setItem("jsk_active_company", id);
    setProduction([]);
    setInventory([]);
    setInventoryError(null);
    setLastSync(null);
    setMsg("");
    setLoading(true);
    await loadCompanyData(id, Number(selectedCompany.price_per_metre));
  };

  const logout = async () => {
    await getSupabase().auth.signOut();
    localStorage.removeItem("jsk_active_company");
    router.replace("/login");
  };

  const exportData = () => {
    const data = {
      company: company?.name,
      date: new Date().toISOString(),
      totals,
      rows,
      inventory,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${company?.name || "loomvex"}-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-[#E8820C]" />
          <p className="text-slate-500">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  const connectionStatusConfig = {
    connected: { color: "text-green-500", bg: "bg-green-50", label: "Live", icon: Wifi },
    connecting: { color: "text-amber-500", bg: "bg-amber-50", label: "Syncing…", icon: RefreshCw },
    disconnected: { color: "text-red-500", bg: "bg-red-50", label: "Offline", icon: Wifi },
  };
  const conn = connectionStatusConfig[connectionStatus];
  const ConnIcon = conn.icon;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} logout={logout} />

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Left: Logo + Mobile Menu */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-slate-500 hover:text-slate-700"
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6" />
            </button>
            <Link href="/" className="flex items-center gap-2">
              <div className="w-9 h-9 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-xl flex items-center justify-center text-white font-extrabold text-base shadow-lg">
                L
              </div>
              <span className="text-[#0F1624] font-bold text-xl tracking-tight hidden sm:inline">Loomvex</span>
            </Link>
          </div>

          {/* Center: Company Selector + Connection Status */}
          <div className="hidden md:flex items-center gap-6">
            {companies.length > 0 && (
              <div className="relative">
                <select
                  value={companyId}
                  onChange={(e) => onSelectCompany(e.target.value)}
                  className="appearance-none bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 pr-10 text-sm font-medium text-[#0F1624] focus:outline-none focus:ring-2 focus:ring-[#E8820C] focus:border-transparent cursor-pointer"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            )}

            {/* Connection Status */}
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${conn.bg}`}>
              <ConnIcon className={`w-4 h-4 ${conn.color} ${connectionStatus === "connecting" ? "animate-spin" : ""}`} />
              <span className={`text-xs font-semibold ${conn.color}`}>{conn.label}</span>
              {lastSync && (
                <span className="text-xs text-slate-500">Updated {lastSync.toLocaleTimeString()}</span>
              )}
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={refreshData}
              disabled={connectionStatus === "connecting"}
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:border-slate-300 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${connectionStatus === "connecting" ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              onClick={exportData}
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:border-slate-300 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            <div className="hidden md:flex items-center gap-2">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-[#0F1624] transition-colors"
                >
                  {link.label}
                </Link>
              ))}
              <Link href="/share" className="px-4 py-2 bg-[#E8820C] text-white rounded-xl text-sm font-semibold shadow-sm hover:bg-[#D4720A] transition-colors">Share</Link>
            </div>
            <button
              onClick={logout}
              className="hidden md:block px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-sm font-semibold hover:bg-slate-200 transition-colors"
            >
              Log out
            </button>

            {/* Phone menu. The links above are desktop-only, so without this
                there is no way to leave the dashboard on a phone. */}
            <button
              onClick={() => setMobileNavOpen((open) => !open)}
              aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileNavOpen}
              aria-controls="mobile-nav"
              className="md:hidden p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
            >
              {mobileNavOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </nav>

        {mobileNavOpen && (
          <div id="mobile-nav" className="md:hidden border-t border-slate-200 bg-white px-4 py-3">
            <div className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileNavOpen(false)}
                  className="px-4 py-3 rounded-xl bg-slate-50 text-sm font-semibold text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <Link
              href="/share"
              onClick={() => setMobileNavOpen(false)}
              className="mt-2 block px-4 py-3 rounded-xl bg-[#E8820C] text-center text-sm font-semibold text-white hover:bg-[#D4720A] transition-colors"
            >
              Share
            </Link>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                onClick={() => { setMobileNavOpen(false); refreshData(); }}
                disabled={connectionStatus === "connecting"}
                className="px-4 py-3 rounded-xl bg-slate-50 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors"
              >
                Refresh
              </button>
              <button
                onClick={() => { setMobileNavOpen(false); exportData(); }}
                className="px-4 py-3 rounded-xl bg-slate-50 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Export
              </button>
            </div>
            <button
              onClick={logout}
              className="mt-2 w-full px-4 py-3 rounded-xl bg-slate-100 text-sm font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
            >
              Log out
            </button>
          </div>
        )}
      </header>

      {/* Alert Banner */}
      {(msg || lowStockItems.length > 0) && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-3">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-3 text-sm">
            {msg && (
              <div className="flex items-center gap-2 text-amber-900 flex-1">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{msg}</span>
              </div>
            )}
            {criticalStockItems.length > 0 && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5 text-red-800">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span className="font-semibold">Critical Stock: {criticalStockItems.length} item(s) ≤ 3 days</span>
                <Link href="/setup" className="text-xs underline hover:text-red-700">View</Link>
              </div>
            )}
            {lowStockItems.length > 0 && criticalStockItems.length === 0 && (
              <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 text-amber-800">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span className="font-semibold">Low Stock: {lowStockItems.length} item(s) ≤ 7 days</span>
                <Link href="/setup" className="text-xs underline hover:text-amber-700">View</Link>
              </div>
            )}
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
            <div>
              <p className="text-xs font-semibold tracking-widest text-[#E8820C] uppercase">Production Dashboard</p>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0F1624] mt-1">{company?.name || "Select a Company"}</h1>
              <p className="text-sm text-slate-500 mt-1">
                {company?.location || "—"}
                {currentWindow
                  ? ` · Showing ${currentWindow.date}, ${formatShift(currentWindow.shift)} shift`
                  : " · No production entries yet"}
              </p>
              {archivedCount > 0 && (
                <p className="text-sm text-slate-500 mt-1">
                  {archivedCount} earlier {archivedCount === 1 ? "entry is" : "entries are"} saved in{" "}
                  <Link href="/history" className="font-semibold text-[#B86208] hover:underline">History</Link>.
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/pricing" className="px-4 py-2 bg-gradient-to-r from-[#E8820C] to-[#D4720A] text-white rounded-xl text-sm font-semibold shadow-sm hover:shadow-md transition-all">
                <Zap className="w-4 h-4 inline mr-1" /> Upgrade Plan
              </Link>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <KPICard
            title="Production"
            value={totals.meters.toLocaleString("en-IN") + " m"}
            subtitle="Total metres produced"
            icon={<Factory className="w-5 h-5" />}
            iconBg="bg-blue-100 text-blue-600"
            trend={null}
          />
          <KPICard
            title="Avg Defect"
            value={totals.avgPct.toFixed(2) + "%"}
            subtitle="Across all looms"
            icon={<AlertTriangle className="w-5 h-5" />}
            iconBg={totals.avgPct <= 1.5 ? "bg-green-100 text-green-600" : totals.avgPct <= 3 ? "bg-amber-100 text-amber-600" : "bg-red-100 text-red-600"}
            trend={null}
          />
          <KPICard
            title="Revenue"
            value={formatINR(totals.revenue)}
            subtitle="Using each entry's saved price"
            icon={<TrendingUp className="w-5 h-5" />}
            iconBg="bg-emerald-100 text-emerald-600"
            trend={null}
          />
          <KPICard
            title="Efficiency"
            value={totals.efficiency === null ? "—" : totals.efficiency.toFixed(1) + "%"}
            subtitle="Saved targets; CSV defaults to 500m/shift"
            icon={<Zap className="w-5 h-5" />}
            iconBg="bg-purple-100 text-purple-600"
            trend={null}
          />
          <KPICard
            title="Data Sync"
            value={connectionStatus === "connected" ? "Online" : connectionStatus === "connecting" ? "Syncing" : "Offline"}
            subtitle={lastSync ? "Last: " + lastSync.toLocaleTimeString() : "No data"}
            icon={<Waves className="w-5 h-5" />}
            iconBg={
              connectionStatus === "connected" ? "bg-green-100 text-green-600" :
              connectionStatus === "connecting" ? "bg-amber-100 text-amber-600" :
              "bg-red-100 text-red-600"
            }
            trend={null}
          />
        </div>

        <InventorySection
          items={inventory}
          companyName={company?.name || "Selected company"}
          companySelected={Boolean(companyId)}
          refreshing={connectionStatus === "connecting"}
          error={inventoryError}
          onRefresh={() => void refreshData()}
        />

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left: Loom × Shift Table */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                  <Factory className="w-5 h-5 text-[#E8820C]" />
                </div>
                <div>
                  <h2 className="font-semibold text-[#0F1624]">Loom × Shift Performance</h2>
                  <p className="text-xs text-slate-500">Real-time production & defect tracking</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 bg-green-50 text-green-700 rounded-full text-xs font-medium">● Live</span>
                <span className="text-xs text-slate-500">Auto-refresh: 30s</span>
              </div>
            </div>

            {rows.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-2xl flex items-center justify-center">
                  <Upload className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="font-semibold text-[#0F1624] mb-2">No Production Data</h3>
                <p className="text-sm text-slate-500 mb-6">Add a production entry in Setup or upload a CSV for this company.</p>
                <Link href="/setup" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E8820C] text-white rounded-xl text-sm font-semibold hover:bg-[#D4720A] transition-colors">
                  <Settings className="w-4 h-4" /> Add Production Entry
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-left text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
                      <th className="p-4">Date</th>
                      <th className="p-4">Loom</th>
                      <th className="p-4">Shift</th>
                      <th className="p-4 text-right">Target (m)</th>
                      <th className="p-4 text-right">Actual (m)</th>
                      <th className="p-4 text-right">Variance</th>
                      <th className="p-4 text-right">Defect %</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const variance = r.meters - r.target_production;
                      const variancePct = r.target_production > 0 ? ((variance / r.target_production) * 100).toFixed(1) : null;
                      return (
                        <tr key={`${r.source}-${r.id}`} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                          <td className="p-4 whitespace-nowrap text-slate-600">{r.production_date}</td>
                          <td className="p-4 font-mono font-medium text-[#0F1624]">{r.loom}</td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              r.shift === "morning" ? "bg-blue-100 text-blue-700" :
                              r.shift === "evening" ? "bg-purple-100 text-purple-700" :
                              "bg-slate-100 text-slate-700"
                            }`}>
                              {r.shift.charAt(0).toUpperCase() + r.shift.slice(1)}
                            </span>
                          </td>
                          <td className="p-4 text-right text-slate-500">{r.target_production.toLocaleString("en-IN")}</td>
                          <td className="p-4 text-right font-medium text-[#0F1624]">{r.meters.toLocaleString("en-IN")}</td>
                          <td className="p-4 text-right">
                            <span className={`font-mono ${variance >= 0 ? "text-green-600" : "text-red-600"}`}>
                              {variance >= 0 ? "+" : ""}{variance}{variancePct === null ? " (no target)" : ` (${variancePct}%)`}
                            </span>
                          </td>
                          <td className="p-4 text-right font-mono">
                            <span className={`font-medium ${r.pct <= 1.5 ? "text-green-600" : r.pct <= 3 ? "text-amber-600" : "text-red-600"}`}>
                              {r.pct.toFixed(2)}%
                            </span>
                          </td>
                          <td className="p-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                              r.status === "optimal" ? "bg-green-100 text-green-700" :
                              r.status === "watch" ? "bg-amber-100 text-amber-700" :
                              "bg-red-100 text-red-700"
                            }`}>
                              {r.status === "optimal" && <CheckCircle className="w-3 h-3" />}
                              {r.status === "watch" && <AlertTriangle className="w-3 h-3" />}
                              {r.status === "alert" && <AlertTriangle className="w-3 h-3" />}
                              {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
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

          {/* Right: Sidebar Cards */}
          <div className="space-y-6">
            {/* Shift Summary */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                </div>
                <h3 className="font-semibold text-[#0F1624]">Shift Summary</h3>
              </div>
              <div className="space-y-3">
                {Object.keys(totals.byShift).length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-4">No shift data yet</p>
                ) : (
                  Object.entries(totals.byShift).map(([shift, m]) => {
                    const pct = totals.meters > 0 ? Math.round((m / totals.meters) * 100) : 0;
                    return (
                      <div key={shift}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="capitalize text-slate-600">{shift}</span>
                          <span className="font-medium text-[#0F1624]">{m.toLocaleString("en-IN")} m</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#E8820C] to-[#FBBF24] rounded-full transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="text-xs text-slate-500 text-right mt-1">{pct}% of total</p>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-500">
                  Total <span className="font-medium text-[#0F1624]">{totals.meters.toLocaleString("en-IN")} m</span> · Revenue at saved rates:{" "}
                  <span className="font-semibold text-[#E8820C]">{formatINR(totals.revenue)}</span>
                </p>
              </div>
            </div>

            {/* Inventory Alerts */}
            {lowStockItems.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-red-600" aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold text-[#0F1624]">Inventory Alerts</h3>
                </div>
                <ul className="space-y-2">
                  {lowStockItems.map((item) => {
                    const critical = item.stock.status !== "low";
                    return (
                      <li
                        key={item.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${critical ? "bg-red-50 border-red-200" : "bg-amber-50 border-amber-200"}`}
                      >
                        <span className={`font-medium break-words ${critical ? "text-red-800" : "text-amber-800"}`}>{item.name}</span>
                        <span className={`text-sm font-semibold whitespace-nowrap ${critical ? "text-red-700" : "text-amber-700"}`}>
                          {item.stock.status === "out" ? "Out of stock" : `${item.stock.daysLabel} left`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <Link href="#inventory" className="mt-3 block text-center text-sm font-medium text-[#B86208] hover:underline">
                  View full inventory →
                </Link>
              </div>
            )}

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
              <h3 className="font-semibold text-[#0F1624] mb-4">Quick Actions</h3>
              <div className="grid grid-cols-2 gap-3">
                <Link href="/upload" className="p-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-center transition-colors">
                  <Upload className="w-6 h-6 mx-auto text-[#E8820C] mb-2" />
                  <p className="text-sm font-medium text-[#0F1624]">Upload CSV</p>
                </Link>
                <Link href="/share" className="p-4 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-xl text-center transition-colors">
                  <Share2 className="w-6 h-6 mx-auto text-[#E8820C] mb-2" />
                  <p className="text-sm font-medium text-[#0F1624]">Share Report</p>
                </Link>
                <Link href="/report" className="p-4 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl text-center transition-colors">
                  <Download className="w-6 h-6 mx-auto text-blue-600 mb-2" />
                  <p className="text-sm font-medium text-[#0F1624]">Download PDF</p>
                </Link>
                <Link href="/ai" className="p-4 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl text-center transition-colors">
                  <Bot className="w-6 h-6 mx-auto text-purple-600 mb-2" />
                  <p className="text-sm font-medium text-[#0F1624]">AI Insights</p>
                </Link>
              </div>
            </div>

            {/* Plan Info */}
            <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl border border-orange-200 p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                  <Zap className="w-5 h-5 text-[#E8820C]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0F1624]">Current Plan</h3>
                  <p className="text-sm text-slate-600">Upgrade for AI & IoT features</p>
                </div>
              </div>
              <Link href="/pricing" className="block w-full text-center py-2 bg-white text-[#E8820C] rounded-xl text-sm font-semibold hover:bg-orange-50 transition-colors">
                View Plans & Upgrade
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}