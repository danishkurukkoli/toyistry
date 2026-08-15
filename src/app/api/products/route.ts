import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import Product from "@/models/Product";
import { isAdmin } from "@/lib/auth";
import { PRODUCTS_TAG } from "@/lib/server-data";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const sort = searchParams.get("sort");
    const featured = searchParams.get("featured");
    const trending = searchParams.get("trending");
    const limit = Number(searchParams.get("limit")) || 0;

    // Hidden products are excluded from the storefront for everyone — including a
    // signed-in admin, whose cookie is sent to storefront pages too. Only the admin
    // product manager opts in explicitly via ?includeHidden=true.
    const includeHidden = searchParams.get("includeHidden") === "true" && isAdmin(req);

    const filter: Record<string, unknown> = {};
    if (!includeHidden) filter.hidden = { $ne: true };
    if (category && category !== "all") filter.category = category;
    if (featured === "true") filter.tags = { $in: ["bestseller"] };
    if (trending === "true") filter.tags = { $in: ["trending"] };
    if (search) {
      // Category is included because shoppers search the words they see in the
      // nav ("blocks", "puzzles", "soft toys") far more often than product names.
      // Spaces are matched against the hyphens in slugs.
      const slugish = search.trim().replace(/\s+/g, "[-\\s]");
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { tags: { $regex: search, $options: "i" } },
        { category: { $regex: slugish, $options: "i" } },
      ];
    }

    let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
    if (sort === "price-asc") sortObj = { price: 1 };
    if (sort === "price-desc") sortObj = { price: -1 };
    if (sort === "rating") sortObj = { rating: -1 };

    let query = Product.find(filter).sort(sortObj);
    if (limit > 0) query = query.limit(limit);
    const products = await query.lean();
    // Responses that include hidden products must never hit the shared/CDN cache,
    // or a later anonymous request within the cache window could see them too.
    return NextResponse.json(products, {
      headers: {
        "Cache-Control": includeHidden ? "private, no-store" : "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isAdmin(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await connectDB();
    const body = await req.json();
    const product = await Product.create(body);
    // The homepage rails are cached server-side; drop them so a new product shows up.
    revalidateTag(PRODUCTS_TAG, { expire: 0 });
    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("POST /api/products error:", error);
    // Surface validation/duplicate-key details so the admin UI can show why a
    // product was rejected instead of failing with an opaque "Server error".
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
