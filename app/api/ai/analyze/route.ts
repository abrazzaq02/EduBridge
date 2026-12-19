import { analyzeOutput, analyzeRequest } from "@/lib/ai/schemas";
import { analyzeSystem, wrapStudentInput } from "@/lib/ai/prompts";
import { generateJson } from "@/lib/ai/gemini";
import { handleError, ok, readBody } from "@/lib/api/respond";

/**
 * POST /api/ai/analyze — tips from aggregated quiz stats.
 * The client computes every number (lib/stats.ts); Gemini only writes advice.
 */
export async function POST(req: Request) {
  const body = await readBody(req, analyzeRequest);
  if (!body.ok) return body.res;
  const { level, ...stats } = body.data;
  try {
    const tips = await generateJson({
      schema: analyzeOutput,
      system: analyzeSystem(level),
      // Topic names are student-written, so the whole payload is wrapped.
      prompt: `Here are the student's computed quiz statistics as JSON (averages and scores are percentages):\n${wrapStudentInput(
        JSON.stringify(stats, null, 2),
      )}`,
      temperature: 0.5,
    });
    return ok(tips);
  } catch (e) {
    return handleError(e);
  }
}
