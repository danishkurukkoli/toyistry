"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { ShoppingCart, Mail, Phone, MapPin, Package, Copy, X, AlertTriangle, Trash2, Download, CheckCircle2, MessageCircle, Search } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

interface AbandonedCheckout {
  _id: string;
  sessionId: string;
  step: string;
  customer: {
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;
  };
  shippingAddress: {
    address: string;
    apartment?: string;
    city: string;
    district?: string;
    state: string;
    zip: string;
  };
  items: Array<{
    productId: string;
    name: string;
    price: number;
    quantity: number;
    image: string;
  }>;
  cartValue: number;
  updatedAt: string;
  createdAt: string;
}

const stepLabels: Record<string, { label: string; color: string }> = {
  info: { label: "Entered Info", color: "bg-amber-100 text-amber-700" },
  shipping: { label: "Chose Shipping", color: "bg-blue-100 text-blue-700" },
  payment: { label: "Reached Payment", color: "bg-red-100 text-red-700" },
};

// Store is India-only — always show IST regardless of the admin's own device timezone.
function formatIST(d: string) {
  return new Date(d).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }) + " IST";
}

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "yesterday";
  return `${days}d ago`;
}

export default function AbandonedCheckoutsPage() {
  const { formatPrice } = useSettings();
  const [checkouts, setCheckouts] = useState<AbandonedCheckout[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AbandonedCheckout | null>(null);
  const [copied, setCopied] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmModal, setConfirmModal] = useState<AbandonedCheckout | null>(null);
  const [confirmPayment, setConfirmPayment] = useState<"prepaid" | "cod">("cod");
  const [confirmAdvance, setConfirmAdvance] = useState("");
  const [confirmMerchantId, setConfirmMerchantId] = useState("");

  // Reconcile a PhonePe payment: paste the Merchant Reference ID, we verify it
  // with PhonePe directly and match its embedded click-timestamp against
  // abandoned-checkout records to find who paid.
  const [reconcileInput, setReconcileInput] = useState("");
  const [reconcileLoading, setReconcileLoading] = useState(false);
  const [reconcileError, setReconcileError] = useState("");
  const [reconcileResult, setReconcileResult] = useState<{
    clickedAt: string;
    matchedByPhone?: boolean;
    phonepe: { outcome: "paid" | "pending" | "failed"; state?: string; amount?: number; reason?: string };
    candidates: (AbandonedCheckout & { _amountMatch?: boolean })[];
  } | null>(null);

  const handleReconcile = async () => {
    const id = reconcileInput.trim();
    if (!id) return;
    setReconcileLoading(true);
    setReconcileError("");
    setReconcileResult(null);
    try {
      const res = await fetch("/api/phonepe/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ merchantOrderId: id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReconcileError(data.error || "Could not reconcile this payment.");
      } else {
        setReconcileResult(data);
      }
    } catch {
      setReconcileError("Something went wrong. Please try again.");
    }
    setReconcileLoading(false);
  };

  const fetchData = () => {
    setLoading(true);
    fetch("/api/abandoned-checkouts")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setCheckouts(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional data fetch on mount
  useEffect(() => { fetchData(); }, []);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 2000);
  };

  // Selection helpers
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = (items: AbandonedCheckout[]) => {
    const allIds = items.map((c) => c._id);
    const allSelected = allIds.every((id) => selectedIds.has(id));
    if (allSelected) {
      setSelectedIds((prev) => { const next = new Set(prev); allIds.forEach((id) => next.delete(id)); return next; });
    } else {
      setSelectedIds((prev) => { const next = new Set(prev); allIds.forEach((id) => next.add(id)); return next; });
    }
  };

  // Delete selected
  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Delete ${selectedIds.size} abandoned checkout(s)? This cannot be undone.`)) return;
    setActionLoading(true);
    try {
      await fetch("/api/abandoned-checkouts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      setCheckouts((prev) => prev.filter((c) => !selectedIds.has(c._id)));
      setSelectedIds(new Set());
    } catch { alert("Failed to delete"); }
    setActionLoading(false);
  };

  // Open confirm modal
  const handleConfirmAsOrder = (checkout: AbandonedCheckout) => {
    setConfirmModal(checkout);
    setConfirmPayment("cod");
    setConfirmAdvance("");
    setConfirmMerchantId("");
  };

  // Open confirm modal from a reconciled PhonePe match — already verified paid,
  // so default straight to prepaid and carry the merchant reference through.
  const handleConfirmFromReconcile = (checkout: AbandonedCheckout) => {
    setConfirmModal(checkout);
    setConfirmPayment("prepaid");
    setConfirmAdvance("");
    setConfirmMerchantId(reconcileInput.trim());
  };

  // Submit confirm as order
  const submitConfirmOrder = async () => {
    if (!confirmModal) return;
    setActionLoading(true);
    try {
      const res = await fetch("/api/abandoned-checkouts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: confirmModal._id,
          paymentMethod: confirmPayment,
          advance: confirmAdvance ? Number(confirmAdvance) : 0,
          merchantOrderId: confirmMerchantId || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(`Order created: ${data.orderNumber}`);
        setCheckouts((prev) => prev.filter((c) => c._id !== confirmModal._id));
        setSelected(null);
        setConfirmModal(null);
      } else {
        alert(data.error || "Failed to confirm order");
      }
    } catch { alert("Something went wrong"); }
    setActionLoading(false);
  };

  // Export CSV
  const handleExport = () => {
    const items = selectedIds.size > 0
      ? checkouts.filter((c) => selectedIds.has(c._id))
      : checkouts;
    if (items.length === 0) return;

    const headers = ["Name", "Email", "Phone", "Products", "Cart Value", "Step", "Address", "City", "State", "PIN", "Date"];
    const rows = items.map((c) => [
      `${c.customer.firstName} ${c.customer.lastName}`.trim(),
      c.customer.email || "",
      c.customer.phone || "",
      c.items.map((i) => `${i.name} x${i.quantity}`).join("; "),
      c.cartValue.toString(),
      stepLabels[c.step]?.label || c.step,
      `${c.shippingAddress.address || ""} ${c.shippingAddress.apartment || ""}`.trim(),
      c.shippingAddress.city || "",
      c.shippingAddress.state || "",
      c.shippingAddress.zip || "",
      formatIST(c.updatedAt),
    ]);

    const csv = [headers, ...rows].map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `abandoned-checkouts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Separate checkouts with contact info vs anonymous
  const withContact = checkouts.filter((c) => c.customer.email || c.customer.phone);
  const anonymous = checkouts.filter((c) => !c.customer.email && !c.customer.phone);

  const totalLostRevenue = withContact.reduce((sum, c) => sum + c.cartValue, 0);

  if (loading) {
    return <div className="flex items-center justify-center py-20 text-zinc-500">Loading abandoned checkouts...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Abandoned Checkouts</h1>
          <p className="text-sm text-zinc-500">
            People who started checkout but didn&apos;t complete. {withContact.length} with contact info.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && (
            <button
              onClick={handleDeleteSelected}
              disabled={actionLoading}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50"
            >
              <Trash2 size={14} /> Delete ({selectedIds.size})
            </button>
          )}
          <button
            onClick={handleExport}
            disabled={checkouts.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 disabled:opacity-50"
          >
            <Download size={14} /> Export {selectedIds.size > 0 ? `(${selectedIds.size})` : "All"}
          </button>
        </div>
      </div>

      {/* Reconcile a PhonePe payment that has no order */}
      <div className="bg-white rounded-xl border border-zinc-200 p-4 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Reconcile a PhonePe Payment</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Paste the <strong>Merchant Reference ID</strong> from PhonePe&apos;s transaction page (starts with
            &quot;order_&quot;) — we&apos;ll verify it&apos;s actually paid and match it to the customer.
          </p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={reconcileInput}
            onChange={(e) => setReconcileInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleReconcile(); }}
            placeholder="order_1786215320632_i7ajzh"
            className="flex-1 px-4 py-2.5 border border-zinc-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-zinc-900"
          />
          <button
            onClick={handleReconcile}
            disabled={reconcileLoading || !reconcileInput.trim()}
            className="flex items-center gap-2 px-4 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 disabled:opacity-50"
          >
            <Search size={14} /> {reconcileLoading ? "Checking..." : "Find Customer"}
          </button>
        </div>

        {reconcileError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{reconcileError}</div>
        )}

        {reconcileResult && (
          <div className="space-y-3">
            <div
              className={`p-3 rounded-lg text-sm border ${
                reconcileResult.phonepe.outcome === "paid"
                  ? "bg-green-50 border-green-200 text-green-800"
                  : reconcileResult.phonepe.outcome === "pending"
                  ? "bg-amber-50 border-amber-200 text-amber-800"
                  : "bg-red-50 border-red-200 text-red-700"
              }`}
            >
              {reconcileResult.phonepe.outcome === "paid" && (
                <>PhonePe confirms this was <strong>paid</strong>{reconcileResult.phonepe.amount ? ` — ₹${reconcileResult.phonepe.amount}` : ""}. Clicked pay at {formatIST(reconcileResult.clickedAt)}.</>
              )}
              {reconcileResult.phonepe.outcome === "pending" && (
                <>PhonePe hasn&apos;t confirmed this yet ({reconcileResult.phonepe.reason || reconcileResult.phonepe.state || "still settling"}). Try again shortly.</>
              )}
              {reconcileResult.phonepe.outcome === "failed" && (
                <>PhonePe says this payment <strong>failed</strong>{reconcileResult.phonepe.reason ? ` (${reconcileResult.phonepe.reason})` : ""} — nothing to recover.</>
              )}
            </div>

            {reconcileResult.candidates.length === 0 ? (
              <p className="text-xs text-zinc-500">
                {reconcileResult.matchedByPhone
                  ? "No abandoned-checkout record found for this phone number."
                  : "No abandoned-checkout record found within 15 minutes of this payment."}
              </p>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
                    Likely customer{reconcileResult.candidates.length > 1 ? "s (closest match first)" : ""}
                  </p>
                  {reconcileResult.matchedByPhone ? (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full normal-case">
                      matched by phone — reliable
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded-full normal-case">
                      estimated by time — double-check before confirming
                    </span>
                  )}
                </div>
                {reconcileResult.candidates.map((c) => (
                  <div key={c._id} className="flex items-center justify-between gap-3 p-3 bg-zinc-50 rounded-lg border border-zinc-200">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                        {c.customer.firstName} {c.customer.lastName}
                        {c._amountMatch && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 bg-green-100 text-green-700 rounded-full">amount matches</span>
                        )}
                      </p>
                      <p className="text-xs text-zinc-500">{c.customer.phone} · {formatPrice(c.cartValue)} · {formatIST(c.updatedAt)}</p>
                      <p className="text-xs text-zinc-400 truncate">{c.shippingAddress.address}, {c.shippingAddress.district || c.shippingAddress.city} {c.shippingAddress.zip}</p>
                    </div>
                    <button
                      onClick={() => handleConfirmFromReconcile(c)}
                      disabled={reconcileResult.phonepe.outcome !== "paid"}
                      className="shrink-0 flex items-center gap-1.5 px-3 py-2 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700 disabled:opacity-40"
                    >
                      <CheckCircle2 size={14} /> Confirm as Order
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-xs text-zinc-500 mb-1">Total Abandoned</p>
          <p className="text-2xl font-bold text-zinc-900">{checkouts.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-xs text-zinc-500 mb-1">With Contact Info</p>
          <p className="text-2xl font-bold text-zinc-900">{withContact.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-xs text-zinc-500 mb-1">Reached Payment</p>
          <p className="text-2xl font-bold text-red-600">{checkouts.filter((c) => c.step === "payment").length}</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-xs text-zinc-500 mb-1">Lost Revenue</p>
          <p className="text-2xl font-bold text-red-600">{formatPrice(totalLostRevenue)}</p>
        </div>
      </div>

      {/* Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={() => setSelected(null)}>
          <div className="bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 bg-white border-b px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-zinc-900">Abandoned Checkout</h3>
                <p className="text-xs text-zinc-500">{timeAgo(selected.updatedAt)} · {formatIST(selected.updatedAt)}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 hover:bg-zinc-100 rounded-lg">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Step reached */}
              <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${stepLabels[selected.step]?.color || "bg-zinc-100 text-zinc-600"}`}>
                <AlertTriangle size={14} />
                Left at: {stepLabels[selected.step]?.label || selected.step}
              </div>

              {/* Customer */}
              {(selected.customer.email || selected.customer.firstName) && (
                <div className="bg-zinc-50 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Customer</h4>
                  {selected.customer.firstName && (
                    <p className="text-sm font-semibold text-zinc-900">{selected.customer.firstName} {selected.customer.lastName}</p>
                  )}
                  {selected.customer.email && (
                    <div className="flex items-center gap-2 text-sm text-zinc-600">
                      <Mail size={14} className="text-zinc-400" />
                      <span>{selected.customer.email}</span>
                      <button onClick={() => copyToClipboard(selected.customer.email, "email")} className="p-0.5 hover:bg-zinc-200 rounded">
                        <Copy size={12} className="text-zinc-400" />
                      </button>
                      {copied === "email" && <span className="text-xs text-green-600">Copied!</span>}
                    </div>
                  )}
                  {selected.customer.phone && (
                    <div className="flex items-center gap-2 text-sm text-zinc-600">
                      <Phone size={14} className="text-zinc-400" />
                      <span>{selected.customer.phone}</span>
                      <button onClick={() => copyToClipboard(selected.customer.phone!, "phone")} className="p-0.5 hover:bg-zinc-200 rounded">
                        <Copy size={12} className="text-zinc-400" />
                      </button>
                      {copied === "phone" && <span className="text-xs text-green-600">Copied!</span>}
                    </div>
                  )}
                </div>
              )}

              {/* Address */}
              {selected.shippingAddress.address && (
                <div className="bg-zinc-50 rounded-xl p-4 space-y-2">
                  <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Shipping Address</h4>
                  <div className="flex items-start gap-2 text-sm text-zinc-700">
                    <MapPin size={14} className="text-zinc-400 mt-0.5 shrink-0" />
                    <div>
                      <p>{selected.shippingAddress.address}{selected.shippingAddress.apartment && `, ${selected.shippingAddress.apartment}`}</p>
                      <p>{selected.shippingAddress.city}, {selected.shippingAddress.state} {selected.shippingAddress.zip}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Items */}
              {selected.items.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Cart Items ({selected.items.reduce((s, i) => s + i.quantity, 0)})</h4>
                  <div className="space-y-3">
                    {selected.items.map((item, i) => (
                      <div key={i} className="flex items-center gap-3 bg-white border border-zinc-200 rounded-xl p-3">
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                          {item.image ? (
                            <Image src={item.image} alt={item.name} fill sizes="48px" className="object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-300">
                              <Package size={16} />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-zinc-900 truncate">{item.name}</p>
                          <p className="text-xs text-zinc-500">Qty: {item.quantity}</p>
                        </div>
                        <p className="text-sm font-semibold text-zinc-900">{formatPrice(item.price * item.quantity)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Cart Value */}
              <div className="bg-red-50 rounded-xl p-4 flex items-center justify-between">
                <span className="text-sm font-medium text-red-700">Cart Value</span>
                <span className="text-lg font-bold text-red-700">{formatPrice(selected.cartValue)}</span>
              </div>

              {/* WhatsApp Recovery Message */}
              {selected.customer.phone && (() => {
                const firstName = selected.customer.firstName || "Customer";
                const productList = selected.items.map((i) => `• ${i.name} (×${i.quantity}) - ${formatPrice(i.price * i.quantity)}`).join("\n");
                const msg = `Hi ${firstName},\n\nThis is from Toyistry. We noticed you were interested in:\n\n${productList}\n\nTotal: ${formatPrice(selected.cartValue)}\n\nWould you like to confirm this order? We can arrange delivery to your address.\n\nReply YES to confirm or let us know if you have any questions!`;
                const phone = selected.customer.phone!.replace(/[^0-9]/g, "");
                const waPhone = phone.startsWith("91") ? phone : `91${phone}`;
                const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
                return (
                  <div className="bg-green-50 rounded-xl p-4 space-y-3 border border-green-200">
                    <h4 className="text-xs font-semibold text-green-700 uppercase tracking-wider flex items-center gap-1.5">
                      <MessageCircle size={14} /> Recovery Message
                    </h4>
                    <pre className="text-xs text-zinc-700 whitespace-pre-wrap bg-white rounded-lg p-3 border border-green-100 leading-relaxed font-sans">{msg}</pre>
                    <div className="flex gap-2">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 transition-colors"
                      >
                        <MessageCircle size={14} /> Send via WhatsApp
                      </a>
                      <button
                        onClick={() => copyToClipboard(msg, "wa-msg")}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-zinc-700 text-sm font-medium rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors"
                      >
                        <Copy size={14} /> {copied === "wa-msg" ? "Copied!" : "Copy"}
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => handleConfirmAsOrder(selected)}
                  disabled={actionLoading}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
                >
                  <CheckCircle2 size={16} /> Confirm as Order
                </button>
                <button
                  onClick={async () => {
                    if (!confirm("Delete this abandoned checkout?")) return;
                    setActionLoading(true);
                    await fetch("/api/abandoned-checkouts", {
                      method: "DELETE",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ ids: [selected._id] }),
                    });
                    setCheckouts((prev) => prev.filter((c) => c._id !== selected._id));
                    setSelected(null);
                    setActionLoading(false);
                  }}
                  disabled={actionLoading}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-red-50 text-red-700 font-semibold rounded-lg border border-red-200 hover:bg-red-100 disabled:opacity-50 transition-colors"
                >
                  <Trash2 size={16} /> Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm as Order Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50" onClick={() => setConfirmModal(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b">
              <h3 className="text-lg font-bold text-zinc-900">Confirm as Order</h3>
              <p className="text-sm text-zinc-500">
                {confirmModal.customer.firstName} {confirmModal.customer.lastName} · {formatPrice(confirmModal.cartValue)}
              </p>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="text-sm font-medium text-zinc-700 mb-2 block">Payment Method</label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmPayment("prepaid")}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-medium border-2 transition-colors ${confirmPayment === "prepaid" ? "border-blue-600 bg-blue-50 text-blue-700" : "border-zinc-200 text-zinc-600 hover:border-zinc-300"}`}
                  >
                    Prepaid (Paid)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmPayment("cod")}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-medium border-2 transition-colors ${confirmPayment === "cod" ? "border-green-600 bg-green-50 text-green-700" : "border-zinc-200 text-zinc-600 hover:border-zinc-300"}`}
                  >
                    Cash on Delivery
                  </button>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-zinc-700 mb-2 block">
                  Advance Paid (₹) <span className="text-zinc-400 font-normal">· optional</span>
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={confirmAdvance}
                  onChange={(e) => setConfirmAdvance(e.target.value)}
                  className="w-full px-4 py-2.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t bg-zinc-50 flex gap-3">
              <button
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-2.5 text-sm font-medium text-zinc-700 border border-zinc-300 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={submitConfirmOrder}
                disabled={actionLoading}
                className="flex-1 py-2.5 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {actionLoading ? "Creating..." : "Create Order"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table - With Contact Info */}
      {withContact.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 mb-3">Recoverable ({withContact.length})</h2>
          <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-zinc-50">
                  <tr>
                    <th className="px-3 py-3 w-10">
                      <input
                        type="checkbox"
                        checked={withContact.length > 0 && withContact.every((c) => selectedIds.has(c._id))}
                        onChange={() => toggleSelectAll(withContact)}
                        className="rounded accent-zinc-900"
                      />
                    </th>
                    <th className="text-left px-5 py-3 text-zinc-500 font-medium">Customer</th>
                    <th className="text-left px-5 py-3 text-zinc-500 font-medium">Contact</th>
                    <th className="text-left px-5 py-3 text-zinc-500 font-medium">Products</th>
                    <th className="text-left px-5 py-3 text-zinc-500 font-medium">Cart Value</th>
                    <th className="text-left px-5 py-3 text-zinc-500 font-medium">Left At</th>
                    <th className="text-left px-5 py-3 text-zinc-500 font-medium">When</th>
                    <th className="px-3 py-3 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {withContact.map((c) => (
                    <tr key={c._id} className="hover:bg-zinc-50">
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(c._id)}
                          onChange={() => toggleSelect(c._id)}
                          className="rounded accent-zinc-900"
                        />
                      </td>
                      <td className="px-5 py-3 cursor-pointer" onClick={() => setSelected(c)}>
                        <p className="font-medium text-zinc-900">
                          {c.customer.firstName} {c.customer.lastName}
                        </p>
                      </td>
                      <td className="px-5 py-3 cursor-pointer" onClick={() => setSelected(c)}>
                        <p className="text-xs text-zinc-600">{c.customer.email}</p>
                        {c.customer.phone && <p className="text-xs text-zinc-400">{c.customer.phone}</p>}
                      </td>
                      <td className="px-5 py-3 cursor-pointer" onClick={() => setSelected(c)}>
                        <div className="max-w-[180px]">
                          {c.items.slice(0, 2).map((item, i) => (
                            <p key={i} className="text-xs text-zinc-600 truncate">{item.name} ×{item.quantity}</p>
                          ))}
                          {c.items.length > 2 && <p className="text-xs text-zinc-400">+{c.items.length - 2} more</p>}
                        </div>
                      </td>
                      <td className="px-5 py-3 cursor-pointer" onClick={() => setSelected(c)}>
                        <p className="font-semibold text-red-600">{formatPrice(c.cartValue)}</p>
                      </td>
                      <td className="px-5 py-3 cursor-pointer" onClick={() => setSelected(c)}>
                        <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full ${stepLabels[c.step]?.color || "bg-zinc-100 text-zinc-600"}`}>
                          {stepLabels[c.step]?.label || c.step}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-zinc-500 text-xs cursor-pointer" onClick={() => setSelected(c)}>
                        {formatIST(c.updatedAt)}
                      </td>
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handleConfirmAsOrder(c)}
                          disabled={actionLoading}
                          title="Confirm as Order"
                          className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg disabled:opacity-50"
                        >
                          <CheckCircle2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Anonymous */}
      {anonymous.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-lg font-semibold text-zinc-500">Anonymous ({anonymous.length})</h2>
              <p className="text-sm text-zinc-400">These visitors left before entering contact info</p>
            </div>
            <button
              onClick={async () => {
                if (!confirm(`Delete all ${anonymous.length} anonymous abandoned checkouts?`)) return;
                const ids = anonymous.map((c) => c._id);
                await fetch("/api/abandoned-checkouts", {
                  method: "DELETE",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ ids }),
                });
                setCheckouts((prev) => prev.filter((c) => c.customer.email || c.customer.phone));
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg"
            >
              <Trash2 size={12} /> Clear All
            </button>
          </div>
          <div className="bg-white rounded-xl border border-zinc-200 p-4">
            <div className="flex flex-wrap gap-3">
              {anonymous.slice(0, 20).map((c) => (
                <div key={c._id} className="px-3 py-2 bg-zinc-50 rounded-lg text-xs text-zinc-500">
                  {formatPrice(c.cartValue)} · {c.items.length} items · {timeAgo(c.updatedAt)}
                </div>
              ))}
              {anonymous.length > 20 && <p className="text-xs text-zinc-400 self-center">+{anonymous.length - 20} more</p>}
            </div>
          </div>
        </div>
      )}

      {checkouts.length === 0 && (
        <div className="text-center py-16">
          <ShoppingCart size={40} className="text-zinc-300 mx-auto mb-3" />
          <p className="text-zinc-500">No abandoned checkouts yet</p>
          <p className="text-sm text-zinc-400 mt-1">When someone starts checkout and leaves, their info will appear here</p>
        </div>
      )}
    </div>
  );
}
