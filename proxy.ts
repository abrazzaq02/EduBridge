/**
 * Light abuse protection (Next.js 16 renamed middleware.ts to proxy.ts).
 *
 * A fixed-window, per-IP limit kept in memory: 20 AI requests per minute.
 * In-memory state resets between serverless instances / cold starts, which is
 * good enough for a hackathon demo (see README → Known limitations).
 */
import { NextResponse, type NextRequest } from "next/server";

const WINDOW_MS = 60_000;
const LIMITS = { ai: 20, submit: 60 } as const;

const hits = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

export function proxy(req: NextRequest) {
  const bucket = req.nextUrl.pathname.startsWith("/api/ai/") ? "ai" : "submit";
  const limit = LIMITS[bucket];
  const key = `${bucket}:${clientIp(req)}`;
  const now = Date.now();

  // Opportunistic cleanup so the map can't grow forever.
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }

  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return NextResponse.next();
  }
  entry.count++;
  if (entry.count > limit) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many requests. Give it a minute and try again." } },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/ai/:path*", "/api/quiz/:path*"],
};
