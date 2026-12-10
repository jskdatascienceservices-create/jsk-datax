import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";

export async function POST(req: NextRequest) {
  try {
    // Initialize Razorpay client here (at runtime, not build time)
    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      console.error("Missing Razorpay env vars:", { keyId: !!keyId, keySecret: !!keySecret });
      return NextResponse.json(
        { error: "Razorpay credentials not configured" },
        { status: 500 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const body = await req.json();
    const { amount, currency = "INR", plan, companyId } = body;

    console.log("Create order request:", { amount, currency, plan, companyId });

    if (!amount || !plan || !companyId) {
      return NextResponse.json(
        { error: "Missing required fields: amount, plan, companyId" },
        { status: 400 }
      );
    }

    // Validate minimum amount (100 paise = ₹1)
    const amountNum = Number(amount);
    if (isNaN(amountNum) || amountNum < 100) {
      return NextResponse.json(
        { error: "Amount must be at least 100 paise (₹1)" },
        { status: 400 }
      );
    }

    const order = await razorpay.orders.create({
      amount: amountNum,
      currency,
      // Max 56 chars: use short prefix + first 8 of UUID + plan initial + timestamp
      receipt: `rcpt_${companyId.slice(0, 8)}_${plan[0]}_${Date.now().toString(36)}`,
      notes: {
        plan,
        companyId,
      },
    });

    console.log("Razorpay order created:", order.id);

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error: any) {
    console.error("Razorpay order creation failed:", error?.message || error);
    // Return more specific error from Razorpay
    const errorMessage = error?.error?.description || error?.message || "Failed to create order";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}