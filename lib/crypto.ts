/**
 * Seal / open quiz answer keys with AES-256-GCM so answers never reach the
 * browser before the student submits, without needing a database.
 *
 * Token = base64url( iv[12] | authTag[16] | ciphertext ).
 * The key is derived from QUIZ_SECRET with SHA-256, so any sufficiently random
 * string works (we recommend `openssl rand -base64 32`).
 */
import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

export interface SealedQuiz {
  /** correct option index per question */
  answers: number[];
  explanations: string[];
  /** expiry, ms since epoch */
  exp: number;
}

const QUIZ_TTL_MS = 6 * 60 * 60 * 1000; // a quiz can be submitted for 6 hours

export class CryptoConfigError extends Error {}

function key(): Buffer {
  const secret = process.env.QUIZ_SECRET;
  if (!secret || secret.length < 16) {
    throw new CryptoConfigError(
      process.env.NODE_ENV === "production"
        ? "Quizzes aren't configured on this server yet."
        : "QUIZ_SECRET is missing or too short. Generate one with `openssl rand -base64 32` and add it to .env.local.",
    );
  }
  return createHash("sha256").update(secret, "utf8").digest();
}

/** Fail fast before spending a Gemini call on a quiz we couldn't seal. */
export function assertQuizSecret(): void {
  key();
}

export function sealQuiz(answers: number[], explanations: string[]): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const payload: SealedQuiz = { answers, explanations, exp: Date.now() + QUIZ_TTL_MS };
  const ct = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]).toString("base64url");
}

/** Returns null if the token is forged, corrupted or expired. */
export function openQuiz(token: string): SealedQuiz | null {
  try {
    const buf = Buffer.from(token, "base64url");
    if (buf.length < 29) return null;
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const ct = buf.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    const json = Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
    const data = JSON.parse(json) as SealedQuiz;
    if (!Array.isArray(data.answers) || typeof data.exp !== "number") return null;
    if (Date.now() > data.exp) return null;
    return data;
  } catch (e) {
    if (e instanceof CryptoConfigError) throw e;
    return null;
  }
}
