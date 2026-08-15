import { NextRequest, NextResponse } from "next/server";
import { getPhonePeAccessToken, PHONEPE_PG_BASE } from "@/lib/phonepe";

export async function POST(req: NextRequest) {
  try {
    const { amount, customer } = await req.json();

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }
    if (!process.env.PHONEPE_CLIENT_ID || !process.env.PHONEPE_CLIENT_SECRET) {
      // Technical cause stays in the server log — the shopper gets something they
      // can act on instead of an internal configuration detail.
      console.error("PhonePe: PHONEPE_CLIENT_ID / PHONEPE_CLIENT_SECRET not set");
      return NextResponse.json(
        { error: "Online payment is temporarily unavailable. Please try Cash on Delivery, or try again shortly." },
        { status: 503 }
      );
    }

    // PhonePe rejects malformed phone numbers opaquely — validate up front so the
    // customer sees a real reason instead of a generic failure.
    const customerPhone = (customer?.phone || "").replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(customerPhone)) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit Indian mobile number to pay online." },
        { status: 400 }
      );
    }

    // merchantOrderId: ours, used to look up status later. PhonePe's own "orderId"
    // (OMO...) in the response is a separate internal id we don't need to track.
    // Embeds the customer's phone number so a payment can be traced back to who
    // made it directly from the ID alone — no need to cross-reference timestamps
    // against abandoned-checkout records (see /api/phonepe/reconcile). The
    // timestamp+random suffix keeps every ID unique even for repeat customers.
    const merchantOrderId = `order_${customerPhone}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    // Standard Checkout is always a full-page redirect (no in-page modal SDK, unlike
    // Cashfree) — this is exactly where the customer lands after paying or cancelling.
    // We embed our own merchantOrderId so the resume-on-return flow can pick it up.
    const origin =
      req.headers.get("origin") ||
      (req.headers.get("host") ? `https://${req.headers.get("host")}` : "");
    if (!origin) {
      return NextResponse.json({ error: "Could not determine redirect URL" }, { status: 500 });
    }
    const redirectUrl = `${origin}/checkout?phonepe_order_id=${encodeURIComponent(merchantOrderId)}`;

    const accessToken = await getPhonePeAccessToken();

    const res = await fetch(`${PHONEPE_PG_BASE}/checkout/v2/pay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `O-Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        merchantOrderId,
        amount: Math.round(amount * 100), // PhonePe expects paise
        expireAfter: 1200,
        paymentFlow: {
          type: "PG_CHECKOUT",
          merchantUrls: { redirectUrl },
        },
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.redirectUrl) {
      // PhonePe's own message can be raw gateway jargon ("Auth failed", error codes),
      // so it's logged rather than shown.
      console.error("PhonePe order creation failed:", { httpStatus: res.status, data });
      return NextResponse.json(
        { error: "We couldn't start the payment. Please try again, or choose Cash on Delivery." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      orderId: merchantOrderId,
      redirectUrl: data.redirectUrl,
    });
  } catch (error) {
    console.error("PhonePe order error:", error);
    return NextResponse.json(
      { error: "We couldn't start the payment. Please try again, or choose Cash on Delivery." },
      { status: 500 }
    );
  }
}
