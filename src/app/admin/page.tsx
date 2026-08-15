"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  IndianRupee, Package, ShoppingCart, Clock, AlertCircle,
  TrendingUp, Users, Eye, ShoppingBag, ArrowUpRight, ArrowDownRight,
  Activity, AlertTriangle,
} from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { useIsOwner } from "./role-context";

interface Stats {
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  recentOrders: Array<{
    _id: string;
    orderNumber: string;
    total: number;
    status: string;
    customer: { firstName: string; lastName: string; email: string };
    createdAt: string;
  }>;
}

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
    image: string;
    totalSold: number;
    totalRevenue: number;
  }>;
  liveVisitors: number;
  recentActivity: Array<{
    _id: string;
    sessionId: string;
    type: string;
    productName?: string;
    page?: string;
    createdAt: string;
  }>;
  totalCustomers: number;
  abandonedCarts: number;
}

const activityIcons: Record<string, { icon: typeof Eye; color: string; label: string }> = {
  page_view: { icon: Eye, color: "text-zinc-500", label: "viewed a page" },
  product_view: { icon: Package, color: "text-blue-500", label: "viewed" },
  add_to_cart: { icon: ShoppingBag, color: "text-green-500", label: "added to cart" },
  remove_from_cart: { icon: ShoppingCart, color: "text-red-400", label: "removed from cart" },
  checkout_started: { icon: ShoppingCart, color: "text-amber-500", label: "started checkout" },
  order_placed: { icon: IndianRupee, color: "text-green-600", label: "placed an order" },
};

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function AdminDashboard() {
  const { formatPrice } = useSettings();
  const isOwner = useIsOwner();
  const [stats, setStats] = useState<Stats | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      fetch("/api/admin/stats").then((r) => r.json()),
      fetch("/api/admin/analytics").then((r) => r.json()),
    ])
      .then(([s, a]) => {
        if (s.error) throw new Error(s.error);
        setStats(s);
        setAnalytics(a.error ? null : a);
      })
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    // Workers don't have access to income/analytics — skip the owner-only fetches.
    // (The worker home renders before the loading gate, so no state change is needed here.)
    if (!isOwner) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional data fetch on mount + polling
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [isOwner]);

  // Worker home: fulfillment-focused, no income figures.
  if (!isOwner) {
    const links = [
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart, desc: "Process and ship orders" },
      { href: "/admin/products", label: "Products", icon: Package, desc: "Manage stock and details" },
      { href: "/admin/whatsapp-export", label: "WA Export", icon: Package, desc: "Generate shipping labels" },
      { href: "/admin/abandoned", label: "Abandoned", icon: Clock, desc: "Follow up on carts" },
    ];
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Home</h1>
          <p className="text-sm text-zinc-500">Welcome back. Here are your tasks.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="bg-white rounded-xl border border-zinc-200 p-5 hover:border-zinc-400 transition-colors flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-zinc-900 text-white flex items-center justify-center shrink-0">
                <l.icon size={18} />
              </div>
              <div>
                <p className="font-semibold text-zinc-900">{l.label}</p>
                <p className="text-sm text-zinc-500">{l.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-zinc-500">Loading dashboard...</div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="max-w-lg mx-auto py-20 text-center">
        <AlertCircle size={48} className="text-amber-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-zinc-900 mb-2">Cannot connect to database</h2>
        <p className="text-sm text-zinc-500 mb-6">
          Make sure MongoDB is running at the URI specified in <code className="bg-zinc-100 px-1 rounded">.env.local</code>
        </p>
      </div>
    );
  }

  const conversionRate = analytics && analytics.funnel.visitors > 0
    ? ((analytics.funnel.ordersPlaced / analytics.funnel.visitors) * 100).toFixed(1)
    : "0.0";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Home</h1>
          <p className="text-sm text-zinc-500">Welcome back. Here&apos;s what&apos;s happening with your store.</p>
        </div>
      </div>

      {/* Live Visitors Bar */}
      {analytics && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-5 py-3 flex items-center gap-3">
          <div className="relative">
            <Activity size={16} className="text-emerald-600" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          </div>
          <span className="text-sm font-medium text-emerald-800">
            {analytics.liveVisitors} visitor{analytics.liveVisitors !== 1 ? "s" : ""} online now
          </span>
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Today&apos;s Sales</p>
            <IndianRupee size={16} className="text-green-500" />
          </div>
          <p className="text-2xl font-bold text-zinc-900">
            {formatPrice(analytics?.sales.today.total || 0)}
          </p>
          <p className="text-xs text-zinc-500 mt-1">{analytics?.sales.today.count || 0} orders</p>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Total Revenue</p>
            <TrendingUp size={16} className="text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-zinc-900">{formatPrice(stats.totalRevenue)}</p>
          <p className="text-xs text-zinc-500 mt-1">{stats.totalOrders} total orders</p>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Conversion Rate</p>
            <ArrowUpRight size={16} className="text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-zinc-900">{conversionRate}%</p>
          <p className="text-xs text-zinc-500 mt-1">Last 30 days</p>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Customers</p>
            <Users size={16} className="text-purple-500" />
          </div>
          <p className="text-2xl font-bold text-zinc-900">{analytics?.totalCustomers || 0}</p>
          <p className="text-xs text-zinc-500 mt-1">{analytics?.abandonedCarts || 0} abandoned carts</p>
        </div>
      </div>

      {/* Conversion Funnel + Sales Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Conversion Funnel */}
        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <h3 className="font-semibold text-zinc-900 mb-4">Conversion Funnel (30 days)</h3>
          {analytics ? (
            <div className="space-y-3">
              {[
                { label: "Visitors", value: analytics.funnel.visitors, color: "bg-zinc-200" },
                { label: "Viewed Products", value: analytics.funnel.productViews, color: "bg-blue-200" },
                { label: "Added to Cart", value: analytics.funnel.addedToCart, color: "bg-amber-200" },
                { label: "Checkout Started", value: analytics.funnel.checkoutStarted, color: "bg-orange-200" },
                { label: "Purchased", value: analytics.funnel.ordersPlaced, color: "bg-green-300" },
              ].map((step, i) => {
                const max = analytics.funnel.visitors || 1;
                const pct = Math.max(((step.value / max) * 100), 2);
                return (
                  <div key={step.label}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-zinc-600">{step.label}</span>
                      <span className="font-medium text-zinc-900">{step.value}</span>
                    </div>
                    <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${step.color}`} style={{ width: `${pct}%` }} />
                    </div>
                    {i > 0 && step.value > 0 && analytics.funnel.visitors > 0 && (
                      <p className="text-xs text-zinc-400 mt-0.5">
                        {((step.value / analytics.funnel.visitors) * 100).toFixed(1)}% of visitors
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-zinc-400">No data yet</p>
          )}
        </div>

        {/* Sales last 7 days */}
        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <h3 className="font-semibold text-zinc-900 mb-4">Sales (Last 7 Days)</h3>
          {analytics && analytics.salesByDay.length > 0 ? (
            <div className="space-y-2">
              {analytics.salesByDay.map((day) => {
                const maxVal = Math.max(...analytics.salesByDay.map((d) => d.total), 1);
                const pct = (day.total / maxVal) * 100;
                return (
                  <div key={day._id} className="flex items-center gap-3">
                    <span className="text-xs text-zinc-500 w-20 shrink-0">
                      {new Date(day._id).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                    </span>
                    <div className="flex-1 h-6 bg-zinc-100 rounded-full overflow-hidden relative">
                      <div className="h-full bg-zinc-800 rounded-full" style={{ width: `${Math.max(pct, 2)}%` }} />
                    </div>
                    <span className="text-xs font-medium text-zinc-700 w-16 text-right">{formatPrice(day.total)}</span>
                  </div>
                );
              })}
              <div className="pt-2 border-t mt-2 flex justify-between text-sm">
                <span className="text-zinc-500">Week total</span>
                <span className="font-semibold">{formatPrice(analytics.sales.week.total || 0)} ({analytics.sales.week.count || 0} orders)</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-zinc-400">No sales data yet. Sales will appear here as orders come in.</p>
          )}
        </div>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/admin/products" className="bg-white rounded-xl border border-zinc-200 p-4 hover:border-zinc-300 transition-colors">
          <Package size={18} className="text-zinc-500 mb-2" />
          <p className="text-lg font-bold text-zinc-900">{stats.totalProducts}</p>
          <p className="text-xs text-zinc-500">Active Products</p>
        </Link>
        <Link href="/admin/orders" className="bg-white rounded-xl border border-zinc-200 p-4 hover:border-zinc-300 transition-colors">
          <Clock size={18} className="text-amber-500 mb-2" />
          <p className="text-lg font-bold text-zinc-900">{stats.pendingOrders}</p>
          <p className="text-xs text-zinc-500">Pending Orders</p>
        </Link>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <AlertTriangle size={18} className="text-red-400 mb-2" />
          <p className="text-lg font-bold text-zinc-900">{analytics?.abandonedCarts || 0}</p>
          <p className="text-xs text-zinc-500">Abandoned Carts</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <ArrowDownRight size={18} className="text-zinc-400 mb-2" />
          <p className="text-lg font-bold text-zinc-900">
            {formatPrice(analytics && analytics.sales.month.count ? analytics.sales.month.total / analytics.sales.month.count : 0)}
          </p>
          <p className="text-xs text-zinc-500">Avg Order Value</p>
        </div>
      </div>

      {/* Recent Activity + Top Products + Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Activity */}
        <div className="bg-white rounded-xl border border-zinc-200">
          <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
            <h3 className="font-semibold text-zinc-900">Live Activity</h3>
            <span className="flex items-center gap-1 text-xs text-emerald-600">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /> Live
            </span>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-zinc-50">
            {analytics && analytics.recentActivity.length > 0 ? (
              analytics.recentActivity.map((event) => {
                const config = activityIcons[event.type] || activityIcons.page_view;
                const Icon = config.icon;
                return (
                  <div key={event._id} className="px-5 py-3 flex items-start gap-3">
                    <Icon size={14} className={`mt-0.5 shrink-0 ${config.color}`} />
                    <div className="min-w-0">
                      <p className="text-xs text-zinc-700">
                        <span className="font-medium">Visitor</span> {config.label}
                        {event.productName && <span className="font-medium"> {event.productName}</span>}
                        {!event.productName && event.page && <span className="text-zinc-400"> {event.page}</span>}
                      </p>
                      <p className="text-xs text-zinc-400">{timeAgo(event.createdAt)}</p>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-zinc-400 text-center py-8">No activity yet</p>
            )}
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-white rounded-xl border border-zinc-200">
          <div className="px-5 py-4 border-b border-zinc-200">
            <h3 className="font-semibold text-zinc-900">Top Products</h3>
          </div>
          {analytics && analytics.topProducts.length > 0 ? (
            <div className="divide-y divide-zinc-50">
              {analytics.topProducts.map((p, i) => (
                <div key={p._id} className="px-5 py-3 flex items-center gap-3">
                  <span className="text-xs text-zinc-400 w-4">{i + 1}.</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-zinc-900 truncate">{p.name}</p>
                    <p className="text-xs text-zinc-500">{p.totalSold} sold</p>
                  </div>
                  <p className="text-sm font-medium text-zinc-900">{formatPrice(p.totalRevenue)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-400 text-center py-8">No sales data yet</p>
          )}
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-xl border border-zinc-200">
          <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
            <h3 className="font-semibold text-zinc-900">Recent Orders</h3>
            <Link href="/admin/orders" className="text-xs text-blue-600 hover:underline">View all</Link>
          </div>
          {stats.recentOrders.length > 0 ? (
            <div className="divide-y divide-zinc-50">
              {stats.recentOrders.map((order) => (
                <div key={order._id} className="px-5 py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">{order.orderNumber}</p>
                    <p className="text-xs text-zinc-500 truncate">{order.customer.firstName} {order.customer.lastName}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-medium">{formatPrice(order.total)}</p>
                    <span
                      className={`inline-block px-1.5 py-0.5 text-xs font-medium rounded ${
                        order.status === "delivered" ? "bg-green-100 text-green-700"
                          : order.status === "shipped" ? "bg-blue-100 text-blue-700"
                          : order.status === "cancelled" ? "bg-red-100 text-red-700"
                          : order.status === "no response" ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-400 text-center py-8">No orders yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
