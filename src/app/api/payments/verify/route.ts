import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import { PLANS, PlanId } from "@/lib/supabase/subscription";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      companyId,
      plan,
      previousPaidMonths = 0,
    } = body;

    // Verify signature
    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(sign.toString())
      .digest("hex");

    if (expectedSign !== razorpay_signature) {
      return NextResponse.json(
        { error: "Invalid payment signature" },
        { status: 400 }
      );
    }

    // Activate subscription in database
    const planConfig = PLANS[plan as PlanId];
    const price = planConfig.price;
    const starts = new Date();
    const ends = new Date();
    ends.setDate(ends.getDate() + 30);

    // Expire old active subscription
    await supabase
      .from("subscriptions")
      .update({ status: "expired" })
      .eq("company_id", companyId)
      .eq("status", "active");

    // Insert new subscription
    const { data, error } = await supabase
      .from("subscriptions")
      .insert({
        company_id: companyId,
        plan,
        status: "active",
        price_inr: price,
        starts_at: starts.toISOString(),
        ends_at: ends.toISOString(),
        paid_months: previousPaidMonths + 1,
        razorpay_order_id,
        razorpay_payment_id,
      })
      .select()
      .single();

    if (error) {
      console.error("Subscription creation failed:", error);
      return NextResponse.json(
        { error: "Failed to activate subscription" },
        { status: 500 }
      );
    }

    return NextResponse.json({ subscription: data });
  } catch (error: any) {
    console.error("Payment verification failed:", error);
    return NextResponse.json(
      { error: error.message || "Payment verification failed" },
      { status: 500 }
    );
  }
}