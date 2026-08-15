"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Loader2, Check, CloudOff, RotateCw } from "lucide-react";

/**
 * Global autosave/save-status for the admin panel.
 *
 * Any admin page can wrap a save in `runSave(async () => { ... })` and the shared pill
 * at the bottom-right shows "Saving…", "Saved", or "Couldn't save · Retry" automatically.
 * The `useAutosave` hook debounces a value and saves it through the same channel.
 */

type SaveState = "idle" | "saving" | "saved" | "error";

interface SaveStatusValue {
  state: SaveState;
  /** Run an async save with automatic status reporting (and retry on failure). */
  runSave: (fn: () => Promise<void>) => Promise<void>;
}

const SaveStatusContext = createContext<SaveStatusValue | null>(null);

export function SaveStatusProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SaveState>("idle");
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFn = useRef<(() => Promise<void>) | null>(null);
  const pending = useRef(0);

  const clearHide = () => {
    if (hideTimer.current) { clearTimeout(hideTimer.current); hideTimer.current = null; }
  };

  const runSave = useCallback(async (fn: () => Promise<void>) => {
    lastFn.current = fn;
    clearHide();
    pending.current += 1;
    setState("saving");
    try {
      await fn();
      pending.current = Math.max(0, pending.current - 1);
      if (pending.current === 0) {
        setState("saved");
        hideTimer.current = setTimeout(() => setState("idle"), 1600);
      }
    } catch {
      pending.current = Math.max(0, pending.current - 1);
      setState("error");
    }
  }, []);

  const retry = useCallback(() => {
    if (lastFn.current) runSave(lastFn.current);
  }, [runSave]);

  useEffect(() => () => clearHide(), []);

  return (
    <SaveStatusContext.Provider value={{ state, runSave }}>
      {children}
      <SaveStatusPill state={state} onRetry={retry} />
    </SaveStatusContext.Provider>
  );
}

function SaveStatusPill({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  const visible = state !== "idle";
  return (
    <div
      aria-live="polite"
      className={`fixed bottom-4 right-4 z-[100] transition-all duration-300 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"
      }`}
    >
      {state === "saving" && (
        <div className="flex items-center gap-2 rounded-full bg-zinc-900 text-white text-sm font-medium px-4 py-2 shadow-lg ring-1 ring-black/5">
          <Loader2 size={15} className="animate-spin" /> Saving…
        </div>
      )}
      {state === "saved" && (
        <div className="flex items-center gap-2 rounded-full bg-emerald-600 text-white text-sm font-medium px-4 py-2 shadow-lg ring-1 ring-black/5">
          <Check size={15} /> Saved
        </div>
      )}
      {state === "error" && (
        <div className="flex items-center gap-2 rounded-full bg-red-600 text-white text-sm font-medium pl-4 pr-2 py-2 shadow-lg ring-1 ring-black/5">
          <CloudOff size={15} /> Couldn&apos;t save
          <button
            onClick={onRetry}
            className="ml-1 inline-flex items-center gap-1 rounded-full bg-white/20 hover:bg-white/30 px-2.5 py-1 text-xs font-semibold transition-colors"
          >
            <RotateCw size={12} /> Retry
          </button>
        </div>
      )}
    </div>
  );
}

export function useSaveStatus() {
  const ctx = useContext(SaveStatusContext);
  if (!ctx) throw new Error("useSaveStatus must be used within SaveStatusProvider");
  return ctx;
}

/**
 * Debounced autosave. Watches `value`; when it changes (after initial load),
 * waits `delay` ms then persists via `save`, reporting status through the shared pill.
 * Set `enabled: false` while the initial data is still loading.
 */
export function useAutosave<T>(
  value: T,
  save: (value: T) => Promise<void>,
  opts?: { delay?: number; enabled?: boolean }
) {
  const { runSave } = useSaveStatus();
  const delay = opts?.delay ?? 800;
  const enabled = opts?.enabled ?? true;
  const serialized = JSON.stringify(value);
  const lastSaved = useRef<string | null>(null);
  const initialized = useRef(false);
  const valueRef = useRef(value);
  valueRef.current = value;
  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    if (!enabled) return;
    // First run after data loads: snapshot as the baseline, don't save.
    if (!initialized.current) {
      initialized.current = true;
      lastSaved.current = serialized;
      return;
    }
    if (serialized === lastSaved.current) return;
    const t = setTimeout(() => {
      lastSaved.current = serialized;
      runSave(() => saveRef.current(valueRef.current));
    }, delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serialized, enabled]);
}
