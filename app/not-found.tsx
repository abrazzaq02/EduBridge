import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-4 p-6">
      <span className="sticker bg-butter">404</span>
      <h1 className="text-4xl font-bold">This page skipped class.</h1>
      <p className="text-muted-foreground">The link might be old or mistyped.</p>
      <Link href="/home" className={buttonVariants()}>
        Back to studying
      </Link>
    </main>
  );
}
