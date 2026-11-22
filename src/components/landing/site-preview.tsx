import Image from "next/image";
import type { CSSProperties } from "react";
import { sampleSites, sampleSiteCover } from "@/content/sample-sites";

/**
 * A small browser window that cross-fades through the example site covers.
 * Pure CSS (landing-motion.css); reduced motion keeps the first cover.
 */
export function SitePreview() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-xl border border-[#111111]/10 bg-[#FAF8F5] shadow-xs">
      <div className="flex items-center gap-1.5 border-b border-[#111111]/10 px-3 py-2">
        <span className="h-2 w-2 rounded-full bg-[#E6531D]/70" />
        <span className="h-2 w-2 rounded-full bg-[#111111]/15" />
        <span className="h-2 w-2 rounded-full bg-[#111111]/15" />
        <span className="ml-2 h-3 flex-1 rounded-full bg-[#111111]/5" />
      </div>
      <div className="site-preview relative aspect-[16/9]">
        {sampleSites.map((site, i) => (
          <span
            key={site.slug}
            className="site-preview-slide absolute inset-0"
            style={{ "--i": i, "--n": sampleSites.length } as CSSProperties}
          >
            <Image src={sampleSiteCover(site.slug)} alt={`${site.name} örnek web sitesi`} fill sizes="(min-width: 768px) 520px, 100vw" className="object-cover object-top" />
          </span>
        ))}
      </div>
    </div>
  );
}
