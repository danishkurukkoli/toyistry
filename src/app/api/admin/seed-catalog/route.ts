import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { isOwner } from "@/lib/auth";
import Product from "@/models/Product";
import Review from "@/models/Review";
import { products as starterProducts, reviews as starterReviews } from "@/lib/data";
import { PRODUCTS_TAG } from "@/lib/server-data";

/**
 * Loads the starter toy catalogue into an empty database from the admin panel,
 * so a fresh deployment can be filled without running scripts locally.
 *
 * Owner only. Products are matched by slug and only created if missing — it
 * never overwrites or deletes a product the merchant has added or edited, so
 * pressing it twice is harmless.
 */
export async function POST(req: NextRequest) {
  if (!isOwner(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();

    let created = 0;
    let skipped = 0;
    let reviewsAdded = 0;

    for (const p of starterProducts) {
      if (await Product.exists({ slug: p.slug })) {
        skipped++;
        continue;
      }

      const productReviews = starterReviews.filter((r) => r.productId === p.id);
      const count = productReviews.length;
      const avg = count ? productReviews.reduce((s, r) => s + r.rating, 0) / count : 0;

      const doc = await Product.create({
        name: p.name,
        slug: p.slug,
        description: p.description,
        longDescription: p.longDescription,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        category: p.category,
        images: p.images,
        tags: p.tags,
        features: p.features,
        colors: p.colors ?? [],
        inStock: true,
        // Ratings come from the reviews actually stored, not the placeholder
        // numbers in the static data, so the storefront never overstates them.
        rating: Math.round(avg * 10) / 10,
        reviewCount: count,
        quantity: 25,
        status: "active",
        vendor: "Toyistry",
      });
      created++;

      if (count) {
        await Review.insertMany(
          productReviews.map((r) => ({
            productId: String(doc._id),
            author: r.author,
            rating: r.rating,
            title: r.title,
            content: r.content,
            verified: r.verified,
          }))
        );
        reviewsAdded += count;
      }
    }

    // The homepage rails are cached; show the new products straight away.
    revalidateTag(PRODUCTS_TAG, { expire: 0 });

    return NextResponse.json({ created, skipped, reviewsAdded });
  } catch (error) {
    console.error("POST /api/admin/seed-catalog error:", error);
    const msg = error instanceof Error ? error.message : "Server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
