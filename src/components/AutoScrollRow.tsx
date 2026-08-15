"use client";

import React, { useRef, useEffect, useState, useCallback, Children } from "react";

interface AutoScrollRowProps {
  children: React.ReactNode;
  interval?: number;
}

export default function AutoScrollRow({ children, interval = 3000 }: AutoScrollRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const childCount = Children.count(children);

  const scrollToNext = useCallback(() => {
    const el = scrollRef.current;
    if (!el || paused || childCount === 0) return;

    const items = el.querySelectorAll<HTMLElement>("[data-snap-item]");
    if (items.length === 0) return;

    // Find the first item whose left edge is past the current scroll position
    const gap = 16;
    let nextIdx = -1;
    for (let i = 0; i < items.length; i++) {
      const itemLeft = items[i].offsetLeft - el.offsetLeft;
      if (itemLeft > el.scrollLeft + 2) {
        nextIdx = i;
        break;
      }
    }

    // If we've reached the end of the original set, jump back to start seamlessly
    if (nextIdx === -1 || nextIdx >= childCount) {
      el.scrollTo({ left: 0, behavior: "smooth" });
    } else {
      const target = items[nextIdx].offsetLeft - el.offsetLeft - gap;
      el.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
    }
  }, [paused, childCount]);

  useEffect(() => {
    const tick = () => {
      scrollToNext();
      timerRef.current = setTimeout(tick, interval);
    };
    timerRef.current = setTimeout(tick, interval);
    return () => clearTimeout(timerRef.current);
  }, [scrollToNext, interval]);

  return (
    <div
      ref={scrollRef}
      className="flex gap-3 sm:gap-4 overflow-x-auto pb-4 scrollbar-hide -mx-4 px-4 snap-x snap-mandatory scroll-smooth"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setTimeout(() => setPaused(false), 2000)}
    >
      {Children.map(children, (child, i) => (
        <div key={i} data-snap-item className="snap-start">
          {child}
        </div>
      ))}
    </div>
  );
}
