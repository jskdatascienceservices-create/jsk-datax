"use client";

import { useState, useEffect } from "react";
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
  Loader2, ChevronDown, CheckCircle, FileText, AlertCircle,
} from "lucide-react";

type ShiftHandover = {
  id: string;
  company_id: string;
  shift_date: string;
  shift: "morning" | "afternoon" | "night";
  submitted_by: string;
  target_production: number;
  production_meters: number;
  defect_meters: number;
  stopped_looms: number;
  stoppage_reason?: string;
  material_shortage?: string;
  maintenance_issue?: string;
  notes?: string;
  status: "submitted" | "acknowledged";
  acknowledged_by?: string;
  acknowledged_at?: string;
  created_at: string;
};

export default function ShiftsPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(true);
  const [gateState, setGateState] = useState<SubscriptionState | null>(null);
  const [userId, setUserId] = useState("");
  const [companies, setCompanies] = useState<DbCompany[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [handover, setHandover] = useState<Partial<ShiftHandover> | null>(null);
  const [handovers, setHandovers] = useState<ShiftHandover[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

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

      // Shift handover is included from Basic upward; this blocks users with no plan.
      const gate = await checkFeature(id, "shiftHandover");
      if (!gate.allowed) {
        setAllowed(false);
        setGateState(gate.state);
        setReady(true);
        return;
      }

      if (id) {
        setCompanyId(id);
        localStorage.setItem("jsk_active_company", id);
      }

      // Load handovers for active company
      if (id) {
        const { data, error } = await (await getSupabase())
          .from("shift_handovers")
          .select("*")
          .eq("company_id", id)
          .order("shift_date", { ascending: false });
        if (!error && data) setHandovers(data as ShiftHandover[]);
      }

      setReady(true);
    })();
  }, [router]);

  const saveHandover = async () => {
    if (!companyId || !handover) return setMsg("Select company and fill form");
    if (!handover.shift_date || !handover.shift) return setMsg("Date and shift required");

    setBusy(true);
    setMsg("");
    try {
      const { error } = await (await getSupabase())
        .from("shift_handovers")
        .insert({
          company_id: companyId,
          shift_date: handover.shift_date,
          shift: handover.shift,
          target_production: Number(handover.target_production) || 0,
          production_meters: Number(handover.production_meters) || 0,
          defect_meters: Number(handover.defect_meters) || 0,
          stopped_looms: Number(handover.stopped_looms) || 0,
          stoppage_reason: handover.stoppage_reason,
          material_shortage: handover.material_shortage,
          maintenance_issue: handover.maintenance_issue,
          notes: handover.notes,
          status: "submitted",
          submitted_by: userId,
        });

      if (error) throw error;
      setMsg("✅ Shift handover recorded successfully!");
      setHandover(null);
      // Refresh handovers
      const { data } = await (await getSupabase())
        .from("shift_handovers")
        .select("*")
        .eq("company_id", companyId)
        .order("shift_date", { ascending: false });
      setHandovers(data as ShiftHandover[]);
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Save failed");
    }
    setBusy(false);
  };

  const acknowledgeHandover = async (id: string) => {
    if (!confirm("Acknowledge this shift handover?")) return;
    setBusy(true);
    try {
      const { error } = await (await getSupabase())
        .from("shift_handovers")
        .update({
          status: "acknowledged",
          acknowledged_by: userId,
          acknowledged_at: new Date().toISOString()
        })
        .eq("id", id);

      if (error) throw error;
      setMsg("✅ Shift handover acknowledged");
      const { data } = await (await getSupabase())
        .from("shift_handovers")
        .select("*")
        .eq("company_id", companyId)
        .order("shift_date", { ascending: false });
      setHandovers(data as ShiftHandover[]);
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Acknowledge failed");
    }
    setBusy(false);
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        Checking login…
      </div>
    );
  }

  if (!allowed) return <PlanGate feature="shiftHandover" title="Shift Handover" state={gateState} />;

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
            <span className="text-muted"> · Shift handover tracking</span>
          </div>
        ) : (
          <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            No company selected.
          </div>
        )}

        {/* Record New Handover Form */}
        <div className="bg-white border border-border rounded-xl p-6 mb-8">
          <h2 className="text-lg font-semibold text-ink mb-4">Record Shift Handover</h2>
          <p className="text-sm text-muted mb-4">Log production, defects, stoppages & handover notes for the next shift</p>

          <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Company</label>
                <select
                  disabled
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500"
                >
                  <option value="">—</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Shift Date</label>
                <input
                  type="date"
                  value={handover?.shift_date || ""}
                  onChange={(e) => setHandover({ ...handover, shift_date: e.target.value }) }
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Shift</label>
                <select
                  value={handover?.shift || "morning"}
                  onChange={(e) => setHandover({ ...handover, shift: e.target.value as "morning" | "afternoon" | "night" })}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="night">Night</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Target Production (m/shift)</label>
                <input
                  type="number"
                  value={handover?.target_production || ""}
                  onChange={(e) => setHandover({ ...handover, target_production: Number(e.target.value) || 0 })}
                  placeholder="e.g. 500"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Actual Production (meters)</label>
                <input
                  type="number"
                  value={handover?.production_meters || ""}
                  onChange={(e) => setHandover({ ...handover, production_meters: Number(e.target.value) || 0 })}
                  placeholder="e.g. 520"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Defect (meters)</label>
                <input
                  type="number"
                  value={handover?.defect_meters || ""}
                  onChange={(e) => setHandover({ ...handover, defect_meters: Number(e.target.value) || 0 })}
                  placeholder="e.g. 5.2"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Defect %</label>
                <input
                  type="text"
                  value={
                    handover && handover.production_meters && handover.defect_meters
                      ? ((handover.defect_meters / handover.production_meters) * 100).toFixed(2) + "%"
                      : ""
                  }
                  readOnly
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-slate-50 text-[#E8820C] font-semibold"
                  placeholder="Auto-calculated"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Stopped Looms</label>
                <input
                  type="number"
                  value={handover?.stopped_looms || ""}
                  onChange={(e) => setHandover({ ...handover, stopped_looms: Number(e.target.value) || 0 })}
                  placeholder="e.g. 2"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Stoppage Reason</label>
                <textarea
                  value={handover?.stoppage_reason || ""}
                  onChange={(e) => setHandover({ ...handover, stoppage_reason: e.target.value }) }
                  rows={1}
                  placeholder="e.g. Power failure 30min"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Material Shortage</label>
                <textarea
                  value={handover?.material_shortage || ""}
                  onChange={(e) => setHandover({ ...handover, material_shortage: e.target.value }) }
                  rows={1}
                  placeholder="e.g. Yarn lot 40s low"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm resize-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Maintenance Issue</label>
                <textarea
                  value={handover?.maintenance_issue || ""}
                  onChange={(e) => setHandover({ ...handover, maintenance_issue: e.target.value }) }
                  rows={1}
                  placeholder="e.g. Loom 3 bearing noise"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Notes</label>
                <textarea
                  value={handover?.notes || ""}
                  onChange={(e) => setHandover({ ...handover, notes: e.target.value }) }
                  rows={2}
                  placeholder="Any additional info for next shift..."
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm resize-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!handover || busy}
              className={`w-full py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                handover ? "bg-gradient-to-r from-[#E8820C] to-[#D4720A] text-white hover:from-[#D4720A] hover:to-[#C06008] shadow-lg" : "bg-slate-100 text-slate-400 cursor-not-allowed"
              }`}>
              {busy ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Saving…
                </span>
              ) : (
                "Record Handover"
              )}
            </button>
          </form>
        </div>

        {/* Handovers History */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="font-semibold text-[#0F1624]">Shift Handovers</h2>
                <p className="text-xs text-slate-500">Track shift-to-shift transitions</p>
              </div>
            </div>
          </div>

          {msg && (
            <div className="mx-4 mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-sm flex items-center gap-3 animate-slide-in">
              <span className="flex-shrink-0">⚠</span>
              <span>{msg}</span>
            </div>
          )}

          {handovers.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-2xl flex items-center justify-center">
                <FileText className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="font-semibold text-[#0F1624] mb-2">No handovers recorded</h3>
              <p className="text-sm text-slate-500 mb-6">Record the first shift handover to get started.</p>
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
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {handovers.map((h, i) => {
                    const defectPct = h.production_meters > 0 ? ((h.defect_meters / h.production_meters) * 100).toFixed(2) : "0.00";
                    return (
                      <tr key={i} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                        <td className="p-4 font-mono font-medium text-[#0F1624]">
                          {new Date(h.shift_date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            h.shift === "morning" ? "bg-blue-100 text-blue-700" :
                            h.shift === "afternoon" ? "bg-purple-100 text-purple-700" :
                            "bg-slate-100 text-slate-700"
                          }`}>
                            {h.shift.charAt(0).toUpperCase() + h.shift.slice(1)}
                          </span>
                        </td>
                        <td className="p-4 text-right font-mono font-medium text-slate-600">{Number(h.target_production || 0).toLocaleString("en-IN")}</td>
                        <td className="p-4 text-right font-mono font-medium text-[#0F1624]">{h.production_meters.toLocaleString("en-IN")}</td>
                        <td className="p-4 text-right font-mono">{h.defect_meters.toFixed(1)}</td>
                        <td className="p-4 text-right font-mono text-[#E8820C] font-semibold">{defectPct}%</td>
                        <td className="p-4 text-right font-mono">{h.stopped_looms}</td>
                        <td className="p-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            h.status === "submitted" ? "bg-red-100 text-red-700" :
                            "bg-green-100 text-green-700"
                          }`}>
                            {h.status === "submitted" ? (
                              <>
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                                Submitted
                              </>
                            ) : (
                              <>
                                <CheckCircle className="w-3 h-3" />
                                Acknowledged
                              </>
                            )}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {h.status === "submitted" && (
                              <button
                                onClick={() => acknowledgeHandover(h.id)}
                                className="px-3 py-1.5 bg-green-50 text-green-800 rounded-xl text-xs font-medium hover:bg-green-100 transition-colors"
                              >
                                Acknowledge
                              </button>
                            )}
                            {h.status === "acknowledged" && (
                              <span className="px-3 py-1.5 bg-green-50 text-green-800 rounded-xl text-xs font-medium">
                                Acknowledged
                              </span>
                            )}
                          </div>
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