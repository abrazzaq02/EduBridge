"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarCheck, Lock, Sparkles, SquareCheckBig, TrendingDown, TrendingUp } from "lucide-react";
import { useData } from "@/components/providers/data-provider";
import { friendly, postJson } from "@/lib/api-client";
import {
  PROGRESS_UNLOCK_QUIZZES,
  STRONG_THRESHOLD,
  WEAK_THRESHOLD,
  progressSnapshot,
  strongTopics,
  topicStats,
  weakTopics,
} from "@/lib/stats";
import { ScoreChart } from "@/components/progress/score-chart";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ErrorState, PageHeader, TypingDots } from "@/components/states";

interface Tips {
  headline: string;
  tips: { title: string; detail: string; topic: string | null }[];
}

export default function ProgressPage() {
  const { data } = useData();
  const quizzes = data.quizzes;
  const [tips, setTips] = useState<Tips | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const snapshot = useMemo(() => progressSnapshot(quizzes), [quizzes]);
  const weak = useMemo(() => weakTopics(quizzes), [quizzes]);
  const strong = useMemo(() => strongTopics(quizzes), [quizzes]);
  const all = useMemo(() => topicStats(quizzes), [quizzes]);

  if (quizzes.length < PROGRESS_UNLOCK_QUIZZES) {
    const left = PROGRESS_UNLOCK_QUIZZES - quizzes.length;
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Progress" subtitle="Your scores, strengths and weak spots." />
        <div className="card-chunky fill-lilac flex flex-col items-start gap-4 p-6">
          <Lock className="size-8" aria-hidden />
          <h2 className="text-2xl font-bold">Take a few more quizzes to unlock this</h2>
          <p>
            Progress needs at least {PROGRESS_UNLOCK_QUIZZES} finished quizzes to spot real patterns.{" "}
            {left === 1 ? "Just 1 more to go!" : `${left} more to go.`}
          </p>
          <Progress
            className="w-full max-w-sm"
            value={(quizzes.length / PROGRESS_UNLOCK_QUIZZES) * 100}
            aria-label={`${quizzes.length} of ${PROGRESS_UNLOCK_QUIZZES} quizzes done`}
          />
          <Link href="/quiz" className={buttonVariants({ size: "lg" })}>
            <SquareCheckBig aria-hidden /> Take a quiz
          </Link>
        </div>
      </div>
    );
  }

  async function getTips() {
    setLoading(true);
    setError(null);
    try {
      const res = await postJson<Tips>("/api/ai/analyze", {
        level: data.profile!.level,
        ...snapshot,
        topics: snapshot.topics.slice(0, 50),
      });
      setTips(res);
    } catch (e) {
      setError(friendly(e));
    } finally {
      setLoading(false);
    }
  }

  const trend =
    snapshot.earlierAverage !== null && snapshot.recentAverage !== null
      ? snapshot.recentAverage - snapshot.earlierAverage
      : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Progress" subtitle="Worked out from your own quiz history on this device." />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <div className="card-chunky fill-butter p-4">
          <p className="text-sm font-bold">Average score</p>
          <p className="font-heading text-4xl font-bold">{snapshot.overallAverage}%</p>
        </div>
        <div className="card-chunky fill-matcha p-4">
          <p className="text-sm font-bold">Quizzes done</p>
          <p className="font-heading text-4xl font-bold">{snapshot.quizzesTaken}</p>
        </div>
        <div className="card-chunky fill-lilac col-span-2 p-4 md:col-span-1">
          <p className="text-sm font-bold">Recent vs earlier</p>
          <p className="flex items-center gap-2 font-heading text-4xl font-bold">
            {trend === null ? "–" : `${trend > 0 ? "+" : ""}${trend}`}
            {trend !== null && trend !== 0 && (
              trend > 0 ? <TrendingUp className="size-7" aria-label="improving" /> : <TrendingDown className="size-7" aria-label="dipping" />
            )}
          </p>
          <p className="text-xs">points, second half vs first half of your quizzes</p>
        </div>
      </div>

      <section className="card-chunky p-5" aria-labelledby="hist-h">
        <h2 id="hist-h" className="mb-1 text-xl font-bold">
          Score history
        </h2>
        <p className="mb-3 text-sm text-muted-foreground">Dashed line = {WEAK_THRESHOLD}%, the weak-spot cut-off.</p>
        <ScoreChart quizzes={quizzes} />
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card-chunky p-5" aria-labelledby="weak-h">
          <div className="mb-3 flex items-center gap-2">
            <h2 id="weak-h" className="text-xl font-bold">
              Weak spots
            </h2>
            <span className="sticker bg-peach">weak spot</span>
          </div>
          {weak.length === 0 ? (
            <p className="text-muted-foreground">Nothing under {WEAK_THRESHOLD}% right now. Nice.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {weak.map((t) => (
                <TopicRow key={t.topic} topic={t.topic} average={t.average} attempts={t.attempts} />
              ))}
            </ul>
          )}
          {weak.length > 0 && (
            <Link href="/planner?weak=1" className={buttonVariants({ variant: "outline", className: "mt-4" })}>
              <CalendarCheck aria-hidden /> Put these first in my plan
            </Link>
          )}
        </section>
        <section className="card-chunky p-5" aria-labelledby="strong-h">
          <h2 id="strong-h" className="mb-3 text-xl font-bold">
            Strengths
          </h2>
          {strong.length === 0 ? (
            <p className="text-muted-foreground">
              No topics at {STRONG_THRESHOLD}%+ yet. Keep going, they&apos;ll show up here.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {strong.map((t) => (
                <TopicRow key={t.topic} topic={t.topic} average={t.average} attempts={t.attempts} />
              ))}
            </ul>
          )}
        </section>
      </div>

      {all.length > weak.length + strong.length && (
        <section className="card-flat p-5" aria-labelledby="mid-h">
          <h2 id="mid-h" className="mb-3 text-lg font-bold">
            Getting there ({WEAK_THRESHOLD}–{STRONG_THRESHOLD - 1}%)
          </h2>
          <ul className="flex flex-col gap-3">
            {all
              .filter((t) => t.average >= WEAK_THRESHOLD && t.average < STRONG_THRESHOLD)
              .map((t) => (
                <TopicRow key={t.topic} topic={t.topic} average={t.average} attempts={t.attempts} />
              ))}
          </ul>
        </section>
      )}

      <section className="card-chunky fill-peach flex flex-col gap-4 p-5" aria-labelledby="tips-h">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="tips-h" className="text-xl font-bold">
            Coach tips
          </h2>
          <span className="sticker bg-butter">live AI</span>
        </div>
        <p className="text-[15px]">
          We send only the numbers above (no notes, no chat) and the AI writes tips from them.
        </p>
        {!tips && !loading && (
          <div>
            <Button onClick={() => void getTips()}>
              <Sparkles aria-hidden /> Get my tips
            </Button>
          </div>
        )}
        {loading && <TypingDots label="Reading your numbers…" />}
        {error && <ErrorState message={error} onRetry={() => void getTips()} className="bg-paper" />}
        {tips && (
          <div className="flex flex-col gap-3">
            <p className="text-lg font-bold">{tips.headline}</p>
            <ul className="flex flex-col gap-3">
              {tips.tips.map((t) => (
                <li key={t.title} className="rounded-2xl border-2 border-ink bg-paper p-4 text-ink">
                  <p className="font-bold">
                    {t.title}
                    {t.topic && <span className="ml-2 text-sm font-semibold text-[#3d3650]">· {t.topic}</span>}
                  </p>
                  <p className="text-[15px]">{t.detail}</p>
                </li>
              ))}
            </ul>
            <div>
              <Button variant="outline" size="sm" onClick={() => void getTips()}>
                Refresh tips
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function TopicRow({ topic, average, attempts }: { topic: string; average: number; attempts: number }) {
  return (
    <li className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">{topic}</span>
        <span className="text-sm font-bold tabular-nums">
          {average}% <span className="font-normal text-muted-foreground">· {attempts} quiz{attempts === 1 ? "" : "zes"}</span>
        </span>
      </div>
      <Progress value={average} aria-label={`${topic}: ${average}% average`} />
      <div className="flex gap-3 text-sm">
        <Link href={`/quiz?topic=${encodeURIComponent(topic)}`} className="font-semibold text-link underline-offset-4 hover:underline">
          Quiz again
        </Link>
        <Link href={`/notes?topic=${encodeURIComponent(topic)}`} className="font-semibold text-link underline-offset-4 hover:underline">
          Make notes
        </Link>
      </div>
    </li>
  );
}
