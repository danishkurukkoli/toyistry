import { Product, ProductCategory, Review } from "@/lib/types";
import { shopifyFetchProducts, shopifyFetchProductByHandle } from "@/lib/shopify";

const useShopify = !!(
  typeof window !== "undefined"
    ? process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN
    : process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN
);

// ─── MongoDB normalizers (fallback when Shopify is not configured) ───

export function normalizeProduct(p: Record<string, unknown>): Product {
  const rawVariants = Array.isArray(p.variants) ? (p.variants as Record<string, unknown>[]) : [];

  return {
    id: (p._id as string) || (p.id as string) || "",
    name: (p.name as string) || "",
    slug: (p.slug as string) || "",
    description: (p.description as string) || "",
    longDescription: (p.longDescription as string) || "",
    price: (p.price as number) || 0,
    compareAtPrice: p.compareAtPrice as number | undefined,
    category: (p.category as ProductCategory) || "soft-toys",
    images: (p.images as string[]) || [],
    videos: (p.videos as string[]) || [],
    rating: (p.rating as number) || 0,
    reviewCount: (p.reviewCount as number) || 0,
    inStock: (p.inStock as boolean) ?? true,
    prepaidOnly: (p.prepaidOnly as boolean) ?? false,
    fullCod: (p.fullCod as boolean) ?? false,
    fullCodCharge: (p.fullCodCharge as number) ?? 0,
    codAdvance: (p.codAdvance as number) ?? 50,
    tags: (p.tags as string[]) || [],
    features: (p.features as string[]) || [],
    colors: (p.colors as string[]) || [],
    sizes: (p.sizes as string[]) || [],
    packOptionsEnabled: (p.packOptionsEnabled as boolean) ?? false,
    packTiers: Array.isArray(p.packTiers)
      ? (p.packTiers as Record<string, unknown>[]).map((t) => ({
          quantity: (t.quantity as number) || 1,
          label: (t.label as string) || "",
          price: typeof t.price === "number" ? (t.price as number) : undefined,
        }))
      : [],
    variants: rawVariants.map((variant) => ({
      _id: (variant._id as string) || "",
      color: variant.color as string | undefined,
      size: variant.size as string | undefined,
      sku: (variant.sku as string) || "",
      price: variant.price as number | undefined,
      compareAtPrice: variant.compareAtPrice as number | undefined,
      costPerItem: variant.costPerItem as number | undefined,
      quantity: (variant.quantity as number) || 0,
      inStock: (variant.inStock as boolean) ?? true,
      images: Array.isArray(variant.images) ? (variant.images as string[]) : (variant.image ? [variant.image as string] : []),
      barcode: variant.barcode as string | undefined,
      weight: variant.weight as number | undefined,
    })),
  };
}

function normalizeReview(r: Record<string, unknown>): Review {
  return {
    id: (r._id as string) || (r.id as string) || "",
    productId: (r.productId as string) || "",
    author: (r.author as string) || "",
    rating: (r.rating as number) || 0,
    title: (r.title as string) || "",
    content: (r.content as string) || "",
    date: new Date((r.createdAt as string) || (r.date as string) || Date.now()).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
    verified: (r.verified as boolean) ?? false,
  };
}

// ─── Public API (auto-switches between Shopify and local) ───

export async function fetchProducts(params?: {
  category?: string;
  search?: string;
  sort?: string;
  featured?: boolean;
  trending?: boolean;
  /** Cap results server-side instead of fetching the whole catalog and slicing client-side. */
  limit?: number;
}): Promise<Product[]> {
  if (useShopify) {
    try {
      return await shopifyFetchProducts(params);
    } catch (err) {
      console.error("Shopify fetch failed, falling back to local:", err);
    }
  }

  try {
    const url = new URL("/api/products", window.location.origin);
    if (params?.category && params.category !== "all") url.searchParams.set("category", params.category);
    if (params?.search) url.searchParams.set("search", params.search);
    if (params?.sort) url.searchParams.set("sort", params.sort);
    if (params?.featured) url.searchParams.set("featured", "true");
    if (params?.trending) url.searchParams.set("trending", "true");
    if (params?.limit) url.searchParams.set("limit", String(params.limit));

    const res = await fetch(url.toString(), { next: { revalidate: 30 } });
    if (!res.ok) throw new Error("API error");
    const data = await res.json();
    if (Array.isArray(data)) return data.map(normalizeProduct);
    return [];
  } catch {
    return [];
  }
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  if (useShopify) {
    try {
      return await shopifyFetchProductByHandle(slug);
    } catch (err) {
      console.error("Shopify fetch failed, falling back to local:", err);
    }
  }

  try {
    const res = await fetch(`/api/products/${slug}`);
    if (!res.ok) throw new Error("not found");
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return normalizeProduct(data);
  } catch {
    return null;
  }
}

export async function fetchReviewsByProductId(productId: string): Promise<Review[]> {
  try {
    const res = await fetch(`/api/reviews?productId=${productId}`);
    if (!res.ok) throw new Error("error");
    const data = await res.json();
    if (Array.isArray(data)) return data.map(normalizeReview);
    return [];
  } catch {
    return [];
  }
}
