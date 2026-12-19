/**
 * The ONLY module that touches browser storage.
 *
 * All student data lives on their device in IndexedDB (via idb-keyval) under a
 * single versioned document. A tiny mirror of the theme preference is kept in
 * localStorage so the theme can be applied before first paint.
 *
 * Swapping this file for a cloud-sync implementation later should not require
 * touching any UI code: the UI only ever calls loadData / saveData / exportData
 * / parseImport / clearData / readThemeHint.
 */
import { createStore, get, set, del, type UseStore } from "idb-keyval";
import { z } from "zod";
import type { AppData } from "@/types";

export const SCHEMA_VERSION = 1 as const;
const DB_NAME = "edubridge";
const STORE_NAME = "kv";
const DATA_KEY = "app-data";
export const THEME_HINT_KEY = "edubridge:theme";

export const DEFAULT_SETTINGS: AppData["settings"] = {
  theme: "system",
  focusMinutes: 25,
  breakMinutes: 5,
};

export function emptyData(): AppData {
  return {
    version: SCHEMA_VERSION,
    profile: null,
    notes: [],
    quizzes: [],
    plans: [],
    chat: [],
    focusSessions: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

// ---------- Schema (used to validate imports and anything read from disk) ----------

const level = z.enum(["school", "college", "university"]);
const isoString = z.string().min(1);

const notesContent = z.object({
  title: z.string(),
  tldr: z.string(),
  sections: z.array(
    z.object({ heading: z.string(), summary: z.string(), keyPoints: z.array(z.string()) }),
  ),
  definitions: z.array(z.object({ term: z.string(), definition: z.string() })),
  examples: z.array(z.object({ title: z.string(), explanation: z.string() })),
});

export const appDataSchema = z.object({
  version: z.literal(SCHEMA_VERSION),
  profile: z
    .object({
      name: z.string().min(1).max(40),
      level,
      subjects: z.array(z.string().max(40)).max(20),
      createdAt: isoString,
    })
    .nullable(),
  notes: z.array(
    z.object({
      id: z.string(),
      topic: z.string(),
      level,
      content: notesContent,
      createdAt: isoString,
    }),
  ),
  quizzes: z.array(
    z.object({
      id: z.string(),
      topic: z.string(),
      difficulty: z.enum(["easy", "medium", "hard"]),
      total: z.number().int().min(1),
      correct: z.number().int().min(0),
      score: z.number().min(0).max(100),
      completedAt: isoString,
      review: z.array(
        z.object({
          question: z.string(),
          options: z.array(z.string()),
          chosenIndex: z.number().int().nullable(),
          correctIndex: z.number().int(),
          explanation: z.string(),
        }),
      ),
    }),
  ),
  plans: z.array(
    z.object({
      id: z.string(),
      goal: z.string(),
      summary: z.string(),
      subjects: z.array(z.string()),
      minutesPerDay: z.number(),
      daysPerWeek: z.number(),
      examDate: z.string().nullable(),
      createdAt: isoString,
      days: z.array(
        z.object({
          date: z.string(),
          focus: z.string(),
          tasks: z.array(
            z.object({
              id: z.string(),
              title: z.string(),
              subject: z.string(),
              minutes: z.number(),
              done: z.boolean(),
            }),
          ),
        }),
      ),
    }),
  ),
  chat: z.array(
    z.object({
      id: z.string(),
      role: z.enum(["user", "model"]),
      text: z.string(),
      at: isoString,
    }),
  ),
  focusSessions: z.array(
    z.object({ id: z.string(), minutes: z.number(), completedAt: isoString }),
  ),
  settings: z.object({
    theme: z.enum(["system", "light", "dark"]),
    focusMinutes: z.number().int().min(1).max(120),
    breakMinutes: z.number().int().min(1).max(60),
  }),
});

/** Bring older/partial documents up to the current schema. */
function migrate(raw: unknown): AppData | null {
  if (!raw || typeof raw !== "object") return null;
  // Only v1 exists today. Fill any missing collections so partial data still loads.
  const merged = { ...emptyData(), ...(raw as Record<string, unknown>) };
  const parsed = appDataSchema.safeParse(merged);
  return parsed.success ? (parsed.data as AppData) : null;
}

// ---------- IndexedDB access ----------

let store: UseStore | null = null;
function getStore(): UseStore {
  if (typeof indexedDB === "undefined") {
    throw new Error("This browser can't save data locally (IndexedDB is unavailable).");
  }
  store ??= createStore(DB_NAME, STORE_NAME);
  return store;
}

export async function loadData(): Promise<AppData> {
  const raw = await get(DATA_KEY, getStore());
  return migrate(raw) ?? emptyData();
}

export async function saveData(data: AppData): Promise<void> {
  await set(DATA_KEY, data, getStore());
  writeThemeHint(data.settings.theme);
}

export async function clearData(): Promise<void> {
  await del(DATA_KEY, getStore());
  try {
    localStorage.removeItem(THEME_HINT_KEY);
  } catch {
    /* private mode etc. */
  }
}

// ---------- Export / import ----------

export function exportData(data: AppData): Blob {
  const payload = { app: "edubridge", exportedAt: new Date().toISOString(), ...data };
  return new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
}

export type ImportResult = { ok: true; data: AppData } | { ok: false; message: string };

export function parseImport(text: string): ImportResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, message: "That file isn't valid JSON. Pick an EduBridge backup file." };
  }
  if (!json || typeof json !== "object") {
    return { ok: false, message: "That file doesn't look like an EduBridge backup." };
  }
  // Strip export-only metadata before validating.
  const { app: _app, exportedAt: _exportedAt, ...rest } = json as Record<string, unknown>;
  void _app;
  void _exportedAt;
  if (rest.version !== SCHEMA_VERSION) {
    return { ok: false, message: "This backup is from an unknown EduBridge version." };
  }
  const data = migrate(rest);
  if (!data) return { ok: false, message: "This backup is damaged or incomplete, so nothing was changed." };
  return { ok: true, data };
}

// ---------- Theme hint (sync, for the pre-paint script) ----------

function writeThemeHint(theme: AppData["settings"]["theme"]) {
  try {
    localStorage.setItem(THEME_HINT_KEY, theme);
  } catch {
    /* ignore */
  }
}

/** Inline script run before hydration to avoid a flash of the wrong theme. */
export const themeBootScript = `(()=>{try{var t=localStorage.getItem('${THEME_HINT_KEY}')||'system';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}})();`;
