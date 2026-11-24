import "server-only";
import { serviceOptions } from "@/content/services";
import type { LeadRecord } from "./delivery";

const NOTION_PAGES = "https://api.notion.com/v1/pages";
const NOTION_VERSION = "2022-06-28";
const REPLY_FROM = "info@orkeflow.com";

const text = (value: string) => [{ text: { content: value.slice(0, 2000) } }];

/** Gmail compose as info@orkeflow.com, addressed to the visitor; the owner writes and sends it. */
export function replyLink(email: string): string {
  const q = { authuser: REPLY_FROM, view: "cm", fs: "1", to: email, su: "Orkeflow: talebiniz hakkında" };
  return `https://mail.google.com/mail/?${Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
}

function properties(lead: LeadRecord) {
  // Notion select names cannot hold commas: "Henüz emin değilim, sizi arayalım" becomes "Henüz emin değilim".
  const service = serviceOptions.find((o) => o.value === lead.service)?.label.split(",")[0].trim();
  return {
    Ad: { title: text(lead.name) },
    "E-posta": { email: lead.email },
    ...(lead.phone ? { Telefon: { phone_number: lead.phone } } : {}),
    ...(service ? { Hizmet: { select: { name: service } } } : {}),
    ...(lead.site ? { "Web Sitesi": { url: lead.site } } : {}),
    "İhtiyaç": { rich_text: text(lead.need) },
    Durum: { select: { name: "Yeni" } },
    Tarih: { date: { start: lead.createdAt } },
    ...(lead.sourcePage ? { "Kaynak Sayfa": { rich_text: text(lead.sourcePage) } } : {}),
    "Talep No": { rich_text: text(lead.requestId) },
    "Cevap Yaz": { url: replyLink(lead.email) },
  };
}

// The e-mail is the delivery; this row only feeds the owner's Notion list (Orkeflow Lead Listesi / Site Talepleri).
// A failure is logged by request id and never turns a sent e-mail into an error.
export async function addLeadToNotion(lead: LeadRecord): Promise<void> {
  const token = process.env.NOTION_TOKEN;
  const database = process.env.NOTION_TALEPLER_DB_ID;
  if (!token || !database) return;
  const failed = (code: string) => console.info(JSON.stringify({ event: "lead_notion_failed", requestId: lead.requestId, code }));
  try {
    const response = await fetch(NOTION_PAGES, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Notion-Version": NOTION_VERSION, "Content-Type": "application/json" },
      body: JSON.stringify({ parent: { database_id: database }, properties: properties(lead) }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) failed(`status_${response.status}`);
  } catch (error) {
    failed(error instanceof Error ? error.name : "unknown");
  }
}
