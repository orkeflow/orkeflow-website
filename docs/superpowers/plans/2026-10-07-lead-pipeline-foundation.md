# Lead Pipeline Foundation (Intake + Scout + Panel) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every project form submission is stored in Supabase with a queued run, a Modal-hosted Python engine runs the Intake and Scout agents over it, and staff follow each run on `/panel/talepler`.

**Architecture:** `/api/lead` gets a new `pipeline` delivery mode. It stores the lead and its first run atomically through the `create_lead_run` SQL function, then sends a signed `{runId}` to the Modal `start` endpoint. The endpoint claims the run (queued → running) and spawns `run_pipeline`, which runs the agents in order and writes each step to `pipeline_steps`. The panel reads those tables under the existing `is_internal()` RLS.

**Tech Stack:** Next.js 16.3 (App Router, server actions), Supabase (Postgres + RLS, supabase-js 2), Vitest 5. Python 3.12 with modal ≥1.0, fastapi, supabase-py ≥2.10, apify-client ≥2.0 and pytest ≥8.

**Spec:** `docs/superpowers/specs/2026-10-07-lead-pipeline-foundation-design.md`

## Global Constraints

- Logs carry ids and outcome codes only. Never log name, email, site or project text, in TS or Python.
- Only the run id leaves the site. The engine reads the lead from Supabase itself.
- The signature header is `X-Orkeflow-Signature: sha256=<hex>`: HMAC-SHA256 over the exact body bytes. The secret is the `PIPELINE_WEBHOOK_SECRET` env var on both sides.
- Scout limits: at most 25 pages per run and at most 20 000 characters of markdown per page (also a DB check).
- The panel pages are for `owner`/`team` only (`INTERNAL_ROLES`). Every new table uses the `is_internal()` RLS policy.
- UI copy is Turkish and follows the tone of the existing panel.
- The working tree contains unrelated uncommitted user changes. Commit with explicit paths (`git add <paths>`) and never use `git add -A` or `git add .`. End every commit message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Before writing Next.js page or action code, read the relevant guide in `node_modules/next/dist/docs/` (AGENTS.md).
- Modal: `run_pipeline` uses `retries=2, timeout=1800`. The secret name is `orkeflow-engine`.
- Ask the user first before anything that touches remote systems: `npm run db:push`, `npm run db:seed`, `modal secret create`, `modal deploy`.

## Review Focus

1. **Engine unreachable at submit time.** The visitor still gets success, the run stays `queued`, and staff can re-send it from the panel. Covered by Task 3 (deliver tests) and Task 5 (re-send queued run).
2. **The same start request arrives twice** (network retry or replay). Only one spawn happens and the second request is a 200 no-op. Covered by Task 11 (start handler tests).
3. **A run is stuck in `running`** because Modal killed it at the timeout and no handler ran. Restart is refused while the run is fresh and allowed after 35 minutes. Covered by Task 5.
4. **Apify returns odd data**: empty dataset, pages without a URL, huge markdown, or a new SDK return shape. Scout degrades to the project description and the size limits hold. Covered by Tasks 8 and 9.
5. **A Modal retry after a partial run.** Steps that already succeeded are not run again and pages are not duplicated. Covered by Task 10 (pipeline) and Task 9 (store `save_pages` replaces).

---

## File Structure

| Path | Responsibility |
|---|---|
| `supabase/migrations/20261010000100_lead_pipeline.sql` | enums, 4 tables, RLS, `create_lead_run` |
| `src/lib/supabase/database.types.ts` | regenerated types |
| `scripts/seed.mjs` | one demo lead/run/steps/page (RLS tests need rows) |
| `tests/rls/rls.test.ts` | new tables hidden from client/anon; `create_lead_run` not callable |
| `src/lib/pipeline/signing.ts` | `signBody()` shared by webhook and pipeline |
| `src/lib/pipeline/start.ts` | `startRun()` signed POST to the engine |
| `src/lib/lead/delivery.ts` | `pipeline` mode, lookup, webhook uses `signBody` |
| `src/lib/pipeline/actions.ts` | `restartRun` server action |
| `src/lib/panel/labels.ts`, `src/lib/auth/access.ts` | labels, "Talepler" nav |
| `src/app/(panel)/panel/talepler/page.tsx`, `.../[id]/page.tsx` | list and detail pages |
| `src/components/panel/lead-pipeline.tsx` | `RunRefresher`, `RestartRunForm` (client) |
| `engine/pyproject.toml`, `engine/.env.example`, `engine/README.md` | Python package, secret docs |
| `engine/orkeflow_engine/signing.py` | HMAC verify |
| `engine/orkeflow_engine/models.py` | `Lead`, `Page`, `StepResult`, `RunContext` |
| `engine/orkeflow_engine/agents/{base,intake,scout}.py` | agents |
| `engine/orkeflow_engine/apify_crawler.py` | Apify adapter |
| `engine/orkeflow_engine/db.py` | `SupabaseStore` |
| `engine/orkeflow_engine/pipeline.py` | orchestrator `run()` + `log()` |
| `engine/orkeflow_engine/start.py` | `handle_start()` (pure, testable) |
| `engine/orkeflow_engine/app.py` | Modal app wiring |
| `engine/tests/*` | pytest |

---

### Task 1: Database schema, types, seed and RLS tests

**Files:**
- Create: `supabase/migrations/20261010000100_lead_pipeline.sql`
- Modify: `src/lib/supabase/database.types.ts` (regenerated)
- Modify: `scripts/seed.mjs` (append before the final `console.log`)
- Modify: `tests/rls/rls.test.ts:14` (INTERNAL list) and add one test

**Interfaces:**
- Produces: tables `leads`, `pipeline_runs`, `pipeline_steps`, `lead_pages`; enums `pipeline_status` (`queued|running|succeeded|failed`), `step_status` (`running|succeeded|failed|skipped`), `pipeline_agent` (`intake|scout|analyst|builder`); `rpc("create_lead_run", { p_request_id, p_submission_id, p_name, p_email, p_site, p_need, p_service, p_source_page? }) → uuid` (run id), callable only by service_role.

- [ ] **Step 1: Write the migration**

```sql
-- Lead pipeline, sub-project 1: leads from the site's project form and the agent runs over them.
-- Staff read everything through is_internal(); the site (service role) and the engine write.
create type public.pipeline_status as enum ('queued', 'running', 'succeeded', 'failed');
create type public.step_status as enum ('running', 'succeeded', 'failed', 'skipped');
create type public.pipeline_agent as enum ('intake', 'scout', 'analyst', 'builder');

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  request_id text not null unique,
  submission_id text not null unique,
  name text not null,
  email text not null,
  site text not null default '',
  need text not null,
  service text not null default '',
  source_page text,
  created_at timestamptz not null default now()
);
create index leads_created_at_idx on public.leads (created_at desc);

create table public.pipeline_runs (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  status public.pipeline_status not null default 'queued',
  error text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index pipeline_runs_lead_id_idx on public.pipeline_runs (lead_id, created_at desc);

create table public.pipeline_steps (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.pipeline_runs (id) on delete cascade,
  agent public.pipeline_agent not null,
  status public.step_status not null,
  output jsonb not null default '{}',
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (run_id, agent)
);

create table public.lead_pages (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.pipeline_runs (id) on delete cascade,
  url text not null,
  title text not null default '',
  markdown text not null default '' check (char_length(markdown) <= 20000),
  created_at timestamptz not null default now()
);
create index lead_pages_run_id_idx on public.lead_pages (run_id);

alter table public.leads enable row level security;
alter table public.pipeline_runs enable row level security;
alter table public.pipeline_steps enable row level security;
alter table public.lead_pages enable row level security;

create policy leads_internal on public.leads for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy pipeline_runs_internal on public.pipeline_runs for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy pipeline_steps_internal on public.pipeline_steps for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy lead_pages_internal on public.lead_pages for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));

-- The form's single write: a lead and its first run together, so a lead never exists without a run.
create function public.create_lead_run(
  p_request_id text, p_submission_id text, p_name text, p_email text,
  p_site text, p_need text, p_service text, p_source_page text default null
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  v_lead uuid;
  v_run uuid;
begin
  insert into public.leads (request_id, submission_id, name, email, site, need, service, source_page)
  values (p_request_id, p_submission_id, p_name, p_email, p_site, p_need, p_service, p_source_page)
  returning id into v_lead;
  insert into public.pipeline_runs (lead_id) values (v_lead) returning id into v_run;
  return v_run;
end $$;

revoke execute on function public.create_lead_run(text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_lead_run(text, text, text, text, text, text, text, text) to service_role;
```

- [ ] **Step 2: Ask the user, then push and regenerate types**

Ask: "Should I push the `lead_pipeline` migration to the linked Supabase project (`npm run db:push`)?" Once they say yes:

Run: `npm run db:push && npm run db:types`
Expected: the migration is applied, and `src/lib/supabase/database.types.ts` now contains `leads`, `pipeline_runs`, `pipeline_steps`, `lead_pages`, the three enums and `create_lead_run` under `Functions`. If there is no linked project, stop and tell the user. Do not hand-write the types.

- [ ] **Step 3: Add seed rows** (append in `scripts/seed.mjs` just before the final `console.log`)

```js
// One demo lead with a finished run, so the Talepler pages and the RLS tests have pipeline rows.
// Deleting the lead cascades to its runs, steps and pages, so reruns do not duplicate them.
must(await db.from("leads").delete().eq("submission_id", "seed-lead"), "clear seed lead");
const [seedLead] = must(await db.from("leads").insert([{
  request_id: "OF-SEED-0001", submission_id: "seed-lead", name: "Demo Müşteri", email: "demo-lead@orkeflow.test",
  site: "https://example.com/", need: "Teklif toplama ve takip e-postaları elle yürüyor; bunları otomatikleştirmek istiyoruz.",
}]).select("id"), "leads");
const seedNow = new Date().toISOString();
const [seedRun] = must(await db.from("pipeline_runs").insert([{
  lead_id: seedLead.id, status: "succeeded", started_at: seedNow, finished_at: seedNow,
}]).select("id"), "pipeline_runs");
must(await db.from("pipeline_steps").insert([
  { run_id: seedRun.id, agent: "intake", status: "succeeded", output: { has_site: true }, finished_at: seedNow },
  { run_id: seedRun.id, agent: "scout", status: "succeeded", output: { source: "site", pages: 1 }, finished_at: seedNow },
]), "pipeline_steps");
must(await db.from("lead_pages").insert([
  { run_id: seedRun.id, url: "https://example.com/", title: "Example Domain", markdown: "# Example Domain" },
]), "lead_pages");
```

Also change the final log line to mention it: `console.log(\`Seed tamam: 2 org, 4 kullanıcı, 9 ajan, ${skillRows.length} kütüphane yeteneği, 1 demo talep.\`);`

- [ ] **Step 4: Extend the RLS test**

In `tests/rls/rls.test.ts` change line 14 to:

```ts
const INTERNAL = ["agents", "agent_tasks", "approvals", "reports", "memories", "activity_log", "agent_skills", "skills", "leads", "pipeline_runs", "pipeline_steps", "lead_pages"] as const;
```

Add inside the `describe` block, after the graphify tests:

```ts
  // Only the site's service role may create leads; a browser session must not, staff included.
  it.each([["anonymous visitors", () => anon], ["staff", () => team]])("does not let %s call create_lead_run", async (_, who) => {
    const { data, error } = await who().rpc("create_lead_run", {
      p_request_id: "OF-RLS", p_submission_id: "rls-probe", p_name: "x", p_email: "x@orkeflow.test",
      p_site: "", p_need: "RLS probe, must never be stored.", p_service: "",
    });
    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });
```

- [ ] **Step 5: Typecheck, then (after asking) seed and run the RLS tests**

Run: `npm run typecheck`
Expected: PASS. The `everyTableListed` guard in `rls.test.ts` would fail if a new table were missing from `ALL_TABLES`.

Ask the user before seeding. Then run: `npm run db:seed && npm run test:rls`
Expected: all RLS tests pass, including the 4 new tables in "hides from clients", "shows staff at least one row" and "hides from anonymous", plus the 2 new rpc tests. If `.env.local` lacks `SEED_PASSWORD`, the suite is skipped. Report that instead of claiming a pass.

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/20261010000100_lead_pipeline.sql src/lib/supabase/database.types.ts scripts/seed.mjs tests/rls/rls.test.ts
git commit -m "feat(pipeline): store leads, runs, steps and crawled pages

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

Note: `scripts/seed.mjs`, `database.types.ts` and `rls.test.ts` already carry uncommitted user changes. Before staging, show `git diff --stat` for these three files and ask the user whether to commit their hunks together with this task, or to stage only this task's hunks. `git add -p` is interactive and not available here; if needed, write a patch with only these hunks and apply it with `git apply --cached`.

---

### Task 2: Shared signing and `startRun`

**Files:**
- Create: `src/lib/pipeline/signing.ts`, `src/lib/pipeline/start.ts`
- Test: `tests/pipeline/start.test.ts`

**Interfaces:**
- Produces: `signBody(body: string, secret: string): string` → `"sha256=<hex>"`; `pipelineConfigured(): boolean`; `startRun(runId: string): Promise<StartResult>` where `type StartResult = { ok: true } | { ok: false; detail: string }`.

- [ ] **Step 1: Write the failing tests**

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signBody } from "@/lib/pipeline/signing";
import { pipelineConfigured, startRun } from "@/lib/pipeline/start";

const RUN = "00000000-0000-4000-8000-000000000001";
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubEnv("PIPELINE_START_URL", "https://engine.example/start");
  vi.stubEnv("PIPELINE_WEBHOOK_SECRET", "test-secret");
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 202 }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("signBody", () => {
  // Same vector as engine/tests/test_signing.py, which pins the two sides together.
  it("matches the engine's HMAC", () => {
    const body = JSON.stringify({ type: "orkeflow.pipeline.start", runId: RUN });
    expect(signBody(body, "test-secret")).toBe("sha256=fb0b06e2acfdc9fa8346fabb84633eafd8eac1f7b40dfa3b551a5400878c6355");
  });
});

describe("startRun", () => {
  it("posts only the run id, signed", async () => {
    expect(await startRun(RUN)).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://engine.example/start");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ type: "orkeflow.pipeline.start", runId: RUN });
    expect(init.headers["X-Orkeflow-Signature"]).toBe(signBody(init.body, "test-secret"));
  });
  it("reports an engine error status", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }));
    expect(await startRun(RUN)).toEqual({ ok: false, detail: "engine_status_503" });
  });
  it("reports an unreachable engine without throwing", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    expect(await startRun(RUN)).toEqual({ ok: false, detail: "engine_TypeError" });
  });
  it("does nothing when the engine is not configured", async () => {
    vi.stubEnv("PIPELINE_START_URL", "");
    expect(pipelineConfigured()).toBe(false);
    expect(await startRun(RUN)).toEqual({ ok: false, detail: "pipeline_not_configured" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run to see it fail**

Run: `npx vitest run tests/pipeline/start.test.ts`
Expected: FAIL, "Failed to resolve import @/lib/pipeline/signing".

- [ ] **Step 3: Implement**

`src/lib/pipeline/signing.ts`:

```ts
import { createHmac } from "node:crypto";

/** "sha256=<hex>" over the exact body; the engine (engine/orkeflow_engine/signing.py) checks the same header. */
export function signBody(body: string, secret: string): string {
  return `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
}
```

`src/lib/pipeline/start.ts`:

```ts
import "server-only";
import { signBody } from "./signing";

export type StartResult = { ok: true } | { ok: false; detail: string };

export function pipelineConfigured(): boolean {
  return Boolean(process.env.PIPELINE_START_URL && process.env.PIPELINE_WEBHOOK_SECRET);
}

/** Asks the engine to start a queued run. Only the run id leaves the site; the engine reads the lead from Supabase. */
export async function startRun(runId: string): Promise<StartResult> {
  if (!pipelineConfigured()) return { ok: false, detail: "pipeline_not_configured" };
  const body = JSON.stringify({ type: "orkeflow.pipeline.start", runId });
  try {
    const response = await fetch(process.env.PIPELINE_START_URL!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Orkeflow-Signature": signBody(body, process.env.PIPELINE_WEBHOOK_SECRET!),
      },
      body,
      signal: AbortSignal.timeout(8000),
    });
    return response.ok ? { ok: true } : { ok: false, detail: `engine_status_${response.status}` };
  } catch (error) {
    return { ok: false, detail: `engine_${error instanceof Error ? error.name : "unknown"}` };
  }
}
```

- [ ] **Step 4: Run to see it pass**

Run: `npx vitest run tests/pipeline/start.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/pipeline/signing.ts src/lib/pipeline/start.ts tests/pipeline/start.test.ts
git commit -m "feat(pipeline): sign and send run start requests to the engine

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: `pipeline` delivery mode

**Files:**
- Modify: `src/lib/lead/delivery.ts` (imports, `DeliveryMode`, `resolveDeliveryMode`, `findStoredSubmission`, `deliverToWebhook`, new `deliverToPipeline`, `deliverLead` switch)
- Modify: `.env.example` (lead delivery section)
- Test: `tests/lead/delivery.test.ts`

**Interfaces:**
- Consumes: `signBody`, `startRun`, `pipelineConfigured` (Task 2); `rpc("create_lead_run")` (Task 1); `createSupabaseAdminClient()` from `src/lib/supabase/admin.ts`; `isSupabaseConfigured()` from `src/lib/supabase/env.ts`.
- Produces: `DeliveryMode` includes `"pipeline"`. In pipeline mode `deliverLead()` returns `{ ok: true, status: "stored", reference: <runId> }`.

- [ ] **Step 1: Write the failing tests** (`tests/lead/delivery.test.ts`)

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({
  rpc: { data: null as unknown, error: null as null | { code: string } },
  stored: null as null | { request_id: string },
  rpcCalls: [] as unknown[][],
  filters: [] as unknown[][],
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    rpc: async (...args: unknown[]) => { s.rpcCalls.push(args); return s.rpc; },
    from: (table: string) => {
      const b: Record<string, unknown> = {
        select: () => b,
        eq: (...args: unknown[]) => { s.filters.push([table, ...args]); return b; },
        maybeSingle: async () => ({ data: s.stored, error: null }),
      };
      return b;
    },
  }),
}));

import { deliverLead, findStoredSubmission, resolveDeliveryMode, type LeadRecord } from "@/lib/lead/delivery";
import { signBody } from "@/lib/pipeline/signing";

const RUN = "11111111-1111-4111-8111-111111111111";
const lead: LeadRecord = {
  requestId: "OF-TEST-1",
  submissionId: "22222222-2222-4222-8222-222222222222",
  createdAt: "2026-10-07T10:00:00.000Z",
  sourcePage: "/iletisim",
  service: "",
  name: "Ayşe Yılmaz",
  email: "ayse@ornek.com",
  site: "https://ornek.com/",
  need: "Teklif toplama süreci elle yürüyor, otomatikleştirmek istiyoruz.",
};
const fetchMock = vi.fn();

function pipelineEnv() {
  vi.stubEnv("LEAD_DELIVERY", "pipeline");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://ref.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("PIPELINE_START_URL", "https://engine.example/start");
  vi.stubEnv("PIPELINE_WEBHOOK_SECRET", "test-secret");
}

beforeEach(() => {
  s.rpc = { data: RUN, error: null };
  s.stored = null;
  s.rpcCalls = [];
  s.filters = [];
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 202 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("pipeline delivery", () => {
  it("is chosen only when the engine and the Supabase service role are configured", () => {
    pipelineEnv();
    expect(resolveDeliveryMode()).toBe("pipeline");
    vi.stubEnv("PIPELINE_WEBHOOK_SECRET", "");
    expect(resolveDeliveryMode()).toBe("none");
    pipelineEnv();
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(resolveDeliveryMode()).toBe("none");
  });

  it("stores the lead with its run, then sends only the signed run id", async () => {
    pipelineEnv();
    expect(await deliverLead(lead)).toEqual({ ok: true, status: "stored", reference: RUN });
    expect(s.rpcCalls).toEqual([["create_lead_run", {
      p_request_id: "OF-TEST-1", p_submission_id: lead.submissionId, p_name: "Ayşe Yılmaz", p_email: "ayse@ornek.com",
      p_site: "https://ornek.com/", p_need: lead.need, p_service: "", p_source_page: "/iletisim",
    }]]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://engine.example/start");
    expect(JSON.parse(init.body)).toEqual({ type: "orkeflow.pipeline.start", runId: RUN });
    expect(init.body).not.toContain("ayse@ornek.com");
    expect(init.headers["X-Orkeflow-Signature"]).toBe(signBody(init.body, "test-secret"));
  });

  it.each([
    ["unreachable", () => fetchMock.mockRejectedValue(new TypeError("fetch failed"))],
    ["answering 500", () => fetchMock.mockResolvedValue(new Response(null, { status: 500 }))],
  ])("still accepts the lead when the engine is %s", async (_, breakEngine) => {
    pipelineEnv();
    breakEngine();
    expect(await deliverLead(lead)).toEqual({ ok: true, status: "stored", reference: RUN });
    // The trace names the run, never the visitor.
    const logged = vi.mocked(console.info).mock.calls.flat().join(" ");
    expect(logged).toContain(RUN);
    expect(logged).not.toContain("ayse@ornek.com");
  });

  it("fails without calling the engine when the lead cannot be stored", async () => {
    pipelineEnv();
    s.rpc = { data: null, error: { code: "23505" } };
    expect(await deliverLead(lead)).toEqual({ ok: false, code: "delivery_failed", detail: "pipeline_store_23505" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("finds an earlier submission by its id", async () => {
    pipelineEnv();
    s.stored = { request_id: "OF-OLD" };
    expect(await findStoredSubmission(lead.submissionId)).toBe("OF-OLD");
    expect(s.filters).toEqual([["leads", "submission_id", lead.submissionId]]);
  });
});

describe("webhook delivery", () => {
  it("signs with the shared helper", async () => {
    vi.stubEnv("LEAD_DELIVERY", "webhook");
    vi.stubEnv("LEAD_WEBHOOK_URL", "https://hooks.example/lead");
    vi.stubEnv("LEAD_WEBHOOK_SECRET", "hook-secret");
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
    expect(await deliverLead(lead)).toEqual({ ok: true, status: "delivered" });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers["X-Orkeflow-Signature"]).toBe(signBody(init.body, "hook-secret"));
  });
});
```

- [ ] **Step 2: Run to see it fail**

Run: `npx vitest run tests/lead/delivery.test.ts`
Expected: FAIL. `resolveDeliveryMode()` returns `"none"` instead of `"pipeline"`.

- [ ] **Step 3: Implement in `src/lib/lead/delivery.ts`**

Replace the imports at the top:

```ts
import "server-only";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { serviceOptions } from "@/content/services";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { signBody } from "@/lib/pipeline/signing";
import { pipelineConfigured, startRun } from "@/lib/pipeline/start";
```

Change `DeliveryMode`:

```ts
export type DeliveryMode = "file" | "webhook" | "resend" | "pipeline" | "none";
```

In `resolveDeliveryMode()`, add as the first line after `const explicit = ...`:

```ts
  if (explicit === "pipeline" && pipelineConfigured() && isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY)
    return "pipeline";
```

Replace `findStoredSubmission`'s first line `if (resolveDeliveryMode() !== "file") return null;` with:

```ts
  const mode = resolveDeliveryMode();
  if (mode === "pipeline") {
    const { data } = await createSupabaseAdminClient()
      .from("leads")
      .select("request_id")
      .eq("submission_id", submissionId)
      .maybeSingle();
    return data?.request_id ?? null;
  }
  if (mode !== "file") return null;
```

In `deliverToWebhook`, delete the `const signature = createHmac(...)` line and set the header to `"X-Orkeflow-Signature": signBody(body, process.env.LEAD_WEBHOOK_SECRET!),`.

Add after `deliverWithResend`:

```ts
// The lead counts as received once it is stored with its queued run. Starting the engine is best
// effort: a run the engine never heard of waits on /panel/talepler for a restart.
async function deliverToPipeline(lead: LeadRecord): Promise<DeliveryResult> {
  const { data: runId, error } = await createSupabaseAdminClient().rpc("create_lead_run", {
    p_request_id: lead.requestId,
    p_submission_id: lead.submissionId,
    p_name: lead.name,
    p_email: lead.email,
    p_site: lead.site,
    p_need: lead.need,
    p_service: lead.service,
    p_source_page: lead.sourcePage ?? undefined,
  });
  if (error || typeof runId !== "string")
    return { ok: false, code: "delivery_failed", detail: `pipeline_store_${error?.code ?? "no_run"}` };
  const started = await startRun(runId);
  if (!started.ok) console.info(JSON.stringify({ event: "pipeline_start_deferred", runId, detail: started.detail }));
  return { ok: true, status: "stored", reference: runId };
}
```

Add the case to `deliverLead`'s switch, before `default`:

```ts
      case "pipeline":
        return await deliverToPipeline(lead);
```

- [ ] **Step 4: Update `.env.example`**

Change the `LEAD_DELIVERY` comment's first line to `# file | webhook | resend | pipeline. Boş bırakılırsa geliştirmede "file", üretimde teslimat KAPALI olur`. Append after the resend block:

```
# pipeline: talebi Supabase'e kaydeder (leads + pipeline_runs) ve Orkeflow motoruna (Modal) imzalı bir
# başlatma isteği gönderir; gövdede yalnızca çalışma kimliği vardır. Motor yanıt vermezse talep yine
# kaydedilir, çalışma /panel/talepler'de "Yeniden başlat" ile tetiklenir.
# Gerekenler: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY ve aşağıdakiler.
# Motorun adresi: `modal serve` / `modal deploy` çıktısındaki "start" URL'si.
PIPELINE_START_URL=
# engine/.env.example'daki PIPELINE_WEBHOOK_SECRET ile birebir aynı olmalı.
PIPELINE_WEBHOOK_SECRET=
```

- [ ] **Step 5: Run the lead tests and typecheck**

Run: `npx vitest run tests/lead tests/pipeline && npm run typecheck`
Expected: PASS. `schema.test.ts` stays green, and `src/app/api/lead/route.ts` needs no change.

- [ ] **Step 6: Commit**

```bash
git add src/lib/lead/delivery.ts tests/lead/delivery.test.ts .env.example
git commit -m "feat(lead): pipeline delivery stores the lead and starts the engine

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`src/lib/lead/delivery.ts` already has uncommitted user changes. Apply the same rule as in Task 1 Step 6: show the diff and ask before committing their hunks.

---

### Task 4: Labels and the "Talepler" nav link

**Files:**
- Modify: `src/lib/panel/labels.ts` (append), `src/lib/auth/access.ts:29-39`
- Test: `tests/auth/access.test.ts:40-45`

**Interfaces:**
- Produces: `PipelineStatus`, `StepStatus`, `PipelineAgent` types; `PIPELINE_STATUS_LABEL`, `STEP_STATUS_LABEL`, `PIPELINE_AGENT_LABEL` (full `Record`s).

- [ ] **Step 1: Update the nav tests (failing)**

```ts
  it("gives team Agents, Talepler, Yetenekler and Graphify but not team management", () => {
    expect(hrefs("team")).toEqual(["/panel/agents", "/panel/talepler", "/panel/yetenekler", "/panel/graphify", "/panel/sifre"]);
  });
  it("gives owner Agents and team management", () => {
    expect(hrefs("owner")).toEqual(["/panel/agents", "/panel/talepler", "/panel/yetenekler", "/panel/graphify", "/panel/ekip", "/panel/sifre"]);
  });
```

Run: `npx vitest run tests/auth/access.test.ts`. Expected: FAIL.

- [ ] **Step 2: Implement**

In `access.ts` add `const LEADS: NavItem = { href: "/panel/talepler", label: "Talepler" };` after `SKILLS`, and make the arrays:

```ts
  owner: [AGENTS, LEADS, SKILLS, GRAPHIFY, { href: "/panel/ekip", label: "Ekip" }, PASSWORD],
  team: [AGENTS, LEADS, SKILLS, GRAPHIFY, PASSWORD],
```

Append to `labels.ts`:

```ts
export type PipelineStatus = Database["public"]["Enums"]["pipeline_status"];
export type StepStatus = Database["public"]["Enums"]["step_status"];
export type PipelineAgent = Database["public"]["Enums"]["pipeline_agent"];

export const PIPELINE_STATUS_LABEL: Record<PipelineStatus, string> = {
  queued: "Sırada",
  running: "Çalışıyor",
  succeeded: "Tamamlandı",
  failed: "Başarısız",
};

export const STEP_STATUS_LABEL: Record<StepStatus, string> = {
  running: "Çalışıyor",
  succeeded: "Tamam",
  failed: "Hata",
  skipped: "Atlandı",
};

export const PIPELINE_AGENT_LABEL: Record<PipelineAgent, string> = {
  intake: "Giriş ve doğrulama",
  scout: "Keşif ve tarama",
  analyst: "Süreç analisti",
  builder: "Prototip üretici",
};
```

- [ ] **Step 3: Run all tests**

Run: `npm test`
Expected: PASS. If another test pins the nav list (for example `tests/panel/shell.test.ts` or `tests/auth/panel-layout.test.ts`), update its expected list the same way, adding `/panel/talepler` after `/panel/agents`.

- [ ] **Step 4: Commit**

```bash
git add src/lib/panel/labels.ts src/lib/auth/access.ts tests/auth/access.test.ts
git commit -m "feat(panel): Talepler nav link and pipeline labels

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

(`access.ts`, `labels.ts` and `access.test.ts` already have uncommitted user changes. Apply the Task 1 Step 6 rule.)

---

### Task 5: `restartRun` server action

**Files:**
- Create: `src/lib/pipeline/actions.ts`
- Test: `tests/pipeline/actions.test.ts`

**Interfaces:**
- Consumes: `startRun` (Task 2), `userWithRole` (`src/lib/auth/dal.ts`), `isUuid` (`src/lib/agents/validation.ts`), `FormState` (`src/lib/auth/actions.ts`).
- Produces: `restartRun(_prev: FormState, formData: FormData): Promise<FormState>`, where the form field is `leadId`.

- [ ] **Step 0: Read** `node_modules/next/dist/docs/01-app/01-getting-started/07-mutating-data.md` (server actions, `revalidatePath`).

- [ ] **Step 1: Write the failing tests**

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

type Answer = { data?: unknown; error?: { code?: string } | null };
const s = vi.hoisted(() => ({
  user: null as null | { id: string; role: string },
  queue: {} as Record<string, Answer[]>,
  calls: [] as Array<{ table: string; op: string; args: unknown[] }>,
  start: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/dal", () => ({ userWithRole: vi.fn(async () => s.user) }));
vi.mock("@/lib/pipeline/start", () => ({ startRun: s.start }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: (table: string) => {
      const builder: Record<string, unknown> = {};
      for (const op of ["select", "insert", "eq", "order", "limit", "single", "maybeSingle"]) {
        builder[op] = (...args: unknown[]) => { s.calls.push({ table, op, args }); return builder; };
      }
      builder.then = (resolve: (v: unknown) => void) => resolve({ data: null, error: null, ...s.queue[table]?.shift() });
      return builder;
    },
  }),
}));

import { restartRun } from "@/lib/pipeline/actions";

const LEAD = "3582f9b4-6b82-442f-82b9-cb11425e9458";
const RUN = "5582f9b4-6b82-442f-82b9-cb11425e9458";
const NEW_RUN = "7782f9b4-6b82-442f-82b9-cb11425e9458";
const fd = (leadId: string) => { const f = new FormData(); f.set("leadId", leadId); return f; };
const inserts = () => s.calls.filter((c) => c.op === "insert").map((c) => c.args[0]);
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

beforeEach(() => {
  s.user = { id: "u1", role: "team" };
  s.queue = {};
  s.calls = [];
  s.start.mockReset().mockResolvedValue({ ok: true });
});

describe("restartRun", () => {
  it("refuses clients and anonymous users", async () => {
    s.user = null;
    expect(await restartRun({}, fd(LEAD))).toEqual({ error: "Bu işlem için yetkiniz yok." });
    expect(s.calls).toEqual([]);
  });

  it("rejects a malformed lead id", async () => {
    expect(await restartRun({}, fd("nope"))).toEqual({ error: "Talep bulunamadı." });
  });

  it("re-sends a run the engine never picked up instead of queueing another", async () => {
    s.queue.pipeline_runs = [{ data: { id: RUN, status: "queued", created_at: minutesAgo(1), started_at: null } }];
    expect(await restartRun({}, fd(LEAD))).toEqual({ notice: "Çalışma başlatıldı." });
    expect(inserts()).toEqual([]);
    expect(s.start).toHaveBeenCalledWith(RUN);
  });

  it("queues a new run after a finished one", async () => {
    s.queue.pipeline_runs = [
      { data: { id: RUN, status: "failed", created_at: minutesAgo(9), started_at: minutesAgo(9) } },
      { data: { id: NEW_RUN } },
    ];
    expect(await restartRun({}, fd(LEAD))).toEqual({ notice: "Çalışma başlatıldı." });
    expect(inserts()).toEqual([{ lead_id: LEAD }]);
    expect(s.start).toHaveBeenCalledWith(NEW_RUN);
  });

  it("refuses while a fresh run is still going", async () => {
    s.queue.pipeline_runs = [{ data: { id: RUN, status: "running", created_at: minutesAgo(3), started_at: minutesAgo(3) } }];
    expect(await restartRun({}, fd(LEAD))).toEqual({ error: "Bu talep için bir çalışma zaten sürüyor." });
    expect(s.start).not.toHaveBeenCalled();
  });

  it("lets staff restart a run stuck in running past the engine timeout", async () => {
    s.queue.pipeline_runs = [
      { data: { id: RUN, status: "running", created_at: minutesAgo(40), started_at: minutesAgo(40) } },
      { data: { id: NEW_RUN } },
    ];
    expect(await restartRun({}, fd(LEAD))).toEqual({ notice: "Çalışma başlatıldı." });
    expect(s.start).toHaveBeenCalledWith(NEW_RUN);
  });

  it("keeps the run queued and says so when the engine does not answer", async () => {
    s.queue.pipeline_runs = [{ data: { id: RUN, status: "queued", created_at: minutesAgo(1), started_at: null } }];
    s.start.mockResolvedValue({ ok: false, detail: "engine_TypeError" });
    expect(await restartRun({}, fd(LEAD))).toEqual({ error: "Motor şu anda yanıt vermiyor; çalışma sırada bekliyor." });
  });

  it("reports a failed insert", async () => {
    s.queue.pipeline_runs = [{ data: null }, { data: null, error: { code: "23503" } }];
    expect(await restartRun({}, fd(LEAD))).toEqual({ error: "Yeni çalışma oluşturulamadı. Tekrar deneyin." });
    expect(s.start).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run to see it fail**

Run: `npx vitest run tests/pipeline/actions.test.ts`
Expected: FAIL, the module cannot be resolved.

- [ ] **Step 3: Implement**

```ts
"use server";

import { revalidatePath } from "next/cache";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import type { FormState } from "@/lib/auth/actions";
import { userWithRole } from "@/lib/auth/dal";
import { isUuid } from "@/lib/agents/validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { startRun } from "./start";

// Runs as the signed-in user, so the pipeline_runs RLS policy (staff only) applies on top of the role check.
const DENIED: FormState = { error: "Bu işlem için yetkiniz yok." };
// The engine's run_pipeline timeout is 30 minutes; a run "running" longer than this was killed without
// a chance to record it, and may be started again.
const STALE_MS = 35 * 60_000;

/** Starts a lead's pipeline again: a run the engine never picked up is re-sent, otherwise a new run is queued. */
export async function restartRun(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await userWithRole(INTERNAL_ROLES))) return DENIED;
  const leadId = String(formData.get("leadId") ?? "");
  if (!isUuid(leadId)) return { error: "Talep bulunamadı." };

  const supabase = await createSupabaseServerClient();
  const { data: latest, error: readError } = await supabase
    .from("pipeline_runs")
    .select("id, status, created_at, started_at")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (readError) return { error: "Çalışma okunamadı. Tekrar deneyin." };

  if (latest?.status === "running" && Date.now() - Date.parse(latest.started_at ?? latest.created_at) < STALE_MS)
    return { error: "Bu talep için bir çalışma zaten sürüyor." };

  let runId = latest?.status === "queued" ? latest.id : null;
  if (!runId) {
    const { data: created, error } = await supabase.from("pipeline_runs").insert({ lead_id: leadId }).select("id").single();
    if (error || !created) return { error: "Yeni çalışma oluşturulamadı. Tekrar deneyin." };
    runId = created.id;
  }

  const started = await startRun(runId);
  revalidatePath("/panel/talepler");
  revalidatePath("/panel/talepler/[id]", "page");
  if (!started.ok) return { error: "Motor şu anda yanıt vermiyor; çalışma sırada bekliyor." };
  return { notice: "Çalışma başlatıldı." };
}
```

- [ ] **Step 4: Run to see it pass**

Run: `npx vitest run tests/pipeline/actions.test.ts && npm run typecheck`
Expected: PASS (8 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/pipeline/actions.ts tests/pipeline/actions.test.ts
git commit -m "feat(pipeline): let staff restart a lead's run from the panel

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Talepler list and detail pages

**Files:**
- Create: `src/components/panel/lead-pipeline.tsx`, `src/app/(panel)/panel/talepler/page.tsx`, `src/app/(panel)/panel/talepler/[id]/page.tsx`
- Test: `tests/panel/lead-pages.test.ts`

**Interfaces:**
- Consumes: `restartRun` (Task 5), labels (Task 4), `requireRole` (`src/lib/auth/dal.ts`), `FormMessage` (`src/components/panel/form-message.tsx`).
- Produces: `RunRefresher({ active: boolean })`, `RestartRunForm({ leadId: string; label: string })`.

- [ ] **Step 0: Read** `node_modules/next/dist/docs/01-app/02-guides/interactive-apps.md` (client `router.refresh`) and check that `PageProps<"/panel/talepler/[id]">` works the way it does in `src/app/(panel)/panel/agents/[id]/page.tsx`.

- [ ] **Step 1: Write the failing tests**

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// Every query is awaited straight off the builder: tables answer with `rows[table]`, and a
// maybeSingle() query with `single[table]`.
const s = vi.hoisted(() => {
  const state = {
    rows: {} as Record<string, unknown[]>,
    single: {} as Record<string, unknown>,
    requireRole: null as unknown as ReturnType<typeof vi.fn>,
  };
  state.requireRole = vi.fn(async () => ({ id: "u1", role: "team" }));
  return state;
});

vi.mock("@/lib/auth/dal", () => ({ requireRole: s.requireRole }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: (table: string) => {
      let one = false;
      const builder: Record<string, unknown> = {
        select: () => builder,
        order: () => builder,
        limit: () => builder,
        eq: () => builder,
        maybeSingle: () => { one = true; return builder; },
        then: (resolve: (v: unknown) => void) =>
          resolve({ data: one ? (s.single[table] ?? null) : (s.rows[table] ?? []), error: null }),
      };
      return builder;
    },
  }),
}));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/lib/pipeline/actions", () => ({ restartRun: vi.fn() }));

import LeadsPage from "@/app/(panel)/panel/talepler/page";
import LeadPage from "@/app/(panel)/panel/talepler/[id]/page";

const ID = "3582f9b4-6b82-442f-82b9-cb11425e9458";
const RUN = "5582f9b4-6b82-442f-82b9-cb11425e9458";
const detail = (id: string) => LeadPage({ params: Promise.resolve({ id }) } as Parameters<typeof LeadPage>[0]);
const LEAD = { id: ID, name: "Ayşe Yılmaz", email: "ayse@ornek.com", site: "https://ornek.com/", need: "Teklif toplama elle yürüyor.", service: "", created_at: "2026-10-07T10:00:00Z" };

beforeEach(() => {
  s.rows = {};
  s.single = {};
  s.requireRole.mockClear();
});

describe("Talepler list", () => {
  it("is staff only and shows each lead with its latest run status", async () => {
    s.rows.leads = [{
      id: ID, name: "Ayşe Yılmaz", site: "https://ornek.com/", created_at: "2026-10-07T10:00:00Z",
      pipeline_runs: [
        { status: "failed", created_at: "2026-10-07T10:00:00Z" },
        { status: "succeeded", created_at: "2026-10-07T11:00:00Z" },
      ],
    }];
    const html = renderToStaticMarkup(await LeadsPage());
    expect(s.requireRole).toHaveBeenCalledWith(["owner", "team"], "/panel/talepler");
    expect(html).toContain(`href="/panel/talepler/${ID}"`);
    expect(html).toContain("Ayşe Yılmaz");
    expect(html).toContain("Tamamlandı");
    expect(html).not.toContain("Başarısız");
  });

  it("says when there are no leads yet", async () => {
    const html = renderToStaticMarkup(await LeadsPage());
    expect(html).toContain("Henüz talep yok");
  });
});

describe("Talep detail", () => {
  it("404s on a malformed id or a missing lead", async () => {
    await expect(detail("nope")).rejects.toThrow("NOT_FOUND");
    await expect(detail(ID)).rejects.toThrow("NOT_FOUND");
  });

  it("shows the lead, every step with its state and error, and the crawled pages", async () => {
    s.single.leads = LEAD;
    s.rows.pipeline_runs = [{ id: RUN, status: "succeeded", error: null, created_at: "2026-10-07T10:00:00Z", started_at: "2026-10-07T10:00:01Z", finished_at: "2026-10-07T10:02:00Z" }];
    s.rows.pipeline_steps = [
      { agent: "intake", status: "succeeded", output: {}, error: null, started_at: "2026-10-07T10:00:01Z", finished_at: "2026-10-07T10:00:02Z" },
      { agent: "scout", status: "failed", output: { source: "description" }, error: "crawl_TimeoutError", started_at: "2026-10-07T10:00:02Z", finished_at: "2026-10-07T10:02:00Z" },
    ];
    s.rows.lead_pages = [{ id: "p1", url: "https://ornek.com/hakkimizda", title: "Hakkımızda" }];
    const html = renderToStaticMarkup(await detail(ID));
    expect(s.requireRole).toHaveBeenCalledWith(["owner", "team"], `/panel/talepler/${ID}`);
    expect(html).toContain("ayse@ornek.com");
    expect(html).toContain("Giriş ve doğrulama");
    expect(html).toContain("Keşif ve tarama");
    expect(html).toContain("crawl_TimeoutError");
    expect(html).toContain('href="https://ornek.com/hakkimizda"');
    expect(html).toContain("Yeniden çalıştır");
  });

  it("offers to start when the lead has no run", async () => {
    s.single.leads = LEAD;
    const html = renderToStaticMarkup(await detail(ID));
    expect(html).toContain("Çalışma yok");
    expect(html).toContain("Başlat");
  });
});
```

- [ ] **Step 2: Run to see it fail**

Run: `npx vitest run tests/panel/lead-pages.test.ts`
Expected: FAIL, the modules cannot be resolved.

- [ ] **Step 3: Implement the client components** (`src/components/panel/lead-pipeline.tsx`)

```tsx
"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { FormState } from "@/lib/auth/actions";
import { restartRun } from "@/lib/pipeline/actions";
import { FormMessage } from "./form-message";

/** Re-reads the page every 5 s while a run is in progress, so step states appear without a reload. */
export function RunRefresher({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [active, router]);
  return null;
}

export function RestartRunForm({ leadId, label }: { leadId: string; label: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(restartRun, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="leadId" value={leadId} />
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>{label}</button>
      <FormMessage state={state} />
    </form>
  );
}
```

- [ ] **Step 4: Implement the list page** (`src/app/(panel)/panel/talepler/page.tsx`)

```tsx
import Link from "next/link";
import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PIPELINE_STATUS_LABEL, type PipelineStatus } from "@/lib/panel/labels";

export const metadata = { title: "Talepler" };

const dateFormat = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

type RunSummary = { status: PipelineStatus; created_at: string };
const latest = (runs: RunSummary[]) =>
  runs.reduce<RunSummary | null>((best, run) => (!best || run.created_at > best.created_at ? run : best), null);

// Project requests from the site form, newest first, each with the state of its latest agent run.
export default async function LeadsPage() {
  await requireRole(INTERNAL_ROLES, "/panel/talepler");
  const supabase = await createSupabaseServerClient();
  const { data: leads } = await supabase
    .from("leads")
    .select("id, name, site, created_at, pipeline_runs(status, created_at)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <section aria-labelledby="talepler-baslik" className="grid gap-6">
      <div>
        <h1 id="talepler-baslik" className="t-h2">Talepler</h1>
        <p className="mt-2 text-mute">Sitedeki proje formundan gelen talepler ve her biri için çalışan ajanlar.</p>
      </div>
      {leads && leads.length > 0 ? (
        <ul className="grid gap-4">
          {leads.map((lead) => {
            const run = latest(lead.pipeline_runs ?? []);
            return (
              <li key={lead.id}>
                <Link href={`/panel/talepler/${lead.id}`} className="text-ink underline decoration-rule underline-offset-4 hover:text-cyan">
                  {lead.name}
                </Link>
                <p className="text-mute">
                  {[lead.site || "Site yok", dateFormat.format(new Date(lead.created_at)), run ? PIPELINE_STATUS_LABEL[run.status] : "Çalışma yok"].join(" · ")}
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-mute">Henüz talep yok. Form <code>LEAD_DELIVERY=pipeline</code> ile çalıştığında talepler burada görünür.</p>
      )}
    </section>
  );
}
```

- [ ] **Step 5: Implement the detail page** (`src/app/(panel)/panel/talepler/[id]/page.tsx`)

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/agents/validation";
import { PIPELINE_AGENT_LABEL, PIPELINE_STATUS_LABEL, STEP_STATUS_LABEL } from "@/lib/panel/labels";
import { RestartRunForm, RunRefresher } from "@/components/panel/lead-pipeline";

export const metadata = { title: "Talep" };

const seconds = (from: string, to: string | null) => (to ? Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 1000)) : null);

export default async function LeadPage({ params }: PageProps<"/panel/talepler/[id]">) {
  const { id } = await params;
  await requireRole(INTERNAL_ROLES, `/panel/talepler/${encodeURIComponent(id)}`);
  if (!isUuid(id)) notFound();

  const supabase = await createSupabaseServerClient();
  const [{ data: lead }, { data: runs }] = await Promise.all([
    supabase.from("leads").select("id, name, email, site, need, service, created_at").eq("id", id).maybeSingle(),
    supabase
      .from("pipeline_runs")
      .select("id, status, error, created_at, started_at, finished_at")
      .eq("lead_id", id)
      .order("created_at", { ascending: false }),
  ]);
  if (!lead) notFound();

  const run = runs?.[0] ?? null;
  const steps = run
    ? ((await supabase.from("pipeline_steps").select("agent, status, output, error, started_at, finished_at").eq("run_id", run.id).order("started_at")).data ?? [])
    : [];
  const pages = run
    ? ((await supabase.from("lead_pages").select("id, url, title").eq("run_id", run.id).order("created_at")).data ?? [])
    : [];
  const restartLabel = !run ? "Başlat" : run.status === "queued" ? "Yeniden başlat" : "Yeniden çalıştır";

  return (
    <div className="grid gap-12">
      <RunRefresher active={run?.status === "running"} />
      <section aria-labelledby="talep-baslik">
        <p>
          <Link href="/panel/talepler" className="text-mute underline decoration-rule underline-offset-4 hover:text-cyan">← Talepler</Link>
        </p>
        <h1 id="talep-baslik" className="t-h2 mt-4">{lead.name}</h1>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-mute">E-posta</dt>
            <dd className="break-all text-ink">{lead.email}</dd>
          </div>
          <div>
            <dt className="text-mute">Web sitesi</dt>
            <dd className="break-all text-ink">{lead.site || "Belirtilmedi"}</dd>
          </div>
        </dl>
        <h2 className="t-h3 mt-8">Proje</h2>
        <p className="mt-3 whitespace-pre-line">{lead.need}</p>
      </section>

      <section aria-labelledby="calisma-baslik">
        <h2 id="calisma-baslik" className="t-h3">Ajan çalışması</h2>
        <p className="mt-2 text-mute">
          {run ? [PIPELINE_STATUS_LABEL[run.status], run.error].filter(Boolean).join(" · ") : "Çalışma yok"}
        </p>
        {steps.length > 0 && (
          <ol className="mt-4 grid gap-3">
            {steps.map((step) => {
              const took = seconds(step.started_at, step.finished_at);
              return (
                <li key={step.agent}>
                  <span className="text-ink">{PIPELINE_AGENT_LABEL[step.agent]}</span>
                  <span className="text-mute">
                    {" · "}
                    {[STEP_STATUS_LABEL[step.status], took !== null ? `${took} sn` : null, step.error].filter(Boolean).join(" · ")}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        <div className="mt-6">
          <RestartRunForm leadId={lead.id} label={restartLabel} />
        </div>
      </section>

      {pages.length > 0 && (
        <section aria-labelledby="sayfalar-baslik">
          <h2 id="sayfalar-baslik" className="t-h3">Taranan sayfalar</h2>
          <ul className="mt-4 grid gap-2">
            {pages.map((page) => (
              <li key={page.id}>
                <a href={page.url} target="_blank" rel="noreferrer" className="break-all underline decoration-rule underline-offset-4 hover:text-cyan">
                  {page.title || page.url}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Run tests, typecheck, lint**

Run: `npx vitest run tests/panel/lead-pages.test.ts && npm run typecheck && npm run lint`
Expected: PASS. If the embedded `pipeline_runs(...)` select is typed as an object rather than an array (one-to-one inference), the FK is the cause. `pipeline_runs.lead_id` is not unique, so it should be an array; check the generated `Relationships` before working around it.

- [ ] **Step 7: Commit**

```bash
git add "src/components/panel/lead-pipeline.tsx" "src/app/(panel)/panel/talepler" tests/panel/lead-pages.test.ts
git commit -m "feat(panel): Talepler pages show each lead's agent run

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

**Check-in with the user:** the Next.js side is finished. Briefly tell them that Python engine work starts next and ask whether a Modal account and `modal setup` are ready. These are only needed in Task 12.

---

### Task 7: Engine scaffold and HMAC verification

**Files:**
- Create: `engine/pyproject.toml`, `engine/orkeflow_engine/__init__.py` (empty), `engine/orkeflow_engine/agents/__init__.py` (empty), `engine/orkeflow_engine/signing.py`, `engine/tests/__init__.py` (empty), `engine/tests/test_signing.py`
- Modify: `.gitignore` (append)

**Interfaces:**
- Produces: `sign(body: bytes, secret: str) -> str`, `verify(body: bytes, signature: str | None, secret: str) -> bool`.

- [ ] **Step 1: Write `engine/pyproject.toml`**

```toml
[build-system]
requires = ["setuptools>=69"]
build-backend = "setuptools.build_meta"

[project]
name = "orkeflow-engine"
version = "0.1.0"
description = "Orkeflow lead pipeline agents, run on Modal"
requires-python = ">=3.12"
dependencies = ["modal>=1.0", "fastapi[standard]>=0.115", "supabase>=2.10", "apify-client>=2.0"]

[project.optional-dependencies]
dev = ["pytest>=8"]

[tool.setuptools.packages.find]
include = ["orkeflow_engine*"]

[tool.pytest.ini_options]
testpaths = ["tests"]
pythonpath = ["."]
```

Append to `.gitignore`:

```
# python engine
engine/.venv/
__pycache__/
.pytest_cache/
*.egg-info/
```

- [ ] **Step 2: Create the venv and install**

Run: `cd engine && python -m venv .venv && .venv/Scripts/python -m pip install -e ".[dev]"`
Expected: the install succeeds. On macOS/Linux the venv path is `.venv/bin/python`.

- [ ] **Step 3: Write the failing test** (`engine/tests/test_signing.py`)

```python
import json

from orkeflow_engine.signing import sign, verify

RUN = "00000000-0000-4000-8000-000000000001"
# Same vector as tests/pipeline/start.test.ts: the site and the engine must agree byte for byte.
BODY = json.dumps({"type": "orkeflow.pipeline.start", "runId": RUN}, separators=(",", ":")).encode()
EXPECTED = "sha256=fb0b06e2acfdc9fa8346fabb84633eafd8eac1f7b40dfa3b551a5400878c6355"


def test_matches_the_site_signature():
    assert sign(BODY, "test-secret") == EXPECTED


def test_accepts_a_valid_signature():
    assert verify(BODY, EXPECTED, "test-secret")


def test_rejects_a_tampered_body():
    assert not verify(BODY.replace(b"0001", b"0002"), EXPECTED, "test-secret")


def test_rejects_missing_or_malformed_headers_and_an_empty_secret():
    assert not verify(BODY, None, "test-secret")
    assert not verify(BODY, "fb0b06e2", "test-secret")
    assert not verify(BODY, EXPECTED, "")
```

- [ ] **Step 4: Run to see it fail**

Run: `cd engine && .venv/Scripts/python -m pytest tests/test_signing.py -v`
Expected: FAIL, `ModuleNotFoundError: orkeflow_engine.signing`.

- [ ] **Step 5: Implement** (`engine/orkeflow_engine/signing.py`)

```python
"""HMAC-SHA256 over the exact request body: the scheme of src/lib/pipeline/signing.ts."""

import hashlib
import hmac

PREFIX = "sha256="


def sign(body: bytes, secret: str) -> str:
    return PREFIX + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()


def verify(body: bytes, signature: str | None, secret: str) -> bool:
    if not secret or not signature or not signature.startswith(PREFIX):
        return False
    return hmac.compare_digest(sign(body, secret), signature)
```

- [ ] **Step 6: Run to see it pass**

Run: `cd engine && .venv/Scripts/python -m pytest -v`
Expected: 4 passed.

- [ ] **Step 7: Commit**

```bash
git add engine/pyproject.toml engine/orkeflow_engine/__init__.py engine/orkeflow_engine/agents/__init__.py engine/orkeflow_engine/signing.py engine/tests/__init__.py engine/tests/test_signing.py .gitignore
git commit -m "feat(engine): python engine package with request signature checks

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Models, agent protocol and the Intake agent

**Files:**
- Create: `engine/orkeflow_engine/models.py`, `engine/orkeflow_engine/agents/base.py`, `engine/orkeflow_engine/agents/intake.py`, `engine/tests/fakes.py`
- Test: `engine/tests/test_intake.py`

**Interfaces:**
- Produces:
  - `Lead(id, name, email, site, need)`, `Page(url, title, markdown)`, `StepResult(status, output={}, error=None, pages=[])` where status is `"succeeded" | "failed" | "skipped"`, and `RunContext(run_id, lead)`.
  - `Agent` protocol: `name: str`, `critical: bool`, `run(ctx) -> StepResult`.
  - `Intake()` has `name="intake"` and `critical=True`.
  - `tests/fakes.py`: `make_lead(**overrides) -> Lead`.

- [ ] **Step 1: Write models, protocol and fakes**

`engine/orkeflow_engine/models.py`:

```python
from dataclasses import dataclass, field
from typing import Any, Literal

StepStatus = Literal["succeeded", "failed", "skipped"]


@dataclass(frozen=True)
class Lead:
    id: str
    name: str
    email: str
    site: str  # "" when the visitor left it empty
    need: str


@dataclass(frozen=True)
class Page:
    url: str
    title: str
    markdown: str


@dataclass
class StepResult:
    status: StepStatus
    output: dict[str, Any] = field(default_factory=dict)
    error: str | None = None  # an outcome code such as "crawl_TimeoutError", never free text with lead data
    pages: list[Page] = field(default_factory=list)


@dataclass(frozen=True)
class RunContext:
    run_id: str
    lead: Lead
```

`engine/orkeflow_engine/agents/base.py`:

```python
from typing import Protocol

from orkeflow_engine.models import RunContext, StepResult


class Agent(Protocol):
    name: str  # a value of the pipeline_agent enum
    critical: bool  # a failed critical step ends the run as failed

    def run(self, ctx: RunContext) -> StepResult: ...
```

`engine/tests/fakes.py`:

```python
from orkeflow_engine.models import Lead


def make_lead(**overrides) -> Lead:
    values = {
        "id": "3582f9b4-6b82-442f-82b9-cb11425e9458",
        "name": "Ayşe Yılmaz",
        "email": "ayse@ornek.com",
        "site": "https://ornek.com/",
        "need": "Teklif toplama süreci elle yürüyor, otomatikleştirmek istiyoruz.",
    }
    return Lead(**{**values, **overrides})
```

- [ ] **Step 2: Write the failing tests** (`engine/tests/test_intake.py`)

```python
import pytest

from orkeflow_engine.agents.intake import Intake
from orkeflow_engine.models import RunContext
from tests.fakes import make_lead


def run(**overrides):
    return Intake().run(RunContext("run-1", make_lead(**overrides)))


def test_accepts_a_valid_lead_and_notes_the_site():
    result = run()
    assert result.status == "succeeded"
    assert result.output == {"has_site": True}


def test_accepts_a_lead_without_a_site():
    assert run(site="").output == {"has_site": False}


@pytest.mark.parametrize(
    "field, value",
    [
        ("name", "  "),
        ("name", "x" * 121),
        ("email", "not-an-email"),
        ("need", "kısa"),
        ("need", "x" * 2001),
        ("site", "ftp://ornek.com"),
        ("site", "https://localhost"),
    ],
)
def test_rejects_invalid_fields(field, value):
    result = run(**{field: value})
    assert result.status == "failed"
    assert result.error == "invalid_lead"
    assert result.output == {"errors": [field]}


def test_is_critical():
    assert Intake.critical is True
```

- [ ] **Step 3: Run to see it fail**

Run: `cd engine && .venv/Scripts/python -m pytest tests/test_intake.py -v`
Expected: FAIL, `ModuleNotFoundError: orkeflow_engine.agents.intake`.

- [ ] **Step 4: Implement** (`engine/orkeflow_engine/agents/intake.py`)

```python
"""Re-checks the stored lead with the form's rules (src/lib/lead/schema.ts) before any agent spends money on it."""

import re
from urllib.parse import urlparse

from orkeflow_engine.models import RunContext, StepResult

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")


def _is_web_url(value: str) -> bool:
    url = urlparse(value)
    return url.scheme in ("http", "https") and "." in (url.hostname or "")


class Intake:
    name = "intake"
    critical = True

    def run(self, ctx: RunContext) -> StepResult:
        lead = ctx.lead
        errors = []
        if not lead.name.strip() or len(lead.name) > 120:
            errors.append("name")
        if len(lead.email) > 254 or not EMAIL_RE.match(lead.email):
            errors.append("email")
        if not 20 <= len(lead.need.strip()) <= 2000:
            errors.append("need")
        if lead.site and not _is_web_url(lead.site):
            errors.append("site")
        if errors:
            return StepResult("failed", {"errors": errors}, error="invalid_lead")
        return StepResult("succeeded", {"has_site": bool(lead.site)})
```

- [ ] **Step 5: Run to see it pass**

Run: `cd engine && .venv/Scripts/python -m pytest -v`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add engine/orkeflow_engine/models.py engine/orkeflow_engine/agents/base.py engine/orkeflow_engine/agents/intake.py engine/tests/fakes.py engine/tests/test_intake.py
git commit -m "feat(engine): intake agent re-validates the stored lead

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Scout agent and the Apify crawler

**Files:**
- Create: `engine/orkeflow_engine/agents/scout.py`, `engine/orkeflow_engine/apify_crawler.py`
- Test: `engine/tests/test_scout.py`, `engine/tests/test_apify_crawler.py`

**Interfaces:**
- Consumes: `Page`, `StepResult`, `RunContext` (Task 8).
- Produces:
  - `Crawler` protocol: `crawl(url: str, max_pages: int) -> list[Page]`.
  - `Scout(crawler)` has `name="scout"` and `critical=False`. Constants `MAX_PAGES = 25`, `MAX_CHARS = 20_000`.
  - `ApifyCrawler(token: str, client=None)`.

- [ ] **Step 1: Check the installed Apify client**

Run: `cd engine && .venv/Scripts/python -c "import apify_client, inspect; print(apify_client.__version__); from apify_client import ApifyClient; c = ApifyClient('x'); print([m for m in dir(c.dataset('d')) if 'item' in m])"`
Expected: the output prints a version and lists `iterate_items`. If `iterate_items` is missing, use `list_items().items` in `crawl()` and update the fake in Step 2 to match.

- [ ] **Step 2: Write the failing tests**

`engine/tests/test_scout.py`:

```python
from orkeflow_engine.agents.scout import MAX_CHARS, MAX_PAGES, Scout
from orkeflow_engine.models import Page, RunContext
from tests.fakes import make_lead


class StubCrawler:
    def __init__(self, pages=None, raises=None):
        self.pages, self.raises, self.calls = pages or [], raises, []

    def crawl(self, url, max_pages):
        self.calls.append((url, max_pages))
        if self.raises:
            raise self.raises
        return self.pages


def run(crawler, **lead):
    return Scout(crawler).run(RunContext("run-1", make_lead(**lead)))


def test_skips_to_the_description_without_a_site():
    crawler = StubCrawler()
    result = run(crawler, site="")
    assert (result.status, result.output) == ("skipped", {"source": "description"})
    assert crawler.calls == []


def test_crawls_the_site_with_the_page_limit():
    crawler = StubCrawler([Page("https://ornek.com/", "Ana sayfa", "# Merhaba")])
    result = run(crawler)
    assert crawler.calls == [("https://ornek.com/", MAX_PAGES)]
    assert result.status == "succeeded"
    assert result.output == {"source": "site", "pages": 1}
    assert result.pages == [Page("https://ornek.com/", "Ana sayfa", "# Merhaba")]


def test_falls_back_to_the_description_when_the_crawl_fails():
    result = run(StubCrawler(raises=TimeoutError()))
    assert result.status == "failed"
    assert result.error == "crawl_TimeoutError"
    assert result.output == {"source": "description"}


def test_treats_an_empty_or_url_less_crawl_as_failed():
    result = run(StubCrawler([Page("", "Başlıksız", "metin")]))
    assert (result.status, result.error) == ("failed", "crawl_empty")


def test_caps_page_count_and_page_size():
    pages = [Page(f"https://ornek.com/{i}", "t" * 400, "x" * (MAX_CHARS + 5)) for i in range(MAX_PAGES + 10)]
    result = run(StubCrawler(pages))
    assert len(result.pages) == MAX_PAGES
    assert all(len(p.markdown) == MAX_CHARS and len(p.title) == 300 for p in result.pages)


def test_is_not_critical():
    assert Scout.critical is False
```

`engine/tests/test_apify_crawler.py`:

```python
from types import SimpleNamespace

import pytest

from orkeflow_engine.apify_crawler import ACTOR, ApifyCrawler
from orkeflow_engine.models import Page

ITEMS = [
    {"url": "https://ornek.com/", "metadata": {"title": "Ana sayfa"}, "markdown": "# Merhaba"},
    {"url": "https://ornek.com/iletisim", "metadata": None, "text": "Bize yazın"},
]


class FakeClient:
    def __init__(self, run):
        self.run, self.calls = run, []

    def actor(self, name):
        self.calls.append(("actor", name))
        return SimpleNamespace(call=lambda **kwargs: self.calls.append(("call", kwargs)) or self.run)

    def dataset(self, dataset_id):
        self.calls.append(("dataset", dataset_id))
        return SimpleNamespace(iterate_items=lambda: iter(ITEMS))


EXPECTED = [Page("https://ornek.com/", "Ana sayfa", "# Merhaba"), Page("https://ornek.com/iletisim", "", "Bize yazın")]


@pytest.mark.parametrize(
    "run",
    [{"defaultDatasetId": "ds-1"}, SimpleNamespace(default_dataset_id="ds-1")],
    ids=["dict run (apify-client 2.0)", "model run (apify-client 2.5+)"],
)
def test_crawls_with_the_website_content_crawler(run):
    client = FakeClient(run)
    assert ApifyCrawler("token", client=client).crawl("https://ornek.com/", 25) == EXPECTED
    assert client.calls[0] == ("actor", ACTOR)
    _, kwargs = client.calls[1]
    assert kwargs["run_input"]["startUrls"] == [{"url": "https://ornek.com/"}]
    assert kwargs["run_input"]["maxCrawlPages"] == 25
    assert kwargs["timeout_secs"] == 600
    assert client.calls[2] == ("dataset", "ds-1")


def test_raises_when_apify_returns_no_run():
    with pytest.raises(RuntimeError, match="apify_run_missing"):
        ApifyCrawler("token", client=FakeClient(None)).crawl("https://ornek.com/", 25)
```

- [ ] **Step 3: Run to see it fail**

Run: `cd engine && .venv/Scripts/python -m pytest tests/test_scout.py tests/test_apify_crawler.py -v`
Expected: FAIL, the modules are missing.

- [ ] **Step 4: Implement**

`engine/orkeflow_engine/agents/scout.py`:

```python
"""Reads the visitor's website so the analyst has more than the form text to work with."""

from typing import Protocol

from orkeflow_engine.models import Page, RunContext, StepResult

MAX_PAGES = 25
MAX_CHARS = 20_000  # mirrors the lead_pages.markdown check in the migration
MAX_TITLE = 300


class Crawler(Protocol):
    def crawl(self, url: str, max_pages: int) -> list[Page]: ...


class Scout:
    name = "scout"
    critical = False  # without the site the analyst still has the project description

    def __init__(self, crawler: Crawler):
        self.crawler = crawler

    def run(self, ctx: RunContext) -> StepResult:
        if not ctx.lead.site:
            return StepResult("skipped", {"source": "description"})
        try:
            pages = self.crawler.crawl(ctx.lead.site, MAX_PAGES)
        except Exception as error:  # Apify down, timeout, blocked site: fall back to the description
            return StepResult("failed", {"source": "description"}, error=f"crawl_{type(error).__name__}")
        kept = [Page(p.url, p.title[:MAX_TITLE], p.markdown[:MAX_CHARS]) for p in pages if p.url][:MAX_PAGES]
        if not kept:
            return StepResult("failed", {"source": "description"}, error="crawl_empty")
        return StepResult("succeeded", {"source": "site", "pages": len(kept)}, pages=kept)
```

`engine/orkeflow_engine/apify_crawler.py`:

```python
"""Crawler backed by Apify's website-content-crawler actor."""

from apify_client import ApifyClient

from orkeflow_engine.models import Page

ACTOR = "apify/website-content-crawler"
TIMEOUT_SECS = 600


def _page(item: dict) -> Page:
    metadata = item.get("metadata") or {}
    return Page(
        url=item.get("url") or "",
        title=metadata.get("title") or "",
        markdown=item.get("markdown") or item.get("text") or "",
    )


class ApifyCrawler:
    def __init__(self, token: str, client=None):
        self.client = client or ApifyClient(token)

    def crawl(self, url: str, max_pages: int) -> list[Page]:
        run = self.client.actor(ACTOR).call(
            run_input={"startUrls": [{"url": url}], "maxCrawlPages": max_pages, "crawlerType": "playwright:adaptive"},
            timeout_secs=TIMEOUT_SECS,
        )
        if run is None:
            raise RuntimeError("apify_run_missing")
        # apify-client 2.0 returns a dict, newer versions a model object.
        dataset_id = run["defaultDatasetId"] if isinstance(run, dict) else run.default_dataset_id
        return [_page(item) for item in self.client.dataset(dataset_id).iterate_items()]
```

- [ ] **Step 5: Run to see it pass**

Run: `cd engine && .venv/Scripts/python -m pytest -v`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add engine/orkeflow_engine/agents/scout.py engine/orkeflow_engine/apify_crawler.py engine/tests/test_scout.py engine/tests/test_apify_crawler.py
git commit -m "feat(engine): scout agent crawls the lead's site through Apify

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Supabase store

**Files:**
- Create: `engine/orkeflow_engine/db.py`
- Test: `engine/tests/test_store.py`

**Interfaces:**
- Consumes: `Lead`, `Page`, `StepResult` (Task 8).
- Produces: `SupabaseStore(client)` and `SupabaseStore.from_env()`, with these methods:
  - `claim_run(run_id) -> bool` and `release_run(run_id)`
  - `mark_running(run_id)` and `finish_run(run_id, status, error=None)`
  - `load_lead(run_id) -> Lead | None` and `succeeded_agents(run_id) -> set[str]`
  - `start_step(run_id, agent)` and `finish_step(run_id, agent, result)`
  - `save_pages(run_id, pages)`

- [ ] **Step 1: Write the failing tests** (`engine/tests/test_store.py`)

```python
from types import SimpleNamespace

from orkeflow_engine.db import SupabaseStore
from orkeflow_engine.models import Page, StepResult

RUN = "5582f9b4-6b82-442f-82b9-cb11425e9458"


class FakeQuery:
    """Records a supabase-py query chain; execute() answers with the next queued data for the table."""

    def __init__(self, client, table):
        self.client, self.table, self.ops = client, table, []

    def __getattr__(self, op):
        def call(*args, **kwargs):
            self.ops.append((op, args, kwargs))
            return self
        return call

    def execute(self):
        self.client.log.append((self.table, self.ops))
        queue = self.client.answers.get(self.table, [])
        return SimpleNamespace(data=queue.pop(0) if queue else [])


class FakeClient:
    def __init__(self, **answers):
        self.answers, self.log = answers, []

    def table(self, name):
        return FakeQuery(self, name)


def ops(client, table):
    return [[(op, args) for op, args, _ in chain] for t, chain in client.log if t == table]


def test_claims_only_a_queued_run():
    client = FakeClient(pipeline_runs=[[{"id": RUN}], []])
    store = SupabaseStore(client)
    assert store.claim_run(RUN) is True
    assert store.claim_run(RUN) is False
    first = ops(client, "pipeline_runs")[0]
    assert ("eq", ("id", RUN)) in first
    assert ("eq", ("status", "queued")) in first


def test_loads_the_lead_through_its_run():
    lead_row = {"id": "L1", "name": "Ayşe", "email": "a@ornek.com", "site": "", "need": "x" * 20}
    store = SupabaseStore(FakeClient(pipeline_runs=[{"lead_id": "L1"}], leads=[lead_row]))
    assert store.load_lead(RUN).email == "a@ornek.com"


def test_returns_no_lead_for_an_unknown_run():
    store = SupabaseStore(FakeClient(pipeline_runs=[None]))
    assert store.load_lead(RUN) is None


def test_save_pages_replaces_earlier_pages_of_the_run():
    client = FakeClient()
    SupabaseStore(client).save_pages(RUN, [Page("https://ornek.com/", "Ana", "# x")])
    delete_chain, insert_chain = ops(client, "lead_pages")
    assert delete_chain[0][0] == "delete" and ("eq", ("run_id", RUN)) in delete_chain
    assert insert_chain[0] == ("insert", ([{"run_id": RUN, "url": "https://ornek.com/", "title": "Ana", "markdown": "# x"}],))


def test_finish_step_writes_status_output_and_error():
    client = FakeClient()
    SupabaseStore(client).finish_step(RUN, "scout", StepResult("failed", {"source": "description"}, error="crawl_empty"))
    (chain,) = ops(client, "pipeline_steps")
    op, (values,) = chain[0]
    assert op == "update"
    assert (values["status"], values["output"], values["error"]) == ("failed", {"source": "description"}, "crawl_empty")
    assert ("eq", ("agent", "scout")) in chain


def test_lists_succeeded_agents():
    store = SupabaseStore(FakeClient(pipeline_steps=[[{"agent": "intake"}]]))
    assert store.succeeded_agents(RUN) == {"intake"}
```

- [ ] **Step 2: Run to see it fail**

Run: `cd engine && .venv/Scripts/python -m pytest tests/test_store.py -v`
Expected: FAIL, `ModuleNotFoundError: orkeflow_engine.db`.

- [ ] **Step 3: Implement** (`engine/orkeflow_engine/db.py`)

```python
"""Supabase access for the engine. Uses the service role: RLS is for panel users, not for the engine."""

import os
from datetime import UTC, datetime

from supabase import Client, create_client

from orkeflow_engine.models import Lead, Page, StepResult


def _now() -> str:
    return datetime.now(UTC).isoformat()


class SupabaseStore:
    def __init__(self, client: Client):
        self.db = client

    @classmethod
    def from_env(cls) -> "SupabaseStore":
        return cls(create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"]))

    # --- runs ---------------------------------------------------------------------------------

    def claim_run(self, run_id: str) -> bool:
        """queued → running, once: a repeated start request finds nothing left to claim."""
        rows = (
            self.db.table("pipeline_runs")
            .update({"status": "running", "started_at": _now(), "error": None})
            .eq("id", run_id)
            .eq("status", "queued")
            .execute()
            .data
        )
        return bool(rows)

    def release_run(self, run_id: str) -> None:
        """Puts a claimed run back in the queue when it could not be spawned."""
        self.db.table("pipeline_runs").update({"status": "queued", "started_at": None}).eq("id", run_id).execute()

    def mark_running(self, run_id: str) -> None:
        self.db.table("pipeline_runs").update({"status": "running", "error": None, "finished_at": None}).eq("id", run_id).execute()

    def finish_run(self, run_id: str, status: str, error: str | None = None) -> None:
        self.db.table("pipeline_runs").update({"status": status, "error": error, "finished_at": _now()}).eq("id", run_id).execute()

    def load_lead(self, run_id: str) -> Lead | None:
        run = self.db.table("pipeline_runs").select("lead_id").eq("id", run_id).maybe_single().execute()
        if not run or not run.data:
            return None
        row = self.db.table("leads").select("id, name, email, site, need").eq("id", run.data["lead_id"]).maybe_single().execute()
        return Lead(**row.data) if row and row.data else None

    # --- steps --------------------------------------------------------------------------------

    def succeeded_agents(self, run_id: str) -> set[str]:
        rows = self.db.table("pipeline_steps").select("agent").eq("run_id", run_id).eq("status", "succeeded").execute().data
        return {row["agent"] for row in rows}

    def start_step(self, run_id: str, agent: str) -> None:
        self.db.table("pipeline_steps").upsert(
            {"run_id": run_id, "agent": agent, "status": "running", "output": {}, "error": None, "started_at": _now(), "finished_at": None},
            on_conflict="run_id,agent",
        ).execute()

    def finish_step(self, run_id: str, agent: str, result: StepResult) -> None:
        self.db.table("pipeline_steps").update(
            {"status": result.status, "output": result.output, "error": result.error, "finished_at": _now()}
        ).eq("run_id", run_id).eq("agent", agent).execute()

    def save_pages(self, run_id: str, pages: list[Page]) -> None:
        """Replaces the run's pages, so a retried scout does not duplicate them."""
        self.db.table("lead_pages").delete().eq("run_id", run_id).execute()
        if pages:
            self.db.table("lead_pages").insert(
                [{"run_id": run_id, "url": p.url, "title": p.title, "markdown": p.markdown} for p in pages]
            ).execute()
```

- [ ] **Step 4: Run to see it pass**

Run: `cd engine && .venv/Scripts/python -m pytest -v`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add engine/orkeflow_engine/db.py engine/tests/test_store.py
git commit -m "feat(engine): supabase store for runs, steps and pages

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Orchestrator and start handler

**Files:**
- Create: `engine/orkeflow_engine/pipeline.py`, `engine/orkeflow_engine/start.py`
- Modify: `engine/tests/fakes.py` (add `FakeStore`, `StubAgent`)
- Test: `engine/tests/test_pipeline.py`, `engine/tests/test_start.py`

**Interfaces:**
- Consumes: the store methods (Task 10), the `Agent` protocol (Task 8) and `verify` (Task 7).
- Produces:
  - `pipeline.run(run_id: str, store, agents: Sequence[Agent]) -> str`, returning the final status.
  - `pipeline.log(event: str, **fields)`.
  - `start.handle_start(body: bytes, signature: str | None, secret: str, store, spawn: Callable[[str], object]) -> tuple[int, dict]`.

Error semantics, a refinement of the spec's "unexpected exception" row:
- An exception raised by an agent is a deterministic bug, and retrying will not fix it. That step is recorded as `failed` with `unexpected_<Type>`.
- An exception raised by the store (Supabase unreachable) marks the run `failed` with `store_<Type>` on a best-effort basis and is then re-raised, so Modal retries it.
- On retry, `mark_running` resets the status and steps that already succeeded are skipped.

- [ ] **Step 1: Add fakes** (append to `engine/tests/fakes.py`)

```python
from orkeflow_engine.models import StepResult


class FakeStore:
    def __init__(self, lead=None, done=(), claimable=True, fail_on=None):
        self.lead, self.done, self.claimable, self.fail_on = lead, set(done), claimable, fail_on
        self.calls, self.run_status = [], None

    def _rec(self, name, *args):
        self.calls.append((name, *args))
        if self.fail_on == name:
            raise ConnectionError("db down")

    def claim_run(self, run_id):
        self._rec("claim_run", run_id)
        claimed, self.claimable = self.claimable, False
        return claimed

    def release_run(self, run_id):
        self._rec("release_run", run_id)

    def mark_running(self, run_id):
        self._rec("mark_running", run_id)

    def finish_run(self, run_id, status, error=None):
        self._rec("finish_run", run_id, status, error)
        self.run_status = (status, error)

    def load_lead(self, run_id):
        self._rec("load_lead", run_id)
        return self.lead

    def succeeded_agents(self, run_id):
        return set(self.done)

    def start_step(self, run_id, agent):
        self._rec("start_step", run_id, agent)

    def finish_step(self, run_id, agent, result):
        self._rec("finish_step", run_id, agent, result.status, result.error)

    def save_pages(self, run_id, pages):
        self._rec("save_pages", run_id, len(pages))


class StubAgent:
    def __init__(self, name, result=None, critical=False, raises=None):
        self.name, self.critical, self.raises = name, critical, raises
        self.result = result or StepResult("succeeded")
        self.ran = False

    def run(self, ctx):
        self.ran = True
        if self.raises:
            raise self.raises
        return self.result
```

- [ ] **Step 2: Write the failing pipeline tests** (`engine/tests/test_pipeline.py`)

```python
import pytest

from orkeflow_engine.models import Page, StepResult
from orkeflow_engine.pipeline import run
from tests.fakes import FakeStore, StubAgent, make_lead

RUN = "5582f9b4-6b82-442f-82b9-cb11425e9458"


def steps(store):
    return [c for c in store.calls if c[0] in ("start_step", "finish_step")]


def test_runs_agents_in_order_and_succeeds():
    store = FakeStore(lead=make_lead())
    assert run(RUN, store, [StubAgent("intake", critical=True), StubAgent("scout")]) == "succeeded"
    assert steps(store) == [
        ("start_step", RUN, "intake"), ("finish_step", RUN, "intake", "succeeded", None),
        ("start_step", RUN, "scout"), ("finish_step", RUN, "scout", "succeeded", None),
    ]
    assert store.run_status == ("succeeded", None)


def test_a_failed_critical_step_stops_the_run():
    store = FakeStore(lead=make_lead())
    scout = StubAgent("scout")
    status = run(RUN, store, [StubAgent("intake", StepResult("failed", error="invalid_lead"), critical=True), scout])
    assert status == "failed"
    assert not scout.ran
    assert store.run_status == ("failed", "intake_failed")


def test_a_failed_optional_step_does_not_fail_the_run():
    store = FakeStore(lead=make_lead())
    status = run(RUN, store, [StubAgent("intake", critical=True), StubAgent("scout", StepResult("failed", error="crawl_empty"))])
    assert status == "succeeded"
    assert ("finish_step", RUN, "scout", "failed", "crawl_empty") in store.calls


def test_a_retry_skips_steps_that_already_succeeded():
    store = FakeStore(lead=make_lead(), done={"intake"})
    intake = StubAgent("intake", critical=True)
    run(RUN, store, [intake, StubAgent("scout")])
    assert not intake.ran
    assert [c[2] for c in store.calls if c[0] == "start_step"] == ["scout"]
    assert ("mark_running", RUN) in store.calls


def test_an_agent_exception_is_recorded_as_a_failed_step():
    store = FakeStore(lead=make_lead())
    run(RUN, store, [StubAgent("intake", critical=True), StubAgent("scout", raises=ValueError("boom"))])
    assert ("finish_step", RUN, "scout", "failed", "unexpected_ValueError") in store.calls


def test_saves_pages_before_finishing_the_step():
    store = FakeStore(lead=make_lead())
    pages = [Page("https://ornek.com/", "Ana", "# x")]
    run(RUN, store, [StubAgent("scout", StepResult("succeeded", {"pages": 1}, pages=pages))])
    names = [c[0] for c in store.calls]
    assert names.index("save_pages") < names.index("finish_step")


def test_a_store_failure_marks_the_run_failed_and_reraises_for_a_modal_retry():
    store = FakeStore(lead=make_lead(), fail_on="start_step")
    with pytest.raises(ConnectionError):
        run(RUN, store, [StubAgent("intake", critical=True)])
    assert store.run_status == ("failed", "store_ConnectionError")


def test_a_missing_lead_fails_the_run():
    store = FakeStore(lead=None)
    assert run(RUN, store, [StubAgent("intake", critical=True)]) == "failed"
    assert store.run_status == ("failed", "lead_missing")


def test_logs_never_contain_lead_contents(capsys):
    lead = make_lead()
    run(RUN, FakeStore(lead=lead), [StubAgent("intake", critical=True), StubAgent("scout")])
    out = capsys.readouterr().out
    assert RUN in out
    for secret in (lead.email, lead.name, lead.site, lead.need):
        assert secret not in out
```

- [ ] **Step 3: Write the failing start tests** (`engine/tests/test_start.py`)

```python
import json

from orkeflow_engine.signing import sign
from orkeflow_engine.start import handle_start
from tests.fakes import FakeStore

RUN = "5582f9b4-6b82-442f-82b9-cb11425e9458"
SECRET = "test-secret"


def body(**overrides):
    return json.dumps({"type": "orkeflow.pipeline.start", "runId": RUN, **overrides}).encode()


def call(raw, store, spawned, signature=None):
    return handle_start(raw, signature or sign(raw, SECRET), SECRET, store, spawned.append)


def test_claims_and_spawns_a_queued_run():
    store, spawned = FakeStore(), []
    assert call(body(), store, spawned) == (202, {"ok": True, "started": True})
    assert spawned == [RUN]


def test_a_repeated_request_does_not_spawn_twice():
    store, spawned = FakeStore(), []
    call(body(), store, spawned)
    assert call(body(), store, spawned) == (200, {"ok": True, "started": False})
    assert spawned == [RUN]


def test_rejects_a_bad_signature_without_touching_the_run():
    store, spawned = FakeStore(), []
    status, _ = call(body(), store, spawned, signature="sha256=00")
    assert status == 401
    assert store.calls == [] and spawned == []


def test_rejects_oversized_bodies():
    raw = body(pad="x" * 5000)
    assert call(raw, FakeStore(), [])[0] == 413


def test_rejects_malformed_payloads():
    for raw in [b"not json", b"[]", body(type="other"), body(runId="nope"), body(runId=5)]:
        assert call(raw, FakeStore(), [])[0] == 400, raw


def test_puts_the_run_back_when_spawning_fails():
    store = FakeStore()

    def broken_spawn(run_id):
        raise RuntimeError("modal down")

    raw = body()
    assert handle_start(raw, sign(raw, SECRET), SECRET, store, broken_spawn) == (503, {"ok": False, "code": "spawn_failed"})
    assert ("release_run", RUN) in store.calls
```

- [ ] **Step 4: Run to see them fail**

Run: `cd engine && .venv/Scripts/python -m pytest tests/test_pipeline.py tests/test_start.py -v`
Expected: FAIL, the modules are missing.

- [ ] **Step 5: Implement `engine/orkeflow_engine/pipeline.py`**

```python
"""Runs the agents over one lead, in order, recording every step. Knows nothing about Modal."""

import json
from collections.abc import Sequence

from orkeflow_engine.agents.base import Agent
from orkeflow_engine.models import RunContext, StepResult


def log(event: str, **fields) -> None:
    """One JSON line per event. Fields are ids and outcome codes only, never lead contents."""
    print(json.dumps({"event": event, **fields}), flush=True)


def _best_effort(action) -> None:
    try:
        action()
    except Exception:  # the store is what failed; the caller re-raises the original error
        pass


def run(run_id: str, store, agents: Sequence[Agent]) -> str:
    """Returns the run's final status. Steps that already succeeded (a Modal retry) are skipped."""
    try:
        lead = store.load_lead(run_id)
        if lead is None:
            store.finish_run(run_id, "failed", "lead_missing")
            log("run_finished", run_id=run_id, status="failed", error="lead_missing")
            return "failed"
        store.mark_running(run_id)
        ctx = RunContext(run_id, lead)
        done = store.succeeded_agents(run_id)
        failed_critical = None
        for agent in agents:
            if agent.name in done:
                continue
            store.start_step(run_id, agent.name)
            try:
                result = agent.run(ctx)
            except Exception as error:  # an agent bug: retrying would only repeat it
                result = StepResult("failed", error=f"unexpected_{type(error).__name__}")
            if result.pages:
                store.save_pages(run_id, result.pages)
            store.finish_step(run_id, agent.name, result)
            log("step_finished", run_id=run_id, agent=agent.name, status=result.status, error=result.error)
            if result.status == "failed" and agent.critical:
                failed_critical = agent.name
                break
    except Exception as error:
        # The store failed (Supabase unreachable). Leave a trace, then let Modal retry the whole run.
        _best_effort(lambda: store.finish_run(run_id, "failed", f"store_{type(error).__name__}"))
        log("run_error", run_id=run_id, error=type(error).__name__)
        raise
    status, error = ("failed", f"{failed_critical}_failed") if failed_critical else ("succeeded", None)
    store.finish_run(run_id, status, error)
    log("run_finished", run_id=run_id, status=status, error=error)
    return status
```

- [ ] **Step 6: Implement `engine/orkeflow_engine/start.py`**

```python
"""The start request from the site: verify, claim the run once, hand it to the background worker."""

import json
import re
from collections.abc import Callable

from orkeflow_engine.pipeline import log
from orkeflow_engine.signing import verify

MAX_BODY = 4096
START_TYPE = "orkeflow.pipeline.start"
UUID_RE = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.IGNORECASE)


def handle_start(body: bytes, signature: str | None, secret: str, store, spawn: Callable[[str], object]) -> tuple[int, dict]:
    if len(body) > MAX_BODY:
        return 413, {"ok": False, "code": "too_large"}
    if not verify(body, signature, secret):
        return 401, {"ok": False, "code": "bad_signature"}
    try:
        payload = json.loads(body)
    except ValueError:
        return 400, {"ok": False, "code": "bad_json"}
    if not isinstance(payload, dict) or payload.get("type") != START_TYPE:
        return 400, {"ok": False, "code": "bad_request"}
    run_id = payload.get("runId")
    if not isinstance(run_id, str) or not UUID_RE.match(run_id):
        return 400, {"ok": False, "code": "bad_request"}
    if not store.claim_run(run_id):
        log("start_ignored", run_id=run_id)
        return 200, {"ok": True, "started": False}
    try:
        spawn(run_id)
    except Exception as error:
        store.release_run(run_id)
        log("start_spawn_failed", run_id=run_id, error=type(error).__name__)
        return 503, {"ok": False, "code": "spawn_failed"}
    log("run_started", run_id=run_id)
    return 202, {"ok": True, "started": True}
```

- [ ] **Step 7: Run to see them pass**

Run: `cd engine && .venv/Scripts/python -m pytest -v`
Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add engine/orkeflow_engine/pipeline.py engine/orkeflow_engine/start.py engine/tests/fakes.py engine/tests/test_pipeline.py engine/tests/test_start.py
git commit -m "feat(engine): run the agents in order and accept signed start requests

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 12: Modal app, secrets docs, end-to-end check

**Files:**
- Create: `engine/orkeflow_engine/app.py`, `engine/.env.example`, `engine/README.md`

**Interfaces:**
- Consumes: everything above.
- Produces: the Modal app `orkeflow-engine` with a web function `start` (POST) and a background function `run_pipeline(run_id: str) -> str`.

- [ ] **Step 1: Write `engine/orkeflow_engine/app.py`**

```python
"""Modal app: `start` (the signed web endpoint the site calls) and `run_pipeline` (the agents, in the background).

Dev:    modal serve -m orkeflow_engine.app
Deploy: modal deploy -m orkeflow_engine.app
"""

import os

import modal
from fastapi import Request
from fastapi.responses import JSONResponse

from orkeflow_engine.agents.intake import Intake
from orkeflow_engine.agents.scout import Scout
from orkeflow_engine.apify_crawler import ApifyCrawler
from orkeflow_engine.db import SupabaseStore
from orkeflow_engine.pipeline import run as run_agents
from orkeflow_engine.start import handle_start

app = modal.App("orkeflow-engine")
image = (
    modal.Image.debian_slim(python_version="3.12")
    .pip_install("fastapi[standard]>=0.115", "supabase>=2.10", "apify-client>=2.0")
    .add_local_python_source("orkeflow_engine")
)
secrets = [modal.Secret.from_name("orkeflow-engine")]


@app.function(image=image, secrets=secrets, retries=2, timeout=1800)
def run_pipeline(run_id: str) -> str:
    agents = [Intake(), Scout(ApifyCrawler(os.environ["APIFY_TOKEN"]))]
    return run_agents(run_id, SupabaseStore.from_env(), agents)


@app.function(image=image, secrets=secrets)
@modal.fastapi_endpoint(method="POST")
async def start(request: Request) -> JSONResponse:
    status, payload = handle_start(
        await request.body(),
        request.headers.get("x-orkeflow-signature"),
        os.environ["PIPELINE_WEBHOOK_SECRET"],
        SupabaseStore.from_env(),
        run_pipeline.spawn,
    )
    return JSONResponse(payload, status_code=status)
```

Run: `cd engine && .venv/Scripts/python -c "import orkeflow_engine.app"`
Expected: no error. A failure here is an import or API mismatch with the installed modal or fastapi; check `modal --version` and `modal.fastapi_endpoint` in the installed package before changing anything.

- [ ] **Step 2: Write `engine/.env.example`**

```
# Orkeflow motoru: Modal Secret "orkeflow-engine" içeriği. Bu dosya yalnızca belgedir; değerleri
# Modal'a şu komutla verin (gerçek değerleri commit etmeyin):
#   modal secret create orkeflow-engine SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... APIFY_TOKEN=... PIPELINE_WEBHOOK_SECRET=...

# Sitedeki NEXT_PUBLIC_SUPABASE_URL ile aynı proje.
SUPABASE_URL=
# Yalnızca motorda ve sitenin sunucusunda. RLS'i atlar.
SUPABASE_SERVICE_ROLE_KEY=
# Apify > Settings > API & Integrations. website-content-crawler çalıştırmaları bu hesaptan ücretlenir.
APIFY_TOKEN=
# Sitenin .env.local'ındaki PIPELINE_WEBHOOK_SECRET ile birebir aynı. Üretmek için: openssl rand -hex 32
PIPELINE_WEBHOOK_SECRET=
```

- [ ] **Step 3: Write `engine/README.md`**

````markdown
# Orkeflow motoru

Sitedeki proje formundan gelen her talep için ajanları sırayla çalıştırır: **Intake** (talebi yeniden doğrular) ve **Scout** (site varsa Apify ile tarar, yoksa proje açıklamasına geçer). Analyst ve Builder sonraki alt projelerde eklenecek. Sonuçlar Supabase'e yazılır ve `/panel/talepler` sayfasında görünür.

## Akış

`/api/lead` (LEAD_DELIVERY=pipeline) → `create_lead_run` → imzalı POST `{runId}` → `start` → `run_pipeline.spawn` → adımlar `pipeline_steps`'e yazılır.

## Kurulum

```bash
cd engine
python -m venv .venv
.venv/Scripts/python -m pip install -e ".[dev]"   # macOS/Linux: .venv/bin/python
.venv/Scripts/python -m pytest
```

Modal: `modal setup`, ardından `.env.example`'daki komutla `orkeflow-engine` secret'ını oluşturun.

## Çalıştırma

- Geliştirme: `modal serve -m orkeflow_engine.app`. Çıktıdaki `start` URL'sini sitenin `.env.local` dosyasına `PIPELINE_START_URL` olarak yazın.
- Üretim: `modal deploy -m orkeflow_engine.app`

Loglar yalnızca çalışma kimliği ve sonuç kodları içerir; form içeriği loglanmaz.
````

- [ ] **Step 4: Run every test suite**

Run: `cd engine && .venv/Scripts/python -m pytest -v && cd .. && npm test && npm run typecheck && npm run lint`
Expected: all green. Report the actual counts.

- [ ] **Step 5: Commit**

```bash
git add engine/orkeflow_engine/app.py engine/.env.example engine/README.md
git commit -m "feat(engine): modal app wiring with a signed start endpoint

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 6: End-to-end check (needs the user)**

Ask the user to run `! modal setup` if Modal is not authenticated, and to provide or confirm the secret values. Then:

1. `modal secret create orkeflow-engine ...` (with the user's values).
2. `cd engine && modal serve -m orkeflow_engine.app`, in the background, and note the `start` URL.
3. In `.env.local`, set `LEAD_DELIVERY=pipeline`, `PIPELINE_START_URL=<start URL>` and the same `PIPELINE_WEBHOOK_SECRET`. Then run `npm run dev`.
4. Submit the form twice: once with a real site and once with the site left empty.
5. Open `/panel/talepler` as team. Expected for the first lead: intake `Tamam`, scout `Tamam` and a page list. For the second lead: scout `Atlandı`. Both runs end `Tamamlandı`.
6. Stop `modal serve` and submit again. Expected: the form still shows success, the panel shows `Sırada`, and after `modal serve` is back, "Yeniden başlat" makes the run finish.

Report what happened at each step with evidence (panel screenshot or step rows). If a step was skipped, say so.

After Task 12, continue with Tasks 13–16 (added 2026-10-07 for the customer meeting). Do not stop for the sub-project check-in yet.

---

### Task 13: Terminal simulation

**Files:**
- Create: `engine/orkeflow_engine/simulate.py`
- Test: `engine/tests/test_simulate.py`

**Interfaces:**
- Consumes: `run` (Task 11), `Intake` (Task 8), `Scout` and `ApifyCrawler` (Task 9).
- Produces:
  - `python -m orkeflow_engine.simulate --name … [--email …] [--site …] --need … [--live]`. The exit code is 0 when the run succeeds.
  - `simulate(name, email, site, need, crawler, out=print) -> str`.
  - `MemoryStore` and `SampleCrawler`.

`MemoryStore` is a new in-package store that holds state. The call-recording `FakeStore` in `tests/fakes.py` stays as it is, because the two have different jobs.

- [ ] **Step 1: Write the failing tests** (`engine/tests/test_simulate.py`)

```python
from orkeflow_engine.simulate import SampleCrawler, main, simulate

NEED = "Teklif maillerini elle giriyorum"


def lines():
    out = []
    return out, out.append


def test_runs_intake_then_scout_over_a_site():
    out, write = lines()
    assert simulate("Test Kullanıcı", "test@orkeflow.test", "example.com", NEED, SampleCrawler(), write) == "succeeded"
    text = "\n".join(out)
    assert text.startswith("Simülasyon (Supabase/Modal yok)")
    assert text.index("intake") < text.index("scout")
    assert "taranan sayfa: 2" in text


def test_skips_the_crawl_without_a_site():
    out, write = lines()
    simulate("Test Kullanıcı", "test@orkeflow.test", "", NEED, SampleCrawler(), write)
    assert any(line.split()[:2] == ["scout", "skipped"] for line in map(str.strip, out))


def test_a_too_short_description_fails_at_intake():
    out, write = lines()
    assert simulate("Test Kullanıcı", "test@orkeflow.test", "example.com", "kısa", SampleCrawler(), write) == "failed"
    assert "intake_failed" in "\n".join(out)


def test_never_prints_the_email(capsys):
    assert main(["--name", "Test Kullanıcı", "--email", "gizli@orkeflow.test", "--site", "example.com", "--need", NEED]) == 0
    assert "gizli@orkeflow.test" not in capsys.readouterr().out


def test_live_mode_needs_an_apify_token(monkeypatch, capsys):
    monkeypatch.delenv("APIFY_TOKEN", raising=False)
    assert main(["--name", "T", "--site", "example.com", "--need", NEED, "--live"]) == 2
```

- [ ] **Step 2: Run to see it fail**

Run: `cd engine && .venv/Scripts/python -m pytest tests/test_simulate.py -v`
Expected: FAIL, `ModuleNotFoundError: orkeflow_engine.simulate`.

- [ ] **Step 3: Implement** (`engine/orkeflow_engine/simulate.py`)

```python
"""Runs the real agents over one made-up lead, in memory, and prints each step. No Supabase, no Modal.

    python -m orkeflow_engine.simulate --name "Test Kullanıcı" --site example.com --need "Teklif maillerini elle giriyorum"
    python -m orkeflow_engine.simulate ... --live    # Scout crawls through Apify (APIFY_TOKEN, costs credits)
"""

import argparse
import os
import sys
import time
import uuid

from orkeflow_engine.agents.intake import Intake
from orkeflow_engine.agents.scout import Scout
from orkeflow_engine.models import Lead, Page
from orkeflow_engine.pipeline import run


class MemoryStore:
    """The store interface of db.SupabaseStore, kept in a dict for one simulated run."""

    def __init__(self, lead: Lead):
        self.lead, self.steps, self.pages, self.status, self.error = lead, {}, [], "queued", None

    def load_lead(self, run_id):
        return self.lead

    def mark_running(self, run_id):
        self.status = "running"

    def succeeded_agents(self, run_id):
        return {agent for agent, step in self.steps.items() if step["status"] == "succeeded"}

    def start_step(self, run_id, agent):
        self.steps[agent] = {"status": "running", "started": time.monotonic(), "error": None}

    def finish_step(self, run_id, agent, result):
        step = self.steps[agent]
        step.update(status=result.status, error=result.error, seconds=time.monotonic() - step["started"])

    def save_pages(self, run_id, pages):
        self.pages = list(pages)

    def finish_run(self, run_id, status, error=None):
        self.status, self.error = status, error


class SampleCrawler:
    """Offline stand-in for Apify: two fixed pages for whatever site is given."""

    def crawl(self, url, max_pages):
        pages = [
            Page(url, "Ana sayfa", "# Ana sayfa\nTeklif formu ve iletişim bilgileri."),
            Page(url.rstrip("/") + "/iletisim", "İletişim", "# İletişim\nTeklif için e-posta gönderin."),
        ]
        return pages[:max_pages]


def _site(value: str) -> str:
    value = value.strip()
    if not value:
        return ""
    return value if "://" in value else f"https://{value}/"


def simulate(name, email, site, need, crawler, out=print) -> str:
    store = MemoryStore(Lead(str(uuid.uuid4()), name, email, _site(site), need))
    out("Simülasyon (Supabase/Modal yok): gerçek Intake ve Scout ajanları bellekte çalışıyor.")
    status = run(str(uuid.uuid4()), store, [Intake(), Scout(crawler)])
    for agent, step in store.steps.items():
        error = f"  hata: {step['error']}" if step["error"] else ""
        out(f"  {agent:<8} {step['status']:<10} {step['seconds']:.2f} sn{error}")
    if store.pages:
        out(f"  taranan sayfa: {len(store.pages)}")
    out(f"Sonuç: {status}" + (f" ({store.error})" if store.error else ""))
    return status


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Orkeflow ajanlarını bellekte, örnek bir taleple çalıştırır.")
    parser.add_argument("--name", required=True)
    parser.add_argument("--email", default="test@orkeflow.test")
    parser.add_argument("--site", default="")
    parser.add_argument("--need", required=True)
    parser.add_argument("--live", action="store_true", help="Scout gerçek Apify taraması yapar")
    args = parser.parse_args(argv)
    crawler = SampleCrawler()
    if args.live:
        token = os.environ.get("APIFY_TOKEN")
        if not token:
            print("--live için APIFY_TOKEN gerekli.", file=sys.stderr)
            return 2
        from orkeflow_engine.apify_crawler import ApifyCrawler

        crawler = ApifyCrawler(token)
    return 0 if simulate(args.name, args.email, args.site, args.need, crawler) == "succeeded" else 1


if __name__ == "__main__":
    sys.exit(main())
```

- [ ] **Step 4: Run tests, then the simulation itself**

Run: `cd engine && .venv/Scripts/python -m pytest -v && .venv/Scripts/python -m orkeflow_engine.simulate --name "Test Kullanıcı" --site example.com --need "Teklif maillerini elle giriyorum"`
Expected: all tests pass. The simulation prints the header, `intake succeeded`, `scout succeeded`, `taranan sayfa: 2` and `Sonuç: succeeded`. Paste this output to the user verbatim.

- [ ] **Step 5: Commit**

```bash
git add engine/orkeflow_engine/simulate.py engine/tests/test_simulate.py
git commit -m "feat(engine): simulate a lead run in the terminal without Supabase or Modal

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 14: End-to-end smoke script

**Files:**
- Create: `scripts/pipeline-smoke.mjs`
- Modify: `package.json` (scripts)

**Interfaces:**
- Consumes: `/api/lead` in pipeline mode (Task 3) and the tables (Task 1).
- Produces: `npm run smoke:pipeline -- [--url <base>] [--site <site>] [--prod] [--keep]`, with exit code 0 only when the run succeeds.

This is an operational script, verified by running it in Task 12 Step 6 style rather than by unit tests (same as `scripts/qa-flows.mjs`).

- [ ] **Step 1: Write the script**

```js
// End-to-end check of the lead pipeline: sends one real project request, then follows its run in
// Supabase until the agents finish. Proves form → signed start → Modal `start` → run_pipeline → Supabase.
//   npm run smoke:pipeline                                       (local: npm run dev + modal serve)
//   npm run smoke:pipeline -- --url https://<alan-adı> --prod    (live; .env must point at the live Supabase)
// The test lead is deleted at the end unless --keep is given. Exit code 0 only when the run succeeded.
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const option = (name, fallback) => {
  const index = argv.indexOf(`--${name}`);
  return index >= 0 && argv[index + 1] && !argv[index + 1].startsWith("--") ? argv[index + 1] : fallback;
};
const refuse = (message) => { console.error(`Smoke testi çalıştırılmadı: ${message}`); process.exit(1); };

const base = option("url", "http://localhost:3000").replace(/\/$/, "");
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: serviceKey } = process.env;
if (!url || !serviceKey) refuse("NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli.");
const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base);
if (!local && !flag("prod")) refuse(`${base} adresine gerçek bir talep gönderir. Eminseniz --prod ekleyin.`);

const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const submissionId = randomUUID();

const response = await fetch(`${base}/api/lead`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name: "Smoke Test",
    email: "smoke@orkeflow.test",
    site: option("site", "example.com"),
    need: "Teklif maillerini elle giriyorum (otomatik smoke testi).",
    submissionId,
    startedAt: Date.now() - 5000,
    website: "",
    source: "/smoke",
  }),
});
const body = await response.json().catch(() => ({}));
console.log(`form: HTTP ${response.status} ${body.ok ? `talep ${body.requestId}` : (body.code ?? "")}`);
if (!body.ok) process.exit(1);

const { data: lead } = await db.from("leads").select("id").eq("submission_id", submissionId).maybeSingle();
if (!lead) refuse("talep Supabase'de yok. Sunucuda LEAD_DELIVERY=pipeline ayarlı mı, aynı Supabase projesine mi bakıyoruz?");

let status = "queued";
const printed = new Map();
const deadline = Date.now() + 10 * 60_000;
while (Date.now() < deadline) {
  const { data: run } = await db
    .from("pipeline_runs")
    .select("id, status, error")
    .eq("lead_id", lead.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (run) {
    const { data: steps } = await db.from("pipeline_steps").select("agent, status, error").eq("run_id", run.id).order("started_at");
    for (const step of steps ?? []) {
      const line = `${step.agent} ${step.status}${step.error ? ` (${step.error})` : ""}`;
      if (printed.get(step.agent) !== line) { console.log(`  adım: ${line}`); printed.set(step.agent, line); }
    }
    if (run.status !== status || !printed.has("run")) {
      console.log(`çalışma: ${run.status}${run.error ? ` (${run.error})` : ""}`);
      printed.set("run", run.status);
      status = run.status;
    }
    if (status === "succeeded" || status === "failed") break;
  }
  await sleep(5000);
}

if (status === "queued") console.error("Motor çalışmayı hiç almadı: PIPELINE_START_URL ve modal serve/deploy'u kontrol edin.");
if (status === "running") console.error("10 dakikada bitmedi.");
if (!flag("keep")) await db.from("leads").delete().eq("id", lead.id);
process.exit(status === "succeeded" ? 0 : 1);
```

- [ ] **Step 2: Add the npm script** (in `package.json` `scripts`, after `qa:flows`)

```json
    "smoke:pipeline": "node --env-file-if-exists=.env.local scripts/pipeline-smoke.mjs",
```

- [ ] **Step 3: Check the refusals without touching anything**

Run: `node scripts/pipeline-smoke.mjs --url https://example.org`
Expected: exit 1. The message is either "NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli" or "--prod ekleyin". No request is sent.

- [ ] **Step 4: Run it locally (with the user, after Task 12 Step 6 setup)**

Run: `npm run smoke:pipeline` while `npm run dev` and `modal serve -m orkeflow_engine.app` are running.
Expected: `form: HTTP 201`, then `adım: intake succeeded`, `adım: scout succeeded` and `çalışma: succeeded`, with exit code 0. Paste the output to the user.

- [ ] **Step 5: Commit**

```bash
git add scripts/pipeline-smoke.mjs package.json
git commit -m "feat(pipeline): smoke script follows a real request through the engine

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`package.json` might carry uncommitted user changes. Apply the Task 1 Step 6 rule.

---

### Task 15: Overview dashboard (`/panel/ozet`)

**Files:**
- Create: `src/lib/pipeline/metrics.ts`, `src/app/(panel)/panel/ozet/page.tsx`
- Modify: `src/lib/auth/access.ts`, `tests/auth/access.test.ts`, `.env.example`, `src/app/components.css` (only if the bar chart needs a class)
- Test: `tests/pipeline/metrics.test.ts`, `tests/panel/overview-page.test.ts`

**Interfaces:**
- Consumes: `PipelineStatus` and `PIPELINE_STATUS_LABEL` (Task 4).
- Produces:
  - `summarize(leads: LeadWithRuns[], now: Date, manualMinutes: number, timeZone?: string): Overview`
  - `manualMinutes(): number`
  - `formatMinutes(total: number): string`

- [ ] **Step 0:** Load the `dataviz` skill before writing the chart and stat cards.

- [ ] **Step 1: Write the failing metric tests** (`tests/pipeline/metrics.test.ts`)

```ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatMinutes, manualMinutes, summarize, type LeadWithRuns } from "@/lib/pipeline/metrics";

// 2026-10-07 10:00 Istanbul (UTC+3).
const NOW = new Date("2026-10-07T07:00:00Z");
const lead = (id: string, created_at: string, runs: LeadWithRuns["pipeline_runs"] = []): LeadWithRuns =>
  ({ id, name: `Talep ${id}`, created_at, pipeline_runs: runs });
const done = (started: string, seconds: number) => ({
  status: "succeeded" as const, created_at: started, started_at: started,
  finished_at: new Date(Date.parse(started) + seconds * 1000).toISOString(),
});

afterEach(() => vi.unstubAllEnvs());

describe("summarize", () => {
  it("counts today by the Istanbul calendar day, not UTC", () => {
    const leads = [
      lead("a", "2026-10-06T21:30:00Z"), // 00:30 on the 7th in Istanbul: today
      lead("b", "2026-10-06T20:30:00Z"), // 23:30 on the 6th in Istanbul: yesterday
    ];
    const o = summarize(leads, NOW, 25);
    expect(o.today).toBe(1);
    expect(o.week).toBe(2);
    expect(o.days.map((d) => d.count)).toEqual([0, 0, 0, 0, 0, 1, 1]);
    expect(o.days.at(-1)!.date).toBe("2026-10-07");
  });

  it("counts saved time only for leads whose analysis finished", () => {
    const leads = [
      lead("a", "2026-10-07T06:00:00Z", [done("2026-10-07T06:00:05Z", 60)]),
      lead("b", "2026-10-07T06:10:00Z", [{ status: "failed", created_at: "2026-10-07T06:10:01Z", started_at: "2026-10-07T06:10:01Z", finished_at: "2026-10-07T06:10:30Z" }]),
      lead("c", "2026-10-07T06:20:00Z", [{ status: "running", created_at: "2026-10-07T06:20:01Z", started_at: "2026-10-07T06:20:01Z", finished_at: null }]),
    ];
    const o = summarize(leads, NOW, 25);
    expect(o.completed).toBe(1);
    expect(o.savedMinutes).toBe(25);
  });

  it("takes the median of measured agent time", () => {
    const leads = ["a", "b", "c"].map((id, i) =>
      lead(id, "2026-10-07T06:00:00Z", [done("2026-10-07T06:00:00Z", [30, 90, 600][i])]));
    expect(summarize(leads, NOW, 25).medianAgentSeconds).toBe(90);
  });

  it("lists the five newest leads with their latest run status", () => {
    const leads = Array.from({ length: 7 }, (_, i) =>
      lead(String(i), `2026-10-07T0${i}:00:00Z`, i === 6 ? [
        { status: "failed", created_at: "2026-10-07T06:00:01Z", started_at: null, finished_at: null },
        { status: "succeeded", created_at: "2026-10-07T06:30:00Z", started_at: null, finished_at: null },
      ] : []));
    const o = summarize(leads, NOW, 25);
    expect(o.recent.map((r) => r.id)).toEqual(["6", "5", "4", "3", "2"]);
    expect(o.recent[0].status).toBe("succeeded");
    expect(o.recent[1].status).toBeNull();
  });

  it("is all zeros without leads", () => {
    const o = summarize([], NOW, 25);
    expect([o.today, o.week, o.completed, o.savedMinutes, o.medianAgentSeconds]).toEqual([0, 0, 0, 0, null]);
    expect(o.days).toHaveLength(7);
  });
});

describe("manualMinutes", () => {
  it("defaults to 25 and ignores nonsense", () => {
    expect(manualMinutes()).toBe(25);
    vi.stubEnv("LEAD_MANUAL_MINUTES", "40");
    expect(manualMinutes()).toBe(40);
    vi.stubEnv("LEAD_MANUAL_MINUTES", "-3");
    expect(manualMinutes()).toBe(25);
    vi.stubEnv("LEAD_MANUAL_MINUTES", "abc");
    expect(manualMinutes()).toBe(25);
  });
});

describe("formatMinutes", () => {
  it("writes hours and minutes in Turkish", () => {
    expect(formatMinutes(0)).toBe("0 dk");
    expect(formatMinutes(25)).toBe("25 dk");
    expect(formatMinutes(150)).toBe("2 sa 30 dk");
    expect(formatMinutes(120)).toBe("2 sa");
  });
});
```

Run: `npx vitest run tests/pipeline/metrics.test.ts`
Expected: FAIL, the module cannot be resolved.

- [ ] **Step 2: Implement** (`src/lib/pipeline/metrics.ts`)

```ts
import type { PipelineStatus } from "@/lib/panel/labels";

export type RunRow = { status: PipelineStatus; created_at: string; started_at: string | null; finished_at: string | null };
export type LeadWithRuns = { id: string; name: string; created_at: string; pipeline_runs: RunRow[] };
export type Overview = {
  today: number;
  week: number;
  days: { date: string; count: number }[]; // oldest first, last entry is today
  completed: number;
  medianAgentSeconds: number | null;
  savedMinutes: number;
  manualMinutes: number;
  recent: { id: string; name: string; created_at: string; status: PipelineStatus | null }[];
};

const DAY_MS = 86_400_000;
const DEFAULT_MANUAL_MINUTES = 25;

/** Minutes of manual work one lead is assumed to cost without the agents (LEAD_MANUAL_MINUTES, server only). */
export function manualMinutes(): number {
  const value = Number(process.env.LEAD_MANUAL_MINUTES);
  return Number.isInteger(value) && value > 0 && value <= 600 ? value : DEFAULT_MANUAL_MINUTES;
}

export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours === 0) return `${minutes} dk`;
  return minutes === 0 ? `${hours} sa` : `${hours} sa ${minutes} dk`;
}

const dayKey = (value: string | Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));

const latestRun = (runs: RunRow[]) =>
  runs.reduce<RunRow | null>((best, run) => (!best || run.created_at > best.created_at ? run : best), null);

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

/** The overview numbers for the last seven calendar days in `timeZone`. Only measured or stated values: the
 *  saved time is completed analyses × the stated manual minutes, and the page says so next to the number. */
export function summarize(leads: LeadWithRuns[], now: Date, minutesPerLead: number, timeZone = "Europe/Istanbul"): Overview {
  const days = Array.from({ length: 7 }, (_, i) => ({ date: dayKey(new Date(now.getTime() - (6 - i) * DAY_MS), timeZone), count: 0 }));
  const index = new Map(days.map((d, i) => [d.date, i]));
  for (const lead of leads) {
    const i = index.get(dayKey(lead.created_at, timeZone));
    if (i !== undefined) days[i].count += 1;
  }
  const succeeded = leads.flatMap((l) => l.pipeline_runs.filter((r) => r.status === "succeeded"));
  const completed = leads.filter((l) => l.pipeline_runs.some((r) => r.status === "succeeded")).length;
  const durations = succeeded
    .filter((r) => r.started_at && r.finished_at)
    .map((r) => Math.round((Date.parse(r.finished_at!) - Date.parse(r.started_at!)) / 1000));
  const recent = [...leads]
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, 5)
    .map((l) => ({ id: l.id, name: l.name, created_at: l.created_at, status: latestRun(l.pipeline_runs)?.status ?? null }));

  return {
    today: days[6].count,
    week: days.reduce((sum, d) => sum + d.count, 0),
    days,
    completed,
    medianAgentSeconds: median(durations),
    savedMinutes: completed * minutesPerLead,
    manualMinutes: minutesPerLead,
    recent,
  };
}
```

Run: `npx vitest run tests/pipeline/metrics.test.ts`
Expected: PASS.

- [ ] **Step 3: Write the failing page test** (`tests/panel/overview-page.test.ts`). Use the same mock setup as `tests/panel/lead-pages.test.ts` (Task 6). The builder must also accept `gte`.

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const s = vi.hoisted(() => ({
  rows: {} as Record<string, unknown[]>,
  filters: [] as unknown[][],
  requireRole: vi.fn(async () => ({ id: "u1", role: "team" })),
}));
vi.mock("@/lib/auth/dal", () => ({ requireRole: s.requireRole }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: (table: string) => {
      const builder: Record<string, unknown> = {
        select: () => builder,
        order: () => builder,
        gte: (...args: unknown[]) => { s.filters.push([table, "gte", ...args]); return builder; },
        then: (resolve: (v: unknown) => void) => resolve({ data: s.rows[table] ?? [], error: null }),
      };
      return builder;
    },
  }),
}));

import OverviewPage from "@/app/(panel)/panel/ozet/page";

beforeEach(() => {
  s.rows = {};
  s.filters = [];
  vi.stubEnv("LEAD_MANUAL_MINUTES", "30");
  vi.useFakeTimers({ now: new Date("2026-10-07T07:00:00Z"), toFake: ["Date"] });
});

describe("Özet", () => {
  it("is staff only and reads the last seven days", async () => {
    await OverviewPage();
    expect(s.requireRole).toHaveBeenCalledWith(["owner", "team"], "/panel/ozet");
    expect(s.filters[0][0]).toBe("leads");
    expect(s.filters[0][2]).toBe("created_at");
  });

  it("shows today's leads, completed analyses and the saved time with its assumption", async () => {
    s.rows.leads = [
      { id: "3582f9b4-6b82-442f-82b9-cb11425e9458", name: "Ayşe Yılmaz", created_at: "2026-10-07T06:00:00Z",
        pipeline_runs: [{ status: "succeeded", created_at: "2026-10-07T06:00:01Z", started_at: "2026-10-07T06:00:01Z", finished_at: "2026-10-07T06:01:31Z" }] },
      { id: "4482f9b4-6b82-442f-82b9-cb11425e9458", name: "Mehmet Kaya", created_at: "2026-10-07T06:30:00Z", pipeline_runs: [] },
    ];
    const html = renderToStaticMarkup(await OverviewPage());
    expect(html).toContain("Bugün gelen talep");
    expect(html).toMatch(/Bugün gelen talep[\s\S]*?>2</);
    expect(html).toContain("30 dk");
    expect(html).toContain("Varsayım: talep başına 30 dk elle inceleme");
    expect(html).toContain("1 dk 30 sn");
    expect(html).toContain('href="/panel/talepler/3582f9b4-6b82-442f-82b9-cb11425e9458"');
  });

  it("says so when there are no leads", async () => {
    const html = renderToStaticMarkup(await OverviewPage());
    expect(html).toContain("Henüz talep yok");
  });
});
```

Run: `npx vitest run tests/panel/overview-page.test.ts`. Expected: FAIL.

- [ ] **Step 4: Implement the page** (`src/app/(panel)/panel/ozet/page.tsx`)

```tsx
import Link from "next/link";
import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PIPELINE_STATUS_LABEL } from "@/lib/panel/labels";
import { formatMinutes, manualMinutes, summarize } from "@/lib/pipeline/metrics";

export const metadata = { title: "Özet" };

const TIME_ZONE = "Europe/Istanbul";
const dayLabel = new Intl.DateTimeFormat("tr-TR", { weekday: "short", day: "numeric", timeZone: "UTC" });
const dateTime = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: TIME_ZONE });
const duration = (seconds: number) => `${Math.floor(seconds / 60)} dk ${seconds % 60} sn`;

// The numbers shown to a prospect in a meeting: what came in, what the agents finished, and the time
// that would otherwise go into reading each request by hand, with that assumption written underneath.
export default async function OverviewPage() {
  await requireRole(INTERNAL_ROLES, "/panel/ozet");
  const now = new Date();
  const since = new Date(now.getTime() - 8 * 86_400_000).toISOString(); // one spare day for the time zone edge
  const supabase = await createSupabaseServerClient();
  const { data: leads } = await supabase
    .from("leads")
    .select("id, name, created_at, pipeline_runs(status, created_at, started_at, finished_at)")
    .gte("created_at", since)
    .order("created_at", { ascending: false });
  const o = summarize(leads ?? [], now, manualMinutes(), TIME_ZONE);
  const peak = Math.max(1, ...o.days.map((d) => d.count));

  const cards = [
    { label: "Bugün gelen talep", value: String(o.today), note: `Son 7 gün: ${o.week}` },
    { label: "Tamamlanan analiz", value: String(o.completed), note: "Ajan çalışması başarıyla biten talepler, son 7 gün" },
    { label: "Ajan süresi (medyan)", value: o.medianAgentSeconds === null ? "—" : duration(o.medianAgentSeconds), note: "Ölçülen: formdan analizin bitişine" },
    { label: "Tahmini kazanılan süre", value: formatMinutes(o.savedMinutes), note: `Varsayım: talep başına ${o.manualMinutes} dk elle inceleme` },
  ];

  return (
    <div className="grid gap-12">
      <section aria-labelledby="ozet-baslik">
        <h1 id="ozet-baslik" className="t-h2">Özet</h1>
        <p className="mt-2 text-mute">Son 7 gün, İstanbul saatiyle. Rakamlar sitedeki proje formundan gelen gerçek taleplerdir.</p>
        <dl className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <div key={card.label} className="grid gap-1 border-t border-rule pt-4">
              <dt className="text-mute">{card.label}</dt>
              <dd className="t-h2 text-ink">{card.value}</dd>
              <dd className="text-sm text-mute">{card.note}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="gunluk-baslik">
        <h2 id="gunluk-baslik" className="t-h3">Günlük talepler</h2>
        <ol className="mt-4 grid gap-2">
          {o.days.map((day) => (
            <li key={day.date} className="grid grid-cols-[5rem_1fr_2rem] items-center gap-3">
              <span className="text-mute">{dayLabel.format(new Date(`${day.date}T12:00:00Z`))}</span>
              <span className="h-3 rounded-sm bg-cyan" style={{ width: `${(day.count / peak) * 100}%`, minWidth: day.count ? "0.25rem" : 0 }} aria-hidden="true" />
              <span className="text-right text-ink">{day.count}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="son-talepler-baslik">
        <h2 id="son-talepler-baslik" className="t-h3">Son talepler</h2>
        {o.recent.length > 0 ? (
          <ul className="mt-4 grid gap-3">
            {o.recent.map((lead) => (
              <li key={lead.id}>
                <Link href={`/panel/talepler/${lead.id}`} className="text-ink underline decoration-rule underline-offset-4 hover:text-cyan">{lead.name}</Link>
                <span className="text-mute">
                  {" · "}{dateTime.format(new Date(lead.created_at))}{" · "}{lead.status ? PIPELINE_STATUS_LABEL[lead.status] : "Çalışma yok"}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-mute">Henüz talep yok.</p>
        )}
      </section>
    </div>
  );
}
```

Adjust the colours and classes after the `dataviz` skill and `src/app/components.css` review. The values, labels and the assumption line stay as they are.

- [ ] **Step 5: Nav and env**

In `access.ts` add `const OVERVIEW: NavItem = { href: "/panel/ozet", label: "Özet" };` and put it first for owner and team. Change `access.test.ts` so both expected lists start with `"/panel/ozet"`. In `.env.example`, append under the pipeline block:

```
# Panel /panel/ozet: talep başına elle inceleme süresi varsayımı (dakika). "Tahmini kazanılan süre"
# = tamamlanan analiz × bu değer; sayfada varsayım olarak yazılır. Varsayılan 25.
LEAD_MANUAL_MINUTES=25
```

- [ ] **Step 6: Run everything**

Run: `npm test && npm run typecheck && npm run lint`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/lib/pipeline/metrics.ts "src/app/(panel)/panel/ozet/page.tsx" tests/pipeline/metrics.test.ts tests/panel/overview-page.test.ts src/lib/auth/access.ts tests/auth/access.test.ts .env.example
git commit -m "feat(panel): overview of today's leads, finished analyses and estimated time saved

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 16: Go-live guide

**Files:**
- Modify: `README.md` (new section "Canlıya alma: talep pipeline'ı", placed right before "Yayın kontrol listesi")

- [ ] **Step 1: Write the section**

````markdown
## Canlıya alma: talep pipeline'ı

Sıra önemli: önce veritabanı, sonra motor (Modal), sonra site (Vercel). Her komut proje kökünden çalıştırılır, aksi yazmıyorsa.

**1. Supabase**
```bash
npx supabase login
npx supabase link --project-ref <üretim-ref>
npm run db:push          # pipeline tabloları ve create_lead_run; üretimde db:seed ÇALIŞTIRMAYIN
```

**2. Modal (motor)**
```bash
cd engine
python -m venv .venv && .venv/Scripts/python -m pip install -e ".[dev]"
.venv/Scripts/python -m pytest                  # yeşil olmalı
.venv/Scripts/modal setup                       # tarayıcıda Modal hesabına giriş
.venv/Scripts/modal secret create orkeflow-engine SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<...> APIFY_TOKEN=<...> PIPELINE_WEBHOOK_SECRET=<openssl rand -hex 32>
.venv/Scripts/modal deploy -m orkeflow_engine.app   # çıktıdaki "start" URL'sini not edin
cd ..
```

**3. Vercel (site ve panel)**
```bash
npm i -g vercel
vercel login
vercel link
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add LEAD_DELIVERY production          # değer: pipeline
vercel env add PIPELINE_START_URL production     # Modal "start" URL'si
vercel env add PIPELINE_WEBHOOK_SECRET production   # Modal secret'taki ile birebir aynı
vercel env add LEAD_MANUAL_MINUTES production    # örn. 25
vercel env add NEXT_PUBLIC_SITE_URL production   # https://<alan-adı>
vercel env add NEXT_PUBLIC_SITE_ENV production   # değer: production
vercel deploy --prod
```

**4. Supabase Auth:** Authentication → URL Configuration'da Site URL'yi `https://<alan-adı>` yapın, Redirect URLs'e `https://<alan-adı>/auth/confirm` ekleyin (bkz. Yayından önce tamamlanacaklar).

**5. Doğrulama:** `.env.local` üretim Supabase'ine bakarken:
```bash
npm run smoke:pipeline -- --url https://<alan-adı> --prod   # 0 ile bitmeli: intake ve scout succeeded
```
Ardından `/panel/ozet` ve `/panel/talepler` sayfalarını açın.

**6. Geri alma**
- Site: `vercel rollback`
- Yalnızca motoru durdurmak: `engine/.venv/Scripts/modal app stop orkeflow-engine`. Form talepleri yine kaydedilir ve panelde "Sırada" bekler. Motor dönünce "Yeniden başlat".
- Pipeline'ı tamamen kapatmak: Vercel'de `LEAD_DELIVERY`'yi `resend` ya da `webhook` yapıp `vercel deploy --prod`.

**Henüz yapılmayanlar:** Composio mail bağlantısı, toplantı planlama (Google Takvim + Meet, spec hazır), Analyst ve Builder ajanları. Bunlar canlıda yok. Toplantıda çalışıyor gibi gösterilmemeli.
````

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: go-live steps for the lead pipeline on Supabase, Modal and Vercel

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`README.md` has uncommitted user changes. Apply the Task 1 Step 6 rule.

**Check-in with the user:** Tasks 1–16 are finished. Report the test counts, the simulation output and the smoke result. Then ask whether to write the meeting booking plan next.
