import Link from "next/link";
import type { Ton } from "@/lib/musteri/etiketler";

// Small read-only pieces shared by the Yönetim and Müşteri Listesi pages. Colours come from the panel tokens only.

export function Sayac({ etiket, deger, ipucu }: { etiket: string; deger: string; ipucu?: string }) {
  return (
    <div className="rounded-[6px] border border-rule bg-deep p-4">
      <dt className="text-sm text-mute">{etiket}</dt>
      <dd className="mt-1 text-2xl tabular-nums text-ink">{deger}</dd>
      {ipucu ? <dd className="mt-1 text-xs text-mute">{ipucu}</dd> : null}
    </div>
  );
}

const TON_SINIFI: Record<Ton, string> = {
  vurgu: "border-[var(--tag-border)] bg-[var(--tag-bg)] text-cyan-ink",
  normal: "border-rule bg-surface text-ink",
  soluk: "border-rule bg-deep text-mute",
};

export function DurumEtiketi({ metin, ton }: { metin: string; ton: Ton }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs ${TON_SINIFI[ton]}`}>
      {metin}
    </span>
  );
}

/** A score as a number and a thin bar; the bar is decoration, the number carries the meaning. */
export function PuanCubugu({ puan, enCok = 100, genis = false }: { puan: number; enCok?: number; genis?: boolean }) {
  const oran = Math.max(0, Math.min(100, Math.round((puan / enCok) * 100)));
  return (
    <span className={`inline-flex items-center gap-2 ${genis ? "w-full" : ""}`}>
      <span className="tabular-nums text-ink">{puan}{enCok !== 100 ? ` / ${enCok}` : ""}</span>
      <span aria-hidden="true" className={`h-1.5 overflow-hidden rounded-full bg-surface ${genis ? "flex-1" : "w-16"}`}>
        <span className="block h-full rounded-full bg-cyan" style={{ width: `${oran}%` }} />
      </span>
    </span>
  );
}

/** One thing that waits on the owner, as a link card. */
export function DikkatKarti({ href, etiket, deger, aciklama, vurgu }: {
  href: string; etiket: string; deger: string; aciklama: string; vurgu: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group grid gap-1 rounded-[6px] border p-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-ink ${
        vurgu ? "border-[var(--tag-border)] bg-[var(--tag-bg)]" : "border-rule bg-deep hover:border-field"
      }`}
    >
      <span className="text-sm text-mute">{etiket}</span>
      <span className={`text-2xl tabular-nums ${vurgu ? "text-cyan-ink" : "text-ink"}`}>{deger}</span>
      <span className="text-sm text-mute group-hover:text-ink">{aciklama} →</span>
    </Link>
  );
}
