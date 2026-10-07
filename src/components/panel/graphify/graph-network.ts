// The browser half of the graph view: vis-network with graphify graph.html's options, plus its
// hyperedge shading. Loaded on demand by graph-explorer.tsx, like office/scene.ts.
import { DataSet, Network } from "vis-network/standalone";
import { convexHull, expandHull, toVisEdges, toVisNodes, type GraphView, type Point, type VisEdge, type VisNode } from "@/lib/graphify/view";

export interface GraphNetwork {
  focus(id: string, scale?: number): void;
  setHiddenCommunities(hidden: ReadonlySet<number>): void;
  destroy(): void;
}

export function createGraphNetwork(
  host: HTMLElement,
  view: GraphView,
  onSelect: (id: string | null) => void,
  hidden: ReadonlySet<number> = new Set(),
): GraphNetwork {
  const nodes = new DataSet<VisNode>(toVisNodes(view, hidden));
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
      nodes.update(view.nodes.map((n) => ({ id: n.id, hidden: hidden.has(n.community) })));
    },
    destroy() {
      network.destroy();
    },
  };
}
