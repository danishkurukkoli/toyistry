"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Lock, CreditCard, Check, ChevronLeft, Shield, Banknote, AlertTriangle, Truck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useSettings } from "@/context/SettingsContext";
import { trackEvent } from "@/lib/tracking";
import { fbInitiateCheckout, fbPurchase } from "@/lib/meta-pixel";
import { cartLineUnitPrice } from "@/lib/cart";
import { useToast, ToastViewport } from "@/components/Toast";

declare global {
  interface Window {
    Cashfree?: (config: { mode: "sandbox" | "production" }) => {
      checkout: (options: { paymentSessionId: string; redirectTarget?: string }) => Promise<{ error?: unknown; paymentDetails?: unknown }>;
    };
  }
}

// Tracks a payment that's mid-flight, so one that navigates the customer away
// (UPI intent, netbanking) can be resumed when they land back on checkout.
const CF_PENDING_KEY = "cf_pending_payment";
// PhonePe Standard Checkout is always a full-page redirect (no in-page modal, unlike
// Cashfree) — every PhonePe payment goes through this resume-on-return path.
const PP_PENDING_KEY = "pp_pending_payment";

let cashfreeSdkPromise: Promise<void> | null = null;
function loadCashfreeSdk(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.Cashfree) return Promise.resolve();
  if (!cashfreeSdkPromise) {
    cashfreeSdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Failed to load Cashfree SDK"));
      document.body.appendChild(script);
    });
  }
  return cashfreeSdkPromise;
}

export default function CheckoutPage() {
  const { items, totalPrice, clearCart, refreshProducts, appliedCoupon, couponDiscount, applyCoupon, removeCoupon } = useCart();
  const { settings, formatPrice } = useSettings();
  const { toast, showToast, dismissToast } = useToast();
  const [step, setStep] = useState<"info" | "payment" | "success">("info");
  const [orderNumber, setOrderNumber] = useState("");
  const [placing, setPlacing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"online" | "cod">("online");
  const [mounted, setMounted] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleApplyCoupon = async () => {
    setApplyingCoupon(true);
    const result = await applyCoupon(couponInput);
    setCouponMsg({ ok: result.ok, text: result.message });
    if (result.ok) setCouponInput("");
    setApplyingCoupon(false);
  };

  useEffect(() => {
    setMounted(true);
    refreshProducts();
  }, []);

  // Check if any item in cart is prepaid-only
  const hasPrepaidOnly = items.some((item) => item.product?.prepaidOnly);
  const prepaidOnlyItems = items.filter((item) => item.product?.prepaidOnly);

  // Customer form state
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [apartment, setApartment] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [zip, setZip] = useState("");
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [codRestricted, setCodRestricted] = useState(false);
  const [codRestrictionReason, setCodRestrictionReason] = useState("");

  // Check if all items in cart are fullCod (no advance needed) — only for Kerala customers
  // Detect Kerala from pincode (670–695) for reliability, fallback to state field
  const isKerala = (() => {
    if (/^\d{6}$/.test(zip)) {
      const prefix = parseInt(zip.slice(0, 3), 10);
      if (prefix >= 670 && prefix <= 695) return true;
    }
    return state?.toLowerCase().includes("kerala") || false;
  })();
  const allItemsFullCod = isKerala && items.length > 0 && items.every((item) => item.product?.fullCod);

  // Full COD if all items support it (Kerala + all items fullCod) → placed directly, no advance.
  const allFullCod = allItemsFullCod;

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // OTP state for COD
  const [otpSent, setOtpSent] = useState(false);
  const [otpValue, setOtpValue] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [otpPhone, setOtpPhone] = useState(""); // track which phone was verified

  // Load pincode database once (offline, ~1MB)
  const [pincodeDb, setPincodeDb] = useState<Record<string, { d: string; s: string }> | null>(null);
  useEffect(() => {
    fetch("/pincodes.json")
      .then((r) => r.json())
      .then(setPincodeDb)
      .catch(() => {});
  }, []);

  // Auto-fill state/district from pincode (instant offline lookup)
  useEffect(() => {
    if (!/^\d{6}$/.test(zip)) {
      setCodRestricted(false);
      return;
    }

    // Instant offline lookup from bundled pincode data
    if (pincodeDb && pincodeDb[zip]) {
      const data = pincodeDb[zip];
      if (data.d) setDistrict(data.d);
      if (data.s) setState(data.s);
    } else {
      // Fallback: detect state from pincode prefix
      const prefix = parseInt(zip.slice(0, 3), 10);
      if (prefix >= 670 && prefix <= 695) setState("Kerala");
    }

    // Still check COD restriction from API (lightweight call)
    setPincodeLoading(true);
    fetch(`/api/pincode?pincode=${zip}`)
      .then((r) => r.json())
      .then((data) => {
        if (!data.error) {
          // Update district/state if API has better data
          if (data.district && !district) setDistrict(data.district);
          if (data.state && !state) setState(data.state);
          setCodRestricted(!data.codAvailable);
          setCodRestrictionReason(data.restrictionReason || "");
        }
      })
      .catch(() => {})
      .finally(() => setPincodeLoading(false));
  }, [zip, pincodeDb]);

  const shipping = totalPrice >= settings.freeShippingThreshold ? 0 : settings.shippingRate;

  // COD charge logic:
  // - fullCod items: extra COD charge added for ALL COD customers (Kerala & non-Kerala)
  // - non-fullCod items: no extra charge, but advance is required
  const codChargeTotal = paymentMethod === "cod" ? items.reduce((sum, item) => sum + (item.product?.fullCod ? (item.product?.fullCodCharge || 0) * item.quantity : 0), 0) : 0;
  const grandTotal = Math.max(0, totalPrice + shipping + codChargeTotal - couponDiscount);

  // Advance logic:
  // - Kerala + all fullCod items: no advance needed (allFullCod = true)
  // - Non-Kerala + fullCod items: advance = fullCodCharge (the extra COD charge amount)
  // - Regular COD items (not fullCod): advance = product's codAdvance
  const codAdvance = (() => {
    if (allFullCod) return 0; // Kerala, no advance
    // For non-Kerala with fullCod items, advance = the extra charge amount
    const hasFullCodItems = items.some((item) => item.product?.fullCod);
    if (hasFullCodItems && !isKerala) {
      return items.reduce((sum, item) => sum + (item.product?.fullCod ? (item.product?.fullCodCharge || 0) * item.quantity : 0), 0) || 50;
    }
    // Regular COD: use per-product codAdvance (take max)
    return items.reduce((max, item) => Math.max(max, item.product?.codAdvance || 50), 50);
  })();

  // Get session ID for abandoned checkout tracking
  const getSessionId = () => {
    if (typeof window === "undefined") return "";
    return sessionStorage.getItem("vx_session") || "";
  };

  // Save checkout data for abandoned checkout recovery
  const saveAbandonedCheckout = (currentStep: string) => {
    const sessionId = getSessionId();
    if (!sessionId) return;
    fetch("/api/abandoned-checkouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        step: currentStep,
        customer: { email, firstName, lastName, phone },
        shippingAddress: { address, apartment, city, district, state, zip },
        items: items.filter((item) => item.product).map((item) => ({
          productId: item.product.id,
          name: item.product.name,
          price: cartLineUnitPrice(item),
          quantity: item.quantity,
          image: item.product.images?.[0] || "",
          selectedColor: item.selectedColor,
          selectedSize: item.selectedSize,
        })),
        cartValue: grandTotal,
      }),
    }).catch(() => {});
  };

  // Mark abandoned checkout as recovered
  const markCheckoutRecovered = () => {
    const sessionId = getSessionId();
    if (!sessionId) return;
    fetch("/api/abandoned-checkouts", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    }).catch(() => {});
  };

  useEffect(() => {
    if (items.length > 0) {
      trackEvent("checkout_started", { cartValue: totalPrice });
      fbInitiateCheckout(totalPrice, items.length);
    }
  }, []);

  const placeOrder = useCallback(async (
    paymentId: string,
    method: string = "cod",
    overrides?: {
      customer?: { email: string; firstName: string; lastName: string; phone: string };
      shippingAddress?: { address: string; apartment: string; city: string; district: string; state: string; zip: string };
      total?: number;
      advance?: number;
      codCharge?: number;
    }
  ) => {
    const orderData = {
      items: items.filter((item) => item.product).map((item) => ({
        productId: item.product.id,
        name: item.product.name,
        price: cartLineUnitPrice(item),
        quantity: item.quantity,
        image: item.product.images?.[0] || "",
        selectedColor: item.selectedColor,
        selectedSize: item.selectedSize,
      })),
      subtotal: totalPrice,
      shipping,
      discount: couponDiscount,
      couponCode: appliedCoupon?.code || "",
      // `total`/`advance`/`codCharge` prefer the override snapshot over live state —
      // after a full-page redirect (PhonePe, or Cashfree's UPI-intent/netbanking path)
      // the `paymentMethod` toggle resets to its default, which would silently zero
      // out the COD surcharge here even though the correct advance was already charged.
      total: overrides?.total ?? grandTotal,
      customer: overrides?.customer || { email, firstName, lastName, phone },
      shippingAddress: overrides?.shippingAddress || { address, apartment, city, district, state, zip },
      paymentMethod: method,
      paymentId,
      advance: overrides?.advance ?? (method === "cod" && !allFullCod ? codAdvance : 0),
      codCharge: overrides?.codCharge ?? (method === "cod" ? codChargeTotal : 0),
    };
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderData),
    });
    const data = await res.json();
    if (res.ok) {
      setOrderNumber(data.orderNumber);
      trackEvent("order_placed", { cartValue: grandTotal, metadata: { orderNumber: data.orderNumber } });
      fbPurchase(grandTotal, data.orderNumber, items.filter((i) => i.product).map((i) => ({ id: i.product.id, quantity: i.quantity })));
      markCheckoutRecovered();
      clearCart();
      setStep("success");
    } else {
      showToast("Failed to place order. Please try again.");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, totalPrice, shipping, grandTotal, couponDiscount, appliedCoupon, email, firstName, lastName, phone, address, apartment, city, district, state, zip, clearCart, allFullCod, codAdvance, codChargeTotal]);

  // Poll verification while the payment is still settling. A just-completed payment
  // often reads as "not paid yet" for a few seconds (the order sits in an interim
  // state until the gateway reconciles it), so a single immediate check wrongly
  // reports failure on a payment that actually went through. Keep asking until it
  // resolves either way. Shared by both Cashfree and PhonePe — both verify routes
  // return the same { status, reason } shape.
  const verifyGatewayPayment = useCallback(async (
    verifyEndpoint: string,
    gatewayOrderId: string
  ): Promise<{ status: "paid" | "pending" | "failed"; reason?: string }> => {
    const delays = [0, 1500, 2500, 3500, 5000, 5000];
    let last: { status: "paid" | "pending" | "failed"; reason?: string } = { status: "pending" };
    for (const wait of delays) {
      if (wait) await new Promise((r) => setTimeout(r, wait));
      try {
        const res = await fetch(`${verifyEndpoint}?order_id=${encodeURIComponent(gatewayOrderId)}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) { last = { status: "pending", reason: data?.error }; continue; }
        last = { status: data.status || (data.verified ? "paid" : "pending"), reason: data.reason };
        if (last.status === "paid" || last.status === "failed") return last;
      } catch {
        // Network blip — keep trying rather than declaring failure.
      }
    }
    return last;
  }, []);

  const verifyCashfreePayment = useCallback(
    (cfOrderId: string) => verifyGatewayPayment("/api/cashfree/verify", cfOrderId),
    [verifyGatewayPayment]
  );

  // Resolve a completed gateway payment into a placed order, or an honest message.
  // Shared by Cashfree and PhonePe. `overrides` carries the customer/address snapshot
  // taken at payment time — required for redirect-based gateways (PhonePe) where the
  // browser fully reloads this page on return, wiping the plain useState form fields.
  const settlePayment = useCallback(async (
    pendingKey: string,
    verifyEndpoint: string,
    gatewayOrderId: string,
    method: "online" | "cod",
    overrides?: {
      customer?: { email: string; firstName: string; lastName: string; phone: string };
      shippingAddress?: { address: string; apartment: string; city: string; district: string; state: string; zip: string };
      total?: number;
      advance?: number;
      codCharge?: number;
    }
  ) => {
    const outcome = await verifyGatewayPayment(verifyEndpoint, gatewayOrderId);
    if (outcome.status === "paid") {
      sessionStorage.removeItem(pendingKey);
      await placeOrder(gatewayOrderId, method, overrides);
      return;
    }
    if (outcome.status === "pending") {
      // Money may well have left the customer's account — never tell them it failed.
      showToast(
        `Payment is still being confirmed by the bank (ref ${gatewayOrderId}). Don't pay again — ` +
          `if it completes we'll confirm your order, otherwise any amount is auto-refunded.`
      );
      return;
    }
    showToast("Payment did not go through. No amount was charged — please try again.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verifyGatewayPayment, placeOrder]);

  const settleCashfreePayment = useCallback(
    (cfOrderId: string, method: "online" | "cod") => settlePayment(CF_PENDING_KEY, "/api/cashfree/verify", cfOrderId, method),
    [settlePayment]
  );

  // Customer came back from a redirect-based payment (or reloaded mid-payment):
  // pick the payment back up rather than silently dropping an order they paid for.
  // Checks both gateways — only one can ever have a pending payment at a time in
  // practice, but there's no harm in checking both.
  const resumedRef = useRef(false);
  useEffect(() => {
    if (!mounted || resumedRef.current || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const cfReturned = params.get("cf_order_id");
    const ppReturned = params.get("phonepe_order_id");

    type PendingSnapshot = {
      method?: "online" | "cod";
      customer?: { email: string; firstName: string; lastName: string; phone: string };
      shippingAddress?: { address: string; apartment: string; city: string; district: string; state: string; zip: string };
      total?: number;
      advance?: number;
      codCharge?: number;
    };
    let cfSaved: PendingSnapshot & { cfOrderId?: string } = {};
    let ppSaved: PendingSnapshot & { orderId?: string } = {};
    try { cfSaved = JSON.parse(sessionStorage.getItem(CF_PENDING_KEY) || "{}"); } catch {}
    try { ppSaved = JSON.parse(sessionStorage.getItem(PP_PENDING_KEY) || "{}"); } catch {}

    const cfOrderId = cfReturned || cfSaved.cfOrderId;
    const ppOrderId = ppReturned || ppSaved.orderId;
    if (!cfOrderId && !ppOrderId) return;

    resumedRef.current = true;
    if (cfReturned || ppReturned) {
      if (cfReturned) params.delete("cf_order_id");
      if (ppReturned) params.delete("phonepe_order_id");
      window.history.replaceState({}, "", `${window.location.pathname}${params.toString() ? `?${params}` : ""}`);
    }
    // Restore the visible form too, so the page doesn't look blank while we settle.
    const saved = cfOrderId ? cfSaved : ppSaved;
    if (saved.customer) {
      setEmail(saved.customer.email);
      setFirstName(saved.customer.firstName);
      setLastName(saved.customer.lastName);
      setPhone(saved.customer.phone);
    }
    if (saved.shippingAddress) {
      setAddress(saved.shippingAddress.address);
      setApartment(saved.shippingAddress.apartment);
      setCity(saved.shippingAddress.city);
      setDistrict(saved.shippingAddress.district);
      setState(saved.shippingAddress.state);
      setZip(saved.shippingAddress.zip);
    }
    setStep("payment");
    setPlacing(true);
    const overrides = {
      customer: saved.customer,
      shippingAddress: saved.shippingAddress,
      total: saved.total,
      advance: saved.advance,
      codCharge: saved.codCharge,
    };
    const resume = cfOrderId
      ? settlePayment(CF_PENDING_KEY, "/api/cashfree/verify", cfOrderId, cfSaved.method === "cod" ? "cod" : "online", overrides)
      : settlePayment(PP_PENDING_KEY, "/api/phonepe/verify", ppOrderId!, ppSaved.method === "cod" ? "cod" : "online", overrides);
    resume.finally(() => setPlacing(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  if (!mounted) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-900 rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  if (step === "success") {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <Check size={32} className="text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900">Order Confirmed!</h1>
        <p className="text-zinc-500 mt-2">Thank you for your purchase. Your order <strong>{orderNumber}</strong> has been placed.</p>
        {email && <p className="text-sm text-zinc-400 mt-4">A confirmation email will be sent to <strong>{email}</strong>.</p>}
        <Link
          href="/products"
          className="inline-flex items-center gap-2 mt-8 px-8 py-3 bg-zinc-900 text-white font-semibold rounded-lg hover:bg-zinc-800 transition-colors"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <Link href="/products" className="mt-4 inline-block text-sm text-zinc-500 hover:text-zinc-900">
          Go shopping &rarr;
        </Link>
      </div>
    );
  }

  // Place a Cash-on-Delivery order directly (no advance, no gateway).
  const handlePlaceCODOrder = async () => {
    if (hasPrepaidOnly) return;
    setPlacing(true);
    saveAbandonedCheckout("payment");
    try {
      await placeOrder("cod_no_advance", "cod");
    } catch {
      showToast("Something went wrong. Please try again.");
    }
    setPlacing(false);
  };

  const handleOrderViaWhatsApp = () => {
    const customerName = `${firstName} ${lastName}`.trim();
    const itemLines = items.filter((i) => i.product).map((item) => {
      const variant = [item.selectedColor, item.selectedSize].filter(Boolean).join(" / ");
      return `• ${item.product.name}${variant ? ` (${variant})` : ""} x${item.quantity} - ₹${(cartLineUnitPrice(item) * item.quantity).toFixed(0)}`;
    }).join("\n");
    const fullAddress = [address, apartment, city, district, state, zip].filter(Boolean).join(", ");
    const isCodChoice = paymentMethod === "cod";

    const message = `🛒 *Order Request*

*Name:* ${customerName}
*Phone:* ${phone}${email ? `\n*Email:* ${email}` : ""}

*Items:*
${itemLines}

*Subtotal:* ₹${totalPrice.toFixed(0)}
*Shipping:* ${shipping > 0 ? `₹${shipping.toFixed(0)}` : "Free"}${couponDiscount > 0 ? `\n*Discount${appliedCoupon ? ` (${appliedCoupon.code})` : ""}:* -₹${couponDiscount.toFixed(0)}` : ""}
*Total:* ₹${grandTotal.toFixed(0)}
*Payment:* ${isCodChoice ? "Cash on Delivery (COD)" : "Prepaid"}

*Delivery Address:*
${fullAddress}

I would like to place a ${isCodChoice ? "COD" : "prepaid"} order. Please confirm.`;

    const waNumber = settings.whatsappOrderNumber || settings.whatsappNumber;
    // Same-tab navigation (not window.open) — Facebook/Instagram's in-app browser silently
    // blocks or mishandles window.open() to wa.me, so taps produce no visible result there.
    // location.href is the reliable hand-off to the native WhatsApp app in that context.
    window.location.href = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
  };

  // Pay the required amount (full total for prepaid, or just the advance for COD
  // that needs one) via Cashfree, then place the order once payment is confirmed.
  const handleCashfreePayment = async () => {
    setPlacing(true);
    try {
      const amount = paymentMethod === "online" ? grandTotal : codAdvance;
      const res = await fetch("/api/cashfree", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          customer: { name: `${firstName} ${lastName}`.trim(), email, phone },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.paymentSessionId) {
        showToast(data.error || "Could not start payment. Please try again.");
        setPlacing(false);
        return;
      }

      // Gateway order created — customer is about to actually see the payment UI.
      saveAbandonedCheckout("payment");

      // Remember which payment is in flight so a redirect-based method (UPI intent,
      // netbanking) that navigates away can be picked back up when the customer returns.
      // Includes a customer/address/total snapshot — if that navigation fully reloads
      // this page, the plain useState fields (including the online/cod toggle, which
      // resets to its default) are gone and this is the only correct copy left.
      sessionStorage.setItem(
        CF_PENDING_KEY,
        JSON.stringify({
          cfOrderId: data.orderId,
          method: paymentMethod === "online" ? "online" : "cod",
          customer: { email, firstName, lastName, phone },
          shippingAddress: { address, apartment, city, district, state, zip },
          total: grandTotal,
          advance: paymentMethod === "cod" && !allFullCod ? codAdvance : 0,
          codCharge: paymentMethod === "cod" ? codChargeTotal : 0,
        })
      );

      await loadCashfreeSdk();
      const cashfree = window.Cashfree!({
        mode: process.env.NEXT_PUBLIC_CASHFREE_ENV === "production" ? "production" : "sandbox",
      });
      const result = await cashfree.checkout({
        paymentSessionId: data.paymentSessionId,
        redirectTarget: "_modal",
      });

      // Deliberately verify even when the SDK reports an error. It also errors on
      // benign cases (modal dismissed after paying, app-switch returns), and treating
      // that as failure abandons orders the customer actually paid for. Cashfree is
      // the source of truth, not the widget.
      if (result.error) {
        const outcome = await verifyCashfreePayment(data.orderId);
        if (outcome.status === "paid") {
          sessionStorage.removeItem(CF_PENDING_KEY);
          await placeOrder(data.orderId, paymentMethod === "online" ? "online" : "cod");
        } else if (outcome.status === "pending") {
          showToast(`Payment is still being confirmed (ref ${data.orderId}). Please don't pay again.`);
        } else {
          sessionStorage.removeItem(CF_PENDING_KEY);
          showToast("Payment was cancelled. No amount was charged — please try again.");
        }
        setPlacing(false);
        return;
      }

      await settleCashfreePayment(data.orderId, paymentMethod === "online" ? "online" : "cod");
    } catch {
      showToast("Something went wrong with payment. Please try again.");
    }
    setPlacing(false);
  };

  const handlePhonePePayment = async () => {
    setPlacing(true);
    try {
      const amount = paymentMethod === "online" ? grandTotal : codAdvance;
      const res = await fetch("/api/phonepe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          customer: { name: `${firstName} ${lastName}`.trim(), email, phone },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.redirectUrl) {
        showToast(data.error || "Could not start payment. Please try again.");
        setPlacing(false);
        return;
      }

      // Gateway order created — customer is about to be redirected to actually pay.
      saveAbandonedCheckout("payment");

      // PhonePe Standard Checkout always navigates the browser away — no in-page
      // modal like Cashfree — which fully reloads this page and wipes the plain
      // useState fields, including the online/cod toggle (resets to its default,
      // which would otherwise silently zero out the COD surcharge in the total).
      // This snapshot is the only surviving correct copy the resume-on-return
      // effect needs to place the order.
      sessionStorage.setItem(
        PP_PENDING_KEY,
        JSON.stringify({
          orderId: data.orderId,
          method: paymentMethod === "online" ? "online" : "cod",
          customer: { email, firstName, lastName, phone },
          shippingAddress: { address, apartment, city, district, state, zip },
          total: grandTotal,
          advance: paymentMethod === "cod" && !allFullCod ? codAdvance : 0,
          codCharge: paymentMethod === "cod" ? codChargeTotal : 0,
        })
      );

      window.location.href = data.redirectUrl;
      // Execution stops here — the browser is navigating away. Nothing after this
      // point runs; the resume-on-return effect takes over when the customer is back.
    } catch {
      showToast("Something went wrong with payment. Please try again.");
      setPlacing(false);
    }
  };

  // No-advance COD (Kerala full-COD) is placed directly. Everything else that needs
  // payment (online prepaid, or COD needing an advance) goes through the configured
  // gateway; otherwise falls back to WhatsApp to confirm.
  const canPlaceDirectly = paymentMethod === "cod" && allFullCod;
  const needsPayment = paymentMethod === "online" || (paymentMethod === "cod" && !allFullCod);

  const handlePlaceOrder = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (canPlaceDirectly) {
      handlePlaceCODOrder();
    } else if (needsPayment && settings.paymentGateway === "cashfree") {
      handleCashfreePayment();
    } else if (needsPayment && settings.paymentGateway === "phonepe") {
      handlePhonePePayment();
    } else {
      handleOrderViaWhatsApp();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      {/* Breadcrumb / Steps */}
      <div className="flex items-center gap-2 text-sm mb-8">
        <Link href="/cart" className="text-zinc-500 hover:text-zinc-900 flex items-center gap-1">
          <ChevronLeft size={14} /> Cart
        </Link>
        <span className="text-zinc-300">/</span>
        <button onClick={() => setStep("info")} className={step === "info" ? "text-zinc-900 font-medium" : "text-zinc-500"}>
          Information
        </button>
        <span className="text-zinc-300">/</span>
        <span className={step === "payment" ? "text-zinc-900 font-medium" : "text-zinc-400"}>Payment</span>
      </div>

      <div className="grid lg:grid-cols-5 gap-6 sm:gap-8 lg:gap-12">
        {/* Form */}
        <div className="lg:col-span-3">
          <form onSubmit={handlePlaceOrder}>
            {step === "info" && (
              <div>
                <h2 className="text-xl font-semibold text-zinc-900 mb-6">Delivery Details</h2>
                <div className="space-y-4">
                  <input type="text" placeholder="Full Name" required value={firstName} onChange={(e) => { setFirstName(e.target.value); setLastName(""); }} className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                  <input type="tel" placeholder="Mobile Number (10 digits)" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                  <div className="relative">
                    <input type="text" placeholder="PIN Code (6 digits)" required value={zip} onChange={(e) => setZip(e.target.value.replace(/\D/g, "").slice(0, 6))} className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                    {pincodeLoading && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-400">Loading...</span>}
                    {!pincodeLoading && state && zip.length === 6 && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-green-600">✓ {district ? `${district}, ` : ""}{state}</span>}
                  </div>
                  {/* Height-transitioned rather than hard-inserted, so resolving the pincode
                      lookup doesn't jump the form fields below it (async, not a direct
                      user-gesture, so it isn't covered by the browser's input-shielded CLS window). */}
                  <div className={`overflow-hidden transition-all duration-300 ease-out ${codRestricted ? "max-h-24 opacity-100" : "max-h-0 opacity-0"}`}>
                    <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                      <AlertTriangle size={16} className="text-amber-600 mt-0.5 shrink-0" />
                      <p className="text-xs text-amber-700">COD is not available for PIN code {zip}. {codRestrictionReason || "Please use online payment."}</p>
                    </div>
                  </div>
                  {(() => {
                    const showEstimate = !pincodeLoading && !!state && zip.length === 6;
                    const s = (state || "").toLowerCase();
                    let days = "6–10";
                    let label = state || "";
                    if (s.includes("kerala")) { days = "3–4"; label = "Kerala"; }
                    else if (s.includes("tamil") || s.includes("karnataka")) { days = "4–5"; label = s.includes("tamil") ? "Tamil Nadu" : "Karnataka"; }
                    else if (s.includes("andhra") || s.includes("telangana") || s.includes("goa")) { days = "5–6"; label = state; }
                    else if (s.includes("maharashtra")) { days = "7–8"; label = "Maharashtra"; }
                    const today = new Date();
                    const minDate = new Date(today); minDate.setDate(today.getDate() + parseInt(days));
                    const maxDate = new Date(today); maxDate.setDate(today.getDate() + parseInt(days.split("–")[1] || days));
                    const fmt = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
                    return (
                      <div className={`overflow-hidden transition-all duration-300 ease-out ${showEstimate ? "max-h-24 opacity-100" : "max-h-0 opacity-0"}`}>
                        <div className="flex items-center gap-2.5 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                          <Truck size={16} className="text-emerald-600 shrink-0" />
                          <div className="text-xs">
                            <p className="font-semibold text-emerald-800">Estimated delivery: {fmt(minDate)} – {fmt(maxDate)}</p>
                            <p className="text-emerald-600 mt-0.5">{days} business days to {label}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                  <input type="text" placeholder="Full Address (House no, Street, Area, Landmark)" required value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                  <div className="grid grid-cols-2 gap-3">
                    <input type="text" placeholder="District" required value={district} onChange={(e) => setDistrict(e.target.value)} className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                    <input type="text" placeholder="State" required value={state} onChange={(e) => setState(e.target.value)} className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                  </div>
                </div>

                {Object.keys(formErrors).length > 0 && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-xs font-semibold text-red-700 mb-1">Please fix the following:</p>
                    <ul className="text-xs text-red-600 space-y-0.5">
                      {Object.values(formErrors).map((err, i) => <li key={i}>• {err}</li>)}
                    </ul>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const errors: Record<string, string> = {};
                    if (!firstName.trim()) errors.firstName = "Name is required";
                    if (!phone.trim()) errors.phone = "Mobile number is required";
                    else {
                      // Indian mobile numbers always start 6-9, so a bare \d{10} let
                      // junk like 0000000000 or 1234567890 through — which mostly shows
                      // up on throwaway COD orders that turn into failed deliveries.
                      const digits = phone.replace(/\D/g, "").slice(-10);
                      if (!/^[6-9]\d{9}$/.test(digits)) {
                        errors.phone = "Enter a valid 10-digit mobile number";
                      } else if (/^(\d)\1{9}$/.test(digits)) {
                        // No real number is the same digit ten times (9999999999).
                        errors.phone = "Please enter your real mobile number so we can reach you about delivery";
                      }
                    }
                    if (!zip.trim()) errors.zip = "PIN code is required";
                    else if (!/^\d{6}$/.test(zip.trim())) errors.zip = "Enter a valid 6-digit PIN code";
                    if (!address.trim()) errors.address = "Address is required";
                    else if (address.trim().split(/\s+/).length < 2) errors.address = "Please enter full address (house/flat no, street, locality)";
                    if (!district.trim()) errors.district = "District is required";
                    if (!state.trim()) errors.state = "State is required";
                    setFormErrors(errors);
                    if (Object.keys(errors).length > 0) return;
                    saveAbandonedCheckout("info");
                    setStep("payment");
                  }}
                  className="w-full mt-4 py-3.5 bg-zinc-900 text-white font-semibold rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  Continue to Payment
                </button>
              </div>
            )}

            {step === "payment" && (
              <div>
                <h2 className="text-xl font-semibold text-zinc-900 mb-6">Payment Method</h2>

                <div className="space-y-3 mb-6">
                  {/* Prepaid option */}
                  <label className={`flex items-center justify-between p-4 border-2 rounded-lg cursor-pointer transition-colors ${paymentMethod === "online" ? "border-blue-600 bg-blue-50" : "border-zinc-200 hover:border-zinc-300"}`}>
                    <div className="flex items-center gap-3">
                      <input type="radio" name="payment" value="online" checked={paymentMethod === "online"} onChange={() => setPaymentMethod("online")} className="accent-blue-600" />
                      <div>
                        <p className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                          <Shield size={16} className="text-blue-600" /> Pay Online
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5">UPI, Credit/Debit Card, Net Banking, Wallets</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-400"><CreditCard size={14} /><span>UPI</span></div>
                  </label>

                  {/* COD option */}
                  <label className={`flex items-center justify-between p-4 border-2 rounded-lg transition-colors ${hasPrepaidOnly || codRestricted ? "border-zinc-100 bg-zinc-50 cursor-not-allowed opacity-60" : paymentMethod === "cod" ? "border-green-600 bg-green-50 cursor-pointer" : "border-zinc-200 hover:border-zinc-300 cursor-pointer"}`}>
                    <div className="flex items-center gap-3">
                      <input type="radio" name="payment" value="cod" checked={paymentMethod === "cod"} onChange={() => !(hasPrepaidOnly || codRestricted) && setPaymentMethod("cod")} disabled={hasPrepaidOnly || codRestricted} className="accent-green-600" />
                      <div>
                        <p className="text-sm font-semibold text-zinc-900 flex items-center gap-2"><Banknote size={16} className="text-green-600" /> Cash on Delivery</p>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {allFullCod ? (codChargeTotal > 0 ? `Includes ₹${codChargeTotal} extra charge · Pay on delivery` : "Pay full amount on delivery") : "We'll confirm your order on WhatsApp"}
                        </p>
                      </div>
                    </div>
                  </label>

                  {(hasPrepaidOnly || codRestricted) && (
                    <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                      <AlertTriangle size={16} className="text-amber-600 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-amber-700">COD not available for this order</p>
                        <p className="text-xs text-amber-600 mt-0.5">
                          {codRestricted ? `COD delivery is not available for PIN code ${zip}. Please use online payment.` : `${prepaidOnlyItems.map(i => i.product.name).join(", ")} ${prepaidOnlyItems.length === 1 ? "is" : "are"} available for prepaid orders only.`}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* OTP Verification for COD */}
                {paymentMethod === "cod" && settings.codOtpEnabled && !otpVerified && (
                  <div className="mb-4 p-4 bg-zinc-50 border border-zinc-200 rounded-xl space-y-3">
                    <p className="text-sm font-medium text-zinc-700">Verify your phone number to place COD order</p>
                    {!otpSent ? (
                      <button
                        type="button"
                        disabled={otpLoading}
                        onClick={async () => {
                          setOtpLoading(true);
                          setOtpError("");
                          try {
                            const res = await fetch("/api/otp", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ phone }),
                            });
                            const data = await res.json();
                            if (res.ok) {
                              setOtpSent(true);
                              setOtpPhone(phone);
                            } else {
                              setOtpError(data.error || "Failed to send OTP");
                            }
                          } catch { setOtpError("Something went wrong"); }
                          setOtpLoading(false);
                        }}
                        className="w-full py-2.5 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 disabled:opacity-50 transition-colors"
                      >
                        {otpLoading ? "Sending..." : `Send OTP to ${phone || "your phone"}`}
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-xs text-zinc-500">OTP sent to {otpPhone}. Check your WhatsApp.</p>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            placeholder="Enter 4-digit OTP"
                            value={otpValue}
                            onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, "").slice(0, 4))}
                            className="flex-1 px-4 py-2.5 border border-zinc-300 rounded-lg text-sm text-center font-semibold tracking-widest focus:outline-none focus:ring-2 focus:ring-zinc-900"
                          />
                          <button
                            type="button"
                            disabled={otpValue.length !== 4 || otpLoading}
                            onClick={async () => {
                              setOtpLoading(true);
                              setOtpError("");
                              try {
                                const res = await fetch("/api/otp", {
                                  method: "PUT",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ phone, otp: otpValue }),
                                });
                                const data = await res.json();
                                if (data.verified) {
                                  setOtpVerified(true);
                                } else {
                                  setOtpError(data.error || "Invalid OTP");
                                }
                              } catch { setOtpError("Verification failed"); }
                              setOtpLoading(false);
                            }}
                            className="px-5 py-2.5 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:opacity-40 transition-colors"
                          >
                            {otpLoading ? "..." : "Verify"}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => { setOtpSent(false); setOtpValue(""); setOtpError(""); }}
                          className="text-xs text-zinc-500 hover:text-zinc-900 underline"
                        >
                          Resend OTP
                        </button>
                      </div>
                    )}
                    {otpError && <p className="text-xs text-red-600">{otpError}</p>}
                  </div>
                )}
                {paymentMethod === "cod" && settings.codOtpEnabled && otpVerified && (
                  <div className="mb-4 flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <Check size={16} className="text-green-600" />
                    <p className="text-sm text-green-700 font-medium">Phone verified ✓</p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handlePlaceOrder()}
                  disabled={placing || (paymentMethod === "cod" && settings.codOtpEnabled && !otpVerified)}
                  className={`w-full py-3.5 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${
                    paymentMethod === "online"
                      ? "bg-blue-600 hover:bg-blue-700 shadow-blue-600/25"
                      : "bg-green-600 hover:bg-green-700 shadow-green-600/25"
                  }`}
                >
                  {placing ? "Processing..." : paymentMethod === "online"
                    ? ["cashfree", "phonepe"].includes(settings.paymentGateway)
                      ? <><Lock size={16} /> Pay {formatPrice(grandTotal)}</>
                      : <><Lock size={16} /> Continue on WhatsApp · {formatPrice(grandTotal)}</>
                    : needsPayment && ["cashfree", "phonepe"].includes(settings.paymentGateway)
                    ? <><Lock size={16} /> Pay Advance {formatPrice(codAdvance)}</>
                    : <><Banknote size={16} /> Place COD Order</>}
                </button>

                <p className="text-xs text-zinc-400 text-center mt-3 flex items-center justify-center gap-1">
                  <Lock size={10} /> Your information is encrypted and secure
                </p>
              </div>
            )}
          </form>
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-2">
          <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-6 sticky top-24">
            <h3 className="text-lg font-semibold mb-4">Order Summary</h3>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {items.filter((item) => item.product).map((item) => (
                <div key={item.product.id || Math.random()} className="flex gap-3">
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-zinc-200 shrink-0">
                    {item.product.images?.[0] ? (
                      <img src={item.product.images[0]} alt={item.product.name || "Product"} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-zinc-300" />
                    )}
                    <span className="absolute -top-1 -right-1 bg-zinc-700 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.product.name || "Product"}</p>
                    <p className="text-xs text-zinc-500">{item.selectedColor}</p>
                  </div>
                  <p className="text-sm font-medium">{formatPrice(cartLineUnitPrice(item) * item.quantity)}</p>
                </div>
              ))}
            </div>
            <hr className="my-4 border-zinc-200" />
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-600">Subtotal</span>
                <span>{formatPrice(totalPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-600">Shipping</span>
                <span>{shipping === 0 ? <span className="text-green-600">Free</span> : formatPrice(shipping)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount{appliedCoupon ? ` (${appliedCoupon.code})` : ""}</span>
                  <span>−{formatPrice(couponDiscount)}</span>
                </div>
              )}
              {codChargeTotal > 0 && (
                <div className="flex justify-between">
                  <span className="text-zinc-600">COD Charge</span>
                  <span>{formatPrice(codChargeTotal)}</span>
                </div>
              )}
              <hr className="border-zinc-200" />
              <div className="flex justify-between text-base font-bold">
                <span>Total</span>
                <span>{formatPrice(grandTotal)}</span>
              </div>
              {/* When an advance is due, spell out what's paid now vs on delivery.
                  Otherwise the button says "Pay Advance ₹150" while the summary says
                  ₹1,187 and the shopper can't tell which figure is being charged. */}
              {paymentMethod === "cod" && !allFullCod && codAdvance > 0 && (
                <div className="mt-2 rounded-lg bg-amber-50 border border-amber-200 p-3 space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-amber-800">
                    <span>Pay now (advance)</span>
                    <span>{formatPrice(codAdvance)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-amber-700">
                    <span>Pay on delivery</span>
                    <span>{formatPrice(Math.max(0, grandTotal - codAdvance))}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Promo code. Previously this lived only on /cart, so anyone arriving
                via Buy Now had no way to enter a code at all. */}
            <div className="mt-4 pt-4 border-t border-zinc-200">
              {appliedCoupon && couponDiscount > 0 ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                  <span className="text-sm font-semibold text-emerald-700">
                    {appliedCoupon.code} applied
                  </span>
                  <button
                    type="button"
                    onClick={() => { removeCoupon(); setCouponMsg(null); }}
                    className="text-xs text-emerald-700/70 hover:text-red-500 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Promo code"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleApplyCoupon(); } }}
                      className="flex-1 px-3 py-2.5 border border-zinc-300 rounded-lg text-sm uppercase focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      disabled={applyingCoupon || !couponInput.trim()}
                      className="px-4 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 disabled:opacity-40 transition-colors"
                    >
                      {applyingCoupon ? "..." : "Apply"}
                    </button>
                  </div>
                  {couponMsg && (
                    <p className={`mt-1.5 text-xs ${couponMsg.ok ? "text-emerald-600" : "text-red-500"}`}>{couponMsg.text}</p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <ToastViewport toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
