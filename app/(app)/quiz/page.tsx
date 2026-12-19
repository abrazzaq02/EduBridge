"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpenText, CalendarCheck, Check, RotateCcw, Sparkles, X } from "lucide-react";
import type { Difficulty, QuizQuestion, QuizResult } from "@/types";
import { newId, useData } from "@/components/providers/data-provider";
import { friendly, postJson } from "@/lib/api-client";
import { Segmented, TopicField } from "@/components/topic-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ErrorState, LoadingState, PageHeader, TypingDots } from "@/components/states";
import { cn } from "cn";

type Phase =
  | { name: "setup" }
  | { name: "loading" }
  | { name: "taking"; questions: QuizQuestion[]; token: string; index: number; choices: (number | null)[] }
  | { name: "submitting"; questions: QuizQuestion[]; token: string; choices: (number | null)[] }
  | { name: "results"; result: QuizResult };

interface SubmitResponse {
  correct: number;
  total: number;
  score: number;
  results: { correctIndex: number; chosenIndex: number | null; isCorrect: boolean; explanation: string }[];
}

const LETTERS = ["A", "B", "C", "D"];

export default function QuizPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <Quiz />
    </Suspense>
  );
}

function Quiz() {
  const { data, update } = useData();
  const profile = data.profile!;
  const params = useSearchParams();
  const [topic, setTopic] = useState(params.get("topic") ?? "");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [count, setCount] = useState<5 | 10>(5);
  const [phase, setPhase] = useState<Phase>({ name: "setup" });
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState({ topic: "", difficulty: "medium" as Difficulty });
  const headingRef = useRef<HTMLHeadingElement>(null);

  const takingIndex = phase.name === "taking" ? phase.index : -1;
  useEffect(() => {
    headingRef.current?.focus();
  }, [takingIndex, phase.name]);

  async function start() {
    const t = topic.trim();
    if (!t) return;
    setError(null);
    setPhase({ name: "loading" });
    setMeta({ topic: t, difficulty });
    try {
      const res = await postJson<{ questions: QuizQuestion[]; token: string }>("/api/ai/quiz", {
        topic: t,
        level: profile.level,
        difficulty,
        count,
      });
      setPhase({
        name: "taking",
        questions: res.questions,
        token: res.token,
        index: 0,
        choices: res.questions.map(() => null),
      });
    } catch (e) {
      setError(friendly(e));
      setPhase({ name: "setup" });
    }
  }

  async function submit(questions: QuizQuestion[], token: string, choices: (number | null)[]) {
    setError(null);
    setPhase({ name: "submitting", questions, token, choices });
    try {
      const res = await postJson<SubmitResponse>("/api/quiz/submit", { token, choices });
      const result: QuizResult = {
        id: newId(),
        topic: meta.topic,
        difficulty: meta.difficulty,
        total: res.total,
        correct: res.correct,
        score: res.score,
        completedAt: new Date().toISOString(),
        review: questions.map((q, i) => ({
          question: q.question,
          options: q.options,
          chosenIndex: choices[i],
          correctIndex: res.results[i].correctIndex,
          explanation: res.results[i].explanation,
        })),
      };
      update((d) => ({ ...d, quizzes: [...d.quizzes, result] }));
      setPhase({ name: "results", result });
      if (result.score >= 80) void celebrate();
    } catch (e) {
      setError(friendly(e));
      setPhase({ name: "taking", questions, token, index: questions.length - 1, choices });
    }
  }

  // ---------------- Setup ----------------
  if (phase.name === "setup" || phase.name === "loading") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Quiz" subtitle="Test yourself. Answers stay sealed until you submit." />
        <form
          className="card-chunky flex flex-col gap-5 p-5 md:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void start();
          }}
        >
          <TopicField
            id="quiz-topic"
            value={topic}
            onChange={setTopic}
            subjects={profile.subjects}
            placeholder="e.g. Photosynthesis, World War I, Derivatives"
          />
          <Segmented
            label="Difficulty"
            value={difficulty}
            onChange={setDifficulty}
            options={[
              { value: "easy", label: "Easy" },
              { value: "medium", label: "Medium" },
              { value: "hard", label: "Hard" },
            ]}
          />
          <Segmented
            label="Questions"
            value={count}
            onChange={setCount}
            options={[
              { value: 5, label: "5 questions" },
              { value: 10, label: "10 questions" },
            ]}
          />
          <div>
            <Button type="submit" size="lg" disabled={!topic.trim() || phase.name === "loading"}>
              <Sparkles aria-hidden /> {phase.name === "loading" ? "Cooking…" : "Start quiz"}
            </Button>
          </div>
        </form>
        {phase.name === "loading" && (
          <div className="card-flat fill-butter p-5">
            <TypingDots label="Cooking up your quiz…" />
          </div>
        )}
        {error && <ErrorState message={error} onRetry={() => void start()} />}
      </div>
    );
  }

  // ---------------- Taking ----------------
  if (phase.name === "taking" || phase.name === "submitting") {
    const index = phase.name === "taking" ? phase.index : phase.questions.length - 1;
    const q = phase.questions[index];
    const total = phase.questions.length;
    const chosen = phase.choices[index];
    const isLast = index === total - 1;
    const answered = phase.choices.filter((c) => c !== null).length;

    const choose = (i: number) => {
      if (phase.name !== "taking") return;
      const choices = [...phase.choices];
      choices[index] = i;
      setPhase({ ...phase, choices });
    };
    const go = (to: number) => phase.name === "taking" && setPhase({ ...phase, index: to });

    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold text-muted-foreground">
            {meta.topic} · {meta.difficulty[0].toUpperCase() + meta.difficulty.slice(1)}
          </p>
          <Progress value={((index + 1) / total) * 100} aria-label={`Question ${index + 1} of ${total}`} />
          <p className="text-sm font-semibold">
            Question {index + 1} of {total}
          </p>
        </div>

        <fieldset className="card-chunky flex flex-col gap-4 p-5 md:p-6">
          <legend className="sr-only">Question {index + 1}</legend>
          <h1 ref={headingRef} tabIndex={-1} className="text-xl font-bold outline-none md:text-2xl">
            {q.question}
          </h1>
          <div className="flex flex-col gap-3" role="radiogroup" aria-label="Options">
            {q.options.map((opt, i) => {
              const on = chosen === i;
              return (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={phase.name === "submitting"}
                  onClick={() => choose(i)}
                  className={cn(
                    "press flex min-h-12 items-center gap-3 rounded-2xl border-2 border-outline px-3 py-2.5 text-left font-semibold",
                    on ? "fill-lilac shadow-hard-sm" : "bg-surface hover:bg-accent",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-full border-2 text-sm font-bold",
                      on ? "border-ink bg-ink text-paper" : "border-outline",
                    )}
                  >
                    {LETTERS[i]}
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>
        </fieldset>

        {error && <ErrorState message={error} onRetry={() => void submit(phase.questions, phase.token, phase.choices)} />}

        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" disabled={index === 0 || phase.name === "submitting"} onClick={() => go(index - 1)}>
            <ArrowLeft aria-hidden /> Back
          </Button>
          {isLast ? (
            <Button
              size="lg"
              disabled={phase.name === "submitting" || chosen === null}
              onClick={() => void submit(phase.questions, phase.token, phase.choices)}
            >
              {phase.name === "submitting" ? "Scoring…" : `Submit (${answered}/${total})`}
            </Button>
          ) : (
            <Button size="lg" disabled={chosen === null} onClick={() => go(index + 1)}>
              Next <ArrowRight aria-hidden />
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ---------------- Results ----------------
  const r = phase.result;
  const good = r.score >= 80;
  const ok = r.score >= 50;
  return (
    <div className="flex flex-col gap-6">
      <section
        className={cn(
          "card-chunky flex flex-col gap-3 p-6",
          good ? "fill-matcha" : ok ? "fill-butter" : "fill-peach",
        )}
      >
        <p className="text-sm font-bold uppercase">
          {r.topic} · {r.difficulty}
        </p>
        <h1 ref={headingRef} tabIndex={-1} className="text-5xl font-bold outline-none">
          {r.score}%
        </h1>
        <p className="text-lg font-semibold">
          {r.correct} of {r.total} correct.{" "}
          {good
            ? "You absolutely cooked that."
            : ok
              ? "Solid. A couple of things to tighten up below."
              : "Not your round, and that's fine. Here's what to look at next."}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            variant="outline"
            onClick={() => {
              setTopic(r.topic);
              setPhase({ name: "setup" });
            }}
          >
            <RotateCcw aria-hidden /> Another quiz
          </Button>
          <Link href={`/notes?topic=${encodeURIComponent(r.topic)}`} className={buttonVariants({ variant: "outline" })}>
            <BookOpenText aria-hidden /> Make notes on this
          </Link>
          {!good && (
            <Link href="/planner?weak=1" className={buttonVariants({ variant: "outline" })}>
              <CalendarCheck aria-hidden /> Plan my weak spots
            </Link>
          )}
        </div>
      </section>

      <h2 className="text-2xl font-bold">Breakdown</h2>
      <ol className="flex flex-col gap-4">
        {r.review.map((item, i) => {
          const right = item.chosenIndex === item.correctIndex;
          return (
            <li key={i} className="card-flat flex flex-col gap-3 p-5">
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink text-ink",
                    right ? "bg-matcha" : "bg-peach",
                  )}
                >
                  {right ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
                </span>
                <p className="font-bold">
                  <span className="sr-only">{right ? "Correct. " : "Incorrect. "}</span>
                  {i + 1}. {item.question}
                </p>
              </div>
              <ul className="flex flex-col gap-2">
                {item.options.map((opt, oi) => {
                  const isCorrect = oi === item.correctIndex;
                  const isChosen = oi === item.chosenIndex;
                  return (
                    <li
                      key={oi}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-[15px]",
                        isCorrect
                          ? "fill-matcha border-ink"
                          : isChosen
                            ? "fill-peach border-ink"
                            : "border-transparent text-muted-foreground",
                      )}
                    >
                      <span className="font-bold">{LETTERS[oi]}.</span> {opt}
                      {isCorrect && <span className="ml-auto text-xs font-bold">correct answer</span>}
                      {isChosen && !isCorrect && <span className="ml-auto text-xs font-bold">your pick</span>}
                    </li>
                  );
                })}
              </ul>
              <p className="rounded-xl bg-muted p-3 text-[15px]">{item.explanation}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

async function celebrate() {
  const confetti = (await import("canvas-confetti")).default;
  void confetti({
    particleCount: 90,
    spread: 70,
    origin: { y: 0.3 },
    colors: ["#7C5CFF", "#C9B8FF", "#FFD84D", "#8FD694", "#FF9F7A"],
    disableForReducedMotion: true,
  });
}
