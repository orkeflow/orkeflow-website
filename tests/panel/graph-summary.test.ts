import { describe, expect, it } from "vitest";
import { summarizeGraph } from "../../scripts/lib/graph-summary.mjs";

const graph = {
  nodes: [
    { id: "scene", label: "createOfficeScene", source_file: "src/components/panel/office/scene.ts" },
    { id: "layout", label: "deskOrigin" },
    { id: "art", label: "paintMascot" },
    { id: "page", label: "AgentsPage" },
  ],
  links: [
    { source: "scene", target: "layout", relation: "calls" },
    { source: "scene", target: "art", relation: "calls" },
    { source: "page", target: "scene", relation: "imports" },
    { source: "page", target: "ghost", relation: "calls" }, // dangling edge: ignored
  ],
};

describe("graphify graph summary", () => {
  it("ranks concepts by how connected they are", () => {
    const { concepts } = summarizeGraph(graph, { top: 2 });
    expect(concepts.map((c) => c.label)).toEqual(["createOfficeScene", "AgentsPage"]);
    expect(concepts[0].links).toBe(3);
  });

  it("explains each concept with its source and relations", () => {
    const [top] = summarizeGraph(graph).concepts;
    expect(top.detail).toContain("kaynak: src/components/panel/office/scene.ts");
    expect(top.detail).toContain("deskOrigin (calls)");
    expect(top.detail).toContain("AgentsPage (imports)");
  });

  it("reads the edges layout and node objects as edge ends", () => {
    const { concepts, edges } = summarizeGraph({
      nodes: [{ id: 1, name: "a" }, { id: 2, name: "b" }],
      edges: [{ source: { id: 1 }, target: { id: 2 }, type: "uses" }],
    });
    expect(edges).toBe(1);
    expect(concepts[0].detail).toContain("(uses)");
  });

  it("returns nothing to learn from an empty or malformed graph", () => {
    expect(summarizeGraph({}).concepts).toEqual([]);
    expect(summarizeGraph(null).concepts).toEqual([]);
  });

  it("writes a one-line overview", () => {
    expect(summarizeGraph(graph).overview).toBe("4 kavram, 4 ilişki. Merkezdekiler: createOfficeScene, AgentsPage, deskOrigin.");
  });
});
