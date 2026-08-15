import mongoose, { Schema, Document } from "mongoose";

export interface IBanner extends Document {
  image: string;
  badge: string;
  title: string;
  highlight: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  ctaSecondaryLabel: string;
  ctaSecondaryHref: string;
  gradient: string;
  order: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BannerSchema = new Schema<IBanner>(
  {
    image: { type: String, required: true },
    badge: { type: String, default: "" },
    title: { type: String, required: true },
    highlight: { type: String, default: "" },
    description: { type: String, default: "" },
    ctaLabel: { type: String, default: "Shop Now" },
    ctaHref: { type: String, default: "/products" },
    ctaSecondaryLabel: { type: String, default: "" },
    ctaSecondaryHref: { type: String, default: "" },
    gradient: { type: String, default: "from-slate-950/90 via-slate-950/70 to-transparent" },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.Banner || mongoose.model<IBanner>("Banner", BannerSchema);
