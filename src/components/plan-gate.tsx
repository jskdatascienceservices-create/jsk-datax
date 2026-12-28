"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { PLANS, type PlanFeature, type PlanId } from "@/lib/plans";
import type { SubscriptionState } from "@/lib/subscription-state";

/** The cheapest plan that includes this feature, for an accurate upgrade prompt. */
export function requiredPlanFor(feature: PlanFeature): PlanId {
  const order: PlanId[] = ["basic", "pro"];
  return order.find((id) => (PLANS[id].entitlements as readonly PlanFeature[]).includes(feature)) ?? "pro";
}

export function PlanGate({
  feature,
  title,
  state = null,
}: {
  feature: PlanFeature;
  title: string;
  /**
   * Passed when the lock is caused by a lapsed plan rather than by a plan that
   * never included the feature. The two need different words: one customer has
   * to buy up, the other has to pay again and wants to know their data survived.
   */
  state?: SubscriptionState | null;
}) {
  const required = requiredPlanFor(feature);
  const plan = PLANS[required];
  const lapsed = state?.status === "expired";
  // The dashboard itself is locked in the lapsed case, so "back" would loop.
  const showBack = !lapsed;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <nav className="bg-[#0F1624] h-14 px-4 sm:px-6 flex items-center justify-between">
        <Link href="/dashboard" className="text-white font-bold">Loomvex</Link>
        <Link href="/pricing" className="text-[#E8820C] text-sm font-semibold">
          {lapsed ? "Renew" : "Upgrade"}
        </Link>
      </nav>
      <main className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="w-14 h-14 mx-auto mb-4 bg-slate-100 rounded-2xl flex items-center justify-center">
          <Lock className="w-7 h-7 text-slate-400" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-[#0F1624] mb-2">{title}</h1>
        {lapsed ? (
          <p className="text-sm text-slate-600 mb-6">
            Your {state?.plan ? PLANS[state.plan]?.name ?? state.plan : ""} plan has expired. Renew to
            unlock it again — your production history, looms and inventory are all still saved.
          </p>
        ) : (
          <p className="text-sm text-slate-600 mb-6">
            Included in the {plan.name} plan ({plan.label}).
          </p>
        )}
        <Link
          href="/pricing"
          className="inline-block px-6 py-2.5 bg-[#E8820C] text-white rounded-lg text-sm font-semibold hover:bg-[#D4720A]"
        >
          {lapsed ? "Renew now" : "View plans"}
        </Link>
        {showBack && (
          <p className="mt-6 text-sm text-slate-500">
            <Link href="/dashboard" className="hover:underline">Back to dashboard</Link>
          </p>
        )}
      </main>
    </div>
  );
}
