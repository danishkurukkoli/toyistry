"use client";

import React, { useEffect, useState, useRef } from "react";
import { Plus, Trash2, Save, GripVertical, Eye, EyeOff, ImageIcon, Upload } from "lucide-react";

interface Banner {
  _id?: string;
  image: string;
  badge: string;
  title: string;
  highlight: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  ctaSecondaryLabel: string;
  ctaSecondaryHref: string;
  gradient: string;
  order: number;
  active: boolean;
}

const defaultBanner: Omit<Banner, "_id"> = {
  image: "",
  badge: "",
  title: "",
  highlight: "",
  description: "",
  ctaLabel: "Shop Now",
  ctaHref: "/products",
  ctaSecondaryLabel: "",
  ctaSecondaryHref: "",
  gradient: "from-slate-950/90 via-slate-950/70 to-transparent",
  order: 0,
  active: true,
};

const gradientOptions = [
  { label: "Dark Indigo", value: "from-indigo-950/90 via-indigo-950/70 to-transparent" },
  { label: "Dark Slate", value: "from-slate-950/90 via-slate-950/70 to-transparent" },
  { label: "Dark Blue", value: "from-blue-950/90 via-blue-950/70 to-transparent" },
  { label: "Dark Emerald", value: "from-emerald-950/90 via-emerald-950/70 to-transparent" },
  { label: "Dark Purple", value: "from-purple-950/90 via-purple-950/70 to-transparent" },
];

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [uploading, setUploading] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetIdx = useRef<number | null>(null);

  const handleImageUpload = async (file: File, idx: number) => {
    setUploading(idx);
    try {
      const formData = new FormData();
      formData.append("files", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok && data.urls?.[0]) {
        updateField(idx, "image", data.urls[0]);
      } else {
        alert(data.error || "Upload failed");
      }
    } catch {
      alert("Upload failed. Please try again.");
    }
    setUploading(null);
  };

  const load = async () => {
    const res = await fetch("/api/banners?all=true");
    const data = await res.json();
    setBanners(data);
    setLoading(false);
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional data fetch on mount
  useEffect(() => { load(); }, []);

  const handleSave = async (banner: Banner, idx: number) => {
    setSaving(banner._id || `new-${idx}`);
    if (banner._id) {
      await fetch("/api/banners", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(banner),
      });
    } else {
      await fetch("/api/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(banner),
      });
    }
    await load();
    setSaving(null);
    setEditIdx(null);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this banner?")) return;
    await fetch(`/api/banners?id=${id}`, { method: "DELETE" });
    await load();
  };

  const handleAdd = () => {
    setBanners([...banners, { ...defaultBanner, order: banners.length }]);
    setEditIdx(banners.length);
  };

  const handleToggle = async (banner: Banner) => {
    if (!banner._id) return;
    await fetch("/api/banners", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ _id: banner._id, active: !banner.active }),
    });
    await load();
  };

  const updateField = (idx: number, field: keyof Banner, value: string | number | boolean) => {
    const updated = [...banners];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (updated[idx] as any)[field] = value;
    setBanners(updated);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-zinc-200 rounded w-48 animate-pulse" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 bg-zinc-100 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Banner Management</h1>
          <p className="text-sm text-zinc-500 mt-1">Edit the homepage hero slideshow banners</p>
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800"
        >
          <Plus size={16} /> Add Banner
        </button>
      </div>

      {banners.length === 0 && (
        <div className="text-center py-16 text-zinc-400">
          <ImageIcon size={48} className="mx-auto mb-4 opacity-50" />
          <p>No banners yet. Add your first banner above.</p>
        </div>
      )}

      <div className="space-y-4">
        {banners.map((banner, idx) => (
          <div
            key={banner._id || `new-${idx}`}
            className={`bg-white rounded-xl border ${editIdx === idx ? "border-zinc-400 shadow-md" : "border-zinc-200"} overflow-hidden`}
          >
            {/* Header row */}
            <div className="flex items-center gap-3 px-4 py-3 bg-zinc-50 border-b border-zinc-200">
              <GripVertical size={16} className="text-zinc-400" />
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-zinc-900 truncate block">
                  {banner.title || "Untitled Banner"} {banner.highlight ? `— ${banner.highlight}` : ""}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleToggle(banner)}
                  className={`p-1.5 rounded ${banner.active ? "text-green-600" : "text-zinc-400"}`}
                  title={banner.active ? "Active" : "Inactive"}
                >
                  {banner.active ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
                <button
                  onClick={() => setEditIdx(editIdx === idx ? null : idx)}
                  className="px-3 py-1 text-xs font-medium bg-zinc-200 rounded hover:bg-zinc-300"
                >
                  {editIdx === idx ? "Collapse" : "Edit"}
                </button>
                {banner._id && (
                  <button
                    onClick={() => handleDelete(banner._id!)}
                    className="p-1.5 text-red-400 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Edit form */}
            {editIdx === idx && (
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Banner Image</label>
                  <div className="flex gap-2">
                    <input
                      value={banner.image}
                      onChange={(e) => updateField(idx, "image", e.target.value)}
                      placeholder="Paste image URL or upload below"
                      className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        uploadTargetIdx.current = idx;
                        fileInputRef.current?.click();
                      }}
                      disabled={uploading === idx}
                      className="flex items-center gap-1.5 px-4 py-2 bg-amber-50 border border-amber-200 text-amber-700 text-sm font-medium rounded-lg hover:bg-amber-100 disabled:opacity-50 transition-colors"
                    >
                      <Upload size={14} />
                      {uploading === idx ? "Uploading..." : "Upload"}
                    </button>
                  </div>
                  {banner.image && (
                    <img src={banner.image} alt="Preview" className="mt-2 h-32 w-full object-cover rounded-lg border border-zinc-200" />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Badge Text</label>
                    <input
                      value={banner.badge}
                      onChange={(e) => updateField(idx, "badge", e.target.value)}
                      placeholder="New Arrivals"
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Gradient Overlay</label>
                    <select
                      value={banner.gradient}
                      onChange={(e) => updateField(idx, "gradient", e.target.value)}
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    >
                      {gradientOptions.map((g) => (
                        <option key={g.value} value={g.value}>{g.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Title</label>
                    <input
                      value={banner.title}
                      onChange={(e) => updateField(idx, "title", e.target.value)}
                      placeholder="Toys That Spark Joy"
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Highlight Text</label>
                    <input
                      value={banner.highlight}
                      onChange={(e) => updateField(idx, "highlight", e.target.value)}
                      placeholder="Up to 30% Off"
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Description</label>
                  <textarea
                    value={banner.description}
                    onChange={(e) => updateField(idx, "description", e.target.value)}
                    rows={2}
                    placeholder="Short description..."
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Primary Button Label</label>
                    <input
                      value={banner.ctaLabel}
                      onChange={(e) => updateField(idx, "ctaLabel", e.target.value)}
                      placeholder="Shop Now"
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Primary Button Link</label>
                    <input
                      value={banner.ctaHref}
                      onChange={(e) => updateField(idx, "ctaHref", e.target.value)}
                      placeholder="/products"
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Secondary Button Label</label>
                    <input
                      value={banner.ctaSecondaryLabel}
                      onChange={(e) => updateField(idx, "ctaSecondaryLabel", e.target.value)}
                      placeholder="View All"
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Secondary Button Link</label>
                    <input
                      value={banner.ctaSecondaryHref}
                      onChange={(e) => updateField(idx, "ctaSecondaryHref", e.target.value)}
                      placeholder="/products"
                      className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={() => handleSave(banner, idx)}
                    disabled={saving !== null}
                    className="flex items-center gap-2 px-5 py-2 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 disabled:opacity-50"
                  >
                    <Save size={14} />
                    {saving ? "Saving..." : "Save Banner"}
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Hidden file input for image upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && uploadTargetIdx.current !== null) {
            handleImageUpload(file, uploadTargetIdx.current);
          }
          e.target.value = "";
        }}
      />
    </div>
  );
}
