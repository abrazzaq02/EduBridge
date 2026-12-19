"use client";

/**
 * Pomodoro state kept at module level so the timer keeps running while the
 * student hops between pages. Time is tracked as an absolute end timestamp, so
 * background-tab throttling can't make it drift.
 */
import { useSyncExternalStore } from "react";

export type FocusMode = "focus" | "break";
export interface FocusState {
  mode: FocusMode;
  status: "idle" | "running" | "paused";
  /** epoch ms when the current run ends (running only) */
  endsAt: number | null;
  /** ms left when paused */
  pausedRemaining: number | null;
}

let state: FocusState = { mode: "focus", status: "idle", endsAt: null, pausedRemaining: null };
const listeners = new Set<() => void>();

function set(next: FocusState) {
  state = next;
  listeners.forEach((l) => l());
}

export const focusTimer = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  start(fullMs: number) {
    const remaining = state.status === "paused" && state.pausedRemaining !== null ? state.pausedRemaining : fullMs;
    set({ ...state, status: "running", endsAt: Date.now() + remaining, pausedRemaining: null });
  },
  pause() {
    if (state.status !== "running" || state.endsAt === null) return;
    set({ ...state, status: "paused", pausedRemaining: Math.max(0, state.endsAt - Date.now()), endsAt: null });
  },
  reset(mode: FocusMode = state.mode) {
    set({ mode, status: "idle", endsAt: null, pausedRemaining: null });
  },
  remaining(fullMs: number, now = Date.now()): number {
    if (state.status === "running" && state.endsAt !== null) return Math.max(0, state.endsAt - now);
    if (state.status === "paused" && state.pausedRemaining !== null) return state.pausedRemaining;
    return fullMs;
  },
};

export function useFocusTimer(): FocusState {
  return useSyncExternalStore(focusTimer.subscribe, focusTimer.get, focusTimer.get);
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
