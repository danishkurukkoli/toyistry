"use client";

import React, { useEffect, useState } from "react";
import { Search, Mail, Phone, IndianRupee, ShoppingCart, Eye, X } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { useIsOwner } from "../role-context";

interface Customer {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate?: string;
  tags: string[];
  notes: string;
  acceptsMarketing: boolean;
  status: string;
  createdAt: string;
}

export default function AdminCustomersPage() {
  const { formatPrice } = useSettings();
  const showMoney = useIsOwner(); // workers don't see customer spend
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Customer | null>(null);
  const [perPage, setPerPage] = useState(50);
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetch("/api/customers")
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setCustomers(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = search
    ? customers.filter(
        (c) =>
          `${c.firstName} ${c.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
          (c.email || "").toLowerCase().includes(search.toLowerCase()) ||
          (c.phone || "").includes(search)
      )
    : customers;

  // Search runs over the whole list, so a filter that shrinks the results below the
  // current page would otherwise strand the admin on an empty page.
  useEffect(() => { setPage(1); }, [search, perPage]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * perPage;
  const visible = filtered.slice(pageStart, pageStart + perPage);

  const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Customers</h1>
        <p className="text-sm text-zinc-500">{customers.length} total customers</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Total Customers</p>
          <p className="text-xl font-bold text-zinc-900 mt-1">{customers.length}</p>
        </div>
        {showMoney && (
          <div className="bg-white rounded-xl border border-zinc-200 p-4">
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Total Revenue</p>
            <p className="text-xl font-bold text-zinc-900 mt-1">{formatPrice(totalRevenue)}</p>
          </div>
        )}
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Returning</p>
          <p className="text-xl font-bold text-zinc-900 mt-1">
            {customers.filter((c) => c.totalOrders > 1).length}
          </p>
        </div>
        {showMoney && (
          <div className="bg-white rounded-xl border border-zinc-200 p-4">
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Avg Lifetime Value</p>
            <p className="text-xl font-bold text-zinc-900 mt-1">
              {formatPrice(customers.length > 0 ? totalRevenue / customers.length : 0)}
            </p>
          </div>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
        />
      </div>

      {/* Customer Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="text-lg font-semibold">{selected.firstName} {selected.lastName}</h3>
              <button onClick={() => setSelected(null)} className="p-1 hover:bg-zinc-100 rounded-lg">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-zinc-500 uppercase mb-1">Email</p>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Mail size={12} className="text-zinc-400 shrink-0" />
                    <p className="text-sm truncate">{selected.email}</p>
                  </div>
                </div>
                {selected.phone && (
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500 uppercase mb-1">Phone</p>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Phone size={12} className="text-zinc-400 shrink-0" />
                      <p className="text-sm truncate">{selected.phone}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-zinc-50 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <ShoppingCart size={12} className="text-zinc-500" />
                    <p className="text-xs text-zinc-500">Total Orders</p>
                  </div>
                  <p className="text-lg font-bold">{selected.totalOrders}</p>
                </div>
                {showMoney && (
                  <div className="bg-zinc-50 rounded-lg p-3">
                    <div className="flex items-center gap-1.5 mb-1">
                      <IndianRupee size={12} className="text-zinc-500" />
                      <p className="text-xs text-zinc-500">Total Spent</p>
                    </div>
                    <p className="text-lg font-bold">{formatPrice(selected.totalSpent)}</p>
                  </div>
                )}
              </div>

              <div>
                <p className="text-xs text-zinc-500 uppercase mb-1">Status</p>
                <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full ${
                  selected.status === "active" ? "bg-green-100 text-green-700" : "bg-zinc-100 text-zinc-600"
                }`}>
                  {selected.status}
                </span>
                {selected.acceptsMarketing && (
                  <span className="inline-block ml-2 px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
                    Subscribed to marketing
                  </span>
                )}
              </div>

              {selected.tags.length > 0 && (
                <div>
                  <p className="text-xs text-zinc-500 uppercase mb-1">Tags</p>
                  <div className="flex flex-wrap gap-1">
                    {selected.tags.map((tag) => (
                      <span key={tag} className="px-2 py-0.5 text-xs bg-zinc-100 text-zinc-600 rounded-full">{tag}</span>
                    ))}
                  </div>
                </div>
              )}

              {selected.notes && (
                <div>
                  <p className="text-xs text-zinc-500 uppercase mb-1">Notes</p>
                  <p className="text-sm text-zinc-700">{selected.notes}</p>
                </div>
              )}

              <p className="text-xs text-zinc-400">
                Customer since {new Date(selected.createdAt).toLocaleDateString()}
                {selected.lastOrderDate && ` · Last order ${new Date(selected.lastOrderDate).toLocaleDateString()}`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Customers Table */}
      {loading ? (
        <div className="text-center py-20 text-zinc-500">Loading customers...</div>
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Customer</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Email</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Orders</th>
                  {showMoney && <th className="text-left px-5 py-3 text-zinc-500 font-medium">Spent</th>}
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Status</th>
                  <th className="text-right px-5 py-3 text-zinc-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {visible.map((customer) => (
                  <tr key={customer._id} className="hover:bg-zinc-50">
                    <td className="px-5 py-3">
                      <p className="font-medium text-zinc-900">{customer.firstName} {customer.lastName}</p>
                    </td>
                    <td className="px-5 py-3 text-zinc-500">{customer.email}</td>
                    <td className="px-5 py-3">{customer.totalOrders}</td>
                    {showMoney && <td className="px-5 py-3 font-medium">{formatPrice(customer.totalSpent)}</td>}
                    <td className="px-5 py-3">
                      <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full ${
                        customer.status === "active" ? "bg-green-100 text-green-700" : "bg-zinc-100 text-zinc-600"
                      }`}>
                        {customer.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => setSelected(customer)}
                        className="p-1.5 text-zinc-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                      >
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <p className="text-center text-sm text-zinc-500 py-8">
              {search ? "No customers match your search" : "No customers yet. Customers are created when orders are placed."}
            </p>
          )}

          {filtered.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-t border-zinc-200">
              <div className="flex items-center gap-2">
                <label htmlFor="cust-per-page" className="text-sm text-zinc-500">Show</label>
                <select
                  id="cust-per-page"
                  value={perPage}
                  onChange={(e) => setPerPage(Number(e.target.value))}
                  className="px-3 py-2 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  {[50, 100, 150, 200].map((n) => (
                    <option key={n} value={n}>{n} per page</option>
                  ))}
                </select>
                <span className="text-sm text-zinc-500">
                  {pageStart + 1}&ndash;{pageStart + visible.length} of {filtered.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="px-3 py-2 text-sm border border-zinc-300 rounded-lg hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Prev
                </button>
                <span className="text-sm text-zinc-500">Page {safePage} of {totalPages}</span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="px-3 py-2 text-sm border border-zinc-300 rounded-lg hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
