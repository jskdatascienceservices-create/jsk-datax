import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { isPlanId, planPriceInPaise, PLANS } from "@/lib/plans";
import { requireCompanyMember } from "@/lib/server/auth";
import { readSubscriptionState } from "@/lib/server/subscription";
import { canPurchase } from "@/lib/subscription-state";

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

    // Renewing the same plan mid-term is refused, so nobody pays twice for a
    // month they already have. Switching plans stays open.
    const state = await readSubscriptionState(caller.client, caller.companyId);
    const allowed = canPurchase(state, plan);
    if (!allowed.ok) {
      return NextResponse.json({ error: allowed.reason }, { status: 409 });
    }

    // The price comes from the server's own plan table. The browser does not
    // get to name a price: that is what let a ₹1 payment unlock the top plan.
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
    // Razorpay rejections carry a statusCode and a description. Surfacing them
    // is the difference between "try again" and knowing the keys are mismatched.
    // Neither value contains a secret.
    const rzp = error as { statusCode?: number; error?: { description?: string; code?: string } };
    const description = rzp?.error?.description;
    const status = rzp?.statusCode;
    const message = error instanceof Error ? error.message : String(error);
    console.error("Razorpay order creation failed:", { status, code: rzp?.error?.code, description, message });

    if (status === 401) {
      return NextResponse.json(
        {
          error:
            "The payment gateway rejected our credentials. The Razorpay key id and secret do not match — check that both are from the same mode (both test, or both live) and redeploy.",
        },
        { status: 500 },
      );
    }
    return NextResponse.json(
      { error: description ? `Payment gateway: ${description}` : "Could not start the payment. Try again." },
      { status: 500 },
    );
  }
}
