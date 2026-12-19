"use client";

import { Check } from "lucide-react";
import type { StudyPlan } from "@/types";
import { dayKey, parseDayKey } from "@/lib/stats";
import { cn } from "cn";

export function PlanView({
  plan,
  onToggle,
}: {
  plan: Pick<StudyPlan, "days" | "minutesPerDay">;
  /** Omit for a read-only preview. */
  onToggle?: (dayIndex: number, taskId: string) => void;
}) {
  const today = dayKey(new Date());
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {plan.days.map((day, di) => {
        const date = parseDayKey(day.date);
        const isToday = day.date === today;
        const rest = day.tasks.length === 0;
        const total = day.tasks.reduce((s, t) => s + t.minutes, 0);
        const done = day.tasks.filter((t) => t.done).length;
        return (
          <li
            key={day.date}
            className={cn(
              "flex flex-col gap-3 rounded-3xl border-2 border-outline p-4",
              rest ? "bg-muted" : "bg-surface",
              isToday && "fill-butter shadow-hard",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-heading text-lg font-bold">
                  {date.toLocaleDateString(undefined, { weekday: "long" })}
                  {isToday && <span className="sticker ml-2 bg-paper">today</span>}
                </p>
                <p className={cn("text-sm", isToday ? "text-ink/80" : "text-muted-foreground")}>
                  {date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  {!rest && ` · ${total} min`}
                </p>
              </div>
              {!rest && onToggle && (
                <span className="text-sm font-bold tabular-nums">
                  {done}/{day.tasks.length}
                </span>
              )}
            </div>
            <p className="font-semibold">{day.focus}</p>
            {rest ? (
              <p className={cn("text-sm", isToday ? "text-ink/80" : "text-muted-foreground")}>
                Rest is part of the plan. Sleep, move, recharge.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {day.tasks.map((t) => {
                  const content = (
                    <>
                      <span
                        aria-hidden
                        className={cn(
                          "mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border-2 border-outline",
                          t.done && "border-ink bg-matcha text-ink",
                        )}
                      >
                        {t.done && <Check className="size-4" />}
                      </span>
                      <span className="flex-1">
                        <span className={cn("block font-semibold", t.done && "line-through opacity-70")}>{t.title}</span>
                        <span className={cn("text-xs", isToday ? "text-ink/80" : "text-muted-foreground")}>
                          {t.subject} · {t.minutes} min
                        </span>
                      </span>
                    </>
                  );
                  return (
                    <li key={t.id}>
                      {onToggle ? (
                        <label className="flex min-h-11 cursor-pointer items-start gap-2 rounded-xl p-1 text-left has-focus-visible:outline-3 has-focus-visible:outline-ring">
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={t.done}
                            onChange={() => onToggle(di, t.id)}
                          />
                          {content}
                        </label>
                      ) : (
                        <div className="flex items-start gap-2 p-1">{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
