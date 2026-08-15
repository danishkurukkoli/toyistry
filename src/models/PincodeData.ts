import mongoose, { Schema, Document } from "mongoose";

export interface IPincodeData extends Document {
  pincode: string;
  district: string;
  state: string;
  offices: string[];
  deliveryOffice: string; // e.g. "KOOVAPADY S.O" — used as RECEIVER CITY in India Post exports
}

const PincodeDataSchema = new Schema<IPincodeData>(
  {
    pincode: { type: String, required: true, unique: true, index: true },
    district: { type: String, required: true },
    state: { type: String, required: true },
    offices: [{ type: String }],
    deliveryOffice: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.PincodeData || mongoose.model<IPincodeData>("PincodeData", PincodeDataSchema);
