"use client";

import React from "react";
import Link from "next/link";
import { Heart, ArrowRight } from "lucide-react";
import { useWishlist } from "@/context/WishlistContext";
import ProductCard from "@/components/ProductCard";

export default function WishlistPage() {
  const { items, loaded } = useWishlist();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <nav className="text-sm text-zinc-500 mb-6">
        <Link href="/" className="hover:text-zinc-900">Home</Link> / <span className="text-zinc-900">Wishlist</span>
      </nav>

      <h1 className="text-3xl font-bold text-zinc-900 mb-2">My Wishlist</h1>
      <p className="text-zinc-500 mb-8">{loaded ? `${items.length} items saved` : " "}</p>

      {!loaded ? (
        // Skeleton shaped like the eventual product grid — avoids the empty-state ↔
        // grid layout shift (was the site's single largest CLS contributor).
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-zinc-200 rounded-xl aspect-square mb-3" />
              <div className="h-4 bg-zinc-200 rounded w-3/4 mb-2" />
              <div className="h-3 bg-zinc-200 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20">
          <Heart size={64} className="text-zinc-300 mx-auto mb-6" />
          <h2 className="text-xl font-semibold text-zinc-700">Your wishlist is empty</h2>
          <p className="text-zinc-500 mt-2">Save items you love to your wishlist and revisit them anytime.</p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 mt-6 px-8 py-3 bg-zinc-900 text-white font-semibold rounded-lg hover:bg-zinc-800 transition-colors"
          >
            Browse Products <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
