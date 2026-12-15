"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle, Info, Package, RefreshCw, Settings } from "lucide-react";
import { getInventoryStock } from "@/lib/inventory";
import type { DbInventory } from "@/lib/supabase/data";

type InventorySectionProps = {
  items: DbInventory[];
  companyName: string;
  companySelected: boolean;
  refreshing: boolean;
  error: string | null;
  onRefresh: () => void;
};

const FOOTNOTE =
  "Estimated days = quantity ÷ daily usage. Critical: 3 days or less; low: more than 3 and up to 7 days. Set daily usage above zero to estimate remaining stock.";

function StatusBadge({ status, label }: { status: string; label: string }) {
  const critical = status === "out" || status === "critical";
  const attention = status === "low" || status === "invalid";
  const Icon = critical || attention ? AlertTriangle : status === "healthy" ? CheckCircle : Info;
  const tone = critical
    ? "bg-red-50 text-red-800"
    : attention
      ? "bg-amber-50 text-amber-800"
      : status === "healthy"
        ? "bg-green-50 text-green-800"
        : "bg-slate-100 text-slate-700";
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${tone}`}>
      <Icon className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

export function InventorySection({
  items,
  companyName,
  companySelected,
  refreshing,
  error,
  onRefresh,
}: InventorySectionProps) {
  const rows = [...items]
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map((item) => ({ item, stock: getInventoryStock(item) }));

  return (
    <section
      id="inventory"
      aria-labelledby="inventory-heading"
      className="mb-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden scroll-mt-20"
    >
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <Package className="w-5 h-5 text-[#E8820C]" aria-hidden="true" />
          </div>
          <div>
            <h2 id="inventory-heading" className="font-semibold text-[#0F1624]">Inventory</h2>
            <p className="text-xs text-slate-500">
              {companySelected
                ? `${companyName} · Saved in Setup · Refreshes every 30s while this tab is visible`
                : "Select a company to view its inventory"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {companySelected && !error && (
            <span className="text-xs text-slate-500 mr-1">{items.length} {items.length === 1 ? "item" : "items"}</span>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing || !companySelected}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8820C]"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
            {refreshing ? "Refreshing…" : "Refresh inventory"}
          </button>
          <Link
            href="/setup#inventory"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#E8820C] text-white text-sm font-semibold hover:bg-[#D4720A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8820C] focus-visible:ring-offset-2"
          >
            <Settings className="w-4 h-4" aria-hidden="true" /> Manage Inventory
          </Link>
        </div>
      </div>

      {error ? (
        <div role="alert" className="p-6 bg-amber-50 text-sm text-amber-900">
          <p className="font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" /> Inventory could not be loaded
          </p>
          <p className="mt-2 break-words">{error}</p>
          <p className="mt-2">Use Refresh inventory to retry. Your saved items have not been changed.</p>
        </div>
      ) : !companySelected ? (
        <p className="p-8 text-center text-sm text-slate-500">Choose a company above, or complete Setup first.</p>
      ) : rows.length === 0 ? (
        <div className="p-8 text-center">
          <Package className="w-10 h-10 mx-auto mb-3 text-slate-300" aria-hidden="true" />
          <h3 className="font-semibold text-[#0F1624]">No inventory items yet</h3>
          <p className="text-sm text-slate-500 mt-2">
            Add yarn, oil, or other supplies in Setup. Saved items will appear here when you return to the dashboard.
          </p>
          <Link href="/setup#inventory" className="inline-block mt-3 text-sm font-semibold text-[#B86208] hover:underline">
            Add inventory in Setup →
          </Link>
        </div>
      ) : (
        <>
          {/* Phone: one card per item, so status stays visible without sideways scrolling. */}
          <ul className="md:hidden divide-y divide-slate-100">
            {rows.map(({ item, stock }) => (
              <li key={item.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-medium text-[#0F1624] break-words">{item.name}</h3>
                  <StatusBadge status={stock.status} label={stock.label} />
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <dt className="text-slate-500">In stock</dt>
                  <dd className="text-right tabular-nums text-[#0F1624]">{item.quantity.toLocaleString("en-IN")} {item.unit}</dd>
                  <dt className="text-slate-500">Daily usage</dt>
                  <dd className="text-right tabular-nums text-slate-600">{item.daily_usage.toLocaleString("en-IN")} {item.unit}/day</dd>
                  <dt className="text-slate-500">Days left</dt>
                  <dd className="text-right tabular-nums text-slate-600">{stock.daysLabel}</dd>
                </dl>
              </li>
            ))}
          </ul>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Inventory saved in Setup for {companyName}</caption>
              <thead>
                <tr className="bg-slate-50 text-left text-xs text-slate-500 uppercase tracking-wider">
                  <th scope="col" className="p-4">Item</th>
                  <th scope="col" className="p-4 text-right whitespace-nowrap">Quantity in stock</th>
                  <th scope="col" className="p-4 text-right whitespace-nowrap">Daily usage</th>
                  <th scope="col" className="p-4 text-right whitespace-nowrap">Estimated days left</th>
                  <th scope="col" className="p-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ item, stock }) => (
                  <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <th scope="row" className="p-4 text-left font-medium text-[#0F1624] min-w-40 break-words">{item.name}</th>
                    <td className="p-4 text-right tabular-nums text-[#0F1624] whitespace-nowrap">{item.quantity.toLocaleString("en-IN")} {item.unit}</td>
                    <td className="p-4 text-right tabular-nums text-slate-600 whitespace-nowrap">{item.daily_usage.toLocaleString("en-IN")} {item.unit}/day</td>
                    <td className="p-4 text-right tabular-nums text-slate-600 whitespace-nowrap">{stock.daysLabel}</td>
                    <td className="p-4"><StatusBadge status={stock.status} label={stock.label} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <p className="px-4 py-3 border-t border-slate-100 text-xs text-slate-500">{FOOTNOTE}</p>
    </section>
  );
}
