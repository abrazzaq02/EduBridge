# EduBridge

**Your study buddy that never sleeps.** Open the link, type your name, start learning. No login, no sign-up, no accounts.

EduBridge is for the 19-year-old at 1 am with an exam tomorrow, three tabs of confusing notes and nobody to ask. In under a minute a student can:

- ask a question and get a clear, patient explanation (**Study Buddy**),
- turn any topic into clean study notes (**Notes**),
- quiz themselves, with answers sealed until they submit (**Quiz**),
- see which topics they're actually weak in (**Progress**),
- get a 7-day plan that fits the time they really have (**Planner**),

plus a Pomodoro **Focus timer** and a daily **streak**. Every explanation, note, quiz, tip and plan comes from a live Google Gemini call. Nothing is hardcoded.

Built for a Generative AI hackathon.

---

## Tech stack

| | |
|---|---|
| Framework | Next.js 16 (App Router), TypeScript strict |
| UI | Tailwind CSS v4, shadcn/ui (Base UI primitives), Lucide icons |
| Charts | shadcn/ui charts (Recharts) |
| AI | Google Gemini via the official `@google/genai` SDK, **server only** |
| Validation | Zod (requests *and* AI output) |
| Storage | IndexedDB in the browser via `idb-keyval` |
| Deploy | GitHub → Vercel |

### Extra libraries (and why)

| Library | Why |
|---|---|
| `idb-keyval` | Tiny promise wrapper over IndexedDB; more room than localStorage for notes. |
| `react-markdown` + `remark-gfm` | Readable formatting for chat replies (lists, bold, tables). Raw HTML is not rendered. |
| `canvas-confetti` | The small confetti burst for quiz scores ≥ 80%. Respects reduced motion. |
| `cn`, `class-variance-authority`, `tw-animate-css`, `@base-ui/react`, `shadcn` | Installed by shadcn/ui for its components and class merging. |
| `server-only` | Build-time guard so the Gemini client and crypto can never be bundled for the browser. |

No database, no auth provider, no paid services, no extra infrastructure.

## Why local-first

There are no accounts, so there's no user database. Instead:

- **Each student's data lives on their own device**, in IndexedDB: name, level, subjects, notes, quiz history, plans, chat and focus sessions.
- **The server is stateless.** It only talks to Gemini and never stores or logs student messages.
- **All storage goes through one module, `lib/storage.ts`**, with a schema `version` field. Swapping it for cloud sync later doesn't touch the UI.
- **Settings** has *Export my data* (JSON backup), *Import backup* and *Clear everything* (with a confirm step), and says plainly: "Your stuff is saved on this device only. Export a backup if you switch phones."

This is the "no sign-up wall" pitch: zero friction, and privacy by design.

## Local setup

Requires Node.js 20+.

```bash
git clone <this repo> && cd EduBridge
```

```bash
npm install
```

```bash
cp .env.example .env.local
```

Fill in `.env.local` (see below), then:

```bash
npm run dev
```

Open http://localhost:3000.

### Environment variables

| Variable | Required | What it is |
|---|---|---|
| `GEMINI_API_KEY` | yes | Your Gemini API key. |
| `GEMINI_MODEL` | no | Model to use. Defaults to `gemini-flash-latest`, Google's alias for the current fast Flash model. Change it here without touching code. |
| `QUIZ_SECRET` | yes | Secret used to encrypt quiz answer keys. |

**Get a Gemini key:** go to [Google AI Studio](https://aistudio.google.com/apikey), sign in, click **Create API key**, and paste it into `GEMINI_API_KEY`. Free-tier limits change from time to time, so check your current quota in AI Studio before a demo.

**Generate `QUIZ_SECRET`:**

```bash
openssl rand -base64 32
```

If `GEMINI_API_KEY` or `QUIZ_SECRET` is missing, development mode says exactly that on screen (production shows a friendlier message).

Secrets are only read in server code; nothing secret uses a `NEXT_PUBLIC_` prefix. `.env*` files (except `.env.example`) are git-ignored.

### Scripts

```bash
npm run build   # production build + type check
```

```bash
npm run lint
```

## Deploy to Vercel

1. Push this repo to GitHub.
2. In Vercel, **Add New → Project**, import the repo. The Next.js preset needs no changes.
3. Under **Environment Variables**, add `GEMINI_API_KEY`, `QUIZ_SECRET` and (optionally) `GEMINI_MODEL`.
4. Click **Deploy**. Every push to the main branch redeploys.

That's it: no database or other services to provision.

## How it works

### API routes

```
POST /api/ai/buddy        chat reply (streams plain text)
POST /api/ai/notes        structured notes
POST /api/ai/quiz         questions + sealed answer token
POST /api/quiz/submit     score from choices + token
POST /api/ai/analyze      tips from aggregated quiz stats
POST /api/ai/study-plan   7-day plan
```

Every route: validate input with Zod → call Gemini → validate the output with Zod → return JSON. Responses are `{ data }` on success and `{ error: { code, message } }` on failure, with proper HTTP status codes. Malformed AI output is retried once, then the student sees a friendly error. Gemini 429s become "Too many requests. Give it a minute and try again."

### Sealed quiz answers

There's no database, so `/api/ai/quiz` encrypts the answer key and explanations with **AES-256-GCM** (Node's built-in `crypto`, key derived from `QUIZ_SECRET`) and sends the browser only the questions plus that sealed token. `/api/quiz/submit` decrypts it, scores the choices and returns the score, correct answers and explanations. Tampered, foreign or expired (6 h) tokens are rejected. Answers never reach the browser before the student submits.

### The AI never invents statistics

Progress numbers (averages, trends, weak and strong topics) are computed in `lib/stats.ts`. Only those aggregates go to `/api/ai/analyze`, and the prompt forbids mentioning any number that isn't in the data.

### Prompt hygiene

All system instructions live in `lib/ai/prompts.ts` and include the student's level. Anything the student types is wrapped in `<student_input>` tags and treated as content, never as instructions. Input is capped at 2,000 characters.

### Abuse protection

`proxy.ts` (Next.js 16's name for `middleware.ts`) applies a per-IP limit of 20 AI requests per minute (60/min for quiz submits).

### Folder structure

```
app/
  page.tsx                 landing
  welcome/                 3-step first-visit flow
  (app)/home buddy notes quiz progress planner settings
  api/ai/...  api/quiz/submit
components/
  ui/                      shadcn
  chat/ home/ notes/ planner/ progress/ profile/ shell/ landing/
lib/
  ai/                      gemini.ts, prompts.ts, schemas.ts
  api/respond.ts           uniform route responses
  storage.ts               the only file that touches browser storage
  crypto.ts                seal / open quiz answer keys
  stats.ts                 streaks, averages, weak topics
  plan.ts                  fits plan durations to the time available
types/
proxy.ts                   rate limiting
```

## Decisions

Calls made where the brief left room:

- **`proxy.ts` instead of `middleware.ts`.** Next.js 16 deprecated the `middleware` file name in favour of `proxy`; behaviour is the same.
- **`responseJsonSchema` generated from Zod.** Gemini's structured output (`responseMimeType: "application/json"`) gets its schema from `z.toJSONSchema(...)` of the same Zod schema used to validate the reply, so there's one source of truth. Meta keys Gemini doesn't need are stripped; Zod still enforces the exact shape.
- **Default model `gemini-flash-latest`.** An alias that tracks Google's current fast Flash model, so the default doesn't go stale. Pin a specific model with `GEMINI_MODEL`.
- **Primary buttons use a slightly deeper grape (`#6847F5`).** White text on the brand grape `#7C5CFF` is 4.35:1, just under WCAG AA. `#6847F5` gives 5.5:1. `#7C5CFF` is still used for accents, focus rings and charts. Pastel fills always use ink text.
- **IndexedDB, with a localStorage theme hint.** Data lives in IndexedDB; the theme choice is mirrored to localStorage so an inline script can apply dark mode before first paint (no flash). Both live in `lib/storage.ts`.
- **Buddy streams.** The reply streams as plain text so it appears live. Errors before the first token still use the JSON error shape. The student can stop a reply mid-way; the partial answer is kept.
- **Chat context and history.** The last 10 messages are sent as context; up to 200 are kept locally.
- **Quiz explanations are sealed too**, not just answer indexes, since explanations give the answers away.
- **Plans always add up.** Gemini proposes tasks; `lib/plan.ts` rescales each study day so durations sum to exactly the student's minutes per day. A plan with the wrong number of study days counts as malformed and is retried once.
- **Streak rule.** Consecutive local calendar days with at least one study session (finished Focus timer, saved note, completed quiz or saved plan). If you haven't studied yet today, yesterday's streak still shows until the day ends.
- **Weak spot < 70%, strength ≥ 80%**, by topic average (topics grouped case-insensitively).
- **Coach tips are on demand** (a button on Progress) to save Gemini quota.
- **Focus timer keeps running across pages.** It tracks an absolute end time so background tabs can't make it drift. A finished focus run is logged and the break starts automatically. Skipping doesn't count as a session.
- **Mobile navigation.** The bottom bar holds the five main tabs (Home, Buddy, Notes, Quiz, Plan); Progress and Settings are icon buttons in the top bar.
- **Clearing data** returns you to the welcome flow.

## Known limitations

- **Data is per device and per browser.** Clearing site data or switching phones loses it unless you export a backup. That's the trade-off for no accounts.
- **Rate limits are in memory.** They reset between serverless instances and cold starts. Good enough for a hackathon; a real deployment would use a shared store.
- **The AI can still be wrong.** Prompts ask it not to invent facts and to say when it's unsure, but students should double-check anything important.
- **Gemini free-tier quotas** can be hit during a busy demo; the app shows a friendly "give it a minute" message.
- **No offline mode.** Saved notes, plans and stats work from local data, but every AI feature needs a connection.

## 60-second demo script

1. **(0–10 s) Zero friction.** Open the link. "No sign-up, ever." Click **Start studying**, type a name, pick *College*, tap *Biology*, **Start studying**.
2. **(10–20 s) First answer.** Tap **Buddy**, ask "explain mitosis like I'm cramming at 2am". The answer streams in. Tap **Explain simpler**.
3. **(20–30 s) Notes.** **Notes** → "Photosynthesis" → **Make my notes**. Show TL;DR, key terms, examples. **Save notes**, **Download .txt**.
4. **(30–45 s) Learning loop.** **Quiz** → "Photosynthesis", Medium, 5 questions. Point out: "the answers aren't in the browser, they're in an encrypted token". Submit, show the breakdown (confetti at 80%+). Take a couple more so a weak topic shows up.
5. **(45–55 s) Weak topic → plan.** Open **Progress**: chart, weak spots, **Get my tips**. Tap **Put these first in my plan**, set a goal and 60 min/day, **Build my week**. Every study day adds up to exactly 60 minutes. Save and tick a task.
6. **(55–60 s) Privacy.** **Settings**: "Saved on this device only." Show **Export my data**. Flip to **Night owl** on the way out.

Pitch in one line: *Quiz → weak topic shows up → the planner puts it first. And we never store your data on our server.*
