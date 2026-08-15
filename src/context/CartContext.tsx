"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { Product, CartItem } from "@/lib/types";
import { trackEvent } from "@/lib/tracking";
import { createShopifyCheckout } from "@/lib/shopify";
import { fetchProducts } from "@/lib/api";
import { computeCouponDiscount, type CouponPublic } from "@/lib/coupon";
import { cartLineUnitPrice } from "@/lib/cart";

const useShopify = !!process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;

interface CartContextType {
  items: CartItem[];
  addItem: (product: Product, quantity?: number, color?: string, size?: string, variantId?: string, unitPrice?: number) => void;
  removeItem: (productId: string, variantId?: string) => void;
  updateQuantity: (productId: string, quantity: number, variantId?: string) => void;
  clearCart: () => void;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  totalItems: number;
  totalPrice: number;
  appliedCoupon: CouponPublic | null;
  couponDiscount: number;
  discountedTotal: number;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  checkoutViaShopify: () => Promise<void>;
  isShopifyEnabled: boolean;
  refreshProducts: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponPublic | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("cart");
    if (saved) {
      try {
        setItems(JSON.parse(saved));
      } catch {}
    }
    const savedCoupon = localStorage.getItem("coupon");
    if (savedCoupon) {
      try {
        setAppliedCoupon(JSON.parse(savedCoupon));
      } catch {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    if (appliedCoupon) localStorage.setItem("coupon", JSON.stringify(appliedCoupon));
    else localStorage.removeItem("coupon");
  }, [appliedCoupon]);

  const addItem = useCallback(
    (product: Product, quantity = 1, color?: string, size?: string, variantId?: string, unitPrice?: number) => {
      setItems((prev) => {
        // Lines with a different price override (e.g. a pack price) stay separate.
        const sameLine = (i: CartItem) =>
          i.product.id === product.id &&
          (i.variantId || "") === (variantId || "") &&
          (i.unitPrice ?? null) === (unitPrice ?? null);
        const existing = prev.find(sameLine);
        if (existing) {
          return prev.map((i) => (sameLine(i) ? { ...i, quantity: i.quantity + quantity } : i));
        }
        return [...prev, { product, quantity, selectedColor: color, selectedSize: size, variantId, unitPrice }];
      });
      setIsOpen(true);
      trackEvent("add_to_cart", {
        productId: product.id,
        productName: product.name,
      });
    },
    []
  );

  const removeItem = useCallback((productId: string, variantId?: string) => {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.product.id === productId && (i.variantId || "") === (variantId || ""))
      )
    );
    trackEvent("remove_from_cart", { productId });
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number, variantId?: string) => {
    if (quantity <= 0) {
      setItems((prev) =>
        prev.filter(
          (i) => !(i.product.id === productId && (i.variantId || "") === (variantId || ""))
        )
      );
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.product.id === productId && (i.variantId || "") === (variantId || "")
          ? { ...i, quantity }
          : i
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
  }, []);
  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  // Resolve the effective (override/variant-aware) unit price for a cart line.
  const lineUnitPrice = cartLineUnitPrice;

  const totalPrice = items.reduce((sum, i) => sum + lineUnitPrice(i) * i.quantity, 0);

  // Discount is re-derived from the live cart on every render, so removing an
  // eligible product or dropping below the minimum order amount updates it instantly.
  const couponDiscount = appliedCoupon
    ? computeCouponDiscount(
        appliedCoupon,
        items.map((i) => ({ productId: i.product.id, price: lineUnitPrice(i), quantity: i.quantity }))
      ).discount
    : 0;
  const discountedTotal = Math.max(0, totalPrice - couponDiscount);

  const applyCoupon = useCallback(
    async (code: string): Promise<{ ok: boolean; message: string }> => {
      const trimmed = code.trim();
      if (!trimmed) return { ok: false, message: "Enter a coupon code." };
      try {
        const res = await fetch("/api/coupons/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: trimmed,
            items: items.map((i) => ({ productId: i.product.id, price: lineUnitPrice(i), quantity: i.quantity })),
          }),
        });
        const data = await res.json();
        if (data.valid && data.coupon) {
          setAppliedCoupon(data.coupon as CouponPublic);
          trackEvent("coupon_applied", { metadata: { code: trimmed, discount: data.discount } });
          return { ok: true, message: data.message || "Coupon applied!" };
        }
        return { ok: false, message: data.message || "Invalid coupon." };
      } catch {
        return { ok: false, message: "Couldn't apply coupon. Try again." };
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items]
  );

  const removeCoupon = useCallback(() => setAppliedCoupon(null), []);

  // Refresh product data in cart from API (picks up fullCod, price changes, etc.)
  const refreshProducts = useCallback(async () => {
    if (items.length === 0) return;
    try {
      const res = await fetch(`/api/products?_t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data)) return;
      const productMap = new Map<string, Record<string, unknown>>();
      for (const p of data) {
        const id = (p._id as string) || (p.id as string) || "";
        if (id) productMap.set(id, p);
      }
      setItems((prev) =>
        prev.map((item) => {
          const fresh = productMap.get(item.product.id);
          if (!fresh) return item;
          return {
            ...item,
            product: {
              ...item.product,
              fullCod: (fresh.fullCod as boolean) ?? false,
              fullCodCharge: (fresh.fullCodCharge as number) ?? 0,
              codAdvance: (fresh.codAdvance as number) ?? 50,
              prepaidOnly: (fresh.prepaidOnly as boolean) ?? false,
              price: (fresh.price as number) ?? item.product.price,
              inStock: (fresh.inStock as boolean) ?? item.product.inStock,
            },
          };
        })
      );
    } catch {}
  }, [items.length]);

  const checkoutViaShopify = useCallback(async () => {
    if (!useShopify || items.length === 0) return;

    const lineItems = items.map((item) => {
      // Use variantId if available, otherwise use first variant
      const variantId = item.variantId || item.product.variants?.[0]?._id;
      if (!variantId) throw new Error(`No variant found for ${item.product.name}`);
      return { variantId, quantity: item.quantity };
    });

    try {
      const checkoutUrl = await createShopifyCheckout(lineItems);
      clearCart();
      window.location.href = checkoutUrl;
    } catch (err) {
      console.error("Shopify checkout error:", err);
      alert("Failed to create checkout. Please try again.");
    }
  }, [items, clearCart]);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        isOpen,
        openCart,
        closeCart,
        totalItems,
        totalPrice,
        appliedCoupon,
        couponDiscount,
        discountedTotal,
        applyCoupon,
        removeCoupon,
        checkoutViaShopify,
        isShopifyEnabled: useShopify,
        refreshProducts,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}
