"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Search, MapPin, AlertTriangle } from "lucide-react";

interface RestrictedPincode {
  _id: string;
  pincode: string;
  area: string;
  reason: string;
  createdAt: string;
}

export default function AdminPincodesPage() {
  const [pincodes, setPincodes] = useState<RestrictedPincode[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [newPincode, setNewPincode] = useState("");
  const [newArea, setNewArea] = useState("");
  const [newReason, setNewReason] = useState("COD not available");
  const [adding, setAdding] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [lookupResult, setLookupResult] = useState<{ city: string; state: string; district: string } | null>(null);
  const [error, setError] = useState("");

  const fetchPincodes = () => {
    setLoading(true);
    fetch("/api/pincode/list")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setPincodes(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchPincodes(); }, []);

  // Auto-lookup area when pincode is entered
  useEffect(() => {
    if (!/^\d{6}$/.test(newPincode)) {
      setLookupResult(null);
      return;
    }
    fetch(`/api/pincode?pincode=${newPincode}`)
      .then((r) => r.json())
      .then((data) => {
        if (!data.error && data.city) {
          setLookupResult({ city: data.city, state: data.state, district: data.district });
          setNewArea(`${data.city}, ${data.district}, ${data.state}`);
        }
      })
      .catch(() => {});
  }, [newPincode]);

  const addPincode = async () => {
    if (!/^\d{6}$/.test(newPincode)) {
      setError("Enter a valid 6-digit PIN code");
      return;
    }
    setAdding(true);
    setError("");
    try {
      const res = await fetch("/api/pincode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincode: newPincode, area: newArea, reason: newReason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add");
        return;
      }
      setNewPincode("");
      setNewArea("");
      setNewReason("COD not available");
      setLookupResult(null);
      setShowForm(false);
      fetchPincodes();
    } catch {
      setError("Failed to add pincode");
    } finally {
      setAdding(false);
    }
  };

  const deletePincode = async (pincode: string) => {
    if (!confirm(`Remove COD restriction for ${pincode}?`)) return;
    await fetch("/api/pincode", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pincode }),
    });
    fetchPincodes();
  };

  const filtered = pincodes.filter(
    (p) => p.pincode.includes(search) || p.area.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">COD Restricted Pincodes</h1>
          <p className="text-sm text-zinc-500">Manage PIN codes where Cash on Delivery is not available</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 transition-colors"
        >
          <Plus size={14} /> Add Pincode
        </button>
      </div>

      {showForm && (
        <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-zinc-900">Add Restricted Pincode</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="relative">
              <input
                type="text"
                placeholder="PIN Code"
                value={newPincode}
                onChange={(e) => setNewPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="w-full px-4 py-2.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
              {lookupResult && (
                <p className="text-xs text-green-600 mt-1">✓ {lookupResult.city}, {lookupResult.state}</p>
              )}
            </div>
            <input
              type="text"
              placeholder="Area (auto-filled)"
              value={newArea}
              onChange={(e) => setNewArea(e.target.value)}
              className="w-full px-4 py-2.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
            <input
              type="text"
              placeholder="Reason"
              value={newReason}
              onChange={(e) => setNewReason(e.target.value)}
              className="w-full px-4 py-2.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
            <button
              onClick={addPincode}
              disabled={adding}
              className="px-4 py-2.5 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
            >
              {adding ? "Adding..." : "Block COD"}
            </button>
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          placeholder="Search by pincode or area..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
        />
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-20 text-zinc-500">Loading...</div>
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50">
              <tr>
                <th className="text-left px-5 py-3 text-zinc-500 font-medium whitespace-nowrap">PIN Code</th>
                <th className="text-left px-5 py-3 text-zinc-500 font-medium whitespace-nowrap">Area</th>
                <th className="text-left px-5 py-3 text-zinc-500 font-medium whitespace-nowrap">Reason</th>
                <th className="text-left px-5 py-3 text-zinc-500 font-medium whitespace-nowrap">Added</th>
                <th className="text-right px-5 py-3 text-zinc-500 font-medium whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.map((p) => (
                <tr key={p._id} className="hover:bg-zinc-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2 whitespace-nowrap">
                      <MapPin size={14} className="text-red-500 shrink-0" />
                      <span className="font-mono font-semibold text-zinc-900">{p.pincode}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-zinc-600 whitespace-nowrap">{p.area || "—"}</td>
                  <td className="px-5 py-3">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-50 border border-red-200 text-red-700 rounded-full text-xs whitespace-nowrap">
                      <AlertTriangle size={10} /> {p.reason}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-zinc-400 text-xs whitespace-nowrap">
                    {new Date(p.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => deletePincode(p.pincode)}
                      className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-12">
              <MapPin size={32} className="text-zinc-300 mx-auto mb-3" />
              <p className="text-sm text-zinc-500">
                {search ? `No pincodes matching "${search}"` : "No restricted pincodes. All PIN codes can use COD."}
              </p>
            </div>
          )}
          {filtered.length > 0 && (
            <div className="px-5 py-3 border-t bg-zinc-50 text-xs text-zinc-500">
              {filtered.length} restricted pincode{filtered.length !== 1 ? "s" : ""}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
