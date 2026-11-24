// One-click opt-out (RFC 8058) from mails sent before the customer list was removed. No such mail is sent any
// more, so every token is already "out": answer 200 so the mail app shows success.
export async function POST() {
  return Response.json({ sonuc: "tamam" }, { headers: { "Cache-Control": "no-store" } });
}
