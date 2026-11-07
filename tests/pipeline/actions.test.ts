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
