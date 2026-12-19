"use client";

import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import type { EducationLevel } from "@/types";
import { Input } from "@/components/ui/input";
import { cn } from "cn";

export const LEVELS: { value: EducationLevel; label: string; hint: string }[] = [
  { value: "school", label: "School", hint: "Grades 6–12, O/A levels" },
  { value: "college", label: "College", hint: "Intermediate, diploma" },
  { value: "university", label: "University", hint: "Undergrad and beyond" },
];

export const SUGGESTED_SUBJECTS = [
  "Biology",
  "Chemistry",
  "Physics",
  "Maths",
  "Computer Science",
  "English",
  "History",
  "Economics",
  "Geography",
  "Psychology",
];

export const MAX_NAME = 40;

export function LevelPicker({
  value,
  onChange,
  legend = "Education level",
}: {
  value: EducationLevel | null;
  onChange: (v: EducationLevel) => void;
  legend?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold">{legend}</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {LEVELS.map((l) => {
          const checked = value === l.value;
          return (
            <label
              key={l.value}
              className={cn(
                "press flex cursor-pointer flex-col gap-0.5 rounded-2xl border-2 border-outline p-3 shadow-hard-sm has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                checked ? "fill-lilac" : "bg-surface",
              )}
            >
              <input
                type="radio"
                name="level"
                value={l.value}
                checked={checked}
                onChange={() => onChange(l.value)}
                className="sr-only"
              />
              <span className="flex items-center justify-between font-bold">
                {l.label}
                {checked && <Check className="size-4" aria-hidden />}
              </span>
              <span className={cn("text-sm", checked ? "text-ink/80" : "text-muted-foreground")}>{l.hint}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function SubjectPicker({
  value,
  onChange,
  legend = "Favourite subjects",
}: {
  value: string[];
  onChange: (v: string[]) => void;
  legend?: string;
}) {
  const [custom, setCustom] = useState("");
  const options = Array.from(new Set([...SUGGESTED_SUBJECTS, ...value]));
  const toggle = (s: string) =>
    onChange(value.includes(s) ? value.filter((x) => x !== s) : [...value, s]);

  const addCustom = () => {
    const s = custom.trim().slice(0, 40);
    if (!s) return;
    if (!value.some((v) => v.toLowerCase() === s.toLowerCase())) onChange([...value, s]);
    setCustom("");
  };

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((s) => {
          const on = value.includes(s);
          return (
            <button
              type="button"
              key={s}
              aria-pressed={on}
              onClick={() => toggle(s)}
              className={cn(
                "press inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-outline px-4 text-sm font-semibold",
                on ? "fill-matcha shadow-hard-sm" : "bg-surface",
              )}
            >
              {on && <Check className="size-4" aria-hidden />}
              {s}
              {on && !SUGGESTED_SUBJECTS.includes(s) && <X className="size-3.5" aria-label="remove" />}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex gap-2">
        <label htmlFor="custom-subject" className="sr-only">
          Add another subject
        </label>
        <Input
          id="custom-subject"
          value={custom}
          maxLength={40}
          placeholder="Add another subject"
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
          }}
        />
        <button
          type="button"
          onClick={addCustom}
          aria-label="Add subject"
          className="press grid size-11 shrink-0 place-items-center rounded-2xl border-2 border-outline bg-surface shadow-hard-sm"
        >
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
    </fieldset>
  );
}
