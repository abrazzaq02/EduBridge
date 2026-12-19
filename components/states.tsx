"use client";

import { AlertTriangle, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "cn";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function LoadingState({ label = "Loading…", className }: { label?: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("flex items-center gap-3 py-10 font-semibold", className)}>
      <LoaderCircle className="size-5 animate-spin" aria-hidden />
      {label}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  className,
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div role="alert" className={cn("card-flat fill-peach flex flex-col gap-3 p-5 sm:flex-row sm:items-center", className)}>
      <AlertTriangle className="size-6 shrink-0" aria-hidden />
      <p className="flex-1 font-semibold">{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("card-flat flex flex-col items-start gap-3 border-dashed p-6", className)}>
      {icon}
      <h2 className="text-xl font-bold">{title}</h2>
      {children && <div className="text-muted-foreground">{children}</div>}
      {action}
    </div>
  );
}

/** Small animated dots used while the AI is thinking. */
export function TypingDots({ label }: { label: string }) {
  return (
    <span role="status" aria-live="polite" className="inline-flex items-center gap-2 font-semibold">
      <span className="flex gap-1" aria-hidden>
        <span className="typing-dot size-2 rounded-full bg-current" />
        <span className="typing-dot size-2 rounded-full bg-current [animation-delay:150ms]" />
        <span className="typing-dot size-2 rounded-full bg-current [animation-delay:300ms]" />
      </span>
      {label}
    </span>
  );
}
