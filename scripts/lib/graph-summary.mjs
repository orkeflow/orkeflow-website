// Turns a graphify graph.json into a few memories an agent can keep.
// Tolerates both node-link layouts graphify has used: { nodes, links } and { nodes, edges },
// with edge ends given as ids or as node objects.

const nodeId = (end) => (end && typeof end === "object" ? end.id : end);
const nodeLabel = (node) => String(node.label ?? node.name ?? node.id);

/**
 * @param {unknown} graph parsed graph.json
 * @param {{ top?: number }} [options] how many of the most connected concepts to keep
 * @returns {{ nodes: number, edges: number, overview: string,
 *   concepts: Array<{ label: string, links: number, detail: string }> }}
 */
export function summarizeGraph(graph, { top = 8 } = {}) {
  const nodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
  const edges = Array.isArray(graph?.links) ? graph.links : Array.isArray(graph?.edges) ? graph.edges : [];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const neighbours = new Map(nodes.map((n) => [n.id, []]));

  for (const edge of edges) {
    const from = nodeId(edge.source);
    const to = nodeId(edge.target);
    if (!byId.has(from) || !byId.has(to) || from === to) continue;
    const relation = edge.relation ?? edge.type ?? edge.label ?? "bağlı";
    neighbours.get(from).push({ id: to, relation });
    neighbours.get(to).push({ id: from, relation });
  }

  // Most connected first; ties broken by label so the result is stable between runs.
  const ranked = nodes
    .map((n) => ({ node: n, links: neighbours.get(n.id) }))
    .sort((a, b) => b.links.length - a.links.length || nodeLabel(a.node).localeCompare(nodeLabel(b.node)))
    .slice(0, Math.max(0, top));

  const concepts = ranked.map(({ node, links }) => {
    const seen = new Set();
    const related = [];
    for (const { id, relation } of links) {
      const label = nodeLabel(byId.get(id));
      if (seen.has(label)) continue;
      seen.add(label);
      related.push(`${label} (${relation})`);
      if (related.length === 5) break;
    }
    const where = node.source_file ?? node.file ?? node.path;
    const detail = [
      `${links.length} bağlantı`,
      where ? `kaynak: ${where}` : null,
      related.length ? `ilişkiler: ${related.join(", ")}` : null,
    ].filter(Boolean).join(" · ");
    return { label: nodeLabel(node), links: links.length, detail };
  });

  const overview =
    `${nodes.length} kavram, ${edges.length} ilişki. ` +
    (concepts.length ? `Merkezdekiler: ${concepts.slice(0, 3).map((c) => c.label).join(", ")}.` : "");
  return { nodes: nodes.length, edges: edges.length, concepts, overview };
}
