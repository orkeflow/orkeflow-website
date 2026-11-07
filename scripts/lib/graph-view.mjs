// Slims a graphify graph.json down to what the panel's graph view draws (see
// src/lib/graphify/view.ts for the same shape in TypeScript). Ids become strings, edges to
// unknown nodes and self-loops are dropped, and degree is counted from the edges that are left.

const endId = (end) => String(end && typeof end === "object" ? end.id : end);
const OTHER = { id: -1, name: "Diğer" };

/**
 * @param {unknown} graph parsed graph.json ({ nodes, links } or { nodes, edges })
 * @param {{ builtAt?: string }} [options]
 * @returns {import("../../src/lib/graphify/view").GraphView}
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
