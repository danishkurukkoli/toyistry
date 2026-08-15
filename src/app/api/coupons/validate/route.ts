import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Coupon from "@/models/Coupon";
import { computeCouponDiscount, type CouponLineItem, type CouponPublic } from "@/lib/coupon";

// POST { code, items: [{ productId, price, quantity }] }
// Storefront-facing: validates a coupon against the current cart and returns the
// discount plus the non-sensitive coupon data the client needs to keep it applied.
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const code = String(body.code || "").toUpperCase().trim();
    const rawItems: unknown = body.items;

    if (!code) return NextResponse.json({ valid: false, message: "Enter a coupon code." }, { status: 400 });

    const items: CouponLineItem[] = Array.isArray(rawItems)
      ? rawItems.map((i: Record<string, unknown>) => ({
          productId: String(i.productId || ""),
          price: Number(i.price) || 0,
          quantity: Number(i.quantity) || 0,
        }))
      : [];

    const coupon = await Coupon.findOne({ code }).lean() as Record<string, unknown> | null;
    if (!coupon) {
      return NextResponse.json({ valid: false, message: "Invalid coupon code." });
    }
    if (coupon.active === false) {
      return NextResponse.json({ valid: false, message: "This coupon is no longer active." });
    }

    // Purchase (usage) limit.
    const usageLimit = Number(coupon.usageLimit) || 0;
    const usedCount = Number(coupon.usedCount) || 0;
    if (usageLimit > 0 && usedCount >= usageLimit) {
      return NextResponse.json({ valid: false, message: "This coupon has reached its usage limit." });
    }

    const publicCoupon: CouponPublic = {
      code: coupon.code as string,
      description: coupon.description as string,
      discountType: coupon.discountType as CouponPublic["discountType"],
      discountValue: Number(coupon.discountValue) || 0,
      appliesTo: coupon.appliesTo as CouponPublic["appliesTo"],
      productIds: (coupon.productIds as string[]) || [],
      minOrderAmount: Number(coupon.minOrderAmount) || 0,
      maxDiscountAmount: Number(coupon.maxDiscountAmount) || 0,
    };

    const result = computeCouponDiscount(publicCoupon, items);

    if (result.discount <= 0) {
      return NextResponse.json({
        valid: false,
        message: result.reason || "This coupon can't be applied to your cart.",
      });
    }

    return NextResponse.json({
      valid: true,
      discount: result.discount,
      coupon: publicCoupon,
      message: `Coupon applied — you saved ₹${result.discount.toFixed(0)}!`,
    });
  } catch (error) {
    console.error("POST /api/coupons/validate error:", error);
    return NextResponse.json({ valid: false, message: "Something went wrong. Try again." }, { status: 500 });
  }
}
