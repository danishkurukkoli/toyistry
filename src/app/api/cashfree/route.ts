import { NextRequest, NextResponse } from "next/server";

const CASHFREE_BASE =
  process.env.NEXT_PUBLIC_CASHFREE_ENV === "production"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";

export async function POST(req: NextRequest) {
  try {
    const { amount, customer } = await req.json();

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }
    if (!process.env.CASHFREE_APP_ID || !process.env.CASHFREE_SECRET_KEY) {
      console.error("Cashfree: CASHFREE_APP_ID / CASHFREE_SECRET_KEY not set");
      // Technical cause stays server-side; the shopper gets an actionable message.
      return NextResponse.json(
        { error: "Online payment is temporarily unavailable. Please try Cash on Delivery, or try again shortly." },
        { status: 503 }
      );
    }

    // Cashfree rejects malformed phone numbers, which surfaces as an opaque
    // order-creation failure — validate up front so the customer sees a real reason.
    const customerPhone = (customer?.phone || "").replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(customerPhone)) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit Indian mobile number to pay online." },
        { status: 400 }
      );
    }

    const orderId = `order_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const rawCustomerId = (customerPhone || customer?.email || "").replace(/[^a-zA-Z0-9_-]/g, "");
    const customerId = (rawCustomerId || `guest${Date.now()}`).slice(0, 50);

    // Redirect-based methods (UPI intent, netbanking, some cards) navigate away from
    // the page. Without a return_url the customer can pay and never come back, so the
    // order is never placed. Send them back to checkout with the id so we can resume
    // verification. Derived from the request origin, which is the whitelisted domain.
    const origin =
      req.headers.get("origin") ||
      (req.headers.get("host") ? `https://${req.headers.get("host")}` : "");
    const returnUrl = origin ? `${origin}/checkout?cf_order_id={order_id}` : undefined;

    const res = await fetch(`${CASHFREE_BASE}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": process.env.CASHFREE_APP_ID!,
        "x-client-secret": process.env.CASHFREE_SECRET_KEY!,
        "x-api-version": "2023-08-01",
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: Math.round(amount * 100) / 100,
        order_currency: "INR",
        customer_details: {
          customer_id: customerId,
          customer_name: customer?.name || "Customer",
          customer_email: customer?.email || "guest@example.com",
          customer_phone: customerPhone,
        },
        ...(returnUrl ? { order_meta: { return_url: returnUrl } } : {}),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      // Log the full payload — Cashfree puts the actionable detail in message/code.
      console.error("Cashfree order creation failed:", {
        httpStatus: res.status,
        code: data?.code,
        type: data?.type,
        message: data?.message,
      });
      return NextResponse.json(
        { error: "We couldn't start the payment. Please try again, or choose Cash on Delivery." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      orderId: data.order_id,
      paymentSessionId: data.payment_session_id,
    });
  } catch (error) {
    console.error("Cashfree order error:", error);
    return NextResponse.json(
      { error: "We couldn't start the payment. Please try again, or choose Cash on Delivery." },
      { status: 500 }
    );
  }
}
