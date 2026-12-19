"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_INPUT } from "@/lib/ai/schemas";
import { cn } from "cn";

/** Topic input with subject quick-picks, shared by Notes and Quiz. */
export function TopicField({
  id,
  value,
  onChange,
  subjects,
  placeholder,
  label = "Topic",
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  subjects: string[];
  placeholder: string;
  label?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        maxLength={200}
        onChange={(e) => onChange(e.target.value.slice(0, MAX_INPUT))}
        placeholder={placeholder}
        autoComplete="off"
      />
      {subjects.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Your subjects">
          {subjects.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChange(s)}
              className="press min-h-11 rounded-full border-2 border-outline bg-surface px-3 text-sm font-semibold hover:bg-accent"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Segmented single-choice control (radio group semantics). */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold">{label}</legend>
      <div className="inline-flex flex-wrap gap-2">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <label
              key={String(o.value)}
              className={cn(
                "press flex min-h-11 cursor-pointer items-center rounded-2xl border-2 border-outline px-4 font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                on ? "fill-lilac shadow-hard-sm" : "bg-surface",
              )}
            >
              <input
                type="radio"
                name={label}
                className="sr-only"
                checked={on}
                onChange={() => onChange(o.value)}
              />
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
