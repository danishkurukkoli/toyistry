"use client";

import React, { useEffect, useState } from "react";
import { Star, Plus, Pencil, Trash2, Search, X, CheckCircle } from "lucide-react";

interface ReviewItem {
  _id: string;
  productId: string;
  productName?: string;
  author: string;
  rating: number;
  title: string;
  content: string;
  verified: boolean;
  createdAt: string;
}

interface ProductOption {
  _id: string;
  name: string;
}

const emptyForm = {
  productId: "",
  author: "",
  rating: 5,
  title: "",
  content: "",
  verified: true,
};

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ReviewItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const fetchReviews = () => {
    setLoading(true);
    fetch("/api/reviews?all=true")
      .then((r) => r.json())
      .then((data) => setReviews(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  };

  const fetchProducts = () => {
    // Hidden products still have reviews to moderate, so list them here too.
    fetch("/api/products?includeHidden=true")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setProducts(data.map((p: { _id: string; name: string }) => ({ _id: p._id, name: p.name })));
        }
      });
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional data fetch on mount
    fetchReviews();
    fetchProducts();
  }, []);

  const handleCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const handleEdit = (review: ReviewItem) => {
    setEditing(review);
    setForm({
      productId: review.productId,
      author: review.author,
      rating: review.rating,
      title: review.title,
      content: review.content,
      verified: review.verified,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this review?")) return;
    await fetch("/api/reviews", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    fetchReviews();
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIds((prev) =>
      prev.size === filtered.length ? new Set() : new Set(filtered.map((r) => r._id))
    );
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Delete ${selectedIds.size} selected review(s)? This cannot be undone.`)) return;
    setBulkDeleting(true);
    try {
      await fetch("/api/reviews", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      setSelectedIds(new Set());
      fetchReviews();
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleDeleteAll = async () => {
    if (reviews.length === 0) return;
    if (!confirm(`Delete ALL ${reviews.length} reviews? This cannot be undone.`)) return;
    const confirmation = prompt('Type "DELETE" to confirm removing all reviews:');
    if (confirmation !== "DELETE") {
      alert("Cancelled — confirmation text did not match.");
      return;
    }
    setBulkDeleting(true);
    try {
      await fetch("/api/reviews", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
      setSelectedIds(new Set());
      fetchReviews();
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    if (editing) {
      await fetch("/api/reviews", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id: editing._id, ...form }),
      });
    } else {
      await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    }

    setSaving(false);
    setShowForm(false);
    setEditing(null);
    fetchReviews();
  };

  const filtered = search
    ? reviews.filter(
        (r) =>
          r.author.toLowerCase().includes(search.toLowerCase()) ||
          r.title.toLowerCase().includes(search.toLowerCase()) ||
          r.content.toLowerCase().includes(search.toLowerCase()) ||
          (r.productName || "").toLowerCase().includes(search.toLowerCase())
      )
    : reviews;

  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : "0";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Reviews</h1>
          <p className="text-sm text-zinc-500">
            {reviews.length} reviews &middot; Avg rating: {avgRating} ★
          </p>
        </div>
        <div className="flex items-center gap-2">
          {reviews.length > 0 && (
            <button
              onClick={handleDeleteAll}
              disabled={bulkDeleting}
              className="flex items-center gap-2 px-4 py-2.5 border border-red-200 text-red-600 text-sm font-medium rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              <Trash2 size={16} /> Delete All
            </button>
          )}
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 px-4 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <Plus size={16} /> Add Review
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          placeholder="Search reviews..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
        />
      </div>

      {/* Bulk action bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between px-4 py-3 bg-zinc-900 text-white rounded-lg">
          <span className="text-sm">{selectedIds.size} selected</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedIds(new Set())}
              className="px-3 py-1.5 text-sm text-zinc-300 hover:text-white"
            >
              Clear
            </button>
            <button
              onClick={handleBulkDelete}
              disabled={bulkDeleting}
              className="flex items-center gap-2 px-3 py-1.5 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-500 disabled:opacity-50"
            >
              <Trash2 size={14} /> Delete ({selectedIds.size})
            </button>
          </div>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="text-lg font-semibold">
                {editing ? "Edit Review" : "Add New Review"}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-zinc-100 rounded-lg">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {/* Product */}
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Product</label>
                <select
                  value={form.productId}
                  onChange={(e) => setForm({ ...form, productId: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  <option value="">Select a product</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>{p.name}</option>
                  ))}
                </select>
              </div>

              {/* Author */}
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Author Name</label>
                <input
                  type="text"
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                  required
                  placeholder="e.g. John D."
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>

              {/* Rating */}
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Rating</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setForm({ ...form, rating: star })}
                      className="p-0.5"
                    >
                      <Star
                        size={24}
                        className={star <= form.rating ? "text-amber-400 fill-amber-400" : "text-zinc-300"}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Review Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Amazing product! (optional)"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>

              {/* Content */}
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Review Content</label>
                <textarea
                  rows={3}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  required
                  placeholder="Write the review text..."
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
                />
              </div>

              {/* Verified */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="verified"
                  checked={form.verified}
                  onChange={(e) => setForm({ ...form, verified: e.target.checked })}
                  className="rounded border-zinc-300"
                />
                <label htmlFor="verified" className="text-sm text-zinc-600">Verified Purchase</label>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editing ? "Update Review" : "Add Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reviews List */}
      {loading ? (
        <div className="text-center py-20 text-zinc-500">Loading reviews...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-zinc-500">
          {search ? "No reviews match your search." : "No reviews yet. Add one to get started."}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="px-5 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={filtered.length > 0 && selectedIds.size === filtered.length}
                      onChange={toggleSelectAll}
                      className="rounded border-zinc-300"
                    />
                  </th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Review</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Product</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Rating</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Status</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Date</th>
                  <th className="text-right px-5 py-3 text-zinc-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filtered.map((review) => (
                  <tr key={review._id} className="hover:bg-zinc-50">
                    <td className="px-5 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(review._id)}
                        onChange={() => toggleSelect(review._id)}
                        className="rounded border-zinc-300"
                      />
                    </td>
                    <td className="px-5 py-3">
                      <div>
                        <p className="font-medium text-zinc-900">{review.title || <span className="text-zinc-400 italic">No title</span>}</p>
                        <p className="text-xs text-zinc-500 mt-0.5">by {review.author}</p>
                        <p className="text-xs text-zinc-400 mt-0.5 line-clamp-1">{review.content}</p>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-zinc-700 text-xs">{review.productName || "—"}</span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            size={12}
                            className={i < review.rating ? "text-amber-400 fill-amber-400" : "text-zinc-200"}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      {review.verified ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                          <CheckCircle size={10} /> Verified
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-400">Unverified</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs text-zinc-500">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => handleEdit(review)}
                          className="p-1.5 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded-lg"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(review._id)}
                          className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
