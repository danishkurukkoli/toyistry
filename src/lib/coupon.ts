// Shared, pure coupon logic — safe to import on both client and server.
// No mongoose / server-only imports here.

export type DiscountType = "percent" | "fixed";
export type CouponAppliesTo = "all" | "products";

/** The non-sensitive coupon shape shared with the storefront. */
export interface CouponPublic {
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  appliesTo: CouponAppliesTo;
  productIds: string[];
  minOrderAmount: number;
  maxDiscountAmount: number;
}

export interface CouponLineItem {
  productId: string;
  price: number;
  quantity: number;
}

export interface CouponComputation {
  discount: number;
  eligibleSubtotal: number;
  cartSubtotal: number;
  /** Set when discount is 0 because a rule wasn't met (shown to the shopper). */
  reason?: string;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Computes the discount a coupon yields for a given set of cart line items.
 * Enforces product eligibility, minimum order amount, and the max-discount cap.
 * Pure and deterministic so the cart, checkout, and server all agree on the number.
 */
export function computeCouponDiscount(
  coupon: CouponPublic,
  items: CouponLineItem[]
): CouponComputation {
  const cartSubtotal = round2(items.reduce((s, i) => s + i.price * i.quantity, 0));

  const eligibleItems =
    coupon.appliesTo === "all"
      ? items
      : items.filter((i) => coupon.productIds.includes(i.productId));

  const eligibleSubtotal = round2(
    eligibleItems.reduce((s, i) => s + i.price * i.quantity, 0)
  );

  if (eligibleSubtotal <= 0) {
    return {
      discount: 0,
      eligibleSubtotal,
      cartSubtotal,
      reason: "This coupon isn't valid for the items in your cart.",
    };
  }

  // Minimum order amount is checked against the whole cart subtotal.
  if (coupon.minOrderAmount > 0 && cartSubtotal < coupon.minOrderAmount) {
    const remaining = round2(coupon.minOrderAmount - cartSubtotal);
    return {
      discount: 0,
      eligibleSubtotal,
      cartSubtotal,
      reason: `Add ₹${remaining.toFixed(0)} more to use this coupon (min order ₹${coupon.minOrderAmount.toFixed(0)}).`,
    };
  }

  let raw =
    coupon.discountType === "percent"
      ? eligibleSubtotal * (coupon.discountValue / 100)
      : coupon.discountValue;

  // Cap by the max discount amount, if set.
  if (coupon.maxDiscountAmount > 0) {
    raw = Math.min(raw, coupon.maxDiscountAmount);
  }

  // Never discount more than the eligible products are worth.
  const discount = round2(Math.max(0, Math.min(raw, eligibleSubtotal)));

  return { discount, eligibleSubtotal, cartSubtotal };
}
