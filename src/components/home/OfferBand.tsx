"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Check, Tag } from "lucide-react";

interface Offer {
  code: string;
  label: string;
  subtext: string;
}

/**
 * Shows the merchant's featured coupon. The API generates the wording from the
 * coupon's real fields and returns null when none is configured, so this band
 * disappears rather than advertising a discount that doesn't exist.
 */
export default function OfferBand() {
  const [offer, setOffer] = useState<Offer | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/coupons/featured")
      .then((r) => r.json())
      .then((d) => setOffer(d.offer ?? null))
      .catch(() => {});
  }, []);

  if (!offer) return null;

  const copy = () => {
    navigator.clipboard?.writeText(offer.code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-4">
      <div className="rounded-[2rem] bg-zinc-900 px-5 py-7 sm:px-10 sm:py-8 flex flex-col sm:flex-row items-center justify-between gap-5 text-center sm:text-left">
        <div className="flex items-center gap-4">
          <span className="w-12 h-12 rounded-2xl bg-sun-500 text-zinc-900 grid place-items-center shrink-0">
            <Tag size={22} />
          </span>
          <div>
            <p className="text-xl sm:text-2xl font-extrabold text-white">{offer.label}</p>
            <p className="text-sm text-zinc-400 mt-0.5">{offer.subtext}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={copy}
            className="flex items-center gap-2 px-5 py-3 border-2 border-dashed border-white/30 rounded-xl text-white font-extrabold tracking-widest text-sm hover:border-sun-500 hover:text-sun-500 transition-colors"
          >
            {offer.code}
            {copied ? <Check size={15} /> : <Copy size={15} />}
          </button>
          <Link
            href="/products"
            className="px-6 py-3 bg-coral-500 text-white text-sm font-extrabold rounded-full hover:bg-coral-600 transition-colors"
          >
            Shop now
          </Link>
        </div>
      </div>
    </section>
  );
}
