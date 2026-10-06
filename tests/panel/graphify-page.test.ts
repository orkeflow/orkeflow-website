import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const s = vi.hoisted(() => {
  const state = {
    deny: null as null | string,
    rows: {} as Record<string, unknown[]>,
    filters: [] as unknown[][],
    requireRole: null as unknown as ReturnType<typeof vi.fn>,
    createClient: null as unknown as ReturnType<typeof vi.fn>,
  };
  state.requireRole = vi.fn(async () => {
    if (state.deny) throw new Error(state.deny);
    return { id: "u1", role: "team" };
  });
  state.createClient = vi.fn(async () => ({
    from: (table: string) => {
      const builder = {
        select: () => builder,
        in: (...args: unknown[]) => { state.filters.push(["in", ...args]); return builder; },
        like: (...args: unknown[]) => { state.filters.push(["like", ...args]); return builder; },
        order: async () => ({ data: state.rows[table] ?? [], error: null }),
      };
      return builder;
    },
  }));
  return state;
});

vi.mock("@/lib/auth/dal", () => ({ requireRole: s.requireRole, requireUser: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: s.createClient }));
vi.mock("@/lib/agents/actions", () => ({ createAgent: vi.fn(), addSkill: vi.fn(), learnSkill: vi.fn() }));

import GraphifyPage, { metadata } from "@/app/(panel)/panel/graphify/page";

const GRAF = "a8";
const skill = { agent_id: GRAF, description: "", source_url: "https://github.com/Graphify-Labs/graphify", learned_at: null };

describe("/panel/graphify page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    s.deny = null;
    s.filters = [];
    s.rows = {
      agents: [{ id: GRAF, name: "Graf" }],
      agent_skills: [
        { ...skill, id: "s1", skill_key: "graphify", name: "Graphify", status: "learned", learn_via: "graphify" },
        { ...skill, id: "s2", skill_key: "graphify-repo", name: "Graphify reposu", status: "learned", learn_via: "source" },
      ],
      memories: [
        { agent_id: GRAF, key: "graphify:scene.ts", content: "31 bağlantı" },
        { agent_id: GRAF, key: "graphify-repo:özet", content: "graphify: turns code into a graph" },
        { agent_id: GRAF, key: "graphify-repo:Install", content: "pip install graphifyy" },
      ],
    };
  });

  it("is staff only, checked before the database is touched", async () => {
    s.deny = "NOT_FOUND";
    await expect(GraphifyPage()).rejects.toThrow("NOT_FOUND");
    expect(s.requireRole).toHaveBeenCalledWith(["owner", "team"], "/panel/graphify");
    expect(s.createClient).not.toHaveBeenCalled();
  });

  it("reads only the graphify skills and their memories", async () => {
    await GraphifyPage();
    expect(s.filters).toContainEqual(["in", "skill_key", ["graphify-repo", "graphify"]]);
    expect(s.filters).toContainEqual(["like", "key", "graphify%"]);
  });

  it("shows what Graf learned from the repo apart from what it learned about this site", async () => {
    const html = renderToStaticMarkup(await GraphifyPage());
    const [repo, site] = html.split("Bu sitenin grafiği");
    expect(repo).toContain("Repo hakkında");
    expect(repo).toContain("pip install graphifyy");
    expect(repo).not.toContain("31 bağlantı");
    expect(repo).toContain('value="s2"'); // the README can be learned again from here
    expect(site).toContain("31 bağlantı");
    expect(site).not.toContain("pip install graphifyy");
    expect(site).not.toContain('value="s1"'); // the site graph is only learned locally
  });

  it("says so when no agent has the repo skill yet", async () => {
    s.rows.agent_skills = [];
    const html = renderToStaticMarkup(await GraphifyPage());
    expect(html).toContain("Henüz hiçbir ajana Graphify reposu yeteneği verilmedi.");
  });

  it("titles the page for the shared template", () => {
    expect(metadata).toEqual({ title: "Graphify" });
  });
});
