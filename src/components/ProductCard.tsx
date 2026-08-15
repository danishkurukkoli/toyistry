"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Plus, Star } from "lucide-react";
import { Product } from "@/lib/types";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useSettings } from "@/context/SettingsContext";
import { ageGroups } from "@/lib/data";

/** The age tag a product carries, rendered as a chip so shoppers can size up at a glance. */
function ageLabel(product: Product): string | null {
  const match = ageGroups.find((a) => product.tags.includes(a.tag));
  return match ? `${match.label} yrs` : null;
}

export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { isInWishlist, toggleItem } = useWishlist();
  const { formatPrice } = useSettings();
  const inWishlist = isInWishlist(product.id);
  const discount = product.compareAtPrice
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;
  const age = ageLabel(product);

  return (
    <div className="group relative bg-white rounded-3xl border-2 border-zinc-100 overflow-hidden lift hover:border-zinc-900/10 hover:shadow-xl hover:shadow-zinc-900/5">
      <div className="relative aspect-square overflow-hidden bg-cream-100">
        <Link href={`/product/${product.slug}`} className="relative block w-full h-full">
          <Image
            src={product.images?.[0] || "https://placehold.co/400x400.png?text=No+Image"}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>

        {/* Left badges */}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {discount > 0 && (
            <span className="px-2.5 py-1 bg-coral-500 text-white text-[11px] font-extrabold rounded-full sticker">
              {discount}% off
            </span>
          )}
          {product.tags.includes("bestseller") && (
            <span className="px-2.5 py-1 bg-sun-500 text-zinc-900 text-[11px] font-extrabold rounded-full sticker">
              Best seller
            </span>
          )}
          {product.tags.includes("trending") && !product.tags.includes("bestseller") && (
            <span className="px-2.5 py-1 bg-grape-500 text-white text-[11px] font-extrabold rounded-full sticker">
              Trending
            </span>
          )}
        </div>

        {/* Wishlist */}
        <button
          onClick={() => toggleItem(product)}
          aria-label={inWishlist ? "Remove from wishlist" : "Save to wishlist"}
          className={`absolute top-3 right-3 p-2 rounded-full shadow-md transition-colors ${
            inWishlist ? "bg-coral-500 text-white" : "bg-white/95 text-zinc-500 hover:text-coral-500"
          }`}
        >
          <Heart size={15} fill={inWishlist ? "currentColor" : "none"} />
        </button>

        {/* Age chip */}
        {age && (
          <span className="absolute bottom-3 left-3 px-2.5 py-1 bg-white/95 backdrop-blur text-zinc-800 text-[11px] font-extrabold rounded-full">
            {age}
          </span>
        )}

        {!product.inStock && (
          <div className="absolute inset-0 bg-white/70 grid place-items-center">
            <span className="px-4 py-2 bg-zinc-900 text-white text-xs font-bold rounded-full">Out of stock</span>
          </div>
        )}
      </div>

      <div className="p-3.5 sm:p-4">
        <Link href={`/product/${product.slug}`}>
          <h3 className="text-sm font-bold text-zinc-900 hover:text-coral-600 transition-colors line-clamp-2 min-h-[2.5rem]">
            {product.name}
          </h3>
        </Link>

        <div className="flex items-center gap-1.5 mt-2">
          <span className="flex items-center gap-0.5 px-1.5 py-0.5 bg-mint-50 rounded-md">
            <Star size={11} className="text-mint-600 fill-mint-600" />
            <span className="text-[11px] font-bold text-mint-700">{product.rating.toFixed(1)}</span>
          </span>
          <span className="text-[11px] text-zinc-400">({product.reviewCount})</span>
        </div>

        <div className="flex items-end justify-between gap-2 mt-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-base sm:text-lg font-extrabold text-zinc-900">{formatPrice(product.price)}</span>
              {product.compareAtPrice && (
                <span className="text-xs text-zinc-400 line-through">{formatPrice(product.compareAtPrice)}</span>
              )}
            </div>
            {discount > 0 && product.compareAtPrice && (
              <p className="text-[11px] font-bold text-mint-700 mt-0.5">
                Save {formatPrice(product.compareAtPrice - product.price)}
              </p>
            )}
          </div>

          {product.inStock && (
            <button
              onClick={() => addItem(product)}
              aria-label={`Add ${product.name} to cart`}
              className="shrink-0 w-10 h-10 grid place-items-center bg-zinc-900 text-white rounded-full hover:bg-coral-500 active:scale-95 transition-all"
            >
              <Plus size={18} strokeWidth={3} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
