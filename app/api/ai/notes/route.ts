import { notesOutput, notesRequest } from "@/lib/ai/schemas";
import { notesSystem, wrapStudentInput } from "@/lib/ai/prompts";
import { generateJson } from "@/lib/ai/gemini";
import { handleError, ok, readBody } from "@/lib/api/respond";

/** POST /api/ai/notes — structured study notes. */
export async function POST(req: Request) {
  const body = await readBody(req, notesRequest);
  if (!body.ok) return body.res;
  const { topic, level } = body.data;
  try {
    const notes = await generateJson({
      schema: notesOutput,
      system: notesSystem(level),
      prompt: `Make study notes on this topic:\n${wrapStudentInput(topic)}`,
    });
    return ok(notes);
  } catch (e) {
    return handleError(e);
  }
}
