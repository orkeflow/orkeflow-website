"use client";

import { useId, useState } from "react";
import type { Faq as FaqItem } from "@/content/types";
import { Plus } from "./icons";

/**
 * Disclosure list: each question is a button with aria-expanded and
 * aria-controls; answers stay in the HTML for search engines and are
 * removed from the accessibility tree while closed (visibility: hidden).
 */
export function Faq({ items, headingLevel = 3 }: { items: FaqItem[]; headingLevel?: 2 | 3 }) {
  const baseId = useId();
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const Heading = headingLevel === 2 ? "h2" : "h3";

  function toggle(index: number) {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  return (
    <div className="faq border-t border-rule">
      {items.map((item, index) => {
        const isOpen = open.has(index);
        const buttonId = `${baseId}-q${index}`;
        const panelId = `${baseId}-a${index}`;
        return (
          <div key={item.question} className="faq__item border-b border-rule" data-open={isOpen || undefined}>
            <Heading className="m-0">
              <button
                id={buttonId}
                type="button"
                className="faq__button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(index)}
              >
                <span>{item.question}</span>
                <span aria-hidden="true" className="faq__icon">
                  <Plus size={20} />
                </span>
              </button>
            </Heading>
            <div id={panelId} role="region" aria-labelledby={buttonId} className="faq__panel">
              <div className="faq__inner">
                <p className="measure pb-7 text-[#c4d0e0]">{item.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
