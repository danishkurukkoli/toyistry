import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Settings from "@/models/Settings";
import { isOwner } from "@/lib/auth";

/**
 * Deliberately move the barcode allocation cursor.
 *
 * Kept off the general settings save on purpose: that endpoint writes the whole
 * settings object, so it would rewind the cursor to a stale value and re-issue
 * article numbers that are already on parcels. Owner-only, and moving backwards
 * requires an explicit confirmation flag.
 */
export async function POST(req: NextRequest) {
  try {
    if (!isOwner(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();

    const { nextSerial, confirmRewind } = await req.json();
    const value = Number(nextSerial);
    if (!Number.isInteger(value) || value < 0) {
      return NextResponse.json({ error: "nextSerial must be a positive integer" }, { status: 400 });
    }

    const settings = (await Settings.findOne().lean()) as Record<string, unknown> | null;
    const rangeStart = (settings?.barcodeRangeStart as number) || 47717796;
    const rangeEnd = (settings?.barcodeRangeEnd as number) || 47727795;
    const current = Math.max((settings?.barcodeNextSerial as number) || 0, rangeStart);

    if (value < rangeStart || value > rangeEnd + 1) {
      return NextResponse.json(
        { error: `Cursor must sit within the allocated range (${rangeStart}–${rangeEnd}).` },
        { status: 400 }
      );
    }
    if (value < current && !confirmRewind) {
      return NextResponse.json(
        {
          error:
            `Moving the cursor back from ${current} to ${value} would re-issue ${current - value} ` +
            `article number(s) that may already be printed on parcels, creating duplicate tracking IDs.`,
          requiresConfirm: true,
        },
        { status: 409 }
      );
    }

    await Settings.updateOne({}, { $set: { barcodeNextSerial: value } }, { upsert: true });
    return NextResponse.json({
      nextSerial: value,
      remaining: Math.max(0, rangeEnd - value + 1),
    });
  } catch (error) {
    console.error("POST /api/barcodes/cursor error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
