import { studyPlanOutput, studyPlanRequest } from "@/lib/ai/schemas";
import { studyPlanSystem, wrapStudentInput } from "@/lib/ai/prompts";
import { generateJson } from "@/lib/ai/gemini";
import { fitToBudget } from "@/lib/plan";
import { handleError, ok, readBody } from "@/lib/api/respond";

/** POST /api/ai/study-plan — a 7-day plan that fits the time the student has. */
export async function POST(req: Request) {
  const body = await readBody(req, studyPlanRequest);
  if (!body.ok) return body.res;
  const input = body.data;
  const { level, minutesPerDay, daysPerWeek } = input;

  const start = new Date(`${input.startDate}T00:00:00Z`);
  const dayNames = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    return `Day ${i + 1}: ${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" })}`;
  });
  const daysToExam = input.examDate
    ? Math.round((Date.parse(`${input.examDate}T00:00:00Z`) - start.getTime()) / 86_400_000)
    : null;

  const prompt = [
    `Start date: ${input.startDate}. The 7 days are:\n${dayNames.join("\n")}`,
    `Study days this week: exactly ${daysPerWeek}. Minutes per study day: exactly ${minutesPerDay}.`,
    daysToExam !== null
      ? `Exam is ${daysToExam >= 0 ? `in ${daysToExam} day(s), on ${input.examDate}` : `listed as ${input.examDate}, which has already passed; ignore it`}.`
      : "No exam date given.",
    `Goal, subjects and weak topics (student-written):\n${wrapStudentInput(
      JSON.stringify({ goal: input.goal, subjects: input.subjects, weakTopicsFirst: input.weakTopics }, null, 2),
    )}`,
  ].join("\n\n");

  try {
    const plan = await generateJson({
      schema: studyPlanOutput,
      system: studyPlanSystem(level),
      prompt,
      check: (p) => {
        const studyDays = p.days.filter((d) => d.tasks.length > 0).length;
        return studyDays === daysPerWeek ? null : `expected ${daysPerWeek} study days, got ${studyDays}`;
      },
    });
    // Guarantee the durations add up to exactly the time the student has.
    const days = plan.days.map((d) => ({ ...d, tasks: fitToBudget(d.tasks, minutesPerDay) }));
    return ok({ summary: plan.summary, days });
  } catch (e) {
    return handleError(e);
  }
}
