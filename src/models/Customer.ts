import mongoose, { Schema, Document } from "mongoose";

export interface ICustomer extends Document {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate?: Date;
  tags: string[];
  notes: string;
  acceptsMarketing: boolean;
  status: "active" | "inactive";
  addresses: Array<{
    address: string;
    city: string;
    state: string;
    zip: string;
    country: string;
    isDefault: boolean;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    // No `default: ""`. Checkout doesn't collect an email, so a default of "" made
    // every email-less customer collide on the unique index and get dropped.
    // Absent means absent; uniqueness is enforced by a partial index (see
    // scripts/fix-customer-index.mjs) that only applies to real addresses.
    email: { type: String, sparse: true },
    firstName: { type: String, required: true },
    lastName: { type: String, default: "" },
    phone: { type: String, default: "" },
    totalOrders: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    lastOrderDate: { type: Date },
    tags: [{ type: String }],
    notes: { type: String, default: "" },
    acceptsMarketing: { type: Boolean, default: false },
    status: { type: String, default: "active", enum: ["active", "inactive"] },
    addresses: [
      {
        address: String,
        city: String,
        state: String,
        zip: String,
        country: { type: String, default: "US" },
        isDefault: { type: Boolean, default: false },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.models.Customer || mongoose.model<ICustomer>("Customer", CustomerSchema);
