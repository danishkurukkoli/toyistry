"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/**
 * Shared shell for the legal/policy pages (Terms, Privacy, Returns, Shipping) so
 * they read consistently and pick up the store name from settings.
 */
export function PolicyPage({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  updated?: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 transition-colors">
        <ChevronLeft size={14} /> Back to store
      </Link>

      <h1 className="text-3xl font-bold text-zinc-900 mt-4">{title}</h1>
      {updated && <p className="text-xs text-zinc-400 mt-1">Last updated: {updated}</p>}
      {intro && <div className="mt-5 text-sm text-zinc-600 leading-relaxed space-y-3">{intro}</div>}

      <div className="mt-8 space-y-8">{children}</div>
    </div>
  );
}

/** A numbered or plain section within a policy page. */
export function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-zinc-900 mb-2">{heading}</h2>
      <div className="text-sm text-zinc-600 leading-relaxed space-y-3">{children}</div>
    </section>
  );
}

/** Bulleted list used throughout the policies. */
export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="space-y-1.5 pl-1">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2">
          <span className="text-zinc-400 shrink-0">•</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
