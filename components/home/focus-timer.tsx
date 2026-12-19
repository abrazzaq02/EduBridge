"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { useData } from "@/components/providers/data-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { focusTimer, formatClock, useFocusTimer, type FocusMode } from "./focus-store";
import { cn } from "cn";

export function FocusTimer() {
  const { data, update } = useData();
  const timer = useFocusTimer();
  const [now, setNow] = useState(() => Date.now());
  const { focusMinutes, breakMinutes } = data.settings;

  useEffect(() => {
    if (timer.status !== "running") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [timer.status]);

  const full = (timer.mode === "focus" ? focusMinutes : breakMinutes) * 60_000;
  const remaining = focusTimer.remaining(full, now);
  const pct = Math.min(100, Math.max(0, ((full - remaining) / full) * 100));
  const idle = timer.status === "idle";

  const setLen = (key: "focusMinutes" | "breakMinutes", raw: string, max: number) => {
    const v = Math.round(Number(raw));
    if (!Number.isFinite(v)) return;
    update((d) => ({ ...d, settings: { ...d.settings, [key]: Math.min(max, Math.max(1, v)) } }));
  };

  const switchMode = (m: FocusMode) => focusTimer.reset(m);

  return (
    <section
      id="focus"
      aria-labelledby="focus-h"
      className={cn(
        "card-chunky flex scroll-mt-24 flex-col gap-4 p-5",
        timer.mode === "focus" ? "fill-lilac" : "fill-matcha",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="focus-h" className="text-xl font-bold">
          Focus timer
        </h2>
        <div role="group" aria-label="Timer mode" className="flex gap-1 rounded-full border-2 border-ink bg-paper p-1">
          {(["focus", "break"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={timer.mode === m}
              onClick={() => switchMode(m)}
              className={cn(
                "min-h-9 rounded-full px-3 text-sm font-bold text-ink",
                timer.mode === m && "bg-ink text-paper",
              )}
            >
              {m === "focus" ? "Focus" : "Break"}
            </button>
          ))}
        </div>
      </div>

      <p
        className="text-center font-heading text-7xl font-bold tabular-nums md:text-8xl"
        role="timer"
        aria-live="off"
        aria-label={`${formatClock(remaining)} remaining`}
      >
        {formatClock(remaining)}
      </p>
      <div className="h-3 overflow-hidden rounded-full border-2 border-ink bg-paper" aria-hidden>
        <div className="h-full bg-ink transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {timer.status === "running" ? (
          <Button variant="outline" onClick={() => focusTimer.pause()} className="bg-paper text-ink">
            <Pause aria-hidden /> Pause
          </Button>
        ) : (
          <Button onClick={() => focusTimer.start(full)}>
            <Play aria-hidden /> {timer.status === "paused" ? "Resume" : timer.mode === "focus" ? "Start focus" : "Start break"}
          </Button>
        )}
        <Button variant="outline" onClick={() => focusTimer.reset()} disabled={idle} className="bg-paper text-ink">
          <RotateCcw aria-hidden /> Reset
        </Button>
        <Button
          variant="outline"
          onClick={() => switchMode(timer.mode === "focus" ? "break" : "focus")}
          className="bg-paper text-ink"
        >
          <SkipForward aria-hidden /> Skip to {timer.mode === "focus" ? "break" : "focus"}
        </Button>
      </div>

      <p className="text-center text-sm">
        A session counts when focus time runs out. Skipping doesn&apos;t count.
      </p>

      <details className="rounded-2xl border-2 border-ink bg-paper p-3 text-ink">
        <summary className="cursor-pointer font-bold">Adjust lengths</summary>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm font-bold">
            Focus (min)
            <Input
              type="number"
              min={1}
              max={120}
              disabled={!idle}
              defaultValue={focusMinutes}
              key={`f${focusMinutes}`}
              onBlur={(e) => setLen("focusMinutes", e.target.value, 120)}
              className="bg-paper text-ink"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-bold">
            Break (min)
            <Input
              type="number"
              min={1}
              max={60}
              disabled={!idle}
              defaultValue={breakMinutes}
              key={`b${breakMinutes}`}
              onBlur={(e) => setLen("breakMinutes", e.target.value, 60)}
              className="bg-paper text-ink"
            />
          </label>
        </div>
        {!idle && <p className="mt-2 text-xs">Reset the timer to change lengths.</p>}
      </details>
    </section>
  );
}
