"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";

/**
 * Lightweight in-page toast — replaces native alert()/confirm() for user-facing
 * messages. Native dialogs are frequently suppressed or behave inconsistently inside
 * Facebook/Instagram's in-app browser, which is where most of this store's traffic
 * comes from; a suppressed alert() looks like a dead click (nothing visibly happens).
 */

type ToastType = "error" | "info" | "success";
interface ToastState {
  message: string;
  type: ToastType;
  id: number;
}

export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, type: ToastType = "error") => {
    setToast({ message, type, id: Date.now() });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast((prev) => (prev?.id === toast.id ? null : prev));
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  return { toast, showToast, dismissToast };
}

export function ToastViewport({
  toast,
  onDismiss,
}: {
  toast: ToastState | null;
  onDismiss: () => void;
}) {
  const visible = !!toast;
  const type = toast?.type || "error";
  const tone = type === "success" ? "bg-emerald-600" : type === "info" ? "bg-zinc-900" : "bg-red-600";
  const Icon = type === "success" ? CheckCircle2 : AlertTriangle;

  return (
    <div
      aria-live="assertive"
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[200] w-[calc(100%-2rem)] max-w-sm transition-all duration-300 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"
      }`}
    >
      <div className={`flex items-center gap-2.5 ${tone} text-white text-sm font-medium px-4 py-3 rounded-xl shadow-lg ring-1 ring-black/5`}>
        <Icon size={16} className="shrink-0" />
        <span className="flex-1 min-w-0">{toast?.message}</span>
        <button onClick={onDismiss} aria-label="Dismiss" className="shrink-0 opacity-70 hover:opacity-100 transition-opacity">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
