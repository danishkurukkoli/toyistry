import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Coupon from "@/models/Coupon";

// GET the coupon (if any) marked "featured" for the product-page offer nudge.
// Public — no auth. Only returns a coupon that is active and still redeemable, and
// generates the display text from the coupon's real fields, so the storefront can
// never advertise a discount that isn't actually configured and usable.
export async function GET() {
  try {
    await connectDB();
    const coupon = (await Coupon.findOne({ featured: true, active: true }).lean()) as Record<string, unknown> | null;
    if (!coupon) return NextResponse.json({ offer: null });

    const usageLimit = Number(coupon.usageLimit) || 0;
    const usedCount = Number(coupon.usedCount) || 0;
    if (usageLimit > 0 && usedCount >= usageLimit) {
      return NextResponse.json({ offer: null });
    }

    const discountType = coupon.discountType as string;
    const discountValue = Number(coupon.discountValue) || 0;
    const appliesTo = coupon.appliesTo as string;

    const amount = discountType === "fixed" ? `₹${discountValue} off` : `Extra ${discountValue}% off`;
    const scope = appliesTo === "products" ? " on select items" : " this order";
    const label = `${amount}${scope}`;
    const subtext = (coupon.description as string)?.trim() || "Apply code at checkout";

    return NextResponse.json({
      offer: {
        code: coupon.code as string,
        label,
        subtext,
      },
    });
  } catch (error) {
    console.error("GET /api/coupons/featured error:", error);
    return NextResponse.json({ offer: null });
  }
}
