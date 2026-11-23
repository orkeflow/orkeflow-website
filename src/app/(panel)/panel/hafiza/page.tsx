import Link from "next/link";
import { requireRole } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { dateTimeFormat } from "@/lib/panel/yonetim";
import { HAFIZA_TURLERI, HAFIZA_TUR_ETIKETI, type HafizaTuru } from "@/lib/merkez/etiketler";
import { HafizaForm, HafizaSilForm } from "@/components/panel/merkez-forms";

export const metadata = { title: "Hafıza" };

type SearchParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
// PostgREST's or() syntax uses , ( ) and the ilike wildcard %; a search must not inject filters.
const temizArama = (q: string) => q.replace(/[,()%*\\]/g, "").trim().slice(0, 100);

export default async function HafizaPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(["owner"], "/panel/hafiza");
  const params = await searchParams;
  const turParam = first(params.tur);
  const tur = (HAFIZA_TURLERI as readonly string[]).includes(turParam) ? (turParam as HafizaTuru) : null;
  const arama = temizArama(first(params.q));

  const supabase = await createSupabaseServerClient();
  let query = supabase.from("hafiza").select("id, tur, konu, icerik, created_at, updated_at").eq("durum", "aktif");
  if (tur) query = query.eq("tur", tur);
  if (arama) query = query.or(`konu.ilike.%${arama}%,icerik.ilike.%${arama}%`);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(100);

  const link = (t: HafizaTuru | null) => {
    const p = new URLSearchParams();
    if (t) p.set("tur", t);
    if (arama) p.set("q", arama);
    const s = p.toString();
    return s ? `/panel/hafiza?${s}` : "/panel/hafiza";
  };

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="t-h2">Hafıza</h1>
        <p className="mt-2 text-mute">Ajanların bildiği her şey. Buraya yalnız senin onayladığın bilgi girer.</p>
      </div>

      <nav aria-label="Hafıza türleri" className="flex flex-wrap gap-2">
        {[null, ...HAFIZA_TURLERI].map((t) => (
          <Link key={t ?? "hepsi"} href={link(t)} aria-current={t === tur ? "page" : undefined}
            className={`rounded-[4px] px-3 py-2 text-sm ${t === tur ? "bg-surface text-ink" : "text-mute hover:text-ink"}`}>
            {t ? HAFIZA_TUR_ETIKETI[t] : "Hepsi"}
          </Link>
        ))}
      </nav>

      <form method="get" className="flex flex-wrap items-end gap-2">
        {tur ? <input type="hidden" name="tur" value={tur} /> : null}
        <label className="grid gap-1 text-sm text-mute">Ara<input name="q" defaultValue={arama} className="field-input" maxLength={100} /></label>
        <button type="submit" className="btn btn-ghost btn-sm">Ara</button>
      </form>

      {error || !data ? (
        <p className="text-mute">Hafıza okunamadı.</p>
      ) : data.length === 0 ? (
        <p className="text-mute">{arama ? "Aramaya uyan kayıt yok." : "Henüz kayıt yok."}</p>
      ) : (
        <ul className="grid gap-3">
          {data.map((h) => (
            <li key={h.id} className="grid gap-2 rounded-[6px] border border-rule bg-deep p-4">
              <p className="text-sm text-mute">{HAFIZA_TUR_ETIKETI[h.tur as HafizaTuru]} · {dateTimeFormat.format(new Date(h.updated_at))}</p>
              <h2 className="text-ink">{h.konu}</h2>
              <p className="whitespace-pre-wrap text-ink">{h.icerik}</p>
              <div className="flex flex-wrap items-start gap-4">
                <HafizaForm id={h.id} konu={h.konu} icerik={h.icerik} />
                <HafizaSilForm id={h.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
