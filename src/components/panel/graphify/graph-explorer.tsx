"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { communityColor, neighbourIds, searchNodes, type GraphView } from "@/lib/graphify/view";
import type { GraphNetwork } from "./graph-network";

const heading = "text-xs uppercase tracking-wider text-mute";
const rowButton =
  "block w-full truncate rounded px-1.5 py-0.5 text-left text-xs hover:bg-surface focus-visible:outline focus-visible:outline-cyan";

/** graphify's graph.html in the panel: the graph on the left, search, node info and communities on the right. */
export function GraphExplorer({ view }: { view: GraphView }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const networkRef = useRef<GraphNetwork | null>(null);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useState<ReadonlySet<number>>(() => new Set());
  // The network is built once per uploaded graph; these refs hand it the latest view and legend state.
  const viewRef = useRef(view);
  const hiddenRef = useRef(hidden);

  const byId = useMemo(() => new Map(view.nodes.map((n) => [n.id, n])), [view]);
  const matches = useMemo(() => searchNodes(view.nodes, query), [view, query]);
  const neighbours = useMemo(() => (selected ? neighbourIds(view.edges, selected) : []), [view, selected]);
  const node = selected ? byId.get(selected) : undefined;
  const stats = `${view.nodes.length} düğüm · ${view.edges.length} kenar · ${view.communities.length} topluluk`;
  const allShown = hidden.size === 0;
  const someHidden = hidden.size > 0 && hidden.size < view.communities.length;

  useEffect(() => {
    viewRef.current = view;
    hiddenRef.current = hidden;
  });

  // vis-network lives only in the browser and is loaded on demand, like the office floor's Pixi scene.
  // Keyed on builtAt, not object identity: a revalidated page (say, after "Yeniden öğret") passes an
  // equal graph, and rebuilding it would rerun the layout and lose the user's zoom.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    (async () => {
      const { createGraphNetwork } = await import("./graph-network");
      if (cancelled) return;
      // Communities hidden before the network existed start hidden too.
      networkRef.current = createGraphNetwork(host, viewRef.current, setSelected, hiddenRef.current);
    })().catch((error) => console.error("[graph-explorer]", error));
    return () => {
      cancelled = true;
      networkRef.current?.destroy();
      networkRef.current = null;
    };
  }, [view.builtAt]);

  useEffect(() => {
    networkRef.current?.setHiddenCommunities(hidden);
  }, [hidden]);

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = someHidden;
  }, [someHidden]);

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
                    onClick={() => {
                      focus(n.id);
                      setQuery("");
                    }}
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
              ref={selectAllRef}
              type="checkbox"
              checked={allShown}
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
