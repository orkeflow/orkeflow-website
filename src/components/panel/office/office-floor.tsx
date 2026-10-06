"use client";

import { useEffect, useRef, useState } from "react";
import { AGENT_STATUS_LABEL } from "@/lib/panel/labels";
import { MAX_SCALE, WORLD_H, WORLD_W } from "./layout";
import type { OfficeAgent, OfficeScene } from "./scene";

const POLL_MS = 15_000;

function isAgentList(value: unknown): value is OfficeAgent[] {
  return (
    Array.isArray(value) &&
    value.every(
      (a) => a && typeof a.id === "string" && typeof a.desk_slot === "number" && a.status in AGENT_STATUS_LABEL,
    )
  );
}

export function OfficeFloor({ initialAgents }: { initialAgents: OfficeAgent[] }) {
  const [agents, setAgents] = useState(initialAgents);
  // A server action (a new agent, say) re-renders the page with a fresh list: take it over at once.
  const [serverAgents, setServerAgents] = useState(initialAgents);
  if (serverAgents !== initialAgents) {
    setServerAgents(initialAgents);
    setAgents(initialAgents);
  }
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<OfficeScene | null>(null);
  const agentsRef = useRef(agents);

  // Pixi lives only in the browser and is loaded on demand, so it stays out of the server bundle.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let observer: ResizeObserver | null = null;

    (async () => {
      const { createOfficeScene } = await import("./scene");
      if (cancelled) return;
      const scene = await createOfficeScene(host, {
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        fontFamily: getComputedStyle(host).fontFamily,
      });
      if (cancelled) {
        scene.destroy();
        return;
      }
      sceneRef.current = scene;
      scene.setAgents(agentsRef.current);
      const fit = () => {
        host.style.height = `${scene.resize(host.clientWidth)}px`;
      };
      fit();
      observer = new ResizeObserver(fit);
      observer.observe(host);
    })().catch((error) => console.error("[office-floor]", error));

    return () => {
      cancelled = true;
      observer?.disconnect();
      sceneRef.current?.destroy();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    agentsRef.current = agents;
    sceneRef.current?.setAgents(agents);
  }, [agents]);

  // Keep the floor live while the tab is visible; a failed poll keeps the last known state.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const poll = async () => {
      try {
        const res = await fetch("/api/panel/agents", { cache: "no-store" });
        if (!res.ok) return;
        const body: unknown = await res.json();
        const list = (body as { agents?: unknown }).agents;
        if (isAgentList(list)) setAgents(list);
      } catch {
        // Offline or navigating away; the next tick tries again.
      }
    };
    const start = () => {
      clearInterval(timer);
      if (document.visibilityState !== "visible") return;
      timer = setInterval(poll, POLL_MS);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") void poll();
      start();
    };
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <>
      <div
        ref={hostRef}
        aria-hidden="true"
        className="mt-6 w-full overflow-hidden rounded-lg border border-rule bg-night"
        style={{ aspectRatio: `${WORLD_W} / ${WORLD_H}`, maxWidth: WORLD_W * MAX_SCALE }}
      />
      <ul className="mt-6 grid gap-2" aria-label="Agent listesi">
        {agents.map((agent) => (
          <li key={agent.id} className="text-ink">
            {agent.name} <span className="text-mute">· {agent.title} · {AGENT_STATUS_LABEL[agent.status]}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
