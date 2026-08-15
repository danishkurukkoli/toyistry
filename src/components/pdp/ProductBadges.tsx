"use client";

import React from "react";
import { Award, Flame, Leaf, Sparkles, Tag, TrendingUp, Zap, ShieldCheck } from "lucide-react";
import { Product } from "@/lib/types";

/**
 * Feature 01 — Product Badges & Labels
 * Immediate visual cues ("Best Seller", "Eco-Friendly", "Limited Run") that break
 * choice paralysis and highlight key selling points within the first seconds.
 *
 * Badges are derived from real product signals (discount, rating, stock, tags) so
 * they stay truthful without needing any extra data entry.
 */

type Tone = "amber" | "red" | "green" | "slate" | "violet";

interface Badge {
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tone: Tone;
}

const toneClasses: Record<Tone, string> = {
  amber: "bg-amber-500 text-white",
  red: "bg-red-500 text-white",
  green: "bg-emerald-600 text-white",
  slate: "bg-slate-800 text-white",
  violet: "bg-violet-600 text-white",
};

// Keyword → badge mapping for tags the merchant already sets on a product.
const TAG_BADGES: { match: string; label: string; icon: Badge["icon"]; tone: Tone }[] = [
  { match: "eco", label: "Eco-Friendly", icon: Leaf, tone: "green" },
  { match: "organic", label: "Organic", icon: Leaf, tone: "green" },
  { match: "limited", label: "Limited Run", icon: Sparkles, tone: "violet" },
  { match: "new", label: "New Arrival", icon: Sparkles, tone: "amber" },
  { match: "exclusive", label: "Exclusive", icon: Award, tone: "violet" },
  { match: "bestseller", label: "Best Seller", icon: Award, tone: "amber" },
  { match: "best-seller", label: "Best Seller", icon: Award, tone: "amber" },
  { match: "trending", label: "Trending", icon: TrendingUp, tone: "red" },
  { match: "handmade", label: "Handmade", icon: ShieldCheck, tone: "slate" },
  { match: "premium", label: "Premium", icon: Award, tone: "slate" },
  // Toy-specific tags
  { match: "wooden", label: "Wooden Toy", icon: Leaf, tone: "green" },
  { match: "montessori", label: "Montessori", icon: Sparkles, tone: "violet" },
  { match: "stem", label: "STEM Learning", icon: Award, tone: "violet" },
  { match: "gift", label: "Great Gift", icon: Sparkles, tone: "amber" },
  { match: "0-2 years", label: "Ages 0–2", icon: ShieldCheck, tone: "green" },
  { match: "1-3 years", label: "Ages 1–3", icon: ShieldCheck, tone: "green" },
  { match: "2-5 years", label: "Ages 2–5", icon: ShieldCheck, tone: "green" },
  { match: "3-6 years", label: "Ages 3–6", icon: ShieldCheck, tone: "green" },
  { match: "6-9 years", label: "Ages 6–9", icon: ShieldCheck, tone: "green" },
];

function buildBadges(product: Product): Badge[] {
  const badges: Badge[] = [];
  const seen = new Set<string>();
  const push = (b: Badge) => {
    if (seen.has(b.label)) return;
    seen.add(b.label);
    badges.push(b);
  };

  // Discount badge
  if (product.compareAtPrice && product.compareAtPrice > product.price) {
    const pct = Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100);
    if (pct >= 5) push({ label: `${pct}% OFF`, icon: Tag, tone: "red" });
  }

  // Tag-driven badges
  const tags = (product.tags || []).map((t) => t.toLowerCase());
  for (const t of tags) {
    const hit = TAG_BADGES.find((tb) => t.includes(tb.match));
    if (hit) push({ label: hit.label, icon: hit.icon, tone: hit.tone });
  }

  // Rating-driven badge
  if (product.rating >= 4.5 && product.reviewCount >= 10 && !seen.has("Best Seller")) {
    push({ label: "Top Rated", icon: Award, tone: "amber" });
  } else if (product.rating >= 4.7) {
    push({ label: "Customer Favourite", icon: Flame, tone: "red" });
  }

  // Low-stock / selling-fast signal
  const lowStock =
    product.variants && product.variants.length > 0
      ? product.variants.some((v) => v.inStock && v.quantity > 0 && v.quantity <= 5)
      : false;
  if (lowStock) push({ label: "Selling Fast", icon: Zap, tone: "amber" });

  return badges.slice(0, 4);
}

export default function ProductBadges({ product, className = "" }: { product: Product; className?: string }) {
  const badges = buildBadges(product);
  if (badges.length === 0) return null;

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {badges.map(({ label, icon: Icon, tone }) => (
        <span
          key={label}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] sm:text-xs font-bold uppercase tracking-wide shadow-sm ${toneClasses[tone]}`}
        >
          <Icon size={12} className="shrink-0" />
          {label}
        </span>
      ))}
    </div>
  );
}
