import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const s = vi.hoisted(() => {
  const state = {
    deny: null as null | string,
    download: { data: null, error: null } as Error | { data: null | { text: () => Promise<string> }; error: null | { message: string } },
    downloads: [] as string[][],
    from: vi.fn(),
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
    from: state.from,
  }));
  return state;
});

vi.mock("@/lib/auth/dal", () => ({ requireRole: s.requireRole, requireUser: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: s.createClient }));

vi.mock("@/components/panel/graphify/graph-explorer", () => ({
  GraphExplorer: ({ view }: { view: { nodes: unknown[] } }) => `[explorer ${view.nodes.length}]`,
}));

import GraphifyPage, { metadata } from "@/app/(panel)/panel/graphify/page";

describe("/panel/graphify page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    s.deny = null;
    s.downloads = [];
    const graph = {
      builtAt: "2026-10-07T00:00:00.000Z", commit: null,
      nodes: [{ id: "a", label: "view.ts", community: 0, communityName: "Graphify", fileType: "code", sourceFile: null, degree: 0 }],
      edges: [], communities: [{ id: 0, name: "Graphify", count: 1 }], hyperedges: [],
    };
    s.download = { data: { text: async () => JSON.stringify(graph) }, error: null };
  });

  it("is staff only, checked before the database is touched", async () => {
    s.deny = "NOT_FOUND";
    await expect(GraphifyPage()).rejects.toThrow("NOT_FOUND");
    expect(s.requireRole).toHaveBeenCalledWith(["owner", "team"], "/panel/graphify");
    expect(s.createClient).not.toHaveBeenCalled();
  });

  it("draws this site's graph from storage and reads no tables", async () => {
    const html = renderToStaticMarkup(await GraphifyPage());
    expect(s.downloads).toEqual([["graphify", "site/graph.json"]]);
    expect(s.from).not.toHaveBeenCalled();
    expect(html).toContain("Bu sitenin grafiği");
    expect(html).toContain("[explorer 1]");
    expect(html).toContain("npm run graph:upload");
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
    expect(html).toContain("npm run graph:upload");
  });

  it("titles the page for the shared template", () => {
    expect(metadata).toEqual({ title: "Graphify" });
  });
});
