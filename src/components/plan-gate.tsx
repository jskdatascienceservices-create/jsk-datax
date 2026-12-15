"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { PLANS, type PlanFeature, type PlanId } from "@/lib/plans";

/** The cheapest plan that includes this feature, for an accurate upgrade prompt. */
export function requiredPlanFor(feature: PlanFeature): PlanId {
  const order: PlanId[] = ["basic", "pro", "advance"];
  return order.find((id) => (PLANS[id].entitlements as readonly PlanFeature[]).includes(feature)) ?? "advance";
}

export function PlanGate({ feature, title }: { feature: PlanFeature; title: string }) {
  const required = requiredPlanFor(feature);
  const plan = PLANS[required];
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <nav className="bg-[#0F1624] h-14 px-4 sm:px-6 flex items-center justify-between">
        <Link href="/" className="text-white font-bold">Loomvex</Link>
        <Link href="/pricing" className="text-[#E8820C] text-sm font-semibold">Upgrade</Link>
      </nav>
      <main className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="w-14 h-14 mx-auto mb-4 bg-slate-100 rounded-2xl flex items-center justify-center">
          <Lock className="w-7 h-7 text-slate-400" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-[#0F1624] mb-2">{title}</h1>
        <p className="text-sm text-slate-600 mb-6">
          Included in the {plan.name} plan ({plan.label}) and above.
        </p>
        <Link
          href="/pricing"
          className="inline-block px-6 py-2.5 bg-[#E8820C] text-white rounded-lg text-sm font-semibold hover:bg-[#D4720A]"
        >
          View plans
        </Link>
        <p className="mt-6 text-sm text-slate-500">
          <Link href="/" className="hover:underline">Back to dashboard</Link>
        </p>
      </main>
    </div>
  );
}
