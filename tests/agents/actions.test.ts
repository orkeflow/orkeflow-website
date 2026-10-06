import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A small stand-in for the Supabase query builder: every call is recorded per table, and each
// table answers with whatever the test put in `s.answers[table]`.
const s = vi.hoisted(() => ({
  user: null as null | { id: string; role: string },
  answers: {} as Record<string, { data?: unknown; error?: { code?: string; message?: string } | null }>,
  calls: [] as Array<{ table: string; op: string; args: unknown[] }>,
  serverCreated: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/dal", () => ({ userWithRole: vi.fn(async () => s.user) }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => {
    s.serverCreated();
    return {
      from: (table: string) => {
        const builder: Record<string, unknown> = {};
        for (const op of ["select", "insert", "update", "delete", "eq", "like", "single", "maybeSingle"]) {
          builder[op] = (...args: unknown[]) => {
            s.calls.push({ table, op, args });
            return builder;
          };
        }
        builder.then = (resolve: (v: unknown) => void) => resolve({ data: null, error: null, ...s.answers[table] });
        return builder;
      },
    };
  },
}));

import { addSkill, createAgent, learnSkill } from "@/lib/agents/actions";

const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const STAFF = { id: "00000000-0000-4000-8000-000000000001", role: "team" };
const AGENT = "3582f9b4-6b82-442f-82b9-cb11425e9458";
const SKILL = "5582f9b4-6b82-442f-82b9-cb11425e9458";
const calls = (table: string, op: string) => s.calls.filter((c) => c.table === table && c.op === op).map((c) => c.args);

vi.spyOn(console, "error").mockImplementation(() => {});

beforeEach(() => {
  s.user = STAFF;
  s.answers = {};
  s.calls = [];
  s.serverCreated.mockClear();
});
afterEach(() => vi.unstubAllGlobals());

describe.each([
  ["createAgent", () => createAgent({}, fd({ name: "Nova" }))],
  ["addSkill", () => addSkill({}, fd({ agentId: AGENT, name: "X", sourceUrl: "https://github.com/o/r" }))],
  ["learnSkill", () => learnSkill({}, fd({ skillId: SKILL }))],
])("%s", (_name, run) => {
  it("refuses anyone who is not staff before touching the database", async () => {
    s.user = null;
    expect(await run()).toEqual({ error: "Bu işlem için yetkiniz yok." });
    expect(s.serverCreated).not.toHaveBeenCalled();
  });
});

describe("createAgent", () => {
  it("seats the agent at the first free desk with a unique mascot key", async () => {
    s.answers.agents = { data: [{ desk_slot: 0, mascot_key: "nova" }, { desk_slot: 2, mascot_key: "atlas" }] };
    const result = await createAgent({}, fd({ name: "Nova", title: "Araştırma" }));
    expect(calls("agents", "insert")[0][0]).toEqual({ name: "Nova", title: "Araştırma", mascot_key: "nova-2", desk_slot: 1, status: "idle" });
    expect(result).toEqual({ notice: "Nova 2. masaya oturdu." });
    expect(calls("activity_log", "insert")[0][0]).toMatchObject({ actor_id: STAFF.id, action: "agent_created" });
  });

  it("says so when every desk is taken", async () => {
    s.answers.agents = { data: Array.from({ length: 16 }, (_, i) => ({ desk_slot: i, mascot_key: `a${i}` })) };
    expect(await createAgent({}, fd({ name: "Nova" }))).toEqual({ error: "Ofiste boş masa kalmadı." });
    expect(calls("agents", "insert")).toHaveLength(0);
  });
});

describe("learnSkill", () => {
  const readme = "# Playwright\nBrowser automation.\n\n## Install\nnpm i playwright\n\n## Özet\nshadowed";

  it("learns a GitHub README and replaces only this skill's memories", async () => {
    s.answers.agent_skills = {
      data: { id: SKILL, agent_id: AGENT, skill_key: "playwright", source_url: "https://github.com/microsoft/playwright", learn_via: "source" },
    };
    const fetch = vi.fn(async () => new Response(readme));
    vi.stubGlobal("fetch", fetch);

    expect(await learnSkill({}, fd({ skillId: SKILL }))).toEqual({ notice: "Öğrenildi: 1 konu." });
    expect(fetch).toHaveBeenCalledWith("https://api.github.com/repos/microsoft/playwright/readme", expect.anything());
    expect(calls("memories", "like")).toEqual([["key", "playwright:%"]]);
    expect(calls("memories", "insert")[0][0]).toEqual([
      { key: "playwright:özet", content: "Playwright: Browser automation.", agent_id: AGENT, updated_by: STAFF.id },
      { key: "playwright:Install", content: "npm i playwright", agent_id: AGENT, updated_by: STAFF.id },
    ]);
    expect(calls("agent_skills", "update")[0][0]).toMatchObject({ status: "learned" });
  });

  it("prefers the repo's GitHub description as the overview", async () => {
    s.answers.agent_skills = {
      data: { id: SKILL, agent_id: AGENT, skill_key: "playwright", source_url: "https://github.com/microsoft/playwright", learn_via: "source" },
    };
    vi.stubGlobal("fetch", vi.fn(async (url: string) =>
      url.endsWith("/readme") ? new Response(readme) : Response.json({ description: "Web testing and automation." })));
    await learnSkill({}, fd({ skillId: SKILL }));
    expect((calls("memories", "insert")[0][0] as unknown[])[0]).toMatchObject({ key: "playwright:özet", content: "Web testing and automation." });
  });

  it("never touches a skill learned from graphify, so Graf keeps its graph", async () => {
    s.answers.agent_skills = {
      data: { id: SKILL, agent_id: AGENT, skill_key: "graphify", source_url: "https://github.com/Graphify-Labs/graphify", learn_via: "graphify" },
    };
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(await learnSkill({}, fd({ skillId: SKILL }))).toEqual({ error: "Bu yetenek yerelde öğrenilir: npm run agent:learn" });
    expect(fetch).not.toHaveBeenCalled();
    expect(calls("memories", "delete")).toHaveLength(0);
    expect(calls("agent_skills", "update")).toHaveLength(0);
  });

  it("keeps the skill as it was when the source cannot be read", async () => {
    s.answers.agent_skills = {
      data: { id: SKILL, agent_id: AGENT, skill_key: "x", source_url: "https://github.com/o/r", learn_via: "source" },
    };
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    expect(await learnSkill({}, fd({ skillId: SKILL }))).toMatchObject({ error: expect.stringContaining("bulunamadı") });
    expect(calls("memories", "delete")).toHaveLength(0);
  });
});

describe("addSkill", () => {
  it("adds the skill as learning and learns it right away", async () => {
    s.answers.agent_skills = {
      data: { id: SKILL, agent_id: AGENT, skill_key: "playwright", source_url: "https://github.com/microsoft/playwright", learn_via: "source" },
    };
    vi.stubGlobal("fetch", vi.fn(async () => new Response("# P\nIntro\n\n## Install\nnpm i")));
    const result = await addSkill({}, fd({ agentId: AGENT, name: "Playwright", sourceUrl: "https://github.com/microsoft/playwright" }));
    expect(calls("agent_skills", "insert")[0][0]).toMatchObject({ skill_key: "playwright", status: "learning", learn_via: "source" });
    expect(result).toEqual({ notice: "\"Playwright\" öğrenildi: 1 konu." });
  });

  it("refuses a second skill with the same name on one agent", async () => {
    s.answers.agent_skills = { error: { code: "23505" } };
    const result = await addSkill({}, fd({ agentId: AGENT, name: "Playwright", sourceUrl: "https://github.com/microsoft/playwright" }));
    expect(result).toEqual({ error: "Bu ajanın bu adda bir yeteneği zaten var." });
  });
});
