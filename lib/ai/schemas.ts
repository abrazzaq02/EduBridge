/**
 * Zod schemas for (1) incoming API requests and (2) Gemini's structured output.
 * Output schemas double as the JSON schema we hand Gemini (via z.toJSONSchema),
 * so the contract lives in exactly one place.
 */
import { z } from "zod";

export const MAX_INPUT = 2000;

const level = z.enum(["school", "college", "university"]);
const shortText = (max = 120) => z.string().trim().min(1).max(max);

// ---------------- Requests ----------------

export const buddyRequest = z.object({
  level,
  name: z.string().trim().max(40).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "model"]),
        text: z.string().trim().min(1).max(MAX_INPUT * 4),
      }),
    )
    .min(1)
    .max(10)
    .refine((m) => m[m.length - 1].role === "user", "Last message must be from the student")
    .refine((m) => m[m.length - 1].text.length <= MAX_INPUT, `Messages are capped at ${MAX_INPUT} characters`),
});

export const notesRequest = z.object({
  topic: shortText(200),
  level,
});

export const quizRequest = z.object({
  topic: shortText(200),
  level,
  difficulty: z.enum(["easy", "medium", "hard"]),
  count: z.union([z.literal(5), z.literal(10)]),
});

export const quizSubmitRequest = z.object({
  token: z.string().min(20).max(20000),
  choices: z.array(z.number().int().min(0).max(3).nullable()).min(1).max(10),
});

export const analyzeRequest = z.object({
  level,
  quizzesTaken: z.number().int().min(1).max(10000),
  overallAverage: z.number().min(0).max(100),
  earlierAverage: z.number().min(0).max(100).nullable(),
  recentAverage: z.number().min(0).max(100).nullable(),
  topics: z
    .array(
      z.object({
        topic: shortText(200),
        attempts: z.number().int().min(1),
        average: z.number().min(0).max(100),
        lastScore: z.number().min(0).max(100),
      }),
    )
    .min(1)
    .max(50),
});

export const studyPlanRequest = z.object({
  level,
  goal: shortText(300),
  subjects: z.array(shortText(60)).min(1).max(10),
  minutesPerDay: z.number().int().min(15).max(600),
  daysPerWeek: z.number().int().min(1).max(7),
  examDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  /** yyyy-mm-dd of "day 1", from the student's own clock (local date). */
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weakTopics: z.array(shortText(200)).max(10).default([]),
});

// ---------------- Gemini outputs ----------------

export const notesOutput = z.object({
  title: z.string().min(1),
  tldr: z.string().min(1),
  sections: z
    .array(
      z.object({
        heading: z.string().min(1),
        summary: z.string().min(1),
        keyPoints: z.array(z.string().min(1)).min(1).max(8),
      }),
    )
    .min(2)
    .max(8),
  definitions: z.array(z.object({ term: z.string().min(1), definition: z.string().min(1) })).max(12),
  examples: z.array(z.object({ title: z.string().min(1), explanation: z.string().min(1) })).min(1).max(5),
});

export const quizQuestionOutput = z.object({
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  answerIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(1),
});
export const quizOutput = z.object({ questions: z.array(quizQuestionOutput).min(1).max(10) });

export const analyzeOutput = z.object({
  headline: z.string().min(1),
  tips: z
    .array(
      z.object({
        title: z.string().min(1),
        detail: z.string().min(1),
        topic: z.string().nullable(),
      }),
    )
    .min(3)
    .max(5),
});

export const studyPlanOutput = z.object({
  summary: z.string().min(1),
  days: z
    .array(
      z.object({
        focus: z.string(),
        tasks: z
          .array(
            z.object({
              title: z.string().min(1),
              subject: z.string().min(1),
              minutes: z.number().int().min(5).max(600),
            }),
          )
          .max(8),
      }),
    )
    .length(7),
});

export type NotesOutput = z.infer<typeof notesOutput>;
export type QuizOutput = z.infer<typeof quizOutput>;
export type AnalyzeOutput = z.infer<typeof analyzeOutput>;
export type StudyPlanOutput = z.infer<typeof studyPlanOutput>;
