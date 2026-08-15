import { CartItem } from "@/lib/types";

/**
 * The effective per-unit price to charge for a cart line.
 * Priority: explicit per-line override (e.g. a custom pack/bundle price) →
 * selected variant price → base product price.
 * Use this everywhere a line price is shown or charged so cart, checkout, and orders agree.
 */
export function cartLineUnitPrice(item: CartItem): number {
  if (typeof item.unitPrice === "number") return item.unitPrice;
  const variant = item.variantId && item.product.variants
    ? item.product.variants.find((v) => v._id === item.variantId)
    : undefined;
  return variant?.price ?? item.product.price;
}
