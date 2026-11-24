import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/dal";
import { isUuid } from "@/lib/pipeline/ids";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { dateTimeFormat } from "@/lib/panel/yonetim";
import {
  LEAD_DURUM_ETIKETI, LEAD_DURUM_TONU, MAIL_DURUM_ETIKETI, MAIL_TUR_ETIKETI, epostaGoster, goster,
  type KriterPuani, type LeadDurumu, type MailDurumu,
} from "@/lib/musteri/etiketler";
import { olcutleriOku } from "@/lib/musteri/liste";
import { IsaretForm, TaslakForm } from "@/components/panel/musteri-forms";
import { DurumEtiketi, PuanCubugu } from "@/components/panel/musteri-ui";

export const metadata = { title: "Kişi" };

const BASE = "/panel/yonetim/musteri-listesi";
const link = "text-ink underline decoration-rule underline-offset-4 hover:text-cyan-ink break-all";
const kart = "rounded-[6px] border border-rule bg-deep p-5";
const ACIK = ["puanlandi", "beklet", "taslak_hazir", "onaylandi", "gonderildi", "takip_gonderildi"];

type Kaynak = { etiket?: string; url?: string };
// Only web links are rendered as links; anything else (javascript:, data:) is shown as unverified.
const guvenliUrl = (u: unknown) => (typeof u === "string" && /^https?:\/\//.test(u) ? u : null);

function Satir({ ad, children }: { ad: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-rule py-2 sm:grid-cols-[14rem_1fr]">
      <dt className="text-sm text-mute">{ad}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

export default async function MusteriPage({ params }: PageProps<"/panel/yonetim/musteri-listesi/[id]">) {
  const { id } = await params;
  await requireRole(["owner"], `${BASE}/${id}`);
  if (!isUuid(id)) notFound();
  const supabase = await createSupabaseServerClient();
  const [leadSonuc, mailSonuc] = await Promise.all([
    supabase.from("outbound_leads").select("*, musteri_projeleri(ad, olcutler)").eq("id", id).maybeSingle(),
    supabase.from("outbound_mails")
      .select("id, tur, konu, metin, durum, benzerlik_engeli, onay_zamani, gonderim_zamani, created_at")
      .eq("lead_id", id).order("created_at", { ascending: true }),
  ]);
  if (leadSonuc.error) {
    return <p className="text-mute">Kişi okunamadı. Sayfayı yenileyin.</p>;
  }
  const l = leadSonuc.data;
  if (!l) notFound();

  const proje = l.musteri_projeleri as { ad: string; olcutler: unknown } | null;
  const kriterler = olcutleriOku(proje?.olcutler);
  const detay = (l.puan_detay ?? {}) as Record<string, KriterPuani | undefined>;
  const kaynaklar = (Array.isArray(l.kaynaklar) ? l.kaynaklar : []) as Kaynak[];
  const mailler = mailSonuc.data ?? [];
  const web = guvenliUrl(l.web_sitesi);
  const linkedin = guvenliUrl(l.linkedin);

  return (
    <div className="grid gap-8">
      <header className="grid gap-3">
        <p className="text-sm"><Link href={BASE} className={link}>Müşteri Listesi</Link>{proje ? <span className="text-mute"> · {proje.ad}</span> : null}</p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="t-h2">{l.ad_soyad}</h1>
            <p className="mt-1 text-mute">{goster(l.unvan)} · {l.sirket}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <DurumEtiketi metin={LEAD_DURUM_ETIKETI[l.durum as LeadDurumu] ?? l.durum} ton={LEAD_DURUM_TONU[l.durum as LeadDurumu] ?? "normal"} />
            <span className="text-sm text-mute">Uygunluk</span>
            <span className="text-3xl tabular-nums text-ink">{l.puan}<span className="text-base text-mute"> / 100</span></span>
          </div>
        </div>
        {l.durum_notu ? <p className="text-sm text-mute">{l.durum_notu}</p> : null}
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-start">
        <div className="grid gap-8">
          <section aria-labelledby="bilgi-baslik" className={kart}>
            <h2 id="bilgi-baslik" className="t-h3">Bilgiler</h2>
            <dl className="mt-3">
              <Satir ad="Ad Soyad">{l.ad_soyad}</Satir>
              <Satir ad="Unvan">{goster(l.unvan)}</Satir>
              <Satir ad="Şirket">{l.sirket}</Satir>
              <Satir ad="Şehir">{goster(l.sehir)}</Satir>
              <Satir ad="LinkedIn">{linkedin ? <a href={linkedin} target="_blank" rel="noopener noreferrer" className={link}>{linkedin}</a> : goster(null)}</Satir>
              <Satir ad="Kurumsal E-posta">{epostaGoster(l.eposta, l.eposta_dogrulama)}{l.eposta_turu === "genel" ? " · genel adres" : ""}</Satir>
              <Satir ad="Web Sitesi">
                {web ? <a href={web} target="_blank" rel="noopener noreferrer" className={link}>{web}</a> : null}
                {l.web_arastirma ? <p className={web ? "mt-1 text-sm text-mute" : ""}>{l.web_arastirma}</p> : web ? null : goster(null)}
              </Satir>
              <Satir ad="Uygunluk gözlemi">{goster(l.tespit_ihtiyac)}</Satir>
              <Satir ad="Uygunluk Puanı">{l.puan} / 100</Satir>
              <Satir ad="Satış Gerekçesi">{goster(l.satis_gerekcesi)}</Satir>
              <Satir ad="Firma hakkında">{goster(l.firma_ozeti)}</Satir>
              <Satir ad="Kaynaklar">
                {kaynaklar.length > 0 ? (
                  <ul className="grid gap-1">
                    {kaynaklar.map((k, i) => {
                      const u = guvenliUrl(k.url);
                      return (
                        <li key={i} className="text-sm">
                          {k.etiket ? <span className="text-mute">{k.etiket}: </span> : null}
                          {u ? <a href={u} target="_blank" rel="noopener noreferrer" className={link}>{u}</a> : goster(null)}
                        </li>
                      );
                    })}
                  </ul>
                ) : goster(null)}
              </Satir>
              <Satir ad="Veri kaynakları">{l.kaynak_servisler.length > 0 ? l.kaynak_servisler.join(", ") : goster(null)}</Satir>
            </dl>
          </section>

          <section aria-labelledby="puan-baslik" className={kart}>
            <h2 id="puan-baslik" className="t-h3">Puan ayrıntısı</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-mute">
                  <tr className="border-b border-rule">
                    <th scope="col" className="py-2 pr-4 font-normal">Kriter</th>
                    <th scope="col" className="py-2 pr-4 font-normal">Puan</th>
                    <th scope="col" className="py-2 pr-4 font-normal">Gerekçe</th>
                    <th scope="col" className="py-2 font-normal">Kaynak</th>
                  </tr>
                </thead>
                <tbody>
                  {kriterler.map((k) => {
                    const d = detay[k.anahtar];
                    const u = guvenliUrl(d?.kaynak);
                    return (
                      <tr key={k.anahtar} className="border-b border-rule align-top">
                        <td className="py-2 pr-4 text-ink">{k.etiket}</td>
                        <td className="py-2 pr-4 whitespace-nowrap"><PuanCubugu puan={d ? d.puan : 0} enCok={k.en_cok} /></td>
                        <td className="py-2 pr-4 text-mute">{goster(d?.gerekce)}</td>
                        <td className="py-2 text-mute">{u ? <a href={u} target="_blank" rel="noopener noreferrer" className={link}>{u}</a> : goster(d?.kaynak)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

        </div>

        <aside className="grid gap-6 lg:sticky lg:top-6">
          <section aria-labelledby="mail-baslik" className={`${kart} grid gap-4`}>
            <h2 id="mail-baslik" className="t-h3">Mailler</h2>
            {mailSonuc.error ? (
              <p className="text-mute">Mailler okunamadı.</p>
            ) : mailler.length === 0 ? (
              <p className="text-mute">
                {l.eposta_dogrulama === "valid" ? "Henüz taslak yok." : "Doğrulanmış kurumsal adres olmadığı için mail yazılmaz."}
              </p>
            ) : (
              <ul className="grid gap-4">
                {mailler.map((m) => (
                  <li key={m.id} className="grid gap-3 border-t border-rule pt-4 first:border-0 first:pt-0">
                    <p className="text-sm text-mute">
                      {MAIL_TUR_ETIKETI[m.tur as "ilk" | "takip"] ?? m.tur} · {MAIL_DURUM_ETIKETI[m.durum as MailDurumu] ?? m.durum}
                      {m.onay_zamani ? ` · onay ${dateTimeFormat.format(new Date(m.onay_zamani))}` : ""}
                      {m.gonderim_zamani ? ` · gönderim ${dateTimeFormat.format(new Date(m.gonderim_zamani))}` : ""}
                    </p>
                    {m.durum === "taslak" && l.eposta_dogrulama === "valid" ? (
                      <TaslakForm id={m.id} konu={m.konu} metin={m.metin} engel={m.benzerlik_engeli} />
                    ) : (
                      <div className="grid gap-1">
                        <p className="text-sm text-mute">Konu: {m.konu}</p>
                        <p className="whitespace-pre-wrap text-ink">{m.metin}</p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {ACIK.includes(l.durum) ? (
            <section aria-labelledby="isaret-baslik" className={`${kart} grid gap-3`}>
              <h2 id="isaret-baslik" className="t-h3">Elle işaretle</h2>
              <p className="text-sm text-mute">
                Cevap otomatik izlenir. Telefonla aradıysan ya da başka yoldan dönüş aldıysan buradan işaretle. Arandı yalnız not düşer; İlgilenmiyor ve Kapat bir daha mail göndermez.
              </p>
              <IsaretForm id={l.id} />
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
