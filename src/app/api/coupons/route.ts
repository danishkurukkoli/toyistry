import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Coupon from "@/models/Coupon";
import { isAdmin } from "@/lib/auth";

// GET all coupons (admin only)
export async function GET(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json(coupons);
  } catch (error) {
    console.error("GET /api/coupons error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

function normalize(body: Record<string, unknown>) {
  return {
    code: String(body.code || "").toUpperCase().trim(),
    description: String(body.description || ""),
    discountType: body.discountType === "fixed" ? "fixed" : "percent",
    discountValue: Math.max(0, Number(body.discountValue) || 0),
    appliesTo: body.appliesTo === "products" ? "products" : "all",
    productIds: Array.isArray(body.productIds) ? body.productIds.map(String) : [],
    minOrderAmount: Math.max(0, Number(body.minOrderAmount) || 0),
    maxDiscountAmount: Math.max(0, Number(body.maxDiscountAmount) || 0),
    usageLimit: Math.max(0, Number(body.usageLimit) || 0),
    active: body.active !== false,
    featured: body.featured === true,
  };
}

// Only one coupon can be featured on product pages at a time.
async function unfeatureOthers(exceptId: string) {
  await Coupon.updateMany({ _id: { $ne: exceptId } }, { $set: { featured: false } });
}

// POST create coupon (admin only)
export async function POST(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const body = await req.json();
    const data = normalize(body);
    if (!data.code) return NextResponse.json({ error: "Code is required" }, { status: 400 });
    if (data.discountValue <= 0) return NextResponse.json({ error: "Discount value must be greater than 0" }, { status: 400 });

    const existing = await Coupon.findOne({ code: data.code });
    if (existing) return NextResponse.json({ error: "A coupon with this code already exists" }, { status: 409 });

    const coupon = await Coupon.create(data);
    if (coupon.featured) await unfeatureOthers(coupon._id.toString());
    return NextResponse.json(coupon, { status: 201 });
  } catch (error) {
    console.error("POST /api/coupons error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// PUT update coupon (admin only)
export async function PUT(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const body = await req.json();
    const { _id } = body;
    if (!_id) return NextResponse.json({ error: "Missing _id" }, { status: 400 });
    const data = normalize(body);
    if (!data.code) return NextResponse.json({ error: "Code is required" }, { status: 400 });

    // Guard against duplicate codes on other coupons.
    const clash = await Coupon.findOne({ code: data.code, _id: { $ne: _id } });
    if (clash) return NextResponse.json({ error: "Another coupon already uses this code" }, { status: 409 });

    const coupon = await Coupon.findByIdAndUpdate(_id, data, { new: true });
    if (coupon?.featured) await unfeatureOthers(_id);
    return NextResponse.json(coupon);
  } catch (error) {
    console.error("PUT /api/coupons error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE coupon (admin only)
export async function DELETE(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    await Coupon.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/coupons error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
