## Objective
Build the owner-only agent center for orkeflow.com in six phases, exactly as specified in `Projeler/Orkeflow_Web_Sitesi/docs/superpowers/specs/2026-11-23-yonetim-ajan-merkezi-design.md` (commit 1317a03). Agents and memory MUST run in the background on a separate always-on service, independent of the website. Deliver one phase at a time and stop at each phase's gate.

## Context (carry forward, all decided, do not re-ask)
- Read the spec first; it is the single source of truth. Read `Projeler/Orkeflow_Web_Sitesi/CLAUDE.md`, `AGENTS.md`, `DESIGN.md` before touching UI.
- Site: Next.js App Router + TypeScript + Tailwind, Vercel project orkeflow-website (push to main deploys). Owner area `/panel/yonetim` exists (`src/app/(panel)/panel/yonetim/page.tsx`), guarded by `requireRole(["owner"])`. Owner menu lives in `src/lib/auth/access.ts`. Lead intake: `src/app/api/lead`, `src/lib/lead/delivery.ts` (mode `resend`, also stores a copy in `leads`).
- DB: Supabase project `orkeflow-website` (ref ggucntftmmbauvviwggr, free plan). Migrations in `supabase/migrations/`, applied via the Supabase MCP `apply_migration`. RLS pattern: owner via `profiles.role`.
- Agent center: NEW project `Projeler/Orkeflow_Ajan_Merkezi` (Python 3.12, FastAPI + in-process job loop + scheduler), deployed to a NEW Railway project. Follow the `yeni-proje` and `railway-deploy-rules` skills. `railway.json` is deprecated from 2026-12-01: set start/restart on the service directly. On Windows psycopg DLLs are blocked: use supabase-py REST + SQL RPC (`ajan_is_al()` with `for update skip locked`), pg8000 only if a direct driver is unavoidable.
- LLM: OpenAI, model names via env (`MODEL_AJAN`, `MODEL_GOMME`); verify current names in OpenAI docs, never invent a slug. Memory search: embeddings + pgvector.
- Email: Resend MUST NOT be used. All center email goes through the Gmail API as info@orkeflow.com with the existing Google OAuth token (`_knowledge/credentials/oauth/gmail-orkeflow-token.json`, Railway var `GMAIL_TOKEN_JSON`). In phase 2 the site's Resend lead notification moves to the center.
- Owner decisions: memory is written ONLY after owner approval; nothing goes outside without owner approval EXCEPT the first consultation email + the pre-call; Jarvis = text chat only; alerts = Yönetim page + email to info@orkeflow.com; AI budget $20/month (warn 80 %, stop AI jobs at 100 %; call minutes tracked separately, not capped).
- Pre-call (phase 2): both Vapi and ElevenLabs Agents, switch `ON_GORUSME_SAGLAYICI=vapi|elevenlabs|sirayla`; phone call within ~5 min + web-call link `/gorusme/[jeton]`; calls only 09:00-20:00 Europe/Istanbul, one retry after 2 h, no repeat call to the same phone within 30 days; unchecked-by-default consent box on the form, no call without it; assistant "Deniz" opens with AI + recording disclosure; books Google Calendar (info@orkeflow.com) with Meet, weekdays 10-18, 30 min, busy slots skipped. Turkish caller ID is not possible on Vapi/ElevenLabs: start with a Twilio number imported into both.
- The old Vapi assistant and VAPI_API_KEY were deleted on 2026-11-22; they must be created fresh. The old "agent office" (dropped in `20261011000100_drop_agents.sql`) MUST NOT be revived.

## Per-phase loop
For the current phase only: invoke `superpowers:writing-plans` → save the plan to `docs/superpowers/plans/2026-11-23-faz-<n>-<ad>.md` → execute with `superpowers:subagent-driven-development` (TDD) on a branch `yonetim/faz-<n>` in a worktree → run all tests → present the phase gate to the owner → STOP. Start with phase 1. Do not plan or build a later phase before the owner passes the current gate.

## Scope
- Work only in: `Projeler/Orkeflow_Web_Sitesi/` (src, supabase/migrations, tests, docs) and `Projeler/Orkeflow_Ajan_Merkezi/`.
- Phases 4 and 5 may add a small read-only endpoint to `Projeler/Whatsapp_Siparis_Asistani` and use `Projeler/Orkeflow_Blog_Yazari`'s existing management endpoint, following those projects' own deploy rules (backup + explicit owner OK).
- Do NOT touch: `engine/` until phase 3, `Projeler/Linkedin_Otomasyon` code, any `.env` / `master.env` values in output, the order assistant's live database.

## Constraints
- Only make changes the spec requires. No extra features, abstractions, or pages.
- Every new table: RLS on, owner-only policies, service role only on the server/center. No secret in any `NEXT_PUBLIC_` variable.
- UI follows the current graphite/cream/orange design tokens; the old navy/cyan look MUST NOT appear. Turkish UI text.
- A count that cannot be read shows "Okunamadı", never 0. Logs never contain form content or transcripts.
- Customer-facing Turkish text (email, assistant script) is shown to the owner as a draft before going live.
- Commit messages end with the attribution line configured for the session.

## Acceptance (per phase, binary)
- [ ] Plan file written and committed before code.
- [ ] `npm run test` and `npm run lint` pass in the site; `pytest` passes in the center. Paste the summary lines.
- [ ] Migration applied and `get_advisors` (security) shows no new warning for the new tables.
- [ ] Phase gate met with real evidence: phase 1 = owner sees Genel bakış/Ajanlar/Onaylar/Hafıza, approves a test memory suggestion, receives the 07:30 summary email; phase 2 = owner receives a test call from BOTH providers on their own phone, completes one web-link call, a 30-min Meet event lands in the calendar, the summary appears as a memory suggestion.

## Action Boundaries
- Proceed without asking: reading, local edits, tests, local commits on the phase branch, creating the plan.
- Stop and ask before: applying a migration to the live DB, merging to main / pushing (= site goes live), creating or deploying a Railway service, creating Vapi/ElevenLabs/Twilio/Google resources, buying a phone number, any real call or email to anyone, adding a dependency not named in the spec, deleting anything.
- When a key is needed, ask for that one key at that moment; never ask for keys up front. Service signup links come from `_knowledge/servis_linkleri.json` verbatim.

## Progress Evidence
After each completed task output one line: ✅ <what is done> + <test/command result that proves it>. At each gate give the owner a short plain-Turkish summary (no file paths, no technical words) and a numbered list of what they need to do.

## Session Strategy
New session. Read the spec, then begin phase 1.
