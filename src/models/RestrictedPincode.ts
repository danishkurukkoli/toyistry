import mongoose, { Schema, Document } from "mongoose";

export interface IRestrictedPincode extends Document {
  pincode: string;
  area: string;
  reason: string;
  createdAt: Date;
}

const RestrictedPincodeSchema = new Schema<IRestrictedPincode>(
  {
    pincode: { type: String, required: true, unique: true },
    area: { type: String, default: "" },
    reason: { type: String, default: "COD not available" },
  },
  { timestamps: true }
);

export default mongoose.models.RestrictedPincode || mongoose.model<IRestrictedPincode>("RestrictedPincode", RestrictedPincodeSchema);
