"use client";

import React, { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";

/**
 * Feature 05 — Integrated Product Video Reels
 * A horizontally-scrolling row of vertical UGC-style video loops in the lower fold.
 * Matches modern feed expectations and boosts time-on-page.
 *
 * Uses the product's existing `videos` array. Renders nothing when there are no videos.
 *
 * Only the video(s) actually scrolled into view get a `src` and start decoding —
 * autoplaying every reel at once on mount was found to spike main-thread work (INP)
 * on products with several videos, which matters a lot here since most traffic is on
 * lower-powered in-app-browser JS engines (Facebook/Instagram WebView).
 */

export default function VideoReels({ videos, title = "See it in action" }: { videos?: string[]; title?: string }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [visible, setVisible] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!videos || videos.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setVisible((prev) => {
          let changed = false;
          const next = new Set(prev);
          for (const entry of entries) {
            const idx = Number((entry.target as HTMLElement).dataset.idx);
            if (entry.isIntersecting && !next.has(idx)) {
              next.add(idx);
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      },
      // Viewport-rooted (not the horizontal scroller) — we're gating on "has this scrolled
      // into the page's view yet", not horizontal carousel position.
      { root: null, rootMargin: "200px", threshold: 0.1 }
    );
    itemRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [videos]);

  if (!videos || videos.length === 0) return null;

  return (
    <section className="mt-8 sm:mt-16 pt-8 sm:pt-12 border-t border-zinc-200">
      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4 sm:mb-6 flex items-center gap-2">
        <Play size={20} className="text-amber-500 fill-amber-500" />
        {title}
      </h2>
      <div
        ref={scrollerRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {videos.map((src, idx) => {
          const isVisible = visible.has(idx);
          return (
            <div
              key={idx}
              ref={(el) => { itemRefs.current[idx] = el; }}
              data-idx={idx}
              className="relative shrink-0 snap-start overflow-hidden rounded-2xl bg-zinc-900 w-[200px] sm:w-[240px] aspect-[9/16]"
            >
              {isVisible ? (
                <video
                  src={src}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center">
                  <Play size={28} className="text-white/40 fill-white/40" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
