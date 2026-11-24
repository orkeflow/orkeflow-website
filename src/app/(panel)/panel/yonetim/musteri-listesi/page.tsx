import Link from "next/link";
import { requireRole } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { preview } from "@/lib/panel/yonetim";
import {
  LEAD_DURUMLARI, LEAD_DURUM_ETIKETI, LEAD_DURUM_TONU, epostaGoster, filtreOku, goster, type LeadDurumu,
} from "@/lib/musteri/etiketler";
import { PROJESIZ } from "@/lib/musteri/liste";
import { AyarForm, TopluOnayForm } from "@/components/panel/musteri-forms";
import { DurumEtiketi, PuanCubugu, Sayac } from "@/components/panel/musteri-ui";

export const metadata = { title: "Müşteri Listesi" };

const BASE = "/panel/yonetim/musteri-listesi";
const link = "text-ink underline decoration-rule underline-offset-4 hover:text-cyan-ink";
const kart = "rounded-[6px] border border-rule bg-deep p-5";
// More than this on one page means the list needs paging; until then every project shows all its people.
const EN_COK_KISI = 1000;

const shown = (count: number | null | undefined) => (typeof count === "number" ? count.toLocaleString("tr-TR") : "Okunamadı");
const guvenliUrl = (u: unknown) => (typeof u === "string" && /^https?:\/\//.test(u) ? u : null);

type MailOzet = { id: string; tur: string; durum: string; benzerlik_engeli: string | null };
const onaylanabilir = (m: MailOzet[] | null | undefined) =>
  (m ?? []).find((x) => x.durum === "taslak" && !x.benzerlik_engeli) ?? null;

function Ok() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 text-mute transition-transform group-open/proje:rotate-180">
      <path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

// Owner-only. People found in Claude Code conversations, grouped by project, each project folding open and shut.
// Order: what waits on the owner, the numbers, the projects, then settings.
export default async function MusteriListesiPage({ searchParams }: PageProps<"/panel/yonetim/musteri-listesi">) {
  await requireRole(["owner"], BASE);
  const f = filtreOku(await searchParams);
  const supabase = await createSupabaseServerClient();

  const leadSay = () => supabase.from("outbound_leads").select("id", { count: "exact", head: true });
  const mailSay = () => supabase.from("outbound_mails").select("id", { count: "exact", head: true });

  let liste = supabase
    .from("outbound_leads")
    .select("id, proje, ad_soyad, unvan, sirket, sehir, linkedin, eposta, eposta_dogrulama, puan, durum, durum_notu, satis_gerekcesi, created_at, outbound_mails(id, tur, durum, benzerlik_engeli)", { count: "exact" });
  if (f.durum) liste = liste.eq("durum", f.durum);
  if (f.enAzPuan) liste = liste.gte("puan", f.enAzPuan);
  if (f.ara) liste = liste.or(`ad_soyad.ilike.*${f.ara}*,sirket.ilike.*${f.ara}*`);

  const [kisi, dogrulanan, bekleyen, gonderilen, cevap, kapanan, sonuc, projeler, ayar] = await Promise.all([
    leadSay(),
    leadSay().eq("eposta_dogrulama", "valid"),
    mailSay().eq("durum", "taslak").is("benzerlik_engeli", null),
    mailSay().eq("durum", "gonderildi"),
    leadSay().eq("durum", "cevap_geldi"),
    leadSay().in("durum", ["kapali", "reddetti"]),
    liste.order("puan", { ascending: false }).order("created_at", { ascending: false }).range(0, EN_COK_KISI - 1),
    supabase.from("musteri_projeleri").select("anahtar, ad, arastirma_promptu").order("sira").order("ad"),
    supabase.from("outbound_settings").select("gunluk_sinir, taslak_esigi, beklet_esigi").eq("id", 1).maybeSingle(),
  ]);

  const leads = sonuc.data ?? [];
  const filtreli = Boolean(f.durum || f.enAzPuan || f.ara);
  const bekleyenSayi = typeof bekleyen.count === "number" ? bekleyen.count : 0;
  const secilebilir = leads.filter((l) => l.eposta_dogrulama === "valid" && onaylanabilir(l.outbound_mails)).length;

  const gruplar = (projeler.data ?? []).map((p) => ({ ...p, kisiler: leads.filter((l) => l.proje === p.anahtar) }));
  const projesiz = leads.filter((l) => !l.proje || !gruplar.some((g) => g.anahtar === l.proje));
  if (projesiz.length > 0) gruplar.push({ anahtar: PROJESIZ, ad: "Projesiz", arastirma_promptu: "", kisiler: projesiz });

  return (
    <div className="grid gap-10">
      <header className="grid gap-2">
        <p className="text-sm"><Link href="/panel/yonetim" className={link}>Yönetim</Link></p>
        <h1 className="t-h2">Müşteri Listesi</h1>
        <p className="max-w-[68ch] text-mute">
          Claude ile sohbette bulunan karar vericiler, projeye göre. Kişiye özel mail taslağı yazılır; hiçbir mail sen onaylamadan gitmez.
          Yeni kişi için Claude&apos;a &quot;müşteri ara&quot; yaz.
        </p>
      </header>

      <section aria-label="Şimdi">
        {bekleyenSayi > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--tag-border)] bg-[var(--tag-bg)] p-4">
            <p className="text-ink">
              <span className="tabular-nums text-cyan-ink">{bekleyenSayi.toLocaleString("tr-TR")}</span> taslak onayını bekliyor.
            </p>
            <a href="#projeler" className="btn btn-primary btn-sm">Taslaklara git</a>
          </div>
        ) : (
          <p className="text-mute">Şu an seni bekleyen bir iş yok.</p>
        )}
      </section>

      <dl aria-label="Sayılar" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Sayac etiket="Kişi" deger={shown(kisi.count)} />
        <Sayac etiket="Mail doğrulanan" deger={shown(dogrulanan.count)} />
        <Sayac etiket="Onay bekleyen" deger={shown(bekleyen.count)} />
        <Sayac etiket="Gönderilen" deger={shown(gonderilen.count)} />
        <Sayac etiket="Cevap" deger={shown(cevap.count)} />
        <Sayac etiket="Kapanan" deger={shown(kapanan.count)} />
      </dl>

      <section id="projeler" aria-labelledby="projeler-baslik" className="grid scroll-mt-6 gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="projeler-baslik" className="t-h3">Projeler</h2>
          <p className="text-sm text-mute">
            {typeof sonuc.count === "number" ? `${sonuc.count.toLocaleString("tr-TR")} kişi` : "Kişi sayısı okunamadı"}
            {filtreli ? " (filtreli)" : ""} · puana göre sıralı
          </p>
        </div>

        <form method="get" action={BASE} className="grid gap-4 sm:grid-cols-[1fr_0.6fr_1.4fr_auto] sm:items-end">
          <label className="grid gap-1">
            <span className="field-label">Durum</span>
            <select name="durum" defaultValue={f.durum} className="field-input">
              <option value="">Tümü</option>
              {LEAD_DURUMLARI.map((d) => <option key={d} value={d}>{LEAD_DURUM_ETIKETI[d]}</option>)}
            </select>
          </label>
          <label className="grid gap-1">
            <span className="field-label">En az puan</span>
            <input name="puan" type="number" min={0} max={100} defaultValue={f.enAzPuan || ""} className="field-input" />
          </label>
          <label className="grid gap-1">
            <span className="field-label">Ara (ad ya da şirket)</span>
            <input name="ara" defaultValue={f.ara} maxLength={60} className="field-input" />
          </label>
          <div className="flex gap-3">
            <button type="submit" className="btn btn-ghost btn-sm">Filtrele</button>
            {filtreli ? <Link href={BASE} className="btn btn-ghost btn-sm">Temizle</Link> : null}
          </div>
        </form>

        {secilebilir > 0 ? <TopluOnayForm secilebilir={secilebilir} /> : null}

        {sonuc.error || projeler.error ? (
          <p className="rounded-[6px] border border-dashed border-rule p-8 text-center text-ink">Liste okunamadı. Sayfayı yenileyin.</p>
        ) : gruplar.length === 0 ? (
          <p className="rounded-[6px] border border-dashed border-rule p-8 text-center text-ink">Henüz proje yok.</p>
        ) : (
          gruplar.map((g, i) => {
            const taslakSayi = g.kisiler.filter((l) => l.eposta_dogrulama === "valid" && onaylanabilir(l.outbound_mails)).length;
            return (
              <details key={g.anahtar} open={i === 0 || filtreli} className="group/proje rounded-[6px] border border-rule bg-deep">
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-5 [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center gap-3">
                    <Ok />
                    <span className="t-h3">{g.ad}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-3 text-sm text-mute">
                    <span className="tabular-nums">{g.kisiler.length.toLocaleString("tr-TR")} kişi</span>
                    {taslakSayi > 0 ? <DurumEtiketi metin={`${taslakSayi} taslak bekliyor`} ton="vurgu" /> : null}
                  </span>
                </summary>

                <div className="grid gap-4 border-t border-rule p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    {g.arastirma_promptu ? (
                      <details className="min-w-0 flex-1">
                        <summary className="cursor-pointer text-sm text-ink underline decoration-rule underline-offset-4">Araştırma talimatı</summary>
                        <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap rounded-[6px] border border-rule bg-night p-4 font-sans text-sm text-mute">{g.arastirma_promptu}</pre>
                      </details>
                    ) : <span />}
                    {g.kisiler.length > 0 ? (
                      <a href={`${BASE}/indir?proje=${g.anahtar}`} className="btn btn-ghost btn-sm" download>Tabloyu indir</a>
                    ) : null}
                  </div>

                  {g.kisiler.length > 0 ? (
                    <div className="overflow-x-auto rounded-[6px] border border-rule">
                      <table className="w-full min-w-[1080px] text-left text-sm">
                        <thead className="text-mute">
                          <tr className="border-b border-rule">
                            <th scope="col" className="w-10 py-3 pl-4 pr-2 font-normal"><span className="sr-only">Seç</span></th>
                            <th scope="col" className="py-3 pr-4 font-normal">Puan</th>
                            <th scope="col" className="py-3 pr-4 font-normal">Kişi</th>
                            <th scope="col" className="py-3 pr-4 font-normal">Şirket</th>
                            <th scope="col" className="py-3 pr-4 font-normal">Kurumsal E-posta</th>
                            <th scope="col" className="py-3 pr-4 font-normal">LinkedIn</th>
                            <th scope="col" className="py-3 pr-4 font-normal">Satış gerekçesi</th>
                            <th scope="col" className="py-3 pr-4 font-normal">Durum</th>
                          </tr>
                        </thead>
                        <tbody>
                          {g.kisiler.map((l) => {
                            const mail = l.eposta_dogrulama === "valid" ? onaylanabilir(l.outbound_mails) : null;
                            const durum = l.durum as LeadDurumu;
                            const linkedin = guvenliUrl(l.linkedin);
                            return (
                              <tr key={l.id} className="border-b border-rule align-top last:border-0 hover:bg-night">
                                <td className="py-3 pl-4 pr-2">
                                  {mail ? (
                                    <input type="checkbox" name="id" value={mail.id} form="toplu-onay" aria-label={`${l.ad_soyad} taslağını seç`} className="size-4 accent-[var(--color-cyan)]" />
                                  ) : null}
                                </td>
                                <td className="py-3 pr-4"><PuanCubugu puan={l.puan} /></td>
                                <td className="py-3 pr-4">
                                  <Link href={`${BASE}/${l.id}`} className={link}>{l.ad_soyad}</Link>
                                  <p className="text-mute">{goster(l.unvan)}</p>
                                </td>
                                <td className="py-3 pr-4">
                                  <p className="text-ink">{l.sirket}</p>
                                  <p className="text-mute">{goster(l.sehir)}</p>
                                </td>
                                <td className="py-3 pr-4 text-ink">{epostaGoster(l.eposta, l.eposta_dogrulama)}</td>
                                <td className="py-3 pr-4">
                                  {linkedin ? (
                                    <a href={linkedin} target="_blank" rel="noopener noreferrer" className={link}>Profil</a>
                                  ) : <span className="text-mute">{goster(null)}</span>}
                                </td>
                                <td className="max-w-[30ch] py-3 pr-4 text-mute" title={l.satis_gerekcesi ?? ""}>
                                  {goster(l.satis_gerekcesi ? preview(l.satis_gerekcesi, 100) : null)}
                                </td>
                                <td className="py-3 pr-4">
                                  <DurumEtiketi metin={LEAD_DURUM_ETIKETI[durum] ?? l.durum} ton={LEAD_DURUM_TONU[durum] ?? "normal"} />
                                  {mail?.tur === "takip" ? <p className="mt-1 text-xs text-mute">takip taslağı</p> : null}
                                  {l.durum_notu ? <p className="mt-1 text-xs text-mute">{l.durum_notu}</p> : null}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="rounded-[6px] border border-dashed border-rule p-6 text-center text-mute">
                      {filtreli ? "Bu projede filtreye uyan kişi yok." : "Bu projede henüz kişi yok. Claude'a \"müşteri ara\" yaz."}
                    </p>
                  )}
                </div>
              </details>
            );
          })
        )}

        {typeof sonuc.count === "number" && sonuc.count > EN_COK_KISI ? (
          <p className="text-sm text-mute">İlk {EN_COK_KISI.toLocaleString("tr-TR")} kişi gösteriliyor. Daralt: durum, puan ya da ad ile filtrele.</p>
        ) : null}
      </section>

      <details className={`${kart} group`}>
        <summary className="cursor-pointer list-none">
          <span className="t-h3">Ayarlar</span>
          <span className="ml-3 text-sm text-mute">
            {ayar.data
              ? `Günde en çok ${ayar.data.gunluk_sinir} mail · taslak eşiği ${ayar.data.taslak_esigi} · bekletme eşiği ${ayar.data.beklet_esigi}`
              : "Okunamadı"}
          </span>
        </summary>
        <div className="mt-4 grid gap-3">
          <p className="text-sm text-mute">
            Eşiğin üstündeki kişiye taslak yazılır. Bekletme eşiği ile taslak eşiği arasındakiler bekler, altındakiler listeye girmez.
          </p>
          {ayar.data ? (
            <AyarForm gunluk={ayar.data.gunluk_sinir} taslak={ayar.data.taslak_esigi} beklet={ayar.data.beklet_esigi} />
          ) : (
            <p className="text-mute">Ayarlar okunamadı.</p>
          )}
        </div>
      </details>
    </div>
  );
}
