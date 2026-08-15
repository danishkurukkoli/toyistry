"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ShoppingCart, Heart, Search, Menu, X, User, Package, Sparkles, Gift, ChevronRight } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useSettings } from "@/context/SettingsContext";
import { categories, ageGroups } from "@/lib/data";

/** Accent colour per category tile — keeps the mega-menu from reading as a grey list. */
const CATEGORY_TONES: Record<string, string> = {
  "soft-toys": "bg-coral-100 text-coral-700",
  "building-blocks": "bg-sun-100 text-sun-700",
  learning: "bg-mint-100 text-mint-700",
  "ride-ons": "bg-sky-100 text-sky-700",
  "games-puzzles": "bg-grape-100 text-grape-700",
  "baby-toddler": "bg-coral-100 text-coral-700",
};

const TICKER_ITEMS = [
  "Free shipping on orders over ₹999",
  "Every toy age-graded & safety tested",
  "Free gift wrap — just ask at checkout",
  "Easy 30-day replacements",
];

function Ticker() {
  return (
    <div className="bg-zinc-900 text-white overflow-hidden">
      <div className="flex w-max animate-ticker">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0" aria-hidden={copy === 1}>
            {TICKER_ITEMS.map((item) => (
              <span key={item} className="flex items-center gap-2 px-6 py-2 text-xs font-semibold tracking-wide whitespace-nowrap">
                <Sparkles size={12} className="text-sun-500" />
                {item}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Header() {
  const { totalItems, openCart } = useCart();
  const { totalItems: wishlistCount } = useWishlist();
  const { settings } = useSettings();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menu, setMenu] = useState<"age" | "shop" | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const storeName = settings.storeName;
  const showAnnouncement = settings.announcementEnabled && !!settings.announcement;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/search?q=${encodeURIComponent(searchQuery.trim())}`;
      setSearchQuery("");
      setMobileOpen(false);
      setSearchOpen(false);
    }
  };

  // Escape closes the search panel, matching the mega menu's behaviour.
  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  return (
    <>
      {showAnnouncement ? (
        <div className="bg-zinc-900 text-white text-center text-xs sm:text-sm py-2 px-4 font-semibold">
          {settings.announcement}
        </div>
      ) : (
        <Ticker />
      )}

      <header className="sticky top-0 z-50 bg-white border-b-2 border-zinc-900/5 shadow-[0_2px_18px_-12px_rgba(25,23,64,0.4)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 h-16 lg:h-20">
            <button
              className="lg:hidden p-2 -ml-2 text-zinc-700"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            <Link
              href="/"
              aria-label={storeName}
              className="absolute left-1/2 -translate-x-1/2 lg:static lg:translate-x-0 shrink-0"
            >
              <Image
                src="/brand/logo-ink.png"
                alt={storeName}
                width={851}
                height={249}
                priority
                sizes="(max-width: 1024px) 96px, 124px"
                className="logo-mark h-7 lg:h-9 w-auto"
              />
            </Link>

            {/* Desktop nav */}
            <nav className="hidden lg:flex items-center gap-1 ml-2">
              <button
                onMouseEnter={() => setMenu("age")}
                onFocus={() => setMenu("age")}
                onClick={() => setMenu(menu === "age" ? null : "age")}
                className={`px-3 py-2 text-sm font-bold rounded-full transition-colors ${
                  menu === "age" ? "bg-coral-50 text-coral-600" : "text-zinc-700 hover:text-coral-600"
                }`}
              >
                Shop by Age
              </button>
              <button
                onMouseEnter={() => setMenu("shop")}
                onFocus={() => setMenu("shop")}
                onClick={() => setMenu(menu === "shop" ? null : "shop")}
                className={`px-3 py-2 text-sm font-bold rounded-full transition-colors ${
                  menu === "shop" ? "bg-coral-50 text-coral-600" : "text-zinc-700 hover:text-coral-600"
                }`}
              >
                Categories
              </button>
              <Link href="/products" onMouseEnter={() => setMenu(null)} className="px-3 py-2 text-sm font-bold text-zinc-700 hover:text-coral-600 rounded-full">
                All Toys
              </Link>
              <Link href="/search?q=gift" onMouseEnter={() => setMenu(null)} className="px-3 py-2 text-sm font-bold text-grape-600 hover:text-grape-700 rounded-full flex items-center gap-1">
                <Gift size={14} /> Gifts
              </Link>
            </nav>

            <div className="flex items-center gap-0.5 ml-auto">
              <button
                onClick={() => setSearchOpen((open) => !open)}
                aria-label="Search"
                aria-expanded={searchOpen}
                className={`p-2.5 transition-colors ${searchOpen ? "text-coral-600" : "text-zinc-600 hover:text-coral-600"}`}
              >
                {searchOpen ? <X size={20} /> : <Search size={20} />}
              </button>
              <Link href="/track" className="hidden lg:flex p-2.5 text-zinc-600 hover:text-coral-600 transition-colors" aria-label="Track order">
                <Package size={20} />
              </Link>
              <Link href="/wishlist" className="hidden sm:block p-2.5 text-zinc-600 hover:text-coral-600 transition-colors relative" aria-label="Wishlist">
                <Heart size={20} />
                {wishlistCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 bg-coral-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>
              <Link href="/account" className="hidden sm:block p-2.5 text-zinc-600 hover:text-coral-600 transition-colors" aria-label="Account">
                <User size={20} />
              </Link>
              <button
                onClick={openCart}
                aria-label={`Open cart${totalItems > 0 ? ` (${totalItems} items)` : ""}`}
                className="ml-1 flex items-center gap-2 pl-3 pr-4 py-2.5 bg-zinc-900 text-white rounded-full hover:bg-coral-500 transition-colors"
              >
                <ShoppingCart size={18} />
                <span className="text-sm font-bold tabular-nums">{totalItems}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mega menu */}
        {menu && (
          <div
            className="hidden lg:block absolute inset-x-0 top-full bg-white border-t border-zinc-100 shadow-xl"
            onMouseLeave={() => setMenu(null)}
          >
            <div className="max-w-7xl mx-auto px-8 py-8">
              {menu === "age" ? (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-4">Find toys that fit right now</p>
                  <div className="grid grid-cols-5 gap-4">
                    {ageGroups.map((age, i) => (
                      <Link
                        key={age.tag}
                        href={`/products?age=${encodeURIComponent(age.tag)}`}
                        onClick={() => setMenu(null)}
                        className={`lift rounded-2xl p-5 text-center border-2 border-transparent hover:border-zinc-900/10 ${
                          ["bg-coral-50", "bg-sun-50", "bg-mint-50", "bg-sky-50", "bg-grape-50"][i % 5]
                        }`}
                      >
                        <span className="block text-2xl font-extrabold text-zinc-900" style={{ fontFamily: "var(--font-baloo)" }}>
                          {age.label}
                        </span>
                        <span className="block text-xs text-zinc-500 mt-1">{age.blurb}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {categories.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/category/${cat.slug}`}
                      onClick={() => setMenu(null)}
                      className="group flex items-center gap-4 p-3 rounded-2xl hover:bg-zinc-50 transition-colors"
                    >
                      <span className={`w-12 h-12 rounded-xl grid place-items-center text-xl shrink-0 ${CATEGORY_TONES[cat.slug] ?? "bg-zinc-100"}`}>
                        {cat.emoji}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-zinc-900 group-hover:text-coral-600 transition-colors">{cat.name}</span>
                        <span className="block text-xs text-zinc-500 truncate">{cat.description}</span>
                      </span>
                      <ChevronRight size={16} className="ml-auto text-zinc-300 group-hover:text-coral-500 transition-colors" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Search — collapsed to an icon until asked for */}
        {searchOpen && (
          <div className="border-t border-zinc-100 bg-white">
            <form onSubmit={handleSearch} className="max-w-2xl mx-auto px-4 sm:px-6 py-3">
              <div className="relative">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search toys…"
                  autoFocus
                  className="w-full pl-11 pr-24 py-3 bg-zinc-50 border-2 border-zinc-100 rounded-full text-sm placeholder:text-zinc-400 focus:outline-none focus:border-coral-300 focus:bg-white transition-colors"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 px-5 py-2 bg-zinc-900 text-white text-sm font-bold rounded-full hover:bg-coral-500 transition-colors"
                >
                  Search
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-zinc-100 bg-white max-h-[70vh] overflow-y-auto">
            <div className="px-4 py-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-3">Shop by age</p>
              <div className="grid grid-cols-3 gap-2 mb-6">
                {ageGroups.map((age, i) => (
                  <Link
                    key={age.tag}
                    href={`/products?age=${encodeURIComponent(age.tag)}`}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-xl py-3 text-center text-sm font-extrabold text-zinc-900 ${
                      ["bg-coral-50", "bg-sun-50", "bg-mint-50", "bg-sky-50", "bg-grape-50"][i % 5]
                    }`}
                  >
                    {age.label}
                  </Link>
                ))}
              </div>

              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-3">Categories</p>
              <div className="space-y-1 mb-6">
                {categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/category/${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 px-2 py-2.5 rounded-xl hover:bg-zinc-50"
                  >
                    <span className={`w-9 h-9 rounded-lg grid place-items-center ${CATEGORY_TONES[cat.slug] ?? "bg-zinc-100"}`}>{cat.emoji}</span>
                    <span className="text-sm font-bold text-zinc-800">{cat.name}</span>
                  </Link>
                ))}
              </div>

              <div className="space-y-1 border-t border-zinc-100 pt-4">
                {[
                  { href: "/products", label: "All Toys" },
                  { href: "/track", label: "Track Order" },
                  { href: "/about", label: "About" },
                  { href: "/contact", label: "Contact" },
                  { href: "/account", label: "My Account" },
                  { href: "/wishlist", label: "Wishlist" },
                ].map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMobileOpen(false)}
                    className="block px-2 py-2.5 text-sm font-semibold text-zinc-700 hover:text-coral-600"
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile tab bar — cart and search always one thumb away */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-zinc-100 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-4">
          {[
            { href: "/", label: "Home", icon: Sparkles },
            { href: "/products", label: "Shop", icon: Search },
            { href: "/wishlist", label: "Saved", icon: Heart, badge: wishlistCount },
            { href: "/account", label: "Account", icon: User },
          ].map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-bold relative ${
                  active ? "text-coral-600" : "text-zinc-500"
                }`}
              >
                <item.icon size={19} />
                {item.label}
                {!!item.badge && item.badge > 0 && (
                  <span className="absolute top-1.5 right-1/2 translate-x-3.5 bg-coral-500 text-white text-[9px] font-bold w-3.5 h-3.5 rounded-full grid place-items-center">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
