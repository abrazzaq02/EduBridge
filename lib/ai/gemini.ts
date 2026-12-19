/**
 * The one and only Gemini client. Server-only.
 */
import "server-only";
import { ApiError, GoogleGenAI, type Content } from "@google/genai";
import { z } from "zod";

export const DEFAULT_MODEL = "gemini-flash-latest";

export class AiError extends Error {
  constructor(
    public code: "missing_key" | "rate_limited" | "bad_output" | "upstream" | "blocked",
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AiError(
      "missing_key",
      process.env.NODE_ENV === "production"
        ? "The AI isn't configured on this server yet. Please try again later."
        : "GEMINI_API_KEY is missing. Add it to .env.local (get one free at aistudio.google.com) and restart the dev server.",
      503,
    );
  }
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

export function modelName(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

/** Translate SDK/network errors into friendly AiErrors. Never logs student content. */
export function toAiError(e: unknown): AiError {
  if (e instanceof AiError) return e;
  if (e instanceof ApiError) {
    if (e.status === 429) {
      return new AiError("rate_limited", "Too many requests. Give it a minute and try again.", 429);
    }
    if (e.status === 400 || e.status === 403) {
      const keyProblem = /api key|API_KEY|permission/i.test(e.message);
      if (keyProblem) {
        return new AiError(
          "missing_key",
          process.env.NODE_ENV === "production"
            ? "The AI service rejected our key. Please try again later."
            : `Gemini rejected GEMINI_API_KEY (${e.status}). Check the key in .env.local.`,
          503,
        );
      }
    }
    if (e.status === 404 && process.env.NODE_ENV !== "production") {
      return new AiError("upstream", `Gemini model "${modelName()}" was not found. Check GEMINI_MODEL.`, 502);
    }
    console.error(`[ai] Gemini API error ${e.status}`);
    return new AiError("upstream", "The AI is having a moment. Please try again.", 502);
  }
  console.error("[ai] Unexpected error calling Gemini:", e instanceof Error ? e.name : typeof e);
  return new AiError("upstream", "Couldn't reach the AI. Check your connection and try again.", 502);
}

/**
 * Gemini accepts a subset of JSON Schema. Drop meta keys it doesn't need;
 * Zod re-validates the exact shape (including no extra keys) afterwards.
 */
function toGeminiSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(toGeminiSchema);
  if (!node || typeof node !== "object") return node;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === "$schema" || k === "additionalProperties") continue;
    out[k] = toGeminiSchema(v);
  }
  return out;
}

/**
 * Ask Gemini for JSON matching `schema`. Uses structured output
 * (responseMimeType + responseJsonSchema) and validates with Zod.
 * If the output is malformed it retries once, then throws a friendly error.
 */
export async function generateJson<T extends z.ZodType>(opts: {
  schema: T;
  system: string;
  prompt: string;
  /** Extra semantic checks beyond the schema; return an error string to reject. */
  check?: (value: z.infer<T>) => string | null;
  temperature?: number;
}): Promise<z.infer<T>> {
  const ai = getClient();
  const jsonSchema = toGeminiSchema(z.toJSONSchema(opts.schema, { target: "draft-7" }));
  let lastProblem = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    let text: string | undefined;
    try {
      const res = await ai.models.generateContent({
        model: modelName(),
        contents: opts.prompt,
        config: {
          systemInstruction: opts.system,
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchema,
          temperature: opts.temperature ?? 0.7,
        },
      });
      text = res.text;
      if (!text && res.promptFeedback?.blockReason) {
        throw new AiError("blocked", "That request was blocked by the AI's safety filters. Try rephrasing it.", 422);
      }
    } catch (e) {
      throw toAiError(e);
    }

    try {
      const parsed = opts.schema.safeParse(JSON.parse(text ?? ""));
      if (parsed.success) {
        const problem = opts.check?.(parsed.data) ?? null;
        if (!problem) return parsed.data;
        lastProblem = problem;
      } else {
        lastProblem = "schema mismatch";
      }
    } catch {
      lastProblem = "invalid JSON";
    }
  }

  console.error(`[ai] Malformed output after retry (${lastProblem})`);
  throw new AiError("bad_output", "The AI got its wires crossed. Please try again.", 502);
}

/** Stream a chat reply as plain text chunks. */
export async function streamChat(opts: {
  system: string;
  history: Content[];
}): Promise<AsyncGenerator<string>> {
  const ai = getClient();
  let stream;
  try {
    stream = await ai.models.generateContentStream({
      model: modelName(),
      contents: opts.history,
      config: { systemInstruction: opts.system, temperature: 0.7 },
    });
  } catch (e) {
    throw toAiError(e);
  }
  return (async function* () {
    for await (const chunk of stream) {
      const t = chunk.text;
      if (t) yield t;
    }
  })();
}
