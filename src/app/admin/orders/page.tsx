"use client";

import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import Image from "next/image";
import { Eye, X, Search, Download, FileText, Calendar, Package, Truck, CheckCircle, Clock, XCircle, Copy, Phone, Mail, MapPin, ExternalLink, Trash2, Pencil, Save, ScanBarcode, Loader2 } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { code128Svg } from "@/lib/barcode";
import { useIsOwner } from "../role-context";
import { useSaveStatus } from "../save-status-context";
import * as XLSX from "xlsx";

interface OrderItem {
  productId: string;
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
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  status: string;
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
  paymentMethod?: string;
  paymentId?: string;
  advance?: number;
  codCharge?: number;
  razorpayOrderId?: string;
  trackingId?: string;
  trackingUrl?: string;
  courierName?: string;
  createdAt: string;
  updatedAt: string;
}

const statusConfig: Record<string, { color: string; bg: string; icon: typeof Clock }> = {
  pending: { color: "text-amber-700", bg: "bg-amber-50 border-amber-200", icon: Clock },
  processing: { color: "text-blue-700", bg: "bg-blue-50 border-blue-200", icon: Package },
  shipped: { color: "text-indigo-700", bg: "bg-indigo-50 border-indigo-200", icon: Truck },
  delivered: { color: "text-green-700", bg: "bg-green-50 border-green-200", icon: CheckCircle },
  cancelled: { color: "text-red-700", bg: "bg-red-50 border-red-200", icon: XCircle },
  "no response": { color: "text-rose-700", bg: "bg-rose-50 border-rose-200", icon: XCircle },
  "on hold": { color: "text-purple-700", bg: "bg-purple-50 border-purple-200", icon: Clock },
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function formatTime(d: string) {
  return new Date(d).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}
function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
function normalisePhone(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.startsWith("91") && d.length === 12) return d.slice(2);
  if (d.startsWith("0") && d.length === 11) return d.slice(1);
  return d || raw.trim();
}
function splitMobileNumbers(phone?: string): [string, string] {
  if (!phone) return ["", ""];
  const parts = phone.split(/[,/;|\n]+/).map((p) => p.trim()).filter(Boolean);
  return [normalisePhone(parts[0] || phone.trim()), parts[1] ? normalisePhone(parts[1]) : ""];
}
export default function AdminOrdersPage() {
  const { formatPrice: formatCurrency } = useSettings();
  const showMoney = useIsOwner(); // workers don't see on-screen ₹ amounts
  const { runSave } = useSaveStatus();
  // `pageOrders` holds only the current page's rows — the table, search, filters
  // and sort are all server-side now (see /api/orders) so the browser never has
  // to load the entire order history just to render one page.
  const [pageOrders, setPageOrders] = useState<Order[]>([]);
  // Every order object we've ever fetched (any page, or an on-demand "all matching"
  // fetch for bulk actions), keyed by id — lets bulk actions resolve a selection that
  // spans multiple pages back into full Order objects.
  const [orderCache, setOrderCache] = useState<Record<string, Order>>({});
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  // Server caps `limit` at 200, so keep the options within that.
  const [pageSize, setPageSize] = useState(50);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [stats, setStats] = useState<{
    statusCounts: Record<string, number>;
    totalOrders: number;
    totalRevenue: number;
    todayOrders: number;
    todayRevenue: number;
    productNames: string[];
  }>({ statusCounts: {}, totalOrders: 0, totalRevenue: 0, todayOrders: 0, todayRevenue: 0, productNames: [] });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Order | null>(null);
  const [filter, setFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState(""); // debounced value actually sent to the server
  const [dateRange, setDateRange] = useState<"all" | "today" | "yesterday" | "week" | "month" | "custom">("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest" | "lowest" | "product" | "recentlyUpdated">("newest");
  const [paymentFilter, setPaymentFilter] = useState<"all" | "prepaid" | "cod">("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [productSort, setProductSort] = useState("");
  const [copied, setCopied] = useState("");
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState<{
    firstName: string; lastName: string; phone: string;
    address: string; apartment: string; city: string; district: string; state: string; zip: string;
    total: number;
  } | null>(null);
  const [exportModal, setExportModal] = useState<{ orders: Order[]; label: string } | null>(null);
  const [productSummaryModal, setProductSummaryModal] = useState<{ orders: Order[] } | null>(null);
  const [barcodeModal, setBarcodeModal] = useState(false);
  const [barcodeInitial, setBarcodeInitial] = useState<Record<string, string>>({});
  const [filledOrderIds, setFilledOrderIds] = useState<Set<string>>(new Set());
  const [barcodeSearch, setBarcodeSearch] = useState("");
  const [isSavingBarcodes, setIsSavingBarcodes] = useState(false);
  const pendingBarcodesRef = useRef<Record<string, string>>({});
  const barcodeRefs = useRef<Record<string, HTMLInputElement | null>>({});
  // Debounce the search box so every keystroke doesn't trigger a server round-trip.
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Build the query params for the current filter/search/sort state. `paginate: false`
  // is used by bulk actions (Add Barcodes, Labels) that need every matching order,
  // not just the visible page.
  const buildParams = useCallback((opts?: { paginate?: boolean }) => {
    const params = new URLSearchParams();
    if (filter !== "all") params.set("status", filter);
    if (paymentFilter !== "all") params.set("payment", paymentFilter);
    if (search.trim()) params.set("search", search.trim());
    if (productSort) params.set("product", productSort);
    if (dateRange !== "all") {
      if (dateRange === "custom") {
        if (customFrom) { const from = new Date(customFrom); from.setHours(0, 0, 0, 0); params.set("dateFrom", from.toISOString()); }
        if (customTo) { const to = new Date(customTo); to.setHours(23, 59, 59, 999); params.set("dateTo", to.toISOString()); }
      } else if (dateRange === "yesterday") {
        const start = new Date(); start.setDate(start.getDate() - 1); start.setHours(0, 0, 0, 0);
        const end = new Date(start); end.setHours(23, 59, 59, 999);
        params.set("dateFrom", start.toISOString());
        params.set("dateTo", end.toISOString());
      } else {
        const start = new Date();
        if (dateRange === "today") start.setHours(0, 0, 0, 0);
        else if (dateRange === "week") start.setDate(start.getDate() - 7);
        else if (dateRange === "month") start.setMonth(start.getMonth() - 1);
        params.set("dateFrom", start.toISOString());
      }
    }
    params.set("sort", sortBy);
    if (opts?.paginate !== false) {
      params.set("page", String(page));
      params.set("limit", String(pageSize));
    }
    return params;
  }, [filter, paymentFilter, search, productSort, dateRange, customFrom, customTo, sortBy, page, pageSize]);

  const cacheOrders = (list: Order[]) => {
    setOrderCache((prev) => {
      const next = { ...prev };
      list.forEach((o) => { next[o._id] = o; });
      return next;
    });
  };

  const fetchOrders = useCallback(() => {
    setLoading(true);
    const params = buildParams();
    fetch(`/api/orders?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (data && Array.isArray(data.orders)) {
          setPageOrders(data.orders);
          setTotalCount(data.total || 0);
          cacheOrders(data.orders);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [buildParams]);

  // Fetch every order matching the current filters (ignoring pagination) — used
  // for bulk actions that need to act on the full filtered set, not just one page.
  const fetchAllMatching = async (): Promise<Order[]> => {
    const params = buildParams({ paginate: false });
    const res = await fetch(`/api/orders?${params.toString()}`);
    const data = await res.json();
    const list: Order[] = Array.isArray(data) ? data : [];
    cacheOrders(list);
    return list;
  };

  const fetchStats = useCallback(() => {
    fetch("/api/orders/stats")
      .then((r) => r.json())
      .then((data) => { if (!data.error) setStats(data); })
      .catch(() => {});
  }, []);

  // Reset to page 1 whenever a filter changes (but not when the page itself changes).
  useEffect(() => {
    setPage(1);
  }, [filter, paymentFilter, search, productSort, dateRange, customFrom, customTo, sortBy, pageSize]);

  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, filter, paymentFilter, search, productSort, dateRange, customFrom, customTo, sortBy]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Lock body scroll when drawer is open & reset edit mode
  useEffect(() => {
    if (selected) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    setEditing(false);
    setEditData(null);
    return () => { document.body.style.overflow = ""; };
  }, [selected]);

  const updateOrder = async (orderId: string, data: Record<string, unknown>) => {
    // Optimistic local update — no refetch, no scroll reset.
    // Stamp updatedAt now so the "Recently updated" sort reflects the change immediately
    // (the server bumps updatedAt too, so a later refetch stays consistent).
    const patch = { ...data, updatedAt: new Date().toISOString() };
    setPageOrders((prev) => prev.map((o) => o._id === orderId ? { ...o, ...patch } as Order : o));
    setOrderCache((prev) => (prev[orderId] ? { ...prev, [orderId]: { ...prev[orderId], ...patch } as Order } : prev));
    if (selected?._id === orderId) {
      setSelected((prev) => prev ? { ...prev, ...patch } as Order : prev);
    }
    // Report saving/saved/error in the shared autosave pill.
    await runSave(async () => {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to save order");
    });
  };

  const updateStatus = async (orderId: string, status: string) => {
    await updateOrder(orderId, { status });
    fetchStats(); // status counts changed
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 2000);
  };

  // The table renders exactly what the server sent for this page — filtering,
  // search, date range, product filter and sort all happen server-side now.
  const filtered = pageOrders;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  // Status counts, totals and the product-filter dropdown all come from the
  // lightweight /api/orders/stats endpoint — a handful of aggregations instead
  // of transferring the entire order history.
  const allProductNames = stats.productNames;
  const statusCounts = stats.statusCounts;
  const totalRevenue = stats.totalRevenue;

  // Ordered status list: known statuses first, then any extras from data
  const allStatuses = useMemo(() => {
    const known = ["pending", "processing", "shipped", "delivered", "cancelled", "no response", "on hold"];
    const extra = Object.keys(statusCounts).filter((s) => !known.includes(s));
    return [...known.filter((s) => statusCounts[s]), ...extra];
  }, [statusCounts]);

  // Selection helpers — selection is a plain id Set that can span pages; full
  // Order objects for bulk actions are resolved from orderCache, not `filtered`.
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const allPageSelected = pageOrders.length > 0 && pageOrders.every((o) => selectedIds.has(o._id));
  const toggleSelectAll = () => {
    const pageIds = pageOrders.map((o) => o._id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) pageIds.forEach((id) => next.delete(id));
      else pageIds.forEach((id) => next.add(id));
      return next;
    });
  };
  const selectedOrders = Array.from(selectedIds).map((id) => orderCache[id]).filter(Boolean) as Order[];

  // ── WhatsApp-style drag-to-select ──
  // Press a checkbox and drag across rows to select/deselect a whole range at once
  // (bounded to the current page).
  const orderIds = useMemo(() => pageOrders.map((o) => o._id), [pageOrders]);
  const orderIdsRef = useRef<string[]>([]);
  orderIdsRef.current = orderIds;
  const dragRef = useRef<{ anchor: number; last: number; mode: "add" | "remove"; base: Set<string>; moved: boolean } | null>(null);
  const justDraggedRef = useRef(false);
  const [dragSelecting, setDragSelecting] = useState(false);

  const applyDragRange = useCallback((currentIndex: number) => {
    const d = dragRef.current;
    if (!d) return;
    if (currentIndex !== d.anchor) d.moved = true;
    if (currentIndex === d.last) return;
    d.last = currentIndex;
    if (!d.moved) return; // still hovering the anchor row; a plain click handles that
    const ids = orderIdsRef.current;
    const lo = Math.min(d.anchor, currentIndex);
    const hi = Math.max(d.anchor, currentIndex);
    const next = new Set(d.base);
    for (let i = lo; i <= hi; i++) {
      const id = ids[i];
      if (!id) continue;
      if (d.mode === "add") next.add(id); else next.delete(id);
    }
    setSelectedIds(next);
  }, []);

  const onDragMove = useCallback((e: PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const row = el?.closest("[data-order-index]");
    if (!row) return;
    const idx = parseInt(row.getAttribute("data-order-index") || "", 10);
    if (!Number.isNaN(idx)) applyDragRange(idx);
  }, [applyDragRange]);

  const onDragEnd = useCallback(() => {
    const moved = dragRef.current?.moved;
    dragRef.current = null;
    setDragSelecting(false);
    document.body.style.userSelect = "";
    window.removeEventListener("pointermove", onDragMove);
    window.removeEventListener("pointerup", onDragEnd);
    window.removeEventListener("pointercancel", onDragEnd);
    // A drag that moved shouldn't also fire the checkbox's click-to-toggle.
    if (moved) {
      justDraggedRef.current = true;
      setTimeout(() => { justDraggedRef.current = false; }, 0);
    }
  }, [onDragMove]);

  const startDragSelect = (index: number) => {
    const id = orderIdsRef.current[index];
    if (!id) return;
    dragRef.current = {
      anchor: index,
      last: index,
      mode: selectedIds.has(id) ? "remove" : "add",
      base: new Set(selectedIds),
      moved: false,
    };
    document.body.style.userSelect = "none";
    setDragSelecting(true);
    window.addEventListener("pointermove", onDragMove);
    window.addEventListener("pointerup", onDragEnd);
    window.addEventListener("pointercancel", onDragEnd);
  };

  // Build HTML for shipping labels
  const buildLabelHtml = (data: Order[], format: "post" | "normal") => {
    const STORE_FROM = `TOYISTRY\nKURUKKOL\nVALAVANNUR PO\n676551\nMALAPPURAM\nKERALA\n9148628774`;
    const labelDate = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });

    const pages = data.map((o) => {
      const [mobile1, mobile2] = splitMobileNumbers(o.customer.phone);
      const name = `${o.customer.firstName} ${o.customer.lastName}`.trim();
      const addr = `${o.shippingAddress.address}${o.shippingAddress.apartment ? `, ${o.shippingAddress.apartment}` : ""}`.trim();
      const district = o.shippingAddress.district || o.shippingAddress.city || "";
      const city = o.shippingAddress.city || "";
      const state = o.shippingAddress.state || "";
      const pincode = o.shippingAddress.zip || "";
      // "cod" is the only actual cash-on-delivery value ever stored — everything
      // else (online, cashfree, razorpay, phonepe_reconciled_*, ...) was paid
      // upfront through some gateway, so a denylist here is more robust than an
      // allowlist that has to be kept in sync with every gateway we add.
      const payMode = o.paymentMethod === "cod" ? "COD" : "PREPAID";
      const advance = o.advance || 0;
      const balance = Math.max(0, o.total - advance);
      const itemsDesc = o.items.map((i) => {
        const v = [i.selectedColor, i.selectedSize].filter(Boolean).join("/");
        return `${i.name || ""}${v ? ` (${v})` : ""} x${i.quantity}`;
      }).filter(Boolean).join(", ");

      const headerRow = format === "post" ? `
        <tr class="header-row">
          <td><span class="small-label">Customer ID:</span>1367201383</td>
          <td><span class="small-label">Date</span>${labelDate}</td>
          <td><span class="small-label">Mode Of Payment:</span>${payMode}</td>
        </tr>` : "";

      // India Post article number, printed as a scannable Code 128 symbol at the very
      // top of the label. Allocated ahead of the export, so this is always present.
      const article = o.trackingId || "";
      const barcodeBlock = article
        ? `<div class="barcode-block">
             ${code128Svg(article, { moduleWidth: 1.75, height: 75 })}
             <div class="barcode-text">${escapeHtml(article)}</div>
           </div>`
        : "";

      return `
        <div class="page">
          ${barcodeBlock}
          <table class="label-table">
            ${headerRow}
            <tr>
              <td colspan="3" class="to-section">
                <b>TO</b><br/>
                <b>Name :</b> &nbsp;${escapeHtml(name)}<br/>
                <b>Address :</b> &nbsp;${escapeHtml(addr)}${city ? `, ${escapeHtml(city)}` : ""}<br/>
                <b>District :</b>${escapeHtml(district)}<br/>
                <b>State :</b> ${escapeHtml(state)}<br/>
                <b>Pincode :</b>${escapeHtml(pincode)}<br/>
                <b>Mobile number 1 :</b>${escapeHtml(mobile1)}<br/>
                ${mobile2 ? `<b>Mobile Number 2 :</b> ${escapeHtml(mobile2)}<br/>` : ""}
                <br/>
                ${itemsDesc ? `<span class="variant-info">${escapeHtml(itemsDesc)}</span>` : ""}
              </td>
            </tr>
            <tr class="bottom-row">
              <td colspan="2" class="from-section">
                <b>FROM:</b><br/>
                <pre class="from-text">${escapeHtml(STORE_FROM)}</pre>
              </td>
              <td class="amount-section">
                ${payMode === "COD" ? `<span class="amount-label">Amount To Be<br/>Collected</span><span class="amount-value">${balance}</span>` : `<span class="amount-value prepaid-label">PREPAID</span>`}
              </td>
            </tr>
          </table>
        </div>`;
    }).join("");

    return `<!doctype html><html><head><meta charset="utf-8"/><title>shipping-labels-${new Date().toISOString().slice(0, 10)}</title>
<style>
  /* A4, one label per sheet. Margin is 0 at the @page level and applied as padding
     on .page instead: a 100vh page inside a margined @page resolves to the FULL
     sheet height, so the label ends up taller than the printable area and spills a
     second, near-empty page. Explicit mm here keeps it to exactly one page. */
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; color: #000; }
  .page { page-break-after: always; width: 210mm; height: 297mm; overflow: hidden;
          display: flex; flex-direction: column; padding: 10mm; }
  .page:last-child { page-break-after: auto; }
  .barcode-block { text-align: center; flex-shrink: 0; padding-bottom: 2mm; border-bottom: 2px solid #000; margin-bottom: 3mm; }
  .barcode-block svg { display: block; margin: 0 auto; max-width: 100%; height: auto; }
  .barcode-text { font-family: "Courier New", monospace; font-size: 20px; font-weight: bold; letter-spacing: 3px; margin-top: 4px; }
  .label-table { width: 100%; border-collapse: collapse; border: 2px solid #000; flex: 1; display: table; font-weight: bold; }
  .label-table td { border: 1px solid #000; vertical-align: top; }
  .header-row td { padding: 8px 14px; font-size: 26px; width: 33.33%; }
  .small-label { font-size: 14px; font-weight: normal; color: #333; display: block; }
  .to-section { font-size: 30px; line-height: 1.5; padding: 16px 20px; height: 100%; }
  .variant-info { font-size: 26px; font-weight: normal; }
  .bottom-row td { vertical-align: top; }
  /* FROM kept small — it only matters for returns, so the recipient address and the
     COD amount get the space instead. */
  .from-section { font-size: 13px; line-height: 1.3; padding: 8px 12px; width: 58%; }
  .from-text { font-family: Arial, sans-serif; font-size: 13px; font-weight: normal; margin: 3px 0 0 0; white-space: pre-line; }
  .amount-section { text-align: center; vertical-align: middle !important; padding: 14px; }
  .amount-label { font-size: 20px; display: block; margin-bottom: 8px; }
  .amount-value { font-size: 110px; font-weight: 900; line-height: 1; display: block; }
  .prepaid-label { font-size: 48px; }
</style></head><body>${pages}</body></html>`;
  };

  /**
   * Assign India Post article numbers to any of these orders that don't have one,
   * so every printed label carries a real, scannable barcode without anyone typing
   * it in. Returns the orders with their numbers filled in, or null if allocation
   * failed (range exhausted) — in which case nothing should be printed, because a
   * label without a valid barcode is worse than no label.
   */
  const allocateBarcodes = async (data: Order[]): Promise<Order[] | null> => {
    const missing = data.filter((o) => !o.trackingId);
    if (missing.length === 0) return data;

    // Article numbers are only spent on orders being dispatched, so anything not in
    // Processing is filtered out before we ask. The server enforces this too — this
    // check just lets us warn before printing rather than after.
    const notProcessing = missing.filter((o) => o.status !== "processing");
    if (notProcessing.length === missing.length) {
      alert(
        `No barcodes were assigned — barcodes are only issued for orders in Processing.\n\n` +
          `${notProcessing.length} order(s) here are still ${[...new Set(notProcessing.map((o) => o.status))].join("/")}. ` +
          `Move them to Processing first, then export again.`
      );
      return null;
    }
    try {
      const res = await fetch("/api/barcodes/allocate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds: missing.filter((o) => o.status === "processing").map((o) => o._id) }),
      });
      const result = await res.json();
      if (!res.ok) {
        alert(result.error || "Could not allocate barcodes.");
        return null;
      }
      const assigned: Record<string, string> = result.assigned || {};
      // Reflect the new numbers locally so the table and any re-export stay in sync.
      setPageOrders((prev) => prev.map((o) => (assigned[o._id] ? { ...o, trackingId: assigned[o._id] } as Order : o)));
      setOrderCache((prev) => {
        const next = { ...prev };
        for (const [id, code] of Object.entries(assigned)) {
          if (next[id]) next[id] = { ...next[id], trackingId: code } as Order;
        }
        return next;
      });
      if (notProcessing.length > 0) {
        alert(
          `${Object.keys(assigned).length} label(s) will carry a barcode.\n\n` +
            `${notProcessing.length} order(s) will print WITHOUT one because they aren't in Processing ` +
            `(${[...new Set(notProcessing.map((o) => o.status))].join(", ")}).`
        );
      }
      if (typeof result.remaining === "number" && result.remaining < 250) {
        alert(`Heads up: only ${result.remaining} India Post barcodes left in the allocated range.`);
      }
      return data.map((o) => (assigned[o._id] ? { ...o, trackingId: assigned[o._id] } as Order : o));
    } catch {
      alert("Could not allocate barcodes. Please try again.");
      return null;
    }
  };

  // Export as PDF (opens print dialog)
  const exportPDF = async (data: Order[], format: "post" | "normal") => {
    if (data.length === 0) return;
    const withCodes = await allocateBarcodes(data);
    if (!withCodes) return;
    const html = buildLabelHtml(withCodes, format);
    const printWindow = window.open("", "_blank");
    if (!printWindow) { alert("Please allow pop-ups to export PDF."); return; }
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 300);
  };

  // Export as DOCX (HTML-based .doc file)
  const exportDOCX = async (data: Order[], format: "post" | "normal") => {
    if (data.length === 0) return;
    const withCodes = await allocateBarcodes(data);
    if (!withCodes) return;
    const html = buildLabelHtml(withCodes, format);
    const blob = new Blob([
      `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">\n<head><meta charset="utf-8"/><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml></head>\n<body>${html}</body></html>`
    ], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `shipping-labels-${new Date().toISOString().slice(0, 10)}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // India Post Excel export — 49-column format matching the India Post bulk SPP template
  const exportIndiaPost = async (ordersToExportRaw: Order[]) => {
    if (ordersToExportRaw.length === 0) return;
    // The manifest's BARCODE NO column must carry the real article number, so
    // allocate here too rather than uploading a sheet full of blanks.
    const ordersToExport = await allocateBarcodes(ordersToExportRaw);
    if (!ordersToExport) return;

    const productIds = [...new Set(ordersToExport.flatMap((o) => o.items.map((i) => i.productId)))];
    const productMap: Record<string, { weight?: number; packageLength?: number; packageBreadth?: number; packageHeight?: number }> = {};
    try {
      // Include hidden products — an order can contain a product hidden after purchase,
      // and its weight/dimensions are still needed for the shipping manifest.
      const res = await fetch("/api/products?includeHidden=true");
      if (res.ok) {
        const products = await res.json();
        products.forEach((p: { _id: string; weight?: number; packageLength?: number; packageBreadth?: number; packageHeight?: number }) => {
          if (productIds.includes(p._id)) {
            productMap[p._id] = { weight: p.weight, packageLength: p.packageLength, packageBreadth: p.packageBreadth, packageHeight: p.packageHeight };
          }
        });
      }
    } catch {}

    // Sender constants — update these in settings if they change
    const SENDER_NAME = "TOYISTRY";
    const SENDER_MOBILE = "9148628774";
    const SENDER_CITY = "MALAPPURAM";
    const SENDER_STATE = "KERALA";
    const SENDER_PINCODE = "676551";
    const SENDER_EMAIL = "";
    const SENDER_ADD1 = "KURUKKOL";
    const SENDER_ADD2 = "VALAVANNUR";
    const SENDER_ADD3 = "MALAPPURAM - 676551";

    // Fetch official India Post post office names — DB-cached, falls back to postal API for new pincodes
    const uniquePincodes = [...new Set(ordersToExport.map((o) => o.shippingAddress.zip).filter(Boolean))];
    const pincodeToCity: Record<string, string> = {};
    try {
      const res = await fetch("/api/postal-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincodes: uniquePincodes }),
      });
      if (res.ok) {
        const data = await res.json();
        Object.assign(pincodeToCity, data.receiverCities);
      }
    } catch {}

    const rows = ordersToExport.map((o, idx) => {
      const [mobile1, mobile2] = splitMobileNumbers(o.customer.phone);
      const name = `${o.customer.firstName} ${o.customer.lastName}`.trim().slice(0, 50);
      const addLine1 = (o.shippingAddress.address || "").slice(0, 50);
      const addLine2 = (o.shippingAddress.apartment || o.shippingAddress.address || "").slice(0, 50);
      const addLine3 = (o.shippingAddress.district || o.shippingAddress.city || "").slice(0, 50);
      const pincode = o.shippingAddress.zip || "";
      const city = pincodeToCity[pincode] || (o.shippingAddress.city || o.shippingAddress.district || "").toUpperCase();
      const state = (o.shippingAddress.state || "").toUpperCase();
      const isCod = o.paymentMethod === "cod";
      const codValue = isCod ? Math.max(0, o.total - (o.advance || 0)) : 0;

      let totalWeight = 0;
      let pkgLength = 0;
      let pkgBreadth = 0;
      let pkgHeight = 0;
      for (const item of o.items) {
        const prod = productMap[item.productId];
        if (prod) {
          if (prod.weight) totalWeight += prod.weight * item.quantity;
          // Footprint: take the max across all items
          if (prod.packageLength) pkgLength = Math.max(pkgLength, prod.packageLength);
          if (prod.packageBreadth) pkgBreadth = Math.max(pkgBreadth, prod.packageBreadth);
          // Height: stack items on top of each other (height × quantity per item)
          if (prod.packageHeight) pkgHeight += prod.packageHeight * item.quantity;
        }
      }

      // Columns A–AU (47 cols) — India Post bulk SPP Cash template (updated format)
      return {
        "SERIAL NUMBER": idx + 1,                    // A
        "BARCODE NO": o.trackingId || "",             // B
        "PHYSICAL WEIGHT": totalWeight > 0 ? totalWeight : 100, // C
        "SHAPE OF ARTICLE": "NROL",                  // D
        "LENGTH": pkgLength || "",                    // E
        "BREADTH/DIAMETER": pkgBreadth || "",         // F
        "HEIGHT": pkgHeight || "",                    // G
        "PRIORITY FLAG": false,                       // H
        "DELIVERY INSTRUCTION": "",                   // I
        "INSTRUCTION RTS": "",                        // J
        "SENDER NAME": SENDER_NAME,                   // K
        "SENDER COMPANY": "",                         // L
        "SENDER ADD LINE 1": SENDER_ADD1,             // M
        "SENDER ADD LINE 2": SENDER_ADD2,             // N
        "SENDER CITY": SENDER_CITY,                   // O
        "SENDER STATE": SENDER_STATE,                 // P
        "SENDER PINCODE": SENDER_PINCODE,             // Q
        "SENDER EMAILID": SENDER_EMAIL,               // R
        "SENDER ALT CONTACT": "",                     // S
        "SENDER KYC": "",                             // T
        "SENDER TAX REFERENCE": "",                   // U
        "RECEIVER NAME": name,                        // V
        "RECEIVER COMPANY": "",                       // W
        "RECEIVER ADD LINE 1": addLine1,              // X
        "RECEIVER ADD LINE 2": addLine2,              // Y
        "RECEIVER CITY": city,                        // Z
        "RECEIVER STATE": state,                      // AA
        "RECEIVER PINCODE": pincode,                  // AB
        "RECEIVER EMAILID": o.customer.email || "",   // AC
        "RECEIVER ALT CONTACT": mobile2 || "",        // AD
        "RECEIVER KYC": "",                           // AE
        "RECEIVER TAX REFERENCE": "",                 // AF
        "ALT ADDRESS FLAG": false,                    // AG
        "PICKUP ADDRESS FLAG": false,                 // AH
        "DROP OFF PINCODE": "",                       // AI
        "SENDER MOBILE NO": SENDER_MOBILE,            // AJ
        "RECEIVER MOBILE NO": mobile1,                // AK
        "PREPAYMENT CODE": "",                        // AL
        "VALUE OF PREPAYMENT": "",                    // AM
        "CODR/COD": isCod ? "cod" : "",               // AN
        "VALUE FOR CODR/COD": codValue || "",         // AO
        "INSURANCE TYPE": "",                         // AP
        "VALUE OF INSURANCE": "",                     // AQ
        "ACK": false,                                 // AR
        "REGISTRATION": false,                        // AS
        "OTP BASED DELIVERY": false,                  // AT
        "BULK REFERENCE": "",                         // AU
      };
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "India Post");
    XLSX.writeFile(wb, `india-post-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // Open barcode modal — pre-populate with existing tracking IDs
  const openBarcodeModal = (ordersForBarcode: Order[]) => {
    const initial: Record<string, string> = {};
    ordersForBarcode.forEach((o) => { initial[o._id] = o.trackingId || ""; });
    setBarcodeInitial(initial);
    // Mark orders that already have a tracking ID as filled
    setFilledOrderIds(new Set(ordersForBarcode.filter((o) => o.trackingId).map((o) => o._id)));
    setBarcodeSearch("");
    pendingBarcodesRef.current = {};
    setBarcodeModal(true);
  };

  // Upload all pending barcodes at once, then close
  const saveAndCloseBarcodeModal = async () => {
    const pending = pendingBarcodesRef.current;
    const entries = Object.entries(pending);
    if (entries.length > 0) {
      setIsSavingBarcodes(true);
      await Promise.all(
        entries.map(([orderId, trackingId]) =>
          fetch(`/api/orders/${orderId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ trackingId }),
          })
        )
      );
      setPageOrders((prev) => prev.map((o) => pending[o._id] !== undefined ? { ...o, trackingId: pending[o._id] } as Order : o));
      setOrderCache((prev) => {
        const next = { ...prev };
        for (const [id, trackingId] of entries) {
          if (next[id]) next[id] = { ...next[id], trackingId };
        }
        return next;
      });
      setIsSavingBarcodes(false);
    }
    pendingBarcodesRef.current = {};
    setBarcodeModal(false);
  };

  // Close without saving
  const closeBarcodeModal = () => {
    pendingBarcodesRef.current = {};
    setBarcodeSearch("");
    setFilledOrderIds(new Set());
    setBarcodeModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Orders</h1>
          <p className="text-sm text-zinc-500">{stats.totalOrders} total orders{showMoney ? ` · ${formatCurrency(totalRevenue)} total revenue` : ""}</p>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && (
            <>
              <button
                onClick={async () => {
                  if (!confirm(`Delete ${selectedIds.size} order(s)? This cannot be undone.`)) return;
                  const confirmation = prompt(`Type "DELETE" to confirm deletion of ${selectedIds.size} order(s):`);
                  if (confirmation !== "DELETE") {
                    alert("Deletion cancelled. You must type DELETE exactly.");
                    return;
                  }
                  const res = await fetch("/api/orders", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ids: Array.from(selectedIds) }),
                  });
                  if (res.ok) {
                    setSelectedIds(new Set());
                    fetchOrders();
                    fetchStats();
                  } else { alert("Failed to delete"); }
                }}
                className="flex items-center gap-2 px-4 py-2 text-red-700 bg-red-50 border border-red-200 text-sm font-medium rounded-lg hover:bg-red-100 transition-colors"
              >
                <Trash2 size={14} /> Delete ({selectedIds.size})
              </button>
              <button
                onClick={() => setExportModal({ orders: selectedOrders, label: `${selectedIds.size} selected` })}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-50 transition-colors"
              >
                <FileText size={14} /> Labels ({selectedIds.size})
              </button>
              <button
                onClick={() => setProductSummaryModal({ orders: selectedOrders })}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-50 transition-colors"
              >
                <Package size={14} /> Summary ({selectedIds.size})
              </button>
              <select
                defaultValue=""
                onChange={async (e) => {
                  const newStatus = e.target.value;
                  if (!newStatus) return;
                  if (!confirm(`Change ${selectedIds.size} order(s) to "${newStatus}"?`)) { e.target.value = ""; return; }
                  const ids = Array.from(selectedIds);
                  // Optimistic update all selected
                  setPageOrders((prev) => prev.map((o) => ids.includes(o._id) ? { ...o, status: newStatus } : o));
                  setOrderCache((prev) => {
                    const next = { ...prev };
                    for (const id of ids) if (next[id]) next[id] = { ...next[id], status: newStatus };
                    return next;
                  });
                  // Send updates to server
                  await Promise.all(ids.map((id) => fetch(`/api/orders/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus }) })));
                  setSelectedIds(new Set());
                  fetchStats();
                  e.target.value = "";
                }}
                className="px-3 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg cursor-pointer focus:outline-none"
              >
                <option value="" disabled>Move to...</option>
                {["pending", "processing", "shipped", "delivered", "cancelled", "no response", "on hold"].map((s) => (
                  <option key={s} value={s} className="text-black bg-white">{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </>
          )}
          <button
            onClick={async () => {
              setBulkLoading(true);
              const all = await fetchAllMatching();
              setBulkLoading(false);
              openBarcodeModal(all);
            }}
            disabled={bulkLoading}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors"
          >
            {bulkLoading ? <><Loader2 size={14} className="animate-spin" /> Loading...</> : <><ScanBarcode size={14} /> Add Barcodes</>}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="bg-white rounded-xl border border-zinc-200 p-4">
          <p className="text-xs text-zinc-500 mb-1">Today</p>
          {showMoney ? (
            <>
              <p className="text-lg font-bold text-zinc-900">{formatCurrency(stats.todayRevenue)}</p>
              <p className="text-xs text-zinc-400">{stats.todayOrders} orders</p>
            </>
          ) : (
            <>
              <p className="text-lg font-bold text-zinc-900">{stats.todayOrders}</p>
              <p className="text-xs text-zinc-400">orders today</p>
            </>
          )}
        </div>
        {allStatuses.map((s) => {
          const count = statusCounts[s] || 0;
          const cfg = statusConfig[s] || { color: "text-zinc-700", bg: "bg-zinc-50 border-zinc-200", icon: Clock };
          const Icon = cfg.icon;
          return (
            <button key={s} onClick={() => setFilter(s === filter ? "all" : s)} className={`rounded-xl border p-4 text-left transition-colors ${filter === s ? cfg.bg + " border" : "bg-white border-zinc-200 hover:border-zinc-300"}`}>
              <div className="flex items-center gap-2 mb-1">
                <Icon size={14} className={cfg.color} />
                <p className="text-xs text-zinc-500 capitalize">{s}</p>
              </div>
              <p className="text-lg font-bold text-zinc-900">{count}</p>
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by order #, customer, email, or product..."
            className="w-full pl-10 pr-4 py-2.5 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
            className="px-3 py-2.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
          >
            <option value="all">All time</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="week">Last 7 days</option>
            <option value="month">Last 30 days</option>
            <option value="custom">Custom range</option>
          </select>
          {dateRange === "custom" && (
            <>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="px-3 py-2.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
              <span className="self-center text-xs text-zinc-400">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="px-3 py-2.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </>
          )}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="recentlyUpdated">Recently updated</option>
            <option value="highest">Highest total</option>
            <option value="lowest">Lowest total</option>
            <option value="product">By Product Name</option>
          </select>
          <select
            value={productSort}
            onChange={(e) => setProductSort(e.target.value)}
            className="px-3 py-2.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900 max-w-[180px]"
          >
            <option value="">All Products</option>
            {allProductNames.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as typeof paymentFilter)}
            className="px-3 py-2.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
          >
            <option value="all">All Payments</option>
            <option value="prepaid">Prepaid only</option>
            <option value="cod">COD only</option>
          </select>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex gap-2 flex-wrap">
        {[
          { key: "all", label: "All", count: stats.totalOrders },
          { key: "processing,shipped,no response,on hold", label: "Active", count: (statusCounts["processing"] || 0) + (statusCounts["shipped"] || 0) + (statusCounts["no response"] || 0) + (statusCounts["on hold"] || 0) },
          ...allStatuses.map((s) => ({ key: s, label: s, count: statusCounts[s] || 0 })),
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-full capitalize transition-colors ${
              filter === f.key ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
            }`}
          >
            {f.label} ({f.count})
          </button>
        ))}
      </div>

      {/* Order Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={() => setSelected(null)}>
          <div className="bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {/* Drawer Header */}
            <div className="sticky top-0 z-10 bg-white border-b px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-zinc-900">{selected.orderNumber}</h3>
                <p className="text-xs text-zinc-500">{formatDate(selected.createdAt)} at {formatTime(selected.createdAt)}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 hover:bg-zinc-100 rounded-lg">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Status */}
              <div className={`flex items-center justify-between p-4 rounded-xl border ${statusConfig[selected.status]?.bg || "bg-zinc-50 border-zinc-200"}`}>
                <div className="flex items-center gap-3">
                  {(() => { const Icon = statusConfig[selected.status]?.icon || Clock; return <Icon size={20} className={statusConfig[selected.status]?.color || "text-zinc-500"} />; })()}
                  <div>
                    <p className="text-sm font-semibold capitalize">{selected.status}</p>
                    <p className="text-xs text-zinc-500">Last updated {formatDate(selected.updatedAt || selected.createdAt)}</p>
                  </div>
                </div>
                <select
                  value={selected.status}
                  onChange={(e) => updateStatus(selected._id, e.target.value)}
                  className="px-3 py-1.5 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  {["pending", "processing", "shipped", "delivered", "cancelled", "no response", "on hold"].map((s) => (
                    <option key={s} value={s} className="capitalize">{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                  ))}
                </select>
              </div>

              {/* Edit Toggle */}
              <div className="flex justify-end">
                {!editing ? (
                  <button
                    onClick={() => {
                      setEditing(true);
                      setEditData({
                        firstName: selected.customer.firstName,
                        lastName: selected.customer.lastName,
                        phone: selected.customer.phone || "",
                        address: selected.shippingAddress.address,
                        apartment: selected.shippingAddress.apartment || "",
                        city: selected.shippingAddress.city,
                        district: selected.shippingAddress.district || "",
                        state: selected.shippingAddress.state,
                        zip: selected.shippingAddress.zip,
                        total: selected.total,
                      });
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-600 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors"
                  >
                    <Pencil size={12} /> Edit Details
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setEditing(false); setEditData(null); }}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-600 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors"
                    >
                      <X size={12} /> Cancel
                    </button>
                    <button
                      onClick={() => {
                        if (!editData) return;
                        updateOrder(selected._id, {
                          customer: { ...selected.customer, firstName: editData.firstName, lastName: editData.lastName, phone: editData.phone },
                          shippingAddress: { address: editData.address, apartment: editData.apartment, city: editData.city, district: editData.district, state: editData.state, zip: editData.zip },
                          total: editData.total,
                        });
                        setEditing(false);
                        setEditData(null);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-colors"
                    >
                      <Save size={12} /> Save
                    </button>
                  </div>
                )}
              </div>

              {/* Customer Info */}
              <div className="bg-zinc-50 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Customer</h4>
                {editing && editData ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <input value={editData.firstName} onChange={(e) => setEditData({ ...editData, firstName: e.target.value })} placeholder="First name" className="px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                      <input value={editData.lastName} onChange={(e) => setEditData({ ...editData, lastName: e.target.value })} placeholder="Last name" className="px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                    </div>
                    <input value={editData.phone} onChange={(e) => setEditData({ ...editData, phone: e.target.value })} placeholder="Phone" className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-zinc-900">{selected.customer.firstName} {selected.customer.lastName}</p>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-zinc-600">
                        <Mail size={14} className="text-zinc-400" />
                        <span>{selected.customer.email}</span>
                        <button onClick={() => copyToClipboard(selected.customer.email, "email")} className="p-0.5 hover:bg-zinc-200 rounded">
                          <Copy size={12} className="text-zinc-400" />
                        </button>
                        {copied === "email" && <span className="text-xs text-green-600">Copied!</span>}
                      </div>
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
                  </>
                )}
              </div>

              {/* Shipping Address */}
              <div className="bg-zinc-50 rounded-xl p-4 space-y-2">
                <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Shipping Address</h4>
                {editing && editData ? (
                  <div className="space-y-2">
                    <input value={editData.address} onChange={(e) => setEditData({ ...editData, address: e.target.value })} placeholder="Address" className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                    <input value={editData.apartment} onChange={(e) => setEditData({ ...editData, apartment: e.target.value })} placeholder="Apartment, suite, etc." className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                    <div className="grid grid-cols-2 gap-2">
                      <input value={editData.city} onChange={(e) => setEditData({ ...editData, city: e.target.value })} placeholder="City" className="px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                      <input value={editData.district} onChange={(e) => setEditData({ ...editData, district: e.target.value })} placeholder="District" className="px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input value={editData.state} onChange={(e) => setEditData({ ...editData, state: e.target.value })} placeholder="State" className="px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                      <input value={editData.zip} onChange={(e) => setEditData({ ...editData, zip: e.target.value })} placeholder="Pincode" className="px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 text-sm text-zinc-700">
                    <MapPin size={14} className="text-zinc-400 mt-0.5 shrink-0" />
                    <div>
                      <p>{selected.shippingAddress.address}{selected.shippingAddress.apartment && `, ${selected.shippingAddress.apartment}`}</p>
                      <p>{selected.shippingAddress.city}{selected.shippingAddress.district && `, ${selected.shippingAddress.district}`}, {selected.shippingAddress.state} {selected.shippingAddress.zip}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Items with Images */}
              <div>
                <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Items ({selected.items.reduce((s, i) => s + i.quantity, 0)})</h4>
                <div className="space-y-3">
                  {selected.items.map((item, i) => (
                    <div key={i} className="flex items-center gap-3 bg-white border border-zinc-200 rounded-xl p-3">
                      <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                        {item.image ? (
                          <Image src={item.image} alt={item.name} fill sizes="56px" className="object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-300">
                            <Package size={20} />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-zinc-900 truncate">{item.name}</p>
                        <div className="flex gap-2 text-xs text-zinc-500">
                          <span>Qty: {item.quantity}</span>
                          {item.selectedColor && <span>· {item.selectedColor}</span>}
                          {item.selectedSize && <span>· {item.selectedSize}</span>}
                        </div>
                      </div>
                      {showMoney && (
                        <div className="text-right shrink-0">
                          <p className="text-sm font-semibold text-zinc-900">{formatCurrency(item.price * item.quantity)}</p>
                          {item.quantity > 1 && <p className="text-xs text-zinc-400">{formatCurrency(item.price)} each</p>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              {showMoney && (
              <div className="bg-zinc-50 rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-sm"><span className="text-zinc-500">Subtotal</span><span>{formatCurrency(selected.subtotal)}</span></div>
                <div className="flex justify-between text-sm"><span className="text-zinc-500">Shipping</span><span>{selected.shipping === 0 ? <span className="text-green-600">Free</span> : formatCurrency(selected.shipping)}</span></div>
                <div className="flex justify-between text-sm"><span className="text-zinc-500">Tax</span><span>{formatCurrency(selected.tax)}</span></div>
                <hr className="border-zinc-200" />
                <div className="flex justify-between items-center text-base font-bold pt-1">
                  <span>Total</span>
                  {editing && editData ? (
                    <input type="number" value={editData.total} onChange={(e) => setEditData({ ...editData, total: Number(e.target.value) })} className="w-28 px-3 py-1 border border-zinc-300 rounded-lg text-sm text-right font-bold focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                  ) : (
                    <span>{formatCurrency(selected.total)}</span>
                  )}
                </div>
              </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const o = selected;
                    const itemsHtml = o.items.map(i => {
                      const v = [i.selectedColor, i.selectedSize].filter(Boolean).join(' / ');
                      return `<div class="item"><span class="item-name">${i.name}</span>${v ? `<span class="item-variant"> — ${v}</span>` : ''}<span class="item-qty"> x${i.quantity}</span></div>`;
                    }).join('');
                    const w = window.open('', '_blank', 'width=450,height=500');
                    if (w) {
                      w.document.write(`<html><head><title>Label - ${o.orderNumber}</title><style>body{font-family:monospace;padding:24px;font-size:14px;line-height:1.8}h2{margin:0 0 4px;font-size:11px;color:#888;text-transform:uppercase;letter-spacing:1px}.name{font-size:18px;font-weight:bold}.order{margin-top:16px;padding-top:12px;border-top:1px dashed #ccc;font-size:12px;color:#666}.items{margin-top:16px;padding-top:12px;border-top:1px dashed #ccc}.items h2{margin-bottom:8px}.item{font-size:13px;line-height:1.6;padding:2px 0}.item-name{font-weight:bold}.item-variant{color:#555}.item-qty{color:#888}@media print{body{padding:12px}}</style></head><body><h2>Ship To</h2><div class="name">${o.customer.firstName} ${o.customer.lastName}</div><div>${o.shippingAddress.address}${o.shippingAddress.apartment ? ', ' + o.shippingAddress.apartment : ''}</div><div>${o.shippingAddress.city}${o.shippingAddress.district ? ', ' + o.shippingAddress.district : ''}, ${o.shippingAddress.state} ${o.shippingAddress.zip}</div>${o.customer.phone ? '<div>' + o.customer.phone + '</div>' : ''}<div class="order">${o.orderNumber} · ${formatDate(o.createdAt)}</div><div class="items"><h2>Items</h2>${itemsHtml}</div></body></html>`);
                      w.document.close();
                      w.print();
                    }
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <Truck size={14} /> Print Label
                </button>
                <button
                  onClick={() => {
                    const o = selected;
                    const text = `${o.customer.firstName} ${o.customer.lastName}\n${o.shippingAddress.address}${o.shippingAddress.apartment ? ', ' + o.shippingAddress.apartment : ''}\n${o.shippingAddress.city}${o.shippingAddress.district ? ', ' + o.shippingAddress.district : ''}, ${o.shippingAddress.state} ${o.shippingAddress.zip}`;
                    navigator.clipboard.writeText(text);
                    setCopied("address");
                    setTimeout(() => setCopied(""), 2000);
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white border border-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-50 transition-colors"
                >
                  <Copy size={14} /> {copied === "address" ? "Copied!" : "Copy Address"}
                </button>
              </div>

              {/* Shipping & Tracking */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
                <p className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Shipping & Tracking</p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-blue-600 mb-1">Courier Partner</label>
                    <select
                      defaultValue={selected.courierName || ""}
                      onChange={(e) => {
                        const courier = e.target.value;
                        const trackingUrls: Record<string, string> = {
                          "Delhivery": "https://www.delhivery.com/tracking",
                          "India Post": "https://www.indiapost.gov.in/",
                          "DTDC": "https://www.dtdc.com/track-your-shipment/",
                        };
                        updateOrder(selected._id, {
                          courierName: courier,
                          trackingUrl: trackingUrls[courier] || "",
                        });
                      }}
                      className="w-full px-3 py-2 border border-blue-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select courier...</option>
                      <option value="Delhivery">Delhivery</option>
                      <option value="India Post">India Post</option>
                      <option value="DTDC">DTDC</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-blue-600 mb-1">Tracking ID / AWB Number</label>
                    <input
                      type="text"
                      defaultValue={selected.trackingId || ""}
                      onBlur={(e) => {
                        if (e.target.value !== (selected.trackingId || "")) {
                          updateOrder(selected._id, { trackingId: e.target.value });
                        }
                      }}
                      placeholder="Enter tracking / AWB number"
                      className="w-full px-3 py-2 border border-blue-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                {selected.courierName && selected.trackingId && (
                  <div className="flex items-center gap-2 pt-1 text-xs text-blue-700">
                    <Truck size={12} />
                    <span className="font-medium">{selected.courierName}</span>
                    <span>·</span>
                    <span>{selected.trackingId}</span>
                  </div>
                )}
              </div>

              {/* Payment */}
              <div className="text-xs text-zinc-500 space-y-1">
                <div className="flex items-center gap-1">
                  <Calendar size={12} /> Order placed on {formatDate(selected.createdAt)} at {formatTime(selected.createdAt)}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {selected.paymentMethod === "cod" && (selected.advance || 0) > 0 ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-700 rounded-full text-xs font-medium">
                      {showMoney ? `COD · Advance ₹${selected.advance} · Collect ₹${(selected.total - (selected.advance || 0)).toFixed(0)}` : "COD · Advance paid"}
                    </span>
                  ) : selected.paymentMethod === "cod" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-50 border border-green-200 text-green-700 rounded-full text-xs font-medium">
                      {showMoney ? `Full COD · Collect ₹${selected.total.toFixed(0)}` : "Full COD"}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 border border-blue-200 text-blue-700 rounded-full text-xs font-medium">
                      <CheckCircle size={10} /> {showMoney ? `Prepaid · ₹${selected.total.toFixed(0)} Paid` : "Prepaid"}
                    </span>
                  )}
                </div>
                {selected.paymentId && (
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-400">Payment ID: {selected.paymentId}</span>
                    <button
                      onClick={() => { navigator.clipboard.writeText(selected.paymentId || ""); setCopied("pay"); setTimeout(() => setCopied(""), 1500); }}
                      className="text-zinc-400 hover:text-zinc-600"
                      title="Copy Payment ID"
                    >
                      <Copy size={10} />
                    </button>
                    {copied === "pay" && <span className="text-green-600 text-xs">Copied!</span>}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Orders Table */}
      {loading ? (
        <div className="text-center py-20 text-zinc-500">Loading orders...</div>
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="px-3 py-3">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleSelectAll}
                      className="accent-zinc-900 w-4 h-4 rounded"
                    />
                  </th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Order</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">{sortBy === "recentlyUpdated" ? "Updated" : "Date"}</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Customer</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Products</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">{showMoney ? "Total" : "Payment"}</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">Status</th>
                  <th className="text-right px-5 py-3 text-zinc-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y divide-zinc-100 ${dragSelecting ? "select-none cursor-grabbing" : ""}`}>
                {filtered.map((order, index) => {
                  const cfg = statusConfig[order.status] || statusConfig.pending;
                  const Icon = cfg.icon;
                  return (
                    <tr key={order._id} data-order-index={index} className={`hover:bg-zinc-50 cursor-pointer ${selectedIds.has(order._id) ? "bg-blue-50" : ""}`} onClick={() => { if (justDraggedRef.current) return; setSelected(order); }}>
                      <td
                        className="px-3 py-3 cursor-pointer select-none"
                        style={{ touchAction: "none" }}
                        title="Click to select · drag to select many"
                        onClick={(e) => e.stopPropagation()}
                        onPointerDown={(e) => { e.stopPropagation(); startDragSelect(index); }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedIds.has(order._id)}
                          onChange={() => { if (justDraggedRef.current) return; toggleSelect(order._id); }}
                          className="accent-zinc-900 w-4 h-4 rounded"
                        />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${order.trackingId ? "bg-green-500" : "bg-red-400"}`} title={order.trackingId ? `Tracking: ${order.trackingId}` : "No tracking added"} />
                          <p className="font-semibold text-zinc-900">{order.orderNumber}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        {sortBy === "recentlyUpdated" ? (
                          <>
                            <p className="text-zinc-700">{timeAgo(order.updatedAt || order.createdAt)}</p>
                            <p className="text-xs text-zinc-400">{formatDate(order.updatedAt || order.createdAt)}</p>
                          </>
                        ) : (
                          <>
                            <p className="text-zinc-700">{formatDate(order.createdAt)}</p>
                            <p className="text-xs text-zinc-400">{formatTime(order.createdAt)}</p>
                          </>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-medium text-zinc-900">{order.customer.firstName} {order.customer.lastName}</p>
                        <p className="text-xs text-zinc-500">{order.customer.email}</p>
                      </td>
                      <td className="px-5 py-3">
                        <div className="max-w-[200px]">
                          {order.items.slice(0, 2).map((item, i) => (
                            <p key={i} className="text-xs text-zinc-600 truncate">{item.name} ×{item.quantity}</p>
                          ))}
                          {order.items.length > 2 && (
                            <p className="text-xs text-zinc-400">+{order.items.length - 2} more</p>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        {showMoney && <p className="font-semibold text-zinc-900">{formatCurrency(order.total)}</p>}
                        <p className={`text-xs font-medium ${order.paymentMethod === "cod" ? ((order.advance || 0) > 0 ? "text-amber-600" : "text-green-600") : "text-blue-600"}`}>
                          {order.paymentMethod === "cod"
                            ? ((order.advance || 0) > 0 ? (showMoney ? `COD · Paid ₹${order.advance}` : "COD · Advance paid") : "Full COD")
                            : "Prepaid"}
                        </p>
                      </td>
                      <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={order.status}
                          onChange={(e) => updateStatus(order._id, e.target.value)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-full capitalize border ${cfg.bg} ${cfg.color} cursor-pointer focus:outline-none focus:ring-2 focus:ring-zinc-900`}
                        >
                          {["pending", "processing", "shipped", "delivered", "cancelled", "no response", "on hold"].map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelected(order); }}
                          className="p-2 text-zinc-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-12">
              <Package size={32} className="text-zinc-300 mx-auto mb-3" />
              <p className="text-sm text-zinc-500">
                {search ? `No orders matching "${search}"` : filter === "all" ? "No orders yet. Orders will appear here when customers checkout." : `No ${filter} orders`}
              </p>
            </div>
          )}
          {filtered.length > 0 && (
            <div className="px-5 py-3 border-t bg-zinc-50 text-xs text-zinc-500 flex flex-wrap items-center justify-between gap-3">
              <span>
                Showing {(page - 1) * pageSize + 1}–{(page - 1) * pageSize + filtered.length} of {totalCount} orders
                {showMoney && ` · Page total: ${formatCurrency(filtered.reduce((s, o) => s + o.total, 0))}`}
              </span>
              <div className="flex items-center gap-2">
                <select
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  aria-label="Orders per page"
                  className="px-2 py-1.5 border border-zinc-300 rounded-lg bg-white text-xs focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  {[50, 100, 150, 200].map((n) => (
                    <option key={n} value={n}>{n} per page</option>
                  ))}
                </select>
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-3 py-1.5 border border-zinc-300 rounded-lg bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-zinc-100 transition-colors"
                >
                  Prev
                </button>
                <span>Page {page} of {totalPages}</span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="px-3 py-1.5 border border-zinc-300 rounded-lg bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-zinc-100 transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {/* Export Format Modal */}
      {exportModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50" onClick={() => setExportModal(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b">
              <h3 className="text-lg font-bold text-zinc-900">Export Shipping Labels</h3>
              <p className="text-sm text-zinc-500">{exportModal.orders.length} order(s) — {exportModal.label}</p>
            </div>
            <div className="px-6 py-5 space-y-3">
              <p className="text-sm font-medium text-zinc-700 mb-1">Choose format:</p>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Post Format (with Customer ID, Contract ID)</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => { exportPDF(exportModal.orders, "post"); setExportModal(null); }}
                    className="flex-1 py-2.5 text-sm font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors"
                  >
                    PDF
                  </button>
                  <button
                    onClick={() => { exportDOCX(exportModal.orders, "post"); setExportModal(null); }}
                    className="flex-1 py-2.5 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    DOCX
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Normal Format (without header row)</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => { exportPDF(exportModal.orders, "normal"); setExportModal(null); }}
                    className="flex-1 py-2.5 text-sm font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors"
                  >
                    PDF
                  </button>
                  <button
                    onClick={() => { exportDOCX(exportModal.orders, "normal"); setExportModal(null); }}
                    className="flex-1 py-2.5 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    DOCX
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">India Post Upload</p>
                <button
                  onClick={() => { exportIndiaPost(exportModal.orders); setExportModal(null); }}
                  className="w-full py-2.5 text-sm font-medium bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Download size={14} /> Download Excel (.xlsx)
                </button>
              </div>
            </div>
            <div className="px-6 py-3 border-t bg-zinc-50">
              <button
                onClick={() => setExportModal(null)}
                className="w-full py-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Summary Modal */}
      {productSummaryModal && (() => {
        const selOrders = productSummaryModal.orders;
        const productMap = new Map<string, { key: string; name: string; image: string; quantity: number; colors: Map<string, number> }>();
        let codCount = 0;
        let prepaidCount = 0;
        for (const order of selOrders) {
          if (order.paymentMethod === "cod") codCount++;
          else prepaidCount++;
          for (const item of order.items) {
            const key = item.productId || item.name;
            let existing = productMap.get(key);
            if (!existing) {
              existing = { key, name: item.name, image: item.image, quantity: 0, colors: new Map() };
              productMap.set(key, existing);
            }
            existing.quantity += item.quantity;
            if (item.selectedColor) {
              existing.colors.set(item.selectedColor, (existing.colors.get(item.selectedColor) || 0) + item.quantity);
            }
          }
        }
        const productList = Array.from(productMap.values()).sort((a, b) => b.quantity - a.quantity);
        const totalUnits = productList.reduce((s, p) => s + p.quantity, 0);

        return (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50" onClick={() => setProductSummaryModal(null)}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden flex flex-col max-h-[85vh]" onClick={(e) => e.stopPropagation()}>
              <div className="px-6 py-4 border-b flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-zinc-900">Selected Orders Summary</h3>
                  <p className="text-sm text-zinc-500">{selOrders.length} order(s) selected</p>
                </div>
                <button onClick={() => setProductSummaryModal(null)} className="p-1.5 hover:bg-zinc-100 rounded-lg">
                  <X size={18} />
                </button>
              </div>

              <div className="px-6 py-4 grid grid-cols-2 gap-3 border-b bg-zinc-50">
                <div className="bg-white border border-zinc-200 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-green-600">{codCount}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">COD Orders</p>
                </div>
                <div className="bg-white border border-zinc-200 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-blue-600">{prepaidCount}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">Prepaid Orders</p>
                </div>
              </div>

              <div className="px-6 py-4 overflow-y-auto flex-1">
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">
                  Products ({totalUnits} unit{totalUnits === 1 ? "" : "s"} across {productList.length} product{productList.length === 1 ? "" : "s"})
                </p>
                <div className="space-y-2">
                  {productList.map((p) => {
                    const colorEntries = Array.from(p.colors.entries()).sort((a, b) => b[1] - a[1]);
                    return (
                      <div key={p.key} className="flex items-start gap-3 py-1">
                        {p.image && (
                          <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                            <Image src={p.image} alt="" fill sizes="40px" className="object-cover" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3">
                            <p className="flex-1 text-sm text-zinc-800 truncate">{p.name}</p>
                            <span className="text-sm font-semibold text-zinc-900 bg-zinc-100 px-2.5 py-1 rounded-full shrink-0">×{p.quantity}</span>
                          </div>
                          {colorEntries.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {colorEntries.map(([color, qty]) => (
                                <span key={color} className="text-[11px] text-zinc-600 bg-zinc-100 px-1.5 py-0.5 rounded">
                                  {color} ×{qty}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {productList.length === 0 && <p className="text-sm text-zinc-400 text-center py-6">No products found</p>}
                </div>
              </div>

              <div className="px-6 py-3 border-t bg-zinc-50">
                <button
                  onClick={() => setProductSummaryModal(null)}
                  className="w-full py-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Barcode Entry Modal */}
      {barcodeModal && (() => {
        const q = barcodeSearch.trim().toLowerCase();
        const allIds = Object.keys(barcodeInitial);
        const filteredIds = q
          ? allIds.filter((id) => {
              const o = orderCache[id];
              if (!o) return false;
              return (
                `${o.customer.firstName} ${o.customer.lastName}`.toLowerCase().includes(q) ||
                (o.customer.phone || "").replace(/\D/g, "").includes(q.replace(/\D/g, "")) ||
                String(o.orderNumber).toLowerCase().includes(q)
              );
            })
          : allIds;
        return (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50" onClick={closeBarcodeModal}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl mx-4 overflow-hidden flex flex-col max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
              {/* Header */}
              <div className="px-6 py-4 border-b shrink-0">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-lg font-bold text-zinc-900">Add Barcodes / Tracking IDs</h3>
                    <p className="text-sm text-zinc-500">Scan or type the India Post article number. Press Enter to advance.</p>
                  </div>
                  <button onClick={closeBarcodeModal} className="p-2 hover:bg-zinc-100 rounded-lg">
                    <X size={18} />
                  </button>
                </div>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={barcodeSearch}
                    onChange={(e) => setBarcodeSearch(e.target.value)}
                    placeholder="Search by name, phone number, or order number…"
                    className="w-full pl-8 pr-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>
              {/* Table */}
              <div className="overflow-auto flex-1">
                {filteredIds.length === 0 ? (
                  <p className="text-sm text-zinc-500 text-center py-10">{q ? "No matching orders." : "No orders to update."}</p>
                ) : (
                  <table className="w-full text-sm min-w-[560px]">
                    <thead className="bg-zinc-50 sticky top-0">
                      <tr>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-zinc-500 w-28 whitespace-nowrap">Order</th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-zinc-500 w-48 whitespace-nowrap">Customer</th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-zinc-500 whitespace-nowrap">Barcode / Article No</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {filteredIds.map((orderId, idx) => {
                        const order = orderCache[orderId];
                        if (!order) return null;
                        const filled = filledOrderIds.has(orderId);
                        const nextId = filteredIds[idx + 1];
                        return (
                          <tr key={orderId} className={filled ? "bg-green-50" : ""}>
                            <td className="px-4 py-2.5">
                              <p className="font-semibold text-zinc-900">{order.orderNumber}</p>
                              <p className="text-xs text-zinc-400">{formatDate(order.createdAt)}</p>
                            </td>
                            <td className="px-4 py-2.5">
                              <p className="font-medium text-zinc-900">{order.customer.firstName} {order.customer.lastName}</p>
                              <p className="text-xs text-zinc-500">{order.customer.phone || `${order.shippingAddress.city}, ${order.shippingAddress.zip}`}</p>
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-2">
                                <input
                                  ref={(el) => { barcodeRefs.current[orderId] = el; }}
                                  type="text"
                                  defaultValue={barcodeInitial[orderId] || ""}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === "Tab") {
                                      e.preventDefault();
                                      const val = barcodeRefs.current[orderId]?.value.trim() ?? "";
                                      if (val) {
                                        pendingBarcodesRef.current[orderId] = val;
                                        setFilledOrderIds((prev) => { const s = new Set(prev); s.add(orderId); return s; });
                                      }
                                      if (nextId) barcodeRefs.current[nextId]?.focus();
                                    }
                                  }}
                                  placeholder="Scan or type article no."
                                  autoFocus={idx === 0}
                                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                                {filled && <CheckCircle size={16} className="text-green-500 shrink-0" />}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
              {/* Footer */}
              <div className="px-6 py-3 border-t bg-zinc-50 flex items-center justify-between shrink-0">
                <p className="text-xs text-zinc-500">
                  {filledOrderIds.size} of {allIds.length} filled
                  {q && ` · showing ${filteredIds.length} matching`}
                </p>
                <button
                  onClick={saveAndCloseBarcodeModal}
                  disabled={isSavingBarcodes}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 disabled:opacity-50 transition-colors"
                >
                  {isSavingBarcodes ? <><Loader2 size={13} className="animate-spin" /> Saving...</> : "Save"}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
