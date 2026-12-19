"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartNoAxesColumn, Settings } from "lucide-react";
import { NAV_ITEMS } from "./nav";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { FocusTicker } from "@/components/home/focus-ticker";
import { cn } from "cn";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-butter focus:px-3 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r-2 border-outline px-4 py-6 md:flex">
        <Logo href="/home" className="px-2" />
        <nav aria-label="Main" className="flex flex-col gap-1.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-2xl border-2 px-3 font-semibold transition-colors",
                  active
                    ? "border-outline bg-lilac text-ink shadow-hard-sm"
                    : "border-transparent hover:bg-accent",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-3 px-1">
          <ThemeToggle withLabel className="justify-start" />
          <p className="text-xs text-muted-foreground">Your stuff is saved on this device only.</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b-2 border-outline bg-background/95 px-4 py-2 backdrop-blur md:hidden">
          <Logo href="/home" className="text-lg" />
          <div className="flex items-center gap-2">
            <Link
              href="/progress"
              aria-label="Progress"
              aria-current={isActive(pathname, "/progress") ? "page" : undefined}
              className={cn(
                "press grid size-11 place-items-center rounded-2xl border-2 border-outline shadow-hard-sm",
                isActive(pathname, "/progress") ? "bg-lilac text-ink" : "bg-surface",
              )}
            >
              <ChartNoAxesColumn className="size-5" aria-hidden />
            </Link>
            <Link
              href="/settings"
              aria-label="Settings"
              aria-current={isActive(pathname, "/settings") ? "page" : undefined}
              className={cn(
                "press grid size-11 place-items-center rounded-2xl border-2 border-outline shadow-hard-sm",
                isActive(pathname, "/settings") ? "bg-lilac text-ink" : "bg-surface",
              )}
            >
              <Settings className="size-5" aria-hidden />
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-12">
          {children}
        </main>

        <FocusTicker />

        {/* Mobile bottom tabs */}
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-outline bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        >
          <ul className="mx-auto grid max-w-md grid-cols-5">
            {NAV_ITEMS.filter((n) => n.mobile).map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold"
                  >
                    <span
                      className={cn(
                        "grid h-8 w-12 place-items-center rounded-full border-2 transition-colors",
                        active ? "border-outline bg-lilac text-ink" : "border-transparent",
                      )}
                    >
                      <Icon className="size-5" aria-hidden />
                    </span>
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
