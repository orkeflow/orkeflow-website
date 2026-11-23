import Link from "next/link";
import { requireRole } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { dateTimeFormat, preview } from "@/lib/panel/yonetim";
import {
  ARAMA_DURUM_ETIKETI, ELENME_ETIKETI, LEAD_DURUMLARI, LEAD_DURUM_ETIKETI, LEAD_DURUM_TONU, SAYFA_BOYU, SERVISLER,
  epostaGoster, filtreOku, filtreSorgusu, goster, type AramaDurumu, type LeadDurumu,
} from "@/lib/musteri/etiketler";
import { AramaForm, AyarForm, TopluOnayForm } from "@/components/panel/musteri-forms";
import { DurumEtiketi, PuanCubugu, Sayac } from "@/components/panel/musteri-ui";

export const metadata = { title: "Müşteri Bulma" };

const BASE = "/panel/yonetim/musteri-bulma";
const link = "text-ink underline decoration-rule underline-offset-4 hover:text-cyan-ink";
const kart = "rounded-[6px] border border-rule bg-deep p-5";
// The center refreshes the service list every few minutes; older than this means it has not been seen.
const SERVIS_ESIGI_MS = 30 * 60_000;
const sinceMs = (t: number) => Date.now() - t;

const shown = (count: number | null | undefined) => (typeof count === "number" ? count.toLocaleString("tr-TR") : "Okunamadı");

type MailOzet = { id: string; tur: string; durum: string; benzerlik_engeli: string | null };

// Owner-only: search Turkish decision makers, read their score and evidence, approve personal mails.
// Order follows the owner's day: what waits on them, the numbers, a new search, the people, then settings.
export default async function MusteriBulmaPage({ searchParams }: PageProps<"/panel/yonetim/musteri-bulma">) {
  await requireRole(["owner"], BASE);
  const f = filtreOku(await searchParams);
  const supabase = await createSupabaseServerClient();

  const leadSay = () => supabase.from("outbound_leads").select("id", { count: "exact", head: true });
  const mailSay = () => supabase.from("outbound_mails").select("id", { count: "exact", head: true });

  let liste = supabase
    .from("outbound_leads")
    .select("id, ad_soyad, unvan, sirket, sehir, eposta, eposta_dogrulama, puan, durum, tespit_ihtiyac, created_at, outbound_mails(id, tur, durum, benzerlik_engeli)", { count: "exact" });
  if (f.durum) liste = liste.eq("durum", f.durum);
  if (f.enAzPuan) liste = liste.gte("puan", f.enAzPuan);
  if (f.ara) liste = liste.or(`ad_soyad.ilike.*${f.ara}*,sirket.ilike.*${f.ara}*`);
  const offset = (f.sayfa - 1) * SAYFA_BOYU;

  const [bulunan, puanlanan, dogrulanan, taslak, bekleyen, gonderilen, cevap, kapanan, sonuc, aramalar, ayar] = await Promise.all([
    leadSay(),
    leadSay().neq("durum", "yeni"),
    leadSay().eq("eposta_dogrulama", "valid"),
    mailSay().eq("durum", "taslak"),
    mailSay().eq("durum", "taslak").is("benzerlik_engeli", null),
    mailSay().eq("durum", "gonderildi"),
    leadSay().eq("durum", "cevap_geldi"),
    leadSay().in("durum", ["kapali", "reddetti"]),
    liste.order("puan", { ascending: false }).order("created_at", { ascending: false }).range(offset, offset + SAYFA_BOYU - 1),
    supabase.from("outbound_searches").select("id, sektor, sehir, adet, durum, aday_sayisi, islenen, eklenen, elenen, hata, created_at")
      .order("created_at", { ascending: false }).limit(5),
    supabase.from("outbound_settings").select("gunluk_sinir, taslak_esigi, beklet_esigi, servisler, servis_zamani").eq("id", 1).maybeSingle(),
  ]);

  const leads = sonuc.data ?? [];
  const sayfalar = Math.max(1, Math.ceil((sonuc.count ?? 0) / SAYFA_BOYU));
  const filtreli = Boolean(f.durum || f.enAzPuan || f.ara);
  const servisler = (ayar.data?.servisler ?? {}) as Record<string, boolean>;
  const servisZamani = ayar.data?.servis_zamani ? Date.parse(ayar.data.servis_zamani) : null;
  const merkezGordu = servisZamani !== null && sinceMs(servisZamani) < SERVIS_ESIGI_MS;
  const sonAramalar = aramalar.data ?? [];
  const surenArama = sonAramalar.find((a) => a.durum === "bekliyor" || a.durum === "calisiyor") ?? null;
  const onaylanabilir = (m: MailOzet[] | null | undefined) =>
    (m ?? []).find((x) => x.durum === "taslak" && !x.benzerlik_engeli) ?? null;
  const secilebilir = leads.filter((l) => l.eposta_dogrulama === "valid" && onaylanabilir(l.outbound_mails)).length;
  const bekleyenSayi = typeof bekleyen.count === "number" ? bekleyen.count : 0;

  return (
    <div className="grid gap-10">
      <header className="grid gap-2">
        <p className="text-sm"><Link href="/panel/yonetim" className={link}>Yönetim</Link></p>
        <h1 className="t-h2">Müşteri Bulma</h1>
        <p className="max-w-[68ch] text-mute">
          Türkiye&apos;de karar verici kişileri bulur, kanıtla puanlar ve kişiye özel mail taslağı yazar.
          Hiçbir mail sen onaylamadan gitmez.
        </p>
      </header>

      <section aria-label="Şimdi" className="grid gap-3">
        {bekleyenSayi > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--tag-border)] bg-[var(--tag-bg)] p-4">
            <p className="text-ink">
              <span className="tabular-nums text-cyan-ink">{bekleyenSayi.toLocaleString("tr-TR")}</span> taslak onayını bekliyor.
            </p>
            <a href="#kisiler" className="btn btn-primary btn-sm">Taslaklara git</a>
          </div>
        ) : null}
        {surenArama ? (
          <p role="status" className="rounded-[6px] border border-rule bg-deep p-4 text-ink">
            Arama sürüyor: {surenArama.sektor} · {surenArama.sehir}
            <span className="text-mute"> · {surenArama.aday_sayisi ? `${surenArama.islenen}/${surenArama.aday_sayisi} aday incelendi` : "adaylar toplanıyor"}</span>
          </p>
        ) : null}
        {bekleyenSayi === 0 && !surenArama ? <p className="text-mute">Şu an seni bekleyen bir iş yok.</p> : null}
      </section>

      <dl aria-label="Sayılar" className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        <Sayac etiket="Bulunan" deger={shown(bulunan.count)} />
        <Sayac etiket="Puanlanan" deger={shown(puanlanan.count)} />
        <Sayac etiket="Mail doğrulanan" deger={shown(dogrulanan.count)} />
        <Sayac etiket="Taslak" deger={shown(taslak.count)} />
        <Sayac etiket="Gönderilen" deger={shown(gonderilen.count)} />
        <Sayac etiket="Cevap" deger={shown(cevap.count)} />
        <Sayac etiket="Kapanan" deger={shown(kapanan.count)} />
      </dl>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-labelledby="arama-baslik" className={`${kart} grid content-start gap-4`}>
          <div>
            <h2 id="arama-baslik" className="t-h3">Yeni arama</h2>
            <p className="mt-1 text-sm text-mute">Sektör ve şehir yaz. Aramayı başlatmak harcamayı onaylamak demektir.</p>
          </div>
          <AramaForm kapali={surenArama ? "Süren bir arama var. O bitince yenisini başlatabilirsin." : null} />
        </section>

        <div className="grid content-start gap-6">
          <section aria-labelledby="servis-baslik" className={kart}>
            <h2 id="servis-baslik" className="t-h3">Servisler</h2>
            <ul className="mt-3 grid gap-2 text-sm">
              {SERVISLER.map((s) => {
                const acik = merkezGordu && servisler[s.anahtar];
                const durum = ayar.error ? "Okunamadı" : !merkezGordu ? "Bilinmiyor" : acik ? "Açık" : "Kapalı";
                return (
                  <li key={s.anahtar} className="flex items-center justify-between gap-3 border-b border-rule pb-2 last:border-0 last:pb-0">
                    <span className="text-ink">{s.ad}</span>
                    <DurumEtiketi metin={durum} ton={acik ? "normal" : "soluk"} />
                  </li>
                );
              })}
            </ul>
            {!ayar.error && !merkezGordu ? (
              <p className="mt-3 text-sm text-mute">Ajan merkezi bu bölümü henüz görmedi. Durum, merkez çalışınca görünür.</p>
            ) : null}
          </section>

          <section aria-labelledby="son-arama-baslik" className={kart}>
            <h2 id="son-arama-baslik" className="t-h3">Son aramalar</h2>
            {sonAramalar.length === 0 ? (
              <p className="mt-3 text-sm text-mute">Henüz arama yapılmadı.</p>
            ) : (
              <ul className="mt-3 grid gap-4 text-sm">
                {sonAramalar.map((a) => {
                  const elenen = Object.entries((a.elenen ?? {}) as Record<string, number>)
                    .map(([k, v]) => `${ELENME_ETIKETI[k] ?? k}: ${v}`).join(", ");
                  const oran = a.aday_sayisi ? Math.round((a.islenen / a.aday_sayisi) * 100) : 0;
                  return (
                    <li key={a.id} className="grid gap-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-ink">{a.sektor} · {a.sehir}</span>
                        <DurumEtiketi
                          metin={ARAMA_DURUM_ETIKETI[a.durum as AramaDurumu] ?? a.durum}
                          ton={a.durum === "hata" ? "vurgu" : a.durum === "bitti" ? "soluk" : "normal"}
                        />
                      </div>
                      <p className="text-mute">
                        {dateTimeFormat.format(new Date(a.created_at))} · aday {a.aday_sayisi}/{a.adet} · listeye giren {a.eklenen}
                      </p>
                      {a.durum === "calisiyor" && a.aday_sayisi ? (
                        <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-surface">
                          <span className="block h-full rounded-full bg-cyan" style={{ width: `${oran}%` }} />
                        </span>
                      ) : null}
                      {elenen ? <p className="text-mute">Elenen: {elenen}</p> : null}
                      {a.hata ? <p className="field-error">{a.hata}</p> : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section id="kisiler" aria-labelledby="liste-baslik" className="grid scroll-mt-6 gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="liste-baslik" className="t-h3">Kişiler</h2>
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

        {leads.length > 0 ? (
          <div className="overflow-x-auto rounded-[6px] border border-rule bg-deep">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="text-mute">
                <tr className="border-b border-rule">
                  <th scope="col" className="w-10 py-3 pl-4 pr-2 font-normal"><span className="sr-only">Seç</span></th>
                  <th scope="col" className="py-3 pr-4 font-normal">Puan</th>
                  <th scope="col" className="py-3 pr-4 font-normal">Kişi</th>
                  <th scope="col" className="py-3 pr-4 font-normal">Şirket</th>
                  <th scope="col" className="py-3 pr-4 font-normal">Kurumsal E-posta</th>
                  <th scope="col" className="py-3 pr-4 font-normal">Tespit edilen ihtiyaç</th>
                  <th scope="col" className="py-3 pr-4 font-normal">Durum</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => {
                  const mail = l.eposta_dogrulama === "valid" ? onaylanabilir(l.outbound_mails) : null;
                  const durum = l.durum as LeadDurumu;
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
                      <td className="max-w-[28ch] py-3 pr-4 text-mute" title={l.tespit_ihtiyac ?? ""}>
                        {goster(l.tespit_ihtiyac ? preview(l.tespit_ihtiyac, 90) : null)}
                      </td>
                      <td className="py-3 pr-4">
                        <DurumEtiketi metin={LEAD_DURUM_ETIKETI[durum] ?? l.durum} ton={LEAD_DURUM_TONU[durum] ?? "normal"} />
                        {mail?.tur === "takip" ? <p className="mt-1 text-xs text-mute">takip taslağı</p> : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-[6px] border border-dashed border-rule p-8 text-center">
            <p className="text-ink">
              {sonuc.error ? "Kişiler okunamadı." : filtreli ? "Bu filtreye uyan kişi yok." : "Henüz kişi yok."}
            </p>
            {!sonuc.error && !filtreli ? (
              <p className="mt-1 text-sm text-mute">Yukarıdan bir arama başlat. Bulunan kişiler puanıyla buraya gelir.</p>
            ) : null}
          </div>
        )}

        {sayfalar > 1 ? (
          <nav aria-label="Sayfalar" className="flex flex-wrap items-center gap-4 text-sm">
            {f.sayfa > 1 ? <Link href={`${BASE}${filtreSorgusu(f, f.sayfa - 1)}`} className={link}>Önceki</Link> : null}
            <span className="text-mute">Sayfa {f.sayfa} / {sayfalar}</span>
            {f.sayfa < sayfalar ? <Link href={`${BASE}${filtreSorgusu(f, f.sayfa + 1)}`} className={link}>Sonraki</Link> : null}
          </nav>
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
