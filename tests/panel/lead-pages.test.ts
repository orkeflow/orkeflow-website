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

  it("offers to start when the lead has no run and the engine is configured", async () => {
    vi.stubEnv("PIPELINE_START_URL", "https://engine.example/start");
    vi.stubEnv("PIPELINE_WEBHOOK_SECRET", "secret");
    s.single.leads = LEAD;
    const html = renderToStaticMarkup(await detail(ID));
    vi.unstubAllEnvs();
    expect(html).toContain("Çalışma yok");
    expect(html).toContain("Başlat");
  });

  it("hides the agent section when there is no engine and no run, and shows the phone", async () => {
    s.single.leads = { ...LEAD, phone: "+90 532 000 00 00" };
    const html = renderToStaticMarkup(await detail(ID));
    expect(html).not.toContain("Ajan çalışması");
    expect(html).not.toContain("Başlat");
    expect(html).toContain("+90 532 000 00 00");
  });

  it("leads the owner back to Talepler, as everyone else", async () => {
    s.requireRole.mockResolvedValueOnce({ id: "o1", role: "owner" });
    s.single.leads = LEAD;
    const html = renderToStaticMarkup(await detail(ID));
    expect(html).toContain('href="/panel/talepler"');
    expect(html).not.toContain("/panel/yonetim");
  });
});
