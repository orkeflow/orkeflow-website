"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/auth/actions";
import { userWithRole } from "@/lib/auth/dal";
import { isUuid } from "@/lib/pipeline/ids";
import type { Json } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { duzeltilecekAlan } from "./etiketler";

// Runs as the signed-in owner: the owner-only RLS policies apply on top of the role check.
const DENIED: FormState = { error: "Bu işlem için yetkiniz yok." };
const KARARLAR = ["onaylandi", "duzeltildi", "reddedildi"] as const;
type Karar = (typeof KARARLAR)[number];
const KARAR_MESAJI: Record<Karar, string> = { onaylandi: "Onaylandı.", duzeltildi: "Düzeltilerek onaylandı.", reddedildi: "Reddedildi." };
const AJAN = /^[a-z_]{2,40}$/;
const field = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();

const owner = () => userWithRole(["owner"]);

export async function onayKarar(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = field(fd, "id");
  const karar = field(fd, "karar") as Karar;
  if (!KARARLAR.includes(karar)) return { error: "Geçersiz karar." };
  if (!isUuid(id)) return { error: "Onay bulunamadı." };
  const metin = field(fd, "metin");
  if (karar === "duzeltildi" && !metin) return { error: "Düzeltilmiş metni yazın." };

  const supabase = await createSupabaseServerClient();
  let duzeltilmis: Json | undefined;
  if (karar === "duzeltildi") {
    const { data, error } = await supabase.from("onaylar").select("tur, icerik").eq("id", id).maybeSingle();
    if (error || !data) return { error: "Onay bulunamadı." };
    duzeltilmis = { ...(data.icerik as { [key: string]: Json | undefined }), [duzeltilecekAlan(data.tur)]: metin };
  }
  const { data: sonuc, error } = await supabase.rpc("onay_karar", {
    p_id: id, p_karar: karar, p_not: field(fd, "not") || undefined, p_duzeltilmis: duzeltilmis,
  });
  if (error) return { error: "Karar kaydedilemedi. Tekrar deneyin." };
  if (sonuc === "yok") return { error: "Bu öğe zaten karara bağlanmış." };
  revalidatePath("/panel/onaylar");
  revalidatePath("/panel/hafiza");
  revalidatePath("/panel/yonetim");
  return { notice: KARAR_MESAJI[karar] };
}

export async function ajanDurumu(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const ajan = field(fd, "ajan");
  if (!AJAN.test(ajan)) return { error: "Ajan bulunamadı." };
  const aktif = field(fd, "aktif") === "1";
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("ajanlar").update({ aktif }).eq("anahtar", ajan);
  if (error) return { error: "Kaydedilemedi. Tekrar deneyin." };
  revalidatePath("/panel/ajanlar");
  return { notice: aktif ? "Ajan açıldı." : "Ajan kapatıldı." };
}

export async function ajanCalistir(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const ajan = field(fd, "ajan");
  if (!AJAN.test(ajan)) return { error: "Ajan bulunamadı." };
  const supabase = await createSupabaseServerClient();
  const { data: suren, error: okuma } = await supabase
    .from("ajan_isleri").select("id").eq("ajan", ajan).eq("tur", "zamanli").in("durum", ["bekliyor", "calisiyor"]).limit(1);
  if (okuma) return { error: "İşler okunamadı. Tekrar deneyin." };
  if (suren && suren.length > 0) return { error: "Bu ajan zaten sırada ya da çalışıyor." };
  const { error } = await supabase.from("ajan_isleri").insert({ ajan, tur: "zamanli" });
  if (error) return { error: "Sıraya alınamadı. Tekrar deneyin." };
  revalidatePath("/panel/ajanlar");
  return { notice: "Sıraya alındı. Bir dakika içinde başlar." };
}

export async function hafizaDuzelt(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = field(fd, "id");
  const konu = field(fd, "konu");
  const icerik = field(fd, "icerik");
  if (!isUuid(id)) return { error: "Kayıt bulunamadı." };
  if (!konu || !icerik) return { error: "Konu ve içerik gerekli." };
  if (konu.length > 200) return { error: "Konu en çok 200 karakter olabilir." };
  if (icerik.length > 4000) return { error: "İçerik en çok 4000 karakter olabilir." };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("hafiza_duzelt", { p_id: id, p_konu: konu, p_icerik: icerik });
  if (error) return { error: "Kaydedilemedi. Tekrar deneyin." };
  if (!data) return { error: "Kayıt bulunamadı." };
  revalidatePath("/panel/hafiza");
  return { notice: "Kaydedildi." };
}

export async function hafizaSil(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = field(fd, "id");
  if (!isUuid(id)) return { error: "Kayıt bulunamadı." };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("hafiza").update({ durum: "silindi" }).eq("id", id).eq("durum", "aktif").select("id");
  if (error) return { error: "Silinemedi. Tekrar deneyin." };
  if (!data || data.length === 0) return { error: "Kayıt bulunamadı." };
  revalidatePath("/panel/hafiza");
  return { notice: "Silindi." };
}
