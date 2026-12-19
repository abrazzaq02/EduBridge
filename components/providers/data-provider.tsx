"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { AppData } from "@/types";
import { clearData, emptyData, loadData, saveData } from "@/lib/storage";
import { applyTheme } from "@/lib/theme";

type Status = "loading" | "ready" | "error";

interface DataContextValue {
  status: Status;
  error: string | null;
  data: AppData;
  /** Apply a change and persist it. */
  update: (fn: (prev: AppData) => AppData) => void;
  /** Replace everything (import). */
  replaceAll: (next: AppData) => Promise<void>;
  /** Wipe all local data. */
  reset: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AppData>(emptyData);
  const latest = useRef<AppData>(data);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let alive = true;
    loadData()
      .then((d) => {
        if (!alive) return;
        latest.current = d;
        setData(d);
        setStatus("ready");
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setError(e instanceof Error ? e.message : "Couldn't open local storage.");
        setStatus("error");
      });
    return () => {
      alive = false;
    };
  }, []);

  // Keep the theme in sync with settings and the OS preference.
  useEffect(() => {
    applyTheme(data.settings.theme);
    if (data.settings.theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [data.settings.theme]);

  const persist = useCallback((next: AppData) => {
    // Serialise writes so a slow write never overwrites a newer one.
    writeQueue.current = writeQueue.current
      .then(() => saveData(next))
      .catch(() => setError("Couldn't save to this device. Is storage full or blocked?"));
  }, []);

  const update = useCallback(
    (fn: (prev: AppData) => AppData) => {
      const next = fn(latest.current);
      latest.current = next;
      setData(next);
      persist(next);
    },
    [persist],
  );

  const replaceAll = useCallback(
    async (next: AppData) => {
      latest.current = next;
      setData(next);
      persist(next);
      await writeQueue.current;
    },
    [persist],
  );

  const reset = useCallback(async () => {
    await writeQueue.current;
    await clearData();
    const fresh = emptyData();
    latest.current = fresh;
    setData(fresh);
  }, []);

  const value = useMemo(
    () => ({ status, error, data, update, replaceAll, reset }),
    [status, error, data, update, replaceAll, reset],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside <DataProvider>");
  return ctx;
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
