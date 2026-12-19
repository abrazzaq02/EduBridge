import Link from "next/link";
import { cn } from "cn";

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2 rounded-xl font-heading text-xl font-bold", className)}
    >
      <span
        aria-hidden
        className="grid size-9 place-items-center rounded-xl border-2 border-ink bg-butter text-ink shadow-[2px_2px_0_var(--outline)]"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M3 16c3-6 15-6 18 0" />
          <path d="M7 16v3M17 16v3M12 12v7" />
        </svg>
      </span>
      EduBridge
    </Link>
  );
}
