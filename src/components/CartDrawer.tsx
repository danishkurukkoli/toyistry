"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { X, Plus, Minus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useSettings } from "@/context/SettingsContext";
import { cartLineUnitPrice } from "@/lib/cart";

export default function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQuantity, totalPrice, totalItems, checkoutViaShopify, isShopifyEnabled } = useCart();
  const { formatPrice } = useSettings();

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/50 z-[60]" onClick={closeCart} />

      {/* Drawer */}
      <div className="fixed top-0 right-0 h-full w-full max-w-md bg-white z-[70] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200">
          <div className="flex items-center gap-2">
            <ShoppingBag size={20} />
            <h2 className="text-lg font-semibold">Your Cart ({totalItems})</h2>
          </div>
          <button onClick={closeCart} className="p-1 hover:bg-zinc-100 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <ShoppingBag size={48} className="text-zinc-300 mb-4" />
              <p className="text-lg font-medium text-zinc-700">Your cart is empty</p>
              <p className="text-sm text-zinc-500 mt-1 mb-6">Browse our collection and add items you love</p>
              <Link
                href="/products"
                onClick={closeCart}
                className="px-6 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 transition-colors"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {items.map((item) => (
                <div key={`${item.product.id}-${item.variantId || "default"}`} className="flex gap-4 p-4">
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                    <Image
                      src={item.product.images[0]}
                      alt={item.product.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/product/${item.product.slug}`}
                      onClick={closeCart}
                      className="text-sm font-medium text-zinc-900 hover:underline line-clamp-1"
                    >
                      {item.product.name}
                    </Link>
                    {item.selectedColor && (
                      <p className="text-xs text-zinc-500 mt-0.5">{item.selectedColor}</p>
                    )}
                    {item.selectedSize && (
                      <p className="text-xs text-zinc-500">Size: {item.selectedSize}</p>
                    )}
                    <p className="text-sm font-semibold text-zinc-900 mt-1">
                      {formatPrice(cartLineUnitPrice(item))}
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center border border-zinc-200 rounded-lg">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1, item.variantId)}
                          aria-label="Decrease quantity"
                          className="px-3.5 py-3 hover:bg-zinc-50 transition-colors"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="px-3 text-sm font-medium">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1, item.variantId)}
                          aria-label="Increase quantity"
                          className="px-3.5 py-3 hover:bg-zinc-50 transition-colors"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(item.product.id, item.variantId)}
                        aria-label={`Remove ${item.product.name}`}
                        className="p-3 text-zinc-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-zinc-200 px-6 py-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-zinc-600">Subtotal</span>
              <span className="text-lg font-semibold">{formatPrice(totalPrice)}</span>
            </div>
            <p className="text-xs text-zinc-500">Shipping & taxes calculated at checkout</p>
            {isShopifyEnabled ? (
              <button
                onClick={() => { closeCart(); checkoutViaShopify(); }}
                className="block w-full py-3 bg-stone-900 text-white text-sm font-bold rounded-lg text-center hover:bg-stone-800 transition-colors shadow-lg shadow-stone-900/25"
              >
                Checkout - {formatPrice(totalPrice)}
              </button>
            ) : (
              <Link
                href="/checkout"
                onClick={closeCart}
                className="block w-full py-3 bg-stone-900 text-white text-sm font-bold rounded-lg text-center hover:bg-stone-800 transition-colors shadow-lg shadow-stone-900/25"
              >
                Checkout - {formatPrice(totalPrice)}
              </Link>
            )}
            <Link
              href="/cart"
              onClick={closeCart}
              className="block w-full py-2.5 border border-stone-300 text-stone-700 text-sm font-medium rounded-lg text-center hover:bg-stone-50 transition-colors"
            >
              View Cart
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
