import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import RestrictedPincode from "@/models/RestrictedPincode";
import { isAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await connectDB();
    const pincodes = await RestrictedPincode.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json(pincodes);
  } catch (error) {
    console.error("GET /api/pincode/list error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
