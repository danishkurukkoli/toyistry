import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import AbandonedCheckout from "@/models/AbandonedCheckout";
import { isAdmin } from "@/lib/auth";
import { getPhonePeOrderStatus } from "@/lib/phonepe";

// Current format embeds the customer's phone directly: order_<phone>_<epoch_ms>_<random>
// (see /api/phonepe/route.ts) — so the customer can be identified straight from the ID,
// no timestamp cross-referencing needed. IDs created before this change only have
// order_<epoch_ms>_<random>, where the timestamp is the moment the customer clicked
// Pay — those fall back to matching against abandoned-checkout records by time+amount.
const ID_WITH_PHONE_RE = /^order_(\d{10})_(\d{10,})_/;
const ID_LEGACY_RE = /^order_(\d{10,})_/;

export async function POST(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { merchantOrderId } = await req.json();
    const id = String(merchantOrderId || "").trim();
    if (!id) {
      return NextResponse.json({ error: "merchantOrderId required" }, { status: 400 });
    }

    const withPhone = id.match(ID_WITH_PHONE_RE);
    const legacy = withPhone ? null : id.match(ID_LEGACY_RE);
    if (!withPhone && !legacy) {
      return NextResponse.json(
        {
          error:
            "That doesn't look like our Merchant Reference ID (should start with \"order_\"). " +
            "On PhonePe's transaction page, use the \"Merchant Reference ID\" field, not the PhonePe Transaction ID (OM...).",
        },
        { status: 400 }
      );
    }
    const phone = withPhone ? withPhone[1] : undefined;
    const targetTime = new Date(Number(withPhone ? withPhone[2] : legacy![1]));

    if (!process.env.PHONEPE_CLIENT_ID || !process.env.PHONEPE_CLIENT_SECRET) {
      return NextResponse.json({ error: "Payment gateway not configured" }, { status: 500 });
    }

    const status = await getPhonePeOrderStatus(id);
    const amountRupees = status.amount ? status.amount / 100 : undefined;

    await connectDB();

    // Phone embedded in the ID — direct lookup, no guessing. Still ranked the
    // same way (amount match first) in case the customer has multiple attempts.
    if (phone) {
      const byPhone = await AbandonedCheckout.find({ "customer.phone": { $regex: phone } })
        .sort({ updatedAt: -1 })
        .limit(20)
        .lean();
      const ranked = byPhone
        .map((c) => ({
          ...c,
          _diffMs: Math.abs(new Date(c.updatedAt as unknown as string).getTime() - targetTime.getTime()),
          _amountMatch: amountRupees !== undefined && c.cartValue === amountRupees,
        }))
        .sort((a, b) => {
          if (a._amountMatch !== b._amountMatch) return a._amountMatch ? -1 : 1;
          return a._diffMs - b._diffMs;
        });

      return NextResponse.json({
        merchantOrderId: id,
        clickedAt: targetTime.toISOString(),
        matchedByPhone: true,
        phonepe: { outcome: status.outcome, state: status.state, amount: amountRupees, reason: status.reason },
        candidates: ranked,
      });
    }

    // Legacy ID with no embedded phone — fall back to matching by click-time
    // proximity against abandoned-checkout records (within ±15 min), ranked by
    // exact amount match first, then closest in time.
    const windowMs = 15 * 60 * 1000;
    const candidates = await AbandonedCheckout.find({
      recovered: false,
      updatedAt: {
        $gte: new Date(targetTime.getTime() - windowMs),
        $lte: new Date(targetTime.getTime() + windowMs),
      },
    })
      .sort({ updatedAt: 1 })
      .limit(20)
      .lean();

    const ranked = candidates
      .map((c) => ({
        ...c,
        _diffMs: Math.abs(new Date(c.updatedAt as unknown as string).getTime() - targetTime.getTime()),
        _amountMatch: amountRupees !== undefined && c.cartValue === amountRupees,
      }))
      .sort((a, b) => {
        if (a._amountMatch !== b._amountMatch) return a._amountMatch ? -1 : 1;
        return a._diffMs - b._diffMs;
      });

    return NextResponse.json({
      merchantOrderId: id,
      clickedAt: targetTime.toISOString(),
      matchedByPhone: false,
      phonepe: { outcome: status.outcome, state: status.state, amount: amountRupees, reason: status.reason },
      candidates: ranked,
    });
  } catch (error) {
    console.error("POST /api/phonepe/reconcile error:", error);
    return NextResponse.json({ error: "Reconcile failed" }, { status: 500 });
  }
}
