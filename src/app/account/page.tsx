"use client";

import React, { useState } from "react";
import { User, Package, Search, Truck, LogOut, Clock } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

interface OrderItem {
  name: string;
  price: number;
  quantity: number;
  image: string;
  selectedColor?: string;
  selectedSize?: string;
}

interface Order {
  _id: string;
  orderNumber: string;
  items: OrderItem[];
  total: number;
  status: string;
  trackingId?: string;
  trackingUrl?: string;
  courierName?: string;
  createdAt: string;
  customer: { firstName: string; lastName: string; email: string; phone?: string };
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  processing: "bg-blue-100 text-blue-700",
  shipped: "bg-purple-100 text-purple-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function AccountPage() {
  const { formatPrice } = useSettings();
  const [phone, setPhone] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loggedInPhone, setLoggedInPhone] = useState("");

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || !orderNumber.trim()) return;
    setLoading(true);
    setError("");
    try {
      // Order number is required alongside the phone: a mobile number on its own
      // isn't a credential, and these records carry full names and home addresses.
      const res = await fetch(
        `/api/account/orders?phone=${encodeURIComponent(phone.trim())}&orderNumber=${encodeURIComponent(orderNumber.trim())}`
      );
      const data = await res.json();
      if (Array.isArray(data)) {
        setOrders(data);
        setLoggedInPhone(phone.trim());
        if (data.length === 0) setError("No orders found for this number.");
      } else {
        setError(data?.error || "Something went wrong. Please try again.");
      }
    } catch {
      setError("Failed to fetch orders. Please try again.");
    }
    setLoading(false);
  };

  const handleLogout = () => {
    setOrders(null);
    setLoggedInPhone("");
    setPhone("");
    setOrderNumber("");
    setError("");
  };

  // Not logged in — show phone lookup
  if (!loggedInPhone) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <User size={28} className="text-zinc-500" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-900">My Orders</h1>
          <p className="text-zinc-500 mt-1 text-sm">Enter the mobile number you used at checkout to view your orders.</p>
        </div>

        <form onSubmit={handleLookup} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Mobile Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              required
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Order Number</label>
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="e.g. VX-ABC12XYZ"
              className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm uppercase focus:outline-none focus:ring-2 focus:ring-zinc-900"
              required
            />
            <p className="text-xs text-zinc-400 mt-1">
              From your order confirmation. We ask for this so nobody else can view your address and order history.
            </p>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-zinc-900 text-white font-semibold rounded-lg flex items-center justify-center gap-2 hover:bg-zinc-800 transition-colors disabled:opacity-50"
          >
            <Search size={16} /> {loading ? "Looking up..." : "View My Orders"}
          </button>
        </form>
      </div>
    );
  }

  // Logged in — show order history
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">My Orders</h1>
          <p className="text-sm text-zinc-500 mt-1">{loggedInPhone}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 px-3 py-2 text-sm text-zinc-500 hover:text-zinc-900 border border-zinc-200 rounded-lg"
        >
          <LogOut size={14} /> Sign Out
        </button>
      </div>

      {orders && orders.length === 0 && (
        <div className="text-center py-16">
          <Package size={48} className="mx-auto text-zinc-300 mb-4" />
          <p className="text-zinc-500">No orders found for this number.</p>
        </div>
      )}

      <div className="space-y-4">
        {orders?.map((order) => (
          <div key={order._id} className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            {/* Order header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-zinc-50 border-b border-zinc-200">
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-xs text-zinc-500">Order</p>
                  <p className="text-sm font-bold text-zinc-900">#{order.orderNumber}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Date</p>
                  <p className="text-sm font-medium text-zinc-700">
                    {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Total</p>
                  <p className="text-sm font-bold text-zinc-900">{formatPrice(order.total)}</p>
                </div>
              </div>
              <span className={`px-2.5 py-1 text-xs font-semibold rounded-full capitalize ${statusColors[order.status] || "bg-zinc-100 text-zinc-600"}`}>
                {order.status}
              </span>
            </div>

            {/* Items */}
            <div className="px-5 py-4 space-y-3">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  {item.image && (
                    <img src={item.image} alt={item.name} className="w-12 h-12 object-cover rounded-lg border border-zinc-200" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">{item.name}</p>
                    <p className="text-xs text-zinc-500">
                      Qty: {item.quantity}
                      {item.selectedColor && ` · ${item.selectedColor}`}
                      {item.selectedSize && ` · ${item.selectedSize}`}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-zinc-900">{formatPrice(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>

            {/* Tracking */}
            {(order.trackingId || order.status === "shipped") && (
              <div className="px-5 py-3 bg-blue-50 border-t border-blue-100 flex items-center gap-3">
                <Truck size={16} className="text-blue-600 shrink-0" />
                <div className="flex-1 min-w-0">
                  {order.trackingId ? (
                    <p className="text-sm text-blue-800">
                      <span className="font-medium">Tracking ID:</span> {order.trackingId}
                      {order.courierName && ` (${order.courierName})`}
                    </p>
                  ) : (
                    <p className="text-sm text-blue-700 flex items-center gap-1">
                      <Clock size={12} /> Tracking details will be updated soon
                    </p>
                  )}
                </div>
                {order.trackingUrl && (
                  <a
                    href={order.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap"
                  >
                    Track →
                  </a>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
