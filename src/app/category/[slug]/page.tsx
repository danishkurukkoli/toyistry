"use client";

import React, { use, useState, useEffect } from "react";
import { categories } from "@/lib/data";
import { fetchProducts } from "@/lib/api";
import { Product } from "@/lib/types";
import ProductCard from "@/components/ProductCard";
import Link from "next/link";
import Image from "next/image";

export default function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const category = categories.find((c) => c.slug === slug);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset loading state when category slug changes
    setLoading(true);
    fetchProducts({ category: slug }).then(setProducts).finally(() => setLoading(false));
  }, [slug]);

  if (!category) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Category not found</h1>
        <Link href="/products" className="mt-4 inline-block text-sm text-zinc-500 hover:text-zinc-900">
          Browse all products &rarr;
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Category header — a split banner with the shop's colour language rather
          than dark text over a dimmed photo. */}
      <div className="bg-white border-b-2 border-zinc-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
          <nav className="text-xs font-semibold text-zinc-400 mb-4">
            <Link href="/" className="hover:text-zinc-900">Home</Link>
            <span className="mx-1.5">/</span>
            <Link href="/products" className="hover:text-zinc-900">Shop</Link>
            <span className="mx-1.5">/</span>
            <span className="text-zinc-700">{category.name}</span>
          </nav>

          <div className="grid lg:grid-cols-[1fr_auto] gap-6 items-center">
            <div className="flex items-start gap-4">
              <span className="w-14 h-14 rounded-2xl bg-cream-100 grid place-items-center text-2xl shrink-0">
                {category.emoji}
              </span>
              <div>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900">{category.name}</h1>
                <p className="text-zinc-500 mt-1.5 text-sm sm:text-base">{category.description}</p>
                <p className="text-xs font-bold text-coral-600 mt-2">
                  {loading ? "Loading…" : `${products.length} ${products.length === 1 ? "toy" : "toys"}`}
                </p>
              </div>
            </div>

            <div className="relative w-full lg:w-72 h-36 rounded-3xl overflow-hidden border-2 border-zinc-100">
              <Image src={category.image} alt={category.name} fill sizes="288px" className="object-cover" />
            </div>
          </div>

          {/* Jump to a different category without going back */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide mt-6 -mx-1 px-1">
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/category/${c.slug}`}
                className={`px-4 py-2 rounded-full text-sm font-bold border-2 whitespace-nowrap transition-colors ${
                  c.slug === slug
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-900"
                }`}
              >
                <span className="mr-1.5">{c.emoji}</span>{c.name}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Products */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="bg-zinc-100 rounded-3xl aspect-square mb-3" />
                <div className="h-4 bg-zinc-100 rounded w-3/4 mb-2" />
                <div className="h-3 bg-zinc-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">🧸</p>
            <h2 className="text-xl font-extrabold text-zinc-900">Nothing here yet</h2>
            <p className="text-zinc-500 mt-2 text-sm">This shelf is being restocked. Try another category.</p>
            <Link href="/products" className="mt-6 inline-block px-6 py-3 bg-zinc-900 text-white text-sm font-extrabold rounded-full hover:bg-coral-500 transition-colors">
              Browse all toys
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
