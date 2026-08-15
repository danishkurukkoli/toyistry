import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import RestrictedPincode from "@/models/RestrictedPincode";
import PincodeData from "@/models/PincodeData";
import { isAdmin } from "@/lib/auth";

// State detection from pincode prefix (first 2-3 digits)
function getStateFromPincode(pincode: string): string {
  const num = parseInt(pincode.slice(0, 3), 10);
  const first2 = parseInt(pincode.slice(0, 2), 10);

  if (num >= 670 && num <= 695) return "Kerala";
  if (num >= 600 && num <= 643) return "Tamil Nadu";
  if (num >= 560 && num <= 591) return "Karnataka";
  if (num >= 500 && num <= 535) return "Telangana";
  if (num >= 400 && num <= 445) return "Maharashtra";
  if (num >= 450 && num <= 488) return "Madhya Pradesh";
  if (num >= 490 && num <= 497) return "Chhattisgarh";
  if (num >= 360 && num <= 396) return "Gujarat";
  if (num >= 300 && num <= 345) return "Rajasthan";
  if (num >= 700 && num <= 743) return "West Bengal";
  if (num >= 750 && num <= 770) return "Odisha";
  if (num >= 800 && num <= 855) return "Bihar";
  if (num >= 226 && num <= 285) return "Uttar Pradesh";
  if (num >= 200 && num <= 225) return "Uttar Pradesh";
  if (num >= 246 && num <= 263) return "Uttarakhand";
  if (first2 >= 11 && first2 <= 11) return "Delhi";
  if (num >= 120 && num <= 137) return "Haryana";
  if (num >= 140 && num <= 160) return "Punjab";
  if (num >= 170 && num <= 177) return "Himachal Pradesh";
  if (num >= 180 && num <= 194) return "Jammu & Kashmir";
  if (num >= 780 && num <= 788) return "Assam";
  if (num >= 795 && num <= 799) return "Manipur";
  if (num >= 790 && num <= 792) return "Arunachal Pradesh";
  if (first2 === 40) return "Goa";
  if (num >= 515 && num <= 535) return "Andhra Pradesh";
  return "";
}

// GET: lookup pincode info + check COD availability
export async function GET(req: NextRequest) {
  const pincode = req.nextUrl.searchParams.get("pincode");
  if (!pincode || !/^\d{6}$/.test(pincode)) {
    return NextResponse.json({ error: "Invalid pincode" }, { status: 400 });
  }

  await connectDB();

  let state = "";
  let district = "";
  let postOffices: string[] = [];

  // 1. Try local database first (instant, reliable)
  try {
    const cached = await PincodeData.findOne({ pincode }).lean();
    if (cached) {
      state = (cached as { state?: string }).state || "";
      district = (cached as { district?: string }).district || "";
      postOffices = ((cached as { offices?: string[] }).offices || []);
    }
  } catch {
    // DB error, continue to external API
  }

  // 2. If not in local DB, try postal API with 5s timeout
  if (!state || !district) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const postalRes = await fetch(`http://www.postalpincode.in/api/pincode/${pincode}`, {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const postalData = await postalRes.json();

      if (postalData?.Status === "Success" && postalData.PostOffice?.length > 0) {
        const po = postalData.PostOffice[0];
        district = po.District || district;
        state = po.State || state;
        postOffices = postalData.PostOffice.map((p: { Name: string }) => p.Name);

        // Cache in local DB for future lookups
        try {
          await PincodeData.updateOne(
            { pincode },
            { pincode, district, state, offices: postOffices },
            { upsert: true }
          );
        } catch {
          // Cache write failed, not critical
        }
      }
    } catch {
      // API failed or timed out
    }
  }

  // 3. Fallback: detect state from pincode prefix
  if (!state) {
    state = getStateFromPincode(pincode);
  }

  // Check if COD is restricted
  try {
    const restricted = await RestrictedPincode.findOne({ pincode });

    return NextResponse.json({
      pincode,
      district,
      state,
      postOffices,
      codAvailable: !restricted,
      restrictionReason: restricted?.reason || null,
    });
  } catch (error) {
    console.error("Pincode lookup error:", error);
    return NextResponse.json({
      pincode,
      district,
      state,
      postOffices,
      codAvailable: true,
      restrictionReason: null,
    });
  }
}

// POST: add restricted pincode (admin only)
export async function POST(req: NextRequest) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await connectDB();
    const body = await req.json();
    const { pincode, area, reason } = body;
    if (!pincode || !/^\d{6}$/.test(pincode)) {
      return NextResponse.json({ error: "Invalid pincode" }, { status: 400 });
    }
    const existing = await RestrictedPincode.findOne({ pincode });
    if (existing) {
      return NextResponse.json({ error: "Pincode already restricted" }, { status: 409 });
    }
    const doc = await RestrictedPincode.create({ pincode, area: area || "", reason: reason || "COD not available" });
    return NextResponse.json(doc, { status: 201 });
  } catch (error) {
    console.error("POST /api/pincode error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE: remove restricted pincode (admin only)
export async function DELETE(req: NextRequest) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await connectDB();
    const { pincode } = await req.json();
    await RestrictedPincode.deleteOne({ pincode });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/pincode error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
