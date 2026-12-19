"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, HardDrive, Monitor, Moon, Sun, Trash2, Upload } from "lucide-react";
import type { EducationLevel, ThemePreference } from "@/types";
import { useData } from "@/components/providers/data-provider";
import { exportData, parseImport } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LevelPicker, MAX_NAME, SubjectPicker } from "@/components/profile/profile-fields";
import { PageHeader } from "@/components/states";
import { cn } from "cn";

const THEMES: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "system", label: "Match my device", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Night owl", icon: Moon },
];

type Flash = { kind: "ok" | "err"; text: string } | null;

export default function SettingsPage() {
  const { data, update, replaceAll, reset } = useData();
  const router = useRouter();
  const profile = data.profile!;
  const [name, setName] = useState(profile.name);
  const [level, setLevel] = useState<EducationLevel>(profile.level);
  const [subjects, setSubjects] = useState<string[]>(profile.subjects);
  const [flash, setFlash] = useState<Flash>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const dirty =
    name.trim() !== profile.name ||
    level !== profile.level ||
    subjects.join("|") !== profile.subjects.join("|");

  const saveProfile = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setFlash({ kind: "err", text: "Your name can't be empty." });
      return;
    }
    update((d) => ({
      ...d,
      profile: { ...d.profile!, name: trimmed.slice(0, MAX_NAME), level, subjects },
    }));
    setFlash({ kind: "ok", text: "Saved. Looking good." });
  };

  const doExport = () => {
    const url = URL.createObjectURL(exportData(data));
    const a = document.createElement("a");
    a.href = url;
    a.download = `edubridge-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFlash({ kind: "ok", text: "Backup downloaded. Keep it somewhere safe." });
  };

  const doImport = async (file: File) => {
    const result = parseImport(await file.text());
    if (!result.ok) {
      setFlash({ kind: "err", text: result.message });
      return;
    }
    await replaceAll(result.data);
    if (result.data.profile) {
      setName(result.data.profile.name);
      setLevel(result.data.profile.level);
      setSubjects(result.data.profile.subjects);
    }
    setFlash({ kind: "ok", text: "Backup imported. Everything's back." });
  };

  const doClear = async () => {
    await reset();
    setConfirmClear(false);
    router.replace("/welcome");
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" subtitle="Your profile, your theme, your data." />

      {flash && (
        <p
          role="status"
          className={cn(
            "card-flat px-4 py-3 font-semibold",
            flash.kind === "ok" ? "fill-matcha" : "fill-peach",
          )}
        >
          {flash.text}
        </p>
      )}

      <section aria-labelledby="profile-h" className="card-chunky flex flex-col gap-5 p-5 md:p-6">
        <h2 id="profile-h" className="text-xl font-bold">
          Profile
        </h2>
        <div className="flex flex-col gap-2">
          <Label htmlFor="s-name">Nickname</Label>
          <Input id="s-name" value={name} maxLength={MAX_NAME} onChange={(e) => setName(e.target.value)} />
        </div>
        <LevelPicker value={level} onChange={setLevel} />
        <SubjectPicker value={subjects} onChange={setSubjects} />
        <div>
          <Button onClick={saveProfile} disabled={!dirty}>
            Save profile
          </Button>
        </div>
      </section>

      <section aria-labelledby="theme-h" className="card-chunky flex flex-col gap-4 p-5 md:p-6">
        <h2 id="theme-h" className="text-xl font-bold">
          Theme
        </h2>
        <div role="radiogroup" aria-labelledby="theme-h" className="grid gap-3 sm:grid-cols-3">
          {THEMES.map(({ value, label, icon: Icon }) => {
            const on = data.settings.theme === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => update((d) => ({ ...d, settings: { ...d.settings, theme: value } }))}
                className={cn(
                  "press flex min-h-12 items-center gap-2 rounded-2xl border-2 border-outline px-4 font-semibold shadow-hard-sm",
                  on ? "fill-lilac" : "bg-surface",
                )}
              >
                <Icon className="size-5" aria-hidden /> {label}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="data-h" className="card-chunky flex flex-col gap-4 p-5 md:p-6">
        <h2 id="data-h" className="text-xl font-bold">
          Your data
        </h2>
        <p className="fill-butter flex items-start gap-3 rounded-2xl border-2 border-ink p-4 font-semibold">
          <HardDrive className="mt-0.5 size-5 shrink-0" aria-hidden />
          Your stuff is saved on this device only. Export a backup if you switch phones.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={doExport}>
            <Download aria-hidden /> Export my data
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload aria-hidden /> Import backup
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Choose a backup file to import"
            tabIndex={-1}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void doImport(f);
              e.target.value = "";
            }}
          />
          <Button variant="destructive" onClick={() => setConfirmClear(true)}>
            <Trash2 aria-hidden /> Clear everything
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Importing replaces what&apos;s on this device with the backup.
        </p>
      </section>

      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear everything?</DialogTitle>
            <DialogDescription>
              This deletes your name, notes, quizzes, plans, chat and streak from this device. It
              can&apos;t be undone unless you have a backup.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Keep my stuff</DialogClose>
            <Button variant="destructive" onClick={doClear}>
              Yes, clear it all
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
