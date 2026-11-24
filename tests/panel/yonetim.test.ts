import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

type Result = { data?: unknown; count?: number | null; error?: unknown };
type Query = { table: string; calls: [string, ...unknown[]][] };

const state = vi.hoisted(() => {
  const s = {
    user: { id: "o1", email: "o@x.test", fullName: "O", role: "owner", orgId: null as string | null },
    deny: null as null | string,
    queries: [] as Query[],
    // Decides each query's answer from its table and recorded calls.
    answer: (() => ({ data: [], count: 0, error: null })) as (q: Query) => Result,
    requireRole: null as unknown as ReturnType<typeof vi.fn>,
    createClient: null as unknown as ReturnType<typeof vi.fn>,
    heartbeat: new Date().toISOString() as string | null,
    rpcAnswer: ((_n: string) => ({ data: [], error: null })) as (n: string) => Result,
  };
  s.requireRole = vi.fn(async () => {
    if (s.deny) throw new Error(s.deny);
    return s.user;
  });
  // A chainable, awaitable stand-in for the Supabase query builder that records every call.
  const builder = (q: Query) => {
    const b: Record<string, unknown> = {};
    for (const name of ["select", "eq", "gte", "lte", "order", "limit", "range", "maybeSingle", "is"]) {
      b[name] = (...args: unknown[]) => { q.calls.push([name, ...args]); return b; };
    }
    b.then = (resolve: (r: Result) => unknown, reject: (e: unknown) => unknown) =>
      Promise.resolve(s.answer(q)).then(resolve, reject);
    return b;
  };
  s.createClient = vi.fn(async () => ({
    from: (table: string) => {
      const q: Query = { table, calls: [] };
      s.queries.push(q);
      return builder(q);
    },
    rpc: async (name: string) => s.rpcAnswer(name),
  }));
  return s;
});

vi.mock("@/lib/auth/dal", () => ({ requireRole: state.requireRole, requireUser: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: state.createClient }));
vi.mock("@/lib/blog/posts", () => ({
  posts: [
    { slug: "yeni-yazi", title: "Yeni yazı", topic: "otomasyon", publishedAt: "2026-11-20", cover: "/media/blog/yeni-yazi.jpg" },
    { slug: "eski-yazi", title: "Eski yazı", topic: "yapay-zeka", publishedAt: "2026-10-01" },
  ],
}));

import AdminPage, { metadata } from "@/app/(panel)/panel/yonetim/page";
import AdminLeadsPage from "@/app/(panel)/panel/yonetim/talepler/page";
import { panelNavFor } from "@/lib/auth/access";
import { parseLeadFilters, filterQuery } from "@/lib/panel/yonetim";

const has = (q: Query, name: string, ...args: unknown[]) =>
  q.calls.some(([n, ...a]) => n === name && JSON.stringify(a) === JSON.stringify(args));

const LEADS = [
  {
    id: "l1", name: "Ayşe Yılmaz", email: "ayse@ornek.com", phone: "+90 532 000 00 00", site: "https://ornek.com/",
    service: "", need: "Sipariş toplama işi elle yürüyor.", source_page: "/", created_at: "2026-11-21T09:00:00Z",
    pipeline_runs: [{ status: "queued", created_at: "2026-11-21T09:00:01Z" }, { status: "succeeded", created_at: "2026-11-21T10:00:00Z" }],
  },
  {
    id: "l2", name: "Mehmet Demir", email: "mehmet@ornek.com", phone: null, site: "", service: "", need: "Teklif",
    source_page: null, created_at: "2026-11-20T09:00:00Z", pipeline_runs: [],
  },
];

function overviewAnswers(q: Query): Result {
  if (q.table === "merkez_nabiz") return { data: { zaman: state.heartbeat, butce_usd: 20 }, error: null };
  if (q.table === "onaylar") return { count: 4, data: null, error: null };
  if (q.table === "ajan_isleri" && q.calls.some(([n, , v]) => n === "eq" && v === "hata")) return { count: 1, data: null, error: null };
  if (q.table === "ajan_isleri") return { data: { sonuc: { metin: "Orkeflow sabah özeti, 24 Kasım 2026\n\nDün gelen talep: 2" }, finished_at: "2026-11-24T04:30:05Z" }, error: null };
  if (q.table === "profiles") return { data: [{ role: "owner" }, { role: "team" }, { role: "team" }, { role: "client" }], error: null };
  if (q.table === "pipeline_runs") {
    const status = q.calls.find(([n]) => n === "eq")?.[2];
    return { count: { queued: 1, running: 0, succeeded: 5, failed: 2 }[status as string] ?? null, data: null, error: null };
  }
  if (has(q, "limit", 10)) return { data: LEADS, error: null };
  if (q.calls.some(([n]) => n === "gte")) {
    const since = Date.parse(q.calls.find(([n]) => n === "gte")![2] as string);
    return { count: Date.now() - since < 8 * 86_400_000 ? 3 : 9, data: null, error: null };
  }
  return { count: 42, data: null, error: null };
}

describe("/panel/yonetim", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.deny = null;
    state.queries = [];
    state.answer = overviewAnswers;
    state.heartbeat = new Date().toISOString();
    state.rpcAnswer = () => ({ data: [], error: null });
  });

  it("checks the owner role first, before the database is touched", async () => {
    await AdminPage();
    expect(state.requireRole).toHaveBeenCalledWith(["owner"], "/panel/yonetim");
    expect(state.requireRole.mock.invocationCallOrder[0]).toBeLessThan(state.createClient.mock.invocationCallOrder[0]);
  });

  it("stops at the role check for team, clients and anonymous visitors", async () => {
    state.deny = "NOT_FOUND";
    await expect(AdminPage()).rejects.toThrow("NOT_FOUND");
    expect(state.createClient).not.toHaveBeenCalled();
  });

  it("shows the counts it read, per status and per role", async () => {
    const html = renderToStaticMarkup(await AdminPage());
    for (const [label, value] of [
      ["Toplam talep", "42"], ["Son 7 gün", "3"], ["Son 30 gün", "9"], ["Yayındaki yazı", "2"],
      ["Sırada", "1"], ["Çalışıyor", "0"], ["Tamamlandı", "5"], ["Başarısız", "2"],
      ["Ajans sahibi", "1"], ["Ekip", "2"], ["Müşteri", "1"],
    ]) expect(html).toMatch(new RegExp(`<dt[^>]*>${label}</dt><dd[^>]*>${value}</dd>`));
  });

  it("lists the ten newest requests with phone, or says there is none", async () => {
    const html = renderToStaticMarkup(await AdminPage());
    const recent = state.queries.find((q) => q.table === "leads" && has(q, "limit", 10))!;
    expect(has(recent, "order", "created_at", { ascending: false })).toBe(true);
    expect(html).toContain("+90 532 000 00 00");
    expect(html).toMatch(/Mehmet Demir[\s\S]*?<span class="text-mute">Yok<\/span>/);
    // The latest run decides the status shown.
    expect(html).toContain("Tamamlandı");
    expect(html).toContain('href="/panel/talepler/l1"');
    expect(html).toContain('href="/panel/yonetim/talepler"');
  });

  it("lists published blog posts and the draft note", async () => {
    const html = renderToStaticMarkup(await AdminPage());
    expect(html).toContain('href="/blog/yeni-yazi"');
    expect(html).toContain("Taslaklar Telegram onayıyla yayına çıkar.");
    expect(html).toContain("Son yayın:");
  });

  it("says a count could not be read instead of showing zero", async () => {
    state.answer = (q) => (q.table === "profiles" ? { data: null, error: { message: "x" } } : { data: null, count: null, error: { message: "x" } });
    const html = renderToStaticMarkup(await AdminPage());
    expect(html).toContain("Okunamadı");
    expect(html).toContain("Talepler okunamadı.");
    expect(html).not.toMatch(/<dt[^>]*>Toplam talep<\/dt><dd[^>]*>0</);
  });

  it("titles the page", () => expect(metadata).toEqual({ title: "Yönetim" }));
});

describe("/panel/yonetim agent center", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.deny = null;
    state.queries = [];
    state.answer = overviewAnswers;
    state.heartbeat = new Date().toISOString();
    state.rpcAnswer = () => ({ data: [{ ajan: "hafiza", kalem: "yapay_zeka", toplam: 5 }, { ajan: "x", kalem: "arama", toplam: 9 }], error: null });
  });

  it("shows the center as running, pending approvals, errors and AI spend", async () => {
    const html = renderToStaticMarkup(await AdminPage());
    for (const [label, value] of [["Merkez", "Çalışıyor"], ["Onay bekleyen", "4"], ["Son 24 saatte hata", "1"], ["Bu ay yapay zeka", "5,00 $ / 20 $"]])
      expect(html).toMatch(new RegExp(`<dt[^>]*>${label}</dt><dd[^>]*>${value.replace(/\$/g, "\\$")}</dd>`));
    expect(html).toContain("Dün gelen talep: 2");
  });

  it("has no customer list card, link or mail query", async () => {
    const html = renderToStaticMarkup(await AdminPage());
    expect(html).not.toContain("Müşteri Listesi");
    expect(html).not.toContain("mail taslağı");
    expect(html).not.toContain("/panel/yonetim/musteri-listesi");
    expect(state.queries.some((q) => q.table === "outbound_mails")).toBe(false);
  });

  it("says the center is not answering after two minutes without a heartbeat", async () => {
    state.heartbeat = new Date(Date.now() - 3 * 60_000).toISOString();
    expect(renderToStaticMarkup(await AdminPage())).toMatch(/<dt[^>]*>Merkez<\/dt><dd[^>]*>Yanıt vermiyor<\/dd>/);
  });

  it("warns at 80 % of the budget", async () => {
    state.rpcAnswer = () => ({ data: [{ ajan: "hafiza", kalem: "yapay_zeka", toplam: 16 }], error: null });
    expect(renderToStaticMarkup(await AdminPage())).toContain("Yapay zeka bütçesinin %80");
  });

  it("shows Okunamadı when the spend cannot be read", async () => {
    state.rpcAnswer = () => ({ data: null, error: { message: "x" } });
    expect(renderToStaticMarkup(await AdminPage())).toMatch(/<dt[^>]*>Bu ay yapay zeka<\/dt><dd[^>]*>Okunamadı<\/dd>/);
  });
});

describe("/panel/yonetim/talepler", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.deny = null;
    state.queries = [];
    state.answer = () => ({ data: LEADS, count: 120, error: null });
  });

  const render = async (params: Record<string, string> = {}) =>
    renderToStaticMarkup(await AdminLeadsPage({ searchParams: Promise.resolve(params), params: Promise.resolve({}) }));

  it("is owner-only and checks before querying", async () => {
    state.deny = "NOT_FOUND";
    await expect(render()).rejects.toThrow("NOT_FOUND");
    expect(state.requireRole).toHaveBeenCalledWith(["owner"], "/panel/yonetim/talepler");
    expect(state.createClient).not.toHaveBeenCalled();
  });

  it("shows every column, phone or its absence", async () => {
    const html = await render();
    expect(html).toContain("+90 532 000 00 00");
    expect(html).toContain("https://ornek.com/");
    expect(html).toContain("Sipariş toplama işi elle yürüyor.");
    expect(html).toContain("Genel form");
    expect(html).toContain("120 talep");
  });

  it("applies the day range in Istanbul time, the service and the page", async () => {
    const html = await render({ bas: "2026-11-01", bit: "2026-11-21", hizmet: "genel", sayfa: "2" });
    const [q] = state.queries;
    expect(has(q, "gte", "created_at", "2026-11-01T00:00:00+03:00")).toBe(true);
    expect(has(q, "lte", "created_at", "2026-11-21T23:59:59.999+03:00")).toBe(true);
    expect(has(q, "eq", "service", "")).toBe(true);
    expect(has(q, "range", 50, 99)).toBe(true);
    expect(html).toContain("Sayfa 2 / 3");
    expect(html).toContain("(filtreli)");
  });

  it("ignores malformed filters", async () => {
    await render({ bas: "2026-13-40", hizmet: "<script>", sayfa: "-3" });
    const [q] = state.queries;
    expect(q.calls.some(([n]) => n === "gte" || n === "eq")).toBe(false);
    expect(has(q, "range", 0, 49)).toBe(true);
  });

  it("says when nothing matches", async () => {
    state.answer = () => ({ data: [], count: 0, error: null });
    expect(await render({ hizmet: "genel" })).toContain("Bu filtreye uyan talep yok.");
  });
});

describe("filter helpers", () => {
  it("round-trips a filter state through the query string", () => {
    const f = parseLeadFilters({ bas: "2026-11-01", hizmet: "genel", sayfa: "3" });
    expect(f).toEqual({ from: "2026-11-01", to: "", service: "genel", page: 3 });
    expect(filterQuery(f, 1)).toBe("?bas=2026-11-01&hizmet=genel");
  });
});

describe("panel nav", () => {
  it("gives Yönetim to the owner only", () => {
    expect(panelNavFor("owner").map((i) => i.href)).toContain("/panel/yonetim");
    expect(panelNavFor("team").map((i) => i.href)).not.toContain("/panel/yonetim");
    expect(panelNavFor("client").map((i) => i.href)).not.toContain("/panel/yonetim");
  });
});
