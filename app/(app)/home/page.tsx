"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  CalendarCheck,
  ChartNoAxesColumn,
  Flame,
  MessageCircleHeart,
  SquareCheckBig,
  Target,
  Timer,
} from "lucide-react";
import { useData } from "@/components/providers/data-provider";
import { activities, average, dayKey, relativeTime, streak, weakTopics, type ActivityKind } from "@/lib/stats";
import { FocusTimer } from "@/components/home/focus-timer";
import { cn } from "cn";

const KIND_ICON: Record<ActivityKind, typeof Timer> = {
  focus: Timer,
  note: BookOpenText,
  quiz: SquareCheckBig,
  plan: CalendarCheck,
};

const TOOLS = [
  { href: "/buddy", label: "Ask Buddy", hint: "Explain anything", icon: MessageCircleHeart, fill: "fill-peach" },
  { href: "/notes", label: "Make notes", hint: "Topic → cheat sheet", icon: BookOpenText, fill: "fill-butter" },
  { href: "/quiz", label: "Quiz me", hint: "5 or 10 questions", icon: SquareCheckBig, fill: "fill-matcha" },
  { href: "/planner", label: "Plan my week", hint: "Fits your time", icon: CalendarCheck, fill: "fill-lilac" },
];

export default function HomePage() {
  const { data } = useData();
  const profile = data.profile!;

  const s = useMemo(() => streak(data), [data]);
  const acts = useMemo(() => activities(data), [data]);
  const weak = useMemo(() => weakTopics(data.quizzes).slice(0, 3), [data.quizzes]);
  const avg = average(data.quizzes.map((q) => q.score));
  const today = dayKey(new Date());
  const todayPlan = (() => {
    const plans = [...data.plans].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    for (const p of plans) {
      const day = p.days.find((d) => d.date === today);
      if (day) return { plan: p, day };
    }
    return null;
  })();

  const isNew = acts.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold md:text-4xl">
          Hey {profile.name} <span aria-hidden>👋</span>
        </h1>
        <p className="mt-1 text-muted-foreground">
          {isNew ? "Let's get your first session in." : s.activeToday ? "You've studied today. Keep it rolling." : "One session today keeps the streak alive."}
        </p>
      </div>

      {isNew ? (
        <section className="card-chunky fill-butter flex flex-col gap-4 p-6" aria-labelledby="start-h">
          <span className="sticker self-start bg-paper">new</span>
          <h2 id="start-h" className="text-2xl font-bold">
            Start here
          </h2>
          <p className="max-w-prose">
            Your stats will show up as you go. Any of these counts as a study session and starts your streak: finish
            a focus timer, save some notes, complete a quiz, or save a plan.
          </p>
          <ol className="grid gap-3 sm:grid-cols-3">
            {[
              { n: 1, t: "Ask Buddy a question", href: "/buddy" },
              { n: 2, t: "Turn a topic into notes", href: "/notes" },
              { n: 3, t: "Take a 5-question quiz", href: "/quiz" },
            ].map((step) => (
              <li key={step.n}>
                <Link
                  href={step.href}
                  className="press flex min-h-14 items-center gap-3 rounded-2xl border-2 border-ink bg-paper p-3 font-bold text-ink shadow-[3px_3px_0_#1a1626]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-paper">{step.n}</span>
                  {step.t}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat
            className="fill-butter"
            icon={<Flame className="size-6" aria-hidden />}
            label="Day streak"
            value={String(s.days)}
            note={s.activeToday ? "studied today" : s.days > 0 ? "study today to keep it" : "start one today"}
          />
          <Stat
            className="fill-matcha"
            icon={<SquareCheckBig className="size-6" aria-hidden />}
            label="Quizzes done"
            value={String(data.quizzes.length)}
            note={data.quizzes.length ? `last: ${relativeTime(data.quizzes[data.quizzes.length - 1].completedAt)}` : "none yet"}
          />
          <Stat
            className="fill-lilac"
            icon={<ChartNoAxesColumn className="size-6" aria-hidden />}
            label="Average score"
            value={avg === null ? "–" : `${avg}%`}
            note={avg === null ? "take a quiz to see it" : `across ${data.quizzes.length} quiz${data.quizzes.length === 1 ? "" : "zes"}`}
          />
          <Stat
            className="fill-peach"
            icon={<Timer className="size-6" aria-hidden />}
            label="Focus sessions"
            value={String(data.focusSessions.length)}
            note={
              data.focusSessions.length
                ? `${data.focusSessions.reduce((a, f) => a + f.minutes, 0)} min total`
                : "try the timer below"
            }
          />
        </div>
      )}

      <nav aria-label="Study tools" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {TOOLS.map(({ href, label, hint, icon: Icon, fill }) => (
          <Link key={href} href={href} className={cn("card-chunky press flex flex-col gap-2 p-4", fill)}>
            <Icon className="size-7" aria-hidden />
            <span className="font-heading text-lg leading-tight font-bold">{label}</span>
            <span className="text-sm">{hint}</span>
          </Link>
        ))}
      </nav>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <FocusTimer />
        </div>

        <div className="flex flex-col gap-4 lg:col-span-2">
          <section className="card-chunky p-5" aria-labelledby="today-h">
            <h2 id="today-h" className="mb-2 flex items-center gap-2 text-xl font-bold">
              <Target className="size-5" aria-hidden /> Today&apos;s plan
            </h2>
            {todayPlan ? (
              todayPlan.day.tasks.length === 0 ? (
                <p className="text-muted-foreground">Rest day in &ldquo;{todayPlan.plan.goal}&rdquo;. Recharge.</p>
              ) : (
                <>
                  <ul className="flex flex-col gap-1.5">
                    {todayPlan.day.tasks.map((t) => (
                      <li key={t.id} className={cn("flex justify-between gap-2", t.done && "line-through opacity-60")}>
                        <span>{t.title}</span>
                        <span className="shrink-0 text-sm text-muted-foreground">{t.minutes}m</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/planner" className="mt-3 inline-flex min-h-11 items-center gap-1 font-bold text-link">
                    Tick things off <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </>
              )
            ) : (
              <>
                <p className="text-muted-foreground">No plan for today yet.</p>
                <Link href="/planner" className="mt-2 inline-flex min-h-11 items-center gap-1 font-bold text-link">
                  Make a 7-day plan <ArrowRight className="size-4" aria-hidden />
                </Link>
              </>
            )}
          </section>

          <section className="card-chunky p-5" aria-labelledby="weak-h">
            <div className="mb-2 flex items-center gap-2">
              <h2 id="weak-h" className="text-xl font-bold">
                Weak spots
              </h2>
              {weak.length > 0 && <span className="sticker bg-peach">weak spot</span>}
            </div>
            {weak.length === 0 ? (
              <p className="text-muted-foreground">
                {data.quizzes.length === 0
                  ? "Take a quiz and we'll point out what to revisit."
                  : "Nothing under 70%. You're on it."}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {weak.map((w) => (
                  <li key={w.topic} className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{w.topic}</span>
                    <Link
                      href={`/quiz?topic=${encodeURIComponent(w.topic)}`}
                      className="inline-flex min-h-11 items-center text-sm font-bold text-link"
                      aria-label={`Quiz again on ${w.topic} (average ${w.average}%)`}
                    >
                      {w.average}% · retry
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="card-chunky p-5" aria-labelledby="recent-h">
        <h2 id="recent-h" className="mb-3 text-xl font-bold">
          Recent activity
        </h2>
        {acts.length === 0 ? (
          <p className="text-muted-foreground">Nothing yet. Your sessions will land here.</p>
        ) : (
          <ul className="flex flex-col divide-y-2 divide-outline/15">
            {acts.slice(0, 6).map((a, i) => {
              const Icon = KIND_ICON[a.kind];
              return (
                <li key={`${a.at}-${i}`}>
                  <Link href={a.href} className="flex min-h-12 items-center gap-3 py-2 hover:underline">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-outline">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className="flex-1 truncate font-semibold">{a.label}</span>
                    <span className="shrink-0 text-sm text-muted-foreground">{relativeTime(a.at)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  note,
  className,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  note: string;
  className?: string;
}) {
  return (
    <div className={cn("card-chunky flex flex-col gap-1 p-4", className)}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold">{label}</span>
        {icon}
      </div>
      <span className="font-heading text-4xl font-bold tabular-nums">{value}</span>
      <span className="text-xs font-semibold">{note}</span>
    </div>
  );
}
