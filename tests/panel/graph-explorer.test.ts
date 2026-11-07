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
    expect(html()).toMatch(/background-color:#4E79A7/i);
    expect(html()).toMatch(/background-color:#F28E2B/i);
  });

  it("escapes names that come from scanned files", () => {
    const out = html();
    expect(out).not.toContain("<Films>");
    expect(out).toContain("Brand &lt;Films&gt;");
  });
});
