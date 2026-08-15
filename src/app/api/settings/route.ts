import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Settings from "@/models/Settings";
import { isAdmin } from "@/lib/auth";

async function getOrCreateSettings() {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({});
  }
  // Migrate old USD defaults to INR
  if (settings.shippingRate === 9.99 || settings.currency === "USD") {
    settings.currency = "INR";
    settings.currencySymbol = "₹";
    settings.timezone = "Asia/Kolkata";
    settings.shippingRate = 0;
    settings.freeShippingThreshold = 0;
    settings.taxRate = 0;
    settings.internationalShipping = false;
    await settings.save();
  }
  return settings;
}

export async function GET() {
  try {
    await connectDB();
    const settings = await getOrCreateSettings();
    return NextResponse.json(settings, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const body = await req.json();

    // The barcode cursor is owned solely by the atomic allocator. The settings page
    // autosaves its whole state, so letting it write this field back would rewind the
    // cursor to whatever was loaded when the page opened — re-issuing article numbers
    // already printed on parcels. Deliberate changes go through /api/barcodes/cursor.
    delete body.barcodeNextSerial;

    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create(body);
    } else {
      Object.assign(settings, body);
      await settings.save();
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error("PUT /api/settings error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
