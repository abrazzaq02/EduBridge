// Shared domain types. Runtime validation for stored data lives in lib/storage.ts,
// and for AI input/output in lib/ai/schemas.ts.

export type EducationLevel = "school" | "college" | "university";
export type Difficulty = "easy" | "medium" | "hard";
export type ThemePreference = "system" | "light" | "dark";

export interface Profile {
  name: string;
  level: EducationLevel;
  subjects: string[];
  createdAt: string;
}

export interface NotesContent {
  title: string;
  tldr: string;
  sections: { heading: string; summary: string; keyPoints: string[] }[];
  definitions: { term: string; definition: string }[];
  examples: { title: string; explanation: string }[];
}

export interface SavedNote {
  id: string;
  topic: string;
  level: EducationLevel;
  content: NotesContent;
  createdAt: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
}

export interface QuizAnswerReview {
  question: string;
  options: string[];
  chosenIndex: number | null;
  correctIndex: number;
  explanation: string;
}

export interface QuizResult {
  id: string;
  topic: string;
  difficulty: Difficulty;
  total: number;
  correct: number;
  /** 0–100, rounded */
  score: number;
  completedAt: string;
  review: QuizAnswerReview[];
}

export interface PlanTask {
  id: string;
  title: string;
  subject: string;
  minutes: number;
  done: boolean;
}

export interface PlanDay {
  /** ISO date (yyyy-mm-dd), local calendar day */
  date: string;
  focus: string;
  tasks: PlanTask[];
}

export interface StudyPlan {
  id: string;
  goal: string;
  summary: string;
  subjects: string[];
  minutesPerDay: number;
  daysPerWeek: number;
  examDate: string | null;
  days: PlanDay[];
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  at: string;
}

export interface FocusSession {
  id: string;
  minutes: number;
  completedAt: string;
}

export interface Settings {
  theme: ThemePreference;
  focusMinutes: number;
  breakMinutes: number;
}

export interface AppData {
  version: 1;
  profile: Profile | null;
  notes: SavedNote[];
  quizzes: QuizResult[];
  plans: StudyPlan[];
  chat: ChatMessage[];
  focusSessions: FocusSession[];
  settings: Settings;
}

/** Uniform API response shape. */
export type ApiSuccess<T> = { data: T };
export type ApiFailure = { error: { code: string; message: string } };
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
