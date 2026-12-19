/**
 * Deterministic plan maths. Gemini proposes tasks; this code guarantees each
 * study day's durations add up to exactly the student's minutes per day.
 */

interface Timed {
  minutes: number;
}

export function fitToBudget<T extends Timed>(tasks: T[], budget: number): T[] {
  if (tasks.length === 0 || budget <= 0) return [];
  const step = budget % 5 === 0 ? 5 : 1;
  // Never more tasks than can each get at least one step.
  const list = tasks.slice(0, Math.max(1, Math.floor(budget / step)));
  const total = list.reduce((s, t) => s + Math.max(t.minutes, 1), 0);

  const scaled = list.map((t) => ({
    ...t,
    minutes: Math.max(step, Math.round(((Math.max(t.minutes, 1) / total) * budget) / step) * step),
  }));

  // Fix rounding drift one step at a time, largest tasks absorb it first.
  let diff = budget - scaled.reduce((s, t) => s + t.minutes, 0);
  let guard = 1000;
  while (diff !== 0 && guard-- > 0) {
    const order = [...scaled.keys()].sort((a, b) => scaled[b].minutes - scaled[a].minutes);
    const idx = diff > 0 ? order[0] : order.find((i) => scaled[i].minutes > step);
    if (idx === undefined) break;
    const delta = diff > 0 ? step : -step;
    scaled[idx].minutes += delta;
    diff -= delta;
  }
  return scaled;
}
