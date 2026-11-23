import { cikisYap } from "@/lib/musteri/cikis";

// One-click opt-out (RFC 8058): mail apps POST here from the List-Unsubscribe header, without opening a page.
export async function POST(request: Request) {
  const jeton = new URL(request.url).searchParams.get("j") ?? "";
  const sonuc = await cikisYap(jeton);
  const status = sonuc === "tamam" ? 200 : sonuc === "yok" ? 404 : 500;
  return Response.json({ sonuc }, { status, headers: { "Cache-Control": "no-store" } });
}
