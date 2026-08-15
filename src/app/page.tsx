import Link from "next/link";
import { ShieldCheck, Truck, Gift, MessageCircle, ArrowRight } from "lucide-react";
import HeroBanner from "@/components/HeroBanner";
import { getBanners, getRailProducts } from "@/lib/server-data";
import CategoryBento from "@/components/home/CategoryBento";
import GiftFinder from "@/components/home/GiftFinder";
import ProductRail from "@/components/home/ProductRail";
import WhyParents from "@/components/home/WhyParents";
import ReviewsWall from "@/components/home/ReviewsWall";
import OfferBand from "@/components/home/OfferBand";

/** Compact reassurance strip directly under the hero, where doubt is highest. */
function TrustStrip() {
  const items = [
    { icon: ShieldCheck, label: "Safety tested", sub: "Age-graded & non-toxic" },
    { icon: Truck, label: "Free over ₹999", sub: "3–5 days across India" },
    { icon: Gift, label: "Free gift wrap", sub: "Ask at checkout" },
    { icon: MessageCircle, label: "WhatsApp help", sub: "Real replies, fast" },
  ];

  return (
    <section className="bg-white border-b-2 border-zinc-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-zinc-100">
          {items.map((item) => (
            <div key={item.label} className="flex items-center gap-3 px-2 py-4 sm:px-5 sm:py-5">
              <item.icon size={20} className="text-coral-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-zinc-900 truncate">{item.label}</p>
                <p className="text-[11px] text-zinc-500 truncate">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Two editorial entry points: a price hook and a gifting hook. */
function DualPromo() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <Link
          href="/products?max=1000"
          className="group relative overflow-hidden rounded-[2rem] bg-mint-500 p-7 sm:p-9 lift"
        >
          <div className="absolute -right-8 -bottom-10 w-44 h-44 rounded-full bg-white/15" />
          <p className="relative text-[11px] font-extrabold uppercase tracking-wider text-white/80">Little treats</p>
          <h3 className="relative text-2xl sm:text-3xl font-extrabold text-white mt-1.5">Everything under ₹1,000</h3>
          <p className="relative text-sm text-white/85 mt-2 max-w-xs">Pocket-money toys, party bag fillers and rainy-day rescues.</p>
          <span className="relative inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 bg-white text-zinc-900 text-sm font-extrabold rounded-full">
            Shop the edit <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
          </span>
        </Link>

        <Link
          href="/search?q=gift"
          className="group relative overflow-hidden rounded-[2rem] bg-coral-500 p-7 sm:p-9 lift"
        >
          <div className="absolute -right-10 -top-12 w-48 h-48 rounded-full bg-white/15" />
          <p className="relative text-[11px] font-extrabold uppercase tracking-wider text-white/80">Birthday season</p>
          <h3 className="relative text-2xl sm:text-3xl font-extrabold text-white mt-1.5">Gift-ready, wrapped free</h3>
          <p className="relative text-sm text-white/85 mt-2 max-w-xs">Boxed and ready to hand over, with the invoice left out.</p>
          <span className="relative inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 bg-white text-zinc-900 text-sm font-extrabold rounded-full">
            Find a gift <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
          </span>
        </Link>
      </div>
    </section>
  );
}

/** Closing CTA — the last thing before the footer should be a way to buy or ask. */
function ClosingCTA() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 lg:pb-20">
      <div className="relative overflow-hidden rounded-[2rem] bg-sun-500 px-6 py-12 sm:px-12 sm:py-14 text-center">
        <div className="absolute -top-16 -left-12 w-56 h-56 rounded-full bg-white/25 blur-xl" />
        <div className="absolute -bottom-20 -right-10 w-64 h-64 rounded-full bg-coral-400/30 blur-xl" />
        <div className="relative">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-zinc-900 max-w-lg mx-auto leading-tight">
            Still deciding? Tell us their age and we&apos;ll pick.
          </h2>
          <p className="text-zinc-800/70 mt-3 text-sm sm:text-base max-w-md mx-auto">
            Message us on WhatsApp with an age and a budget — we&apos;ll send back three options that actually fit.
          </p>
          <div className="flex flex-wrap gap-3 justify-center mt-7">
            <Link
              href="/products"
              className="px-7 py-3.5 bg-zinc-900 text-white text-sm font-extrabold rounded-full hover:bg-zinc-800 transition-colors"
            >
              Browse all toys
            </Link>
            <Link
              href="/contact"
              className="px-7 py-3.5 bg-white text-zinc-900 text-sm font-extrabold rounded-full hover:bg-zinc-100 transition-colors"
            >
              Ask a human
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// Regenerated at most once a minute: the hero and its image ship inside the
// cached HTML, so a visitor sees the banner on first paint instead of after
// hydration + an API call.
export const revalidate = 60;

export default async function Home() {
  const [rows, bestSellers, newArrivals] = await Promise.all([
    getBanners(),
    getRailProducts(true, 8),
    getRailProducts(false, 8),
  ]);
  const banners = rows.map((b) => ({
    image: b.image,
    badge: b.badge,
    title: b.title,
    highlight: b.highlight,
    description: b.description,
    cta: { label: b.ctaLabel, href: b.ctaHref },
    ctaSecondary: { label: b.ctaSecondaryLabel, href: b.ctaSecondaryHref },
    gradient: "",
  }));

  return (
    <>
      <HeroBanner initialBanners={banners} />
      <TrustStrip />
      <ProductRail
        initialProducts={bestSellers}
        title="Best sellers"
        subtitle="The toys parents reorder for every birthday party"
        filter={{ featured: true }}
        hrefLabel="View all"
      />
      <DualPromo />
      <CategoryBento />
      <GiftFinder />
      <ProductRail
        initialProducts={newArrivals}
        title="New this week"
        subtitle="Just landed on the toy shelf"
        limit={8}
        scroll
        hrefLabel="See what's new"
      />
      <WhyParents />
      <ReviewsWall />
      <OfferBand />
      <ClosingCTA />
    </>
  );
}
