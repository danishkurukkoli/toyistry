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

/**
 * Events are raw tracking data (page views, add-to-carts) and were never cleaned
 * up: on the Chillarakada cluster this collection reached ~390k documents and
 * most of the free tier's 512 MB. A TTL index lets MongoDB delete events older
 * than EVENT_RETENTION_DAYS on its own. Analytics only reads the last 30 days,
 * so nothing the dashboard shows is lost. Orders and customers are separate
 * collections and are never expired.
 *
 * The TTL index also serves createdAt sorts in either direction, so it replaces
 * the plain { createdAt: -1 } index that used to be here.
 */
export const EVENT_RETENTION_DAYS = 90;
EventSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: EVENT_RETENTION_DAYS * 24 * 60 * 60 }
);
EventSchema.index({ type: 1, createdAt: -1 });

export default mongoose.models.Event || mongoose.model<IEvent>("Event", EventSchema);
