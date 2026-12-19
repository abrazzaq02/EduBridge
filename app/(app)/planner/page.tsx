"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarCheck, Check, ChevronDown, Sparkles, Trash2 } from "lucide-react";
import type { StudyPlan } from "@/types";
import { newId, useData } from "@/components/providers/data-provider";
import { friendly, postJson } from "@/lib/api-client";
import { addDays, dayKey, relativeTime, weakTopics } from "@/lib/stats";
import { PlanView } from "@/components/planner/plan-view";
import { SubjectPicker } from "@/components/profile/profile-fields";
import { Segmented } from "@/components/topic-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { EmptyState, ErrorState, LoadingState, PageHeader, TypingDots } from "@/components/states";
import { cn } from "cn";

interface PlanResponse {
  summary: string;
  days: { focus: string; tasks: { title: string; subject: string; minutes: number }[] }[];
}

const MINUTE_PRESETS = [30, 60, 90, 120];

export default function PlannerPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <Planner />
    </Suspense>
  );
}

function Planner() {
  const { data, update } = useData();
  const profile = data.profile!;
  const params = useSearchParams();
  const weak = useMemo(() => weakTopics(data.quizzes), [data.quizzes]);

  const [goal, setGoal] = useState("");
  const [subjects, setSubjects] = useState<string[]>(profile.subjects.slice(0, 4));
  const [minutes, setMinutes] = useState(60);
  const [days, setDays] = useState(5);
  const [examDate, setExamDate] = useState("");
  const [weakFirst, setWeakFirst] = useState(params.get("weak") === "1" && weak.length > 0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<StudyPlan | null>(null);
  const [showOlder, setShowOlder] = useState(false);

  const plans = [...data.plans].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const [current, ...older] = plans;
  const today = dayKey(new Date());

  const allSubjects = weakFirst
    ? Array.from(new Set([...subjects, ...weak.map((w) => w.topic)]))
    : subjects;
  const canSubmit = goal.trim().length > 0 && allSubjects.length > 0 && minutes >= 15 && !loading;

  async function generate() {
    if (!canSubmit) return;
    setLoading(true);
    setError(null);
    setDraft(null);
    const startDate = today;
    try {
      const res = await postJson<PlanResponse>("/api/ai/study-plan", {
        level: profile.level,
        goal: goal.trim(),
        subjects: allSubjects.slice(0, 10),
        minutesPerDay: minutes,
        daysPerWeek: days,
        examDate: examDate || null,
        startDate,
        weakTopics: weakFirst ? weak.slice(0, 10).map((w) => w.topic) : [],
      });
      const start = new Date();
      setDraft({
        id: newId(),
        goal: goal.trim(),
        summary: res.summary,
        subjects: allSubjects,
        minutesPerDay: minutes,
        daysPerWeek: days,
        examDate: examDate || null,
        createdAt: new Date().toISOString(),
        days: res.days.map((d, i) => ({
          date: dayKey(addDays(start, i)),
          focus: d.focus,
          tasks: d.tasks.map((t) => ({ ...t, id: newId(), done: false })),
        })),
      });
    } catch (e) {
      setError(friendly(e));
    } finally {
      setLoading(false);
    }
  }

  function save() {
    if (!draft) return;
    const plan = { ...draft, createdAt: new Date().toISOString() };
    update((d) => ({ ...d, plans: [...d.plans, plan] }));
    setDraft(null);
    setGoal("");
  }

  function toggle(planId: string, dayIndex: number, taskId: string) {
    update((d) => ({
      ...d,
      plans: d.plans.map((p) =>
        p.id !== planId
          ? p
          : {
              ...p,
              days: p.days.map((day, i) =>
                i !== dayIndex
                  ? day
                  : { ...day, tasks: day.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)) },
              ),
            },
      ),
    }));
  }

  function remove(planId: string) {
    update((d) => ({ ...d, plans: d.plans.filter((p) => p.id !== planId) }));
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Planner" subtitle="A 7-day plan that fits the time you really have." />

      {current && !draft && (
        <section aria-labelledby="current-h" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="current-h" className="text-2xl font-bold">
                {current.goal}
              </h2>
              <p className="text-muted-foreground">
                {current.summary} <span className="text-sm">· made {relativeTime(current.createdAt)}</span>
              </p>
              <PlanTotals plan={current} />
            </div>
            <Button variant="ghost" size="sm" onClick={() => remove(current.id)}>
              <Trash2 aria-hidden /> Delete plan
            </Button>
          </div>
          <PlanView plan={current} onToggle={(di, tid) => toggle(current.id, di, tid)} />
        </section>
      )}

      <form
        className="card-chunky flex flex-col gap-5 p-5 md:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void generate();
        }}
        aria-labelledby="new-plan-h"
      >
        <h2 id="new-plan-h" className="text-xl font-bold">
          {current ? "Make a new plan" : "Make your first plan"}
        </h2>
        <div className="flex flex-col gap-2">
          <Label htmlFor="goal">What&apos;s the goal?</Label>
          <Input
            id="goal"
            value={goal}
            maxLength={300}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g. Ace my biology midterm, catch up on calculus"
          />
        </div>

        <SubjectPicker value={subjects} onChange={setSubjects} legend="Subjects to cover" />

        <div className="grid gap-5 md:grid-cols-2">
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Minutes per study day</legend>
            <div className="flex flex-wrap items-center gap-2">
              {MINUTE_PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={minutes === m}
                  onClick={() => setMinutes(m)}
                  className={cn(
                    "press min-h-11 rounded-2xl border-2 border-outline px-3 font-semibold",
                    minutes === m ? "fill-lilac shadow-hard-sm" : "bg-surface",
                  )}
                >
                  {m}
                </button>
              ))}
              <label htmlFor="minutes" className="sr-only">
                Custom minutes per day
              </label>
              <Input
                id="minutes"
                type="number"
                inputMode="numeric"
                min={15}
                max={600}
                step={5}
                value={minutes}
                onChange={(e) => setMinutes(Math.max(0, Math.min(600, Number(e.target.value) || 0)))}
                className="w-24"
              />
            </div>
            {minutes < 15 && <p className="mt-1 text-sm font-semibold text-destructive">At least 15 minutes, please.</p>}
          </fieldset>
          <div className="flex flex-col gap-2">
            <Label htmlFor="exam">Exam date (optional)</Label>
            <Input id="exam" type="date" min={today} value={examDate} onChange={(e) => setExamDate(e.target.value)} />
          </div>
        </div>

        <Segmented
          label="Study days per week"
          value={days}
          onChange={setDays}
          options={[1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: n, label: String(n) }))}
        />

        <div
          className={cn(
            "flex items-center justify-between gap-4 rounded-2xl border-2 border-outline p-4",
            weakFirst ? "fill-peach" : "bg-surface",
          )}
        >
          <div>
            <Label htmlFor="weak-first">Put my weak topics first</Label>
            <p className={cn("mt-1 text-sm", weakFirst ? "text-ink/80" : "text-muted-foreground")}>
              {weak.length > 0
                ? `From Progress: ${weak.slice(0, 4).map((w) => w.topic).join(", ")}${weak.length > 4 ? "…" : ""}`
                : "Take a few quizzes and your weak spots will show up here."}
            </p>
          </div>
          <Switch
            id="weak-first"
            checked={weakFirst}
            disabled={weak.length === 0}
            onCheckedChange={(v) => setWeakFirst(v)}
            className="h-7 w-12 border-2 border-outline data-checked:bg-grape-strong"
          />
        </div>

        <div>
          <Button type="submit" size="lg" disabled={!canSubmit}>
            <Sparkles aria-hidden /> {loading ? "Planning…" : "Build my week"}
          </Button>
          {allSubjects.length === 0 && (
            <p className="mt-2 text-sm text-muted-foreground">Pick at least one subject.</p>
          )}
        </div>
      </form>

      {loading && (
        <div className="card-flat p-5">
          <TypingDots label="Fitting your week together…" />
        </div>
      )}
      {error && <ErrorState message={error} onRetry={() => void generate()} />}

      {draft && (
        <section aria-labelledby="draft-h" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="sticker mb-2 bg-butter">live AI</span>
              <h2 id="draft-h" className="text-2xl font-bold">
                {draft.goal}
              </h2>
              <p className="text-muted-foreground">{draft.summary}</p>
              <PlanTotals plan={draft} />
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setDraft(null)}>
                Discard
              </Button>
              <Button onClick={save}>
                <Check aria-hidden /> Save plan
              </Button>
            </div>
          </div>
          <PlanView plan={draft} />
        </section>
      )}

      {!current && !draft && !loading && (
        <EmptyState icon={<CalendarCheck className="size-7" aria-hidden />} title="No plan yet">
          Tell us your goal and how much time you&apos;ve got. We&apos;ll fit the week around it.
        </EmptyState>
      )}

      {older.length > 0 && (
        <section className="flex flex-col gap-3">
          <Button variant="ghost" className="self-start" aria-expanded={showOlder} onClick={() => setShowOlder(!showOlder)}>
            <ChevronDown aria-hidden className={cn("transition-transform", showOlder && "rotate-180")} />
            Older plans ({older.length})
          </Button>
          {showOlder && (
            <ul className="flex flex-col gap-3">
              {older.map((p) => (
                <li key={p.id} className="card-flat flex items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-bold">{p.goal}</p>
                    <p className="text-sm text-muted-foreground">
                      {relativeTime(p.createdAt)} · {p.days.flatMap((d) => d.tasks).filter((t) => t.done).length}/
                      {p.days.flatMap((d) => d.tasks).length} tasks done
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" aria-label={`Delete plan: ${p.goal}`} onClick={() => remove(p.id)}>
                    <Trash2 aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function PlanTotals({ plan }: { plan: StudyPlan }) {
  const studyDays = plan.days.filter((d) => d.tasks.length > 0).length;
  const total = plan.days.reduce((s, d) => s + d.tasks.reduce((a, t) => a + t.minutes, 0), 0);
  return (
    <p className="mt-1 text-sm font-semibold">
      {studyDays} study days × {plan.minutesPerDay} min = {Math.floor(total / 60)}h {total % 60}m this week
      {plan.examDate && ` · exam ${new Date(`${plan.examDate}T00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`}
    </p>
  );
}
