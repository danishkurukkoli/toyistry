"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  LogOut,
  Menu,
  X,
  Store,
  Users,
  BarChart3,
  Settings,
  AlertTriangle,
  MessageSquare,
  ImageIcon,
  MapPin,
  FileSpreadsheet,
  Ticket,
} from "lucide-react";
import { AdminRoleProvider, type AdminRole } from "./role-context";
import { SaveStatusProvider } from "./save-status-context";

// ownerOnly items are hidden from workers (income / configuration).
const navItems = [
  { href: "/admin", label: "Home", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/abandoned", label: "Abandoned", icon: AlertTriangle },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquare },
  { href: "/admin/banners", label: "Banners", icon: ImageIcon },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket, ownerOnly: true },
  { href: "/admin/pincodes", label: "Pincodes", icon: MapPin },
  { href: "/admin/whatsapp-export", label: "WA Export", icon: FileSpreadsheet },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3, ownerOnly: true },
  { href: "/admin/settings", label: "Settings", icon: Settings, ownerOnly: true },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [role, setRole] = useState<AdminRole>("worker");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/check")
      .then(async (r) => {
        if (r.ok) {
          const data = await r.json();
          setRole(data.role === "owner" ? "owner" : "worker");
          setAuthenticated(true);
        } else {
          setAuthenticated(false);
        }
      })
      .catch(() => setAuthenticated(false));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (res.ok) {
      const data = await res.json();
      setRole(data.role === "owner" ? "owner" : "worker");
      setAuthenticated(true);
    } else {
      setError("Invalid username or password");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
  };

  // Loading
  if (authenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-100">
        <div className="animate-pulse text-zinc-500">Loading...</div>
      </div>
    );
  }

  // Login Screen
  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-100">
        <div className="w-full max-w-sm bg-white rounded-xl shadow-lg p-8">
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-zinc-900 rounded-lg flex items-center justify-center mx-auto mb-3">
              <Store size={20} className="text-white" />
            </div>
            <h1 className="text-xl font-bold text-zinc-900">Admin Login</h1>
            <p className="text-sm text-zinc-500 mt-1">Enter your admin password</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoCapitalize="none"
              autoCorrect="off"
              className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              autoFocus
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <button
              type="submit"
              className="w-full py-3 bg-zinc-900 text-white font-semibold rounded-lg hover:bg-zinc-800 transition-colors"
            >
              Sign In
            </button>
          </form>
        </div>
      </div>
    );
  }

  const visibleNav = navItems.filter((item) => role === "owner" || !item.ownerOnly);

  // Block workers from owner-only pages even via direct URL
  const activeOwnerOnly = navItems.find((i) => i.href === pathname)?.ownerOnly;
  const blocked = role !== "owner" && activeOwnerOnly;

  // Admin Dashboard
  return (
    <AdminRoleProvider role={role}>
    <SaveStatusProvider>
    <div className="min-h-screen bg-zinc-100 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-zinc-900 text-white transform transition-transform lg:translate-x-0 overflow-y-auto ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between h-16 px-6 border-b border-zinc-800">
          <Link href="/admin" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-white rounded flex items-center justify-center">
              <span className="text-zinc-900 font-bold text-xs">CK</span>
            </div>
            <span className="font-bold">Toyistry Admin</span>
          </Link>
          <button className="lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <nav className="px-4 py-6 space-y-1">
          {visibleNav.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-white/10 text-white"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <item.icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-zinc-800">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 text-sm text-zinc-400 hover:text-white transition-colors"
          >
            <Store size={16} /> View Store
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 text-sm text-zinc-400 hover:text-red-400 transition-colors w-full"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        <header className="h-16 bg-white border-b border-zinc-200 flex items-center px-6 gap-4 sticky top-0 z-30">
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu size={20} />
          </button>
          <h2 className="text-lg font-semibold text-zinc-900 capitalize">
            {pathname === "/admin" ? "Dashboard" : pathname.split("/").pop()}
          </h2>
        </header>
        <main className="flex-1 p-6">
          {blocked ? (
            <div className="max-w-md mx-auto mt-20 text-center">
              <AlertTriangle className="mx-auto mb-3 text-amber-500" size={32} />
              <h3 className="text-lg font-semibold text-zinc-900">Not available</h3>
              <p className="text-sm text-zinc-500 mt-1">
                This section is restricted to the store owner.
              </p>
              <Link href="/admin/orders" className="inline-block mt-4 text-sm font-medium text-zinc-900 underline">
                Go to Orders
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
    </SaveStatusProvider>
    </AdminRoleProvider>
  );
}
