import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { categories } from "@/lib/data";

/**
 * Bento grid: the first two categories get double-width hero tiles, the rest
 * fill a four-up row. Breaks the "six identical rectangles" look of a plain grid.
 */
const SPANS = [
  "sm:col-span-2 sm:row-span-2 min-h-[260px] sm:min-h-[420px]",
  "sm:col-span-2 min-h-[200px]",
  "min-h-[200px]",
  "min-h-[200px]",
  "min-h-[200px]",
  "min-h-[200px]",
];

const TINTS = [
  "from-coral-600/85",
  "from-sky-600/85",
  "from-mint-700/85",
  "from-grape-600/85",
  "from-sun-700/85",
  "from-zinc-900/85",
];

export default function CategoryBento() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="text-center mb-8">
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-zinc-900">Pick a play style</h2>
        <p className="text-zinc-500 mt-1.5 text-sm sm:text-base">From first rattles to rainy-day board games</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 auto-rows-[minmax(0,1fr)]">
        {categories.map((cat, i) => (
          <Link
            key={cat.slug}
            href={`/category/${cat.slug}`}
            className={`group relative overflow-hidden rounded-3xl lift ${SPANS[i] ?? "min-h-[200px]"}`}
          >
            <Image
              src={cat.image}
              alt={cat.name}
              fill
              sizes="(max-width: 640px) 50vw, 33vw"
              className="object-cover group-hover:scale-105 transition-transform duration-700"
            />
            {/* Two passes: a brand tint for character, then a dark foot so the
                label stays readable over busy toy photography. */}
            <div className={`absolute inset-0 bg-gradient-to-t ${TINTS[i % TINTS.length]} via-transparent to-transparent mix-blend-multiply`} />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/25 to-transparent" />

            <div className="absolute inset-0 p-4 sm:p-5 flex flex-col justify-end">
              <span className="w-10 h-10 rounded-xl bg-white/95 grid place-items-center text-xl mb-3 shadow-sm">
                {cat.emoji}
              </span>
              <h3
                className={`font-extrabold text-white leading-tight ${i === 0 ? "text-2xl sm:text-3xl" : "text-base sm:text-lg"}`}
                style={{ fontFamily: "var(--font-baloo)" }}
              >
                {cat.name}
              </h3>
              <p className={`text-white/85 mt-1 ${i === 0 ? "text-sm" : "text-xs"} line-clamp-2`}>{cat.description}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-white">
                Shop now
                <ArrowUpRight size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
