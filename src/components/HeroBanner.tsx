"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Star, ShieldCheck, Truck } from "lucide-react";

interface BannerData {
  image: string;
  badge: string;
  title: string;
  highlight: string;
  description: string;
  cta: { label: string; href: string };
  ctaSecondary: { label: string; href: string };
  gradient: string;
}

const fallbackBanners: BannerData[] = [
  {
    image: "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=1200&h=1200&fit=crop",
    badge: "New this week",
    title: "Toys they'll actually",
    highlight: "keep playing with",
    description: "Open-ended, age-graded and safety-checked. The kind of toy that survives a year, not a weekend.",
    cta: { label: "Shop best sellers", href: "/products" },
    ctaSecondary: { label: "Shop by age", href: "/products" },
    gradient: "",
  },
  {
    image: "https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=1200&h=1200&fit=crop",
    badge: "Cuddle club",
    title: "Soft toys, safe",
    highlight: "from day one",
    description: "Embroidered eyes, hypoallergenic fill and machine washable. Nothing to come loose, nothing to worry about.",
    cta: { label: "Shop soft toys", href: "/category/soft-toys" },
    ctaSecondary: { label: "See all toys", href: "/products" },
    gradient: "",
  },
  {
    image: "https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=1200&h=1200&fit=crop",
    badge: "Screen-free",
    title: "Learning that feels",
    highlight: "like playing",
    description: "Science kits, wooden puzzles and games that keep little hands busy and screens switched off.",
    cta: { label: "Shop learning", href: "/category/learning" },
    ctaSecondary: { label: "Gift ideas", href: "/search?q=gift" },
    gradient: "",
  },
];

/** Background wash per slide so consecutive slides feel visually distinct. */
const SLIDE_TONES = ["bg-sun-100", "bg-mint-100", "bg-sky-100"];
const BLOB_TONES = [
  ["bg-coral-300", "bg-grape-300"],
  ["bg-sun-300", "bg-coral-300"],
  ["bg-mint-300", "bg-grape-300"],
];

export default function HeroBanner() {
  const [banners, setBanners] = useState<BannerData[]>([]);
  const [current, setCurrent] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/banners")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setBanners(
            data.map((b: Record<string, string>) => ({
              image: b.image,
              badge: b.badge || "",
              title: b.title,
              highlight: b.highlight || "",
              description: b.description || "",
              cta: { label: b.ctaLabel || "Shop now", href: b.ctaHref || "/products" },
              ctaSecondary: { label: b.ctaSecondaryLabel || "", href: b.ctaSecondaryHref || "" },
              gradient: b.gradient || "",
            }))
          );
        } else {
          setBanners(fallbackBanners);
        }
      })
      .catch(() => setBanners(fallbackBanners))
      .finally(() => setLoaded(true));
  }, []);

  // Keep the active index inside the list if it shrinks, so the dots and
  // autoplay stay in sync with what's actually rendered.
  useEffect(() => {
    setCurrent((prev) => (prev >= banners.length ? 0 : prev));
  }, [banners.length]);

  const next = useCallback(() => {
    setCurrent((prev) => (prev + 1) % banners.length);
  }, [banners.length]);

  useEffect(() => {
    if (!isAutoPlaying || banners.length < 2) return;
    const timer = setInterval(next, 6000);
    return () => clearInterval(timer);
  }, [isAutoPlaying, next, banners.length]);

  const goTo = (idx: number) => {
    setIsAutoPlaying(false);
    setCurrent(idx);
    setTimeout(() => setIsAutoPlaying(true), 12000);
  };

  if (!loaded || banners.length === 0) {
    return <section className="h-[520px] lg:h-[560px] bg-sun-100 animate-pulse" />;
  }

  // Clamp rather than index blindly: the slide list can shrink between renders
  // (a banner removed in admin, or the API list replacing a longer fallback).
  const idx = Math.min(current, banners.length - 1);
  const banner = banners[idx];
  const tone = SLIDE_TONES[idx % SLIDE_TONES.length];
  const [blobA, blobB] = BLOB_TONES[idx % BLOB_TONES.length];

  return (
    <section className={`relative overflow-hidden transition-colors duration-700 ${tone}`}>
      {/* Decorative blobs */}
      <div className={`absolute -top-24 -left-16 w-72 h-72 rounded-full opacity-40 blur-2xl ${blobA} animate-float`} />
      <div className={`absolute -bottom-28 right-1/4 w-80 h-80 rounded-full opacity-30 blur-2xl ${blobB} animate-float-delayed`} />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Copy */}
          <div className="order-1 text-center lg:text-left">
            {banner.badge && (
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-zinc-900 text-white text-[11px] font-extrabold rounded-full uppercase tracking-wider sticker">
                {banner.badge}
              </span>
            )}
            <h1
              className="mt-4 text-4xl sm:text-5xl lg:text-6xl font-extrabold text-zinc-900 leading-[1.05]"
              style={{ fontFamily: "var(--font-baloo)" }}
            >
              {banner.title}{" "}
              <span className="relative inline-block text-coral-600">
                {banner.highlight}
                <svg viewBox="0 0 200 12" preserveAspectRatio="none" className="absolute -bottom-1 left-0 w-full h-2.5 text-coral-400" aria-hidden="true">
                  <path d="M2 8c40-5 90-7 196-4" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="mt-5 text-base lg:text-lg text-zinc-600 leading-relaxed max-w-md mx-auto lg:mx-0">
              {banner.description}
            </p>

            <div className="mt-7 flex flex-wrap gap-3 justify-center lg:justify-start">
              <Link
                href={banner.cta.href}
                className="group inline-flex items-center gap-2 px-7 py-4 bg-coral-500 text-white text-sm font-extrabold rounded-full hover:bg-coral-600 transition-colors shadow-lg shadow-coral-500/30"
              >
                {banner.cta.label}
                <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
              {banner.ctaSecondary.label && (
                <Link
                  href={banner.ctaSecondary.href}
                  className="inline-flex items-center px-7 py-4 bg-white text-zinc-900 text-sm font-extrabold rounded-full hover:bg-zinc-900 hover:text-white transition-colors"
                >
                  {banner.ctaSecondary.label}
                </Link>
              )}
            </div>

            {/* Proof strip */}
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 justify-center lg:justify-start text-xs font-semibold text-zinc-700">
              <span className="flex items-center gap-1.5">
                <span className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={13} className="text-sun-500 fill-sun-500" />
                  ))}
                </span>
                4.8/5 from 2,400+ parents
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-mint-600" /> Safety tested
              </span>
              <span className="flex items-center gap-1.5">
                <Truck size={15} className="text-sky-600" /> Free over ₹999
              </span>
            </div>
          </div>

          {/* Art */}
          <div className="order-2 relative mt-2 lg:mt-0">
            <div className="relative aspect-[4/3] sm:aspect-square max-w-md mx-auto lg:max-w-none">
              {banners.map((b, i) => (
                <div
                  key={i}
                  className={`absolute inset-0 transition-all duration-700 ${
                    i === idx ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"
                  }`}
                >
                  <div className="relative w-full h-full rounded-[2.5rem] overflow-hidden border-4 border-white shadow-2xl shadow-zinc-900/15 rotate-2">
                    <Image
                      src={b.image}
                      alt={b.title}
                      fill
                      sizes="(max-width: 1024px) 90vw, 45vw"
                      className="object-cover"
                      priority={i === 0}
                    />
                  </div>
                </div>
              ))}

              {/* Sticker callouts */}
              <div className="absolute -left-2 sm:-left-5 top-6 bg-white rounded-2xl px-4 py-3 shadow-xl sticker-tilt hidden sm:block">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Ages</p>
                <p className="text-lg font-extrabold text-zinc-900" style={{ fontFamily: "var(--font-baloo)" }}>0–9 yrs</p>
              </div>
              <div className="absolute -right-2 sm:-right-4 bottom-8 bg-mint-500 text-white rounded-2xl px-4 py-3 shadow-xl rotate-3">
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">Delivered in</p>
                <p className="text-lg font-extrabold" style={{ fontFamily: "var(--font-baloo)" }}>3–5 days</p>
              </div>
            </div>
          </div>
        </div>

        {/* Slide pills */}
        {banners.length > 1 && (
          <div className="flex justify-center lg:justify-start gap-2 mt-8">
            {banners.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === idx ? "w-10 bg-zinc-900" : "w-2 bg-zinc-900/25 hover:bg-zinc-900/40"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
