"use client";

import React, { Suspense, useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { fetchProducts } from "@/lib/api";
import { categories, ageGroups, priceBands } from "@/lib/data";
import { Product } from "@/lib/types";
import ProductCard from "@/components/ProductCard";
import { X, SlidersHorizontal } from "lucide-react";

const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Highest rated" },
];

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
      {[...Array(8)].map((_, i) => (
        <div key={i} className="bg-white rounded-3xl border-2 border-zinc-100 overflow-hidden animate-pulse">
          <div className="aspect-square bg-zinc-100" />
          <div className="p-4 space-y-2">
            <div className="h-3 bg-zinc-100 rounded w-3/4" />
            <div className="h-3 bg-zinc-100 rounded w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ProductsInner() {
  const router = useRouter();
  const params = useSearchParams();

  // URL is the source of truth for filters, so the gift finder, the nav age
  // links and a shared link all land on exactly the same view.
  const age = params.get("age") ?? "";
  const category = params.get("category") ?? "";
  const min = Number(params.get("min")) || 0;
  const max = Number(params.get("max")) || 0;

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState("featured");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    fetchProducts().then(setAllProducts).finally(() => setLoading(false));
  }, []);

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value === null || value === "") next.delete(key);
    else next.set(key, value);
    router.replace(`/products${next.toString() ? `?${next}` : ""}`, { scroll: false });
  };

  const setBand = (i: number | null) => {
    const next = new URLSearchParams(params.toString());
    next.delete("min");
    next.delete("max");
    if (i !== null) {
      const b = priceBands[i];
      if (b.min) next.set("min", String(b.min));
      if (b.max) next.set("max", String(b.max));
    }
    router.replace(`/products${next.toString() ? `?${next}` : ""}`, { scroll: false });
  };

  const activeBand = priceBands.findIndex((b) => (b.min ?? 0) === min && (b.max ?? 0) === max);
  const hasFilters = !!age || !!category || min > 0 || max > 0;

  const filtered = useMemo(() => {
    let result = [...allProducts];
    if (category) result = result.filter((p) => p.category === category);
    if (age) result = result.filter((p) => p.tags.includes(age));
    if (min) result = result.filter((p) => p.price >= min);
    if (max) result = result.filter((p) => p.price <= max);

    switch (sortBy) {
      case "price-asc": result.sort((a, b) => a.price - b.price); break;
      case "price-desc": result.sort((a, b) => b.price - a.price); break;
      case "rating": result.sort((a, b) => b.rating - a.rating); break;
    }
    return result;
  }, [allProducts, category, age, min, max, sortBy]);

  const chip = (active: boolean) =>
    `px-4 py-2 rounded-full text-sm font-bold border-2 whitespace-nowrap transition-colors ${
      active ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-900"
    }`;

  const ageLabel = ageGroups.find((a) => a.tag === age)?.label;
  const categoryLabel = categories.find((c) => c.slug === category)?.name;

  return (
    <div className="pb-16">
      {/* Page head */}
      <div className="bg-white border-b-2 border-zinc-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <nav className="text-xs text-zinc-400 font-semibold mb-3">
            <Link href="/" className="hover:text-zinc-900">Home</Link> <span className="mx-1">/</span>
            <span className="text-zinc-700">All toys</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900">
            {categoryLabel ?? "All toys"}
            {ageLabel && <span className="text-coral-600"> for {ageLabel} yrs</span>}
          </h1>
          <p className="text-zinc-500 mt-1.5 text-sm">
            {loading ? "Loading…" : `${filtered.length} ${filtered.length === 1 ? "toy" : "toys"}`}
          </p>
        </div>
      </div>

      {/* Sticky filter bar */}
      {/* Offsets match the sticky header's real height: 122px on mobile (nav row
          + the always-visible search field) and 80px once the search moves inline. */}
      <div className="sticky top-[122px] lg:top-20 z-30 bg-cream-50/95 backdrop-blur border-b border-zinc-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setFiltersOpen(!filtersOpen)}
              className={`lg:hidden flex items-center gap-2 shrink-0 ${chip(filtersOpen || hasFilters)}`}
            >
              <SlidersHorizontal size={15} /> Filters
            </button>

            {/* Age chips are the primary filter — always visible, even on mobile */}
            <div className="flex-1 flex items-center gap-2 overflow-x-auto scrollbar-hide">
              <button onClick={() => setParam("age", null)} className={chip(!age)}>All ages</button>
              {ageGroups.map((a) => (
                <button key={a.tag} onClick={() => setParam("age", a.tag)} className={chip(age === a.tag)}>
                  {a.label} yrs
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="hidden sm:block shrink-0 px-4 py-2 bg-white border-2 border-zinc-200 rounded-full text-sm font-bold focus:outline-none focus:border-zinc-900"
            >
              {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {/* Secondary filters */}
          <div className={`${filtersOpen ? "block" : "hidden"} lg:block mt-3 space-y-3`}>
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 shrink-0 mr-1">Type</span>
              <button onClick={() => setParam("category", null)} className={chip(!category)}>All</button>
              {categories.map((c) => (
                <button key={c.slug} onClick={() => setParam("category", c.slug)} className={chip(category === c.slug)}>
                  <span className="mr-1.5">{c.emoji}</span>{c.name}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 shrink-0 mr-1">Price</span>
              <button onClick={() => setBand(null)} className={chip(activeBand === -1)}>Any</button>
              {priceBands.map((b, i) => (
                <button key={b.label} onClick={() => setBand(i)} className={chip(activeBand === i)}>{b.label}</button>
              ))}
            </div>
          </div>

          {hasFilters && (
            <button
              onClick={() => router.replace("/products", { scroll: false })}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-coral-50 text-coral-700 text-xs font-bold rounded-full hover:bg-coral-100 transition-colors"
            >
              <X size={13} /> Clear all filters
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <SkeletonGrid />
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">🧸</p>
            <h2 className="text-xl font-extrabold text-zinc-900">Nothing matches all of that</h2>
            <p className="text-zinc-500 mt-2 text-sm">Try widening the age range or the budget.</p>
            <button
              onClick={() => router.replace("/products", { scroll: false })}
              className="mt-6 px-6 py-3 bg-zinc-900 text-white text-sm font-extrabold rounded-full hover:bg-coral-500 transition-colors"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
            {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12"><SkeletonGrid /></div>}>
      <ProductsInner />
    </Suspense>
  );
}
