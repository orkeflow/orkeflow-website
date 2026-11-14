import Image from "next/image";
import { Reveal } from "@/components/landing/reveal";
import { sampleSites, sampleSiteCover, sampleSiteHref } from "@/content/sample-sites";

const tones = {
  light: {
    card: "border-[#111111]/10 bg-white hover:border-[#E6531D]/40",
    bar: "border-[#111111]/10 bg-[#FAF8F5]",
    dot: "bg-[#111111]/15",
    url: "bg-[#111111]/5 text-[#111111]/45",
    name: "text-[#111111]",
    text: "text-[#111111]/65",
    note: "text-[#111111]/45",
  },
  dark: {
    card: "border-rule bg-surface hover:border-[#E6531D]/50",
    bar: "border-rule bg-[#0b1324]",
    dot: "bg-white/15",
    url: "bg-white/5 text-white/40",
    name: "text-ink",
    text: "text-mute",
    note: "text-mute",
  },
} as const;

/** Gallery of the example sites; each card opens the live page in a new tab. */
export function SampleSites({ tone = "light" }: { tone?: keyof typeof tones }) {
  const t = tones[tone];

  return (
    <>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {sampleSites.map((site, i) => (
          <Reveal as="li" key={site.slug} delay={i * 90}>
            <a
              href={sampleSiteHref(site.slug)}
              target="_blank"
              rel="noopener"
              className={`group flex h-full flex-col overflow-hidden rounded-2xl border no-underline transition-colors ${t.card}`}
            >
              <span aria-hidden="true" className={`flex items-center gap-1.5 border-b px-3 py-2 ${t.bar}`}>
                <span className={`h-2 w-2 rounded-full ${t.dot}`} />
                <span className={`h-2 w-2 rounded-full ${t.dot}`} />
                <span className={`h-2 w-2 rounded-full ${t.dot}`} />
                <span className={`ml-2 truncate rounded-full px-2.5 py-0.5 text-[0.65rem] ${t.url}`}>
                  /ornekler/{site.slug}
                </span>
              </span>
              <span className="relative block aspect-[16/10] overflow-hidden">
                <Image
                  src={sampleSiteCover(site.slug)}
                  alt={`${site.name} örnek sitesinin açılış ekranı`}
                  fill
                  sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
                />
              </span>
              <span className="flex flex-1 flex-col p-5">
                <span className="font-medium text-xs uppercase tracking-wider text-[#E6531D]">{site.sector}</span>
                <span className={`mt-1.5 font-semibold text-lg ${t.name}`}>{site.name}</span>
                <span className={`mt-1 text-sm leading-relaxed ${t.text}`}>{site.highlight}</span>
                <span className="mt-auto pt-4 font-semibold text-sm text-[#E6531D]">
                  Siteyi aç <span aria-hidden="true">↗</span>
                  <span className="sr-only"> (yeni sekmede açılır)</span>
                </span>
              </span>
            </a>
          </Reveal>
        ))}
      </ul>
      <p className={`mt-6 text-sm ${t.note}`}>Örnek tasarımlardır; işletmeler hayalidir.</p>
    </>
  );
}
