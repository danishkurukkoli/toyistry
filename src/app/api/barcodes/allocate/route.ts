import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";
import Settings from "@/models/Settings";
import { isAdmin } from "@/lib/auth";
import { formatArticleNumber } from "@/lib/barcode";

/**
 * Allocate India Post article numbers to orders that don't have one yet.
 *
 * Numbers come from the range India Post assigned, handed out strictly in
 * sequence and never reused. The cursor is advanced with a single atomic
 * $inc so two concurrent label exports can't be handed the same number.
 */
export async function POST(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();

    const { orderIds } = await req.json();
    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      return NextResponse.json({ error: "orderIds required" }, { status: 400 });
    }

    // Article numbers are a finite, paid-for resource, so they're only spent on
    // orders actually being dispatched. Enforced here rather than in the UI so it
    // holds regardless of how the endpoint is called.
    const ALLOCATABLE_STATUS = "processing";

    const orders = await Order.find({ _id: { $in: orderIds } })
      .select("_id trackingId status orderNumber")
      .lean();

    const existing: Record<string, string> = {};
    const needIds: string[] = [];
    const skipped: Array<{ orderId: string; orderNumber?: string; status: string }> = [];
    for (const o of orders as Array<{ _id: unknown; trackingId?: string; status?: string; orderNumber?: string }>) {
      const id = String(o._id);
      // An order that already has a number keeps it, whatever its status — the
      // parcel may already be labelled and on its way.
      if (o.trackingId) { existing[id] = o.trackingId; continue; }
      if (o.status !== ALLOCATABLE_STATUS) {
        skipped.push({ orderId: id, orderNumber: o.orderNumber, status: String(o.status) });
        continue;
      }
      needIds.push(id);
    }

    const settings = (await Settings.findOne().lean()) as Record<string, unknown> | null;
    const prefix = (settings?.barcodePrefix as string) || "EY";
    const suffix = (settings?.barcodeSuffix as string) || "IN";
    const rangeStart = (settings?.barcodeRangeStart as number) || 47717796;
    const rangeEnd = (settings?.barcodeRangeEnd as number) || 47727795;

    if (needIds.length === 0) {
      const cursor = Math.max((settings?.barcodeNextSerial as number) || 0, rangeStart);
      return NextResponse.json({
        assigned: existing,
        allocatedCount: 0,
        skipped,
        remaining: Math.max(0, rangeEnd - cursor + 1),
      });
    }

    // Claim a contiguous block atomically. An aggregation-pipeline update is used
    // rather than a plain $inc because $inc on a field that doesn't exist yet starts
    // from 0 — which on a Settings document created before barcodes existed would
    // hand out EY00000000x instead of numbers from the allocated range. $ifNull +
    // $max seeds and clamps the cursor to the range start in the same atomic op,
    // so the block we own is [newNext - count, newNext - 1] and no two callers overlap.
    const updated = await Settings.findOneAndUpdate(
      {},
      [
        {
          $set: {
            barcodeNextSerial: {
              $add: [
                { $max: [{ $ifNull: ["$barcodeNextSerial", rangeStart] }, rangeStart] },
                needIds.length,
              ],
            },
          },
        },
      ],
      { new: true, upsert: true, updatePipeline: true }
    ).lean() as Record<string, unknown>;

    const newNext = updated.barcodeNextSerial as number;
    const blockStart = newNext - needIds.length;

    // Range exhausted — roll the cursor back so nothing is silently burned, and
    // fail loudly rather than printing numbers India Post never allocated.
    if (newNext - 1 > rangeEnd) {
      await Settings.updateOne({}, { $inc: { barcodeNextSerial: -needIds.length } });
      const remaining = Math.max(0, rangeEnd - blockStart + 1);
      return NextResponse.json(
        {
          error:
            `Only ${remaining} barcode(s) left in the allocated range ` +
            `(${prefix}${blockStart}–${prefix}${rangeEnd}), but ${needIds.length} were requested. ` +
            `Request a new range from India Post and update it in Settings.`,
          remaining,
        },
        { status: 409 }
      );
    }

    // Persist one article number per order.
    const assigned: Record<string, string> = { ...existing };
    await Promise.all(
      needIds.map((id, i) => {
        const articleNumber = formatArticleNumber(prefix, blockStart + i, suffix);
        assigned[id] = articleNumber;
        return Order.updateOne({ _id: id }, { $set: { trackingId: articleNumber } });
      })
    );

    return NextResponse.json({
      assigned,
      allocatedCount: needIds.length,
      skipped,
      remaining: Math.max(0, rangeEnd - newNext + 1),
    });
  } catch (error) {
    console.error("POST /api/barcodes/allocate error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
