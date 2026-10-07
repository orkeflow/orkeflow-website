import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const s = vi.hoisted(() => {
  const state = {
    deny: null as null | string,
    rows: {} as Record<string, unknown[]>,
    filters: [] as unknown[][],
    download: { data: null, error: null } as Error | { data: null | { text: () => Promise<string> }; error: null | { message: string } },
    downloads: [] as string[][],
    requireRole: null as unknown as ReturnType<typeof vi.fn>,
    createClient: null as unknown as ReturnType<typeof vi.fn>,
  };
  state.requireRole = vi.fn(async () => {
    if (state.deny) throw new Error(state.deny);
    return { id: "u1", role: "team" };
  });
  state.createClient = vi.fn(async () => ({
    storage: {
      from: (bucket: string) => ({
        download: async (path: string) => {
          state.downloads.push([bucket, path]);
          if (state.download instanceof Error) throw state.download; // storage-js rethrows non-storage errors
          return state.download;
        },
      }),
    },
    from: (table: string) => {
      // Filters apply to the rows as the database would, so a page that asks for less sees less.
      let rows = (state.rows[table] ?? []) as Record<string, unknown>[];
      const builder = {
        select: () => builder,
        in: (column: string, values: unknown[]) => {
          state.filters.push(["in", column, values]);
          rows = rows.filter((r) => values.includes(r[column]));
          return builder;
        },
        like: (column: string, pattern: string) => {
          state.filters.push(["like", column, pattern]);
          rows = rows.filter((r) => String(r[column]).startsWith(pattern.replace(/%$/, "")));
          return builder;
        },
        order: async () => ({ data: rows, error: null }),
      };
      return builder;
    },
  }));
  return state;
});

vi.mock("@/lib/auth/dal", () => ({ requireRole: s.requireRole, requireUser: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: s.createClient }));
vi.mock("@/lib/agents/actions", () => ({
  createAgent: vi.fn(),
  updateAgent: vi.fn(),
  setLead: vi.fn(),
  createLibrarySkill: vi.fn(),
  importLibrarySkill: vi.fn(),
  assignSkill: vi.fn(),
  learnSkill: vi.fn(),
}));

vi.mock("@/components/panel/graphify/graph-explorer", () => ({
  GraphExplorer: ({ view }: { view: { nodes: unknown[] } }) => `[explorer ${view.nodes.length}]`,
}));

import GraphifyPage, { metadata } from "@/app/(panel)/panel/graphify/page";

const GRAF = "a8";
const skill = { agent_id: GRAF, description: "", source_url: "https://github.com/Graphify-Labs/graphify", learned_at: null };

describe("/panel/graphify page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    s.deny = null;
    s.filters = [];
    s.downloads = [];
    const graph = {
      builtAt: "2026-10-07T00:00:00.000Z", commit: null,
      nodes: [{ id: "a", label: "scene.ts", community: 0, communityName: "Office", fileType: "code", sourceFile: null, degree: 0 }],
      edges: [], communities: [{ id: 0, name: "Office", count: 1 }], hyperedges: [],
    };
    s.download = { data: { text: async () => JSON.stringify(graph) }, error: null };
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

  it("reads only the graphify repo skill and its memories", async () => {
    await GraphifyPage();
    expect(s.filters).toContainEqual(["in", "skill_key", ["graphify-repo"]]);
    expect(s.filters).toContainEqual(["like", "key", "graphify-repo:%"]);
  });

  it("draws this site's graph first and keeps the README card below it", async () => {
    const html = renderToStaticMarkup(await GraphifyPage());
    expect(s.downloads).toEqual([["graphify", "site/graph.json"]]);
    const [site, repo] = html.split("Repo hakkında");
    expect(site).toContain("Bu sitenin grafiği");
    expect(site).toContain("[explorer 1]");
    expect(html).not.toContain("31 bağlantı"); // the text list of concepts is gone
    expect(html).not.toContain('value="s1"');
    expect(repo).toContain("pip install graphifyy");
    expect(repo).toContain('value="s2"'); // the README can still be learned again from here
  });

  it.each([
    ["the object is missing", () => ({ data: null, error: { message: "Object not found" } })],
    ["the object is not JSON", () => ({ data: { text: async () => "<html>" }, error: null })],
    ["the object is not a graph view", () => ({ data: { text: async () => '{"nodes":[]}' }, error: null })],
    ["the download itself throws", () => new TypeError("body stream aborted")],
  ])("shows how to build the graph when %s", async (_, download) => {
    s.download = download();
    const html = renderToStaticMarkup(await GraphifyPage());
    expect(html).not.toContain("[explorer");
    expect(html).toContain("Grafik henüz yüklenmedi.");
    expect(html).toContain("graphify extract . --code-only");
    expect(html).toContain("npm run agent:learn");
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
