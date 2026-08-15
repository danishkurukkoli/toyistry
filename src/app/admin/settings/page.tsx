"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Store, Truck, Bell, Megaphone, Globe, Loader2, ShieldCheck, MapPin, BarChart2, CreditCard, BadgePercent, ScanBarcode } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { useAutosave } from "../save-status-context";

interface StoreSettings {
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
  barcodePrefix: string;
  barcodeSuffix: string;
  barcodeRangeStart: number;
  barcodeRangeEnd: number;
  barcodeNextSerial: number;
}

const defaultSettings: StoreSettings = {
  storeName: "Toyistry",
  storeEmail: "hello@toyistry.com",
  storeDescription: "Safe, joyful toys for every age.",
  currency: "USD",
  currencySymbol: "$",
  timezone: "America/New_York",
  freeShippingThreshold: 99,
  shippingRate: 9.99,
  internationalShipping: true,
  taxRate: 0.08,
  payments: { cards: true, paypal: true, applePay: false, googlePay: false },
  notifications: { newOrder: true, lowStock: true, dailySummary: false },
  socialLinks: { instagram: "", twitter: "", facebook: "" },
  whatsappNumber: "",
  facebookPixelId: "",
  facebookPixelId2: "",
  clarityProjectId: "",
  footerPhone: "",
  footerAddress: "",
  announcement: "",
  announcementEnabled: false,
  codOtpEnabled: false,
  paymentGateway: "whatsapp",
  whatsappOrderNumber: "",
  footerShopEnabled: false,
  footerCompanyEnabled: false,
  footerSupportEnabled: false,
  productFeaturesEnabled: false,
  barcodePrefix: "EY",
  barcodeSuffix: "IN",
  barcodeRangeStart: 47717796,
  barcodeRangeEnd: 47727795,
  barcodeNextSerial: 47717796,
};

const currencies = [
  { code: "USD", symbol: "$", label: "US Dollar ($)" },
  { code: "EUR", symbol: "€", label: "Euro (€)" },
  { code: "GBP", symbol: "£", label: "British Pound (£)" },
  { code: "INR", symbol: "₹", label: "Indian Rupee (₹)" },
  { code: "CAD", symbol: "CA$", label: "Canadian Dollar (CA$)" },
  { code: "AUD", symbol: "A$", label: "Australian Dollar (A$)" },
  { code: "JPY", symbol: "¥", label: "Japanese Yen (¥)" },
  { code: "AED", symbol: "د.إ", label: "UAE Dirham (د.إ)" },
];

const timezones = [
  { value: "America/New_York", label: "Eastern Time (EST/EDT)" },
  { value: "America/Chicago", label: "Central Time (CST/CDT)" },
  { value: "America/Denver", label: "Mountain Time (MST/MDT)" },
  { value: "America/Los_Angeles", label: "Pacific Time (PST/PDT)" },
  { value: "Europe/London", label: "London (GMT/BST)" },
  { value: "Europe/Paris", label: "Central Europe (CET/CEST)" },
  { value: "Asia/Kolkata", label: "India (IST)" },
  { value: "Asia/Tokyo", label: "Japan (JST)" },
  { value: "Asia/Dubai", label: "Dubai (GST)" },
  { value: "Australia/Sydney", label: "Sydney (AEST/AEDT)" },
];

export default function AdminSettingsPage() {
  const { refresh: refreshContext } = useSettings();
  const [settings, setSettings] = useState<StoreSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [cursorInput, setCursorInput] = useState("");
  const [savingCursor, setSavingCursor] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (!data.error) {
          setSettings({
            storeName: data.storeName || defaultSettings.storeName,
            storeEmail: data.storeEmail || defaultSettings.storeEmail,
            storeDescription: data.storeDescription || defaultSettings.storeDescription,
            currency: data.currency || defaultSettings.currency,
            currencySymbol: data.currencySymbol || defaultSettings.currencySymbol,
            timezone: data.timezone || defaultSettings.timezone,
            freeShippingThreshold: data.freeShippingThreshold ?? defaultSettings.freeShippingThreshold,
            shippingRate: data.shippingRate ?? defaultSettings.shippingRate,
            internationalShipping: data.internationalShipping ?? defaultSettings.internationalShipping,
            taxRate: data.taxRate ?? defaultSettings.taxRate,
            payments: { ...defaultSettings.payments, ...data.payments },
            notifications: { ...defaultSettings.notifications, ...data.notifications },
            socialLinks: { ...defaultSettings.socialLinks, ...data.socialLinks },
            whatsappNumber: data.whatsappNumber || "",
            facebookPixelId: data.facebookPixelId || "",
            facebookPixelId2: data.facebookPixelId2 || "",
            clarityProjectId: data.clarityProjectId || "",
            footerPhone: data.footerPhone || "",
            footerAddress: data.footerAddress || "",
            announcement: data.announcement || "",
            announcementEnabled: data.announcementEnabled ?? false,
            codOtpEnabled: data.codOtpEnabled ?? false,
            paymentGateway: (["razorpay", "whatsapp", "cashfree", "phonepe"].includes(data.paymentGateway) ? data.paymentGateway : "whatsapp") as "razorpay" | "whatsapp" | "cashfree" | "phonepe",
            whatsappOrderNumber: data.whatsappOrderNumber || "",
            footerShopEnabled: data.footerShopEnabled ?? false,
            footerCompanyEnabled: data.footerCompanyEnabled ?? false,
            footerSupportEnabled: data.footerSupportEnabled ?? false,
            productFeaturesEnabled: data.productFeaturesEnabled ?? false,
            barcodePrefix: data.barcodePrefix || defaultSettings.barcodePrefix,
            barcodeSuffix: data.barcodeSuffix || defaultSettings.barcodeSuffix,
            barcodeRangeStart: data.barcodeRangeStart ?? defaultSettings.barcodeRangeStart,
            barcodeRangeEnd: data.barcodeRangeEnd ?? defaultSettings.barcodeRangeEnd,
            barcodeNextSerial: data.barcodeNextSerial ?? defaultSettings.barcodeNextSerial,
          });
          setCursorInput(String(data.barcodeNextSerial ?? defaultSettings.barcodeNextSerial));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Autosave: any change persists automatically (debounced), with status shown in the
  // shared bottom-right pill. No manual "Save" needed.
  useAutosave(
    settings,
    async (s) => {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(s),
      });
      if (!res.ok) throw new Error("Failed to save settings");
      refreshContext();
    },
    { enabled: !loading, delay: 700 }
  );

  const update = (partial: Partial<StoreSettings>) => setSettings((prev) => ({ ...prev, ...partial }));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-zinc-400" size={24} />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Settings</h1>
        <p className="text-sm text-zinc-500">Changes save automatically as you edit.</p>
      </div>

      <div className="space-y-6">
        {/* Store Details */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Store size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">Store Details</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Store Name</label>
              <input
                type="text"
                value={settings.storeName}
                onChange={(e) => update({ storeName: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
              <p className="text-xs text-zinc-400 mt-1">Displayed in the header, emails, and browser tab</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Store Email</label>
              <input
                type="email"
                value={settings.storeEmail}
                onChange={(e) => update({ storeEmail: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Store Description</label>
              <textarea
                rows={2}
                value={settings.storeDescription}
                onChange={(e) => update({ storeDescription: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Currency</label>
                <select
                  value={settings.currency}
                  onChange={(e) => {
                    const cur = currencies.find((c) => c.code === e.target.value);
                    update({ currency: e.target.value, currencySymbol: cur?.symbol || "$" });
                  }}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Timezone</label>
                <select
                  value={settings.timezone}
                  onChange={(e) => update({ timezone: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  {timezones.map((tz) => (
                    <option key={tz.value} value={tz.value}>{tz.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Tax Rate (%)</label>
              <input
                type="number"
                step="0.01"
                value={(settings.taxRate * 100).toFixed(2)}
                onChange={(e) => update({ taxRate: parseFloat(e.target.value) / 100 || 0 })}
                className="w-full max-w-[200px] px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
          </div>
        </div>

        {/* Announcement Bar */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Megaphone size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">Announcement Bar</h2>
          </div>
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={settings.announcementEnabled}
                onChange={(e) => update({ announcementEnabled: e.target.checked })}
                className="rounded"
              />
              Show announcement bar on storefront
            </label>
            <input
              type="text"
              value={settings.announcement}
              onChange={(e) => update({ announcement: e.target.value })}
              placeholder="e.g. Free shipping on orders over $99!"
              className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
          </div>
        </div>

        {/* Product Page Offer — moved to Coupons */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-1">
            <BadgePercent size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">Product Page Offer</h2>
          </div>
          <p className="text-xs text-zinc-500">
            The offer nudge near Add to Cart is now generated from a real coupon — go to{" "}
            <Link href="/admin/coupons" className="font-medium text-zinc-900 underline">
              Admin → Coupons
            </Link>{" "}
            and mark one coupon as &quot;Feature on product pages&quot;. This keeps the text tied to an actual,
            working discount instead of free-text that could go stale.
          </p>
        </div>

        {/* Payment Gateway */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">Payment Gateway</h2>
          </div>
          <div className="space-y-3">
            {(["whatsapp", "cashfree", "phonepe", "razorpay"] as const).map((gw) => (
              <label key={gw} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${settings.paymentGateway === gw ? "border-zinc-900 bg-zinc-50" : "border-zinc-200 hover:border-zinc-300"}`}>
                <input
                  type="radio"
                  name="paymentGateway"
                  value={gw}
                  checked={settings.paymentGateway === gw}
                  onChange={() => update({ paymentGateway: gw })}
                  className="mt-0.5"
                />
                <div>
                  <p className="text-sm font-medium text-zinc-900 capitalize">{gw === "razorpay" ? "Razorpay" : gw === "cashfree" ? "Cashfree" : gw === "phonepe" ? "PhonePe" : "WhatsApp Orders"}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {gw === "razorpay" && "Customers pay via Razorpay (cards, UPI, net banking). Not wired up yet."}
                    {gw === "cashfree" && "Prepaid orders and advance-required COD orders are charged through Cashfree (cards, UPI, net banking, wallets). No-advance COD is placed directly."}
                    {gw === "phonepe" && "Prepaid orders and advance-required COD orders are charged through PhonePe (cards, UPI, net banking, wallets). Customer is redirected to PhonePe's hosted checkout and back. No-advance COD is placed directly."}
                    {gw === "whatsapp" && "Online payments & advance-required COD are confirmed via WhatsApp. No-advance COD is placed directly."}
                  </p>
                </div>
              </label>
            ))}
          </div>
          {settings.paymentGateway === "whatsapp" && (
            <div className="mt-4">
              <label className="block text-xs font-medium text-zinc-600 mb-1">WhatsApp Order Number</label>
              <input
                type="tel"
                value={settings.whatsappOrderNumber}
                onChange={(e) => update({ whatsappOrderNumber: e.target.value.trim() })}
                placeholder="e.g. 919876543210 (with country code, no +)"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
              <p className="text-xs text-zinc-400 mt-1">Orders from non-Kerala customers will be redirected to this WhatsApp number. Include country code without + (e.g. 919876543210).</p>
            </div>
          )}
        </div>

        {/* Footer Links */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-1">
            <Globe size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">Footer Links</h2>
          </div>
          <p className="text-xs text-zinc-500 mb-4">
            Show or hide the link columns in the site footer. The Contact column and the legal links
            (Privacy, Terms, Shipping, Returns) always stay visible.
          </p>
          <div className="space-y-2">
            {([
              { key: "footerShopEnabled", label: "Shop", desc: "Watches, Gadgets, All Products" },
              { key: "footerCompanyEnabled", label: "Company", desc: "About Us, Contact, FAQ, Blog" },
              { key: "footerSupportEnabled", label: "Support", desc: "Track Order, Shipping, Returns, FAQ" },
            ] as const).map((col) => (
              <label key={col.key} className="flex items-start gap-3 p-3 rounded-lg border border-zinc-200 hover:border-zinc-300 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={settings[col.key]}
                  onChange={(e) => update({ [col.key]: e.target.checked } as Partial<StoreSettings>)}
                  className="mt-0.5 rounded"
                />
                <div>
                  <p className="text-sm font-medium text-zinc-900">{col.label}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">{col.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Product Page */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-1">
            <BadgePercent size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">Product Page</h2>
          </div>
          <p className="text-xs text-zinc-500 mb-4">Control which sections appear on product pages.</p>
          <label className="flex items-start gap-3 p-3 rounded-lg border border-zinc-200 hover:border-zinc-300 cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={settings.productFeaturesEnabled}
              onChange={(e) => update({ productFeaturesEnabled: e.target.checked })}
              className="mt-0.5 rounded"
            />
            <div>
              <p className="text-sm font-medium text-zinc-900">Show the &quot;Features&quot; tab</p>
              <p className="text-xs text-zinc-500 mt-0.5">
                Off by default. Even when on, the tab only appears for products that actually have
                features listed, so it never shows an empty panel.
              </p>
            </div>
          </label>
        </div>

        {/* India Post Barcodes */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-1">
            <ScanBarcode size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">India Post Barcodes</h2>
          </div>
          <p className="text-xs text-zinc-500 mb-4">
            Article numbers are assigned automatically when you export shipping labels — no manual entry.
            Update this when India Post allocates you a new range.
          </p>

          {(() => {
            const remaining = Math.max(0, settings.barcodeRangeEnd - settings.barcodeNextSerial + 1);
            const total = Math.max(0, settings.barcodeRangeEnd - settings.barcodeRangeStart + 1);
            const used = Math.max(0, total - remaining);
            const low = remaining < 250;
            return (
              <div className={`mb-4 p-3 rounded-lg border ${low ? "bg-amber-50 border-amber-200" : "bg-zinc-50 border-zinc-200"}`}>
                <p className={`text-sm font-semibold ${low ? "text-amber-800" : "text-zinc-900"}`}>
                  {remaining.toLocaleString()} barcode{remaining === 1 ? "" : "s"} remaining
                  <span className="font-normal text-zinc-500"> · {used.toLocaleString()} of {total.toLocaleString()} used</span>
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Next to be issued: <span className="font-mono font-medium text-zinc-700">
                    {settings.barcodePrefix}{String(settings.barcodeNextSerial).padStart(8, "0")}…{settings.barcodeSuffix}
                  </span>
                </p>
                {low && <p className="text-xs text-amber-700 mt-1">Running low — request a new range from India Post.</p>}
              </div>
            );
          })()}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Prefix</label>
              <input
                type="text"
                value={settings.barcodePrefix}
                onChange={(e) => update({ barcodePrefix: e.target.value.toUpperCase().slice(0, 2) })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Country</label>
              <input
                type="text"
                value={settings.barcodeSuffix}
                onChange={(e) => update({ barcodeSuffix: e.target.value.toUpperCase().slice(0, 2) })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Range start</label>
              <input
                type="number"
                value={settings.barcodeRangeStart}
                onChange={(e) => update({ barcodeRangeStart: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Range end</label>
              <input
                type="number"
                value={settings.barcodeRangeEnd}
                onChange={(e) => update({ barcodeRangeEnd: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Next serial (cursor)</label>
              <input
                type="number"
                value={cursorInput}
                onChange={(e) => setCursorInput(e.target.value)}
                className="w-48 px-3 py-2 border border-zinc-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
            <button
              type="button"
              disabled={savingCursor || Number(cursorInput) === settings.barcodeNextSerial}
              onClick={async () => {
                const value = parseInt(cursorInput, 10);
                if (!Number.isInteger(value)) return;
                setSavingCursor(true);
                const send = (confirmRewind: boolean) =>
                  fetch("/api/barcodes/cursor", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ nextSerial: value, confirmRewind }),
                  });
                let res = await send(false);
                let data = await res.json();
                if (res.status === 409 && data.requiresConfirm) {
                  if (confirm(`${data.error}\n\nProceed anyway?`)) {
                    res = await send(true);
                    data = await res.json();
                  } else {
                    setSavingCursor(false);
                    return;
                  }
                }
                if (res.ok) {
                  update({ barcodeNextSerial: data.nextSerial });
                } else {
                  alert(data.error || "Could not update the cursor.");
                  setCursorInput(String(settings.barcodeNextSerial));
                }
                setSavingCursor(false);
              }}
              className="px-3 py-2 text-sm font-medium border border-zinc-300 rounded-lg hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {savingCursor ? "Saving…" : "Update cursor"}
            </button>
            <button
              type="button"
              onClick={() => setCursorInput(String(settings.barcodeRangeStart))}
              className="px-3 py-2 text-sm font-medium border border-zinc-300 rounded-lg hover:bg-zinc-50 transition-colors"
            >
              Reset to range start
            </button>
          </div>
          <p className="text-xs text-amber-700 mt-2">
            The cursor is saved separately (not by autosave) so a stale page can never rewind it.
            Moving it backwards re-issues numbers already printed on parcels — you&apos;ll be asked to confirm.
          </p>
        </div>

        {/* COD OTP Verification */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">COD OTP Verification</h2>
          </div>
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={settings.codOtpEnabled}
                onChange={(e) => update({ codOtpEnabled: e.target.checked })}
                className="rounded"
              />
              Require OTP verification for Cash on Delivery orders
            </label>
            <p className="text-xs text-zinc-500">When enabled, customers must verify their phone number via WhatsApp OTP before placing a COD order. Helps prevent fake orders.</p>
          </div>
        </div>

        {/* Shipping */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Truck size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">Shipping</h2>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Free Shipping Threshold ({settings.currencySymbol})</label>
                <input
                  type="number"
                  value={settings.freeShippingThreshold}
                  onChange={(e) => update({ freeShippingThreshold: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Standard Shipping Rate ({settings.currencySymbol})</label>
                <input
                  type="number"
                  step="0.01"
                  value={settings.shippingRate}
                  onChange={(e) => update({ shippingRate: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={settings.internationalShipping}
                onChange={(e) => update({ internationalShipping: e.target.checked })}
                className="rounded"
              />
              Enable international shipping
            </label>
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Bell size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">Notifications</h2>
          </div>
          <div className="space-y-3">
            {[
              { key: "newOrder" as const, label: "New order email" },
              { key: "lowStock" as const, label: "Low stock alerts" },
              { key: "dailySummary" as const, label: "Daily sales summary" },
            ].map((n) => (
              <label key={n.key} className="flex items-center gap-2 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={settings.notifications[n.key]}
                  onChange={(e) =>
                    update({ notifications: { ...settings.notifications, [n.key]: e.target.checked } })
                  }
                  className="rounded"
                />
                {n.label}
              </label>
            ))}
          </div>
        </div>

        {/* Social Links */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Globe size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">Social Links</h2>
          </div>
          <div className="space-y-3">
            {(["instagram", "twitter", "facebook"] as const).map((platform) => (
              <div key={platform}>
                <label className="block text-xs font-medium text-zinc-600 mb-1 capitalize">{platform}</label>
                <input
                  type="url"
                  value={settings.socialLinks[platform]}
                  onChange={(e) =>
                    update({ socialLinks: { ...settings.socialLinks, [platform]: e.target.value } })
                  }
                  placeholder={`https://${platform}.com/yourstore`}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>
            ))}
          </div>
          <div className="mt-4">
            <label className="block text-xs font-medium text-zinc-600 mb-1">WhatsApp Business Number</label>
            <input
              type="tel"
              value={settings.whatsappNumber}
              onChange={(e) => update({ whatsappNumber: e.target.value })}
              placeholder="e.g. 919876543210 (with country code, no +)"
              className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
            <p className="text-xs text-zinc-400 mt-1">Include country code without + or spaces. A floating WhatsApp button will appear on the store.</p>
          </div>
        </div>

        {/* Meta Pixel / Tracking */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-700"><path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/></svg>
            <h2 className="font-semibold text-zinc-900">Meta Pixel / Tracking</h2>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Facebook / Meta Pixel ID</label>
            <input
              type="text"
              value={settings.facebookPixelId}
              onChange={(e) => update({ facebookPixelId: e.target.value.trim() })}
              placeholder="e.g. 123456789012345"
              className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
            <p className="text-xs text-zinc-400 mt-1">Enter your Meta Pixel ID to track conversions (PageView, ViewContent, AddToCart, InitiateCheckout, Purchase). Find it in Meta Events Manager.</p>
          </div>
          <div className="mt-4">
            <label className="block text-xs font-medium text-zinc-600 mb-1">Facebook / Meta Pixel ID 2 (Optional)</label>
            <input
              type="text"
              value={settings.facebookPixelId2}
              onChange={(e) => update({ facebookPixelId2: e.target.value.trim() })}
              placeholder="e.g. 987654321098765"
              className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
            <p className="text-xs text-zinc-400 mt-1">Add a second Pixel ID if you have another ad account. Events will fire to both pixels.</p>
          </div>
        </div>

        {/* Microsoft Clarity */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart2 size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">Microsoft Clarity</h2>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Clarity Project ID</label>
            <input
              type="text"
              value={settings.clarityProjectId}
              onChange={(e) => update({ clarityProjectId: e.target.value.trim() })}
              placeholder="e.g. abc123xyz"
              className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
            <p className="text-xs text-zinc-400 mt-1">Find your Project ID in the Microsoft Clarity dashboard under Settings → Setup. Leave blank to disable.</p>
          </div>
        </div>

        {/* Footer Details */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <MapPin size={18} className="text-zinc-700" />
            <h2 className="font-semibold text-zinc-900">Footer Details</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Phone Number</label>
              <input
                type="tel"
                value={settings.footerPhone}
                onChange={(e) => update({ footerPhone: e.target.value })}
                placeholder="e.g. +91 8590434874"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Address</label>
              <textarea
                rows={2}
                value={settings.footerAddress}
                onChange={(e) => update({ footerAddress: e.target.value })}
                placeholder="e.g. Vailathur, Malappuram, Kerala 676551"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
              />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
