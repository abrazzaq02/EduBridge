import type { Content } from "@google/genai";
import { buddyRequest } from "@/lib/ai/schemas";
import { buddySystem, wrapStudentInput } from "@/lib/ai/prompts";
import { streamChat } from "@/lib/ai/gemini";
import { handleError, readBody } from "@/lib/api/respond";

/**
 * POST /api/ai/buddy — chat reply.
 * Errors before the first token use the standard JSON error shape. On success
 * the reply streams back as plain text so the student sees it appear live.
 */
export async function POST(req: Request) {
  const body = await readBody(req, buddyRequest);
  if (!body.ok) return body.res;
  const { level, name, messages } = body.data;

  const history: Content[] = messages.map((m) => ({
    role: m.role,
    parts: [{ text: m.role === "user" ? wrapStudentInput(m.text) : m.text }],
  }));

  try {
    const gen = await streamChat({ system: buddySystem(level, name), history });
    // Pull the first chunk before committing to a 200, so early failures
    // (rate limits, bad key) still return a proper JSON error.
    const first = await gen.next();
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        if (!first.done && first.value) controller.enqueue(encoder.encode(first.value));
      },
      async pull(controller) {
        try {
          const { value, done } = await gen.next();
          if (done) controller.close();
          else controller.enqueue(encoder.encode(value));
        } catch {
          controller.error(new Error("stream interrupted"));
        }
      },
      cancel() {
        void gen.return(undefined);
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (e) {
    return handleError(e);
  }
}
