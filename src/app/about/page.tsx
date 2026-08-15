"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Users, Award, Globe, Heart } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

export default function AboutPage() {
  const { settings } = useSettings();
  return (
    <div>
      {/* Hero */}
      <div className="relative h-80 bg-zinc-900 overflow-hidden">
        <Image
          src="https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=1600&h=600&fit=crop"
          alt={`About ${settings.storeName}`}
          fill
          sizes="100vw"
          className="object-cover opacity-30"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-center h-full">
          <h1 className="text-4xl md:text-5xl font-bold text-white">About {settings.storeName}</h1>
          <p className="text-lg text-zinc-300 mt-4 max-w-xl">
            We believe childhood is short and play is serious business. Every toy we stock is chosen to be safe, sturdy and worth the shelf space.
          </p>
        </div>
      </div>

      {/* Story */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-bold text-zinc-900 mb-4">Our Story</h2>
            <p className="text-zinc-600 leading-relaxed mb-4">
              {settings.storeName} started the way most toy shops do &mdash; with a parent hunting for something better than the flimsy plastic on the shelf, and not finding it.
            </p>
            <p className="text-zinc-600 leading-relaxed mb-4">
              So we built the shop we wanted to buy from. Every toy is age-graded, checked for sharp edges, loose parts and non-toxic materials, and played with by real kids before it makes the catalogue.
            </p>
            <p className="text-zinc-600 leading-relaxed">
              We buy directly from makers, skip the middlemen, and pass the difference on. If a toy does not survive a fortnight of enthusiastic play, it does not belong here.
            </p>
          </div>
          <div className="relative h-96 rounded-2xl overflow-hidden">
            <Image
              src="https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=600&h=500&fit=crop"
              alt="Toys on the Toyistry shelf"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="bg-zinc-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { icon: Users, value: "50K+", label: "Happy Families" },
              { icon: Award, value: "500+", label: "Toys Curated" },
              { icon: Globe, value: "100%", label: "Safety Checked" },
              { icon: Heart, value: "4.8/5", label: "Average Rating" },
            ].map((stat) => (
              <div key={stat.label}>
                <stat.icon size={28} className="mx-auto text-zinc-700 mb-3" />
                <p className="text-3xl font-bold text-zinc-900">{stat.value}</p>
                <p className="text-sm text-zinc-500 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Values */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl font-bold text-zinc-900 text-center mb-10">Our Values</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { title: "Safety First", desc: "Age grading, non-toxic materials, no loose small parts where they do not belong. Every toy is checked against EN71 and BIS safety expectations before it reaches our shelves." },
            { title: "Built to Be Played With", desc: "Toys get dropped, chewed, stepped on and left in the garden. We stock the ones that survive it, and we stand behind them if they do not." },
            { title: "Less Screen, More Play", desc: "We lean towards open-ended toys — blocks, puzzles, wooden classics — that a child returns to for years instead of abandoning in a week." },
          ].map((val) => (
            <div key={val.title} className="p-6 bg-zinc-50 rounded-xl">
              <h3 className="text-lg font-semibold text-zinc-900 mb-2">{val.title}</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">{val.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="bg-zinc-900 py-16">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to Play?</h2>
          <p className="text-zinc-400 mb-8">Browse the shelves &mdash; blocks, plushies, puzzles and everything in between.</p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-amber-500 text-white font-semibold rounded-full hover:bg-amber-600 transition-colors"
          >
            Shop Toys <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </div>
  );
}
