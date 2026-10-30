"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

interface Step {
  title: string;
  body: string;
}

/**
 * "Nasıl çalışır" rail: the orange line fills as the visitor scrolls, and
 * each step lights up when the fill reaches its dot. Reduced motion shows
 * the finished state through CSS (landing-motion.css).
 */
export function ProcessTimeline({ steps }: { steps: Step[] }) {
  const listRef = useRef<HTMLOListElement>(null);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [progress, setProgress] = useState(0);
  const [reached, setReached] = useState(0);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = list.getBoundingClientRect();
      // The fill head tracks a line 60% down the viewport.
      const head = window.innerHeight * 0.6 - rect.top;
      setProgress(Math.min(Math.max(head / rect.height, 0), 1));
      setReached(
        dotRefs.current.filter((dot) => {
          if (!dot) return false;
          return dot.getBoundingClientRect().top - rect.top <= head;
        }).length
      );
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <ol
      ref={listRef}
      className="relative ml-4 md:ml-8 pl-8 md:pl-12 space-y-14"
    >
      <span aria-hidden="true" className="absolute left-0 top-0 h-full w-0.5 bg-[#E6531D]/20" />
      <span
        aria-hidden="true"
        className="timeline-fill absolute left-0 top-0 h-full w-0.5 origin-top bg-[#E6531D]"
        style={{ transform: `scaleY(${progress})` }}
      />
      {steps.map((step, i) => {
        const lit = i < reached;
        return (
          <li
            key={step.title}
            className={`timeline-step relative${lit ? " is-lit" : ""}`}
            style={{ "--i": i } as CSSProperties}
          >
            <span
              ref={(el) => {
                dotRefs.current[i] = el;
              }}
              aria-hidden="true"
              className="timeline-dot absolute -left-[2.6rem] md:-left-[3.6rem] top-1 h-5 w-5 rounded-full"
            />
            <span className="font-semibold tabular-nums text-sm text-[#E6531D]">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-1 mb-2 font-semibold text-xl md:text-2xl text-[#111111]">
              {step.title}
            </h3>
            <p className="max-w-xl text-sm md:text-base text-[#111111]/70 leading-relaxed">
              {step.body}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
