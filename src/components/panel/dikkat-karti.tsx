import Link from "next/link";

/** One thing that waits on the owner, as a link card. Colours come from the panel tokens only. */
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
