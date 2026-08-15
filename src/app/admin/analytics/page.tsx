"use client";

import React, { useEffect, useState } from "react";
import {
  Eye, ShoppingBag, ShoppingCart, IndianRupee, TrendingUp,
  Users, ArrowUpRight, BarChart3, Activity, Package,
  Clock, MapPin, CalendarDays, CreditCard, Boxes,
  Megaphone, AlertTriangle, ExternalLink,
} from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { Card, HBarList, VBars, Heatmap, Donut, AreaLine } from "./charts";

interface Analytics {
  funnel: {
    visitors: number;
    productViews: number;
    addedToCart: number;
    checkoutStarted: number;
    ordersPlaced: number;
  };
  sales: {
    today: { total: number; count: number };
    week: { total: number; count: number };
    month: { total: number; count: number };
  };
  salesByDay: Array<{ _id: string; total: number; count: number }>;
  topProducts: Array<{
    _id: string;
    name: string;
    totalSold: number;
    totalRevenue: number;
  }>;
  liveVisitors: number;
  totalCustomers: number;
  abandonedCarts: number;
  itemsSoldToday: Array<{ _id: string; name: string; image?: string; units: number; revenue: number }>;
  salesByDay30: Array<{ _id: string; total: number; count: number }>;
  ordersByWeekday: Array<{ label: string; count: number; revenue: number }>;
  ordersByHour: Array<{ hour: number; count: number; revenue: number }>;
  heatmap: Array<{ label: string; hours: number[] }>;
  byDistrict: Array<{ _id: string; count: number; revenue: number }>;
  byState: Array<{ _id: string; count: number; revenue: number }>;
  byStatus: Array<{ _id: string; count: number; revenue: number }>;
  payment: { cod: { count: number; revenue: number }; prepaid: { count: number; revenue: number } };
  aov: number;
}

const FULL_DAY: Record<string, string> = { Sun: "Sunday", Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday" };
const STATUS_COLOR: Record<string, string> = {
  pending: "#f59e0b", processing: "#3b82f6", shipped: "#8b5cf6", delivered: "#10b981",
  cancelled: "#ef4444", "no response": "#f43f5e", "on hold": "#a855f7",
};
const hourLabel = (h: number) => (h === 0 ? "12 AM" : h === 12 ? "12 PM" : h > 12 ? `${h - 12} PM` : `${h} AM`);

export default function AdminAnalyticsPage() {
  const { formatPrice } = useSettings();
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/analytics")
      .then((r) => r.json())
      .then((d) => { if (!d.error) setData(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center py-20 text-zinc-500">Loading analytics...</div>;
  }

  if (!data) {
    return <div className="text-center py-20 text-zinc-500">Could not load analytics data.</div>;
  }

  const funnelSteps = [
    { label: "Total Visitors", value: data.funnel.visitors, icon: Eye, color: "text-zinc-600 bg-zinc-100" },
    { label: "Viewed Products", value: data.funnel.productViews, icon: Package, color: "text-blue-600 bg-blue-50" },
    { label: "Added to Cart", value: data.funnel.addedToCart, icon: ShoppingBag, color: "text-amber-600 bg-amber-50" },
    { label: "Checkout Started", value: data.funnel.checkoutStarted, icon: ShoppingCart, color: "text-orange-600 bg-orange-50" },
    { label: "Purchased", value: data.funnel.ordersPlaced, icon: IndianRupee, color: "text-green-600 bg-green-50" },
  ];

  const cartToCheckout = data.funnel.addedToCart > 0
    ? ((data.funnel.checkoutStarted / data.funnel.addedToCart) * 100).toFixed(1) : "0.0";
  const checkoutToOrder = data.funnel.checkoutStarted > 0
    ? ((data.funnel.ordersPlaced / data.funnel.checkoutStarted) * 100).toFixed(1) : "0.0";
  const overallConversion = data.funnel.visitors > 0
    ? ((data.funnel.ordersPlaced / data.funnel.visitors) * 100).toFixed(1) : "0.0";

  // ── Derived chart data ──
  const salesTrend = data.salesByDay30.map((d) => ({
    label: new Date(d._id).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    value: d.total,
  }));
  const weekdayItems = data.ordersByWeekday.map((w) => ({
    label: FULL_DAY[w.label] || w.label,
    value: w.count,
    valueLabel: `${w.count}`,
    sub: formatPrice(w.revenue),
  }));
  const peakDay = [...data.ordersByWeekday].sort((a, b) => b.count - a.count)[0];
  const hourData = data.ordersByHour.map((h) => ({ label: `${h.hour}`, value: h.count, full: hourLabel(h.hour) }));
  const peakHour = [...data.ordersByHour].sort((a, b) => b.count - a.count)[0];
  const districtItems = data.byDistrict.map((d) => ({
    label: d._id || "Unknown", value: d.count, valueLabel: `${d.count}`, sub: formatPrice(d.revenue),
  }));
  const stateItems = data.byState.map((s) => ({
    label: s._id || "Unknown", value: s.count, valueLabel: `${s.count}`, sub: formatPrice(s.revenue),
  }));
  const statusSegments = [...data.byStatus]
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((s) => ({ label: s._id || "unknown", value: s.count, color: STATUS_COLOR[s._id] || "#a1a1aa" }));
  const totalStatus = statusSegments.reduce((n, s) => n + s.value, 0);
  const paymentSegments = [
    { label: "COD", value: data.payment.cod.count, color: "#10b981" },
    { label: "Prepaid", value: data.payment.prepaid.count, color: "#3b82f6" },
  ].filter((s) => s.value > 0);
  const totalPayments = data.payment.cod.count + data.payment.prepaid.count;
  const unitsSoldToday = data.itemsSoldToday.reduce((n, it) => n + it.units, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Analytics</h1>
        <p className="text-sm text-zinc-500">Track your store performance and visitor behavior</p>
      </div>

      {/* Live bar */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-5 py-3 flex items-center gap-3">
        <Activity size={16} className="text-emerald-600" />
        <span className="text-sm font-medium text-emerald-800">
          {data.liveVisitors} visitor{data.liveVisitors !== 1 ? "s" : ""} online right now
        </span>
      </div>

      {/* Sales Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Today", total: data.sales.today.total, count: data.sales.today.count },
          { label: "This Week", total: data.sales.week.total, count: data.sales.week.count },
          { label: "This Month", total: data.sales.month.total, count: data.sales.month.count },
        ].map((period) => (
          <div key={period.label} className="bg-white rounded-xl border border-zinc-200 p-5">
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">{period.label}</p>
            <p className="text-2xl font-bold text-zinc-900 mt-2">{formatPrice(period.total || 0)}</p>
            <p className="text-xs text-zinc-500 mt-1">{period.count || 0} orders</p>
          </div>
        ))}
      </div>

      {/* Conversion Funnel */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-semibold text-zinc-900">Conversion Funnel (Last 30 Days)</h3>
          <span className="text-sm font-medium text-zinc-500">Overall: {overallConversion}%</span>
        </div>

        {/* Funnel Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
          {funnelSteps.map((step, i) => (
            <div key={step.label} className="text-center relative">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center mx-auto mb-2 ${step.color}`}>
                <step.icon size={18} />
              </div>
              <p className="text-lg font-bold text-zinc-900">{step.value}</p>
              <p className="text-xs text-zinc-500 mt-0.5">{step.label}</p>
              {i > 0 && data.funnel.visitors > 0 && (
                <p className="text-xs text-zinc-400 mt-1">
                  {((step.value / data.funnel.visitors) * 100).toFixed(1)}%
                </p>
              )}
              {i < funnelSteps.length - 1 && (
                <div className="absolute top-5 -right-2 text-zinc-300 hidden sm:block">→</div>
              )}
            </div>
          ))}
        </div>

        {/* Funnel Bars */}
        <div className="space-y-2">
          {funnelSteps.map((step) => {
            const max = data.funnel.visitors || 1;
            const pct = Math.max((step.value / max) * 100, 1);
            return (
              <div key={step.label} className="flex items-center gap-3">
                <span className="text-xs text-zinc-500 w-28 shrink-0 text-right">{step.label}</span>
                <div className="flex-1 h-5 bg-zinc-100 rounded overflow-hidden">
                  <div
                    className="h-full bg-zinc-800 rounded transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-zinc-700 w-12">{step.value}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Conversion Rates */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <div className="flex items-center gap-2 mb-2">
            <ArrowUpRight size={14} className="text-green-500" />
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Cart → Checkout</p>
          </div>
          <p className="text-2xl font-bold text-zinc-900">{cartToCheckout}%</p>
          <p className="text-xs text-zinc-500 mt-1">of users who added to cart started checkout</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={14} className="text-blue-500" />
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Checkout → Purchase</p>
          </div>
          <p className="text-2xl font-bold text-zinc-900">{checkoutToOrder}%</p>
          <p className="text-xs text-zinc-500 mt-1">of checkouts resulted in a purchase</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 size={14} className="text-purple-500" />
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Overall Conversion</p>
          </div>
          <p className="text-2xl font-bold text-zinc-900">{overallConversion}%</p>
          <p className="text-xs text-zinc-500 mt-1">visitors who made a purchase</p>
        </div>
      </div>

      {/* Sales trend (30 days) */}
      <Card title="Sales Trend" subtitle="Revenue per day · last 30 days">
        <AreaLine points={salesTrend} formatValue={formatPrice} />
      </Card>

      {/* Items sold today */}
      <Card
        title="Items Sold Today"
        subtitle={`${unitsSoldToday} unit${unitsSoldToday === 1 ? "" : "s"} across ${data.itemsSoldToday.length} product${data.itemsSoldToday.length === 1 ? "" : "s"}`}
        right={<Boxes size={18} className="text-amber-500" />}
      >
        {data.itemsSoldToday.length === 0 ? (
          <p className="text-sm text-zinc-400">No items sold yet today.</p>
        ) : (
          <div className="divide-y divide-zinc-100 -my-1">
            {data.itemsSoldToday.map((it, i) => (
              <div key={it._id || i} className="flex items-center gap-3 py-2">
                <span className="text-xs text-zinc-400 w-5 shrink-0">{i + 1}.</span>
                <div className="w-9 h-9 rounded-lg bg-zinc-100 overflow-hidden shrink-0">
                  {it.image ? <img src={it.image} alt="" className="w-full h-full object-cover" /> : null}
                </div>
                <p className="text-sm font-medium text-zinc-800 truncate flex-1 min-w-0">{it.name}</p>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-zinc-900">{it.units} <span className="text-xs font-normal text-zinc-400">sold</span></p>
                  <p className="text-xs text-zinc-500">{formatPrice(it.revenue)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* When customers order */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Orders by Day of Week"
          subtitle="Last 90 days"
          right={peakDay && peakDay.count > 0 ? <span className="text-xs font-medium text-emerald-600 flex items-center gap-1"><CalendarDays size={13} /> {FULL_DAY[peakDay.label]}</span> : undefined}
        >
          <HBarList items={weekdayItems} color="bg-violet-500" />
        </Card>
        <Card
          title="Orders by Time of Day"
          subtitle="Last 90 days · IST"
          right={peakHour && peakHour.count > 0 ? <span className="text-xs font-medium text-amber-600 flex items-center gap-1"><Clock size={13} /> {hourLabel(peakHour.hour)}</span> : undefined}
        >
          <VBars data={hourData} />
        </Card>
      </div>

      {/* Day × hour heatmap */}
      <Card title="Order Heatmap" subtitle="When orders happen, by weekday and hour (last 90 days)">
        <Heatmap rows={data.heatmap} />
      </Card>

      {/* Where customers are */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Top Districts" subtitle="Orders by delivery district · last 90 days" right={<MapPin size={18} className="text-blue-500" />}>
          <HBarList items={districtItems} color="bg-blue-500" />
        </Card>
        <Card title="Top States" subtitle="Orders by delivery state · last 90 days">
          <HBarList items={stateItems} color="bg-teal-500" />
        </Card>
      </div>

      {/* Status + Payment + Top products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Order Status" subtitle="All orders">
          {statusSegments.length > 0
            ? <Donut segments={statusSegments} centerLabel={`${totalStatus}`} centerSub="total orders" />
            : <p className="text-sm text-zinc-400">No orders yet</p>}
        </Card>
        <Card title="Payment Split" subtitle="COD vs Prepaid · last 90 days" right={<CreditCard size={18} className="text-zinc-400" />}>
          {paymentSegments.length > 0
            ? <Donut segments={paymentSegments} centerLabel={`${totalPayments}`} centerSub="orders" />
            : <p className="text-sm text-zinc-400">No orders yet</p>}
        </Card>
        <Card title="Top Products" subtitle="By revenue · last 30 days">
          <HBarList
            items={data.topProducts.map((p, i) => ({
              label: `${i + 1}. ${p.name}`,
              value: p.totalRevenue,
              valueLabel: formatPrice(p.totalRevenue),
              sub: `${p.totalSold} sold`,
            }))}
            color="bg-amber-500"
          />
        </Card>
      </div>

      {/* Extra Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <Users size={16} className="text-purple-500 mb-2" />
          <p className="text-lg font-bold text-zinc-900">{data.totalCustomers}</p>
          <p className="text-xs text-zinc-500">Total Customers</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <ShoppingBag size={16} className="text-red-400 mb-2" />
          <p className="text-lg font-bold text-zinc-900">{data.abandonedCarts}</p>
          <p className="text-xs text-zinc-500">Abandoned Carts (30d)</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <IndianRupee size={16} className="text-green-500 mb-2" />
          <p className="text-lg font-bold text-zinc-900">{formatPrice(data.aov || 0)}</p>
          <p className="text-xs text-zinc-500">Avg Order Value (30d)</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <Eye size={16} className="text-zinc-500 mb-2" />
          <p className="text-lg font-bold text-zinc-900">{data.funnel.visitors}</p>
          <p className="text-xs text-zinc-500">Visitors (30d)</p>
        </div>
      </div>

      {/* Meta Ads: CPM & CPP */}
      <MetaAdsSection formatPrice={formatPrice} />
    </div>
  );
}

/* ─────────────────────────── Meta Ads (CPM / CPP) ─────────────────────────── */

interface MetaAdsDay {
  date: string;
  spend: number;
  impressions: number;
  cpm: number;
  purchases: number;
  cpp: number | null;
}

function MetaAdsSection({ formatPrice }: { formatPrice: (n: number) => string }) {
  const [state, setState] = useState<"loading" | "unconfigured" | "error" | "ready">("loading");
  const [days, setDays] = useState<MetaAdsDay[]>([]);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetch("/api/admin/meta-ads?days=30")
      .then((r) => r.json())
      .then((d) => {
        if (d.configured === false) { setState("unconfigured"); return; }
        if (d.error) { setErrorMsg(d.error); setState("error"); return; }
        setDays(d.days || []);
        setState("ready");
      })
      .catch(() => setState("error"));
  }, []);

  if (state === "loading") {
    return (
      <Card title="Meta Ads Performance" subtitle="CPM & cost per purchase">
        <p className="text-sm text-zinc-400">Loading Meta Ads data…</p>
      </Card>
    );
  }

  if (state === "unconfigured") {
    return (
      <Card title="Meta Ads Performance" subtitle="CPM & cost per purchase" right={<Megaphone size={18} className="text-zinc-300" />}>
        <div className="flex items-start gap-3 rounded-lg bg-zinc-50 border border-zinc-200 p-4">
          <Megaphone size={18} className="text-zinc-400 shrink-0 mt-0.5" />
          <div className="text-sm text-zinc-600">
            <p className="font-medium text-zinc-800 mb-1">Not connected yet</p>
            <p className="mb-2">Add your Meta access token and Ad Account ID to see daily CPM and cost-per-purchase here.</p>
            <a
              href="https://developers.facebook.com/docs/marketing-api/insights"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium"
            >
              Marketing API docs <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </Card>
    );
  }

  if (state === "error") {
    return (
      <Card title="Meta Ads Performance" subtitle="CPM & cost per purchase">
        <div className="flex items-start gap-3 rounded-lg bg-red-50 border border-red-200 p-4">
          <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5" />
          <div className="text-sm text-red-700">
            <p className="font-medium mb-1">Couldn&apos;t load Meta Ads data</p>
            <p>{errorMsg || "Check your access token and ad account ID."}</p>
          </div>
        </div>
      </Card>
    );
  }

  const totalSpend = days.reduce((s, d) => s + d.spend, 0);
  const totalImpressions = days.reduce((s, d) => s + d.impressions, 0);
  const totalPurchases = days.reduce((s, d) => s + d.purchases, 0);
  const blendedCpm = totalImpressions > 0 ? (totalSpend / totalImpressions) * 1000 : 0;
  const blendedCpp = totalPurchases > 0 ? totalSpend / totalPurchases : 0;

  const cpmPoints = days.map((d) => ({
    label: new Date(d.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    value: d.cpm,
  }));
  const cppPoints = days.filter((d) => d.cpp !== null).map((d) => ({
    label: new Date(d.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    value: d.cpp as number,
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Megaphone size={16} className="text-blue-500" />
        <h2 className="text-lg font-semibold text-zinc-900">Meta Ads Performance</h2>
        <span className="text-xs text-zinc-400">Last 30 days</span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Total Spend</p>
          <p className="text-lg font-bold text-zinc-900 mt-1">{formatPrice(totalSpend)}</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Avg CPM</p>
          <p className="text-lg font-bold text-zinc-900 mt-1">{formatPrice(blendedCpm)}</p>
          <p className="text-[11px] text-zinc-400">per 1,000 impressions</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Avg Cost / Purchase</p>
          <p className="text-lg font-bold text-zinc-900 mt-1">{totalPurchases > 0 ? formatPrice(blendedCpp) : "—"}</p>
          <p className="text-[11px] text-zinc-400">{totalPurchases} attributed purchase{totalPurchases === 1 ? "" : "s"}</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Impressions</p>
          <p className="text-lg font-bold text-zinc-900 mt-1">{totalImpressions.toLocaleString("en-IN")}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="CPM per Day" subtitle="Cost per 1,000 impressions">
          <AreaLine points={cpmPoints} formatValue={formatPrice} />
        </Card>
        <Card title="Cost per Purchase" subtitle="Meta-attributed, per day">
          {cppPoints.length > 0
            ? <AreaLine points={cppPoints} formatValue={formatPrice} />
            : <p className="text-sm text-zinc-400">No purchases attributed by Meta in this period.</p>}
        </Card>
      </div>
    </div>
  );
}
