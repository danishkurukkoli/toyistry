"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Gift, Sparkles } from "lucide-react";
import { ageGroups, categories, priceBands } from "@/lib/data";

/**
 * Three taps → a filtered shop page. Every choice maps to a real filter the
 * products page already understands, so nothing here is decorative.
 */
export default function GiftFinder() {
  const router = useRouter();
  const [age, setAge] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [band, setBand] = useState<number | null>(null);

  const submit = () => {
    const params = new URLSearchParams();
    if (age) params.set("age", age);
    if (category) params.set("category", category);
    if (band !== null) {
      const b = priceBands[band];
      if (b.min) params.set("min", String(b.min));
      if (b.max) params.set("max", String(b.max));
    }
    router.push(`/products${params.toString() ? `?${params}` : ""}`);
  };

  const chip = (active: boolean) =>
    `px-4 py-2.5 rounded-full text-sm font-bold border-2 transition-colors ${
      active
        ? "bg-zinc-900 text-white border-zinc-900"
        : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-900"
    }`;

  return (
    <section className="py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-grape-500 px-5 py-10 sm:px-10 sm:py-12">
          <div className="absolute -top-16 -right-10 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-20 -left-10 w-72 h-72 rounded-full bg-coral-400/25 blur-2xl" />

          <div className="relative">
            <div className="text-center max-w-xl mx-auto mb-8">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/15 text-white text-[11px] font-extrabold rounded-full uppercase tracking-wider">
                <Sparkles size={12} /> Gift finder
              </span>
              <h2 className="mt-3 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white">
                Not sure what to buy?
              </h2>
              <p className="text-white/80 mt-2 text-sm sm:text-base">
                Three taps and we&apos;ll narrow it down. Skip anything you&apos;re not fussed about.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-5 sm:p-7 max-w-3xl mx-auto">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 mb-2.5">1. How old are they?</p>
              <div className="flex flex-wrap gap-2 mb-6">
                {ageGroups.map((a) => (
                  <button key={a.tag} onClick={() => setAge(age === a.tag ? "" : a.tag)} className={chip(age === a.tag)}>
                    {a.label} yrs
                  </button>
                ))}
              </div>

              <p className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 mb-2.5">2. What do they love?</p>
              <div className="flex flex-wrap gap-2 mb-6">
                {categories.map((c) => (
                  <button
                    key={c.slug}
                    onClick={() => setCategory(category === c.slug ? "" : c.slug)}
                    className={chip(category === c.slug)}
                  >
                    <span className="mr-1.5">{c.emoji}</span>
                    {c.name}
                  </button>
                ))}
              </div>

              <p className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 mb-2.5">3. Budget?</p>
              <div className="flex flex-wrap gap-2 mb-7">
                {priceBands.map((b, i) => (
                  <button key={b.label} onClick={() => setBand(band === i ? null : i)} className={chip(band === i)}>
                    {b.label}
                  </button>
                ))}
              </div>

              <button
                onClick={submit}
                className="w-full flex items-center justify-center gap-2 py-4 bg-coral-500 text-white text-sm font-extrabold rounded-full hover:bg-coral-600 transition-colors shadow-lg shadow-coral-500/30"
              >
                <Gift size={17} />
                Show me the toys
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
