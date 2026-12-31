import { Reveal } from "@/components/landing/reveal";
import { MiniFlow } from "@/components/landing/mini-flow";

/** Proof strip under the hero: the system running today and the next one. */
export function LiveSystem() {
  return (
    <section aria-label="Şu an canlıda" className="border-y border-[#111111]/10 bg-[#FAF8F5] px-6 py-12 md:py-14">
      <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-[1.6fr_1fr]">
        <Reveal className="flex flex-col gap-6 rounded-2xl border border-[#111111]/10 bg-white p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div className="max-w-md">
            <span className="inline-flex items-center gap-2 font-medium text-xs uppercase tracking-[0.25em] text-emerald-700">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Şu an canlıda
            </span>
            <h2 className="mt-3 font-semibold text-xl md:text-2xl text-[#111111]">Tezgah Yazılı Sipariş</h2>
            <p className="mt-2 text-sm md:text-base leading-relaxed text-[#111111]/70">
              Bayileriniz Telegram&apos;dan düğmelerle ya da yazarak sipariş verir; stok kontrol edilir, sipariş panele düşer.
            </p>
            <a href="/tezgah-yazili-siparis" className="mt-3 inline-block py-1.5 font-semibold text-sm text-[#E6531D] hover:underline">
              Nasıl çalıştığını görün <span aria-hidden="true">→</span>
            </a>
          </div>
          <div className="md:w-72 md:shrink-0 [&_.mini-flow]:mb-0">
            <MiniFlow stops={["Telegram", "Sipariş", "Panel"]} />
          </div>
        </Reveal>

        <Reveal delay={110} className="flex flex-col justify-between rounded-2xl border border-dashed border-[#111111]/20 p-6 md:p-8">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-full bg-[#E6531D]/10 px-3 py-1 font-medium text-xs uppercase tracking-wider text-[#E6531D]">
              Çok yakında
            </span>
            <svg aria-hidden="true" className="h-6 w-6 text-[#111111]/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path strokeLinecap="round" d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
            </svg>
          </div>
          <div className="mt-6">
            <h2 className="font-semibold text-lg md:text-xl text-[#111111]">Yapay zekâ ile sesli sipariş asistanı</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#111111]/65">
              Bayileriniz telefonda konuşarak sipariş verir; asistan dinler, anlar ve siparişi panele yazar.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
