import Link from "next/link";
import { requireRole } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { dateTimeFormat, preview } from "@/lib/panel/yonetim";
import {
  ARAMA_DURUM_ETIKETI, ELENME_ETIKETI, LEAD_DURUMLARI, LEAD_DURUM_ETIKETI, SAYFA_BOYU, SERVISLER,
  epostaGoster, filtreOku, filtreSorgusu, goster, type AramaDurumu, type LeadDurumu,
} from "@/lib/musteri/etiketler";
import { AramaForm, AyarForm, TopluOnayForm } from "@/components/panel/musteri-forms";

export const metadata = { title: "Müşteri Bulma" };

const BASE = "/panel/yonetim/musteri-bulma";
const link = "text-ink underline decoration-rule underline-offset-4 hover:text-cyan-ink";
// The center refreshes the service list every few minutes; older than this means it has not been seen.
const SERVIS_ESIGI_MS = 30 * 60_000;
const sinceMs = (t: number) => Date.now() - t;

const shown = (count: number | null | undefined) => (typeof count === "number" ? count.toLocaleString("tr-TR") : "Okunamadı");

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[6px] border border-rule bg-deep p-4">
      <dt className="text-sm text-mute">{label}</dt>
      <dd className="mt-1 text-2xl text-ink">{value}</dd>
    </div>
  );
}

type MailOzet = { id: string; tur: string; durum: string; benzerlik_engeli: string | null };

// Owner-only: search Turkish decision makers, read their score and evidence, approve personal mails.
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

  const [bulunan, puanlanan, dogrulanan, taslak, gonderilen, cevap, kapanan, sonuc, aramalar, ayar] = await Promise.all([
    leadSay(),
    leadSay().neq("durum", "yeni"),
    leadSay().eq("eposta_dogrulama", "valid"),
    mailSay().eq("durum", "taslak"),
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
  const suren = (aramalar.data ?? []).some((a) => a.durum === "bekliyor" || a.durum === "calisiyor");
  const onaylanabilir = (m: MailOzet[] | null | undefined) =>
    (m ?? []).find((x) => x.durum === "taslak" && !x.benzerlik_engeli) ?? null;
  const secilebilir = leads.filter((l) => l.eposta_dogrulama === "valid" && onaylanabilir(l.outbound_mails)).length;

  return (
    <div className="grid gap-12">
      <section aria-labelledby="mb-baslik" className="grid gap-6">
        <div>
          <p className="text-sm"><Link href="/panel/yonetim" className={link}>Yönetim</Link></p>
          <h1 id="mb-baslik" className="t-h2 mt-2">Müşteri Bulma</h1>
          <p className="mt-2 text-mute">
            Türkiye&apos;de karar verici kişileri bulur, kanıtla puanlar, kişiye özel mail taslağı yazar.
            Hiçbir mail sen onaylamadan gitmez.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-7">
          <Stat label="Bulunan" value={shown(bulunan.count)} />
          <Stat label="Puanlanan" value={shown(puanlanan.count)} />
          <Stat label="Mail doğrulanan" value={shown(dogrulanan.count)} />
          <Stat label="Taslak" value={shown(taslak.count)} />
          <Stat label="Gönderilen" value={shown(gonderilen.count)} />
          <Stat label="Cevap" value={shown(cevap.count)} />
          <Stat label="Kapanan" value={shown(kapanan.count)} />
        </dl>
        <ul aria-label="Servis durumu" className="flex flex-wrap gap-2 text-sm">
          {SERVISLER.map((s) => {
            const durum = ayar.error ? "Okunamadı" : !merkezGordu ? "Bilinmiyor" : servisler[s.anahtar] ? "Açık" : "Kapalı";
            return (
              <li key={s.anahtar} className="rounded-[6px] border border-rule bg-deep px-3 py-1">
                <span className="text-ink">{s.ad}</span> <span className="text-mute">· {durum}</span>
              </li>
            );
          })}
        </ul>
        {!ayar.error && !merkezGordu ? (
          <p className="text-sm text-mute">Ajan merkezi bu bölümü henüz görmedi. Servis durumu merkez çalışınca görünür.</p>
        ) : null}
      </section>

      <section aria-labelledby="arama-baslik" className="grid gap-4">
        <h2 id="arama-baslik" className="t-h3">Yeni arama</h2>
        <AramaForm kapali={suren ? "Süren bir arama var. O bitince yenisini başlatabilirsin." : null} />
        {(aramalar.data ?? []).length > 0 ? (
          <ul className="grid gap-2 text-sm">
            {(aramalar.data ?? []).map((a) => {
              const elenen = Object.entries((a.elenen ?? {}) as Record<string, number>)
                .map(([k, v]) => `${ELENME_ETIKETI[k] ?? k}: ${v}`).join(", ");
              return (
                <li key={a.id} className="border-b border-rule pb-2">
                  <span className="text-ink">{a.sektor} · {a.sehir}</span>
                  <span className="text-mute"> · {ARAMA_DURUM_ETIKETI[a.durum as AramaDurumu] ?? a.durum} · {dateTimeFormat.format(new Date(a.created_at))}</span>
                  <p className="text-mute">
                    Aday {a.aday_sayisi}/{a.adet}, işlenen {a.islenen}, listeye giren {a.eklenen}
                    {elenen ? ` · Elenen: ${elenen}` : ""}
                  </p>
                  {a.hata ? <p className="field-error">{a.hata}</p> : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      <section aria-labelledby="liste-baslik" className="grid gap-4">
        <div>
          <h2 id="liste-baslik" className="t-h3">Kişiler</h2>
          <p className="mt-1 text-mute">
            {typeof sonuc.count === "number" ? `${sonuc.count.toLocaleString("tr-TR")} kişi` : "Kişi sayısı okunamadı"}
            {filtreli ? " (filtreli)" : ""}. Puana göre sıralı.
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
            <button type="submit" className="btn btn-primary btn-sm">Filtrele</button>
            {filtreli ? <Link href={BASE} className="btn btn-ghost btn-sm">Temizle</Link> : null}
          </div>
        </form>

        <TopluOnayForm secilebilir={secilebilir} />

        {leads.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="text-mute">
                <tr className="border-b border-rule">
                  <th scope="col" className="py-2 pr-3 font-normal"><span className="sr-only">Seç</span></th>
                  <th scope="col" className="py-2 pr-4 font-normal">Puan</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Ad Soyad</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Unvan</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Şirket</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Şehir</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Kurumsal E-posta</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Tespit edilen ihtiyaç</th>
                  <th scope="col" className="py-2 font-normal">Durum</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => {
                  const mail = l.eposta_dogrulama === "valid" ? onaylanabilir(l.outbound_mails) : null;
                  return (
                    <tr key={l.id} className="border-b border-rule align-top">
                      <td className="py-2 pr-3">
                        {mail ? (
                          <input type="checkbox" name="id" value={mail.id} form="toplu-onay" aria-label={`${l.ad_soyad} taslağını seç`} />
                        ) : null}
                      </td>
                      <td className="py-2 pr-4 text-ink">{l.puan}</td>
                      <td className="py-2 pr-4"><Link href={`${BASE}/${l.id}`} className={link}>{l.ad_soyad}</Link></td>
                      <td className="py-2 pr-4 text-mute">{goster(l.unvan)}</td>
                      <td className="py-2 pr-4 text-ink">{l.sirket}</td>
                      <td className="py-2 pr-4 text-mute">{goster(l.sehir)}</td>
                      <td className="py-2 pr-4 text-ink">{epostaGoster(l.eposta, l.eposta_dogrulama)}</td>
                      <td className="py-2 pr-4 text-mute" title={l.tespit_ihtiyac ?? ""}>{goster(l.tespit_ihtiyac ? preview(l.tespit_ihtiyac) : null)}</td>
                      <td className="py-2 text-mute">
                        {LEAD_DURUM_ETIKETI[l.durum as LeadDurumu] ?? l.durum}
                        {mail?.tur === "takip" ? " · takip taslağı" : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-mute">
            {sonuc.error ? "Kişiler okunamadı." : filtreli ? "Bu filtreye uyan kişi yok." : "Henüz kişi yok. Yukarıdan bir arama başlat."}
          </p>
        )}

        {sayfalar > 1 ? (
          <nav aria-label="Sayfalar" className="flex flex-wrap items-center gap-4 text-sm">
            {f.sayfa > 1 ? <Link href={`${BASE}${filtreSorgusu(f, f.sayfa - 1)}`} className={link}>Önceki</Link> : null}
            <span className="text-mute">Sayfa {f.sayfa} / {sayfalar}</span>
            {f.sayfa < sayfalar ? <Link href={`${BASE}${filtreSorgusu(f, f.sayfa + 1)}`} className={link}>Sonraki</Link> : null}
          </nav>
        ) : null}
      </section>

      <section aria-labelledby="ayar-baslik" className="grid gap-4">
        <div>
          <h2 id="ayar-baslik" className="t-h3">Ayarlar</h2>
          <p className="mt-1 text-mute">
            Eşiğin üstündeki kişiye taslak yazılır. Bekletme eşiği ile taslak eşiği arasındakiler bekler, altındakiler listeye girmez.
          </p>
        </div>
        {ayar.data ? (
          <AyarForm gunluk={ayar.data.gunluk_sinir} taslak={ayar.data.taslak_esigi} beklet={ayar.data.beklet_esigi} />
        ) : (
          <p className="text-mute">Ayarlar okunamadı.</p>
        )}
      </section>
    </div>
  );
}
