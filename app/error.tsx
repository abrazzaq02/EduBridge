"use client";

import { Button } from "@/components/ui/button";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-4 p-6">
      <span className="sticker bg-peach">oops</span>
      <h1 className="text-4xl font-bold">Something tripped over.</h1>
      <p className="text-muted-foreground">Your saved stuff is fine. Try that again.</p>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
