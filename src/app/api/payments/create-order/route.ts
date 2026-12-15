import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { isPlanId, planPriceInPaise, PLANS } from "@/lib/plans";
import { requireCompanyMember } from "@/lib/server/auth";
import { readAdvanceEligibility } from "@/lib/server/entitlement";

export async function POST(req: NextRequest) {
  try {
    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      console.error("Razorpay env vars missing");
      return NextResponse.json({ error: "Payments are not configured." }, { status: 500 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const { plan, companyId } = body as { plan?: unknown; companyId?: unknown };
    if (!isPlanId(plan)) {
      return NextResponse.json({ error: "Choose a valid plan." }, { status: 400 });
    }

    const auth = await requireCompanyMember(req, companyId);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { caller } = auth;

    // Advance is gated on real usage, checked server-side against the database
    // rather than trusting a count sent by the browser.
    if (plan === "advance") {
      const eligibility = await readAdvanceEligibility(caller.client, caller.companyId);
      if (!eligibility.eligible) {
        return NextResponse.json(
          { error: eligibility.reasons.join(" "), eligibility },
          { status: 403 },
        );
      }
    }

    // The price comes from the server's own plan table. The browser does not
    // get to name a price: that is what let a ₹1 payment unlock a ₹90,000 plan.
    const amount = planPriceInPaise(plan);
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: `rcpt_${caller.companyId.slice(0, 8)}_${plan[0]}_${Date.now().toString(36)}`,
      notes: { plan, companyId: caller.companyId, userId: caller.userId },
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      plan,
      planName: PLANS[plan].name,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create order";
    console.error("Razorpay order creation failed:", message);
    return NextResponse.json({ error: "Could not start the payment. Try again." }, { status: 500 });
  }
}
