"use client";

import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import type { QuizResult } from "@/types";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

const config = {
  score: { label: "Score", color: "var(--color-grape)" },
} satisfies ChartConfig;

/** Score history, oldest → newest, last 20 quizzes. */
export function ScoreChart({ quizzes }: { quizzes: QuizResult[] }) {
  const rows = [...quizzes]
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt))
    .slice(-20)
    .map((q, i) => ({
      n: `#${i + 1}`,
      score: q.score,
      topic: q.topic,
      date: new Date(q.completedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    }));

  return (
    <figure>
      <ChartContainer config={config} className="aspect-auto h-56 w-full">
        <BarChart data={rows} margin={{ left: -16, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} strokeDasharray="4 4" />
          <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickLine={false} axisLine={false} />
          <ReferenceLine y={70} stroke="var(--color-peach)" strokeDasharray="6 4" strokeWidth={2} />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => {
                  const p = payload?.[0]?.payload as { topic?: string; date?: string } | undefined;
                  return p ? `${p.topic} · ${p.date}` : "";
                }}
              />
            }
          />
          <Bar
            dataKey="score"
            fill="var(--color-score)"
            stroke="var(--outline)"
            strokeWidth={2}
            radius={[8, 8, 0, 0]}
            maxBarSize={44}
          />
        </BarChart>
      </ChartContainer>
      <figcaption className="sr-only">
        Bar chart of your last {rows.length} quiz scores:{" "}
        {rows.map((r) => `${r.topic} ${r.score}% on ${r.date}`).join("; ")}.
      </figcaption>
    </figure>
  );
}
