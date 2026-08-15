"use client";

import React from "react";
import { Check, Package, X, Plus } from "lucide-react";
import type { PackTier } from "@/lib/types";

/**
 * Pack options + mix-and-match ("Pick N") color selection.
 *
 * - Renders the merchant-configured pack tiers (Single / Pack of 2 / …).
 * - When the product has colors, the customer taps swatches to fill the pack; chosen
 *   colors collect in a "Your pack" tray with counts and remove buttons, plus a
 *   "X of N" progress counter. Lets them buy several colors in one checkout.
 *
 * Savings shown are real (vs MRP, or vs the plain per-unit total).
 */

interface PackPickerProps {
  tiers: PackTier[];
  packQty: number;
  onSelectTier: (quantity: number) => void;
  unitPrice: number;
  unitCompareAt?: number;
  formatPrice: (n: number) => string;
  colors?: string[];
  /** Colors tapped into the bundle (length ≤ packQty; repeats = multiple of that color). */
  packColors: string[];
  onAddColor: (color: string) => void;
  onRemoveColor: (color: string) => void;
  colorOOS: (color: string) => boolean;
}

export default function PackPicker({
  tiers,
  packQty,
  onSelectTier,
  unitPrice,
  unitCompareAt,
  formatPrice,
  colors = [],
  packColors,
  onAddColor,
  onRemoveColor,
  colorOOS,
}: PackPickerProps) {
  const hasColors = colors.length > 0;
  const chosen = packColors.length;
  const isFull = chosen >= packQty;

  // Counts per color, preserving first-picked order for the tray.
  const counts = new Map<string, number>();
  packColors.forEach((c) => counts.set(c, (counts.get(c) || 0) + 1));
  const trayEntries = Array.from(counts.entries());

  return (
    <div className="mt-5 sm:mt-7">
      <p className="text-sm sm:text-base font-semibold text-zinc-900 mb-2.5 sm:mb-3 flex items-center gap-1.5">
        <Package size={16} className="text-amber-600" /> Choose your pack
      </p>

      {/* Tier cards */}
      <div
        className="grid gap-2 sm:gap-3"
        style={{ gridTemplateColumns: `repeat(${Math.min(tiers.length, 3)}, minmax(0, 1fr))` }}
      >
        {tiers.map((tier) => {
          const selected = packQty === tier.quantity;
          const hasCustomPrice = typeof tier.price === "number" && tier.price > 0;
          const perUnit = hasCustomPrice ? Math.round((tier.price! / tier.quantity) * 100) / 100 : unitPrice;
          const total = perUnit * tier.quantity;
          const reference = unitCompareAt ? unitCompareAt * tier.quantity : unitPrice * tier.quantity;
          const savings = reference - total;
          return (
            <button
              key={`${tier.quantity}-${tier.label}`}
              type="button"
              onClick={() => onSelectTier(tier.quantity)}
              aria-pressed={selected}
              className={`relative flex flex-col items-center rounded-xl border-2 px-2 py-3 sm:px-3 sm:py-4 text-center transition-all ${
                selected ? "border-amber-500 bg-amber-50 shadow-md" : "border-zinc-200 bg-white hover:border-zinc-400"
              }`}
            >
              {selected && (
                <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-white">
                  <Check size={11} />
                </span>
              )}
              <span className="text-xs sm:text-sm font-bold text-zinc-900">{tier.label || `Pack of ${tier.quantity}`}</span>
              <span className="mt-1 text-sm sm:text-base font-extrabold text-zinc-900">{formatPrice(total)}</span>
              {savings > 0 ? (
                <span className="mt-0.5 text-[10px] sm:text-xs text-emerald-600 font-semibold">Save {formatPrice(savings)}</span>
              ) : tier.quantity > 1 ? (
                <span className="mt-0.5 text-[10px] sm:text-xs text-zinc-400">{formatPrice(perUnit)} each</span>
              ) : (
                <span className="mt-0.5 text-[10px] sm:text-xs text-zinc-400">&nbsp;</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Mix-and-match color picker */}
      {hasColors && (
        <div className="mt-5">
          <div className="flex items-center justify-between mb-2.5">
            <p className="text-sm sm:text-base font-semibold text-zinc-900">
              {packQty > 1 ? `Pick ${packQty} colors` : "Choose color"}
            </p>
            {packQty > 1 && (
              <div className="flex items-center gap-2">
                {/* progress dots */}
                <div className="flex gap-1">
                  {Array.from({ length: packQty }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-2 w-2 rounded-full ${i < chosen ? "bg-amber-500" : "bg-zinc-200"}`}
                    />
                  ))}
                </div>
                <span className="text-xs font-semibold text-zinc-500">{chosen} of {packQty}</span>
              </div>
            )}
          </div>

          {/* Swatches — tap to add */}
          <div className="flex flex-wrap gap-2">
            {colors.map((color) => {
              const oos = colorOOS(color);
              const count = counts.get(color) || 0;
              const disabled = oos || (isFull && packQty > 1);
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => onAddColor(color)}
                  disabled={disabled}
                  className={`relative px-3 py-1.5 sm:py-2 border-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                    oos
                      ? "border-zinc-200 text-zinc-300 cursor-not-allowed line-through bg-zinc-50"
                      : count > 0
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : disabled
                      ? "border-zinc-200 text-zinc-300 cursor-not-allowed bg-zinc-50"
                      : "border-zinc-300 text-zinc-700 hover:border-zinc-500 bg-white"
                  }`}
                >
                  {color}
                  {count > 0 && packQty > 1 && (
                    <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* "Your pack" tray */}
          {packQty > 1 && (
            <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-2">Your pack</p>
              {trayEntries.length === 0 ? (
                <p className="text-xs text-zinc-400">Tap colors above to build your pack.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {trayEntries.map(([color, count]) => (
                    <span
                      key={color}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white border border-zinc-200 pl-3 pr-1.5 py-1 text-xs font-semibold text-zinc-800"
                    >
                      {color} × {count}
                      <button
                        type="button"
                        onClick={() => onRemoveColor(color)}
                        aria-label={`Remove one ${color}`}
                        className="flex h-4 w-4 items-center justify-center rounded-full bg-zinc-200 text-zinc-600 hover:bg-red-500 hover:text-white transition-colors"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {chosen < packQty && (
                <p className="mt-2 text-xs font-medium text-amber-600 flex items-center gap-1">
                  <Plus size={12} /> {packQty - chosen} more to go
                </p>
              )}
              {isFull && (
                <p className="mt-2 text-xs font-medium text-emerald-600 flex items-center gap-1">
                  <Check size={12} /> Pack complete
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
