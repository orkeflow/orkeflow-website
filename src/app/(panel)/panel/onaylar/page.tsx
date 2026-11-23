import { requireRole } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { dateTimeFormat } from "@/lib/panel/yonetim";
import {
  HAFIZA_TUR_ETIKETI, ONAY_DURUM_ETIKETI, ONAY_TUR_ETIKETI, duzeltilecekAlan,
  type HafizaTuru, type OnayDurumu, type OnayTuru,
} from "@/lib/merkez/etiketler";
import { OnayForm } from "@/components/panel/merkez-forms";

export const metadata = { title: "Onaylar" };

type Icerik = Record<string, unknown>;
const metinOf = (v: unknown) => (typeof v === "string" ? v : "");

function IcerikGoster({ tur, icerik }: { tur: string; icerik: Icerik }) {
  if (tur === "hafiza") {
    return (
      <div className="grid gap-1">
        <p className="text-sm text-mute">{HAFIZA_TUR_ETIKETI[icerik.tur as HafizaTuru] ?? "Bilinmeyen tür"} · {metinOf(icerik.konu)}</p>
        <p className="whitespace-pre-wrap text-ink">{metinOf(icerik.icerik)}</p>
      </div>
    );
  }
  return (
    <div className="grid gap-1">
      {icerik.kime ? <p className="text-sm text-mute">Kime: {metinOf(icerik.kime)}</p> : null}
      {icerik.konu ? <p className="text-sm text-mute">Konu: {metinOf(icerik.konu)}</p> : null}
      <p className="whitespace-pre-wrap text-ink">{metinOf(icerik.metin)}</p>
    </div>
  );
}

export default async function OnaylarPage() {
  await requireRole(["owner"], "/panel/onaylar");
  const supabase = await createSupabaseServerClient();
  const [bekleyen, son] = await Promise.all([
    supabase.from("onaylar").select("id, tur, ajan, baslik, icerik, created_at").eq("durum", "bekliyor").order("created_at", { ascending: true }),
    supabase.from("onaylar").select("id, tur, ajan, baslik, durum, sahip_notu, karar_zamani").neq("durum", "bekliyor")
      .order("karar_zamani", { ascending: false }).limit(20),
  ]);

  return (
    <div className="grid gap-12">
      <section aria-labelledby="onay-baslik" className="grid gap-4">
        <div>
          <h1 id="onay-baslik" className="t-h2">Onaylar</h1>
          <p className="mt-2 text-mute">Dışarı çıkacak her taslak ve hafızaya girecek her bilgi önce buraya gelir.</p>
        </div>
        {bekleyen.error || !bekleyen.data ? (
          <p className="text-mute">Onaylar okunamadı.</p>
        ) : bekleyen.data.length === 0 ? (
          <p className="text-mute">Onay bekleyen bir şey yok.</p>
        ) : (
          <ul className="grid gap-4">
            {bekleyen.data.map((o) => {
              const icerik = (o.icerik ?? {}) as Icerik;
              return (
                <li key={o.id} className="grid gap-4 rounded-[6px] border border-rule bg-deep p-4">
                  <div>
                    <p className="text-sm text-mute">{ONAY_TUR_ETIKETI[o.tur as OnayTuru] ?? o.tur} · {o.ajan} · {dateTimeFormat.format(new Date(o.created_at))}</p>
                    <h2 className="mt-1 text-ink">{o.baslik}</h2>
                  </div>
                  <IcerikGoster tur={o.tur} icerik={icerik} />
                  <OnayForm id={o.id} metin={metinOf(icerik[duzeltilecekAlan(o.tur)])} ders={o.tur !== "hafiza"} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="karar-baslik">
        <h2 id="karar-baslik" className="t-h3">Son kararlar</h2>
        {son.error ? (
          <p className="mt-4 text-mute">Kararlar okunamadı.</p>
        ) : (son.data ?? []).length === 0 ? (
          <p className="mt-4 text-mute">Henüz karar yok.</p>
        ) : (
          <ul className="mt-4 grid gap-2 text-sm">
            {(son.data ?? []).map((o) => (
              <li key={o.id} className="border-b border-rule pb-2">
                <span className="text-ink">{o.baslik}</span>
                <span className="text-mute"> · {ONAY_DURUM_ETIKETI[o.durum as OnayDurumu] ?? o.durum}</span>
                {o.karar_zamani ? <span className="text-mute"> · {dateTimeFormat.format(new Date(o.karar_zamani))}</span> : null}
                {o.sahip_notu ? <p className="text-mute">Not: {o.sahip_notu}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
