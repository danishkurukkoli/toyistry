import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import PincodeData from "@/models/PincodeData";
import { isAdmin } from "@/lib/auth";

async function fetchDistrict(pin: string): Promise<{ district: string; state: string } | null> {
  // Primary: data.gov.in — official Government of India pincode directory
  const key = process.env.DATA_GOV_IN_API_KEY;
  if (key) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const url = new URL("https://api.data.gov.in/resource/5c2f62fe-5afa-4119-a499-fec9d604d5bd");
      url.searchParams.set("api-key", key);
      url.searchParams.set("format", "json");
      url.searchParams.set("filters[pincode]", pin);
      url.searchParams.set("fields", "District,State");
      url.searchParams.set("limit", "1");
      const res = await fetch(url.toString(), { signal: controller.signal });
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        const r = data?.records?.[0];
        if (r?.District) return { district: r.District.toUpperCase(), state: r.State ?? "" };
      }
    } catch {}
  }

  // Fallback: community postal API
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: controller.signal });
    clearTimeout(timeout);
    const data = await res.json();
    const po = data?.[0]?.PostOffice?.[0];
    if (po?.District) return { district: po.District.toUpperCase(), state: po.State ?? "" };
  } catch {}

  return null;
}

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { pincodes } = await req.json();
  if (!Array.isArray(pincodes) || pincodes.length === 0) {
    return NextResponse.json({ receiverCities: {} });
  }

  await connectDB();

  const receiverCities: Record<string, string> = {};

  // 1. Serve cached districts from DB in one query
  const cached = await PincodeData.find({ pincode: { $in: pincodes }, district: { $exists: true, $ne: "" } }).lean();
  for (const doc of cached) {
    const d = doc as { pincode: string; district: string };
    if (d.district) receiverCities[d.pincode] = d.district.toUpperCase();
  }

  // 2. Fetch any pincodes not yet in DB
  const missing = pincodes.filter((p) => !receiverCities[p]);
  await Promise.all(
    missing.map(async (pin) => {
      const result = await fetchDistrict(pin);
      if (result) {
        receiverCities[pin] = result.district;
        await PincodeData.updateOne(
          { pincode: pin },
          { $set: { district: result.district, state: result.state } },
          { upsert: true }
        );
      }
    })
  );

  return NextResponse.json({ receiverCities });
}
