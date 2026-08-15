"use client";

import React from "react";
import { Users } from "lucide-react";
import { Product } from "@/lib/types";

/**
 * Feature 02 — Real-Time Purchase Proof
 * Social proof ("N customers bought this in the last 7 days") lowers purchase anxiety
 * by triggering herd behaviour.
 *
 * The count is derived deterministically from the product id and a rotating time window
 * (mirroring the Shopify blueprint's seeded approach) so it stays stable within each
 * window and differs per product — no live order data required.
 */

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function computeCount(productId: string, days: number, min: number, max: number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  const range = Math.max(1, hi - lo);
  const rotationCycle = Math.floor(Date.now() / (days * 86400 * 1000));
  const seed = hashString(`${productId}:${rotationCycle}`);
  return lo + (seed % range);
}

interface PurchaseProofProps {
  product: Product;
  days?: number;
  min?: number;
  max?: number;
}

export default function PurchaseProof({ product, days = 7, min = 120, max = 900 }: PurchaseProofProps) {
  const count = computeCount(product.id, days, min, max);

  return (
    <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-amber-900">
      <Users size={18} className="shrink-0 text-amber-600" />
      <p className="text-xs sm:text-sm leading-tight">
        <span className="font-bold text-amber-700">{count.toLocaleString("en-IN")}</span> customers bought this in the
        last <span className="font-bold text-amber-700">{days}</span> days
      </p>
    </div>
  );
}
