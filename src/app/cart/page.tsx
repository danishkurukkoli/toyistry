"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Truck, Shield, Tag, X, Check } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useSettings } from "@/context/SettingsContext";
import { cartLineUnitPrice } from "@/lib/cart";

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice, totalItems, clearCart, checkoutViaShopify, isShopifyEnabled, appliedCoupon, couponDiscount, applyCoupon, removeCoupon } = useCart();
  const { settings, formatPrice } = useSettings();

  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [applying, setApplying] = useState(false);

  const handleApplyCoupon = async () => {
    setApplying(true);
    const result = await applyCoupon(couponInput);
    setCouponMsg({ ok: result.ok, text: result.message });
    if (result.ok) setCouponInput("");
    setApplying(false);
  };

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center">
        <ShoppingBag size={64} className="text-zinc-300 mx-auto mb-6" />
        <h1 className="text-2xl font-bold text-zinc-900">Your cart is empty</h1>
        <p className="text-zinc-500 mt-2">Looks like you haven&apos;t added anything yet.</p>
        <Link
          href="/products"
          className="inline-flex items-center gap-2 mt-6 px-8 py-3 bg-zinc-900 text-white font-semibold rounded-lg hover:bg-zinc-800 transition-colors"
        >
          Continue Shopping <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  const shipping = totalPrice >= settings.freeShippingThreshold ? 0 : settings.shippingRate;
  const grandTotal = Math.max(0, totalPrice + shipping - couponDiscount);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <nav className="text-sm text-zinc-500 mb-6">
        <Link href="/" className="hover:text-zinc-900">Home</Link> / <span className="text-zinc-900">Cart</span>
      </nav>

      <h1 className="text-3xl font-bold text-zinc-900 mb-8">Shopping Cart ({totalItems} {totalItems === 1 ? "item" : "items"})</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            // Keyed by product + variant: two colours of the same product are two
            // distinct lines, and a product-only key collides between them.
            <div key={`${item.product.id}-${item.variantId || "default"}`} className="flex gap-4 p-4 bg-white border border-zinc-200 rounded-xl">
              <div className="relative w-28 h-28 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                <Image src={item.product.images[0]} alt={item.product.name} fill sizes="112px" className="object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div>
                    <Link href={`/product/${item.product.slug}`} className="font-medium text-zinc-900 hover:underline">
                      {item.product.name}
                    </Link>
                    {item.selectedColor && <p className="text-xs text-zinc-400">Color: {item.selectedColor}</p>}
                    {item.selectedSize && <p className="text-xs text-zinc-400">Size: {item.selectedSize}</p>}
                  </div>
                  {/* variantId must be passed, or this removes whichever line of the
                      same product has no variant — i.e. the wrong colour. */}
                  <button
                    onClick={() => removeItem(item.product.id, item.variantId)}
                    aria-label={`Remove ${item.product.name}`}
                    className="p-3 -m-1 text-zinc-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center border border-zinc-200 rounded-lg">
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity - 1, item.variantId)}
                      aria-label="Decrease quantity"
                      className="px-3.5 py-3 hover:bg-zinc-50"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="px-4 text-sm font-medium">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity + 1, item.variantId)}
                      aria-label="Increase quantity"
                      className="px-3.5 py-3 hover:bg-zinc-50"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <p className="font-semibold text-zinc-900">{formatPrice(cartLineUnitPrice(item) * item.quantity)}</p>
                </div>
              </div>
            </div>
          ))}

          <div className="flex items-center justify-between pt-4">
            <Link href="/products" className="text-sm font-medium text-zinc-600 hover:text-zinc-900">&larr; Continue Shopping</Link>
            <button onClick={clearCart} className="text-sm text-red-500 hover:text-red-600 font-medium">Clear Cart</button>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-6 sticky top-24">
            <h2 className="text-lg font-semibold text-zinc-900 mb-4">Order Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-600">Subtotal ({totalItems} {totalItems === 1 ? "item" : "items"})</span>
                <span className="font-medium">{formatPrice(totalPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-600">Shipping</span>
                <span className="font-medium text-green-600">Free</span>
              </div>
              {couponDiscount > 0 && appliedCoupon && (
                <div className="flex justify-between text-emerald-600">
                  <span className="flex items-center gap-1">
                    <Tag size={14} /> Discount ({appliedCoupon.code})
                  </span>
                  <span className="font-medium">−{formatPrice(couponDiscount)}</span>
                </div>
              )}
              <hr className="border-zinc-200" />
              <div className="flex justify-between text-base">
                <span className="font-semibold">Total</span>
                <span className="font-bold text-lg">{formatPrice(grandTotal)}</span>
              </div>
            </div>

            {/* Promo Code */}
            <div className="mt-4">
              {appliedCoupon && couponDiscount > 0 ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                    <Check size={15} /> {appliedCoupon.code} applied
                  </span>
                  <button
                    onClick={() => { removeCoupon(); setCouponMsg(null); }}
                    className="flex items-center gap-1 text-xs text-emerald-700/70 hover:text-red-500 transition-colors"
                  >
                    <X size={14} /> Remove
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
                      onKeyDown={(e) => { if (e.key === "Enter") handleApplyCoupon(); }}
                      className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg text-sm uppercase focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                    <button
                      onClick={handleApplyCoupon}
                      disabled={applying || !couponInput.trim()}
                      className="px-4 py-2 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 disabled:opacity-40 transition-colors"
                    >
                      {applying ? "..." : "Apply"}
                    </button>
                  </div>
                  {couponMsg && (
                    <p className={`mt-1.5 text-xs ${couponMsg.ok ? "text-emerald-600" : "text-red-500"}`}>{couponMsg.text}</p>
                  )}
                </>
              )}
            </div>

            {isShopifyEnabled ? (
              <button
                onClick={checkoutViaShopify}
                className="block w-full py-3.5 mt-6 bg-amber-500 text-white text-sm font-bold rounded-lg text-center hover:bg-amber-600 transition-colors shadow-lg shadow-amber-500/25"
              >
                Proceed to Checkout
              </button>
            ) : (
              <Link
                href="/checkout"
                className="block w-full py-3.5 mt-6 bg-amber-500 text-white text-sm font-bold rounded-lg text-center hover:bg-amber-600 transition-colors shadow-lg shadow-amber-500/25"
              >
                Proceed to Checkout
              </Link>
            )}

            <div className="grid grid-cols-3 gap-2 mt-6 pt-4 border-t border-zinc-200">
              <div className="text-center">
                <Truck size={16} className="mx-auto text-emerald-500" />
                <p className="text-xs text-slate-500 mt-1">Free Ship</p>
              </div>
              <div className="text-center">
                <Shield size={16} className="mx-auto text-emerald-500" />
                <p className="text-xs text-slate-500 mt-1">Secure</p>
              </div>
              <div className="text-center">
                <Shield size={16} className="mx-auto text-emerald-500" />
                <p className="text-xs text-slate-500 mt-1">Warranty</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
