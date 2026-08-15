"use client";

import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Ticket, X, Search, Star } from "lucide-react";
import { fetchProducts } from "@/lib/api";
import { Product } from "@/lib/types";

interface Coupon {
  _id?: string;
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  appliesTo: "all" | "products";
  productIds: string[];
  minOrderAmount: number;
  maxDiscountAmount: number;
  usageLimit: number;
  usedCount: number;
  active: boolean;
  featured: boolean;
}

const emptyCoupon: Coupon = {
  code: "",
  description: "",
  discountType: "percent",
  discountValue: 10,
  appliesTo: "all",
  productIds: [],
  minOrderAmount: 0,
  maxDiscountAmount: 0,
  usageLimit: 0,
  usedCount: 0,
  active: true,
  featured: false,
};

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState<Coupon>(emptyCoupon);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [productSearch, setProductSearch] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/coupons");
      const data = await res.json();
      setCoupons(Array.isArray(data) ? data : []);
    } catch {
      setCoupons([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    fetchProducts().then(setProducts).catch(() => {});
  }, []);

  const openCreate = () => {
    setForm(emptyCoupon);
    setEditing(emptyCoupon);
    setError("");
    setProductSearch("");
  };

  const openEdit = (c: Coupon) => {
    setForm({ ...c });
    setEditing(c);
    setError("");
    setProductSearch("");
  };

  const closeForm = () => {
    setEditing(null);
    setError("");
  };

  const save = async () => {
    setError("");
    if (!form.code.trim()) return setError("Code is required.");
    if (form.discountValue <= 0) return setError("Discount value must be greater than 0.");
    if (form.appliesTo === "products" && form.productIds.length === 0)
      return setError("Select at least one product, or set 'Applies to' back to all products.");

    setSaving(true);
    try {
      const isEdit = !!form._id;
      const res = await fetch("/api/coupons", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save coupon.");
        setSaving(false);
        return;
      }
      setSaving(false);
      closeForm();
      load();
    } catch {
      setError("Failed to save coupon.");
      setSaving(false);
    }
  };

  const remove = async (id?: string) => {
    if (!id) return;
    if (!confirm("Delete this coupon?")) return;
    await fetch(`/api/coupons?id=${id}`, { method: "DELETE" });
    load();
  };

  const toggleActive = async (c: Coupon) => {
    await fetch("/api/coupons", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...c, active: !c.active }),
    });
    load();
  };

  // Only one coupon can be featured (shown as the product-page offer nudge) at a time.
  const toggleFeatured = async (c: Coupon) => {
    await fetch("/api/coupons", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...c, featured: !c.featured }),
    });
    load();
  };

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(productSearch.toLowerCase())
  );

  const toggleProduct = (id: string) => {
    setForm((f) => ({
      ...f,
      productIds: f.productIds.includes(id)
        ? f.productIds.filter((p) => p !== id)
        : [...f.productIds, id],
    }));
  };

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
            <Ticket size={24} /> Coupons
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Discounts for selected products, with minimum-order limits and redemption caps.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 transition-colors"
        >
          <Plus size={16} /> New Coupon
        </button>
      </div>

      {loading ? (
        <p className="text-zinc-500">Loading…</p>
      ) : coupons.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-zinc-300 rounded-xl">
          <Ticket size={40} className="mx-auto text-zinc-300 mb-3" />
          <p className="text-zinc-500">No coupons yet. Create your first one.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {coupons.map((c) => (
            <div
              key={c._id}
              className="flex flex-wrap items-center gap-3 justify-between border border-zinc-200 rounded-xl p-4 bg-white"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-zinc-900">{c.code}</span>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${c.active ? "bg-emerald-100 text-emerald-700" : "bg-zinc-200 text-zinc-500"}`}>
                    {c.active ? "Active" : "Inactive"}
                  </span>
                  {c.featured && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                      <Star size={10} className="fill-amber-500 text-amber-500" /> Shown on product pages
                    </span>
                  )}
                </div>
                <p className="text-sm text-zinc-500 mt-0.5">
                  {c.discountType === "percent" ? `${c.discountValue}% off` : `₹${c.discountValue} off`}
                  {c.appliesTo === "products" ? ` · ${c.productIds.length} product(s)` : " · all products"}
                  {c.minOrderAmount > 0 && ` · min ₹${c.minOrderAmount}`}
                  {c.maxDiscountAmount > 0 && ` · max ₹${c.maxDiscountAmount}`}
                </p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Redeemed {c.usedCount}
                  {c.usageLimit > 0 ? ` / ${c.usageLimit}` : " (unlimited)"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleFeatured(c)}
                  title={c.featured ? "Remove from product pages" : "Feature on product pages"}
                  className={`p-2 rounded-lg transition-colors ${c.featured ? "text-amber-500 hover:bg-amber-50" : "text-zinc-300 hover:text-amber-500 hover:bg-amber-50"}`}
                >
                  <Star size={16} className={c.featured ? "fill-amber-500" : ""} />
                </button>
                <button onClick={() => toggleActive(c)} className="text-xs font-medium text-zinc-600 hover:text-zinc-900 px-2 py-1">
                  {c.active ? "Disable" : "Enable"}
                </button>
                <button onClick={() => openEdit(c)} className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg">
                  <Pencil size={16} />
                </button>
                <button onClick={() => remove(c._id)} className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Editor modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg my-8 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-zinc-900">{form._id ? "Edit coupon" : "New coupon"}</h2>
              <button onClick={closeForm} className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-lg hover:bg-zinc-100">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">Code</label>
                <input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="SUMMER10"
                  className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">Description (optional)</label>
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Apply code at checkout"
                  className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
                <p className="text-[10px] text-zinc-400 mt-1">
                  Shown as the subtext under the offer if this coupon is featured on product pages.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">Discount type</label>
                  <select
                    value={form.discountType}
                    onChange={(e) => setForm({ ...form, discountType: e.target.value as "percent" | "fixed" })}
                    className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    {form.discountType === "percent" ? "Percent off" : "Amount off (₹)"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.discountValue}
                    onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })}
                    className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">Applies to</label>
                <select
                  value={form.appliesTo}
                  onChange={(e) => setForm({ ...form, appliesTo: e.target.value as "all" | "products" })}
                  className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  <option value="all">All products</option>
                  <option value="products">Selected products only</option>
                </select>
              </div>

              {form.appliesTo === "products" && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-zinc-500">
                      Select products ({form.productIds.length} selected)
                    </label>
                  </div>
                  <div className="relative mb-2">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                    <input
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search products…"
                      className="w-full border border-zinc-300 rounded-lg pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                  <div className="max-h-52 overflow-y-auto border border-zinc-200 rounded-lg divide-y divide-zinc-100">
                    {filteredProducts.length === 0 ? (
                      <p className="text-sm text-zinc-400 p-3">No products found.</p>
                    ) : (
                      filteredProducts.map((p) => (
                        <label key={p.id} className="flex items-center gap-3 px-3 py-2 hover:bg-zinc-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={form.productIds.includes(p.id)}
                            onChange={() => toggleProduct(p.id)}
                            className="rounded border-zinc-300"
                          />
                          <span className="text-sm text-zinc-800 truncate flex-1">{p.name}</span>
                          <span className="text-xs text-zinc-400">₹{p.price}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">Min order amount (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.minOrderAmount}
                    onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })}
                    className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                  <p className="text-[10px] text-zinc-400 mt-1">0 = no minimum</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">Max discount cap (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.maxDiscountAmount}
                    onChange={(e) => setForm({ ...form, maxDiscountAmount: Number(e.target.value) })}
                    className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                  <p className="text-[10px] text-zinc-400 mt-1">0 = no cap</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">Purchase limit (total redemptions)</label>
                <input
                  type="number"
                  min={0}
                  value={form.usageLimit}
                  onChange={(e) => setForm({ ...form, usageLimit: Number(e.target.value) })}
                  className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
                <p className="text-[10px] text-zinc-400 mt-1">0 = unlimited redemptions</p>
              </div>

              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="rounded border-zinc-300"
                />
                Active
              </label>

              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="rounded border-zinc-300"
                />
                Feature on product pages
              </label>
              <p className="text-[10px] text-zinc-400 -mt-2">
                Shows this coupon's real terms as the offer nudge near Add to Cart on every product page.
                Only one coupon can be featured at a time — turning this on unfeatures any other coupon.
              </p>

              {error && <p className="text-sm text-red-500">{error}</p>}
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={save}
                disabled={saving}
                className="flex-1 py-2.5 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 disabled:opacity-50 transition-colors"
              >
                {saving ? "Saving…" : "Save coupon"}
              </button>
              <button onClick={closeForm} className="px-4 py-2.5 border border-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-50 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
