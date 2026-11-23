"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/auth/actions";
import { userWithRole } from "@/lib/auth/dal";
import { isUuid } from "@/lib/pipeline/ids";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ilkBenzerlik, type MailMetni } from "./benzerlik";
import { ADET_EN_COK } from "./etiketler";

// Runs as the signed-in owner. Status changes go through the owner-only database functions, which repeat the
// rules (verified address, no opt-out, clean draft), so a page bug cannot send a mail the owner did not approve.
const DENIED: FormState = { error: "Bu işlem için yetkiniz yok." };
const BASE = "/panel/yonetim/musteri-bulma";
const ISARETLER = ["reddetti", "cevap_geldi", "kapali"] as const;
type Isaret = (typeof ISARETLER)[number];
const ISARET_MESAJI: Record<Isaret, string> = {
  reddetti: "Reddetti olarak işaretlendi. Bu kişiye bir daha mail gitmez.",
  cevap_geldi: "Cevap geldi olarak işaretlendi. Otomatik mail durdu.",
  kapali: "Kapatıldı. Bu kişiye bir daha mail gitmez.",
};
const EN_COK_SECIM = 100;

const field = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();
const owner = () => userWithRole(["owner"]);
const sayi = (v: string) => (/^\d{1,3}$/.test(v) ? Number(v) : NaN);

function yenile(leadId?: string) {
  revalidatePath(BASE);
  if (leadId) revalidatePath(`${BASE}/${leadId}`);
  revalidatePath("/panel/yonetim");
}

type Supabase = Awaited<ReturnType<typeof createSupabaseServerClient>>;
type Kisi = { ad_soyad: string; sirket: string; sehir: string | null } | null;
const haric = (k: Kisi) => (k ? [k.ad_soyad, k.sirket, k.sehir ?? ""] : []);

/** Every mail ever written, as similarity input, keyed by id. */
async function tumMailler(supabase: Supabase) {
  const { data, error } = await supabase.from("outbound_mails").select("id, lead_id, konu, metin, outbound_leads(ad_soyad, sirket, sehir)");
  if (error || !data) return null;
  return data.map((m) => ({
    id: m.id,
    lead_id: m.lead_id,
    metin: { konu: m.konu, metin: m.metin, haric: haric(m.outbound_leads as Kisi) } satisfies MailMetni,
  }));
}

export async function aramaBaslat(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const sektor = field(fd, "sektor");
  const sehir = field(fd, "sehir");
  const adet = sayi(field(fd, "adet"));
  if (sektor.length < 2 || sektor.length > 80) return { error: "Sektörü yazın (2-80 karakter)." };
  if (sehir.length < 2 || sehir.length > 60) return { error: "Şehri yazın (2-60 karakter)." };
  if (!Number.isInteger(adet) || adet < 1 || adet > ADET_EN_COK) return { error: `Adet 1 ile ${ADET_EN_COK} arasında olmalı.` };
  if (field(fd, "kredi_onay") !== "1") return { error: "Başlamadan önce tahmini harcamayı onaylayın." };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("outbound_arama_baslat", { p_sektor: sektor, p_sehir: sehir, p_adet: adet });
  if (error) return { error: "Arama başlatılamadı. Tekrar deneyin." };
  if (data === "suren_var") return { error: "Süren bir arama var. O bitince yenisini başlatın." };
  yenile();
  return { notice: "Arama sıraya alındı. Sonuçlar birkaç dakika içinde gelmeye başlar." };
}

export async function taslakKaydet(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = field(fd, "id");
  const konu = field(fd, "konu");
  const metin = String(fd.get("metin") ?? "").replace(/\r\n/g, "\n").trim();
  if (!isUuid(id)) return { error: "Taslak bulunamadı." };
  if (!konu || konu.length > 200) return { error: "Konu 1-200 karakter olmalı." };
  if (/[\r\n]/.test(konu)) return { error: "Konu tek satır olmalı." };
  if (!metin || metin.length > 5000) return { error: "Metin 1-5000 karakter olmalı." };

  const supabase = await createSupabaseServerClient();
  const [kendi, hepsi] = await Promise.all([
    supabase.from("outbound_mails").select("id, lead_id, durum, outbound_leads(ad_soyad, sirket, sehir)").eq("id", id).maybeSingle(),
    tumMailler(supabase),
  ]);
  if (kendi.error || !kendi.data || !hepsi) return { error: "Taslak okunamadı. Tekrar deneyin." };
  if (kendi.data.durum !== "taslak") return { error: "Bu mail artık taslak değil, düzenlenemez." };

  const engel = ilkBenzerlik(
    { konu, metin, haric: haric(kendi.data.outbound_leads as Kisi) },
    hepsi.filter((m) => m.id !== id).map((m) => m.metin),
  );
  const { data, error } = await supabase
    .from("outbound_mails")
    .update({ konu, metin, benzerlik_engeli: engel, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("durum", "taslak")
    .select("id");
  if (error) return { error: "Kaydedilemedi. Tekrar deneyin." };
  if (!data || data.length === 0) return { error: "Bu mail artık taslak değil, düzenlenemez." };
  yenile(kendi.data.lead_id);
  return engel ? { error: `Kaydedildi ama onaylanamaz: ${engel} Metni değiştirin.` } : { notice: "Kaydedildi." };
}

export async function topluOnayla(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const ids = [...new Set(fd.getAll("id").map((v) => String(v).trim()))].filter(isUuid);
  if (ids.length === 0) return { error: "Onaylanacak taslak seçin." };
  if (ids.length > EN_COK_SECIM) return { error: `Bir seferde en çok ${EN_COK_SECIM} taslak onaylanır.` };

  const supabase = await createSupabaseServerClient();
  const hepsi = await tumMailler(supabase);
  if (!hepsi) return { error: "Taslaklar okunamadı. Tekrar deneyin." };

  // Other drafts may have changed since this one was saved: check again, and block what now repeats.
  const temiz: string[] = [];
  let engellenen = 0;
  for (const id of ids) {
    const aday = hepsi.find((m) => m.id === id);
    if (!aday) continue;
    const engel = ilkBenzerlik(aday.metin, hepsi.filter((m) => m.id !== id).map((m) => m.metin));
    if (engel) {
      engellenen += 1;
      await supabase.from("outbound_mails").update({ benzerlik_engeli: engel }).eq("id", id).eq("durum", "taslak");
    } else {
      temiz.push(id);
    }
  }

  let onaylanan = 0;
  if (temiz.length > 0) {
    const { data, error } = await supabase.rpc("outbound_onayla", { p_ids: temiz });
    if (error) return { error: "Onay kaydedilemedi. Tekrar deneyin." };
    onaylanan = typeof data === "number" ? data : 0;
  }
  yenile();
  const atlanan = ids.length - onaylanan - engellenen;
  const parcalar = [`${onaylanan} mail onaylandı, gönderim sırasına girdi.`];
  if (engellenen) parcalar.push(`${engellenen} taslak başka bir maile benzediği için onaylanmadı.`);
  if (atlanan > 0) parcalar.push(`${atlanan} taslak onaylanamadı (adres doğrulanmamış, kişi ayrılmış ya da taslak değil).`);
  return onaylanan > 0 ? { notice: parcalar.join(" ") } : { error: parcalar.join(" ") };
}

export async function leadIsaretle(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = field(fd, "id");
  const durum = field(fd, "durum") as Isaret;
  if (!isUuid(id)) return { error: "Kişi bulunamadı." };
  if (!ISARETLER.includes(durum)) return { error: "Geçersiz işaret." };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("outbound_isaretle", { p_lead: id, p_durum: durum });
  if (error) return { error: "Kaydedilemedi. Tekrar deneyin." };
  if (data === "yok") return { error: "Kişi bulunamadı." };
  yenile(id);
  return { notice: ISARET_MESAJI[durum] };
}

export async function taslakYenidenYaz(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = field(fd, "id");
  if (!isUuid(id)) return { error: "Taslak bulunamadı." };
  const supabase = await createSupabaseServerClient();
  const { data: mail, error } = await supabase.from("outbound_mails").select("id, lead_id, tur, durum").eq("id", id).maybeSingle();
  if (error || !mail) return { error: "Taslak bulunamadı." };
  if (mail.durum !== "taslak") return { error: "Yalnız taslak yeniden yazılır." };
  const { data: suren, error: okuma } = await supabase
    .from("ajan_isleri").select("id").eq("ajan", "musteri_bulma").eq("tur", "taslak").in("durum", ["bekliyor", "calisiyor"])
    .eq("girdi->>mail_id", id).limit(1);
  if (okuma) return { error: "İşler okunamadı. Tekrar deneyin." };
  if (suren && suren.length > 0) return { error: "Bu taslak zaten yeniden yazılıyor." };
  const { error: ekleme } = await supabase.from("ajan_isleri").insert({
    ajan: "musteri_bulma", tur: "taslak", girdi: { lead_id: mail.lead_id, tur: mail.tur, mail_id: mail.id },
  });
  if (ekleme) return { error: "Sıraya alınamadı. Tekrar deneyin." };
  yenile(mail.lead_id);
  return { notice: "Yeniden yazılıyor. Bir iki dakika içinde yenilenir." };
}

export async function ayarKaydet(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const gunluk = sayi(field(fd, "gunluk_sinir"));
  const taslak = sayi(field(fd, "taslak_esigi"));
  const beklet = sayi(field(fd, "beklet_esigi"));
  if (!Number.isInteger(gunluk) || gunluk < 1 || gunluk > 100) return { error: "Günlük sınır 1 ile 100 arasında olmalı." };
  if (!Number.isInteger(taslak) || taslak < 1 || taslak > 100) return { error: "Taslak eşiği 1 ile 100 arasında olmalı." };
  if (!Number.isInteger(beklet) || beklet < 0 || beklet >= taslak) return { error: "Bekletme eşiği taslak eşiğinden küçük olmalı." };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("outbound_settings").update({ gunluk_sinir: gunluk, taslak_esigi: taslak, beklet_esigi: beklet }).eq("id", 1);
  if (error) return { error: "Kaydedilemedi. Tekrar deneyin." };
  yenile();
  return { notice: "Kaydedildi." };
}
