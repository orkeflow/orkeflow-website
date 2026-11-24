import type { NextRequest } from "next/server";
import { userWithRole } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PROJESIZ, listeCsv } from "@/lib/musteri/liste";

const KOLONLAR = "ad_soyad, unvan, sirket, sehir, linkedin, eposta, eposta_dogrulama, puan, satis_gerekcesi, kaynaklar, durum, durum_notu";
const ANAHTAR = /^[a-z0-9-]{2,40}$/;

// Owner only: one project's people as a table file. Anyone else gets a plain 404, like the pages.
export async function GET(request: NextRequest) {
  if (!(await userWithRole(["owner"]))) return new Response("Bulunamadı", { status: 404 });
  const proje = request.nextUrl.searchParams.get("proje") ?? "";
  if (!ANAHTAR.test(proje)) return new Response("Proje seçilmedi", { status: 400 });

  const supabase = await createSupabaseServerClient();
  let sorgu = supabase.from("outbound_leads").select(KOLONLAR);
  sorgu = proje === PROJESIZ ? sorgu.is("proje", null) : sorgu.eq("proje", proje);
  const { data, error } = await sorgu.order("puan", { ascending: false }).order("created_at", { ascending: false }).limit(5000);
  if (error) return new Response("Liste okunamadı", { status: 500 });

  const gun = new Date().toISOString().slice(0, 10);
  return new Response(listeCsv(data ?? []), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="musteri-listesi-${proje}-${gun}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
