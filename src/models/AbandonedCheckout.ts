import mongoose, { Schema, Document } from "mongoose";

export interface IAbandonedCheckout extends Document {
  sessionId: string;
  step: "info" | "shipping" | "payment";
  customer: {
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;
  };
  shippingAddress: {
    address: string;
    apartment?: string;
    city: string;
    district?: string;
    state: string;
    zip: string;
  };
  items: Array<{
    productId: string;
    name: string;
    price: number;
    quantity: number;
    image: string;
    selectedColor?: string;
    selectedSize?: string;
  }>;
  cartValue: number;
  recovered: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AbandonedCheckoutSchema = new Schema<IAbandonedCheckout>(
  {
    sessionId: { type: String, required: true, index: true },
    step: { type: String, enum: ["info", "shipping", "payment"], default: "info" },
    customer: {
      email: { type: String, default: "" },
      firstName: { type: String, default: "" },
      lastName: { type: String, default: "" },
      phone: { type: String, default: "" },
    },
    shippingAddress: {
      address: { type: String, default: "" },
      apartment: { type: String, default: "" },
      city: { type: String, default: "" },
      district: { type: String, default: "" },
      state: { type: String, default: "" },
      zip: { type: String, default: "" },
    },
    items: [
      {
        productId: String,
        name: String,
        price: Number,
        quantity: Number,
        image: String,
        selectedColor: String,
        selectedSize: String,
      },
    ],
    cartValue: { type: Number, default: 0 },
    recovered: { type: Boolean, default: false },
  },
  { timestamps: true }
);

AbandonedCheckoutSchema.index({ createdAt: -1 });
AbandonedCheckoutSchema.index({ recovered: 1 });
AbandonedCheckoutSchema.index({ "customer.email": 1 });

export default mongoose.models.AbandonedCheckout ||
  mongoose.model<IAbandonedCheckout>("AbandonedCheckout", AbandonedCheckoutSchema);
