"use client";

import { useEffect, useRef, useState } from "react";
import { workflowSamples, type WorkflowSample } from "@/content/home";
import { BrandMark } from "./brand-logo";
import { Refresh } from "./icons";
import { track } from "@/lib/analytics";

const STEP_DELAYS = [0, 950, 1950, 2950];
const FLAP_CHARS = "abcçdefgğhıijklmnoöprsştuüvyz";

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/**
 * Status-board cell: when its value changes, characters cascade left to
 * right before settling (split-flap board). Keyed by text so React never
 * reconciles a node the animation wrote to. Screen readers get the final
 * value from the sibling sr-only text.
 */
function FlapText({ text, animate }: { text: string; animate: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !animate) return;
    const perChar = 26;
    const settle = 160;
    const total = text.length * perChar + settle;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      // rAF timestamps can precede `start`; clamp so the index never goes negative.
      const elapsed = Math.max(0, now - start);
      let out = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === " " || elapsed >= i * perChar + settle) {
          out += ch;
        } else {
          const r = FLAP_CHARS[(Math.floor(elapsed / 45) + i * 7) % FLAP_CHARS.length];
          out += ch === ch.toLocaleUpperCase("tr") ? r.toLocaleUpperCase("tr") : r;
        }
      }
      el.textContent = out;
      if (elapsed < total) frame = requestAnimationFrame(tick);
      else el.textContent = text;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, animate]);

  return (
    <span ref={ref} aria-hidden="true">
      {text}
    </span>
  );
}

type StepView = {
  name: string;
  node: "in" | "process" | "agent" | "out";
  status: string;
  detail: string;
};

function buildSteps(sample: WorkflowSample, reached: number, running: boolean): StepView[] {
  const state = (index: number, done: string) =>
    reached > index ? done : running && reached === index ? "İşleniyor" : "Bekliyor";
  return [
    {
      name: "Talep alındı",
      node: "in",
      status: state(0, sample.channel),
      detail: reached > 0 ? sample.message : "Örnek talep akışa alınacak.",
    },
    {
      name: "Sınıflandırıldı",
      node: "process",
      status: state(1, sample.category),
      detail:
        reached > 1
          ? "Talep metni okunarak önceden tanımlı türlerden birine yerleştirildi."
          : "Talebin türü belirlenecek.",
    },
    {
      name: "Ajan değerlendirmesi",
      node: "agent",
      status: state(2, "Değerlendirildi"),
      detail: reached > 2 ? sample.agentNote : "Eksik bilgi ve sonraki adım kontrol edilecek.",
    },
    {
      name: "Sonuç",
      node: "out",
      status: state(3, sample.outcome),
      detail: reached > 3 ? sample.outcomeDetail : "Sonuç burada görünecek.",
    },
  ];
}

const nodeClass: Record<StepView["node"], string> = {
  in: "stage-in",
  process: "stage-process",
  agent: "stage-agent",
  out: "stage-agent",
};

export function WorkflowExample({ initialSampleId }: { initialSampleId?: string }) {
  const reduced = usePrefersReducedMotion();
  const [sampleId, setSampleId] = useState(initialSampleId ?? workflowSamples[0].id);
  // Number of completed steps: 0 = idle, 4 = done. `running` while timers fire.
  const [completed, setCompleted] = useState(0);
  const [running, setRunning] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const timers = useRef<number[]>([]);
  const sample = workflowSamples.find((s) => s.id === sampleId) ?? workflowSamples[0];

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => clearTimers, []);

  function run() {
    clearTimers();
    setCompleted(0);
    setRunning(true);
    setAnnouncement("Örnek çalışıyor.");
    STEP_DELAYS.forEach((delay, index) => {
      const id = window.setTimeout(() => {
        setCompleted(index + 1);
        if (index === STEP_DELAYS.length - 1) {
          setRunning(false);
          setAnnouncement(`Örnek tamamlandı. Sonuç: ${sample.outcome}. ${sample.outcomeDetail}`);
          track("workflow_example_complete", { sample: sample.id });
        }
      }, delay + 450);
      timers.current.push(id);
    });
  }

  function reset() {
    clearTimers();
    setRunning(false);
    setCompleted(0);
    setAnnouncement("Örnek sıfırlandı.");
  }

  function choose(id: string) {
    if (running) return;
    setSampleId(id);
    setCompleted(0);
    setAnnouncement("");
  }

  const reached = completed;
  const steps = buildSteps(sample, reached, running);
  const done = completed === 4 && !running;

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
      <fieldset className="lg:col-span-4" disabled={running}>
        <legend className="t-h3">Bir örnek talep seçin</legend>
        <p className="mt-2 text-[0.98rem] text-mute">
          Talepler örnek amaçlı yazılmıştır; gerçek kişi veya şirket bilgisi içermez.
        </p>
        <div className="mt-6 grid gap-3">
          {workflowSamples.map((s) => (
            <label key={s.id} className="sample-option">
              <input
                type="radio"
                name="workflow-sample"
                value={s.id}
                checked={s.id === sampleId}
                onChange={() => choose(s.id)}
                className="sample-option__input"
              />
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className="ring sample-option__ring" />
                <span className="font-medium text-ink">{s.label}</span>
                <span className="t-label">{s.channel}</span>
              </span>
              <span className="mt-1.5 block text-[0.95rem] leading-snug text-mute">{s.message}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="lg:col-span-8">
        <div className="board" data-done={done || undefined}>
          <p className="board__caption">
            <span aria-hidden="true" className="ring stage-agent" />
            Etkileşimli örnek — gerçek sistemlere veri göndermez
          </p>
          <div aria-hidden="true" className="board__head">
            <span>Adım</span>
            <span>Durum</span>
            <span className="hidden md:block">Ayrıntı</span>
          </div>
          <ol className="board__rows">
            {steps.map((step, index) => {
              const isDone = reached > index;
              const isActive = running && reached === index;
              return (
                <li
                  key={step.name}
                  className="board__row"
                  data-state={isDone ? "done" : isActive ? "active" : "waiting"}
                >
                  <span className={`board__node ${nodeClass[step.node]}`} aria-hidden="true">
                    {step.node === "agent" ? (
                      <BrandMark size={36} className="board__mark" />
                    ) : (
                      <span className={`ring ring-lg ${isDone ? "ring-filled" : ""}`} />
                    )}
                    {index < steps.length - 1 ? (
                      <span className="board__link">
                        <span className="board__link-fill" data-on={isDone || undefined} />
                      </span>
                    ) : null}
                  </span>
                  <span className="board__name">{step.name}</span>
                  <span className={`board__cell board__cell--${step.node}`}>
                    <FlapText key={step.status} text={step.status} animate={!reduced && step.status !== "Bekliyor"} />
                    <span className="sr-only">{step.status}</span>
                  </span>
                  <span className="board__detail">{step.detail}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-primary" onClick={run} disabled={running}>
            {running ? "Örnek çalışıyor" : done ? "Örneği yeniden çalıştır" : "Örneği çalıştır"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={reset}
            disabled={completed === 0 && !running}
          >
            <Refresh size={18} />
            Sıfırla
          </button>
        </div>

        <p className="mt-6 max-w-[68ch] text-[0.95rem] text-mute">
          Gerçek bir kurulumda sonuç adımı, ekibinizin onayıyla ilerler.
        </p>

        <p className="sr-only" aria-live="polite" role="status">
          {announcement}
        </p>
      </div>
    </div>
  );
}
