import { describe, expect, it } from "vitest";
import { toGraphView } from "../../scripts/lib/graph-view.mjs";
import {
  communityColor, convexHull, expandHull, labelThreshold, neighbourIds, nodeSize, parseGraphView,
  searchNodes, toVisEdges, toVisNodes, type GraphView,
} from "@/lib/graphify/view";

const view: GraphView = {
  builtAt: "2026-10-07T00:00:00.000Z",
  commit: null,
  nodes: [
    { id: "a", label: "IndexPage", community: 0, communityName: "Pages", fileType: "code", sourceFile: "src/app/page.tsx", degree: 2 },
    { id: "b", label: "index.ts", community: 1, communityName: "Lib", fileType: "code", sourceFile: null, degree: 1 },
    { id: "c", label: "Footer", community: 11, communityName: "UI", fileType: null, sourceFile: null, degree: 1 },
  ],
  edges: [
    { from: "a", to: "b", relation: "imports", confidence: "EXTRACTED" },
    { from: "c", to: "a", relation: "calls", confidence: "INFERRED" },
  ],
  communities: [{ id: 0, name: "Pages", count: 1 }, { id: 1, name: "Lib", count: 1 }, { id: 11, name: "UI", count: 1 }],
  hyperedges: [],
};

describe("parseGraphView", () => {
  it("accepts what toGraphView produces", () => {
    const raw = toGraphView({ nodes: [{ id: "x", label: "X", community: 0, community_name: "C" }], links: [] });
    expect(parseGraphView(JSON.parse(JSON.stringify(raw)))).toEqual(raw);
  });

  it.each([
    ["null", null],
    ["a string", "graph"],
    ["no nodes", { ...view, nodes: undefined }],
    ["a node without id", { ...view, nodes: [{ label: "x" }] }],
    ["edges that are not a list", { ...view, edges: {} }],
    ["an edge with a numeric end", { ...view, edges: [{ from: 1, to: "b", relation: "r", confidence: "EXTRACTED" }] }],
  ])("rejects %s", (_, value) => {
    expect(parseGraphView(value)).toBeNull();
  });
});

describe("graphify styling", () => {
  it("colours communities with graphify's palette, wrapping every ten", () => {
    expect(communityColor(0)).toBe("#4E79A7");
    expect(communityColor(1)).toBe("#F28E2B");
    expect(communityColor(11)).toBe("#F28E2B");
    expect(communityColor(-1)).toBe("#BAB0AC");
  });

  it("sizes nodes from 10 to 40 by degree, like graph.html", () => {
    expect(nodeSize(1, 55)).toBe(10.5);
    expect(nodeSize(13, 55)).toBe(17.1);
    expect(nodeSize(55, 55)).toBe(40);
    expect(nodeSize(0, 0)).toBe(10);
  });

  it("labels the top 15 percent by degree", () => {
    const degrees = Array.from({ length: 100 }, (_, i) => i + 1); // 1..100
    expect(labelThreshold(degrees)).toBe(85);
    expect(labelThreshold([3, 1, 2])).toBe(3);
    expect(labelThreshold([])).toBe(Infinity);
  });

  it("builds vis nodes with graphify colours, sizes, labels and spiral seeds", () => {
    const [a, b] = toVisNodes(view);
    expect(a).toMatchObject({
      id: "a", label: "IndexPage", title: "IndexPage", size: 40, x: 0, y: 0,
      color: { background: "#4E79A7", border: "#4E79A7", highlight: { background: "#ffffff", border: "#4E79A7" } },
      font: { size: 12, color: "#111111" },
    });
    expect(b.font.size).toBe(0);
    expect(b.x).toBeCloseTo(30 * Math.cos(2.4));
    expect(b.y).toBeCloseTo(30 * Math.sin(2.4));
  });

  it("starts hidden communities hidden, so a rebuilt network matches the legend", () => {
    const nodes = toVisNodes(view, new Set([1, 11]));
    expect(nodes.map((n) => [n.id, n.hidden])).toEqual([["a", false], ["b", true], ["c", true]]);
    expect(toVisNodes(view).every((n) => n.hidden === false)).toBe(true);
  });

  it("draws extracted edges solid and the rest dashed", () => {
    const [extracted, inferred] = toVisEdges(view);
    expect(extracted).toMatchObject({ id: 0, from: "a", to: "b", title: "imports [EXTRACTED]", dashes: false, width: 2, color: { opacity: 0.7 } });
    expect(inferred).toMatchObject({ id: 1, title: "calls [INFERRED]", dashes: true, width: 1, color: { opacity: 0.35 } });
  });
});

describe("search and neighbours", () => {
  it("matches English identifiers regardless of case", () => {
    expect(searchNodes(view.nodes, "INDEX").map((n) => n.id)).toEqual(["a", "b"]);
    expect(searchNodes(view.nodes, "  index ").map((n) => n.id)).toEqual(["a", "b"]);
  });

  it("returns nothing for a blank query and honours the limit", () => {
    expect(searchNodes(view.nodes, "   ")).toEqual([]);
    expect(searchNodes(view.nodes, "e", 1)).toHaveLength(1);
  });

  it("lists neighbours in both directions without duplicates", () => {
    expect(neighbourIds([...view.edges, view.edges[0]], "a")).toEqual(["b", "c"]);
    expect(neighbourIds(view.edges, "zzz")).toEqual([]);
  });
});

describe("hyperedge hulls", () => {
  it("traces the hull counter-clockwise and drops inner points", () => {
    const hull = convexHull([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 0, y: 2 }]);
    expect(hull).toEqual([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }]);
  });

  it("collapses collinear and duplicate points to a segment", () => {
    expect(convexHull([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 2, y: 2 }])).toEqual([{ x: 0, y: 0 }, { x: 2, y: 2 }]);
    expect(convexHull([{ x: 1, y: 1 }])).toEqual([{ x: 1, y: 1 }]);
  });

  it("expands points away from their centroid", () => {
    expect(expandHull([{ x: -1, y: 0 }, { x: 1, y: 0 }], 1.5)).toEqual([{ x: -1.5, y: 0 }, { x: 1.5, y: 0 }]);
  });
});
