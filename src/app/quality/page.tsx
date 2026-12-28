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
import { PlanGate } from "@/components/plan-gate";
import type { SubscriptionState } from "@/lib/subscription-state";
import {
  Loader2, X, AlertTriangle, Eye, ChevronDown,
} from "lucide-react";

type QualityDefect = {
  id: string;
  company_id: string;
  defect_date: string;
  shift: "morning" | "afternoon" | "night";
  loom: string;
  defect_meters: number;
  defect_type: "warp" | "weft" | "hole" | "stain" | "oil" | "broken_yarn";
  root_cause?: string;
  corrective_action?: string;
  status: "open" | "investigating" | "closed";
  notes?: string;
  recorded_by?: string;
  created_at: string;
};

export default function QualityPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(true);
  const [gateState, setGateState] = useState<SubscriptionState | null>(null);
  const [userId, setUserId] = useState("");
  const [companies, setCompanies] = useState<DbCompany[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [defect, setDefect] = useState<Partial<QualityDefect> | null>(null);
  const [defects, setDefects] = useState<QualityDefect[]>([]);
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
      if (id) {
        setCompanyId(id);
        localStorage.setItem("jsk_active_company", id);
      }

      // Quality tracking ships with every paid plan, so this only stops
      // accounts with no active subscription at all.
      const gate = await checkFeature(id, "qualityDefects");
      if (!gate.allowed) {
        setAllowed(false);
        setGateState(gate.state);
        setReady(true);
        return;
      }

      // Load defects for active company
      if (id) {
        const { data, error } = await (await getSupabase())
          .from("quality_defects")
          .select("*")
          .eq("company_id", id)
          .order("defect_date", { ascending: false });
        if (!error && data) setDefects(data as QualityDefect[]);
      }

      setReady(true);
    })();
  }, [router]);

  const saveDefect = async () => {
    if (!companyId || !defect) return setMsg("Select company and fill form");
    if (!defect.loom || !defect.defect_meters) return setMsg("Loom and defect meters required");

    setBusy(true);
    setMsg("");
    try {
      const { error } = await (await getSupabase())
        .from("quality_defects")
        .insert({
          company_id: companyId,
          defect_date: defect.defect_date || new Date().toISOString().slice(0, 10),
          shift: defect.shift || "morning",
          loom: defect.loom,
          defect_meters: Number(defect.defect_meters),
          defect_type: defect.defect_type as any,
          root_cause: defect.root_cause,
          corrective_action: defect.corrective_action,
          status: defect.status || "open",
          notes: defect.notes,
          recorded_by: userId,
        });

      if (error) throw error;
      setMsg("✅ Defect recorded successfully!");
      setDefect(null);
      // Refresh defects
      const { data } = await (await getSupabase())
        .from("quality_defects")
        .select("*")
        .eq("company_id", companyId)
        .order("defect_date", { ascending: false });
      setDefects(data as QualityDefect[]);
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Save failed");
    }
    setBusy(false);
  };

  const closeDefect = async (id: string) => {
    if (!confirm("Mark this defect as closed?")) return;
    setBusy(true);
    try {
      const { error } = await (await getSupabase())
        .from("quality_defects")
        .update({ status: "closed" })
        .eq("id", id);

      if (error) throw error;
      setMsg("✅ Defect marked as closed");
      const { data } = await (await getSupabase())
        .from("quality_defects")
        .select("*")
        .eq("company_id", companyId)
        .order("defect_date", { ascending: false });
      setDefects(data as QualityDefect[]);
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Close failed");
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

  if (!allowed) return <PlanGate feature="qualityDefects" title="Quality Defects" state={gateState} />;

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
            <span className="text-muted"> · Quality defect tracking</span>
          </div>
        ) : (
          <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            No company selected.
          </div>
        )}

        {/* Record New Defect Form */}
        <div className="bg-white border border-border rounded-xl p-6 mb-8">
          <h2 className="text-lg font-semibold text-ink mb-4">Record Quality Defect</h2>
          <p className="text-sm text-muted mb-4">Log fabric defects with type, root cause & corrective action</p>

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
                <label className="block text-xs font-medium text-muted mb-1">Defect Date</label>
                <input
                  type="date"
                  value={defect?.defect_date || ""}
                  onChange={(e) => setDefect({ ...defect, defect_date: e.target.value }) }
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Shift</label>
                <select
                  value={defect?.shift || "morning"}
                  onChange={(e) => setDefect({ ...defect, shift: e.target.value as "morning" | "afternoon" | "night" })}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="night">Night</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Loom Number</label>
                <input
                  value={defect?.loom || ""}
                  onChange={(e) => setDefect({ ...defect, loom: e.target.value }) }
                  placeholder="e.g. Loom 7"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Defect (meters)</label>
                <input
                  type="number"
                  value={defect?.defect_meters || ""}
                  onChange={(e) => setDefect({ ...defect, defect_meters: Number(e.target.value) || 0 })}
                  placeholder="e.g. 5.2"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Defect Type</label>
                <select
                  value={defect?.defect_type || "warp"}
                  onChange={(e) => setDefect({ ...defect, defect_type: e.target.value as "warp" | "weft" | "hole" | "stain" | "oil" | "broken_yarn" })}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="warp">Warp</option>
                  <option value="weft">Weft</option>
                  <option value="hole">Hole</option>
                  <option value="stain">Stain</option>
                  <option value="oil">Oil</option>
                  <option value="broken_yarn">Broken Yarn</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Root Cause</label>
                <textarea
                  value={defect?.root_cause || ""}
                  onChange={(e) => setDefect({ ...defect, root_cause: e.target.value }) }
                  rows={1}
                  placeholder="e.g. Worn reed, tension too tight"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Corrective Action</label>
                <textarea
                  value={defect?.corrective_action || ""}
                  onChange={(e) => setDefect({ ...defect, corrective_action: e.target.value }) }
                  rows={1}
                  placeholder="e.g. Replace reed, reset tension"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm resize-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted mb-1">Notes</label>
              <textarea
                value={defect?.notes || ""}
                onChange={(e) => setDefect({ ...defect, notes: e.target.value }) }
                rows={2}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={!defect || busy}
              className={`w-full py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                defect ? "bg-gradient-to-r from-[#E8820C] to-[#D4720A] text-white hover:from-[#D4720A] hover:to-[#C06008] shadow-lg" : "bg-slate-100 text-slate-400 cursor-not-allowed"
              }`}>
              {busy ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Saving…
                </span>
              ) : (
                "Record Defect"
              )}
            </button>
          </form>
        </div>

        {/* Defects History */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h2 className="font-semibold text-[#0F1624]">Quality Defects</h2>
                <p className="text-xs text-slate-500">Track and resolve defects</p>
              </div>
            </div>
            <div className="text-right">
              {defects.length > 0 && (
                <button
                  className="px-4 py-2 bg-red-50 text-red-700 rounded-xl text-sm font-medium border border-red-200 hover:border-red-300 transition-colors"
                >
                  Reset View
                </button>
              )}
            </div>
          </div>

          {msg && (
            <div className="mx-4 mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-sm flex items-center gap-3 animate-slide-in">
              <span className="flex-shrink-0">⚠</span>
              <span>{msg}</span>
            </div>
          )}

          {defects.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-2xl flex items-center justify-center">
                <Eye className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="font-semibold text-[#0F1624] mb-2">No defects recorded</h3>
              <p className="text-sm text-slate-500 mb-6">Record the first quality defect to get started.</p>
              <Link href="/pricing" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E8820C] text-white rounded-xl text-sm font-semibold hover:bg-[#D4720A] transition-colors">
                <X className="w-4 h-4" /> View Plans
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <th className="p-4">Date</th>
                    <th className="p-4">Loom</th>
                    <th className="p-4 text-right">Defect (m)</th>
                    <th className="p-4 text-right">Type</th>
                    <th className="p-4 text-right">Status</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {defects.map((d, i) => (
                    <tr key={i} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-mono font-medium text-[#0F1624]">
                        {d.defect_date}
                      </td>
                      <td className="p-4 font-medium text-[#0F1624]">
                        Loom {d.loom}
                      </td>
                      <td className="p-4 text-right font-mono">
                        {d.defect_meters.toFixed(1)}
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          d.defect_type === "warp" ? "bg-blue-100 text-blue-700" :
                          d.defect_type === "weft" ? "bg-purple-100 text-purple-700" :
                          d.defect_type === "hole" ? "bg-red-100 text-red-600" :
                          d.defect_type === "stain" ? "bg-amber-100 text-amber-700" :
                          d.defect_type === "oil" ? "bg-orange-100 text-orange-700" :
                          "bg-slate-100 text-slate-600"
                        }`}>
                          {d.defect_type.charAt(0).toUpperCase() + d.defect_type.slice(1).replace("_", " ")}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          d.status === "open" ? "bg-red-100 text-red-700" :
                          d.status === "investigating" ? "bg-amber-100 text-amber-700" :
                          "bg-green-100 text-green-700"
                        }`}>
                          {d.status === "open" && "Open"}
                          {d.status === "investigating" && "Investigating"}
                          {d.status === "closed" && "Closed"}
                        </span>
                      </td>
                      <td className="p-4">
                        {d.status !== "closed" ? (
                          <button
                            onClick={() => closeDefect(d.id)}
                            className="px-3 py-1.5 bg-amber-50 text-amber-800 rounded-xl text-xs font-medium hover:bg-amber-100 transition-colors"
                          >
                            Close
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500">Closed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}