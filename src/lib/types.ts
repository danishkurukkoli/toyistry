/** Storefront category slugs — keep in sync with `categories` in lib/data.ts and the Product model enum. */
export type ProductCategory =
  | "soft-toys"
  | "building-blocks"
  | "learning"
  | "ride-ons"
  | "games-puzzles"
  | "baby-toddler";

export interface ProductVariant {
  _id?: string;
  color?: string;
  size?: string;
  sku: string;
  price?: number;
  compareAtPrice?: number;
  costPerItem?: number;
  quantity: number;
  inStock: boolean;
  images: string[];
  barcode?: string;
  weight?: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  longDescription: string;
  price: number;
  compareAtPrice?: number;
  category: ProductCategory;
  images: string[];
  videos?: string[];
  rating: number;
  reviewCount: number;
  inStock: boolean;
  prepaidOnly: boolean;
  fullCod: boolean;
  fullCodCharge?: number;
  codAdvance?: number;
  tags: string[];
  features: string[];
  colors?: string[];
  sizes?: string[];
  variants?: ProductVariant[];
  packOptionsEnabled?: boolean;
  packTiers?: PackTier[];
}

export interface PackTier {
  quantity: number;
  label: string;
  /** Optional total bundle price for this pack. Blank/0 = quantity × unit price (no bundle discount). */
  price?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
  variantId?: string;
  /** Per-unit price override (e.g. a custom pack/bundle price). Overrides variant/product price. */
  unitPrice?: number;
}

export interface Review {
  id: string;
  productId: string;
  author: string;
  rating: number;
  title: string;
  content: string;
  date: string;
  verified: boolean;
}
