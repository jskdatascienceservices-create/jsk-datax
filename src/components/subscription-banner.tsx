"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { subscriptionNotice, type SubscriptionState } from "@/lib/subscription-state";

/**
 * The line that tells a mill their plan is about to lapse, or has.
 *
 * Deliberately loud during grace: this is the only warning between a working
 * dashboard and a locked one, and a mill owner is not watching a billing page.
 */
export function SubscriptionBanner({ state }: { state: SubscriptionState | null }) {
  if (!state) return null;
  const notice = subscriptionNotice(state);
  if (!notice) return null;

  const urgent = state.status === "grace" || state.status === "expired";

  return (
    <div
      role="status"
      className={`px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm border-b ${
        urgent
          ? "bg-red-50 border-red-200 text-red-900"
          : "bg-amber-50 border-amber-200 text-amber-900"
      }`}
    >
      <AlertTriangle
        className={`w-5 h-5 flex-shrink-0 ${urgent ? "text-red-600" : "text-amber-600"}`}
        aria-hidden="true"
      />
      <span className="flex-1">{notice}</span>
      <Link
        href="/pricing"
        className={`self-start sm:self-auto px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap ${
          urgent
            ? "bg-red-600 text-white hover:bg-red-700"
            : "bg-amber-600 text-white hover:bg-amber-700"
        }`}
      >
        {state.canRenew ? "Renew now" : "View plans"}
      </Link>
    </div>
  );
}
