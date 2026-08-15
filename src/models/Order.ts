import mongoose, { Schema, Document } from "mongoose";

export interface IOrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  selectedColor?: string;
  selectedSize?: string;
}

export interface IOrder extends Document {
  orderNumber: string;
  items: IOrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  couponCode?: string;
  tax: number;
  total: number;
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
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
  paymentMethod: string;
  paymentId?: string;
  advance?: number;
  codCharge?: number;
  razorpayOrderId?: string;
  trackingId?: string;
  trackingUrl?: string;
  courierName?: string;
  statusHistory: {
    status: string;
    timestamp: Date;
    note?: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>({
  productId: { type: String, required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true },
  image: { type: String },
  selectedColor: { type: String },
  selectedSize: { type: String },
});

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    items: [OrderItemSchema],
    subtotal: { type: Number, required: true },
    shipping: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    couponCode: { type: String, default: "" },
    tax: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: {
      type: String,
      default: "pending",
      enum: ["pending", "processing", "shipped", "delivered", "cancelled", "no response", "on hold"],
    },
    customer: {
      email: { type: String, default: "" },
      firstName: { type: String, required: true },
      lastName: { type: String, default: "" },
      phone: { type: String },
    },
    shippingAddress: {
      address: { type: String, required: true },
      apartment: { type: String },
      city: { type: String, default: "" },
      district: { type: String },
      state: { type: String, required: true },
      zip: { type: String, required: true },
    },
    paymentMethod: { type: String, default: "razorpay" },
    paymentId: { type: String },
    advance: { type: Number, default: 0 },
    codCharge: { type: Number, default: 0 },
    razorpayOrderId: { type: String },
    trackingId: { type: String },
    trackingUrl: { type: String },
    courierName: { type: String },
    statusHistory: [
      {
        status: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        note: { type: String },
      },
    ],
  },
  { timestamps: true }
);

OrderSchema.index({ "customer.phone": 1, createdAt: -1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);
