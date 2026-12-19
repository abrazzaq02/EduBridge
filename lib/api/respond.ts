/**
 * Uniform route helpers: { data } on success, { error: { code, message } } on failure.
 */
import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { AiError, toAiError } from "@/lib/ai/gemini";
import { CryptoConfigError } from "@/lib/crypto";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function fail(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/** Parse + validate a JSON body. Returns either the data or a ready error response. */
export async function readBody<S extends z.ZodType>(
  req: Request,
  schema: S,
): Promise<{ ok: true; data: z.infer<S> } | { ok: false; res: NextResponse }> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return { ok: false, res: fail("bad_request", "Request body must be JSON.", 400) };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const where = first?.path.length ? `${first.path.join(".")}: ` : "";
    return {
      ok: false,
      res: fail("invalid_input", `${where}${first?.message ?? "Invalid input."}`, 400),
    };
  }
  return { ok: true, data: parsed.data };
}

/** Map any thrown error into the standard failure shape. */
export function handleError(e: unknown) {
  if (e instanceof CryptoConfigError) return fail("missing_secret", e.message, 503);
  const err = e instanceof AiError ? e : toAiError(e);
  return fail(err.code, err.message, err.status);
}
