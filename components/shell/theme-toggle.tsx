"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useData } from "@/components/providers/data-provider";
import { cn } from "cn";

/** Flips between light and night-owl. "System" can be restored in Settings. */
export function ThemeToggle({ className, withLabel = false }: { className?: string; withLabel?: boolean }) {
  const { update } = useData();
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const el = document.documentElement;
    const sync = () => setIsDark(el.classList.contains("dark"));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  const label = isDark ? "Switch to light mode" : "Switch to night-owl mode";
  return (
    <button
      type="button"
      onClick={() =>
        update((d) => ({ ...d, settings: { ...d.settings, theme: isDark ? "light" : "dark" } }))
      }
      aria-label={label}
      title={label}
      className={cn(
        "press inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-2xl border-2 border-outline bg-surface px-3 font-bold shadow-hard-sm",
        className,
      )}
    >
      {isDark ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
      {withLabel && <span className="text-sm">{isDark ? "Light mode" : "Night owl"}</span>}
    </button>
  );
}
