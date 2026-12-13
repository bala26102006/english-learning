# Pesalam (பேசலாம்) — Tamil-First English Speaking Partner

A mobile-first, Tamil-first English learning platform built with Next.js 14 (App Router), TypeScript, Tailwind CSS, Prisma (SQLite → PostgreSQL ready), NextAuth.js (Credentials + custom Firefox Accounts OAuth 2.0), Zustand, Framer Motion, and Web Speech API.

## Setup Commands
```powershell
npm install
Copy-Item .env.example .env
npx prisma db push
npx prisma generate
npx tsx prisma/seed.ts
npm run dev
```

Open **http://localhost:3000** in Chrome, Edge, or Firefox.

### Demo Credentials
- **Email:** `learner@pesalam.app`
- **Password:** `pesalam123`

## Environment Variables (`.env.example`)
| Variable | Purpose | Mode if omitted |
| --- | --- | --- |
| `DATABASE_URL` | SQLite (`file:./dev.db`) or PostgreSQL connection URL | Required |
| `NEXTAUTH_SECRET` | Random secret for NextAuth JWT sessions | Fallback dev secret |
| `NEXTAUTH_URL` | App base URL (`http://localhost:3000`) | Local default |
| `FIREFOX_CLIENT_ID` | Mozilla Firefox Accounts OAuth 2.0 client ID | Mock placeholder |
| `FIREFOX_CLIENT_SECRET` | Mozilla Firefox Accounts OAuth 2.0 client secret | Mock placeholder |
| `OPENAI_API_KEY` | OpenAI API for LLM feedback & Meera coaching | Local RAG + CFG fallback |
| `SARVAM_API_KEY` | Sarvam AI for Tamil STT/TTS | Browser `SpeechSynthesis` |
| `SPEECH_KEY` & `SPEECH_REGION` | Azure Speech pronunciation assessment | Deterministic mock scores |

### Firefox Accounts OAuth Setup
1. Register an OAuth client with Mozilla Firefox Accounts.
2. Set the **redirect / callback URL** to:
   `http://localhost:3000/api/auth/callback/firefox`
   *(or `https://<your-vercel-domain>/api/auth/callback/firefox` in production)*.
3. Add `FIREFOX_CLIENT_ID` and `FIREFOX_CLIENT_SECRET` to `.env`.

## Database Migration to PostgreSQL
1. In `prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"`.
2. Update `DATABASE_URL` in `.env` to your PostgreSQL connection string.
3. Run `npx prisma db push` (or `npx prisma migrate deploy`) and `npx tsx prisma/seed.ts`.

## Key Architecture
- `src/lib/feedback.ts`: Single modular file for recast feedback (`"Good. A more natural way: '<corrected>'. Now try it."`), spaced repetition (`1, 3, 7, 14` days), and the hard-coded placement rubric (grammar 30%, vocabulary 20%, translation 25%, speaking 25%).
- `src/lib/auth.ts`: NextAuth configuration with Credentials + custom `firefox` OAuth 2.0 provider.
- `src/lib/rag-knowledge.ts` & `src/lib/cfg-analyzer.ts`: Local RAG knowledge retriever + Context-Free Grammar sentence structure analyzer.
- `src/lib/ai-providers.ts`: Server-side adapters for OpenAI, Sarvam AI, and Azure Speech.
- `src/app/api/*`: `auth/[...nextauth]`, `auth/register`, `placement/start`, `placement/submit`, `lessons`, `lessons/[id]`, `lessons/[id]/complete`, `scenarios`, `scenarios/[id]/attempt`, `progress`, `tts`, `stt`, `coach`, `feedback`.
