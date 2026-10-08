// The graph `npm run graph:upload` uploads (scripts/lib/graph-view.mjs builds it) and the pure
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
const listOf = (v: unknown, ok: (item: Record<string, unknown>) => boolean) =>
  Array.isArray(v) && v.every((item) => isRecord(item) && ok(item));

/** The uploaded object, checked field by field; anything else (old format, hand edits) is null. */
export function parseGraphView(value: unknown): GraphView | null {
  if (!isRecord(value) || !isString(value.builtAt) || !isStringOrNull(value.commit)) return null;
  const nodesOk = listOf(value.nodes, (n) =>
    isString(n.id) && isString(n.label) && Number.isInteger(n.community) && isString(n.communityName) &&
    isStringOrNull(n.fileType) && isStringOrNull(n.sourceFile) && Number.isInteger(n.degree));
  const edgesOk = listOf(value.edges, (e) => isString(e.from) && isString(e.to) && isString(e.relation) && isString(e.confidence));
  const communitiesOk = listOf(value.communities, (c) => Number.isInteger(c.id) && isString(c.name) && Number.isInteger(c.count));
  const hyperOk = listOf(value.hyperedges, (h) => isString(h.label) && Array.isArray(h.nodes) && h.nodes.every(isString));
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
  hidden?: boolean;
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

/** Nodes of communities in `hidden` start hidden, so a rebuilt network still matches the legend. */
export function toVisNodes(view: GraphView, hidden: ReadonlySet<number> = new Set()): VisNode[] {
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
      hidden: hidden.has(n.community),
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
