import { unstable_cache } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import Banner from "@/models/Banner";
import Settings from "@/models/Settings";
import ProductModel from "@/models/Product";
import { normalizeProduct } from "@/lib/api";
import type { Product } from "@/lib/types";

/**
 * Server-side reads for data that every visitor sees identically.
 *
 * These exist so the shell (hero, store name, metadata) can be rendered into the
 * first HTML response instead of being fetched from the browser after hydration.
 * The client used to paint a skeleton, download JS, hydrate, call /api/banners
 * (~700ms against Atlas) and only then begin loading the hero image — four
 * serial round trips before anything appeared.
 *
 * Results are cached across requests and tagged, so an admin edit can drop the
 * cache immediately rather than waiting out the TTL.
 */

export interface HeroBanner {
  image: string;
  badge: string;
  title: string;
  highlight: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  ctaSecondaryLabel: string;
  ctaSecondaryHref: string;
}

export const BANNERS_TAG = "banners";
export const SETTINGS_TAG = "settings";

export const getBanners = unstable_cache(
  async (): Promise<HeroBanner[]> => {
    try {
      await connectDB();
      const rows = await Banner.find({ active: true }).sort({ order: 1 }).lean();
      return (rows as Record<string, unknown>[]).map((b) => ({
        image: (b.image as string) || "",
        badge: (b.badge as string) || "",
        title: (b.title as string) || "",
        highlight: (b.highlight as string) || "",
        description: (b.description as string) || "",
        ctaLabel: (b.ctaLabel as string) || "Shop now",
        ctaHref: (b.ctaHref as string) || "/products",
        ctaSecondaryLabel: (b.ctaSecondaryLabel as string) || "",
        ctaSecondaryHref: (b.ctaSecondaryHref as string) || "",
      }));
    } catch {
      // A database hiccup shouldn't blank the homepage — the client component
      // falls back to its built-in slides when this comes back empty.
      return [];
    }
  },
  ["banners-active"],
  { revalidate: 300, tags: [BANNERS_TAG] }
);

export interface PublicStoreSettings {
  storeName: string;
  storeDescription: string;
}

export const getStoreSettings = unstable_cache(
  async (): Promise<PublicStoreSettings> => {
    try {
      await connectDB();
      const s = (await Settings.findOne().lean()) as Record<string, unknown> | null;
      return {
        storeName: (s?.storeName as string) || "Toyistry",
        storeDescription:
          (s?.storeDescription as string) || "Safe, joyful toys for every age.",
      };
    } catch {
      return { storeName: "Toyistry", storeDescription: "Safe, joyful toys for every age." };
    }
  },
  ["store-settings-public"],
  { revalidate: 300, tags: [SETTINGS_TAG] }
);

export const PRODUCTS_TAG = "products";

/**
 * Products for the homepage rails, read on the server so the first screenful
 * isn't a grid of skeletons waiting on an API round trip.
 */
export const getRailProducts = unstable_cache(
  async (featured: boolean, limit: number): Promise<Product[]> => {
    try {
      await connectDB();
      const filter: Record<string, unknown> = { hidden: { $ne: true } };
      if (featured) filter.tags = { $in: ["bestseller"] };
      const rows = await ProductModel.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
      return (rows as Record<string, unknown>[]).map((r) =>
        normalizeProduct({ ...r, _id: String(r._id) })
      );
    } catch {
      return [];
    }
  },
  ["rail-products"],
  { revalidate: 120, tags: [PRODUCTS_TAG] }
);

/**
 * The whole settings document, for seeding the client provider. Every page used
 * to call /api/settings after hydration just to learn the store name and the
 * announcement text — a database round trip on every navigation, and a visible
 * flash of default values before it landed.
 */
export const getPublicSettings = unstable_cache(
  async (): Promise<Record<string, unknown>> => {
    try {
      await connectDB();
      const s = (await Settings.findOne().lean()) as Record<string, unknown> | null;
      if (!s) return {};
      // Plain JSON only — Mongo ObjectIds and Dates can't cross to a client component.
      return JSON.parse(JSON.stringify(s)) as Record<string, unknown>;
    } catch {
      return {};
    }
  },
  ["store-settings-full"],
  { revalidate: 300, tags: [SETTINGS_TAG] }
);
