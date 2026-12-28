"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Check, Shield, Zap, Bot, Wifi, Cpu, AlertTriangle } from "lucide-react";

const RAZORPAY_KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
import {
  getProfile,
  readSubscriptionState,
  getAuthHeaders,
  SubRow,
} from "@/lib/supabase/subscription";
import { PLANS, type PlanId } from "@/lib/plans";
import {
  canPurchase,
  evaluateSubscription,
  subscriptionNotice,
  type SubscriptionState,
} from "@/lib/subscription-state";

const PLAN_ICONS: Record<PlanId, React.ReactNode> = {
  basic: <Shield className="w-6 h-6" />,
  pro: <Zap className="w-6 h-6" />,
};

const PLAN_HIGHLIGHTS: Record<PlanId, string[]> = {
  basic: ["Essential monitoring", "Perfect for small mills", "Quick setup"],
  pro: ["Advanced analytics", "For growing mills", "Historical insights"],
};

export default function PricingPage() {
  const router = useRouter();
  const [companyId, setCompanyId] = useState("");
  const [sub, setSub] = useState<SubRow | null>(null);
  const [subState, setSubState] = useState<SubscriptionState | null>(null);
  const [msg, setMsg] = useState("");
  const busy = false;
  const [ready, setReady] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanId | null>(null);
  const [razorpayLoading, setRazorpayLoading] = useState(false);
  const [payer, setPayer] = useState<{ name: string; email: string }>({ name: "", email: "" });

  useEffect(() => {
    (async () => {
      const profile = await getProfile();
      if (!profile) {
        router.replace("/login");
        return;
      }
      if (!profile.company_id) {
        setMsg("No company linked. Sign up again.");
        setReady(true);
        return;
      }
      setCompanyId(profile.company_id);
      // Razorpay sends the receipt to the address prefilled here, so it has to
      // be the real customer rather than a placeholder.
      setPayer({ name: profile.full_name || "", email: profile.email || "" });
      localStorage.setItem("jsk_active_company", profile.company_id);
      const { state, sub: row } = await readSubscriptionState(profile.company_id);
      setSub(row);
      setSubState(state);

      setReady(true);
    })();
  }, [router]);

  const loadRazorpay = () => {
    return new Promise<void>((resolve) => {
      if (window.Razorpay) return resolve();
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve();
      script.onerror = () => {
        setMsg("Failed to load payment gateway. Please try again.");
        resolve();
      };
      document.body.appendChild(script);
    });
  };

  const pay = async (plan: PlanId) => {
    if (!companyId) return;
    if (!RAZORPAY_KEY_ID) {
      setMsg("Razorpay is not configured for this deployment. Add NEXT_PUBLIC_RAZORPAY_KEY_ID in Vercel and redeploy.");
      return;
    }
    setSelectedPlan(plan);
    setRazorpayLoading(true);
    await loadRazorpay();

    if (!window.Razorpay) {
      setRazorpayLoading(false);
      setSelectedPlan(null);
      return;
    }

    const planConfig = PLANS[plan];

    try {
      // The server sets the price and checks eligibility; we only name the plan.
      const authHeaders = await getAuthHeaders();
      const res = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ plan, companyId }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || "Failed to create order");

      const options = {
        key: RAZORPAY_KEY_ID,
        amount: data.amount,
        currency: data.currency,
        name: "Loomvex",
        description: `${planConfig.name} Plan - Monthly Subscription`,
        order_id: data.orderId,
        handler: async (response: any) => {
          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: await getAuthHeaders(),
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                companyId,
                plan,
              }),
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) throw new Error(verifyData.error || "Payment verification failed");

            setSub(verifyData.subscription);
            setSubState(evaluateSubscription(verifyData.subscription));
            setMsg(`✅ ${planConfig.name} activated successfully! Redirecting…`);
            setTimeout(() => router.push("/dashboard"), 1500);
          } catch (e: unknown) {
            // The money may have left the customer's account, so never fail silently.
            setMsg(
              `${e instanceof Error ? e.message : "Verification failed"} — Payment reference: ${response.razorpay_payment_id}. Keep this and contact support if you were charged.`,
            );
            setRazorpayLoading(false);
            setSelectedPlan(null);
          }
        },
        prefill: {
          name: payer.name,
          email: payer.email,
        },
        theme: {
          color: "#E8820C",
        },
        modal: {
          ondismiss: () => {
            setMsg("Payment cancelled. You can try again anytime.");
            setRazorpayLoading(false);
            setSelectedPlan(null);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (response: any) => {
        setMsg(`Payment failed: ${response.error.description}`);
        setRazorpayLoading(false);
        setSelectedPlan(null);
      });
      rzp.open();
    } catch (e: any) {
      setMsg(e?.message || "Payment activation failed");
      setRazorpayLoading(false);
      setSelectedPlan(null);
    }
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#E8820C]" />
      </div>
    );
  }

  const planOrder: PlanId[] = ["basic", "pro"];

  // Green only while the plan is comfortably alive; amber once it is about to
  // lapse; red once it has, so the panel never reassures someone it shouldn't.
  const tone = subState?.status ?? "none";
  const panel =
    tone === "grace" || tone === "expired"
      ? {
          wrap: "bg-red-50 border-red-200",
          icon: "bg-red-100 text-red-600",
          title: "text-red-800",
          body: "text-red-600",
          heading: tone === "grace" ? "Plan expired — grace period" : "Plan expired",
          notice: subState ? subscriptionNotice(subState) : null,
        }
      : tone === "expiring"
        ? {
            wrap: "bg-amber-50 border-amber-200",
            icon: "bg-amber-100 text-amber-600",
            title: "text-amber-800",
            body: "text-amber-700",
            heading: "Plan expiring soon",
            notice: subState ? subscriptionNotice(subState) : null,
          }
        : {
            wrap: "bg-gradient-to-r from-green-50 to-emerald-50 border-green-200",
            icon: "bg-green-100 text-green-600",
            title: "text-green-800",
            body: "text-green-600",
            heading: "Active Subscription",
            notice: null as string | null,
          };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F8FAFC] to-white">
      <nav className="bg-[#0F1624] h-16 px-6 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-xl flex items-center justify-center text-white font-extrabold text-base shadow-lg">
            L
          </div>
          <span className="text-white font-bold text-lg tracking-tight">Loomvex</span>
        </div>
        <Link href="/login" className="text-white/70 hover:text-white text-sm font-medium transition-colors">
          Account
        </Link>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-12 sm:py-16">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-50 text-[#E8820C] rounded-full text-sm font-semibold mb-6">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E8820C] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E8820C]"></span>
            </span>
            Now with Razorpay Secure Payments
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight mb-4">
            Choose Your Plan
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Transparent pricing for textile manufacturers. All plans include core dashboard features.
            Upgrade anytime — no lock-in contracts.
          </p>
        </div>

        {/* Current Subscription */}
        {sub && subState && subState.status !== "none" && (
          <div className={`mb-8 p-4 sm:p-6 border rounded-2xl ${panel.wrap}`}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${panel.icon}`}>
                  {subState.status === "active" ? <Check className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
                </div>
                <div>
                  <p className={`font-semibold ${panel.title}`}>{panel.heading}</p>
                  <p className={`text-sm ${panel.body}`}>
                    <b>{PLANS[sub.plan as PlanId]?.name ?? sub.plan}</b> Plan ·{" "}
                    {sub.ends_at
                      ? `${subState.daysLeft > 0 ? "Ends" : "Ended"} ${new Date(sub.ends_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`
                      : "No end date"}{" "}
                    · {sub.paid_months} month{sub.paid_months !== 1 ? "s" : ""} paid
                  </p>
                </div>
              </div>
              <div className="text-right sm:text-left">
                <p className={`text-2xl font-bold ${panel.title}`}>
                  ₹{PLANS[sub.plan as PlanId]?.price?.toLocaleString("en-IN")}/mo
                </p>
                {/* There is no autopay yet, so never imply one. */}
                <p className={`text-xs ${panel.body}`}>
                  {subState.canRenew ? "Renew below to continue" : "Renew here when it ends"}
                </p>
              </div>
            </div>
            {panel.notice && <p className={`mt-4 text-sm ${panel.body}`}>{panel.notice}</p>}
          </div>
        )}

        {msg && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-sm flex items-center gap-3 animate-slide-in">
            <span className="flex-shrink-0">⚠</span>
            <span>{msg}</span>
          </div>
        )}

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {planOrder.map((id) => {
            const p = PLANS[id];
            const isCurrentPlan = subState?.plan === id;
            // The same check the order route runs, so the button and the server
            // can never disagree about whether this purchase is allowed.
            const purchase = subState ? canPurchase(subState, id) : ({ ok: true } as const);
            const blocked = !purchase.ok;
            const label = !subState || subState.status === "none"
              ? "Get Started"
              : isCurrentPlan
                ? subState.canRenew
                  ? "Renew now"
                  : "Current Plan"
                : `Switch to ${p.name}`;
            const Icon = PLAN_ICONS[id];
            const highlights = PLAN_HIGHLIGHTS[id];

            return (
              <div
                key={id}
                className={`relative rounded-2xl border p-6 bg-white transition-all duration-300 ${
                  isCurrentPlan
                    ? "border-2 border-[#E8820C] shadow-xl ring-4 ring-orange-100"
                    : "border-slate-200 hover:border-slate-300 hover:shadow-lg"
                }`}
              >
                {/* Popular Badge */}
                {id === "pro" && !isCurrentPlan && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-[#E8820C] to-[#D4720A] text-white text-xs font-bold rounded-full shadow-lg">
                    Most Popular
                  </div>
                )}

                {/* Plan Header */}
                <div className="relative mb-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      id === "basic" ? "bg-blue-100 text-blue-600" :
                      id === "pro" ? "bg-orange-100 text-[#E8820C]" :
                      "bg-purple-100 text-purple-600"
                    }`}>
                      {Icon}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#E8820C] uppercase tracking-wider">{p.name}</div>
                      <div className="text-xs text-slate-500">{highlights[0]}</div>
                    </div>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-[#0F1624]">₹{p.price.toLocaleString("en-IN")}</span>
                    <span className="text-slate-500">/month</span>
                  </div>
                  <p className="text-sm font-medium text-[#E8820C] mt-2">{p.bestFor}</p>
                  {/* No recurring mandate exists, so there is nothing to cancel. */}
                  <p className="text-xs text-slate-400 mt-1">30 days of access · No auto-renew</p>
                </div>

                {/* Highlights */}
                <ul className="space-y-3 mb-6">
                  {highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                      <div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-white text-xs ${
                        id === "basic" ? "bg-blue-500" :
                        id === "pro" ? "bg-[#E8820C]" :
                        "bg-purple-500"
                      }`}>
                        <Check className="w-3.5 h-3.5" />
                      </div>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                {/* Features */}
                <div className="border-t border-slate-100 pt-6 mb-6">
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Features</h4>
                  <ul className="space-y-2">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-slate-600">
                        <span className="flex-shrink-0 w-4 h-4 mt-0.5 text-[#E8820C]">•</span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA Button */}
                <button
                  disabled={busy || razorpayLoading || blocked}
                  onClick={() => pay(id)}
                  className={`w-full py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    blocked
                      ? "bg-slate-100 text-slate-500 cursor-default"
                      : id === "pro"
                        ? "bg-gradient-to-r from-[#E8820C] to-[#D4720A] text-white hover:from-[#D4720A] hover:to-[#C06008] shadow-lg hover:shadow-xl"
                        : "bg-[#0F1624] text-white hover:bg-[#1a2332] shadow-lg"
                  }`}
                >
                  {razorpayLoading && selectedPlan === id ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Redirecting to Razorpay…
                    </span>
                  ) : busy ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing…
                    </span>
                  ) : (
                    label
                  )}
                </button>

                {/* Say why the button is dead rather than leaving it a mystery. */}
                {blocked && !purchase.ok && (
                  <p className="mt-3 text-xs text-slate-500">{purchase.reason}</p>
                )}
                {!blocked && !isCurrentPlan && subState?.plan && subState.plan !== id && (
                  <p className="mt-3 text-xs text-slate-500">
                    Starts today and runs a full 30 days. Your remaining {PLANS[subState.plan]?.name} days end
                    when the switch goes through.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Trust Indicators */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { icon: Shield, label: "Secure Payments", desc: "Processed by Razorpay" },
            { icon: Wifi, label: "Managed Cloud", desc: "Supabase Postgres hosting" },
            { icon: Cpu, label: "Real-time Analytics", desc: "Live production monitoring" },
            { icon: Bot, label: "AI-Powered Insights", desc: "Predictive forecasting" },
          ].map(({ icon: Icon, label, desc }, i) => (
            <div key={i} className="p-4 sm:p-6 bg-white border border-slate-200 rounded-2xl hover:border-slate-300 transition-colors">
              <div className="w-12 h-12 mx-auto mb-3 bg-orange-50 rounded-xl flex items-center justify-center">
                <Icon className="w-6 h-6 text-[#E8820C]" />
              </div>
              <h4 className="font-semibold text-[#0F1624] mb-1">{label}</h4>
              <p className="text-sm text-slate-500">{desc}</p>
            </div>
          ))}
        </div>

        <p className="text-xs text-slate-400 text-center mt-10">
          All prices in INR and final — the amount shown is the amount charged. Each payment covers
          30 days from the day it clears; there is no automatic renewal, so nothing is charged again
          unless you buy here.
          {RAZORPAY_KEY_ID.startsWith("rzp_test") && " Razorpay test mode active — no real charges."}
        </p>
      </main>
    </div>
  );
}