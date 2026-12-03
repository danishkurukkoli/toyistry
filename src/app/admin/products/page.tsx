"use client";

import React, { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, Search, X, ImagePlus, Upload, Eye, EyeOff } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

interface Variant {
  _id?: string;
  color?: string;
  size?: string;
  sku: string;
  price?: number;
  compareAtPrice?: number;
  costPerItem?: number;
  quantity: number;
  inStock: boolean;
  images: string[];
  barcode?: string;
}

interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  longDescription: string;
  price: number;
  compareAtPrice?: number;
  category: string;
  images: string[];
  videos: string[];
  rating: number;
  reviewCount: number;
  inStock: boolean;
  hidden: boolean;
  prepaidOnly: boolean;
  fullCod: boolean;
  fullCodCharge: number;
  codAdvance: number;
  tags: string[];
  features: string[];
  colors: string[];
  sizes: string[];
  variants: Variant[];
  packOptionsEnabled: boolean;
  packTiers: { quantity: number; label: string; price?: number }[];
  sku: string;
  barcode?: string;
  quantity: number;
  lowStockThreshold: number;
  trackInventory: boolean;
  weight?: number;
  packageLength?: number;
  packageBreadth?: number;
  packageHeight?: number;
  status: string;
  vendor: string;
  costPerItem?: number;
}

const emptyProduct: Omit<Product, "_id"> = {
  name: "",
  slug: "",
  description: "",
  longDescription: "",
  price: 0,
  compareAtPrice: undefined,
  costPerItem: undefined,
  category: "",
  images: [""],
  videos: [],
  rating: 0,
  reviewCount: 0,
  inStock: true,
  hidden: false,
  prepaidOnly: false,
  fullCod: false,
  fullCodCharge: 0,
  codAdvance: 50,
  tags: [],
  features: [],
  colors: [],
  sizes: [],
  variants: [],
  packOptionsEnabled: false,
  packTiers: [],
  sku: "",
  barcode: "",
  quantity: 0,
  lowStockThreshold: 5,
  trackInventory: true,
  weight: undefined,
  packageLength: undefined,
  packageBreadth: undefined,
  packageHeight: undefined,
  status: "active",
  vendor: "",
};

// The only categories the Product schema accepts and the storefront can display.
const PRODUCT_CATEGORIES = ["soft-toys", "building-blocks", "learning", "ride-ons", "games-puzzles", "baby-toddler"] as const;

const useShopify = !!process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;
const shopifyDomain = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN || "";

export default function AdminProductsPage() {
  if (useShopify) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center">
        <h1 className="text-2xl font-bold mb-4">Products are managed via Shopify</h1>
        <p className="text-zinc-600 mb-6">
          Since Shopify integration is enabled, products are managed directly from your Shopify admin panel.
        </p>
        <a
          href={`https://${shopifyDomain}/admin/products`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block px-6 py-3 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 transition-colors"
        >
          Open Shopify Admin &rarr;
        </a>
      </div>
    );
  }

  return <ProductManager />;
}

function ProductManager() {
  const { formatPrice, settings } = useSettings();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<Omit<Product, "_id">>(emptyProduct);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const productFileRef = useRef<HTMLInputElement>(null);
  const videoFileRef = useRef<HTMLInputElement>(null);
  const variantFileRefs = useRef<Record<number, HTMLInputElement | null>>({});

  const uploadFiles = async (files: FileList | File[]): Promise<string[]> => {
    const formData = new FormData();
    Array.from(files).forEach((f) => formData.append("files", f));
    setUploading(true);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: "Unknown error" }));
        console.error("Upload failed:", res.status, errData);
        alert(`Upload failed: ${errData.error || res.status}`);
        return [];
      }
      const data = await res.json();
      if (data.urls && Array.isArray(data.urls)) return data.urls;
      console.error("Upload response missing urls:", data);
      alert("Upload returned no image URLs");
      return [];
    } catch (err) {
      console.error("Upload error:", err);
      alert("Upload failed. Check console for details.");
      return [];
    } finally {
      setUploading(false);
    }
  };

  const [seeding, setSeeding] = useState(false);

  const fetchProducts = () => {
    setLoading(true);
    // The product manager is the one place that must list hidden products too.
    fetch("/api/products?includeHidden=true")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setProducts(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleCreate = () => {
    setEditing(null);
    setForm(emptyProduct);
    setCreating(true);
  };

  const handleEdit = (product: Product) => {
    setCreating(false);
    setEditing(product);
    setForm({
      name: product.name,
      slug: product.slug,
      description: product.description,
      longDescription: product.longDescription,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      costPerItem: product.costPerItem,
      category: product.category,
      images: product.images.length > 0 ? product.images : [""],
      videos: product.videos || [],
      rating: product.rating,
      reviewCount: product.reviewCount,
      inStock: product.inStock,
      hidden: product.hidden ?? false,
      prepaidOnly: product.prepaidOnly ?? false,
      fullCod: product.fullCod ?? false,
      fullCodCharge: product.fullCodCharge ?? 0,
      codAdvance: product.codAdvance ?? 50,
      tags: product.tags,
      features: product.features,
      colors: product.colors,
      sizes: product.sizes,
      variants: product.variants || [],
      packOptionsEnabled: product.packOptionsEnabled ?? false,
      packTiers: product.packTiers || [],
      sku: product.sku || "",
      barcode: product.barcode || "",
      quantity: product.quantity || 0,
      lowStockThreshold: product.lowStockThreshold || 5,
      trackInventory: product.trackInventory ?? true,
      weight: product.weight,
      packageLength: product.packageLength,
      packageBreadth: product.packageBreadth,
      packageHeight: product.packageHeight,
      status: product.status || "active",
      vendor: product.vendor || "",
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    fetchProducts();
  };

  const handleToggleHidden = async (product: Product) => {
    const nextHidden = !product.hidden;
    setProducts((prev) => prev.map((p) => (p._id === product._id ? { ...p, hidden: nextHidden } : p)));
    try {
      const res = await fetch(`/api/products/${product._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hidden: nextHidden }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setProducts((prev) => prev.map((p) => (p._id === product._id ? { ...p, hidden: !nextHidden } : p)));
      alert("Failed to update visibility. Please try again.");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const url = editing ? `/api/products/${editing._id}` : "/api/products";
    const method = editing ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(`Failed to save product: ${data.error || res.status}`);
        setSaving(false);
        return; // keep the form open so the entered data isn't lost
      }
    } catch {
      alert("Failed to save product. Check your connection and try again.");
      setSaving(false);
      return;
    }

    setSaving(false);
    setEditing(null);
    setCreating(false);
    fetchProducts();
  };

  const closeForm = () => {
    setEditing(null);
    setCreating(false);
  };

  const filtered = search
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.category.toLowerCase().includes(search.toLowerCase())
      )
    : products;

  const showForm = editing || creating;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Products</h1>
          <p className="text-sm text-zinc-500">{products.length} total products</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 transition-colors"
        >
          <Plus size={16} /> Add Product
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
        />
      </div>

      {/* Product Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="text-lg font-semibold">
                {editing ? "Edit Product" : "Add New Product"}
              </h3>
              <button onClick={closeForm} className="p-1 hover:bg-zinc-100 rounded-lg">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") })}
                    required
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Slug</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Short Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Long Description</label>
                <textarea
                  rows={3}
                  value={form.longDescription}
                  onChange={(e) => setForm({ ...form, longDescription: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Price ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })}
                    required
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Compare Price ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.compareAtPrice || ""}
                    onChange={(e) => setForm({ ...form, compareAtPrice: parseFloat(e.target.value) || undefined })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Category</label>
                  {/* Must stay in sync with the Product schema enum and the storefront
                      category filters — a value outside this list fails DB validation. */}
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  >
                    <option value="" disabled>Select a category</option>
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} className="capitalize">{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.inStock}
                    onChange={(e) => setForm({ ...form, inStock: e.target.checked })}
                    className="rounded"
                  />
                  In Stock
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-2">Product Images</label>
                {/* Image thumbnails */}
                {form.images.filter(Boolean).length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {form.images.filter(Boolean).map((img, idx) => (
                      <div key={idx} className="relative group">
                        <div className="w-20 h-20 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img} alt="" className="w-full h-full object-cover" />
                        </div>
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, images: form.images.filter((_, i) => i !== idx) })}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center shadow hover:bg-red-600 transition-colors"
                        >
                          <X size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {/* Upload from device */}
                <input
                  ref={productFileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      const urls = await uploadFiles(e.target.files);
                      if (urls.length > 0) {
                        setForm((prev) => ({ ...prev, images: [...prev.images.filter(Boolean), ...urls] }));
                      }
                      e.target.value = "";
                    }
                  }}
                />
                <div className="flex gap-2 mb-2">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => productFileRef.current?.click()}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-zinc-300 rounded-lg hover:border-zinc-400 hover:bg-zinc-50 transition-colors ${uploading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    <Upload size={16} className="text-zinc-500" />
                    <span className="text-sm text-zinc-600">{uploading ? "Uploading..." : "Upload from device"}</span>
                  </button>
                </div>
                {/* URL input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    id="productImageUrl"
                    placeholder="Or paste image URL and press Add"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const val = (e.target as HTMLInputElement).value.trim();
                        if (val) {
                          setForm((prev) => ({ ...prev, images: [...prev.images.filter(Boolean), val] }));
                          (e.target as HTMLInputElement).value = "";
                        }
                      }
                    }}
                    className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById("productImageUrl") as HTMLInputElement;
                      const val = input?.value.trim();
                      if (val) {
                        setForm((prev) => ({ ...prev, images: [...prev.images.filter(Boolean), val] }));
                        input.value = "";
                      }
                    }}
                    className="px-3 py-2 bg-zinc-100 text-zinc-700 text-sm rounded-lg hover:bg-zinc-200 transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-2">Product Videos</label>
                {form.videos.filter(Boolean).length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {form.videos.filter(Boolean).map((vid, idx) => (
                      <div key={idx} className="relative group">
                        <div className="w-32 h-20 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200">
                          <video src={vid} className="w-full h-full object-cover" muted />
                        </div>
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, videos: form.videos.filter((_, i) => i !== idx) })}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center shadow hover:bg-red-600 transition-colors"
                        >
                          <X size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <input
                  ref={videoFileRef}
                  type="file"
                  accept="video/*"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      const urls = await uploadFiles(e.target.files);
                      if (urls.length > 0) {
                        setForm((prev) => ({ ...prev, videos: [...prev.videos.filter(Boolean), ...urls] }));
                      }
                      e.target.value = "";
                    }
                  }}
                />
                <div className="flex gap-2 mb-2">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => videoFileRef.current?.click()}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-zinc-300 rounded-lg hover:border-zinc-400 hover:bg-zinc-50 transition-colors ${uploading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    <Upload size={16} className="text-zinc-500" />
                    <span className="text-sm text-zinc-600">{uploading ? "Uploading..." : "Upload video (mp4, webm, mov)"}</span>
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    id="productVideoUrl"
                    placeholder="Or paste video URL and press Add"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const val = (e.target as HTMLInputElement).value.trim();
                        if (val) {
                          setForm((prev) => ({ ...prev, videos: [...prev.videos.filter(Boolean), val] }));
                          (e.target as HTMLInputElement).value = "";
                        }
                      }
                    }}
                    className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById("productVideoUrl") as HTMLInputElement;
                      const val = input?.value.trim();
                      if (val) {
                        setForm((prev) => ({ ...prev, videos: [...prev.videos.filter(Boolean), val] }));
                        input.value = "";
                      }
                    }}
                    className="px-3 py-2 bg-zinc-100 text-zinc-700 text-sm rounded-lg hover:bg-zinc-200 transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={form.tags.join(", ")}
                    onChange={(e) => setForm({ ...form, tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })}
                    placeholder="bestseller, premium"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Features (comma separated)</label>
                  <input
                    type="text"
                    value={form.features.join(", ")}
                    onChange={(e) => setForm({ ...form, features: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>

              {/* Colors — tag-style add */}
              <div className="border-t pt-4 mt-2">
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Colors</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {form.colors.map((color) => (
                    <span key={color} className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-100 text-zinc-700 text-xs font-medium rounded-full">
                      {color}
                      <button type="button" onClick={() => setForm({ ...form, colors: form.colors.filter((c) => c !== color) })} className="text-zinc-400 hover:text-red-500">
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    id="newColorInput"
                    placeholder="Type a color and press Add"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const val = (e.target as HTMLInputElement).value.trim();
                        if (val && !form.colors.includes(val)) {
                          setForm({ ...form, colors: [...form.colors, val] });
                          (e.target as HTMLInputElement).value = "";
                        }
                      }
                    }}
                    className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById("newColorInput") as HTMLInputElement;
                      const val = input?.value.trim();
                      if (val && !form.colors.includes(val)) {
                        setForm({ ...form, colors: [...form.colors, val] });
                        input.value = "";
                      }
                    }}
                    className="px-3 py-2 bg-zinc-900 text-white text-xs font-medium rounded-lg hover:bg-zinc-800"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              {/* Sizes — tag-style add */}
              <div>
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Sizes</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {form.sizes.map((size) => (
                    <span key={size} className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-100 text-zinc-700 text-xs font-medium rounded-full">
                      {size}
                      <button type="button" onClick={() => setForm({ ...form, sizes: form.sizes.filter((s) => s !== size) })} className="text-zinc-400 hover:text-red-500">
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    id="newSizeInput"
                    placeholder="Type a size and press Add"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const val = (e.target as HTMLInputElement).value.trim();
                        if (val && !form.sizes.includes(val)) {
                          setForm({ ...form, sizes: [...form.sizes, val] });
                          (e.target as HTMLInputElement).value = "";
                        }
                      }
                    }}
                    className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById("newSizeInput") as HTMLInputElement;
                      const val = input?.value.trim();
                      if (val && !form.sizes.includes(val)) {
                        setForm({ ...form, sizes: [...form.sizes, val] });
                        input.value = "";
                      }
                    }}
                    className="px-3 py-2 bg-zinc-900 text-white text-xs font-medium rounded-lg hover:bg-zinc-800"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              {/* Pack options */}
              <div className="border-t pt-4 mt-2">
                <label className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    checked={form.packOptionsEnabled}
                    onChange={(e) => {
                      const on = e.target.checked;
                      setForm({
                        ...form,
                        packOptionsEnabled: on,
                        // Seed sensible default tiers the first time it's turned on.
                        packTiers: on && form.packTiers.length === 0
                          ? [
                              { quantity: 1, label: "Single" },
                              { quantity: 2, label: "Pack of 2" },
                              { quantity: 3, label: "Pack of 3" },
                            ]
                          : form.packTiers,
                      });
                    }}
                    className="rounded border-zinc-300"
                  />
                  <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Enable pack options</span>
                </label>
                <p className="text-xs text-zinc-400 mb-3">
                  Shows &quot;buy in a pack&quot; tiers on the product page. If the product has colors, customers assign a color to each unit in the pack.
                </p>

                {form.packOptionsEnabled && (
                  <div className="space-y-2 pl-1">
                    {form.packTiers.map((tier, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-zinc-400">Qty</span>
                          <input
                            type="number"
                            min={1}
                            value={tier.quantity}
                            onChange={(e) => {
                              const next = [...form.packTiers];
                              next[idx] = { ...next[idx], quantity: Math.max(1, parseInt(e.target.value) || 1) };
                              setForm({ ...form, packTiers: next });
                            }}
                            className="w-16 px-2 py-1.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                          />
                        </div>
                        <input
                          type="text"
                          placeholder="Label (e.g. Pack of 2)"
                          value={tier.label}
                          onChange={(e) => {
                            const next = [...form.packTiers];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setForm({ ...form, packTiers: next });
                          }}
                          className="flex-1 px-3 py-1.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                        />
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-zinc-400">₹</span>
                          <input
                            type="number"
                            min={0}
                            placeholder="Price"
                            title="Total pack price (leave blank for qty × unit price)"
                            value={tier.price ?? ""}
                            onChange={(e) => {
                              const next = [...form.packTiers];
                              const v = e.target.value === "" ? undefined : Math.max(0, parseFloat(e.target.value) || 0);
                              next[idx] = { ...next[idx], price: v };
                              setForm({ ...form, packTiers: next });
                            }}
                            className="w-24 px-2 py-1.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, packTiers: form.packTiers.filter((_, i) => i !== idx) })}
                          className="text-zinc-400 hover:text-red-500 p-1"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    <p className="text-[11px] text-zinc-400">Price = total for the whole pack. Leave blank to auto-calculate (qty × unit price).</p>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, packTiers: [...form.packTiers, { quantity: form.packTiers.length + 1, label: "" }] })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-zinc-100 text-zinc-700 text-xs font-medium rounded-lg hover:bg-zinc-200"
                    >
                      <Plus size={14} /> Add tier
                    </button>
                  </div>
                )}
              </div>

              {/* Variants Section — manual add */}
              <div className="border-t pt-4 mt-2">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      Variants ({form.variants.length})
                    </h4>
                    <p className="text-xs text-zinc-400 mt-1">
                      Add variants manually. Each variant can have its own color, size, price, stock, and images.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setForm({
                        ...form,
                        variants: [
                          ...form.variants,
                          {
                            color: form.colors[0] || undefined,
                            size: form.sizes[0] || undefined,
                            sku: "",
                            quantity: 0,
                            inStock: true,
                            images: [],
                          },
                        ],
                      });
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors"
                  >
                    <Plus size={12} /> Add Variant
                  </button>
                </div>

                {form.variants.length === 0 ? (
                  <p className="text-xs text-zinc-400 bg-zinc-50 rounded-lg px-4 py-6 text-center">
                    No variants yet. Click &quot;Add Variant&quot; to create one.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {form.variants.map((variant, idx) => (
                      <div key={idx} className="border border-zinc-200 rounded-lg p-4 bg-white relative">
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, variants: form.variants.filter((_, i) => i !== idx) })}
                          className="absolute top-3 right-3 p-1 text-zinc-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                          {/* Color dropdown */}
                          <div>
                            <label className="block text-xs text-zinc-500 mb-1">Color</label>
                            {form.colors.length > 0 ? (
                              <select
                                value={variant.color || ""}
                                onChange={(e) => {
                                  const v = [...form.variants];
                                  v[idx] = { ...v[idx], color: e.target.value || undefined };
                                  setForm({ ...form, variants: v });
                                }}
                                className="w-full px-2 py-1.5 border border-zinc-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-zinc-400"
                              >
                                <option value="">— None —</option>
                                {form.colors.map((c) => (
                                  <option key={c} value={c}>{c}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                value={variant.color || ""}
                                onChange={(e) => {
                                  const v = [...form.variants];
                                  v[idx] = { ...v[idx], color: e.target.value || undefined };
                                  setForm({ ...form, variants: v });
                                }}
                                placeholder="e.g. Black"
                                className="w-full px-2 py-1.5 border border-zinc-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-zinc-400"
                              />
                            )}
                          </div>
                          {/* Size dropdown */}
                          <div>
                            <label className="block text-xs text-zinc-500 mb-1">Size</label>
                            {form.sizes.length > 0 ? (
                              <select
                                value={variant.size || ""}
                                onChange={(e) => {
                                  const v = [...form.variants];
                                  v[idx] = { ...v[idx], size: e.target.value || undefined };
                                  setForm({ ...form, variants: v });
                                }}
                                className="w-full px-2 py-1.5 border border-zinc-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-zinc-400"
                              >
                                <option value="">— None —</option>
                                {form.sizes.map((s) => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                value={variant.size || ""}
                                onChange={(e) => {
                                  const v = [...form.variants];
                                  v[idx] = { ...v[idx], size: e.target.value || undefined };
                                  setForm({ ...form, variants: v });
                                }}
                                placeholder="e.g. M"
                                className="w-full px-2 py-1.5 border border-zinc-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-zinc-400"
                              />
                            )}
                          </div>
                          {/* SKU */}
                          <div>
                            <label className="block text-xs text-zinc-500 mb-1">SKU</label>
                            <input
                              type="text"
                              value={variant.sku}
                              onChange={(e) => {
                                const v = [...form.variants];
                                v[idx] = { ...v[idx], sku: e.target.value };
                                setForm({ ...form, variants: v });
                              }}
                              placeholder="VX-W001-BLK"
                              className="w-full px-2 py-1.5 border border-zinc-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-zinc-400"
                            />
                          </div>
                          {/* Availability */}
                          <div>
                            <label className="block text-xs text-zinc-500 mb-1">Availability</label>
                            <button
                              type="button"
                              onClick={() => {
                                const v = [...form.variants];
                                v[idx] = { ...v[idx], inStock: !v[idx].inStock };
                                setForm({ ...form, variants: v });
                              }}
                              className={`w-full px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                (variant.inStock ?? true)
                                  ? "bg-green-100 text-green-700 border border-green-200"
                                  : "bg-red-100 text-red-600 border border-red-200"
                              }`}
                            >
                              {(variant.inStock ?? true) ? "Available" : "Out of Stock"}
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mb-3">
                          {/* Price */}
                          <div>
                            <label className="block text-xs text-zinc-500 mb-1">Price (leave blank for default)</label>
                            <input
                              type="number"
                              step="0.01"
                              value={variant.price ?? ""}
                              placeholder={String(form.price)}
                              onChange={(e) => {
                                const v = [...form.variants];
                                v[idx] = { ...v[idx], price: e.target.value ? parseFloat(e.target.value) : undefined };
                                setForm({ ...form, variants: v });
                              }}
                              className="w-full px-2 py-1.5 border border-zinc-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-zinc-400"
                            />
                          </div>
                          {/* Barcode */}
                          <div>
                            <label className="block text-xs text-zinc-500 mb-1">Barcode</label>
                            <input
                              type="text"
                              value={variant.barcode || ""}
                              onChange={(e) => {
                                const v = [...form.variants];
                                v[idx] = { ...v[idx], barcode: e.target.value || undefined };
                                setForm({ ...form, variants: v });
                              }}
                              className="w-full px-2 py-1.5 border border-zinc-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-zinc-400"
                            />
                          </div>
                        </div>

                        {/* Variant Images */}
                        <div>
                          <label className="block text-xs text-zinc-500 mb-1">
                            <ImagePlus size={12} className="inline mr-1" />
                            Images ({variant.images.length})
                          </label>
                          <div className="flex flex-wrap gap-2 mb-2">
                            {variant.images.map((img, imgIdx) => (
                              <div key={imgIdx} className="relative group">
                                <div className="w-16 h-16 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={img} alt="" className="w-full h-full object-cover" />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const v = [...form.variants];
                                    v[idx] = { ...v[idx], images: variant.images.filter((_, i) => i !== imgIdx) };
                                    setForm({ ...form, variants: v });
                                  }}
                                  className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X size={8} />
                                </button>
                              </div>
                            ))}
                          </div>
                          {/* Upload from device */}
                          <input
                            ref={(el) => { variantFileRefs.current[idx] = el; }}
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={async (e) => {
                              if (e.target.files && e.target.files.length > 0) {
                                const urls = await uploadFiles(e.target.files);
                                if (urls.length > 0) {
                                  const v = [...form.variants];
                                  v[idx] = { ...v[idx], images: [...variant.images, ...urls] };
                                  setForm({ ...form, variants: v });
                                }
                                e.target.value = "";
                              }
                            }}
                          />
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={() => variantFileRefs.current[idx]?.click()}
                            className={`flex items-center justify-center gap-1.5 px-3 py-2 mb-2 border-2 border-dashed border-zinc-300 rounded-lg hover:border-zinc-400 hover:bg-zinc-50 transition-colors ${uploading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                          >
                            <Upload size={12} className="text-zinc-500" />
                            <span className="text-xs text-zinc-600">{uploading ? "Uploading..." : "Upload from device"}</span>
                          </button>
                          {/* URL input */}
                          <div className="flex gap-2">
                            <input
                              type="text"
                              id={`variantImg-${idx}`}
                              placeholder="Or paste image URL"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  const val = (e.target as HTMLInputElement).value.trim();
                                  if (val) {
                                    const v = [...form.variants];
                                    v[idx] = { ...v[idx], images: [...variant.images, val] };
                                    setForm({ ...form, variants: v });
                                    (e.target as HTMLInputElement).value = "";
                                  }
                                }
                              }}
                              className="flex-1 px-2 py-1.5 border border-zinc-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-zinc-400"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const input = document.getElementById(`variantImg-${idx}`) as HTMLInputElement;
                                const val = input?.value.trim();
                                if (val) {
                                  const v = [...form.variants];
                                  v[idx] = { ...v[idx], images: [...variant.images, val] };
                                  setForm({ ...form, variants: v });
                                  input.value = "";
                                }
                              }}
                              className="px-2 py-1.5 bg-zinc-100 text-zinc-600 text-xs rounded-lg hover:bg-zinc-200"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}

                    <div className="px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-lg text-xs text-zinc-500">
                      {form.variants.filter(v => v.inStock !== false).length} available / {form.variants.length} total variants
                    </div>
                  </div>
                )}
              </div>

              {/* Inventory Section */}
              <div className="border-t pt-4 mt-2">
                <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Inventory & Status</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">SKU</label>
                    <input
                      type="text"
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                      placeholder="CK-W001"
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Vendor</label>
                    <input
                      type="text"
                      value={form.vendor}
                      onChange={(e) => setForm({ ...form, vendor: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                </div>

                {/* Shipping Dimensions for India Post */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Shipping Dimensions (India Post)</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">Weight (g)</label>
                      <input
                        type="number"
                        value={form.weight ?? ""}
                        onChange={(e) => setForm({ ...form, weight: e.target.value ? parseFloat(e.target.value) : undefined })}
                        placeholder="e.g. 350"
                        min="0"
                        className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">Length (cm)</label>
                      <input
                        type="number"
                        value={form.packageLength ?? ""}
                        onChange={(e) => setForm({ ...form, packageLength: e.target.value ? parseFloat(e.target.value) : undefined })}
                        placeholder="e.g. 14"
                        min="0"
                        className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">Breadth (cm)</label>
                      <input
                        type="number"
                        value={form.packageBreadth ?? ""}
                        onChange={(e) => setForm({ ...form, packageBreadth: e.target.value ? parseFloat(e.target.value) : undefined })}
                        placeholder="e.g. 9"
                        min="0"
                        className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">Height (cm)</label>
                      <input
                        type="number"
                        value={form.packageHeight ?? ""}
                        onChange={(e) => setForm({ ...form, packageHeight: e.target.value ? parseFloat(e.target.value) : undefined })}
                        placeholder="e.g. 3"
                        min="0"
                        className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">Used for India Post Excel export. Weight in grams, dimensions in cm.</p>
                </div>
                <div className="flex items-center gap-6 mt-4">
                  <label className="block text-xs font-medium text-zinc-600">Availability</label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, inStock: !form.inStock })}
                    className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors ${
                      form.inStock ? "bg-green-500" : "bg-red-400"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        form.inStock ? "translate-x-8" : "translate-x-1"
                      }`}
                    />
                  </button>
                  <span className={`text-sm font-semibold ${form.inStock ? "text-green-600" : "text-red-500"}`}>
                    {form.inStock ? "Available" : "Out of Stock"}
                  </span>
                </div>
                <div className="flex items-center gap-6 mt-4">
                  <label className="block text-xs font-medium text-zinc-600">Prepaid Only</label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, prepaidOnly: !form.prepaidOnly })}
                    className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors ${
                      form.prepaidOnly ? "bg-amber-500" : "bg-zinc-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        form.prepaidOnly ? "translate-x-8" : "translate-x-1"
                      }`}
                    />
                  </button>
                  <span className={`text-sm font-semibold ${form.prepaidOnly ? "text-amber-600" : "text-zinc-400"}`}>
                    {form.prepaidOnly ? "COD Disabled" : "COD Allowed"}
                  </span>
                </div>
                {!form.prepaidOnly && (
                  <div className="flex items-center gap-6 mt-4">
                    <label className="block text-xs font-medium text-zinc-600">Full COD</label>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, fullCod: !form.fullCod })}
                      className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors ${
                        form.fullCod ? "bg-green-500" : "bg-zinc-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                          form.fullCod ? "translate-x-8" : "translate-x-1"
                        }`}
                      />
                    </button>
                    <span className={`text-sm font-semibold ${form.fullCod ? "text-green-600" : "text-zinc-400"}`}>
                      {form.fullCod ? "No Advance Needed" : "₹50 Advance for COD"}
                    </span>
                  </div>
                )}
                {form.fullCod && !form.prepaidOnly && (
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Extra COD Charge</label>
                    <input
                      type="number"
                      value={form.fullCodCharge}
                      onChange={(e) => setForm({ ...form, fullCodCharge: Number(e.target.value) })}
                      className="w-24 px-3 py-1.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
                      placeholder="0"
                      min="0"
                    />
                  </div>
                )}
                {!form.fullCod && !form.prepaidOnly && (
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-zinc-600 mb-1">COD Advance (₹)</label>
                    <input
                      type="number"
                      value={form.codAdvance}
                      onChange={(e) => setForm({ ...form, codAdvance: Number(e.target.value) })}
                      className="w-24 px-3 py-1.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
                      placeholder="50"
                      min="0"
                    />
                  </div>
                )}
                <div className="flex items-center gap-4 mt-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Status</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className="px-3 py-1.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    >
                      <option value="active">Active</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 border border-zinc-300 rounded-lg hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 text-sm font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editing ? "Update Product" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Products Table */}
      {loading ? (
        <div className="text-center py-20 text-zinc-500">Loading products...</div>
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Product</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Status</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Availability</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Price</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Category</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Vendor</th>
                  <th className="text-right px-5 py-3 text-zinc-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filtered.map((product) => {
                  return (
                  <tr key={product._id} className={`hover:bg-zinc-50 ${product.hidden ? "opacity-50" : ""}`}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {product.images[0] && (
                          <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                            <Image src={product.images[0]} alt="" fill sizes="40px" className="object-cover" />
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="font-medium text-zinc-900">{product.name}</p>
                            {product.hidden && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 bg-zinc-100 rounded-full">
                                <EyeOff size={10} /> Hidden
                              </span>
                            )}
                          </div>
                          {product.sku && <p className="text-xs text-zinc-500">{product.sku}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full capitalize ${
                        product.status === "active" ? "bg-green-100 text-green-700"
                          : product.status === "draft" ? "bg-amber-100 text-amber-700"
                          : "bg-zinc-100 text-zinc-500"
                      }`}>
                        {product.status || "active"}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                        product.inStock
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}>
                        {product.inStock ? "Available" : "Out of Stock"}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="font-medium">{formatPrice(product.price)}</span>
                      {product.compareAtPrice && (
                        <span className="text-xs text-zinc-400 line-through ml-1">{formatPrice(product.compareAtPrice)}</span>
                      )}
                    </td>
                    <td className="px-5 py-3 capitalize">{product.category}</td>
                    <td className="px-5 py-3 text-zinc-500">{product.vendor || "—"}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleToggleHidden(product)}
                          title={product.hidden ? "Unhide product" : "Hide product"}
                          className={`p-1.5 rounded-lg transition-colors ${
                            product.hidden
                              ? "text-amber-600 bg-amber-50 hover:bg-amber-100"
                              : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100"
                          }`}
                        >
                          {product.hidden ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button
                          onClick={() => handleEdit(product)}
                          className="p-1.5 text-zinc-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(product._id)}
                          className="p-1.5 text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            search ? (
              <p className="text-center text-sm text-zinc-500 py-8">No products match your search</p>
            ) : (
              <div className="text-center py-10 px-4">
                <p className="text-sm text-zinc-500">No products yet. Add one, or start from the 12-toy starter catalogue.</p>
                <button
                  onClick={async () => {
                    setSeeding(true);
                    try {
                      const res = await fetch("/api/admin/seed-catalog", { method: "POST" });
                      const data = await res.json();
                      if (!res.ok) throw new Error(data.error || "Failed");
                      alert(`Added ${data.created} toys and ${data.reviewsAdded} reviews.`);
                      fetchProducts();
                    } catch (e) {
                      alert(`Could not load the starter toys: ${e instanceof Error ? e.message : e}`);
                    } finally {
                      setSeeding(false);
                    }
                  }}
                  disabled={seeding}
                  className="mt-4 px-5 py-2.5 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 disabled:opacity-50"
                >
                  {seeding ? "Loading…" : "Load starter toys"}
                </button>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
