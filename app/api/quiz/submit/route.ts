import { quizSubmitRequest } from "@/lib/ai/schemas";
import { openQuiz } from "@/lib/crypto";
import { fail, handleError, ok, readBody } from "@/lib/api/respond";

/** POST /api/quiz/submit — score the student's choices against the sealed token. */
export async function POST(req: Request) {
  const body = await readBody(req, quizSubmitRequest);
  if (!body.ok) return body.res;
  const { token, choices } = body.data;
  try {
    const sealed = openQuiz(token);
    if (!sealed) {
      return fail("invalid_token", "This quiz has expired or was changed. Start a fresh one.", 400);
    }
    if (choices.length !== sealed.answers.length) {
      return fail("invalid_input", "Answer count doesn't match the quiz.", 400);
    }
    const results = sealed.answers.map((correctIndex, i) => ({
      correctIndex,
      chosenIndex: choices[i],
      isCorrect: choices[i] === correctIndex,
      explanation: sealed.explanations[i] ?? "",
    }));
    const correct = results.filter((r) => r.isCorrect).length;
    const total = results.length;
    return ok({ correct, total, score: Math.round((correct / total) * 100), results });
  } catch (e) {
    return handleError(e);
  }
}
