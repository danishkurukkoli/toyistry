import mongoose, { Schema, Document } from "mongoose";

export interface ISettings extends Document {
  storeName: string;
  storeEmail: string;
  storeDescription: string;
  currency: string;
  currencySymbol: string;
  timezone: string;
  freeShippingThreshold: number;
  shippingRate: number;
  internationalShipping: boolean;
  taxRate: number;
  payments: {
    cards: boolean;
    paypal: boolean;
    applePay: boolean;
    googlePay: boolean;
  };
  notifications: {
    newOrder: boolean;
    lowStock: boolean;
    dailySummary: boolean;
  };
  socialLinks: {
    instagram: string;
    twitter: string;
    facebook: string;
  };
  whatsappNumber: string;
  facebookPixelId: string;
  facebookPixelId2: string;
  clarityProjectId: string;
  footerPhone: string;
  footerAddress: string;
  announcement: string;
  announcementEnabled: boolean;
  codOtpEnabled: boolean;
  paymentGateway: "razorpay" | "whatsapp" | "cashfree" | "phonepe";
  whatsappOrderNumber: string;
  footerShopEnabled: boolean;
  footerCompanyEnabled: boolean;
  footerSupportEnabled: boolean;
  productFeaturesEnabled: boolean;
  // India Post barcode allocation (UPU S10). `barcodeNextSerial` is the cursor —
  // incremented atomically so two label exports can never claim the same number.
  barcodePrefix: string;
  barcodeSuffix: string;
  barcodeRangeStart: number;
  barcodeRangeEnd: number;
  barcodeNextSerial: number;
}

const SettingsSchema = new Schema<ISettings>(
  {
    storeName: { type: String, default: "Toyistry" },
    storeEmail: { type: String, default: "hello@toyistry.com" },
    storeDescription: { type: String, default: "Safe, joyful toys for every age." },
    currency: { type: String, default: "INR" },
    currencySymbol: { type: String, default: "₹" },
    timezone: { type: String, default: "Asia/Kolkata" },
    freeShippingThreshold: { type: Number, default: 0 },
    shippingRate: { type: Number, default: 0 },
    internationalShipping: { type: Boolean, default: false },
    taxRate: { type: Number, default: 0 },
    payments: {
      cards: { type: Boolean, default: true },
      paypal: { type: Boolean, default: true },
      applePay: { type: Boolean, default: false },
      googlePay: { type: Boolean, default: false },
    },
    notifications: {
      newOrder: { type: Boolean, default: true },
      lowStock: { type: Boolean, default: true },
      dailySummary: { type: Boolean, default: false },
    },
    socialLinks: {
      instagram: { type: String, default: "" },
      twitter: { type: String, default: "" },
      facebook: { type: String, default: "" },
    },
    whatsappNumber: { type: String, default: "" },
    facebookPixelId: { type: String, default: "" },
    facebookPixelId2: { type: String, default: "" },
    clarityProjectId: { type: String, default: "" },
    footerPhone: { type: String, default: "" },
    footerAddress: { type: String, default: "" },
    announcement: { type: String, default: "" },
    announcementEnabled: { type: Boolean, default: false },
    codOtpEnabled: { type: Boolean, default: false },
    paymentGateway: { type: String, default: "whatsapp", enum: ["razorpay", "whatsapp", "cashfree", "phonepe"] },
    whatsappOrderNumber: { type: String, default: "" },
    // Footer link columns — hidden by default; toggled from Admin → Settings.
    footerShopEnabled: { type: Boolean, default: false },
    footerCompanyEnabled: { type: Boolean, default: false },
    footerSupportEnabled: { type: Boolean, default: false },
    // Product-page Features tab — off by default while products have no features listed.
    productFeaturesEnabled: { type: Boolean, default: false },
    // India Post allocated EY47717796–EY47727795 (10,000 article numbers).
    barcodePrefix: { type: String, default: "EY" },
    barcodeSuffix: { type: String, default: "IN" },
    barcodeRangeStart: { type: Number, default: 47717796 },
    barcodeRangeEnd: { type: Number, default: 47727795 },
    barcodeNextSerial: { type: Number, default: 47717796 },
  },
  { timestamps: true }
);

export default mongoose.models.Settings || mongoose.model<ISettings>("Settings", SettingsSchema);
