"use client";

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";

/**
 * Tracks an element against the viewport.
 * - `seen` flips once and stays true (entrance animations).
 * - `inView` follows the viewport (pauses looping animations off screen).
 * Reduced-motion visitors never see the hidden state (see landing-motion.css).
 */
export function useInView<T extends Element>(threshold = 0.15) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold, rootMargin: "0px 0px -8% 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, seen, inView };
}

type RevealVariant = "up" | "fade" | "left" | "right";

interface RevealProps {
  as?: ElementType;
  variant?: RevealVariant;
  delay?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function Reveal({
  as: Tag = "div",
  variant = "up",
  delay = 0,
  className = "",
  style,
  children,
}: RevealProps) {
  const { ref, seen, inView } = useInView<HTMLElement>();

  return (
    <Tag
      ref={ref}
      data-inview={inView ? "true" : "false"}
      className={`reveal reveal-${variant}${seen ? " is-visible" : ""} ${className}`}
      style={{ ...style, "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
