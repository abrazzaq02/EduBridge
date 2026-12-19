/**
 * Pure functions that turn local data into numbers. No AI involved: the
 * Progress page sends these computed aggregates to Gemini for tips, so the AI
 * never invents statistics.
 */
import type { AppData, QuizResult } from "@/types";

/** Local calendar day key, e.g. "2026-12-19". */
export function dayKey(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

/** A local yyyy-mm-dd key as a Date at local midnight. */
export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export type ActivityKind = "focus" | "note" | "quiz" | "plan";
export interface Activity {
  kind: ActivityKind;
  at: string;
  label: string;
  href: string;
}

/**
 * Every "study session": a finished Focus timer, a saved note, a completed quiz
 * or a saved plan. Newest first.
 */
export function activities(data: AppData): Activity[] {
  const list: Activity[] = [
    ...data.focusSessions.map((s) => ({
      kind: "focus" as const,
      at: s.completedAt,
      label: `${s.minutes} min focus session`,
      href: "/home#focus",
    })),
    ...data.notes.map((n) => ({
      kind: "note" as const,
      at: n.createdAt,
      label: `Notes: ${n.topic}`,
      href: `/notes?open=${n.id}`,
    })),
    ...data.quizzes.map((q) => ({
      kind: "quiz" as const,
      at: q.completedAt,
      label: `Quiz: ${q.topic} · ${q.score}%`,
      href: "/progress",
    })),
    ...data.plans.map((p) => ({
      kind: "plan" as const,
      at: p.createdAt,
      label: `Plan: ${p.goal}`,
      href: "/planner",
    })),
  ];
  return list.sort((a, b) => b.at.localeCompare(a.at));
}

/**
 * Consecutive local calendar days with at least one session. Today counts if
 * there's activity today; if not, the streak is still alive from yesterday
 * (so it doesn't read as 0 first thing in the morning).
 */
export function streak(data: AppData, now = new Date()): { days: number; activeToday: boolean } {
  const days = new Set(activities(data).map((a) => dayKey(a.at)));
  const today = dayKey(now);
  const activeToday = days.has(today);
  let cursor = activeToday ? now : addDays(now, -1);
  let count = 0;
  while (days.has(dayKey(cursor))) {
    count++;
    cursor = addDays(cursor, -1);
  }
  return { days: count, activeToday };
}

export function average(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

export function normaliseTopic(topic: string): string {
  return topic.trim().toLowerCase().replace(/\s+/g, " ");
}

export interface TopicStat {
  topic: string;
  attempts: number;
  average: number;
  lastScore: number;
  lastAt: string;
}

/** Quiz performance grouped by topic (case-insensitive), weakest first. */
export function topicStats(quizzes: QuizResult[]): TopicStat[] {
  const groups = new Map<string, QuizResult[]>();
  for (const q of quizzes) {
    const key = normaliseTopic(q.topic);
    groups.set(key, [...(groups.get(key) ?? []), q]);
  }
  const stats: TopicStat[] = [];
  for (const list of groups.values()) {
    const sorted = [...list].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
    const last = sorted[sorted.length - 1];
    stats.push({
      topic: last.topic.trim(),
      attempts: list.length,
      average: average(list.map((q) => q.score)) ?? 0,
      lastScore: last.score,
      lastAt: last.completedAt,
    });
  }
  return stats.sort((a, b) => a.average - b.average);
}

export const WEAK_THRESHOLD = 70;
export const STRONG_THRESHOLD = 80;

export function weakTopics(quizzes: QuizResult[]): TopicStat[] {
  return topicStats(quizzes).filter((t) => t.average < WEAK_THRESHOLD);
}

export function strongTopics(quizzes: QuizResult[]): TopicStat[] {
  return topicStats(quizzes)
    .filter((t) => t.average >= STRONG_THRESHOLD)
    .sort((a, b) => b.average - a.average);
}

export const PROGRESS_UNLOCK_QUIZZES = 3;

/** The aggregate snapshot sent to /api/ai/analyze. */
export function progressSnapshot(quizzes: QuizResult[]) {
  const sorted = [...quizzes].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  const scores = sorted.map((q) => q.score);
  const half = Math.floor(scores.length / 2);
  const earlier = average(scores.slice(0, half));
  const recent = average(scores.slice(half));
  return {
    quizzesTaken: quizzes.length,
    overallAverage: average(scores) ?? 0,
    earlierAverage: earlier,
    recentAverage: recent,
    topics: topicStats(quizzes).map(({ topic, attempts, average, lastScore }) => ({
      topic,
      attempts,
      average,
      lastScore,
    })),
  };
}

export function relativeTime(iso: string, now = new Date()): string {
  const diff = (now.getTime() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  const today = dayKey(now);
  const yesterday = dayKey(addDays(now, -1));
  const k = dayKey(iso);
  if (k === today) return `${Math.floor(diff / 3600)} h ago`;
  if (k === yesterday) return "yesterday";
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
