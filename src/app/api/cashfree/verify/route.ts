import { NextRequest, NextResponse } from "next/server";

const CASHFREE_BASE =
  process.env.NEXT_PUBLIC_CASHFREE_ENV === "production"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";

const cfHeaders = () => ({
  "x-client-id": process.env.CASHFREE_APP_ID!,
  "x-client-secret": process.env.CASHFREE_SECRET_KEY!,
  "x-api-version": "2023-08-01",
});

type Outcome = "paid" | "pending" | "failed";

// Payment statuses Cashfree can report per transaction.
// SUCCESS => money captured. PENDING => async method (UPI collect, netbanking)
// still settling. The rest are terminal failures.
const TERMINAL_FAILURES = ["FAILED", "USER_DROPPED", "CANCELLED", "VOID"];

/**
 * A single payment attempt can look "not paid yet" for a few seconds after the
 * customer finishes — the order sits at ACTIVE until Cashfree reconciles the
 * transaction. So we classify from BOTH the order status and the individual
 * payments, and only call it failed when something is conclusively terminal.
 */
async function classify(orderId: string): Promise<{
  outcome: Outcome;
  cfOrderStatus?: string;
  paymentStatuses: string[];
  amount?: number;
  reason?: string;
}> {
  const orderRes = await fetch(`${CASHFREE_BASE}/orders/${encodeURIComponent(orderId)}`, {
    headers: cfHeaders(),
    cache: "no-store",
  });
  const order = await orderRes.json();

  if (!orderRes.ok) {
    // Only a 404 proves the order isn't real. An auth error or Cashfree outage means
    // we simply don't know the payment state — report that as pending, never as
    // "failed", so a customer who did pay is never told they weren't charged.
    return {
      outcome: orderRes.status === 404 ? "failed" : "pending",
      paymentStatuses: [],
      reason: order?.message || `Cashfree returned ${orderRes.status}`,
    };
  }

  const cfOrderStatus: string = order.order_status;
  const amount: number | undefined = order.order_amount;

  // Fastest, most authoritative signal.
  if (cfOrderStatus === "PAID") {
    return { outcome: "paid", cfOrderStatus, paymentStatuses: ["SUCCESS"], amount };
  }

  // EXPIRED / TERMINATED can never become PAID — stop early.
  if (cfOrderStatus === "EXPIRED" || cfOrderStatus === "TERMINATED") {
    return { outcome: "failed", cfOrderStatus, paymentStatuses: [], amount, reason: `Order ${cfOrderStatus}` };
  }

  // ACTIVE: no successful transaction *yet*. Inspect the individual payments —
  // a just-completed payment shows up here before the order flips to PAID.
  let paymentStatuses: string[] = [];
  try {
    const payRes = await fetch(`${CASHFREE_BASE}/orders/${encodeURIComponent(orderId)}/payments`, {
      headers: cfHeaders(),
      cache: "no-store",
    });
    if (payRes.ok) {
      const payments = await payRes.json();
      if (Array.isArray(payments)) {
        paymentStatuses = payments.map((p: { payment_status?: string }) => p.payment_status || "").filter(Boolean);
      }
    }
  } catch {
    // Non-fatal: fall back to order status alone.
  }

  if (paymentStatuses.includes("SUCCESS")) {
    return { outcome: "paid", cfOrderStatus, paymentStatuses, amount };
  }
  if (paymentStatuses.includes("PENDING")) {
    return { outcome: "pending", cfOrderStatus, paymentStatuses, amount, reason: "Payment still settling" };
  }
  // Every attempt failed and none is in flight — conclusively failed.
  if (paymentStatuses.length > 0 && paymentStatuses.every((s) => TERMINAL_FAILURES.includes(s))) {
    return { outcome: "failed", cfOrderStatus, paymentStatuses, amount, reason: paymentStatuses.join(", ") };
  }
  // ACTIVE with no attempts recorded yet — treat as pending so the caller retries
  // instead of wrongly telling a paying customer their payment failed.
  return { outcome: "pending", cfOrderStatus, paymentStatuses, amount, reason: "Awaiting confirmation" };
}

export async function GET(req: NextRequest) {
  try {
    const orderId = req.nextUrl.searchParams.get("order_id");
    if (!orderId) {
      return NextResponse.json({ error: "order_id required" }, { status: 400 });
    }
    if (!process.env.CASHFREE_APP_ID || !process.env.CASHFREE_SECRET_KEY) {
      console.error("Cashfree verify: credentials not configured");
      return NextResponse.json({ error: "Payment gateway not configured" }, { status: 500 });
    }

    // Short server-side retry to absorb the reconciliation lag. Kept well under
    // the serverless timeout; the client polls further for slower async methods.
    let result = await classify(orderId);
    for (let attempt = 0; attempt < 2 && result.outcome === "pending"; attempt++) {
      await new Promise((r) => setTimeout(r, 1200));
      result = await classify(orderId);
    }

    if (result.outcome !== "paid") {
      console.error("Cashfree verify not paid:", { orderId, ...result });
    }

    return NextResponse.json({
      // Retained for backwards compatibility with existing callers.
      verified: result.outcome === "paid",
      status: result.outcome,
      orderId,
      amount: result.amount,
      cfOrderStatus: result.cfOrderStatus,
      paymentStatuses: result.paymentStatuses,
      reason: result.reason,
    });
  } catch (error) {
    console.error("Cashfree verify error:", error);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
