"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, Package, Truck, CheckCircle, Clock, XCircle, MapPin, Phone, ChevronRight, ExternalLink, Pencil, Save, X } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  selectedColor?: string;
  selectedSize?: string;
}

interface StatusEntry {
  status: string;
  timestamp: string;
  note?: string;
}

interface Order {
  _id: string;
  orderNumber: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  status: string;
  customer: { firstName: string; lastName: string };
  shippingAddress: {
    address: string;
    apartment?: string;
    city: string;
    state: string;
    zip: string;
  };
  trackingId?: string;
  trackingUrl?: string;
  courierName?: string;
  statusHistory?: StatusEntry[];
  paymentMethod?: string;
  createdAt: string;
}

const statusConfig: Record<string, { color: string; bg: string; icon: typeof Clock; label: string }> = {
  pending: { color: "text-amber-600", bg: "bg-amber-50 border-amber-200", icon: Clock, label: "Order Placed" },
  processing: { color: "text-blue-600", bg: "bg-blue-50 border-blue-200", icon: Package, label: "Processing" },
  shipped: { color: "text-indigo-600", bg: "bg-indigo-50 border-indigo-200", icon: Truck, label: "Shipped" },
  delivered: { color: "text-green-600", bg: "bg-green-50 border-green-200", icon: CheckCircle, label: "Delivered" },
  cancelled: { color: "text-red-600", bg: "bg-red-50 border-red-200", icon: XCircle, label: "Cancelled" },
};

const statusOrder = ["pending", "processing", "shipped", "delivered"];

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function formatTime(d: string) {
  return new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export default function TrackOrderPage() {
  const { formatPrice } = useSettings();
  const [phone, setPhone] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [editingAddress, setEditingAddress] = useState(false);
  const [editAddress, setEditAddress] = useState("");
  const [editZip, setEditZip] = useState("");
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressMsg, setAddressMsg] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setLoading(true);
    setError("");
    setSearched(true);
    setSelectedOrder(null);

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim(), orderNumber: orderNumber.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No orders found");
        setOrders([]);
      } else {
        setOrders(data);
        if (data.length === 1) setSelectedOrder(data[0]);
      }
    } catch {
      setError("Something went wrong. Please try again.");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      {/* Header */}
      <div className="bg-white border-b border-zinc-200">
        <div className="max-w-3xl mx-auto px-4 py-8 text-center">
          <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Package size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-900">Track Your Order</h1>
          <p className="text-zinc-500 mt-1">Enter your phone number to view your orders</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Search Form */}
        <form onSubmit={handleSearch} className="bg-white rounded-xl border border-zinc-200 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label className="block text-xs font-medium text-zinc-600 mb-1.5">Phone Number</label>
              <div className="relative">
                <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter your phone number"
                  className="w-full pl-10 pr-4 py-2.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  required
                />
              </div>
            </div>
            <div className="sm:w-48">
              <label className="block text-xs font-medium text-zinc-600 mb-1.5">Order Number (optional)</label>
              <input
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="e.g. VX-ABC123"
                className="w-full px-4 py-2.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
            <div className="sm:self-end">
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto px-6 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                <Search size={16} /> {loading ? "Searching..." : "Track"}
              </button>
            </div>
          </div>
        </form>

        {/* Error */}
        {error && (
          <div className="mt-6 text-center py-12">
            <Package size={48} className="text-zinc-300 mx-auto mb-4" />
            <p className="text-zinc-500">{error}</p>
            <p className="text-sm text-zinc-400 mt-1">Make sure you entered the correct phone number used during checkout.</p>
          </div>
        )}

        {/* Order List */}
        {!selectedOrder && orders.length > 1 && (
          <div className="mt-6 space-y-3">
            <h2 className="text-sm font-medium text-zinc-500">Found {orders.length} orders</h2>
            {orders.map((order) => {
              const config = statusConfig[order.status] || statusConfig.pending;
              const StatusIcon = config.icon;
              return (
                <button
                  key={order._id}
                  onClick={() => setSelectedOrder(order)}
                  className="w-full bg-white rounded-xl border border-zinc-200 p-4 hover:border-zinc-400 transition-colors text-left flex items-center gap-4"
                >
                  <div className={`w-10 h-10 rounded-full ${config.bg} border flex items-center justify-center shrink-0`}>
                    <StatusIcon size={18} className={config.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-zinc-900">{order.orderNumber}</span>
                      <span className={`text-xs font-medium ${config.color}`}>{config.label}</span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {order.items.length} item{order.items.length > 1 ? "s" : ""} · {formatPrice(order.total)} · {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <ChevronRight size={18} className="text-zinc-400 shrink-0" />
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Order Detail */}
        {selectedOrder && (
          <div className="mt-6 space-y-4">
            {orders.length > 1 && (
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-sm text-zinc-500 hover:text-zinc-900 flex items-center gap-1"
              >
                ← Back to all orders
              </button>
            )}

            {/* Status + Order Number */}
            <div className="bg-white rounded-xl border border-zinc-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs text-zinc-500">Order Number</p>
                  <p className="text-lg font-bold text-zinc-900">{selectedOrder.orderNumber}</p>
                </div>
                {(() => {
                  const config = statusConfig[selectedOrder.status] || statusConfig.pending;
                  const StatusIcon = config.icon;
                  return (
                    <div className={`px-3 py-1.5 rounded-full border ${config.bg} flex items-center gap-1.5`}>
                      <StatusIcon size={14} className={config.color} />
                      <span className={`text-xs font-semibold ${config.color}`}>{config.label}</span>
                    </div>
                  );
                })()}
              </div>

              {/* Progress Bar */}
              {selectedOrder.status !== "cancelled" && (
                <div className="mb-6">
                  <div className="flex justify-between mb-2">
                    {statusOrder.map((s) => {
                      const config = statusConfig[s];
                      const Icon = config.icon;
                      const currentIdx = statusOrder.indexOf(selectedOrder.status);
                      const thisIdx = statusOrder.indexOf(s);
                      const isActive = thisIdx <= currentIdx;
                      return (
                        <div key={s} className="flex flex-col items-center text-center flex-1">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              isActive ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-400"
                            }`}
                          >
                            <Icon size={14} />
                          </div>
                          <span className={`text-xs mt-1 ${isActive ? "text-zinc-900 font-medium" : "text-zinc-400"}`}>
                            {config.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="relative h-1 bg-zinc-100 rounded-full mx-4">
                    <div
                      className="absolute h-1 bg-zinc-900 rounded-full transition-all duration-500"
                      style={{
                        width: `${(statusOrder.indexOf(selectedOrder.status) / (statusOrder.length - 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Tracking Info */}
              {(selectedOrder.courierName || selectedOrder.trackingId) && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4 space-y-3">
                  <p className="text-xs font-medium text-blue-700">Shipping via</p>
                  <div className="flex items-center justify-between">
                    <div>
                      {selectedOrder.courierName && (
                        <p className="text-base font-bold text-blue-900">{selectedOrder.courierName}</p>
                      )}
                      {selectedOrder.trackingId && (
                        <p className="text-sm text-blue-700 mt-0.5">Tracking ID: <span className="font-medium">{selectedOrder.trackingId}</span></p>
                      )}
                    </div>
                    {selectedOrder.trackingUrl && (
                      <a
                        href={selectedOrder.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <Truck size={14} /> Track Shipment
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Status Timeline */}
              {selectedOrder.statusHistory && selectedOrder.statusHistory.length > 0 && (
                <div className="border-t border-zinc-100 pt-4">
                  <p className="text-xs font-medium text-zinc-500 mb-3">Order Timeline</p>
                  <div className="space-y-3">
                    {[...selectedOrder.statusHistory].reverse().map((entry, i) => {
                      const config = statusConfig[entry.status] || statusConfig.pending;
                      return (
                        <div key={i} className="flex items-start gap-3">
                          <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${i === 0 ? "bg-zinc-900" : "bg-zinc-300"}`} />
                          <div>
                            <p className={`text-sm ${i === 0 ? "font-medium text-zinc-900" : "text-zinc-600"}`}>
                              {entry.note || config.label}
                            </p>
                            <p className="text-xs text-zinc-400">
                              {formatDate(entry.timestamp)} at {formatTime(entry.timestamp)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Items */}
            <div className="bg-white rounded-xl border border-zinc-200 p-6">
              <h3 className="text-sm font-semibold text-zinc-900 mb-4">Items Ordered</h3>
              <div className="space-y-3">
                {selectedOrder.items.map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-14 h-14 bg-zinc-100 rounded-lg overflow-hidden shrink-0">
                      {item.image ? (
                        <Image src={item.image} alt={item.name} width={56} height={56} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package size={20} className="text-zinc-400" />
                        </div>
                      )}
                    </div>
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
              <div className="border-t border-zinc-100 mt-4 pt-4 space-y-1">
                <div className="flex justify-between text-sm text-zinc-500">
                  <span>Subtotal</span>
                  <span>{formatPrice(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm text-zinc-500">
                  <span>Shipping</span>
                  <span>{selectedOrder.shipping === 0 ? "Free" : formatPrice(selectedOrder.shipping)}</span>
                </div>
                <div className="flex justify-between text-sm text-zinc-500">
                  <span>Tax</span>
                  <span>{formatPrice(selectedOrder.tax)}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-zinc-900 pt-2 border-t border-zinc-100">
                  <span>Total</span>
                  <span>{formatPrice(selectedOrder.total)}</span>
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="bg-white rounded-xl border border-zinc-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                  <MapPin size={14} /> Delivery Address
                </h3>
                {selectedOrder.status === "pending" && !editingAddress && (
                  <button
                    onClick={() => {
                      setEditAddress(selectedOrder.shippingAddress.address + (selectedOrder.shippingAddress.apartment ? `, ${selectedOrder.shippingAddress.apartment}` : ""));
                      setEditZip(selectedOrder.shippingAddress.zip);
                      setEditingAddress(true);
                      setAddressMsg("");
                    }}
                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
                  >
                    <Pencil size={12} /> Edit
                  </button>
                )}
              </div>
              {editingAddress ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Full Address</label>
                    <input
                      type="text"
                      value={editAddress}
                      onChange={(e) => setEditAddress(e.target.value)}
                      placeholder="House no, Street, Area, Landmark"
                      className="w-full px-3 py-2.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">PIN Code</label>
                    <input
                      type="text"
                      value={editZip}
                      onChange={(e) => setEditZip(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="6-digit PIN code"
                      className="w-full px-3 py-2.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                  {addressMsg && <p className={`text-xs ${addressMsg.includes("updated") ? "text-green-600" : "text-red-600"}`}>{addressMsg}</p>}
                  <div className="flex gap-2">
                    <button
                      disabled={addressSaving || !editAddress.trim() || !editZip.trim()}
                      onClick={async () => {
                        setAddressSaving(true);
                        setAddressMsg("");
                        try {
                          const res = await fetch("/api/orders/update-address", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              orderId: selectedOrder._id,
                              phone: phone.trim(),
                              shippingAddress: {
                                address: editAddress.trim(),
                                zip: editZip.trim(),
                                city: selectedOrder.shippingAddress.city,
                                state: selectedOrder.shippingAddress.state,
                              },
                            }),
                          });
                          const data = await res.json();
                          if (res.ok) {
                            setSelectedOrder({
                              ...selectedOrder,
                              shippingAddress: data.shippingAddress,
                            });
                            setOrders((prev) =>
                              prev.map((o) =>
                                o._id === selectedOrder._id ? { ...o, shippingAddress: data.shippingAddress } : o
                              )
                            );
                            setAddressMsg("Address updated successfully!");
                            setTimeout(() => setEditingAddress(false), 1200);
                          } else {
                            setAddressMsg(data.error || "Failed to update address");
                          }
                        } catch {
                          setAddressMsg("Something went wrong. Please try again.");
                        }
                        setAddressSaving(false);
                      }}
                      className="flex-1 py-2.5 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                    >
                      <Save size={14} /> {addressSaving ? "Saving..." : "Save Address"}
                    </button>
                    <button
                      onClick={() => { setEditingAddress(false); setAddressMsg(""); }}
                      className="px-4 py-2.5 text-sm font-medium text-zinc-600 border border-zinc-300 rounded-lg hover:bg-zinc-50 transition-colors flex items-center gap-1"
                    >
                      <X size={14} /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-zinc-600">
                  {selectedOrder.customer.firstName} {selectedOrder.customer.lastName}<br />
                  {selectedOrder.shippingAddress.address}
                  {selectedOrder.shippingAddress.apartment && `, ${selectedOrder.shippingAddress.apartment}`}<br />
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} {selectedOrder.shippingAddress.zip}
                </p>
              )}
            </div>

            {/* Cancel Order */}
            {["pending", "processing"].includes(selectedOrder.status) && (
              <div className="bg-white rounded-xl border border-zinc-200 p-6">
                <h3 className="text-sm font-semibold text-zinc-900 mb-2 flex items-center gap-2">
                  <XCircle size={14} /> Cancel Order
                </h3>
                <p className="text-xs text-zinc-500 mb-4">
                  You can cancel this order since it hasn&apos;t been shipped yet. Once cancelled, this cannot be undone.
                </p>
                <button
                  disabled={cancelling}
                  onClick={async () => {
                    if (!confirm("Are you sure you want to cancel this order?")) return;
                    setCancelling(true);
                    try {
                      const res = await fetch("/api/orders/cancel", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ orderId: selectedOrder._id, phone: phone.trim() }),
                      });
                      const data = await res.json();
                      if (res.ok) {
                        setSelectedOrder({ ...selectedOrder, status: "cancelled" });
                        setOrders((prev) => prev.map((o) => o._id === selectedOrder._id ? { ...o, status: "cancelled" } : o));
                      } else {
                        alert(data.error || "Failed to cancel order");
                      }
                    } catch {
                      alert("Something went wrong. Please try again.");
                    }
                    setCancelling(false);
                  }}
                  className="w-full py-2.5 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                >
                  <XCircle size={16} /> {cancelling ? "Cancelling..." : "Cancel This Order"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Empty state */}
        {searched && !loading && !error && orders.length === 0 && (
          <div className="mt-6 text-center py-12">
            <Package size={48} className="text-zinc-300 mx-auto mb-4" />
            <p className="text-zinc-500">No orders found</p>
          </div>
        )}
      </div>
    </div>
  );
}
