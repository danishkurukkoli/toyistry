import mongoose, { Schema, Document } from "mongoose";

export interface IEvent extends Document {
  sessionId: string;
  type: "page_view" | "product_view" | "add_to_cart" | "remove_from_cart" | "checkout_started" | "order_placed" | "search";
  page?: string;
  productId?: string;
  productName?: string;
  searchQuery?: string;
  cartValue?: number;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  referrer?: string;
  createdAt: Date;
}

const EventSchema = new Schema<IEvent>(
  {
    sessionId: { type: String, required: true, index: true },
    type: {
      type: String,
      required: true,
      enum: ["page_view", "product_view", "add_to_cart", "remove_from_cart", "checkout_started", "order_placed", "search"],
      index: true,
    },
    page: { type: String },
    productId: { type: String },
    productName: { type: String },
    searchQuery: { type: String },
    cartValue: { type: Number },
    metadata: { type: Schema.Types.Mixed },
    ip: { type: String },
    userAgent: { type: String },
    referrer: { type: String },
  },
  { timestamps: true }
);

EventSchema.index({ createdAt: -1 });
EventSchema.index({ type: 1, createdAt: -1 });

export default mongoose.models.Event || mongoose.model<IEvent>("Event", EventSchema);
