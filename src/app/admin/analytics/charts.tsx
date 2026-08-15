"use client";

import React from "react";

/* ── Card wrapper ─────────────────────────────────────────────── */
export function Card({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 p-5">
      <div className="flex items-start justify-between mb-4 gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-zinc-900 truncate">{title}</h3>
          {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

/* ── Horizontal bar list (districts, states, top products, weekday) ── */
export function HBarList({
  items,
  color = "bg-blue-500",
  emptyText = "No data yet",
}: {
  items: { label: string; value: number; valueLabel: string; sub?: string }[];
  color?: string;
  emptyText?: string;
}) {
  const max = Math.max(...items.map((i) => i.value), 1);
  if (items.length === 0) return <p className="text-sm text-zinc-400">{emptyText}</p>;
  return (
    <div className="space-y-2.5">
      {items.map((it) => (
        <div key={it.label}>
          <div className="flex justify-between items-baseline gap-2 text-sm mb-1">
            <span className="text-zinc-700 truncate min-w-0">{it.label}</span>
            <span className="font-semibold text-zinc-900 shrink-0">{it.valueLabel}</span>
          </div>
          <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max((it.value / max) * 100, 2)}%` }} />
          </div>
          {it.sub && <p className="text-[11px] text-zinc-400 mt-0.5">{it.sub}</p>}
        </div>
      ))}
    </div>
  );
}

/* ── Vertical bars (hour of day) ──────────────────────────────── */
export function VBars({
  data,
  peakColor = "bg-amber-500",
  color = "bg-zinc-300",
}: {
  data: { label: string; value: number; full: string }[];
  peakColor?: string;
  color?: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const peak = data.reduce((m, d) => (d.value > m ? d.value : m), 0);
  return (
    <div>
      <div className="flex items-end gap-[3px] h-32">
        {data.map((d, i) => (
          <div key={i} className="flex-1 h-full flex items-end group relative" title={`${d.full}: ${d.value}`}>
            <div
              className={`w-full rounded-t transition-colors ${d.value === peak && peak > 0 ? peakColor : color} group-hover:opacity-80`}
              style={{ height: `${Math.max((d.value / max) * 100, d.value > 0 ? 4 : 0)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between mt-1.5 text-[10px] text-zinc-400">
        <span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>11pm</span>
      </div>
    </div>
  );
}

/* ── Day × Hour heatmap ───────────────────────────────────────── */
export function Heatmap({ rows }: { rows: { label: string; hours: number[] }[] }) {
  const max = Math.max(...rows.flatMap((r) => r.hours), 1);
  const cell = (v: number) => {
    if (v === 0) return "bg-zinc-100";
    const t = v / max;
    if (t > 0.75) return "bg-emerald-600";
    if (t > 0.5) return "bg-emerald-500";
    if (t > 0.25) return "bg-emerald-400";
    return "bg-emerald-200";
  };
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[520px]">
        {/* hour axis */}
        <div className="flex gap-[2px] pl-9 mb-1">
          {Array.from({ length: 24 }).map((_, h) => (
            <div key={h} className="flex-1 text-center text-[8px] text-zinc-400">
              {h % 6 === 0 ? (h === 0 ? "12a" : h === 12 ? "12p" : h > 12 ? `${h - 12}p` : `${h}a`) : ""}
            </div>
          ))}
        </div>
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-[2px] mb-[2px]">
            <div className="w-8 text-[10px] font-medium text-zinc-500 shrink-0">{r.label}</div>
            {r.hours.map((v, h) => (
              <div
                key={h}
                title={`${r.label} ${h}:00 — ${v} order${v === 1 ? "" : "s"}`}
                className={`flex-1 aspect-square rounded-[2px] ${cell(v)}`}
              />
            ))}
          </div>
        ))}
        <div className="flex items-center gap-1.5 mt-2 pl-9 text-[10px] text-zinc-400">
          <span>Less</span>
          <div className="w-3 h-3 rounded-[2px] bg-zinc-100" />
          <div className="w-3 h-3 rounded-[2px] bg-emerald-200" />
          <div className="w-3 h-3 rounded-[2px] bg-emerald-400" />
          <div className="w-3 h-3 rounded-[2px] bg-emerald-500" />
          <div className="w-3 h-3 rounded-[2px] bg-emerald-600" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}

/* ── Donut chart (status, payment split) ──────────────────────── */
export function Donut({
  segments,
  centerLabel,
  centerSub,
}: {
  segments: { label: string; value: number; color: string }[];
  centerLabel: string;
  centerSub?: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = 42;
  const C = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 100 100" className="w-28 h-28 shrink-0 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#f1f1f4" strokeWidth="12" />
        {segments.map((s) => {
          const len = (s.value / total) * C;
          const el = (
            <circle
              key={s.label}
              cx="50" cy="50" r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="12"
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-offset}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-zinc-900 leading-none">{centerLabel}</p>
        {centerSub && <p className="text-xs text-zinc-400 mt-1 mb-3">{centerSub}</p>}
        <div className="space-y-1.5">
          {segments.map((s) => (
            <div key={s.label} className="flex items-center gap-2 text-xs">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
              <span className="text-zinc-600 capitalize">{s.label}</span>
              <span className="ml-auto font-semibold text-zinc-900">{s.value}</span>
              <span className="text-zinc-400 w-10 text-right">{((s.value / total) * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Area/line trend (daily sales) ────────────────────────────── */
export function AreaLine({
  points,
  formatValue,
}: {
  points: { label: string; value: number }[];
  formatValue: (n: number) => string;
}) {
  if (points.length === 0) return <p className="text-sm text-zinc-400">No sales data yet</p>;
  const W = 100, H = 36;
  const max = Math.max(...points.map((p) => p.value), 1);
  const n = points.length;
  const x = (i: number) => (n === 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => H - (v / max) * (H - 4) - 2;
  const line = points.map((p, i) => `${x(i).toFixed(2)},${y(p.value).toFixed(2)}`).join(" ");
  const area = `0,${H} ${line} ${W},${H}`;
  const peak = points.reduce((m, p) => (p.value > m.value ? p : m), points[0]);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full h-28">
        <defs>
          <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#18181b" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#18181b" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#salesFill)" />
        <polyline points={line} fill="none" stroke="#18181b" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <div className="flex justify-between items-center mt-1 text-[11px] text-zinc-400">
        <span>{points[0].label}</span>
        <span className="text-zinc-600">Peak: <span className="font-semibold text-zinc-900">{formatValue(peak.value)}</span> ({peak.label})</span>
        <span>{points[points.length - 1].label}</span>
      </div>
    </div>
  );
}
