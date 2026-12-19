"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import type { EducationLevel } from "@/types";
import { useData } from "@/components/providers/data-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LevelPicker, MAX_NAME, SubjectPicker } from "@/components/profile/profile-fields";
import { Logo } from "@/components/shell/logo";
import { LoadingState } from "@/components/states";

const STEPS = ["Your name", "Your level", "Your subjects"] as const;

export default function WelcomePage() {
  const { status, data, update } = useData();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [level, setLevel] = useState<EducationLevel | null>(null);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);

  // Already set up? Go straight home.
  useEffect(() => {
    if (status === "ready" && data.profile) router.replace("/home");
  }, [status, data.profile, router]);

  if (status !== "ready" || data.profile) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <LoadingState />
      </div>
    );
  }

  const trimmed = name.trim();
  const canNext = step === 0 ? trimmed.length > 0 : step === 1 ? level !== null : true;

  const next = () => {
    setTouched(true);
    if (!canNext) return;
    setTouched(false);
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    update((d) => ({
      ...d,
      profile: {
        name: trimmed.slice(0, MAX_NAME),
        level: level ?? "college",
        subjects,
        createdAt: new Date().toISOString(),
      },
    }));
    router.replace("/home");
  };

  return (
    <div className="flex min-h-dvh flex-col bg-lilac/40 dark:bg-night">
      <header className="mx-auto w-full max-w-2xl px-4 py-5">
        <Logo />
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-10">
        <form
          className="card-chunky flex flex-col gap-6 p-6 md:p-8"
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
        >
          <div>
            <p className="text-sm font-bold text-muted-foreground">
              Step {step + 1} of 3 · {STEPS[step]}
            </p>
            <div className="mt-2 flex gap-2" aria-hidden>
              {STEPS.map((s, i) => (
                <span
                  key={s}
                  className={`h-2.5 flex-1 rounded-full border-2 border-outline ${i <= step ? "bg-grape" : "bg-surface"}`}
                />
              ))}
            </div>
          </div>

          {step === 0 && (
            <div className="flex flex-col gap-3">
              <h1 className="text-3xl font-bold">Hey there! What should we call you?</h1>
              <p className="text-muted-foreground">
                No account, no password. Just a nickname so your buddy knows who it&apos;s talking to.
              </p>
              <Label htmlFor="name" className="mt-2">
                Nickname
              </Label>
              <Input
                id="name"
                autoFocus
                autoComplete="nickname"
                maxLength={MAX_NAME}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ayesha"
                aria-invalid={touched && !trimmed ? true : undefined}
                aria-describedby={touched && !trimmed ? "name-err" : undefined}
              />
              {touched && !trimmed && (
                <p id="name-err" className="text-sm font-semibold text-destructive">
                  Pop in a name (any name works).
                </p>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="flex flex-col gap-4">
              <h1 className="text-3xl font-bold">Nice to meet you, {trimmed}.</h1>
              <p className="text-muted-foreground">
                Where are you studying? Explanations are pitched at your level.
              </p>
              <LevelPicker value={level} onChange={setLevel} />
              {touched && !level && (
                <p className="text-sm font-semibold text-destructive">Pick the one closest to you.</p>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-4">
              <h1 className="text-3xl font-bold">What are you studying?</h1>
              <p className="text-muted-foreground">
                Optional. These show up as quick picks in Notes, Quiz and the Planner.
              </p>
              <SubjectPicker value={subjects} onChange={setSubjects} />
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            {step > 0 ? (
              <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}>
                <ArrowLeft aria-hidden /> Back
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" size="lg">
              {step < 2 ? (
                <>
                  Next <ArrowRight aria-hidden />
                </>
              ) : (
                <>
                  <Sparkles aria-hidden /> Start studying
                </>
              )}
            </Button>
          </div>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Your stuff is saved on this device only.
        </p>
      </main>
    </div>
  );
}
