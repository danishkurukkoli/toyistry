import mongoose, { Schema, Document } from "mongoose";

export interface IVariant {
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

export interface IProduct extends Document {
  name: string;
  slug: string;
  description: string;
  longDescription: string;
  price: number;
  costPerItem?: number;
  compareAtPrice?: number;
  category: "soft-toys" | "building-blocks" | "learning" | "ride-ons" | "games-puzzles" | "baby-toddler";
  images: string[];
  videos: string[];
  rating: number;
  reviewCount: number;
  inStock: boolean;
  hidden: boolean;
  prepaidOnly: boolean;
  fullCod: boolean;
  fullCodCharge: number;
  codAdvance: number;
  tags: string[];
  features: string[];
  colors: string[];
  sizes: string[];
  variants: IVariant[];
  packOptionsEnabled: boolean;
  packTiers: { quantity: number; label: string; price?: number }[];
  sku: string;
  barcode?: string;
  quantity: number;
  lowStockThreshold: number;
  trackInventory: boolean;
  weight?: number;
  weightUnit: string;
  packageLength?: number;
  packageBreadth?: number;
  packageHeight?: number;
  status: "active" | "draft" | "archived";
  vendor: string;
  productType: string;
  createdAt: Date;
  updatedAt: Date;
}

const VariantSchema = new Schema<IVariant>(
  {
    color: { type: String },
    size: { type: String },
    sku: { type: String, default: "" },
    price: { type: Number },
    compareAtPrice: { type: Number },
    costPerItem: { type: Number },
    quantity: { type: Number, default: 0 },
    inStock: { type: Boolean, default: true },
    images: [{ type: String }],
    barcode: { type: String },
    weight: { type: Number },
  },
  { _id: true }
);

const ProductSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    longDescription: { type: String, default: "" },
    price: { type: Number, required: true },
    costPerItem: { type: Number },
    compareAtPrice: { type: Number },
    category: { type: String, required: true, enum: ["soft-toys", "building-blocks", "learning", "ride-ons", "games-puzzles", "baby-toddler"] },
    images: [{ type: String }],
    videos: [{ type: String }],
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    inStock: { type: Boolean, default: true },
    hidden: { type: Boolean, default: false },
    prepaidOnly: { type: Boolean, default: false },
    fullCod: { type: Boolean, default: false },
    fullCodCharge: { type: Number, default: 0 },
    codAdvance: { type: Number, default: 50 },
    tags: [{ type: String }],
    features: [{ type: String }],
    colors: [{ type: String }],
    sizes: [{ type: String }],
    variants: { type: [VariantSchema], default: [] },
    packOptionsEnabled: { type: Boolean, default: false },
    packTiers: {
      type: [new Schema({ quantity: { type: Number, default: 1 }, label: { type: String, default: "" }, price: { type: Number } }, { _id: false })],
      default: [],
    },
    sku: { type: String, default: "" },
    barcode: { type: String },
    quantity: { type: Number, default: 0 },
    lowStockThreshold: { type: Number, default: 5 },
    trackInventory: { type: Boolean, default: true },
    weight: { type: Number },
    weightUnit: { type: String, default: "kg" },
    packageLength: { type: Number },
    packageBreadth: { type: Number },
    packageHeight: { type: Number },
    status: { type: String, default: "active", enum: ["active", "draft", "archived"] },
    vendor: { type: String, default: "" },
    productType: { type: String, default: "" },
  },
  { timestamps: true }
);

ProductSchema.index({ category: 1, createdAt: -1 });
ProductSchema.index({ tags: 1 });
ProductSchema.index({ name: "text", description: "text" });

export default mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);
