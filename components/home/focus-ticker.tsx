"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Timer } from "lucide-react";
import { newId, useData } from "@/components/providers/data-provider";
import { focusTimer, formatClock, useFocusTimer } from "./focus-store";

/**
 * Mounted once in the app shell. Detects when a run finishes (even if the
 * student is on another page), logs finished focus sessions, flips to break,
 * and shows a small running-timer pill.
 */
export function FocusTicker() {
  const { data, update } = useData();
  const timer = useFocusTimer();
  const pathname = usePathname();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (timer.status !== "running") return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [timer.status]);

  useEffect(() => {
    if (timer.status !== "running" || timer.endsAt === null || now < timer.endsAt) return;
    if (timer.mode === "focus") {
      const minutes = data.settings.focusMinutes;
      update((d) => ({
        ...d,
        focusSessions: [...d.focusSessions, { id: newId(), minutes, completedAt: new Date().toISOString() }],
      }));
      focusTimer.reset("break");
      focusTimer.start(data.settings.breakMinutes * 60_000);
    } else {
      focusTimer.reset("focus");
    }
  }, [now, timer, data.settings.focusMinutes, data.settings.breakMinutes, update]);

  if (timer.status === "idle" || pathname === "/home") return null;
  const full = (timer.mode === "focus" ? data.settings.focusMinutes : data.settings.breakMinutes) * 60_000;
  return (
    <Link
      href="/home#focus"
      className="fill-butter fixed top-[4.5rem] right-4 z-40 inline-flex md:top-auto md:bottom-6 min-h-11 items-center gap-2 rounded-full border-2 border-ink px-4 font-bold shadow-[3px_3px_0_#1a1626]"
      aria-label={`${timer.mode === "focus" ? "Focus" : "Break"} timer: ${formatClock(focusTimer.remaining(full, now))} left${timer.status === "paused" ? ", paused" : ""}`}
    >
      <Timer className="size-4" aria-hidden />
      <span className="tabular-nums">{formatClock(focusTimer.remaining(full, now))}</span>
      <span className="text-xs">{timer.status === "paused" ? "paused" : timer.mode}</span>
    </Link>
  );
}
