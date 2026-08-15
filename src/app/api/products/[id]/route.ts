import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import Product from "@/models/Product";
import { isAdmin } from "@/lib/auth";
import { PRODUCTS_TAG } from "@/lib/server-data";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;
    // Support lookup by slug or MongoDB _id
    const product = await Product.findOne({
      $or: [{ slug: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : undefined }].filter(Boolean),
    }).lean();

    // Hidden products 404 on the storefront for everyone, including a signed-in
    // admin — only an explicit ?includeHidden=true from the admin panel sees them.
    const includeHidden = new URL(req.url).searchParams.get("includeHidden") === "true" && isAdmin(req);
    if (!product || ((product as Record<string, unknown>).hidden && !includeHidden)) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    // A hidden product must never land in the shared/CDN cache — an anonymous
    // request hitting the same URL within the cache window would see it too.
    return NextResponse.json(product, {
      headers: {
        "Cache-Control": includeHidden ? "private, no-store" : "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (error) {
    console.error("GET /api/products/[id] error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const { id } = await params;
    const body = await req.json();
    const product = await Product.findByIdAndUpdate(id, body, { new: true }).lean();
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    revalidateTag(PRODUCTS_TAG, { expire: 0 });
    return NextResponse.json(product);
  } catch (error) {
    console.error("PUT /api/products/[id] error:", error);
    const err = error as { name?: string; code?: number; message?: string };
    if (err?.name === "ValidationError") {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err?.code === 11000) {
      return NextResponse.json({ error: "A product with this slug already exists." }, { status: 400 });
    }
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const { id } = await params;
    const product = await Product.findByIdAndDelete(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    revalidateTag(PRODUCTS_TAG, { expire: 0 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/products/[id] error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
