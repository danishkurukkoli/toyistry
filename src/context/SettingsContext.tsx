"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export interface StoreSettings {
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
  footerShopEnabled: boolean;
  footerCompanyEnabled: boolean;
  footerSupportEnabled: boolean;
  productFeaturesEnabled: boolean;
  whatsappOrderNumber: string;
}

const defaults: StoreSettings = {
  storeName: "Toyistry",
  storeEmail: "hello@toyistry.com",
  storeDescription: "Safe, joyful toys for every age.",
  currency: "INR",
  currencySymbol: "₹",
  timezone: "Asia/Kolkata",
  freeShippingThreshold: 0,
  shippingRate: 0,
  internationalShipping: false,
  taxRate: 0,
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
};

interface SettingsContextValue {
  settings: StoreSettings;
  loading: boolean;
  refresh: () => void;
  formatPrice: (amount: number) => string;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: defaults,
  loading: true,
  refresh: () => {},
  formatPrice: (n) => `₹${n.toFixed(2)}`,
});

export function SettingsProvider({ children }: { children: ReactNode }) {
  // Always start from `defaults` so the client's first render matches the server's
  // exactly — reading localStorage synchronously here (as this used to) differs between
  // SSR and a returning visitor's first paint, which is a hydration mismatch on every
  // single page load and forces React to tear down and rebuild the whole tree client-side.
  const [settings, setSettings] = useState<StoreSettings>(defaults);
  const [loading, setLoading] = useState(true);

  // Apply any cached settings post-hydration (a plain effect-driven update, not a
  // render-time difference, so it doesn't trigger a mismatch) to avoid a flash of
  // defaults before the fresh fetch below resolves.
  useEffect(() => {
    try {
      const cached = localStorage.getItem("store_settings");
      if (cached) setSettings((prev) => ({ ...prev, ...JSON.parse(cached) }));
    } catch {}
  }, []);

  const applySettings = (data: Record<string, unknown>) => {
    const merged: StoreSettings = {
      storeName: (data.storeName as string) || defaults.storeName,
      storeEmail: (data.storeEmail as string) || defaults.storeEmail,
      storeDescription: (data.storeDescription as string) || defaults.storeDescription,
      currency: (data.currency as string) || defaults.currency,
      currencySymbol: (data.currencySymbol as string) || defaults.currencySymbol,
      timezone: (data.timezone as string) || defaults.timezone,
      freeShippingThreshold: (data.freeShippingThreshold as number) ?? defaults.freeShippingThreshold,
      shippingRate: (data.shippingRate as number) ?? defaults.shippingRate,
      internationalShipping: (data.internationalShipping as boolean) ?? defaults.internationalShipping,
      taxRate: (data.taxRate as number) ?? defaults.taxRate,
      payments: { ...defaults.payments, ...(data.payments as Record<string, boolean>) },
      notifications: { ...defaults.notifications, ...(data.notifications as Record<string, boolean>) },
      socialLinks: { ...defaults.socialLinks, ...(data.socialLinks as Record<string, string>) },
      whatsappNumber: (data.whatsappNumber as string) || "",
      facebookPixelId: (data.facebookPixelId as string) || "",
      facebookPixelId2: (data.facebookPixelId2 as string) || "",
      clarityProjectId: (data.clarityProjectId as string) || "",
      footerPhone: (data.footerPhone as string) || "",
      footerAddress: (data.footerAddress as string) || "",
      announcement: (data.announcement as string) || "",
      announcementEnabled: (data.announcementEnabled as boolean) ?? false,
      codOtpEnabled: (data.codOtpEnabled as boolean) ?? false,
      paymentGateway: (["razorpay", "whatsapp", "cashfree", "phonepe"].includes(data.paymentGateway as string) ? data.paymentGateway : "whatsapp") as "razorpay" | "whatsapp" | "cashfree" | "phonepe",
      whatsappOrderNumber: (data.whatsappOrderNumber as string) || "",
      footerShopEnabled: (data.footerShopEnabled as boolean) ?? false,
      footerCompanyEnabled: (data.footerCompanyEnabled as boolean) ?? false,
      footerSupportEnabled: (data.footerSupportEnabled as boolean) ?? false,
      productFeaturesEnabled: (data.productFeaturesEnabled as boolean) ?? false,
    };
    setSettings(merged);
    try { localStorage.setItem("store_settings", JSON.stringify(merged)); } catch {}
  };

  const load = () => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (!data.error) applySettings(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const formatPrice = (amount: number) => `${settings.currencySymbol}${amount.toFixed(2)}`;

  return (
    <SettingsContext.Provider value={{ settings, loading, refresh: load, formatPrice }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);
