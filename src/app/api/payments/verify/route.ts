import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import Razorpay from "razorpay";
import { isPlanId, planPriceInPaise, PLANS, type PlanId } from "@/lib/plans";
import { createServiceClient, requireCompanyMember } from "@/lib/server/auth";
import { readAdvanceEligibility, readPaidMonths } from "@/lib/server/entitlement";

/** Constant-time compare, so a wrong signature cannot be found byte by byte. */
function signatureMatches(expected: string, received: unknown): boolean {
  if (typeof received !== "string") return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  try {
    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return NextResponse.json({ error: "Payments are not configured." }, { status: 500 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
      companyId,
      plan,
    } = body as Record<string, unknown>;

    if (typeof orderId !== "string" || typeof paymentId !== "string") {
      return NextResponse.json({ error: "Invalid payment details." }, { status: 400 });
    }
    if (!isPlanId(plan)) {
      return NextResponse.json({ error: "Invalid plan." }, { status: 400 });
    }

    const auth = await requireCompanyMember(req, companyId);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { caller } = auth;

    const expected = crypto
      .createHmac("sha256", keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");
    if (!signatureMatches(expected, signature)) {
      return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });
    }

    // A valid signature only proves the payment is real. Re-fetch the order from
    // Razorpay to confirm WHAT was paid: the amount captured, the plan it was
    // created for, and the company it belongs to.
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const order = await razorpay.orders.fetch(orderId);

    const orderPlan = order.notes?.plan;
    const orderCompany = order.notes?.companyId;
    if (orderPlan !== plan || orderCompany !== caller.companyId) {
      console.error("Order/plan mismatch", { orderId, orderPlan, plan, orderCompany });
      return NextResponse.json({ error: "This payment does not match the selected plan." }, { status: 400 });
    }

    const expectedPaise = planPriceInPaise(plan as PlanId);
    const paidPaise = Number(order.amount_paid ?? 0);
    if (order.status !== "paid" || paidPaise !== expectedPaise) {
      console.error("Amount mismatch", { orderId, paidPaise, expectedPaise, status: order.status });
      return NextResponse.json(
        { error: "The amount paid does not match the plan price." },
        { status: 400 },
      );
    }

    if (plan === "advance") {
      const eligibility = await readAdvanceEligibility(caller.client, caller.companyId);
      if (!eligibility.eligible) {
        return NextResponse.json({ error: eligibility.reasons.join(" ") }, { status: 403 });
      }
    }

    // Subscription rows are written with the service role, never as the customer,
    // so Row Level Security can forbid the browser from inserting a plan for free.
    const admin = createServiceClient();
    if (!admin) {
      console.error("SUPABASE_SERVICE_ROLE_KEY is not set; refusing to activate a plan.");
      return NextResponse.json(
        { error: "Payment received, but the plan could not be activated. Contact support." },
        { status: 500 },
      );
    }

    // Reject a replay: a payment already recorded must not extend a plan twice.
    // This searches every company, which the customer's own client could not do.
    const { data: existing, error: existingError } = await admin
      .from("subscriptions")
      .select("id")
      .eq("razorpay_payment_id", paymentId)
      .maybeSingle();
    if (existingError) {
      console.error("Replay check failed:", existingError.message);
      return NextResponse.json({ error: "Could not activate the plan. Contact support." }, { status: 500 });
    }
    if (existing) {
      return NextResponse.json({ error: "This payment has already been used." }, { status: 409 });
    }

    // Paid months come from the database, not the browser, so they cannot be
    // inflated to unlock Advance early.
    const paidMonths = await readPaidMonths(admin, caller.companyId);
    const starts = new Date();
    const ends = new Date(starts);
    ends.setDate(ends.getDate() + 30);

    await admin
      .from("subscriptions")
      .update({ status: "expired" })
      .eq("company_id", caller.companyId)
      .eq("status", "active");

    const { data, error } = await admin
      .from("subscriptions")
      .insert({
        company_id: caller.companyId,
        plan,
        status: "active",
        price_inr: PLANS[plan as PlanId].price,
        starts_at: starts.toISOString(),
        ends_at: ends.toISOString(),
        paid_months: paidMonths + 1,
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
      })
      .select()
      .single();

    if (error) {
      console.error("Subscription activation failed:", error.message);
      return NextResponse.json(
        { error: "Payment received, but the plan could not be activated. Contact support." },
        { status: 500 },
      );
    }

    return NextResponse.json({ subscription: data });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Payment verification failed";
    console.error("Payment verification failed:", message);
    return NextResponse.json({ error: "Could not verify the payment. Contact support." }, { status: 500 });
  }
}
