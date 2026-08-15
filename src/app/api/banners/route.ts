import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import Banner from "@/models/Banner";
import { BANNERS_TAG } from "@/lib/server-data";

const defaultBanners = [
  {
    image: "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=1200&h=1200&fit=crop",
    badge: "New this week",
    title: "Toys they'll actually",
    highlight: "keep playing with",
    description: "Open-ended, age-graded and safety-checked. The kind of toy that survives a year, not a weekend.",
    ctaLabel: "Shop best sellers",
    ctaHref: "/category/building-blocks",
    ctaSecondaryLabel: "Shop by age",
    ctaSecondaryHref: "/products",
    order: 0,
    active: true,
  },
  {
    image: "https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=1200&h=1200&fit=crop",
    badge: "Cuddle club",
    title: "Soft toys, safe",
    highlight: "from day one",
    description: "Embroidered eyes, hypoallergenic fill and machine washable. Nothing to come loose, nothing to worry about.",
    ctaLabel: "Shop soft toys",
    ctaHref: "/category/soft-toys",
    ctaSecondaryLabel: "See all toys",
    ctaSecondaryHref: "/products",
    order: 2,
    active: true,
  },
  {
    image: "https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=1200&h=1200&fit=crop",
    badge: "Screen-free",
    title: "Learning that feels",
    highlight: "like playing",
    description: "Science kits, wooden puzzles and games that keep little hands busy and screens switched off.",
    ctaLabel: "Shop learning",
    ctaHref: "/category/learning",
    ctaSecondaryLabel: "Gift ideas",
    ctaSecondaryHref: "/search?q=gift",
    order: 3,
    active: true,
  },
];

// GET all banners (active only for storefront, all for admin)
export async function GET(req: NextRequest) {
  await connectDB();
  const all = req.nextUrl.searchParams.get("all") === "true";
  const filter = all ? {} : { active: true };

  let banners = await Banner.find(filter).sort({ order: 1 }).lean();

  // Auto-seed default banners if DB is empty
  if (banners.length === 0) {
    const total = await Banner.countDocuments();
    if (total === 0) {
      await Banner.insertMany(defaultBanners);
      banners = await Banner.find(filter).sort({ order: 1 }).lean();
    }
  }

  return NextResponse.json(banners);
}

// POST create a new banner
export async function POST(req: NextRequest) {
  await connectDB();
  const body = await req.json();
  const count = await Banner.countDocuments();
  const banner = await Banner.create({ ...body, order: body.order ?? count });
  revalidateTag(BANNERS_TAG, { expire: 0 });
  return NextResponse.json(banner, { status: 201 });
}

// PUT update a banner
export async function PUT(req: NextRequest) {
  await connectDB();
  const body = await req.json();
  const { _id, ...update } = body;
  if (!_id) return NextResponse.json({ error: "Missing _id" }, { status: 400 });
  const banner = await Banner.findByIdAndUpdate(_id, update, { new: true });
  revalidateTag(BANNERS_TAG, { expire: 0 });
  return NextResponse.json(banner);
}

// DELETE a banner
export async function DELETE(req: NextRequest) {
  await connectDB();
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await Banner.findByIdAndDelete(id);
  revalidateTag(BANNERS_TAG, { expire: 0 });
  return NextResponse.json({ success: true });
}
