"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { fetchProducts } from "@/lib/api";
import { Product } from "@/lib/types";
import ProductCard from "@/components/ProductCard";

function SkeletonCard() {
  return (
    <div className="bg-white rounded-3xl border-2 border-zinc-100 overflow-hidden animate-pulse">
      <div className="aspect-square bg-zinc-100" />
      <div className="p-4 space-y-2">
        <div className="h-3 bg-zinc-100 rounded w-3/4" />
        <div className="h-3 bg-zinc-100 rounded w-1/2" />
        <div className="h-4 bg-zinc-100 rounded w-1/3" />
      </div>
    </div>
  );
}

interface Props {
  /** Server-rendered products. When present the rail paints immediately and skips the fetch. */
  initialProducts?: Product[];
  title: string;
  subtitle?: string;
  /** Which slice of the catalogue to show. */
  filter?: { featured?: boolean; trending?: boolean; category?: string };
  href?: string;
  hrefLabel?: string;
  limit?: number;
  /** Horizontal scroll on mobile instead of a 2-up grid — good for secondary rails. */
  scroll?: boolean;
}

export default function ProductRail({
  initialProducts,
  title,
  subtitle,
  filter,
  href = "/products",
  hrefLabel = "View all",
  limit = 8,
  scroll = false,
}: Props) {
  const seeded = !!(initialProducts && initialProducts.length > 0);
  const [products, setProducts] = useState<Product[]>(initialProducts ?? []);
  const [loading, setLoading] = useState(!seeded);

  useEffect(() => {
    // Server-seeded rails never fetch — the products are already in the HTML.
    if (seeded) return;
    fetchProducts({ ...filter, limit })
      .then((all) => setProducts(all.slice(0, limit)))
      .finally(() => setLoading(false));
    // `filter` is a literal from the parent; the values inside it are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seeded, filter?.featured, filter?.trending, filter?.category, limit]);

  if (!loading && products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="flex items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-zinc-900">{title}</h2>
          {subtitle && <p className="text-zinc-500 mt-1.5 text-sm sm:text-base">{subtitle}</p>}
        </div>
        <Link href={href} className="flex items-center gap-1 text-sm font-bold text-coral-600 hover:text-coral-700 shrink-0">
          {hrefLabel} <ArrowRight size={15} />
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : scroll ? (
        <div className="flex gap-3 sm:gap-5 overflow-x-auto scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory">
          {products.map((p) => (
            <div key={p.id} className="w-[46%] sm:w-[31%] lg:w-[23.5%] shrink-0 snap-start">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}
