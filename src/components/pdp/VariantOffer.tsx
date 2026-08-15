"use client";

import React, { useEffect, useState } from "react";
import { Copy, Check, BadgePercent } from "lucide-react";

/**
 * Product-page offer nudge shown near Add to Cart.
 *
 * Pulled live from whichever coupon is marked "Feature on product pages" in
 * Admin → Coupons. The label/subtext/code are generated server-side from that
 * coupon's real, active, still-redeemable terms — there is no free-text field here,
 * so this box can never claim a discount the store doesn't actually give. If no
 * coupon is featured (or it's inactive / used up), nothing renders.
 */

interface FeaturedOffer {
  code: string;
  label: string;
  subtext: string;
}

export default function VariantOffer() {
  const [offer, setOffer] = useState<FeaturedOffer | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/coupons/featured")
      .then((r) => r.json())
      .then((data) => setOffer(data.offer || null))
      .catch(() => setOffer(null));
  }, []);

  if (!offer) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(offer.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable — the code is still visible to copy manually */
    }
  };

  return (
    <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-amber-300 bg-gradient-to-r from-amber-50 to-white px-3 py-2.5">
      <BadgePercent size={20} className="shrink-0 text-amber-600" />
      <div className="min-w-0 flex-1">
        <p className="text-xs sm:text-sm font-semibold text-amber-900 leading-tight">{offer.label}</p>
        {offer.subtext && <p className="text-[10px] sm:text-xs text-amber-700/80">{offer.subtext}</p>}
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className="flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-2.5 py-1.5 text-xs sm:text-sm font-bold tracking-wide text-amber-700 transition-colors hover:bg-amber-100"
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        <span className="font-mono">{copied ? "Copied!" : offer.code}</span>
      </button>
    </div>
  );
}
