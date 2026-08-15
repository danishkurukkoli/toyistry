"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";
import { fetchProducts } from "@/lib/api";
import { Product } from "@/lib/types";
import ProductCard from "@/components/ProductCard";
import { trackEvent } from "@/lib/tracking";

function SearchResults() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (query) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset loading state when query changes
      setLoading(true);
      fetchProducts({ search: query }).then(setResults).finally(() => setLoading(false));
    } else {
      setResults([]);
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    if (query) trackEvent("search", { searchQuery: query, page: `/search?q=${query}` });
  }, [query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <nav className="text-sm text-zinc-500 mb-6">
        <Link href="/" className="hover:text-zinc-900">Home</Link> / <span className="text-zinc-900">Search</span>
      </nav>

      <h1 className="text-3xl font-bold text-zinc-900 mb-2">
        {query ? `Results for "${query}"` : "Search Products"}
      </h1>
      <p className="text-zinc-500 mb-8">{results.length} products found</p>

      {!query ? (
        <div className="text-center py-20">
          <Search size={64} className="text-zinc-300 mx-auto mb-6" />
          <h2 className="text-xl font-semibold text-zinc-700">Search our store</h2>
          <p className="text-zinc-500 mt-2">Use the search bar above to find products.</p>
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-20">
          <Search size={64} className="text-zinc-300 mx-auto mb-6" />
          <h2 className="text-xl font-semibold text-zinc-700">No results found</h2>
          <p className="text-zinc-500 mt-2">Try a different search term or browse our categories.</p>
          <Link
            href="/products"
            className="inline-block mt-6 px-8 py-3 bg-zinc-900 text-white font-semibold rounded-lg hover:bg-zinc-800"
          >
            Browse All Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {results.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-20 text-center text-zinc-500">Loading...</div>}>
      <SearchResults />
    </Suspense>
  );
}
