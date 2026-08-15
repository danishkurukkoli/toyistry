import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Review from "@/models/Review";
import Product from "@/models/Product";
import { isAdmin } from "@/lib/auth";

async function recalcProductRating(productId: string) {
  const reviews = await Review.find({ productId }).lean();
  const count = reviews.length;
  const avg = count > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;
  await Product.findByIdAndUpdate(productId, {
    rating: Math.round(avg * 10) / 10,
    reviewCount: count,
  });
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");
    const all = searchParams.get("all");
    const filter: Record<string, unknown> = {};
    if (productId) filter.productId = productId;
    const reviews = await Review.find(filter).sort({ createdAt: -1 }).lean();
    // If all=true, also attach product names
    if (all === "true") {
      // Legacy reviews may carry non-ObjectId productId values (e.g. old seed data
      // like "s1") — filter those out before querying, or Mongoose throws a CastError.
      const productIds = [...new Set(reviews.map((r) => r.productId))].filter((id) =>
        Types.ObjectId.isValid(id)
      );
      const products = await Product.find({ _id: { $in: productIds } }).select("name").lean();
      const nameMap: Record<string, string> = {};
      for (const p of products) nameMap[String(p._id)] = p.name;
      const enriched = reviews.map((r) => ({ ...r, productName: nameMap[String(r.productId)] || "Unknown" }));
      return NextResponse.json(enriched, {
        headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" },
      });
    }
    return NextResponse.json(reviews, {
      headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" },
    });
  } catch (error) {
    console.error("GET /api/reviews error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    // Admin posts can set verified; public submissions are always unverified
    if (!isAdmin(req)) {
      body.verified = false;
    }
    const review = await Review.create(body);
    await recalcProductRating(body.productId);
    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error("POST /api/reviews error:", error);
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
    const { _id, ...update } = body;
    const review = await Review.findByIdAndUpdate(_id, update, { new: true });
    if (!review) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await recalcProductRating(review.productId);
    return NextResponse.json(review);
  } catch (error) {
    console.error("PUT /api/reviews error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const body = await req.json();

    if (body.all === true) {
      const productIds = [...new Set((await Review.find().select("productId").lean()).map((r) => r.productId))];
      await Review.deleteMany({});
      await Promise.all(productIds.map((pid) => recalcProductRating(String(pid))));
      return NextResponse.json({ success: true });
    }

    if (Array.isArray(body.ids)) {
      const reviews = await Review.find({ _id: { $in: body.ids } }).select("productId").lean();
      await Review.deleteMany({ _id: { $in: body.ids } });
      const productIds = [...new Set(reviews.map((r) => String(r.productId)))];
      await Promise.all(productIds.map((pid) => recalcProductRating(pid)));
      return NextResponse.json({ success: true });
    }

    const review = await Review.findByIdAndDelete(body.id);
    if (!review) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await recalcProductRating(review.productId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/reviews error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
