"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

const posts = [
  {
    title: "How to Pick a Toy Your Child Will Actually Keep Playing With",
    excerpt: "The 80/20 rule of toy buying: open-ended toys get years of play, single-trick toys get a week. Here is how to tell them apart in the shop.",
    image: "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=600&h=400&fit=crop",
    category: "Buying Guides",
    date: "Mar 15, 2026",
    readTime: "5 min read",
  },
  {
    title: "Toy Safety in India: What EN71 and BIS Marks Actually Mean",
    excerpt: "Small parts, phthalates, paint testing and age grading — a plain-language guide to the safety labels on the box and which ones matter.",
    image: "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=600&h=400&fit=crop",
    category: "Safety",
    date: "Mar 5, 2026",
    readTime: "8 min read",
  },
  {
    title: "15 Screen-Free Activities for a Long Rainy Afternoon",
    excerpt: "Blocks, board games, puzzles and kitchen-table science. Tested on real, bored children during three days of monsoon.",
    image: "https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=600&h=400&fit=crop",
    category: "Play Ideas",
    date: "Feb 20, 2026",
    readTime: "6 min read",
  },
  {
    title: "Balance Bikes: Why Skipping Training Wheels Works",
    excerpt: "Most kids learn to cycle faster without pedals. Here is the reasoning, the right seat height, and when to make the switch.",
    image: "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=600&h=400&fit=crop",
    category: "Outdoor",
    date: "Feb 15, 2026",
    readTime: "5 min read",
  },
];

export default function BlogPage() {
  const { settings } = useSettings();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold text-zinc-900">The {settings.storeName} Blog</h1>
        <p className="text-zinc-500 mt-2">Play ideas, safety guides and honest toy reviews</p>
      </div>

      {/* Featured Post */}
      <div className="relative h-96 rounded-2xl overflow-hidden mb-12 group">
        <Image
          src={posts[0].image}
          alt={posts[0].title}
          fill
          sizes="100vw"
          className="object-cover group-hover:scale-105 transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-8">
          <span className="inline-block px-3 py-1 bg-white/20 text-white text-xs font-medium rounded-full backdrop-blur-sm mb-3">
            {posts[0].category}
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-white">{posts[0].title}</h2>
          <p className="text-zinc-300 mt-2 max-w-xl">{posts[0].excerpt}</p>
          <div className="flex items-center gap-4 mt-4">
            <span className="text-xs text-zinc-400">{posts[0].date}</span>
            <span className="text-xs text-zinc-400 flex items-center gap-1">
              <Clock size={10} /> {posts[0].readTime}
            </span>
          </div>
        </div>
      </div>

      {/* Post Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {posts.slice(1).map((post) => (
          <article key={post.title} className="group">
            <div className="relative h-48 rounded-xl overflow-hidden mb-4">
              <Image
                src={post.image}
                alt={post.title}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{post.category}</span>
              <span className="text-xs text-zinc-400 flex items-center gap-1">
                <Clock size={10} /> {post.readTime}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-zinc-900 group-hover:text-zinc-600 transition-colors">
              {post.title}
            </h3>
            <p className="text-sm text-zinc-500 mt-1 line-clamp-2">{post.excerpt}</p>
            <p className="text-xs text-zinc-400 mt-3">{post.date}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
