import { quizOutput, quizRequest } from "@/lib/ai/schemas";
import { quizSystem, wrapStudentInput } from "@/lib/ai/prompts";
import { generateJson } from "@/lib/ai/gemini";
import { assertQuizSecret, sealQuiz } from "@/lib/crypto";
import { handleError, ok, readBody } from "@/lib/api/respond";

/**
 * POST /api/ai/quiz — questions + a sealed answer token.
 * The response contains NO answers or explanations: those are encrypted into
 * `token` and only revealed by /api/quiz/submit.
 */
export async function POST(req: Request) {
  const body = await readBody(req, quizRequest);
  if (!body.ok) return body.res;
  const { topic, level, difficulty, count } = body.data;
  try {
    assertQuizSecret();
    const quiz = await generateJson({
      schema: quizOutput,
      system: quizSystem(level, difficulty, count),
      prompt: `Write a ${difficulty} quiz with exactly ${count} questions on:\n${wrapStudentInput(topic)}`,
      check: (q) => {
        if (q.questions.length !== count) return `expected ${count} questions`;
        const dup = q.questions.some((qq) => new Set(qq.options.map((o) => o.trim().toLowerCase())).size !== 4);
        return dup ? "duplicate options" : null;
      },
    });
    const token = sealQuiz(
      quiz.questions.map((q) => q.answerIndex),
      quiz.questions.map((q) => q.explanation),
    );
    return ok({
      questions: quiz.questions.map((q) => ({ question: q.question, options: q.options })),
      token,
    });
  } catch (e) {
    return handleError(e);
  }
}
