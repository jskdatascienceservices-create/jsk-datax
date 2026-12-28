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
  upsertCompany,
  replaceInventory,
  type DbCompany,
  type DbInventory,
} from "@/lib/supabase/data";
import { User, LogIn } from "lucide-react";

type Loom = {
  id: string;
  company_id: string;
  loom_number: string;
  target_per_shift: number;
};

type InventoryItem = {
  id?: string;
  name: string;
  quantity: number;
  daily_usage: number;
  unit: string;
};

type ProductionEntry = {
  id?: string;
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

type LoginActivity = {
  id: string;
  user_email: string;
  login_at: string;
  ip_address?: string;
  user_agent?: string;
};

export default function SetupPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(true);
  const [gateState, setGateState] = useState<SubscriptionState | null>(null);
  const [companies, setCompanies] = useState<DbCompany[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [looms, setLooms] = useState<Loom[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [msg, setMsg] = useState("");

  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [price, setPrice] = useState("15");
  const [loomNumber, setLoomNumber] = useState("");
  const [target, setTarget] = useState("500");

  // Inventory form state
  const [invName, setInvName] = useState("");
  const [invQuantity, setInvQuantity] = useState("");
  const [invDailyUsage, setInvDailyUsage] = useState("");
  const [invUnit, setInvUnit] = useState("kg");
  const [editingInvId, setEditingInvId] = useState<string | null>(null);

  // Login activity state
  const [loginActivities, setLoginActivities] = useState<LoginActivity[]>([]);
  const [showLoginActivity, setShowLoginActivity] = useState(false);

  // Production entry state
  const [productionEntries, setProductionEntries] = useState<ProductionEntry[]>([]);
  const [prodDate, setProdDate] = useState(new Date().toISOString().slice(0, 10));
  const [prodShift, setProdShift] = useState<"morning" | "afternoon" | "night">("morning");
  const [prodLoom, setProdLoom] = useState("");
  const [prodTarget, setProdTarget] = useState("");
  const [prodActual, setProdActual] = useState("");
  const [prodDefect, setProdDefect] = useState("");
  const [prodPrice, setProdPrice] = useState("");

  const loadProductionEntries = async (companyId: string) => {
    const { data } = await getSupabase()
      .from("production_entries")
      .select("*")
      .eq("company_id", companyId)
      .order("production_date", { ascending: false });
    setProductionEntries((data || []) as ProductionEntry[]);
  };

  const loadLooms = async (companyId: string) => {
    const { data } = await getSupabase()
      .from("looms")
      .select("*")
      .eq("company_id", companyId)
      .order("loom_number");
    setLooms((data || []) as Loom[]);
  };

  const loadInventory = async (companyId: string) => {
    const { data } = await getSupabase()
      .from("inventory")
      .select("*")
      .eq("company_id", companyId)
      .order("name");
    setInventory((data || []) as InventoryItem[]);
  };

  const loadLoginActivities = async (companyId: string) => {
    const { data } = await getSupabase()
      .from("login_activities")
      .select("user_email, login_at, ip_address, user_agent")
      .eq("company_id", companyId)
      .order("login_at", { ascending: false })
      .limit(50);
    setLoginActivities((data || []) as LoginActivity[]);
  };

  const load = async () => {
    const auth = await requireLoggedIn();
    if (!auth.ok) {
      router.replace("/login");
      return;
    }
    if (!isSupabaseConfigured()) {
      setMsg("Supabase not configured");
      setReady(true);
      return;
    }
    const list = await fetchCompanies();
    setCompanies(list || []);
    const id = localStorage.getItem("jsk_active_company") || list?.[0]?.id || "";
    setSelectedId(id);

    const gate = await checkFeature(id, "dashboard");
    if (!gate.allowed) {
      setAllowed(false);
      setGateState(gate.state);
      setReady(true);
      return;
    }

    if (id) {
      localStorage.setItem("jsk_active_company", id);
      await loadLooms(id);
      await loadInventory(id);
      await loadLoginActivities(id);
      await loadProductionEntries(id);
    }
    setReady(true);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveCompany = async () => {
    if (!name.trim()) return setMsg("Enter company name");
    try {
      const c = await upsertCompany({
        name: name.trim(),
        location: location.trim() || "Bhilwara",
        price_per_metre: Number(price) || 15,
        working_days_per_month: 26,
      });
      localStorage.setItem("jsk_active_company", c.id);
      setSelectedId(c.id);
      setName("");
      setMsg(`✅ Saved ${c.name}`);
      await load();
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Save failed");
    }
  };

  const saveLoom = async () => {
    if (!selectedId) return setMsg("Select company");
    if (!loomNumber.trim()) return setMsg("Enter loom number");
    const { error } = await getSupabase().from("looms").insert({
      company_id: selectedId,
      loom_number: loomNumber.trim(),
      target_per_shift: Number(target) || 500,
    });
    if (error) return setMsg(error.message);
    setLoomNumber("");
    setMsg("✅ Loom added");
    await loadLooms(selectedId);
  };

  const deleteLoom = async (id: string) => {
    if (!confirm("Delete this loom?")) return;
    const { error } = await getSupabase().from("looms").delete().eq("id", id);
    if (error) return setMsg(error.message);
    setMsg("✅ Loom deleted");
    await loadLooms(selectedId);
  };

  const saveInventory = async () => {
    if (!selectedId) return setMsg("Select company");
    if (!invName.trim()) return setMsg("Enter item name");
    if (!invQuantity) return setMsg("Enter quantity");
    if (!invDailyUsage) return setMsg("Enter daily usage");

    const newItem: InventoryItem = {
      name: invName.trim(),
      quantity: Number(invQuantity),
      daily_usage: Number(invDailyUsage),
      unit: invUnit,
    };

    try {
      if (editingInvId) {
        // Update existing
        const { error } = await getSupabase()
          .from("inventory")
          .update(newItem)
          .eq("id", editingInvId);
        if (error) throw error;
        setMsg("✅ Inventory updated");
      } else {
        // Insert new
        const { error } = await getSupabase().from("inventory").insert({
          company_id: selectedId,
          ...newItem,
        });
        if (error) throw error;
        setMsg("✅ Inventory item added");
      }
      setInvName("");
      setInvQuantity("");
      setInvDailyUsage("");
      setEditingInvId(null);
      await loadInventory(selectedId);
      // Notify parent window to refresh dashboard
      if (window.parent !== window) {
        window.parent.postMessage({ type: "REFRESH_DASHBOARD" }, "*");
      }
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Save failed");
    }
  };

  const editInventory = (item: InventoryItem) => {
    setEditingInvId(item.id || null);
    setInvName(item.name);
    setInvQuantity(String(item.quantity));
    setInvDailyUsage(String(item.daily_usage));
    setInvUnit(item.unit);
  };

  const cancelEdit = () => {
    setEditingInvId(null);
    setInvName("");
    setInvQuantity("");
    setInvDailyUsage("");
  };

  const deleteInventory = async (id: string) => {
    if (!confirm("Delete this inventory item?")) return;
    const { error } = await getSupabase().from("inventory").delete().eq("id", id);
    if (error) return setMsg(error.message);
    setMsg("✅ Inventory item deleted");
    await loadInventory(selectedId);
    // Notify parent window to refresh dashboard
    if (window.parent !== window) {
      window.parent.postMessage({ type: "REFRESH_DASHBOARD" }, "*");
    }
  };

  const saveProduction = async () => {
    if (!selectedId) return setMsg("Select company");
    if (!prodLoom) return setMsg("Select loom");
    if (!prodTarget) return setMsg("Enter target production");
    if (!prodActual) return setMsg("Enter actual production");
    if (!prodDefect) return setMsg("Enter defect meters");
    if (!prodPrice) return setMsg("Enter price per metre");

    const actual = Number(prodActual);
    const defect = Number(prodDefect);
    const price = Number(prodPrice);
    const revenue = actual * price;

    try {
      const { error } = await getSupabase().from("production_entries").insert({
        company_id: selectedId,
        production_date: prodDate,
        shift: prodShift,
        loom_number: prodLoom,
        target_production: Number(prodTarget),
        actual_production: actual,
        defect_meters: defect,
        price_per_metre: price,
        revenue,
      });
      if (error) throw error;
      setMsg("✅ Production entry saved");
      setProdTarget("");
      setProdActual("");
      setProdDefect("");
      setProdPrice("");
      setProdLoom("");
      await loadProductionEntries(selectedId);
      // Notify parent window to refresh dashboard
      if (window.parent !== window) {
        window.parent.postMessage({ type: "REFRESH_DASHBOARD" }, "*");
      }
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Save failed");
    }
  };

  const deleteProduction = async (id: string) => {
    if (!confirm("Delete this production entry?")) return;
    const { error } = await getSupabase().from("production_entries").delete().eq("id", id);
    if (error) return setMsg(error.message);
    setMsg("✅ Production entry deleted");
    await loadProductionEntries(selectedId!);
    // Notify parent window to refresh dashboard
    if (window.parent !== window) {
      window.parent.postMessage({ type: "REFRESH_DASHBOARD" }, "*");
    }
  };

  const daysLeft = (item: InventoryItem): number => {
    if (item.daily_usage <= 0) return 999;
    return Math.floor(item.quantity / item.daily_usage);
  };

  if (!allowed) return <PlanGate feature="dashboard" title="Setup" state={gateState} />;

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Checking login…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <nav className="bg-[#0F1624] h-14 px-6 flex items-center justify-between">
        <Link href="/dashboard" className="text-white font-bold">
          Loomvex
        </Link>
        <Link href="/dashboard" className="text-white/70 text-sm">
          Dashboard
        </Link>
      </nav>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <h1 className="text-2xl font-bold">Setup</h1>
        {msg && (
          <div className="text-sm bg-amber-50 text-amber-900 rounded-lg px-3 py-2">{msg}</div>
        )}

        <div className="bg-white border rounded-xl p-5 space-y-3">
          <h2 className="font-semibold">Add company</h2>
          <input
            className="w-full border rounded-lg px-3 py-2 text-sm"
            placeholder="Company name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className="w-full border rounded-lg px-3 py-2 text-sm"
            placeholder="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
          <input
            className="w-full border rounded-lg px-3 py-2 text-sm"
            placeholder="Price per metre"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
          <button
            onClick={saveCompany}
            className="px-4 py-2 bg-[#E8820C] text-white rounded-lg text-sm font-semibold"
          >
            Save company
          </button>
        </div>

        {companies.length > 0 && (
          <div className="bg-white border rounded-xl p-5">
            <h2 className="font-semibold mb-3">Active company</h2>
            <div className="space-y-2">
              {companies.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={async () => {
                    setSelectedId(c.id);
                    localStorage.setItem("jsk_active_company", c.id);
                    await loadLooms(c.id);
                    await loadInventory(c.id);
                    await loadLoginActivities(c.id);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg border text-sm ${
                    selectedId === c.id ? "border-[#E8820C] bg-orange-50" : "border-slate-200"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedId && (
          <>
            <div className="bg-white border rounded-xl p-5 space-y-3">
              <h2 className="font-semibold">Looms (target m/shift)</h2>
              <div className="grid grid-cols-2 gap-2">
                <input
                  className="border rounded-lg px-3 py-2 text-sm"
                  placeholder="Loom no"
                  value={loomNumber}
                  onChange={(e) => setLoomNumber(e.target.value)}
                />
                <input
                  className="border rounded-lg px-3 py-2 text-sm"
                  placeholder="Target"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                />
              </div>
              <button
                onClick={saveLoom}
                className="px-4 py-2 bg-[#0F1624] text-white rounded-lg text-sm font-semibold"
              >
                Add loom
              </button>
              <ul className="text-sm space-y-1">
                {looms.map((l) => (
                  <li key={l.id} className="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                    <span>Loom {l.loom_number} · target {l.target_per_shift} m</span>
                    <button
                      onClick={() => deleteLoom(l.id)}
                      className="text-red-500 hover:text-red-700 text-xs"
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Production Entry Section */}
            <div className="bg-white border rounded-xl p-5 space-y-3">
              <h2 className="font-semibold">Production Entry (Target / Actual / Defect / Revenue)</h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Date</label>
                  <input
                    type="date"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    value={prodDate}
                    onChange={(e) => setProdDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Shift</label>
                  <select
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    value={prodShift}
                    onChange={(e) => setProdShift(e.target.value as "morning" | "afternoon" | "night")}
                  >
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="night">Night</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Loom</label>
                  <select
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    value={prodLoom}
                    onChange={(e) => setProdLoom(e.target.value)}
                  >
                    <option value="">Select loom</option>
                    {looms.map((l) => (
                      <option key={l.id} value={l.loom_number}>{l.loom_number}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Target Production (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    value={prodTarget}
                    onChange={(e) => setProdTarget(e.target.value)}
                    placeholder="e.g. 500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Actual Production (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    value={prodActual}
                    onChange={(e) => setProdActual(e.target.value)}
                    placeholder="e.g. 520"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Defect (meters)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    value={prodDefect}
                    onChange={(e) => setProdDefect(e.target.value)}
                    placeholder="e.g. 5.2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Defect %</label>
                  <input
                    type="text"
                    readOnly
                    className="w-full border rounded-lg px-3 py-2 text-sm bg-slate-50 text-[#E8820C] font-semibold"
                    value={prodActual && prodDefect ? ((Number(prodDefect) / Number(prodActual)) * 100).toFixed(2) + "%" : "—"}
                    placeholder="Auto-calculated"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Price per Metre (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    placeholder="e.g. 15.50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Revenue (₹)</label>
                  <input
                    type="text"
                    readOnly
                    className="w-full border rounded-lg px-3 py-2 text-sm bg-slate-50 text-green-700 font-semibold"
                    value={prodActual && prodPrice ? (Number(prodActual) * Number(prodPrice)).toLocaleString("en-IN") : "—"}
                    placeholder="Auto-calculated"
                  />
                </div>
              </div>
              <button
                onClick={saveProduction}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold"
              >
                Save Production Entry
              </button>
              <ul className="text-sm space-y-1 max-h-48 overflow-y-auto">
                {productionEntries.length === 0 ? (
                  <li className="text-slate-500 text-center py-4">No production entries yet</li>
                ) : (
                  productionEntries.map((p) => (
                    <li key={p.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">{p.production_date} · {p.shift} · Loom {p.loom_number}</span>
                          <span className="text-xs text-slate-500">Target: {p.target_production}m</span>
                          <span className="text-xs text-[#E8820C]">Actual: {p.actual_production}m</span>
                          <span className="text-xs text-red-600">Defect: {p.defect_meters}m ({((p.defect_meters / p.actual_production) * 100).toFixed(2)}%)</span>
                          <span className="text-xs text-green-700 font-semibold">₹{p.revenue.toLocaleString("en-IN")}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => deleteProduction(p.id!)}
                        className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                      >
                        Delete
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div id="inventory" className="bg-white border rounded-xl p-5 space-y-3 scroll-mt-20">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Inventory (Yarn / Supplies)</h2>
                {editingInvId && (
                  <button onClick={cancelEdit} className="text-sm text-slate-500 hover:text-slate-700">
                    Cancel edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  className="border rounded-lg px-3 py-2 text-sm"
                  placeholder="Item name (e.g., Cotton Yarn 40s)"
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                />
                <select
                  className="border rounded-lg px-3 py-2 text-sm"
                  value={invUnit}
                  onChange={(e) => setInvUnit(e.target.value)}
                >
                  <option value="kg">kg</option>
                  <option value="m">metres</option>
                  <option value="pcs">pieces</option>
                  <option value="cones">cones</option>
                  <option value="litres">litres</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  className="border rounded-lg px-3 py-2 text-sm"
                  placeholder="Quantity"
                  value={invQuantity}
                  onChange={(e) => setInvQuantity(e.target.value)}
                />
                <input
                  type="number"
                  step="0.1"
                  className="border rounded-lg px-3 py-2 text-sm"
                  placeholder="Daily usage"
                  value={invDailyUsage}
                  onChange={(e) => setInvDailyUsage(e.target.value)}
                />
              </div>
              <button
                onClick={saveInventory}
                className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold"
              >
                {editingInvId ? "Update Item" : "Add Item"}
              </button>

              <ul className="text-sm space-y-1">
                {inventory.length === 0 ? (
                  <li className="text-slate-500 text-center py-4">No inventory items yet</li>
                ) : (
                  inventory.map((item) => {
                    const days = daysLeft(item);
                    const isCritical = days <= 3;
                    const isLow = days <= 7 && days > 3;
                    return (
                      <li key={item.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium truncate">{item.name}</span>
                            <span className="text-xs text-slate-500">({item.quantity} {item.unit})</span>
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                              isCritical ? "bg-red-100 text-red-700" :
                              isLow ? "bg-amber-100 text-amber-700" :
                              "bg-green-100 text-green-700"
                            }`}>
                              {days <= 0 ? "Out of stock" : `${days} days left`}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500">Daily usage: {item.daily_usage} {item.unit}/day</div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => editInventory(item)}
                            className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteInventory(item.id!)}
                            className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                          >
                            Delete
                          </button>
                        </div>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>

            {/* Login Activity Section */}
            <div className="bg-white border rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold flex items-center gap-2">
                  <User className="w-5 h-5 text-[#E8820C]" />
                  Login Activity (Last 50)
                </h2>
              </div>
              {loginActivities.length === 0 ? (
                <div className="text-slate-500 text-center py-4 text-sm">
                  No login activity recorded yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {loginActivities.map((activity, i) => (
                    <div key={i} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg gap-2">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <LogIn className="w-5 h-5 text-slate-400 flex-shrink-0" />
                        <div className="min-w-0">
                          <div className="font-medium truncate">{activity.user_email}</div>
                          <div className="text-xs text-slate-500">
                            {new Date(activity.login_at).toLocaleString("en-IN", {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        </div>
                      </div>
                      {activity.ip_address && (
                        <span className="text-xs text-slate-500 font-mono flex-shrink-0">
                          {activity.ip_address}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

          </>
        )}
      </main>
    </div>
  );
}