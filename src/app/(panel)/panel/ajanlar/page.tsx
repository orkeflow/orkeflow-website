import { requireRole } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { dateTimeFormat } from "@/lib/panel/yonetim";
import { IS_DURUM_ETIKETI, usd, type IsDurumu } from "@/lib/merkez/etiketler";
import { AjanCalistirForm, AjanDurumForm } from "@/components/panel/merkez-forms";

export const metadata = { title: "Ajanlar" };

type Is = { id: string; ajan: string; tur: string; durum: IsDurumu; deneme: number; hata: string | null; maliyet_usd: number; created_at: string };

export default async function AjanlarPage() {
  await requireRole(["owner"], "/panel/ajanlar");
  const supabase = await createSupabaseServerClient();
  const [ajanlar, isler, harcama] = await Promise.all([
    supabase.from("ajanlar").select("anahtar, ad, aciklama, aktif, zamanlama").order("anahtar"),
    supabase.from("ajan_isleri").select("id, ajan, tur, durum, deneme, hata, maliyet_usd, created_at")
      .order("created_at", { ascending: false }).limit(30),
    supabase.rpc("ay_harcamalari"),
  ]);
  const islerListe = (isler.data ?? []) as Is[];
  const ayHarcama = (ajan: string) =>
    harcama.error ? null : (harcama.data ?? []).filter((h) => h.ajan === ajan).reduce((t, h) => t + Number(h.toplam), 0);

  return (
    <div className="grid gap-12">
      <section aria-labelledby="ajanlar-baslik" className="grid gap-4">
        <div>
          <h1 id="ajanlar-baslik" className="t-h2">Ajanlar</h1>
          <p className="mt-2 text-mute">Arka planda çalışan ajanlar. Kapalı bir ajan sıradaki işlerine dokunmaz.</p>
        </div>
        {ajanlar.error || !ajanlar.data ? (
          <p className="text-mute">Ajanlar okunamadı.</p>
        ) : (
          <ul className="grid gap-3">
            {ajanlar.data.map((a) => {
              const son = islerListe.find((i) => i.ajan === a.anahtar);
              return (
                <li key={a.anahtar} className="grid gap-3 rounded-[6px] border border-rule bg-deep p-4 lg:grid-cols-[1fr_auto]">
                  <div className="grid gap-1">
                    <p className="text-ink">{a.ad} <span className="text-mute">· {a.aktif ? "Açık" : "Kapalı"}</span></p>
                    <p className="text-sm text-mute">{a.aciklama}</p>
                    <p className="text-sm text-mute">
                      {a.zamanlama ? `Her gün ${a.zamanlama}` : "Gerektiğinde çalışır"}
                      {" · Son iş: "}{isler.error ? "Okunamadı" : son ? `${IS_DURUM_ETIKETI[son.durum]}, ${dateTimeFormat.format(new Date(son.created_at))}` : "Son 30 işte yok"}
                      {" · Bu ay: "}{usd(ayHarcama(a.anahtar))}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-start gap-2">
                    <AjanDurumForm ajan={a.anahtar} aktif={a.aktif} />
                    {a.zamanlama ? <AjanCalistirForm ajan={a.anahtar} /> : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="isler-baslik">
        <h2 id="isler-baslik" className="t-h3">Son işler</h2>
        {isler.error ? (
          <p className="mt-4 text-mute">İşler okunamadı.</p>
        ) : islerListe.length === 0 ? (
          <p className="mt-4 text-mute">Henüz iş yok.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-mute">
                <tr className="border-b border-rule">
                  <th scope="col" className="py-2 pr-4 font-normal">Tarih</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Ajan</th>
                  <th scope="col" className="py-2 pr-4 font-normal">İş</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Durum</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Deneme</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Maliyet</th>
                  <th scope="col" className="py-2 font-normal">Hata</th>
                </tr>
              </thead>
              <tbody>
                {islerListe.map((i) => (
                  <tr key={i.id} className="border-b border-rule align-top">
                    <td className="py-2 pr-4 whitespace-nowrap text-mute">{dateTimeFormat.format(new Date(i.created_at))}</td>
                    <td className="py-2 pr-4 text-ink">{i.ajan}</td>
                    <td className="py-2 pr-4 text-mute">{i.tur}</td>
                    <td className="py-2 pr-4 text-ink">{IS_DURUM_ETIKETI[i.durum]}</td>
                    <td className="py-2 pr-4 text-mute">{i.deneme}</td>
                    <td className="py-2 pr-4 text-mute">{usd(Number(i.maliyet_usd))}</td>
                    <td className="py-2 text-mute">{i.hata ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
