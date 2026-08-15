"use client";

import Link from "next/link";
import Image from "next/image";
import { Mail, Phone, MapPin, ShieldCheck, Truck, RefreshCw } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { categories, ageGroups } from "@/lib/data";

// This lucide build ships no brand marks, so the two social glyphs are inline.
function InstagramIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

export default function Footer() {
  const { settings } = useSettings();
  const social = settings.socialLinks;

  return (
    <footer className="bg-zinc-900 text-zinc-400 mt-auto pb-16 lg:pb-0">
      {/* Reassurance rail */}
      <div className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { icon: ShieldCheck, label: "Safety tested", sub: "EN71 & BIS checked" },
            { icon: Truck, label: "Free shipping over ₹999", sub: "Delivered in 3–5 days" },
            { icon: RefreshCw, label: "30-day replacements", sub: "Photo on WhatsApp is enough" },
          ].map((i) => (
            <div key={i.label} className="flex items-center gap-3">
              <i.icon size={20} className="text-sun-500 shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">{i.label}</p>
                <p className="text-xs text-zinc-500">{i.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid gap-10 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Image
              src="/brand/logo-white.png"
              alt={settings.storeName}
              width={851}
              height={249}
              loading="lazy"
              sizes="110px"
              className="logo-mark h-8 w-auto"
            />
            <p className="text-sm leading-relaxed mt-4 max-w-xs">
              Toys chosen the way a parent would choose them — age-graded, safety-checked and built to survive more
              than one weekend.
            </p>
            <div className="flex gap-2 mt-5">
              {social.instagram && (
                <a href={social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"
                   className="w-9 h-9 rounded-full bg-white/10 grid place-items-center hover:bg-coral-500 hover:text-white transition-colors">
                  <InstagramIcon />
                </a>
              )}
              {social.facebook && (
                <a href={social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook"
                   className="w-9 h-9 rounded-full bg-white/10 grid place-items-center hover:bg-coral-500 hover:text-white transition-colors">
                  <FacebookIcon />
                </a>
              )}
            </div>
          </div>

          {/* Shop */}
          <div>
            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider mb-4">Shop</h4>
            <ul className="space-y-2.5">
              {categories.map((cat) => (
                <li key={cat.slug}>
                  <Link href={`/category/${cat.slug}`} className="text-sm hover:text-white transition-colors">{cat.name}</Link>
                </li>
              ))}
              <li><Link href="/products" className="text-sm hover:text-white transition-colors">All toys</Link></li>
            </ul>
          </div>

          {/* By age */}
          <div>
            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider mb-4">By age</h4>
            <ul className="space-y-2.5">
              {ageGroups.map((age) => (
                <li key={age.tag}>
                  <Link href={`/products?age=${encodeURIComponent(age.tag)}`} className="text-sm hover:text-white transition-colors">
                    {age.label} years
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Help */}
          <div>
            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider mb-4">Help</h4>
            <ul className="space-y-2.5">
              <li><Link href="/track" className="text-sm hover:text-white transition-colors">Track order</Link></li>
              <li><Link href="/faq" className="text-sm hover:text-white transition-colors">FAQ</Link></li>
              <li><Link href="/shipping" className="text-sm hover:text-white transition-colors">Shipping</Link></li>
              <li><Link href="/returns" className="text-sm hover:text-white transition-colors">Returns</Link></li>
              <li><Link href="/about" className="text-sm hover:text-white transition-colors">About us</Link></li>
              <li><Link href="/contact" className="text-sm hover:text-white transition-colors">Contact</Link></li>
            </ul>

            <div className="mt-6 space-y-2.5">
              <p className="flex items-center gap-2 text-sm">
                <Mail size={14} className="shrink-0" /> {settings.storeEmail}
              </p>
              {settings.footerPhone && (
                <p className="flex items-center gap-2 text-sm">
                  <Phone size={14} className="shrink-0" /> {settings.footerPhone}
                </p>
              )}
              {settings.footerAddress && (
                <p className="flex items-start gap-2 text-sm">
                  <MapPin size={14} className="mt-0.5 shrink-0" /> {settings.footerAddress}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-zinc-500 order-2 sm:order-1">
            &copy; {new Date().getFullYear()} {settings.storeName}. All rights reserved.
          </p>
          {/* Always visible — payment gateways require these to be reachable. */}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs order-1 sm:order-2">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
            <Link href="/shipping" className="hover:text-white transition-colors">Shipping policy</Link>
            <Link href="/returns" className="hover:text-white transition-colors">Returns &amp; refunds</Link>
            <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
