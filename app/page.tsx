import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  CalendarCheck,
  ChartNoAxesColumn,
  Flame,
  LockKeyhole,
  MessageCircleHeart,
  ShieldCheck,
  SquareCheckBig,
  Timer,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/shell/logo";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { ReturningRedirect } from "@/components/landing/returning-redirect";
import { cn } from "cn";

const FEATURES = [
  {
    icon: MessageCircleHeart,
    title: "Study Buddy",
    body: "Ask anything, any hour. Simple words first, then step by step, then a real-life example.",
    fill: "fill-peach",
    span: "md:col-span-2",
    sticker: "live AI",
  },
  {
    icon: BookOpenText,
    title: "Notes",
    body: "Type a topic, get a clean cheat sheet with a TL;DR, key terms and examples.",
    fill: "fill-butter",
    span: "",
  },
  {
    icon: SquareCheckBig,
    title: "Quiz",
    body: "5 or 10 questions at your level. Answers stay sealed until you hit submit.",
    fill: "fill-matcha",
    span: "",
  },
  {
    icon: ChartNoAxesColumn,
    title: "Progress",
    body: "See your scores and weak spots, worked out from your own quiz history.",
    fill: "fill-lilac",
    span: "",
    sticker: "weak spot",
  },
  {
    icon: CalendarCheck,
    title: "Planner",
    body: "A 7-day plan that fits the minutes you actually have, weak topics first.",
    fill: "fill-matcha",
    span: "",
  },
  {
    icon: Timer,
    title: "Focus timer + streaks",
    body: "25 / 5 Pomodoro and a daily streak to keep the momentum going.",
    fill: "fill-butter",
    span: "",
    streak: true,
  },
];

const STEPS = [
  { n: 1, title: "Open it", body: "No account, no email, no password." },
  { n: 2, title: "Type your name", body: "Plus your level, so explanations fit you." },
  { n: 3, title: "Ask, learn, repeat", body: "Your first AI answer is seconds away." },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <ReturningRedirect />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 md:px-8">
        <Logo />
        <ThemeToggle />
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-8 pb-14 md:px-8 md:pt-16">
          <div className="card-chunky fill-lilac relative overflow-hidden p-6 md:p-12">
            <span className="sticker mb-5 bg-butter">no sign-up · free</span>
            <h1 className="max-w-3xl text-5xl leading-[1.02] font-bold md:text-7xl">
              Your study buddy that never sleeps
            </h1>
            <p className="mt-5 max-w-xl text-lg md:text-xl">
              Explanations, notes, quizzes and a weekly plan from live AI. Open the link, type your name, start
              learning.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/welcome" className={buttonVariants({ size: "lg", className: "text-lg" })}>
                Start studying (no sign-up) <ArrowRight aria-hidden className="size-5" />
              </Link>
              <a href="#how" className="min-h-11 content-center font-bold text-[#3b22b8] underline underline-offset-4">
                How it works
              </a>
            </div>
          </div>
        </section>

        {/* Bento features */}
        <section aria-labelledby="features-h" className="mx-auto max-w-6xl px-4 pb-16 md:px-8">
          <h2 id="features-h" className="mb-6 text-3xl font-bold md:text-4xl">
            Everything for the night before (and the weeks before that)
          </h2>
          <ul className="grid gap-4 md:grid-cols-4">
            {FEATURES.map((f) => (
              <li key={f.title} className={cn("card-chunky relative flex flex-col gap-3 p-5", f.fill, f.span)}>
                {f.sticker && <span className="sticker absolute -top-3 right-4 bg-paper">{f.sticker}</span>}
                <div className="flex items-center gap-2">
                  <f.icon className="size-7" aria-hidden />
                  {f.streak && <Flame className="size-6" aria-hidden />}
                </div>
                <h3 className="text-xl font-bold">{f.title}</h3>
                <p>{f.body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works */}
        <section id="how" aria-labelledby="how-h" className="scroll-mt-6 border-y-2 border-outline bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 md:px-8">
            <h2 id="how-h" className="mb-8 text-3xl font-bold md:text-4xl">
              How it works
            </h2>
            <ol className="grid gap-4 md:grid-cols-3">
              {STEPS.map((s) => (
                <li key={s.n} className="card-chunky flex flex-col gap-2 p-5">
                  <span className="grid size-11 place-items-center rounded-full border-2 border-ink bg-butter font-heading text-xl font-bold text-ink">
                    {s.n}
                  </span>
                  <h3 className="text-xl font-bold">{s.title}</h3>
                  <p className="text-muted-foreground">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Privacy */}
        <section aria-labelledby="privacy-h" className="mx-auto max-w-6xl px-4 py-16 md:px-8">
          <div className="card-chunky fill-matcha grid gap-6 p-6 md:grid-cols-[auto_1fr] md:p-10">
            <ShieldCheck className="size-12" aria-hidden />
            <div className="flex flex-col gap-3">
              <h2 id="privacy-h" className="text-3xl font-bold">
                Your notes stay on your device
              </h2>
              <p className="max-w-2xl text-lg">
                There&apos;s no account and no database. Your name, notes, quizzes and plans live in this browser.
                Our server only passes your question to the AI and never stores it. Export a backup any time from
                Settings.
              </p>
              <p className="flex items-center gap-2 font-semibold">
                <LockKeyhole className="size-5" aria-hidden /> Quiz answers are encrypted until you submit.
              </p>
            </div>
          </div>
          <div className="mt-10 flex justify-center">
            <Link href="/welcome" className={buttonVariants({ size: "lg", variant: "butter", className: "text-lg" })}>
              Start studying (no sign-up) <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-outline">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm md:px-8">
          <Logo className="text-base" />
          <p className="text-muted-foreground">
            Built for a Generative AI hackathon · Powered by Google Gemini · No sign-up, ever.
          </p>
        </div>
      </footer>
    </div>
  );
}
