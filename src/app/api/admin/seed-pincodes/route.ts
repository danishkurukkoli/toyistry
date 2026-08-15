import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import PincodeData from "@/models/PincodeData";
import { isAdmin } from "@/lib/auth";

// Pincode ranges by state (start, end prefix)
const STATE_RANGES: Array<{ state: string; start: number; end: number }> = [
  { state: "Kerala", start: 670, end: 695 },
  { state: "Tamil Nadu", start: 600, end: 643 },
  { state: "Karnataka", start: 560, end: 591 },
  { state: "Telangana", start: 500, end: 509 },
  { state: "Andhra Pradesh", start: 510, end: 535 },
  { state: "Maharashtra", start: 400, end: 445 },
  { state: "Gujarat", start: 360, end: 396 },
  { state: "Rajasthan", start: 300, end: 345 },
  { state: "Uttar Pradesh", start: 200, end: 285 },
  { state: "West Bengal", start: 700, end: 743 },
  { state: "Bihar", start: 800, end: 855 },
  { state: "Madhya Pradesh", start: 450, end: 488 },
  { state: "Punjab", start: 140, end: 160 },
  { state: "Haryana", start: 120, end: 137 },
  { state: "Delhi", start: 110, end: 110 },
  { state: "Odisha", start: 750, end: 770 },
  { state: "Assam", start: 780, end: 788 },
];

// POST: Seed pincodes by fetching from India Post API for given state ranges
// Query params: ?state=Kerala (optional, seed only one state)
// Or POST body: { pincodes: [{pincode, district, state, offices}] } for bulk manual upload
export async function POST(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();

    const body = await req.json().catch(() => ({}));

    // Option 1: Manual bulk upload
    if (body.pincodes && Array.isArray(body.pincodes)) {
      const ops = body.pincodes.map((p: { pincode: string; district: string; state: string; offices?: string[] }) => ({
        updateOne: {
          filter: { pincode: p.pincode },
          update: { pincode: p.pincode, district: p.district, state: p.state, offices: p.offices || [] },
          upsert: true,
        },
      }));
      const result = await PincodeData.bulkWrite(ops);
      return NextResponse.json({
        success: true,
        upserted: result.upsertedCount,
        modified: result.modifiedCount,
      });
    }

    // Option 2: Auto-seed by fetching from India Post API
    const targetState = body.state || req.nextUrl.searchParams.get("state") || "Kerala";
    const range = STATE_RANGES.find((r) => r.state.toLowerCase() === targetState.toLowerCase());
    if (!range) {
      return NextResponse.json({ error: `Unknown state: ${targetState}. Available: ${STATE_RANGES.map((r) => r.state).join(", ")}` }, { status: 400 });
    }

    let seeded = 0;
    let failed = 0;
    const batchSize = 10;

    // Generate all possible pincodes in the range (prefix + 001 to 999)
    const pincodes: string[] = [];
    for (let prefix = range.start; prefix <= range.end; prefix++) {
      for (let suffix = 1; suffix <= 999; suffix++) {
        pincodes.push(`${prefix}${String(suffix).padStart(3, "0")}`);
      }
    }

    // Check which ones we already have
    const existing = await PincodeData.find(
      { pincode: { $in: pincodes } },
      { pincode: 1 }
    ).lean();
    const existingSet = new Set(existing.map((e) => (e as { pincode: string }).pincode));
    const toFetch = pincodes.filter((p) => !existingSet.has(p));

    // Fetch in batches (max 200 pincodes per request to avoid timeout)
    const maxToFetch = Math.min(toFetch.length, 200);
    const batch = toFetch.slice(0, maxToFetch);

    for (let i = 0; i < batch.length; i += batchSize) {
      const chunk = batch.slice(i, i + batchSize);
      const results = await Promise.allSettled(
        chunk.map(async (pin) => {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5000);
          try {
            const res = await fetch(`http://www.postalpincode.in/api/pincode/${pin}`, {
              signal: controller.signal,
            });
            clearTimeout(timeout);
            const data = await res.json();
            if (data?.Status === "Success" && data.PostOffice?.length > 0) {
              const po = data.PostOffice[0];
              await PincodeData.updateOne(
                { pincode: pin },
                {
                  pincode: pin,
                  district: po.District || "",
                  state: po.State || "",
                  offices: data.PostOffice.map((p: { Name: string }) => p.Name),
                },
                { upsert: true }
              );
              return true;
            }
            return false;
          } catch {
            clearTimeout(timeout);
            return false;
          }
        })
      );
      for (const r of results) {
        if (r.status === "fulfilled" && r.value) seeded++;
        else failed++;
      }
      // Small delay between batches
      await new Promise((r) => setTimeout(r, 500));
    }

    const totalInDb = await PincodeData.countDocuments({ state: range.state });

    return NextResponse.json({
      success: true,
      state: range.state,
      seeded,
      failed,
      totalInDb,
      remaining: toFetch.length - maxToFetch,
      message: toFetch.length > maxToFetch
        ? `Seeded ${seeded} pincodes. ${toFetch.length - maxToFetch} remaining — run again to continue.`
        : `Done! All pincodes for ${range.state} are in the database.`,
    });
  } catch (error) {
    console.error("POST /api/admin/seed-pincodes error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// GET: Check seed status
export async function GET(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();

    const byState = await PincodeData.aggregate([
      { $group: { _id: "$state", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const total = await PincodeData.countDocuments();

    return NextResponse.json({ total, byState });
  } catch (error) {
    console.error("GET /api/admin/seed-pincodes error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
