import { describe, expect, it } from "vitest";
import { toGraphView } from "../../scripts/lib/graph-view.mjs";

const graph = {
  built_at_commit: "abc123",
  graph: {
    hyperedges: [
      { id: "h1", label: "Office flow", nodes: ["scene", "layout", "ghost"], relation: "form" },
      { id: "h2", label: "Lonely", nodes: ["ghost"] },
    ],
  },
  nodes: [
    { id: "scene", label: "createOfficeScene", community: 1, community_name: "Agents Office Floor", file_type: "code", source_file: "src/components/panel/office/scene.ts", _origin: "ast", source_location: "L1" },
    { id: "layout", label: "deskOrigin", community: 1, community_name: "Agents Office Floor", file_type: "code", source_file: "" },
    { id: "page", label: "AgentsPage", community: 0, community_name: "Panel Pages" },
    { id: "orphan", label: "Orphan" },
  ],
  links: [
    { source: "scene", target: "layout", relation: "calls", confidence: "EXTRACTED" },
    { source: "page", target: "scene", relation: "imports", confidence: "INFERRED" },
    { source: "page", target: "ghost", relation: "calls" }, // dangling: dropped
    { source: "scene", target: "scene", relation: "calls" }, // self-loop: dropped
  ],
};

describe("graphify graph view", () => {
  it("keeps only what the panel draws", () => {
    const view = toGraphView(graph, { builtAt: "2026-10-07T00:00:00.000Z" });
    expect(view.builtAt).toBe("2026-10-07T00:00:00.000Z");
    expect(view.commit).toBe("abc123");
    expect(view.nodes[0]).toEqual({
      id: "scene", label: "createOfficeScene", community: 1, communityName: "Agents Office Floor",
      fileType: "code", sourceFile: "src/components/panel/office/scene.ts", degree: 2,
    });
  });

  it("drops dangling edges and self-loops and counts degree from what is left", () => {
    const view = toGraphView(graph);
    expect(view.edges).toEqual([
      { from: "scene", to: "layout", relation: "calls", confidence: "EXTRACTED" },
      { from: "page", to: "scene", relation: "imports", confidence: "INFERRED" },
    ]);
    expect(Object.fromEntries(view.nodes.map((n) => [n.id, n.degree]))).toEqual({ scene: 2, layout: 1, page: 1, orphan: 0 });
  });

  it("normalises missing sources, types and communities", () => {
    const byId = new Map(toGraphView(graph).nodes.map((n) => [n.id, n]));
    expect(byId.get("layout")!.sourceFile).toBeNull(); // "" means unknown
    expect(byId.get("page")!.fileType).toBeNull();
    expect(byId.get("orphan")).toMatchObject({ community: -1, communityName: "Diğer" });
  });

  it("lists communities largest first, ties by id", () => {
    expect(toGraphView(graph).communities).toEqual([
      { id: 1, name: "Agents Office Floor", count: 2 },
      { id: -1, name: "Diğer", count: 1 },
      { id: 0, name: "Panel Pages", count: 1 },
    ]);
  });

  it("keeps hyperedges with at least two known members", () => {
    expect(toGraphView(graph).hyperedges).toEqual([{ label: "Office flow", nodes: ["scene", "layout"] }]);
  });

  it("reads the edges layout, node objects as ends and name instead of label", () => {
    const view = toGraphView({
      nodes: [{ id: 1, name: "a" }, { id: 2, name: "b" }],
      edges: [{ source: { id: 1 }, target: { id: 2 }, type: "uses" }],
    });
    expect(view.nodes.map((n) => [n.id, n.label])).toEqual([["1", "a"], ["2", "b"]]);
    expect(view.edges).toEqual([{ from: "1", to: "2", relation: "uses", confidence: "EXTRACTED" }]);
    expect(view.commit).toBeNull();
  });

  it("returns an empty view for something that is not a graph", () => {
    expect(toGraphView(null)).toMatchObject({ nodes: [], edges: [], communities: [], hyperedges: [] });
  });
});
