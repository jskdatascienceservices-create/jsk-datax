"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  calcDefectRate,
  calcDaysRemaining,
  getStockStatus,
  getDefectStatus,
  formatINR,
  formatNumber,
} from "@/lib/calculations";
import { fetchCompanies, type DbCompany } from "@/lib/supabase/data";
import { fetchDashboardData, summarizeDashboardProduction } from "@/lib/supabase/dashboard";
import { filterToCurrentWindow, findCurrentWindow, formatShift } from "@/lib/production-window";
import { buildShiftReport, displayPhone, normalizeIndianPhone, waLink } from "@/lib/whatsapp";
import { getInventoryStock } from "@/lib/inventory";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { checkFeature } from "@/lib/supabase/subscription";
import { PlanGate } from "@/components/plan-gate";
import { requireLoggedIn } from "@/lib/supabase/requireAuth";
import type { SubscriptionState } from "@/lib/subscription-state";

type Recipient = { id: string; name: string; phone: string; role: string | null };

export default function SharePage() {
  const router = useRouter();
  const [company, setCompany] = useState<DbCompany | null>(null);
  const [loading, setLoading] = useState(true);
  const [totalMeters, setTotalMeters] = useState(0);
  const [avgDefect, setAvgDefect] = useState(0);
  const [revenue, setRevenue] = useState(0);
  const [rows, setRows] = useState<
    { loom: string; shift: string; meters: number; rate: number; status: string }[]
  >([]);
  const [inventory, setInventory] = useState<
    { name: string; days: number; status: string }[]
  >([]);
  const [copied, setCopied] = useState(false);
  const [dateStr, setDateStr] = useState("");
  const [shiftLabel, setShiftLabel] = useState("");
  const [target, setTarget] = useState(0);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [msg, setMsg] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [allowed, setAllowed] = useState(true);
  const [gateState, setGateState] = useState<SubscriptionState | null>(null);

  const loadRecipients = async (cid: string) => {
    const { data, error } = await getSupabase()
      .from("whatsapp_recipients")
      .select("id, name, phone, role")
      .eq("company_id", cid)
      .eq("active", true)
      .order("created_at");
    if (error) {
      setMsg(`Could not load recipients: ${error.message}`);
      return;
    }
    setRecipients((data || []) as Recipient[]);
  };

  useEffect(() => {
    (async () => {
      // Every other page does this first. Without it a signed-out visitor
      // landed on a half-rendered share page reading "No company data in
      // Supabase" instead of the login form. Row-level security meant they
      // could see nothing of any mill's, but it is still the wrong page to be
      // looking at, and the plan gate below was skipped entirely.
      const auth = await requireLoggedIn();
      if (!auth.ok) {
        router.replace("/login");
        return;
      }
      if (!isSupabaseConfigured()) {
        setLoading(false);
        return;
      }
      const list = await fetchCompanies();
      const activeId = localStorage.getItem("jsk_active_company");
      const active = list.find((c) => c.id === activeId) || list[0] || null;
      setCompany(active);
      if (!active) {
        setLoading(false);
        return;
      }
      setCompanyId(active.id);

      const gate = await checkFeature(active.id, "shareReport");
      if (!gate.allowed) {
        setAllowed(false);
        setGateState(gate.state);
        setLoading(false);
        return;
      }

      // Reads BOTH production tables. Reading only the CSV table is why Setup
      // entries never reached the WhatsApp message.
      const data = await fetchDashboardData(
        getSupabase(),
        active.id,
        Number(active.price_per_metre) || 15,
      );
      if (data.errors.length) setMsg(data.errors.join(" "));

      // Same window the dashboard shows: newest date, newest shift on it. The
      // owner should get the shift that just ended, not a running total.
      const window = findCurrentWindow(data.production);
      const current = filterToCurrentWindow(data.production, window);
      const totals = summarizeDashboardProduction(current);

      setDateStr(window?.date || "");
      setShiftLabel(window ? formatShift(window.shift) : "");
      setTotalMeters(totals.meters);
      setAvgDefect(totals.avgPct);
      setRevenue(totals.revenue);
      setTarget(totals.target);

      setRows(
        current.map((p) => {
          const rate = calcDefectRate(Number(p.defect_meters), Number(p.meters));
          return {
            loom: p.loom,
            shift: p.shift,
            meters: Number(p.meters),
            rate,
            status: getDefectStatus(rate),
          };
        })
      );

      setInventory(
        data.inventory.map((i) => {
          const stock = getInventoryStock({
            quantity: Number(i.quantity),
            daily_usage: Number(i.daily_usage),
          });
          return {
            name: i.name,
            days: Math.floor(stock.daysRemaining ?? 0),
            status:
              stock.status === "critical" || stock.status === "out" ? "low"
              : stock.status === "low" ? "warn" : "ok",
          };
        })
      );

      await loadRecipients(active.id);
      setLoading(false);
    })();
  }, []);

  const whatsappText = company
    ? buildShiftReport({
        companyName: company.name,
        date: dateStr,
        shift: shiftLabel,
        meters: totalMeters,
        defectPct: avgDefect,
        revenue,
        target,
        lowStock: inventory
          .filter((i) => i.status === "low")
          .map((i) => ({ name: i.name, days: i.days })),
        dashboardUrl:
          typeof window !== "undefined" ? `${window.location.origin}/share` : undefined,
      })
    : "";

  const copyWhatsApp = () => {
    navigator.clipboard.writeText(whatsappText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  /** Opens WhatsApp with one person already chosen, so no contact hunting. */
  const sendTo = (phone: string) => {
    window.open(waLink(phone, whatsappText), "_blank");
  };

  const addRecipient = async () => {
    setMsg("");
    const name = newName.trim();
    if (!name) return setMsg("Enter a name.");
    const phone = normalizeIndianPhone(newPhone);
    if (!phone.ok) return setMsg(phone.error);
    if (!companyId) return setMsg("No company selected.");

    const { error } = await getSupabase()
      .from("whatsapp_recipients")
      .insert({ company_id: companyId, name, phone: phone.e164 });
    if (error) {
      setMsg(
        error.code === "23505"
          ? "That number is already on the list."
          : `Could not save: ${error.message}`,
      );
      return;
    }
    setNewName("");
    setNewPhone("");
    await loadRecipients(companyId);
  };

  const removeRecipient = async (id: string) => {
    const { error } = await getSupabase()
      .from("whatsapp_recipients")
      .delete()
      .eq("id", id);
    if (error) return setMsg(`Could not remove: ${error.message}`);
    await loadRecipients(companyId);
  };

  if (!allowed) return <PlanGate feature="shareReport" title="WhatsApp Reports" state={gateState} />;

  return (
    <div className="min-h-screen bg-surface">
      <nav className="bg-ink h-14 px-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-saffron rounded-lg flex items-center justify-center text-white text-xs font-extrabold">
            L
          </div>
          <span className="text-white font-bold text-sm">Loomvex</span>
        </div>
        <div className="flex gap-3 text-sm">
          <Link href="/dashboard" className="text-white/60 hover:text-white">
            Full dashboard
          </Link>
          <span className="text-white/40">Owner view</span>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {loading ? (
          <p className="text-muted">Loading from cloud…</p>
        ) : !company ? (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm">
            No company data in Supabase. Upload Companies + Production CSV first.
          </div>
        ) : (
          <>
            <h1 className="text-xl font-bold text-ink">{company.name}</h1>
            <p className="text-sm text-muted mb-6">
              {company.location} · {dateStr || "No entries yet"}{shiftLabel ? ` · ${shiftLabel} shift` : ""}
            </p>

            <div className="grid grid-cols-2 gap-3 mb-6">
              <Card label="Production" value={`${formatNumber(totalMeters)} m`} />
              <Card label="Revenue" value={formatINR(revenue)} highlight />
              <Card label="Avg Defect" value={`${avgDefect}%`} />
              <Card
                label="Alerts"
                value={String(rows.filter((r) => r.status === "alert").length)}
                danger
              />
            </div>

            {rows.length > 0 && (
              <div className="bg-white border border-border rounded-xl p-4 mb-4">
                <div className="text-sm font-semibold mb-3">Loom × Shift</div>
                {rows.map((r, i) => (
                  <div key={i} className="flex justify-between text-sm border-b border-border/50 py-2">
                    <span>
                      Loom {r.loom} · <span className="capitalize">{r.shift}</span>
                    </span>
                    <span>
                      {r.meters} m ·{" "}
                      <span
                        className={
                          r.status === "alert"
                            ? "text-red-600 font-semibold"
                            : r.status === "watch"
                            ? "text-amber-600"
                            : "text-green-600"
                        }
                      >
                        {r.rate}%
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}

            {inventory.length > 0 && (
              <div className="bg-white border border-border rounded-xl p-4 mb-6">
                <div className="text-sm font-semibold mb-3">Stock (days left)</div>
                {inventory.map((i, idx) => (
                  <div key={idx} className="flex justify-between text-sm py-1">
                    <span>{i.name}</span>
                    <span
                      className={
                        i.status === "low"
                          ? "text-red-600 font-semibold"
                          : i.status === "warn"
                          ? "text-amber-600"
                          : "text-green-600"
                      }
                    >
                      {i.days} days
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Send to a saved person: one tap, no contact hunting. */}
            <div className="bg-white border border-border rounded-xl p-4 mb-4">
              <div className="text-sm font-semibold mb-1">Send this report</div>
              <p className="text-xs text-muted mb-3">
                Opens WhatsApp with the message ready. Tap send.
              </p>

              {recipients.length === 0 ? (
                <p className="text-sm text-muted mb-3">
                  No one saved yet. Add the owner or supervisor below.
                </p>
              ) : (
                <div className="space-y-2 mb-3">
                  {recipients.map((r) => (
                    <div key={r.id} className="flex items-center gap-2">
                      <button
                        onClick={() => sendTo(r.phone)}
                        className="flex-1 flex items-center justify-between px-4 py-3 bg-[#25D366] text-white rounded-xl text-sm font-semibold hover:bg-[#1da851] transition-colors"
                      >
                        <span>Send to {r.name}</span>
                        <span className="text-white/80 text-xs whitespace-nowrap shrink-0">
                          {displayPhone(r.phone)}
                        </span>
                      </button>
                      <button
                        onClick={() => removeRecipient(r.id)}
                        aria-label={`Remove ${r.name}`}
                        className="px-3 py-3 text-slate-400 hover:text-red-600 transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-border">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Name (e.g. Owner)"
                  className="flex-1 px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-saffron"
                />
                <input
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="98765 43210"
                  inputMode="numeric"
                  className="flex-1 px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-saffron"
                />
                <button
                  onClick={addRecipient}
                  className="px-4 py-2 bg-ink text-white rounded-lg text-sm font-semibold"
                >
                  Add
                </button>
              </div>
              {msg && <p className="text-xs text-red-600 mt-2">{msg}</p>}
            </div>

            <button
              onClick={copyWhatsApp}
              className="w-full px-4 py-3 bg-slate-100 text-ink rounded-xl text-sm font-semibold hover:bg-slate-200 transition-colors"
            >
              {copied ? "✅ Copied" : "📋 Copy message instead"}
            </button>

            <details className="mt-6">
              <summary className="text-xs text-muted cursor-pointer">Preview the message</summary>
              <pre className="mt-2 p-3 bg-slate-50 border border-border rounded-lg text-xs whitespace-pre-wrap font-sans text-slate-700">
                {whatsappText}
              </pre>
            </details>
          </>
        )}
      </main>
    </div>
  );
}

function Card({
  label,
  value,
  highlight,
  danger,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  danger?: boolean;
}) {
  return (
    <div className="bg-white border border-border rounded-xl p-4">
      <div className="text-[11px] text-muted">{label}</div>
      <div
        className={`text-2xl font-bold font-mono ${
          highlight ? "text-saffron" : danger ? "text-red-600" : "text-ink"
        }`}
      >
        {value}
      </div>
    </div>
  );
}