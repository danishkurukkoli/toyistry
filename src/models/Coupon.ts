import mongoose, { Schema, Document } from "mongoose";
import type { DiscountType, CouponAppliesTo } from "@/lib/coupon";

export interface ICoupon extends Document {
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  appliesTo: CouponAppliesTo;
  productIds: string[];
  minOrderAmount: number;
  maxDiscountAmount: number;
  usageLimit: number; // total number of times the coupon can be redeemed (0 = unlimited)
  usedCount: number;
  active: boolean;
  // When true, this coupon's real terms are shown as the offer nudge on product pages.
  // Only one coupon can be featured at a time — text is always generated from this
  // coupon's actual fields, so the nudge can never advertise a discount that doesn't exist.
  featured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CouponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, default: "" },
    discountType: { type: String, enum: ["percent", "fixed"], default: "percent" },
    discountValue: { type: Number, required: true, min: 0 },
    appliesTo: { type: String, enum: ["all", "products"], default: "all" },
    productIds: { type: [String], default: [] },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscountAmount: { type: Number, default: 0, min: 0 },
    usageLimit: { type: Number, default: 0, min: 0 },
    usedCount: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Coupon || mongoose.model<ICoupon>("Coupon", CouponSchema);
