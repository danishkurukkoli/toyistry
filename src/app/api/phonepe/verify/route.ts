import { NextRequest, NextResponse } from "next/server";
import { getPhonePeOrderStatus } from "@/lib/phonepe";

export async function GET(req: NextRequest) {
  try {
    const orderId = req.nextUrl.searchParams.get("order_id");
    if (!orderId) {
      return NextResponse.json({ error: "order_id required" }, { status: 400 });
    }
    if (!process.env.PHONEPE_CLIENT_ID || !process.env.PHONEPE_CLIENT_SECRET) {
      console.error("PhonePe verify: credentials not configured");
      return NextResponse.json({ error: "Payment gateway not configured" }, { status: 500 });
    }

    // Short server-side retry to absorb reconciliation lag; the client polls further.
    let result = await getPhonePeOrderStatus(orderId);
    for (let attempt = 0; attempt < 2 && result.outcome === "pending"; attempt++) {
      await new Promise((r) => setTimeout(r, 1200));
      result = await getPhonePeOrderStatus(orderId);
    }

    if (result.outcome !== "paid") {
      console.error("PhonePe verify not paid:", { orderId, ...result });
    }

    return NextResponse.json({
      verified: result.outcome === "paid",
      status: result.outcome,
      orderId,
      amount: result.amount ? result.amount / 100 : undefined,
      phonepeState: result.state,
      reason: result.reason,
    });
  } catch (error) {
    console.error("PhonePe verify error:", error);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
