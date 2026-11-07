# Graphify Graph View Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the text list under "Bu sitenin grafiği" on `/panel/graphify` with graphify's own interactive `graph.html` view (vis-network graph, search, node info + neighbours sidebar, community legend, stats, hyperedge shading), fed from a graph that `npm run agent:learn` uploads to a private Supabase Storage bucket.

**Architecture:** `agent:learn` slims `graphify-out/graph.json` with `toGraphView` (scripts/lib/graph-view.mjs) and uploads it to the private `graphify` bucket as `site/graph.json`. The server page downloads it with the visitor's session (storage RLS: staff only), validates it with `parseGraphView`, and passes it to the client `GraphExplorer`. `GraphExplorer` renders the sidebar in React and loads vis-network on demand through `graph-network.ts`, the same split as `office-floor.tsx` / `scene.ts`.

**Tech Stack:** Next.js 16 (App Router, read `node_modules/next/dist/docs/` before writing code), React 19, Supabase (Postgres RLS + Storage), vis-network 10 (standalone build), Vitest 5 (node environment, `renderToStaticMarkup` for components), Tailwind 4 tokens from `src/app/globals.css`.

**Spec:** `docs/superpowers/specs/2026-10-07-graphify-graph-view-design.md`

## Global Constraints

- Bucket id `graphify`, object path `site/graph.json`, `public = false`; reads only where `public.is_internal()`; no insert/update/delete policy (writes use the service role).
- Graph layout options copied verbatim from graph.html: `solver: 'forceAtlas2Based'`, `gravitationalConstant: -60`, `centralGravity: 0.005`, `springLength: 120`, `springConstant: 0.08`, `damping: 0.4`, `avoidOverlap: 0.8`, `stabilization: { iterations: 200, fit: true }`, physics off after `stabilizationIterationsDone`; `hover: true`, `tooltipDelay: 100`, `hideEdgesOnDrag: true`, `navigationButtons: false`, `keyboard: false`; nodes `shape: 'dot'`, `borderWidth: 1.5`; edges `smooth: { type: 'continuous', roundness: 0.2 }`, `selectionWidth: 3`, arrows `to` with `scaleFactor: 0.5`.
- Graphify's look (measured from `graphify-out/graph.html`): palette `#4E79A7 #F28E2B #E15759 #76B7B2 #59A14F #EDC948 #B07AA1 #FF9DA7 #9C755F #BAB0AC`, colour = `palette[communityId % 10]`; node size = `10 + 30 * degree / maxDegree` rounded to 0.1; labels (font size 12, white) only on the top 15 % by degree, others font size 0; highlight background `#ffffff`; EXTRACTED edges solid, width 2, opacity 0.7; any other confidence dashed, width 1, opacity 0.35; edge tooltip `"<relation> [<CONFIDENCE>]"`; seed positions on the golden-angle spiral `x = 30·√i·cos(2.4i)`, `y = 30·√i·sin(2.4i)`; hyperedge hull fill `#6366f1` alpha 0.12, stroke alpha 0.4, width 2, hull expanded ×1.15 around the centroid, label `bold 11px sans-serif` `#4f46e5` alpha 0.8 at centroid y − 5.
- Panel chrome uses tokens only (`bg-deep`, `bg-night`, `border-rule`, `text-ink`, `text-mute`, `text-cyan`); UI copy is Turkish.
- Graph area height `75vh`, sidebar width 280 px; below the `lg` breakpoint the sidebar stacks under the graph.
- Never inject graph data as HTML (no `dangerouslySetInnerHTML`, no `innerHTML`); vis tooltips get plain strings.
- Page stays staff-only: `requireRole(INTERNAL_ROLES, "/panel/graphify")` runs before any Supabase call.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Stage only the files of the task; the working tree holds unrelated uncommitted work.

## Review Focus

1. **The uploaded object is missing, unreadable or not a graph view** (first deploy, bucket empty, an old/hand-edited file): the page must show the empty state with the two commands, never a 500. Pinned in Task 2 (`parseGraphView` rejects) and Task 6 (page tests for download error and garbage JSON).
2. **Search for an English identifier** like `Index` with query `index` or `INDEX`: must match. Turkish-locale lowercasing turns `I` into `ı` and would miss it, so search uses locale-independent `toLowerCase()` (a deliberate deviation from the spec's "Türkçe locale" line). Pinned in Task 2.
3. **Node ids/labels containing quotes or `<script>`** (graphify ingests docs and URLs): must render as text in the sidebar. Pinned in Task 5 (static markup test with a hostile label).
4. **Edges that point at unknown nodes, self-loops, nodes with no community, empty `source_file`**: the transform drops/normalises them so vis never receives a dangling edge and the info panel shows "-" for a missing source. Pinned in Task 1.
5. **A client-role user, or an anonymous visitor, asking Storage for the graph directly**: must get nothing. Pinned in Task 3 (RLS test against a seeded probe object, so "hidden" is not vacuous).

---

## File Structure

| File | Responsibility |
|---|---|
| `scripts/lib/graph-view.mjs` (new) | Pure: raw graphify graph.json → compact `GraphView` JSON. |
| `src/lib/graphify/view.ts` (new) | Types, constants (bucket/path), `parseGraphView`, styling and search helpers, hull math, vis node/edge builders. Pure, no DOM. |
| `src/components/panel/graphify/graph-network.ts` (new) | Client-only imperative wrapper around vis-network (create, focus, hide communities, hyperedge drawing, destroy). Mirrors `office/scene.ts`. |
| `src/components/panel/graphify/graph-explorer.tsx` (new) | `"use client"` React shell: canvas host + sidebar (search, node info, legend, stats). Mirrors `office/office-floor.tsx`. |
| `supabase/migrations/20261009000100_graphify_graph.sql` (new) | Private bucket + staff read policy. |
| `scripts/learn-skill.mjs` (modify) | Upload the graph view after writing memories. |
| `scripts/seed.mjs` (modify) | Upload an RLS probe object to the bucket. |
| `src/app/(panel)/panel/graphify/page.tsx` (modify) | Download + parse the graph, render explorer or empty state, move README card below. |
| `tests/panel/graph-view.test.ts`, `tests/graphify/view.test.ts`, `tests/panel/graph-explorer.test.ts` (new); `tests/panel/graphify-page.test.ts`, `tests/rls/rls.test.ts` (modify) | Tests. |
| `package.json`, `package-lock.json`, `THIRD_PARTY_NOTICES.md` (modify) | vis-network dependency and notices. |

---

### Task 1: Slim graphify's graph.json into a graph view

**Files:**
- Create: `scripts/lib/graph-view.mjs`
- Test: `tests/panel/graph-view.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `toGraphView(graph: unknown, options?: { builtAt?: string }): GraphViewJson` where the result is
  `{ builtAt: string, commit: string | null, nodes: Array<{ id: string, label: string, community: number, communityName: string, fileType: string | null, sourceFile: string | null, degree: number }>, edges: Array<{ from: string, to: string, relation: string, confidence: string }>, communities: Array<{ id: number, name: string, count: number }>, hyperedges: Array<{ label: string, nodes: string[] }> }`.
  Note `communityName` is on each node too, so the sidebar can show it without a lookup. Task 2's TypeScript types use the same field names.

- [ ] **Step 1: Write the failing test**

```ts
// tests/panel/graph-view.test.ts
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
    expect(byId.get("layout").sourceFile).toBeNull(); // "" means unknown
    expect(byId.get("page").fileType).toBeNull();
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/panel/graph-view.test.ts`
Expected: FAIL, cannot resolve `../../scripts/lib/graph-view.mjs`.

- [ ] **Step 3: Write minimal implementation**

```js
// scripts/lib/graph-view.mjs
// Slims a graphify graph.json down to what the panel's graph view draws (see
// src/lib/graphify/view.ts for the same shape in TypeScript). Ids become strings, edges to
// unknown nodes and self-loops are dropped, and degree is counted from the edges that are left.

const endId = (end) => String(end && typeof end === "object" ? end.id : end);
const OTHER = { id: -1, name: "Diğer" };

/**
 * @param {unknown} graph parsed graph.json ({ nodes, links } or { nodes, edges })
 * @param {{ builtAt?: string }} [options]
 */
export function toGraphView(graph, { builtAt = new Date().toISOString() } = {}) {
  const rawNodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
  const rawEdges = Array.isArray(graph?.links) ? graph.links : Array.isArray(graph?.edges) ? graph.edges : [];

  const nodes = rawNodes.map((n) => {
    const hasCommunity = Number.isInteger(n.community);
    return {
      id: String(n.id),
      label: String(n.label ?? n.name ?? n.id),
      community: hasCommunity ? n.community : OTHER.id,
      communityName: hasCommunity ? String(n.community_name ?? `Topluluk ${n.community}`) : OTHER.name,
      fileType: n.file_type || null,
      sourceFile: n.source_file || n.file || n.path || null,
      degree: 0,
    };
  });
  const byId = new Map(nodes.map((n) => [n.id, n]));

  const edges = [];
  for (const e of rawEdges) {
    const from = endId(e.source);
    const to = endId(e.target);
    if (from === to || !byId.has(from) || !byId.has(to)) continue;
    edges.push({ from, to, relation: String(e.relation ?? e.type ?? e.label ?? "bağlı"), confidence: String(e.confidence ?? "EXTRACTED") });
    byId.get(from).degree += 1;
    byId.get(to).degree += 1;
  }

  const counts = new Map();
  for (const n of nodes) {
    const c = counts.get(n.community) ?? { id: n.community, name: n.communityName, count: 0 };
    c.count += 1;
    counts.set(n.community, c);
  }
  const communities = [...counts.values()].sort((a, b) => b.count - a.count || a.id - b.id);

  const rawHyper = Array.isArray(graph?.graph?.hyperedges) ? graph.graph.hyperedges : Array.isArray(graph?.hyperedges) ? graph.hyperedges : [];
  const hyperedges = rawHyper
    .map((h) => ({ label: String(h.label ?? h.id ?? ""), nodes: (Array.isArray(h.nodes) ? h.nodes : []).map(String).filter((id) => byId.has(id)) }))
    .filter((h) => h.nodes.length >= 2);

  return { builtAt, commit: typeof graph?.built_at_commit === "string" ? graph.built_at_commit : null, nodes, edges, communities, hyperedges };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/panel/graph-view.test.ts`
Expected: PASS (7 tests).

- [ ] **Step 5: Check the real graph's size**

Run: `node -e "import('./scripts/lib/graph-view.mjs').then(m=>{const v=m.toGraphView(JSON.parse(require('fs').readFileSync('graphify-out/graph.json','utf8')));console.log(v.nodes.length,v.edges.length,v.communities.length,v.hyperedges.length,JSON.stringify(v).length)})"`
Expected: about `1016 2415 51 <n> <~300000>`; well under the 5 MB bucket limit of Task 3.

- [ ] **Step 6: Commit**

```bash
git add scripts/lib/graph-view.mjs tests/panel/graph-view.test.ts
git commit -m "feat(panel): slim a graphify graph into a drawable view

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Graph view types and pure helpers

**Files:**
- Create: `src/lib/graphify/view.ts`
- Test: `tests/graphify/view.test.ts`

**Interfaces:**
- Consumes: the JSON shape from Task 1 (`toGraphView`).
- Produces (all exported from `@/lib/graphify/view`):
  - `GRAPH_BUCKET = "graphify"`, `GRAPH_OBJECT = "site/graph.json"`
  - types `GraphNode`, `GraphEdge`, `GraphCommunity`, `GraphHyperedge`, `GraphView`, `Point`, `VisNode`, `VisEdge`
  - `parseGraphView(value: unknown): GraphView | null`
  - `communityColor(communityId: number): string`
  - `nodeSize(degree: number, maxDegree: number): number`
  - `labelThreshold(degrees: readonly number[]): number`
  - `searchNodes(nodes: readonly GraphNode[], query: string, limit?: number): GraphNode[]`
  - `neighbourIds(edges: readonly GraphEdge[], id: string): string[]`
  - `convexHull(points: readonly Point[]): Point[]`, `expandHull(points: readonly Point[], factor?: number): Point[]`
  - `toVisNodes(view: GraphView): VisNode[]`, `toVisEdges(view: GraphView): VisEdge[]`

- [ ] **Step 1: Write the failing test**

```ts
// tests/graphify/view.test.ts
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
      font: { size: 12, color: "#ffffff" },
    });
    expect(b.font.size).toBe(0);
    expect(b.x).toBeCloseTo(30 * Math.cos(2.4));
    expect(b.y).toBeCloseTo(30 * Math.sin(2.4));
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
    expect(searchNodes(view.nodes, "o", 1)).toHaveLength(1);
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/graphify/view.test.ts`
Expected: FAIL, cannot resolve `@/lib/graphify/view`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/lib/graphify/view.ts
// The graph `npm run agent:learn` uploads (scripts/lib/graph-view.mjs builds it) and the pure
// pieces of drawing it the way graphify's own graph.html does. No DOM here; see
// src/components/panel/graphify/ for the browser side.

export const GRAPH_BUCKET = "graphify";
export const GRAPH_OBJECT = "site/graph.json";

export interface GraphNode {
  id: string;
  label: string;
  community: number;
  communityName: string;
  fileType: string | null;
  sourceFile: string | null;
  degree: number;
}
export interface GraphEdge { from: string; to: string; relation: string; confidence: string }
export interface GraphCommunity { id: number; name: string; count: number }
export interface GraphHyperedge { label: string; nodes: string[] }
export interface GraphView {
  builtAt: string;
  commit: string | null;
  nodes: GraphNode[];
  edges: GraphEdge[];
  communities: GraphCommunity[];
  hyperedges: GraphHyperedge[];
}
export interface Point { x: number; y: number }

const isString = (v: unknown): v is string => typeof v === "string";
const isStringOrNull = (v: unknown) => v === null || isString(v);
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const listOf = <T>(v: unknown, ok: (item: Record<string, unknown>) => boolean): v is T[] =>
  Array.isArray(v) && v.every((item) => isRecord(item) && ok(item));

/** The uploaded object, checked field by field; anything else (old format, hand edits) is null. */
export function parseGraphView(value: unknown): GraphView | null {
  if (!isRecord(value) || !isString(value.builtAt) || !isStringOrNull(value.commit)) return null;
  const nodesOk = listOf<GraphNode>(value.nodes, (n) =>
    isString(n.id) && isString(n.label) && Number.isInteger(n.community) && isString(n.communityName) &&
    isStringOrNull(n.fileType) && isStringOrNull(n.sourceFile) && Number.isInteger(n.degree));
  const edgesOk = listOf<GraphEdge>(value.edges, (e) => isString(e.from) && isString(e.to) && isString(e.relation) && isString(e.confidence));
  const communitiesOk = listOf<GraphCommunity>(value.communities, (c) => Number.isInteger(c.id) && isString(c.name) && Number.isInteger(c.count));
  const hyperOk = listOf<GraphHyperedge>(value.hyperedges, (h) => isString(h.label) && Array.isArray(h.nodes) && h.nodes.every(isString));
  if (!nodesOk || !edgesOk || !communitiesOk || !hyperOk) return null;
  return value as unknown as GraphView;
}

// graphify's palette (Tableau 10), picked by community id like graph.html.
const PALETTE = ["#4E79A7", "#F28E2B", "#E15759", "#76B7B2", "#59A14F", "#EDC948", "#B07AA1", "#FF9DA7", "#9C755F", "#BAB0AC"];

export function communityColor(communityId: number): string {
  return communityId < 0 ? PALETTE[PALETTE.length - 1] : PALETTE[communityId % PALETTE.length];
}

export function nodeSize(degree: number, maxDegree: number): number {
  return Math.round((10 + (30 * degree) / Math.max(1, maxDegree)) * 10) / 10;
}

/** The smallest degree that still gets a label: graph.html labels roughly the top 15 percent. */
export function labelThreshold(degrees: readonly number[]): number {
  if (degrees.length === 0) return Infinity;
  const sorted = [...degrees].sort((a, b) => b - a);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.15))];
}

// Identifiers are English: a Turkish-locale lowercase would turn "I" into "ı" and miss "Index".
export function searchNodes(nodes: readonly GraphNode[], query: string, limit = 20): GraphNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return nodes.filter((n) => n.label.toLowerCase().includes(q)).slice(0, limit);
}

export function neighbourIds(edges: readonly GraphEdge[], id: string): string[] {
  const out = new Set<string>();
  for (const e of edges) {
    if (e.from === id) out.add(e.to);
    else if (e.to === id) out.add(e.from);
  }
  return [...out];
}

/** Andrew's monotone chain, counter-clockwise; collinear and duplicate points collapse to the ends. */
export function convexHull(points: readonly Point[]): Point[] {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (p.length < 3) return p;
  const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const build = (seq: Point[]) => {
    const out: Point[] = [];
    for (const q of seq) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    out.pop();
    return out;
  };
  const hull = build(p).concat(build([...p].reverse()));
  return hull.length >= 3 ? hull : [p[0], p[p.length - 1]];
}

export function expandHull(points: readonly Point[], factor = 1.15): Point[] {
  const cx = points.reduce((s, q) => s + q.x, 0) / points.length;
  const cy = points.reduce((s, q) => s + q.y, 0) / points.length;
  return points.map((q) => ({ x: cx + (q.x - cx) * factor, y: cy + (q.y - cy) * factor }));
}

export interface VisNode {
  id: string;
  label: string;
  title: string;
  size: number;
  x: number;
  y: number;
  community: number;
  color: { background: string; border: string; highlight: { background: string; border: string } };
  font: { size: number; color: string };
}
export interface VisEdge {
  id: number;
  from: string;
  to: string;
  title: string;
  dashes: boolean;
  width: number;
  color: { opacity: number };
  arrows: { to: { enabled: true; scaleFactor: number } };
}

export function toVisNodes(view: GraphView): VisNode[] {
  const degrees = view.nodes.map((n) => n.degree);
  const max = Math.max(0, ...degrees);
  const threshold = labelThreshold(degrees);
  return view.nodes.map((n, i) => {
    const color = communityColor(n.community);
    return {
      id: n.id,
      label: n.label,
      title: n.label,
      size: nodeSize(n.degree, max),
      // Golden-angle spiral seeds keep forceAtlas2's avoidOverlap from blowing up on large graphs.
      x: 30 * Math.sqrt(i) * Math.cos(i * 2.4),
      y: 30 * Math.sqrt(i) * Math.sin(i * 2.4),
      community: n.community,
      color: { background: color, border: color, highlight: { background: "#ffffff", border: color } },
      font: { size: n.degree >= threshold ? 12 : 0, color: "#ffffff" },
    };
  });
}

export function toVisEdges(view: GraphView): VisEdge[] {
  return view.edges.map((e, i) => {
    const extracted = e.confidence === "EXTRACTED";
    return {
      id: i,
      from: e.from,
      to: e.to,
      title: `${e.relation} [${e.confidence}]`,
      dashes: !extracted,
      width: extracted ? 2 : 1,
      color: { opacity: extracted ? 0.7 : 0.35 },
      arrows: { to: { enabled: true, scaleFactor: 0.5 } },
    };
  });
}
```

Note the label test: in the fixture degrees are `[2, 1, 1]`, so the threshold is `2`, and only `a` is labelled.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/graphify/view.test.ts`
Expected: PASS.

- [ ] **Step 5: Typecheck**

Run: `npm run typecheck`
Expected: no errors. (`scripts/lib/graph-view.mjs` is plain JS; `allowJs` is on, as for `graph-summary.mjs`.)

- [ ] **Step 6: Commit**

```bash
git add src/lib/graphify/view.ts tests/graphify/view.test.ts
git commit -m "feat(panel): graph view types and graphify's drawing rules

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Private bucket, upload from agent:learn, RLS probe

**Files:**
- Create: `supabase/migrations/20261009000100_graphify_graph.sql`
- Modify: `scripts/learn-skill.mjs` (after the `activity_log` insert, before the final `console.log`)
- Modify: `scripts/seed.mjs` (after the graphify `agent_skills` upsert)
- Test: `tests/rls/rls.test.ts`

**Interfaces:**
- Consumes: `toGraphView` (Task 1). The bucket/path strings must equal `GRAPH_BUCKET` / `GRAPH_OBJECT` from Task 2 (`.mjs` scripts cannot import the TS module, so they repeat the literals with a comment pointing at view.ts).
- Produces: bucket `graphify` with `site/graph.json` (real graph, from agent:learn) and `rls/probe.json` (seed), readable by staff only.

- [ ] **Step 1: Write the failing RLS test**

Add inside `describe.skipIf(!configured)("row level security", …)` in `tests/rls/rls.test.ts`:

```ts
  // `npm run db:seed` uploads rls/probe.json, so "hidden" below is not an empty bucket.
  it("lets staff read the graphify bucket", async () => {
    const { data, error } = await team.storage.from("graphify").download("rls/probe.json");
    expect(error).toBeNull();
    expect(JSON.parse(await data!.text())).toEqual({ probe: true });
  });

  it.each([["clients", () => client], ["anonymous visitors", () => anon]])("hides the graphify bucket from %s", async (_, who) => {
    const { data, error } = await who().storage.from("graphify").download("rls/probe.json");
    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });

  it("refuses graphify uploads from staff sessions", async () => {
    const { error } = await owner.storage.from("graphify").upload("site/graph.json", "{}", { upsert: true, contentType: "application/json" });
    expect(error).not.toBeNull();
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/rls/rls.test.ts`
Expected: with the Supabase env set, FAIL on "lets staff read the graphify bucket" (bucket not found). Without env, the suite is skipped; then this step and Step 7 need the linked project, so note it in the task report.

- [ ] **Step 3: Write the migration**

```sql
-- supabase/migrations/20261009000100_graphify_graph.sql
-- The graph graphify built from this site's code, uploaded by `npm run agent:learn` as
-- site/graph.json and drawn on /panel/graphify. Staff read it; only the service role writes it.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('graphify', 'graphify', false, 5242880, array['application/json'])
on conflict (id) do nothing;

create policy graphify_internal_read on storage.objects for select to authenticated
  using (bucket_id = 'graphify' and (select public.is_internal()));
```

- [ ] **Step 4: Upload from agent:learn**

In `scripts/learn-skill.mjs`, add the import next to `summarizeGraph`:

```js
import { toGraphView } from "./lib/graph-view.mjs";
```

and before the final `console.log`:

```js
// The whole graph, for /panel/graphify (bucket and path: GRAPH_BUCKET / GRAPH_OBJECT in src/lib/graphify/view.ts).
const view = toGraphView(graph);
must(await db.storage.from("graphify").upload("site/graph.json", JSON.stringify(view), {
  upsert: true,
  contentType: "application/json",
}), "graph upload");
```

and change the last line to:

```js
console.log(`${agent.name} "${args.skill}" yeteneğini öğrendi: ${summary.overview} Grafik yüklendi (${view.nodes.length} düğüm).`);
```

Also update the header comment's second line to: `// connected concepts (graphify's "god nodes") as the agent's memories, uploads the whole graph for /panel/graphify and marks the skill learned.`

- [ ] **Step 5: Seed the probe**

In `scripts/seed.mjs`, after the graphify `agent_skills` upsert block:

```js
// A probe object for tests/rls: the real graph comes from `npm run agent:learn`.
must(await db.storage.from("graphify").upload("rls/probe.json", JSON.stringify({ probe: true }), {
  upsert: true,
  contentType: "application/json",
}), "graphify probe");
```

- [ ] **Step 6: Apply migration and seed**

Run: `npx supabase db push` then `npm run db:seed`
Expected: migration `20261009000100_graphify_graph.sql` applied, seed finishes without error.

- [ ] **Step 7: Run RLS tests and learn**

Run: `npx vitest run tests/rls/rls.test.ts` then `npm run agent:learn`
Expected: RLS PASS; learn prints `… Grafik yüklendi (1016 düğüm).`

- [ ] **Step 8: Commit**

```bash
git add supabase/migrations/20261009000100_graphify_graph.sql scripts/learn-skill.mjs tests/rls/rls.test.ts
git add -p scripts/seed.mjs   # only the probe hunk; seed.mjs has unrelated uncommitted edits
git commit -m "feat(panel): store the graphify graph in a staff-only bucket

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`git add -p` is interactive and unavailable to agents: if `scripts/seed.mjs` has other uncommitted hunks, leave it out of this commit and say so in the report.

---

### Task 4: vis-network wrapper

**Files:**
- Modify: `package.json`, `package-lock.json` (via npm)
- Create: `src/components/panel/graphify/graph-network.ts`
- Modify: `THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: `GraphView`, `toVisNodes`, `toVisEdges`, `convexHull`, `expandHull` (Task 2).
- Produces:
  ```ts
  export interface GraphNetwork {
    focus(id: string, scale?: number): void;           // centre, zoom and select a node
    setHiddenCommunities(hidden: ReadonlySet<number>): void;
    destroy(): void;
  }
  export function createGraphNetwork(host: HTMLElement, view: GraphView, onSelect: (id: string | null) => void): GraphNetwork;
  ```

No unit test: it only drives a canvas. The explorer test (Task 5) never imports it, and Task 7 checks it in the browser.

- [ ] **Step 1: Read the Next docs this touches**

Read `node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md` and `node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`. Confirm a dynamic `import()` inside `useEffect` of a `"use client"` component is still supported (it is what `office-floor.tsx` does). Report any deprecation you find.

- [ ] **Step 2: Install**

Run: `npm install vis-network@^10.1.2 vis-data@^8.0.5`
Expected: both appear in `dependencies`.

- [ ] **Step 3: Write the wrapper**

```ts
// src/components/panel/graphify/graph-network.ts
// The browser half of the graph view: vis-network with graphify graph.html's options, plus its
// hyperedge shading. Loaded on demand by graph-explorer.tsx, like office/scene.ts.
import { DataSet, Network } from "vis-network/standalone";
import { convexHull, expandHull, toVisEdges, toVisNodes, type GraphView, type Point, type VisEdge, type VisNode } from "@/lib/graphify/view";

export interface GraphNetwork {
  focus(id: string, scale?: number): void;
  setHiddenCommunities(hidden: ReadonlySet<number>): void;
  destroy(): void;
}

export function createGraphNetwork(host: HTMLElement, view: GraphView, onSelect: (id: string | null) => void): GraphNetwork {
  const nodes = new DataSet<VisNode>(toVisNodes(view));
  const edges = new DataSet<VisEdge>(toVisEdges(view));
  const network = new Network(host, { nodes, edges }, {
    physics: {
      enabled: true,
      solver: "forceAtlas2Based",
      forceAtlas2Based: { gravitationalConstant: -60, centralGravity: 0.005, springLength: 120, springConstant: 0.08, damping: 0.4, avoidOverlap: 0.8 },
      stabilization: { iterations: 200, fit: true },
    },
    interaction: { hover: true, tooltipDelay: 100, hideEdgesOnDrag: true, navigationButtons: false, keyboard: false },
    nodes: { shape: "dot", borderWidth: 1.5 },
    edges: { smooth: { enabled: true, type: "continuous", roundness: 0.2 }, selectionWidth: 3 },
  });
  network.once("stabilizationIterationsDone", () => network.setOptions({ physics: { enabled: false } }));
  network.on("click", (params: { nodes: string[] }) => onSelect(params.nodes[0] ?? null));
  network.on("hoverNode", () => { host.style.cursor = "pointer"; });
  network.on("blurNode", () => { host.style.cursor = "default"; });

  // afterDrawing hands over a context already in network coordinates.
  network.on("afterDrawing", (ctx: CanvasRenderingContext2D) => {
    for (const h of view.hyperedges) {
      const positions = network.getPositions(h.nodes);
      const points: Point[] = h.nodes.map((id) => positions[id]).filter((p): p is Point => p !== undefined);
      if (points.length < 2) continue;
      const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
      const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
      const hull = expandHull(convexHull(points), 1.15);
      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = "#6366f1";
      ctx.strokeStyle = "#6366f1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hull[0].x, hull[0].y);
      for (const p of hull.slice(1)) ctx.lineTo(p.x, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.4;
      ctx.stroke();
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = "#4f46e5";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(h.label, cx, cy - 5);
      ctx.restore();
    }
  });

  return {
    focus(id, scale = 1.5) {
      network.focus(id, { scale, animation: true });
      network.selectNodes([id]);
    },
    setHiddenCommunities(hidden) {
      nodes.update(view.nodes.map((n) => ({ id: n.id, hidden: hidden.has(n.community) })) as Partial<VisNode>[] as VisNode[]);
    },
    destroy() {
      network.destroy();
    },
  };
}
```

`expandHull` is called on the hull, and graph.html expands around the members' centroid. For the ×1.15 shading the difference is not visible, so keep `expandHull` simple and do not add a centroid parameter.

- [ ] **Step 4: Typecheck**

Run: `npm run typecheck`
Expected: no errors. If `DataSet` is not exported from the `vis-network/standalone` typings, change only the type source: `import { DataSet } from "vis-data/standalone";` and keep `Network` from `vis-network/standalone`. If the `nodes.update` cast is rejected, add `hidden?: boolean` to `VisNode` in `src/lib/graphify/view.ts` and drop the cast. Both are mechanical; do not restructure.

- [ ] **Step 5: Add notices**

Append to `THIRD_PARTY_NOTICES.md`:

```markdown
## graphify

The graph on `/panel/graphify` (`src/components/panel/graphify/`, `src/lib/graphify/view.ts`) reproduces the
layout of the `graph.html` report that [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify)
generates: its vis-network options, colour palette, node sizing, sidebar and hyperedge shading.
graphify is licensed under the Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0).

## vis-network and vis-data

[visjs/vis-network](https://github.com/visjs/vis-network) and [visjs/vis-data](https://github.com/visjs/vis-data)
draw that graph. They are dual licensed under the Apache License 2.0 and the MIT License; this project uses them under the MIT License.
```

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json src/components/panel/graphify/graph-network.ts
git commit -m "feat(panel): draw graphify graphs with vis-network

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`THIRD_PARTY_NOTICES.md` already has unrelated uncommitted edits. If they are still there, leave it out of the commit and mention that in the report.

---

### Task 5: GraphExplorer component

**Files:**
- Create: `src/components/panel/graphify/graph-explorer.tsx`
- Test: `tests/panel/graph-explorer.test.ts`

**Interfaces:**
- Consumes: `GraphView`, `searchNodes`, `neighbourIds`, `communityColor` (Task 2); `createGraphNetwork`, `GraphNetwork` (Task 4, dynamic import only).
- Produces: `export function GraphExplorer({ view }: { view: GraphView }): JSX.Element`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/panel/graph-explorer.test.ts
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GraphExplorer } from "@/components/panel/graphify/graph-explorer";
import type { GraphView } from "@/lib/graphify/view";

const view: GraphView = {
  builtAt: "2026-10-07T00:00:00.000Z",
  commit: "abc123",
  nodes: [
    { id: "a", label: "createOfficeScene", community: 1, communityName: "Agents Office Floor", fileType: "code", sourceFile: "src/components/panel/office/scene.ts", degree: 1 },
    { id: "x", label: '"><script>alert(1)</script>', community: 0, communityName: "Brand <Films>", fileType: null, sourceFile: null, degree: 1 },
  ],
  edges: [{ from: "a", to: "x", relation: "calls", confidence: "EXTRACTED" }],
  communities: [{ id: 0, name: "Brand <Films>", count: 1 }, { id: 1, name: "Agents Office Floor", count: 1 }],
  hyperedges: [],
};

const html = () => renderToStaticMarkup(createElement(GraphExplorer, { view }));

describe("GraphExplorer", () => {
  it("labels the canvas with the graph's size", () => {
    expect(html()).toContain('role="img"');
    expect(html()).toContain('aria-label="Graphify grafiği: 2 düğüm, 1 kenar, 2 topluluk"');
  });

  it("starts with search, an empty node panel, every community checked and the stats", () => {
    const out = html();
    expect(out).toContain('placeholder="Düğüm ara…"');
    expect(out).toContain("İncelemek için bir düğüme tıkla");
    expect(out).toContain("Tümünü seç");
    expect(out).toContain("Agents Office Floor");
    expect(out.match(/type="checkbox"[^>]*checked/g)).toHaveLength(3); // select all + two communities
    expect(out).toContain("2 düğüm · 1 kenar · 2 topluluk");
  });

  it("colours legend dots with graphify's palette", () => {
    expect(html()).toContain("background-color:#4E79A7");
    expect(html()).toContain("background-color:#F28E2B");
  });

  it("escapes names that come from scanned files", () => {
    const out = html();
    expect(out).not.toContain("<Films>");
    expect(out).toContain("Brand &lt;Films&gt;");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/panel/graph-explorer.test.ts`
Expected: FAIL, cannot resolve `@/components/panel/graphify/graph-explorer`.

- [ ] **Step 3: Write minimal implementation**

```tsx
// src/components/panel/graphify/graph-explorer.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { communityColor, neighbourIds, searchNodes, type GraphView } from "@/lib/graphify/view";
import type { GraphNetwork } from "./graph-network";

const heading = "text-xs uppercase tracking-wider text-mute";
const rowButton = "block w-full truncate rounded px-1.5 py-0.5 text-left text-xs hover:bg-surface focus-visible:outline focus-visible:outline-cyan";

/** graphify's graph.html in the panel: the graph on the left, search, node info and communities on the right. */
export function GraphExplorer({ view }: { view: GraphView }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const networkRef = useRef<GraphNetwork | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useState<ReadonlySet<number>>(new Set());

  const byId = useMemo(() => new Map(view.nodes.map((n) => [n.id, n])), [view]);
  const matches = useMemo(() => searchNodes(view.nodes, query), [view, query]);
  const node = selected ? byId.get(selected) : undefined;
  const neighbours = useMemo(() => (selected ? neighbourIds(view.edges, selected) : []), [view, selected]);
  const stats = `${view.nodes.length} düğüm · ${view.edges.length} kenar · ${view.communities.length} topluluk`;

  // vis-network lives only in the browser and is loaded on demand, like the office floor's Pixi scene.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    (async () => {
      const { createGraphNetwork } = await import("./graph-network");
      if (cancelled) return;
      networkRef.current = createGraphNetwork(host, view, setSelected);
    })().catch((error) => console.error("[graph-explorer]", error));
    return () => {
      cancelled = true;
      networkRef.current?.destroy();
      networkRef.current = null;
    };
  }, [view]);

  useEffect(() => {
    networkRef.current?.setHiddenCommunities(hidden);
  }, [hidden]);

  const focus = (id: string) => {
    networkRef.current?.focus(id);
    setSelected(id);
  };
  const toggle = (id: number) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const allShown = hidden.size === 0;
  const someHidden = hidden.size > 0 && hidden.size < view.communities.length;

  return (
    <div className="grid overflow-hidden rounded-lg border border-rule bg-night lg:h-[75vh] lg:grid-cols-[1fr_280px]">
      <div
        ref={hostRef}
        role="img"
        aria-label={`Graphify grafiği: ${view.nodes.length} düğüm, ${view.edges.length} kenar, ${view.communities.length} topluluk`}
        className="h-[60vh] min-h-0 lg:h-full"
      />
      <aside className="flex min-h-0 flex-col border-t border-rule bg-deep lg:border-t-0 lg:border-l">
        <div className="border-b border-rule p-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Düğüm ara…"
            aria-label="Düğüm ara"
            autoComplete="off"
            className="w-full rounded-md border border-field bg-night px-2.5 py-1.5 text-sm text-ink outline-none focus:border-cyan"
          />
          {matches.length > 0 && (
            <ul className="mt-2 max-h-36 overflow-y-auto">
              {matches.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={`${rowButton} border-l-[3px] pl-2 text-ink`}
                    style={{ borderLeftColor: communityColor(n.community) }}
                    onClick={() => { focus(n.id); setQuery(""); }}
                  >
                    {n.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <section className="min-h-36 border-b border-rule p-3.5" aria-labelledby="dugum-bilgisi">
          <h3 id="dugum-bilgisi" className={heading}>Düğüm bilgisi</h3>
          {node ? (
            <div className="mt-2 grid gap-1 text-sm text-mute">
              <p className="font-semibold text-ink">{node.label}</p>
              {node.fileType && <p>Tür: {node.fileType}</p>}
              <p>Topluluk: {node.communityName}</p>
              <p className="break-all">Kaynak: {node.sourceFile ?? "-"}</p>
              <p>Derece: {node.degree}</p>
              {neighbours.length > 0 && (
                <>
                  <p className="mt-2 text-xs">Komşular ({neighbours.length})</p>
                  <ul className="max-h-40 overflow-y-auto">
                    {neighbours.map((id) => {
                      const nb = byId.get(id);
                      return (
                        <li key={id}>
                          <button
                            type="button"
                            className={`${rowButton} border-l-[3px] text-ink`}
                            style={{ borderLeftColor: nb ? communityColor(nb.community) : "#555" }}
                            onClick={() => focus(id)}
                          >
                            {nb?.label ?? id}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm italic text-mute">İncelemek için bir düğüme tıkla</p>
          )}
        </section>

        <section className="min-h-0 flex-1 overflow-y-auto p-3" aria-labelledby="topluluklar">
          <h3 id="topluluklar" className={heading}>Topluluklar</h3>
          <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-mute hover:text-ink">
            <input
              type="checkbox"
              checked={allShown}
              ref={(el) => { if (el) el.indeterminate = someHidden; }}
              onChange={() => setHidden(allShown ? new Set(view.communities.map((c) => c.id)) : new Set())}
              className="accent-cyan"
            />
            Tümünü seç
          </label>
          <ul className="mt-1">
            {view.communities.map((c) => (
              <li key={c.id}>
                <label className={`flex cursor-pointer items-center gap-2 py-1 text-xs hover:bg-surface ${hidden.has(c.id) ? "opacity-35" : ""}`}>
                  <input type="checkbox" checked={!hidden.has(c.id)} onChange={() => toggle(c.id)} className="accent-cyan" />
                  <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: communityColor(c.id) }} />
                  <span className="flex-1 truncate text-ink">{c.name}</span>
                  <span className="text-mute">{c.count}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <p className="border-t border-rule px-3.5 py-2.5 text-xs text-mute">{stats}</p>
      </aside>
    </div>
  );
}
```

If React's static renderer writes the dot colour as `background-color:#4E79A7` the test passes as is. If it lowercases the colour, use case-insensitive regexes in the test (`/background-color:#4e79a7/i`) and do not change the component.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/panel/graph-explorer.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Lint and typecheck**

Run: `npm run lint` and `npm run typecheck`
Expected: clean. If `react-hooks` lint objects to the callback ref setting `indeterminate`, move it into a `useRef` + `useEffect` on `someHidden`.

- [ ] **Step 6: Commit**

```bash
git add src/components/panel/graphify/graph-explorer.tsx tests/panel/graph-explorer.test.ts
git commit -m "feat(panel): graphify's graph explorer with search, node info and communities

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Put the graph on /panel/graphify

**Files:**
- Modify: `src/app/(panel)/panel/graphify/page.tsx`
- Test: `tests/panel/graphify-page.test.ts`

**Interfaces:**
- Consumes: `GRAPH_BUCKET`, `GRAPH_OBJECT`, `parseGraphView`, `GraphView` (Task 2); `GraphExplorer` (Task 5); existing `SkillCard`, `requireRole`, `INTERNAL_ROLES`, `createSupabaseServerClient`.
- Produces: the page; nothing else depends on it.

- [ ] **Step 1: Update the test mock and write the failing tests**

In `tests/panel/graphify-page.test.ts`:

1. Add to the hoisted `state`: `download: { data: null as null | { text: () => Promise<string> }, error: null as null | { message: string } }, downloads: [] as string[][]`.
2. Give the mocked client a `storage` member next to `from`:

```ts
    storage: {
      from: (bucket: string) => ({
        download: async (path: string) => {
          state.downloads.push([bucket, path]);
          return state.download;
        },
      }),
    },
```

3. Mock the explorer so the test does not need vis or a DOM, after the other `vi.mock` calls:

```ts
vi.mock("@/components/panel/graphify/graph-explorer", () => ({
  GraphExplorer: ({ view }: { view: { nodes: unknown[] } }) => `[explorer ${view.nodes.length}]`,
}));
```

4. In `beforeEach`, add `s.downloads = [];` and set a valid graph:

```ts
    const graph = {
      builtAt: "2026-10-07T00:00:00.000Z", commit: null,
      nodes: [{ id: "a", label: "scene.ts", community: 0, communityName: "Office", fileType: "code", sourceFile: null, degree: 0 }],
      edges: [], communities: [{ id: 0, name: "Office", count: 1 }], hyperedges: [],
    };
    s.download = { data: { text: async () => JSON.stringify(graph) }, error: null };
```

5. Replace the test `"shows what Graf learned from the repo apart from what it learned about this site"` with:

```ts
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
  ])("shows how to build the graph when %s", async (_, download) => {
    s.download = download();
    const html = renderToStaticMarkup(await GraphifyPage());
    expect(html).not.toContain("[explorer");
    expect(html).toContain("Grafik henüz yüklenmedi.");
    expect(html).toContain("graphify extract . --code-only");
    expect(html).toContain("npm run agent:learn");
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/panel/graphify-page.test.ts`
Expected: FAIL. `downloads` is empty, and the page still renders "31 bağlantı".

- [ ] **Step 3: Write the implementation**

Replace `src/app/(panel)/panel/graphify/page.tsx` with:

```tsx
import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { GRAPH_BUCKET, GRAPH_OBJECT, parseGraphView, type GraphView } from "@/lib/graphify/view";
import { SkillCard } from "@/components/panel/agent-skills";
import { GraphExplorer } from "@/components/panel/graphify/graph-explorer";

export const metadata = { title: "Graphify" };

const REPO_URL = "https://github.com/Graphify-Labs/graphify";
// What graphify is comes from its README (learned in the panel); what it found in this site's
// code is the graph `npm run agent:learn` uploads from a local run.
const REPO_SKILL = "graphify-repo";

/** The uploaded graph, or null when there is none yet or it cannot be read. */
async function loadGraph(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>): Promise<GraphView | null> {
  const { data, error } = await supabase.storage.from(GRAPH_BUCKET).download(GRAPH_OBJECT);
  if (error || !data) return null;
  try {
    return parseGraphView(JSON.parse(await data.text()));
  } catch {
    return null;
  }
}

export default async function GraphifyPage() {
  await requireRole(INTERNAL_ROLES, "/panel/graphify");
  const supabase = await createSupabaseServerClient();
  const [{ data: skills }, { data: agents }, { data: memories }, graph] = await Promise.all([
    supabase
      .from("agent_skills")
      .select("id, agent_id, skill_key, name, description, source_url, status, learned_at, learn_via")
      .in("skill_key", [REPO_SKILL])
      .order("created_at"),
    supabase.from("agents").select("id, name").order("desk_slot"),
    supabase.from("memories").select("agent_id, key, content").like("key", `${REPO_SKILL}:%`).order("key"),
    loadGraph(supabase),
  ]);
  const nameOf = new Map((agents ?? []).map((a) => [a.id, a.name]));
  const repoSkills = skills ?? [];
  const refresh = (
    <>
      <code className="whitespace-nowrap">graphify extract . --code-only</code>, ardından{" "}
      <code className="whitespace-nowrap">npm run agent:learn</code>
    </>
  );

  return (
    <div className="grid gap-12">
      <section aria-labelledby="graphify-baslik">
        <h1 id="graphify-baslik" className="t-h2">Graphify</h1>
        <p className="mt-4 max-w-2xl text-mute">
          Kodu ve dokümanları sorgulanabilir bir bilgi grafiğine çeviren açık kaynak bir araç (Apache-2.0).
          Kaynak:{" "}
          <a href={REPO_URL} className="underline decoration-rule underline-offset-4 hover:text-cyan" rel="noreferrer" target="_blank">
            Graphify-Labs/graphify
          </a>
        </p>
      </section>

      <section aria-labelledby="site-grafigi-baslik">
        <h2 id="site-grafigi-baslik" className="t-h3">Bu sitenin grafiği</h2>
        {graph ? (
          <>
            <p className="mt-2 text-mute">Yenilemek için repo kökünde {refresh}.</p>
            <div className="mt-4">
              <GraphExplorer view={graph} />
            </div>
          </>
        ) : (
          <p className="mt-2 text-mute">Grafik henüz yüklenmedi. Repo kökünde {refresh} çalıştırın.</p>
        )}
      </section>

      <section aria-labelledby="repo-baslik">
        <h2 id="repo-baslik" className="t-h3">Repo hakkında</h2>
        <p className="mt-2 text-mute">Reponun README&apos;sinden öğrenilenler. &quot;Yeniden öğret&quot; README&apos;yi tekrar okur.</p>
        {repoSkills.length > 0 ? (
          <ul className="mt-4 grid gap-4">
            {repoSkills.map((skill) => (
              <li key={skill.id}>
                <SkillCard agentName={nameOf.get(skill.agent_id) ?? "Ajan"} skill={skill} memories={memories ?? []} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-mute">Henüz hiçbir ajana Graphify reposu yeteneği verilmedi.</p>
        )}
      </section>
    </div>
  );
}
```

- [ ] **Step 4: Update the filter test**

The page no longer reads the site skill or its memories. In `"reads only the graphify skills and their memories"`, change the expectations to:

```ts
    expect(s.filters).toContainEqual(["in", "skill_key", ["graphify-repo"]]);
    expect(s.filters).toContainEqual(["like", "key", "graphify-repo:%"]);
```

and rename the test to `"reads only the graphify repo skill and its memories"`. The `"is staff only…"` test still holds: `loadGraph` runs only after `requireRole`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run tests/panel/graphify-page.test.ts`
Expected: PASS.

- [ ] **Step 6: Full suite, lint, typecheck**

Run: `npm test && npm run lint && npm run typecheck`
Expected: all green. If `tests/panel/pages.test.ts` renders `/panel/graphify` through a client mock without `storage`, add the same `storage.from().download()` stub there returning `{ data: null, error: { message: "x" } }`.

- [ ] **Step 7: Commit**

```bash
git add "src/app/(panel)/panel/graphify/page.tsx" tests/panel/graphify-page.test.ts
git commit -m "feat(panel): show graphify's interactive graph on the Graphify tab

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`tests/panel/graphify-page.test.ts` already had uncommitted edits before this plan. They belong to the same page, so commit them together and say so in the report.

---

### Task 7: Browser verification

**Files:** none (verification only).

- [ ] **Step 1: Run the app**

Run: `npm run dev` (in the background), then sign in as `team@orkeflow.test` with `SEED_PASSWORD` and open `http://localhost:3000/panel/graphify`.

- [ ] **Step 2: Check against graph.html**

Open `graphify-out/graph.html` in a second tab and compare. Check each of these:
- The graph settles and stops moving; colours, sizes and labelled hubs match graph.html.
- Search for `scene` → click a result: the graph zooms there and the sidebar shows Tür / Topluluk / Kaynak / Derece / Komşular.
- Click a neighbour: it focuses that node.
- Untick one community: its nodes disappear and "Tümünü seç" becomes indeterminate. Untick "Tümünü seç": everything hides. Tick it: everything returns.
- Hyperedge shading with labels is visible (e.g. "Panel foundation task dependency chain").
- Resize to 390 px wide: the sidebar sits under the graph, with no horizontal page scroll.
- No errors in the console.

- [ ] **Step 3: Check denial**

Sign in as `client@orkeflow.test` and open `/panel/graphify`. Expect the not-found/denied behaviour that the other staff pages show.

- [ ] **Step 4: Report**

Report the results of each check above. Include a screenshot of the page next to graph.html.
