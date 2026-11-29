# Learn with Archie

[![CI](https://github.com/mikeperac-cyber/ejhan.learnwitharchie/actions/workflows/ci.yml/badge.svg)](https://github.com/mikeperac-cyber/ejhan.learnwitharchie/actions/workflows/ci.yml)

Portfolio-grade YKS (TYT/AYT) preparation platform built with React 18, TypeScript, Vite, Supabase, and IndexedDB.

Every year, hundreds of thousands of Turkish students prepare for the university entrance exam (YKS) — TYT and AYT — across ten subjects with thousands of interdependent topics. Learn with Archie is an adaptive study platform that turns that overwhelming curriculum into a personalized, mastery-driven learning path, powered by a cost-engineered AI tutoring layer that keeps free-tier usage sustainable.

**Live demo:** _add your deployed URL here_

## Migration Policy (2026-09-19)

The repository contains two parallel applications. The canonical codebase is **`src/` (React 18 + TypeScript)**.

| Layer | Files | Status |
|---|---|---|
| Vanilla JS (production) | `index.html`, `script.js`, `styles.css`, `quiz-whiteboard.js` | ❄️ **FROZEN** — kept deployable; critical bug fixes only, no new features |
| React + TS (canonical) | `src/` | ✅ Active development target |

### Single source of truth for data

| Data | Canonical source | Consumers |
|---|---|---|
| Curriculum (topics, prerequisites, difficulty) | `src/data/curriculum.ts` | React app; vanilla `curriculum-data.js` is verified against it by `npm run audit:curriculum` |

Rules:
1. Do not add features to `script.js` / `index.html`; port them to `src/` instead.
2. Curriculum changes go into `src/data/curriculum.ts` only; run `npm run audit:curriculum` to detect drift with the frozen vanilla copy.

## Tech Stack

- **React 18+** with TypeScript
- **Vite** build tooling
- **Supabase** for authentication and PostgreSQL database
- **IndexedDB** for offline-first local storage
- **Deep Marine** design system

## Screenshots

| Study Dashboard | Profile Analytics |
|---|---|
| ![Study view](docs/screenshots/profile-full.png) | ![Profile radar](docs/screenshots/profile-radar.png) |

Additional captures: [metacognition](docs/screenshots/profile-metacognition.png) · [scrolled](docs/screenshots/profile-scrolled.png) · [bottom](docs/screenshots/profile-bottom.png)

## Features

### 0. Static Question Bank (`src/data/questionBank.ts`)
- ~400 original YKS-style practice questions across all ten subjects (Matematik, Geometri, Fizik, Kimya, Biyoloji, Edebiyat, Tarih, Coğrafya, Felsefe, Din), each with 5 options, explanation, and Socratic hint.
- Keyword-matched against topic/subtopic names so questions land on the right unit; deterministic rotation avoids repetition.
- Served **before** any AI call: real questions at $0 cost and 0ms latency — the single biggest lever on free-tier API spend.

### 0b. Topic Content & Homework (`src/data/topicContent.ts`, `src/lib/homework.ts`)
- **Konu anlatımı** — curated study explanations for ~200 flagship topics (what it is, how to learn it, exam traps, key points, common mistakes); every other topic gets a structured scaffold generated from curriculum metadata (prerequisites, difficulty, study time), so all 1,027 nodes have study content.
- **Ödev alıştırması** — `generateHomework()` produces a per-topic assignment: reading task, timed practice quiz (bank questions), Feynman explanation drill, and common-mistakes review. Rendered inline in StudyView via `StudyContentPanel`.

### 1. Curriculum DAG Engine (`src/lib/dagEngine.ts`)
- Models TYT/AYT subject relationships as a Directed Acyclic Graph
- `findRootWeakness()` uses DFS to trace backward and isolate unmastered prerequisite nodes when quiz accuracy drops below 50%
- `getMasteryPath()` returns the ordered prerequisite chain for any topic

### 2. Bayesian Knowledge Tracing (`src/lib/bktEngine.ts`)
- Probabilistic model estimating true subject mastery P(Lt)
- Standard BKT parameters: P(L0), P(T), P(S), P(G)
- `calculateMastery()` updates mastery state after each quiz attempt

### 3. SM-2 Spaced Repetition (`src/lib/sm2Engine.ts`)
- SM-2 algorithm with quality ratings 0-5
- Dynamic Easiness Factor (EF) adjustment
- Calculates review intervals and target dates

### 4. State-Driven Mascot (`src/components/ArchieMascot.tsx`)
- SVG-based Archie mascot with 4 states: `idle`, `focus`, `success`, `warning`
- Animations for each state (breathe, pulse, bounce, shake)

### 5. ÖSYM Score Prediction (`src/lib/osymScoreEngine.ts`)
- Net score calculation: `Net = Correct - Incorrect / 4`
- Z-score computation against historical national statistics
- Percentile estimation using Gaussian error function (`erf`)

### 6. Offline-First Sync Queue (`src/lib/syncQueue.ts`)
- Writes study sessions, timer results, and topic attempts to IndexedDB first
- `online` event listener flushes local mutations to Supabase in batch

### 7. Supabase Authentication (`src/lib/supabase.ts`, `src/components/SignUpView.tsx`)
- Email/password sign-up and sign-in
- Session persistence in `App.tsx`
- PostgreSQL RLS-compatible database client

### 8. Zero-Cost-First AI Architecture (`src/lib/aiRouter.ts`, `api/`)
All AI features are designed so that **most interactions never reach a paid LLM**:

- **Static knowledge base** — 100+ pre-written Socratic hints and suggestion responses serve common questions at $0 cost and 0ms latency.
- **Static question bank** — ~100 real YKS-style questions per subject pool serve quizzes before any AI generation; AI micro-quizzes only fill gaps the bank doesn't cover.
- **Local quiz generation** — `generateLocalMicroQuiz()` produces curriculum-grounded practice questions offline when the AI energy budget is exhausted.
- **Three-tier client cache** — exact-match localStorage → Supabase `ai_response_cache` (shared across users) → server-side SHA-256 cache persisted to the same table (survives serverless cold starts).
- **Semantic cache** — fuzzy (Jaccard + Levenshtein) matching catches paraphrased questions before any API call.
- **Gamified energy budget** — free users get 10 deep-AI requests/day, recharged by Pomodoro sessions and SM-2 reviews (`userTier.ts`).
- **Cheapest-first provider routing** (`api/provider-router.js`) — Groq → DeepSeek → LLMTR by default (~10x cheaper than routing everything to the premium model); `AI_PROVIDER_ORDER` env overrides.
- **Fail-closed monthly budget guard** (`api/ai-guard.js` + `supabase/migrations/`) — atomic Supabase RPC reservations cap total spend (`AI_MONTHLY_BUDGET_USD`, default $50); when exhausted, cached and local content keep working.

## Testing

```bash
npm test                                     # Full suite: AI pipeline + ecosystem + content bank tests
node scripts/test-ai-and-optimizations.mjs   # 15 deep verification tests (API modes, caching, engines, sync queue)
node scripts/test-ecosystem.mjs              # Creature/ecosystem state-machine tests
node scripts/test-content.mjs                # Question bank + topic content validation (400+ questions, 1,027 topics)
npm run audit:curriculum                     # Vanilla vs canonical curriculum drift check
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation

```bash
cd learn-with-Archie
npm install
```

### Environment Setup

1. Copy `.env.example` to `.env`
2. Fill in your Supabase project credentials:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### Supabase Database Setup

Run the SQL in `supabase/schema.sql` in your Supabase SQL editor to create the `profiles` table with RLS policies.

### Development

```bash
npm run dev
```

### Type Checking

```bash
npm run typecheck
```

### Lint & Format

```bash
npm run lint       # ESLint (scoped to src/)
npm run format     # Prettier write
npm run format:check
```

### Production Build

There are **two** build targets, matching the dual-app architecture above:

```bash
npm run build:react   # TypeScript gate + optimized Vite build of the React app → dist/index.html
npm run build:static  # The frozen vanilla app, exactly as Vercel deploys it (scripts/vercel-static-build.cjs)
npm run build         # Alias for the React build with a pre-build type gate
```

- **`build:react`** builds the React app from a dedicated entry, `index.react.html`
  (a React-only page kept separate from the frozen vanilla `index.html`). It runs
  `tsc --noEmit` first, so a type error blocks the build. Output goes to
  `dist/index.html`. Vite's `build.rollupOptions.input` is switched to this entry
  **only during `vite build`**; `npm run dev` still serves the root `index.html`.
- **`build:static`** is what Vercel currently runs (`vercel.json` →
  `node scripts/vercel-static-build.cjs`). It copies the frozen vanilla app to
  `dist/` and runs the asset-reference audit. **Do not replace this with the Vite
  build until the React app is the intended production app** — `vite build`
  flattens `public/` to the root and breaks every `public/images|sounds|videos/...`
  reference the frozen app relies on.

To flip production to the React app deliberately (once ready):

```jsonc
// vercel.json
{
  "buildCommand": "npm run build:react",
  "outputDirectory": "dist"
}
```

### Bundle Analysis

```bash
npm run analyze   # Emits dist/bundle-report.html (treemap, gzip + brotli sizes)
```

## Build Optimizations

- **Code splitting** — every sidebar view is `React.lazy`-loaded in `src/App.tsx`,
  so each screen ships as its own chunk and downloads on navigation.
- **Vendor chunking** — `vite.config.ts` splits `react`/`react-dom`, `@supabase/supabase-js`,
  and `chart.js` into stable long-cache chunks.
- **Production hardening** — no source maps in production, minified via esbuild,
  and a hard per-chunk size budget (1 MB) that fails the build if exceeded.

## Project Structure

```
learn-with-Archie/
├── public/                  # Static assets (mascot Lottie/SVG)
├── src/
│   ├── components/
│   │   ├── ArchieMascot.tsx # State-driven mascot
│   │   └── SignUpView.tsx   # Auth view
│   ├── data/
│   │   └── curriculum.ts    # TYT/AYT curriculum DAG
│   ├── lib/
│   │   ├── aiRouter.ts      # Zero-cost-first AI router & caches
│   │   ├── bktEngine.ts     # Bayesian Knowledge Tracing
│   │   ├── dagEngine.ts     # Curriculum DAG engine
│   │   ├── osymScoreEngine.ts # ÖSYM score prediction
│   │   ├── semanticCache.ts # Fuzzy-match response cache
│   │   ├── sm2Engine.ts     # SM-2 spaced repetition
│   │   ├── supabase.ts      # Supabase client & auth
│   │   ├── supabaseCache.ts # Persistent AI response cache
│   │   ├── syncQueue.ts     # IndexedDB sync queue
│   │   └── userTier.ts      # Tiered AI energy & rate limits
│   ├── types/
│   │   └── index.ts         # Shared TypeScript types
│   ├── App.tsx              # Root component
│   ├── main.tsx             # Entry point
│   └── styles.css           # Deep Marine theme
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Design System (Deep Marine)

| Token | Value |
|-------|-------|
| Canvas | `#070F1E` |
| Containers | `#0F213A` |
| Accent Primary | `#00D8F6` |
| Error/Alert | `#FF5864` |
| Text | `#F8FAFC` |
| Muted Text | `#94A3B8` |