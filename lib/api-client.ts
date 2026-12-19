/**
 * Browser-side helpers for calling our API routes.
 */
import type { ApiResponse } from "@/types";

export class ClientApiError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

const OFFLINE = "You seem to be offline. Check your connection and try again.";

async function errorFrom(res: Response): Promise<ClientApiError> {
  try {
    const body = (await res.json()) as ApiResponse<unknown>;
    if ("error" in body) return new ClientApiError(body.error.code, body.error.message);
  } catch {
    /* fall through */
  }
  if (res.status === 429) return new ClientApiError("rate_limited", "Too many requests. Give it a minute and try again.");
  return new ClientApiError("unknown", "Something went wrong on our side. Please try again.");
}

export async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ClientApiError("network", OFFLINE);
  }
  if (!res.ok) throw await errorFrom(res);
  const json = (await res.json()) as ApiResponse<T>;
  if ("error" in json) throw new ClientApiError(json.error.code, json.error.message);
  return json.data;
}

/** POST and stream a plain-text body, calling onChunk with the text so far. */
export async function postStream(
  url: string,
  body: unknown,
  onChunk: (textSoFar: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ClientApiError("network", OFFLINE);
  }
  if (!res.ok || !res.body) throw await errorFrom(res);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      text += decoder.decode(value, { stream: true });
      onChunk(text);
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    if (!text) throw new ClientApiError("stream", "The reply got cut off. Please try again.");
    // Keep the partial reply rather than throwing it away.
    text += "\n\n_(reply cut off — ask again if you need the rest)_";
  }
  text += decoder.decode();
  if (!text.trim()) throw new ClientApiError("empty", "The AI didn't send anything back. Please try again.");
  return text;
}

export function friendly(e: unknown): string {
  if (e instanceof ClientApiError) return e.message;
  return "Something went wrong. Please try again.";
}
