import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deliverLead, type LeadRecord } from "@/lib/lead/delivery";
import { signBody } from "@/lib/lead/signing";

const lead: LeadRecord = {
  requestId: "OF-TEST-1",
  submissionId: "22222222-2222-4222-8222-222222222222",
  createdAt: "2026-10-07T10:00:00.000Z",
  sourcePage: "/iletisim",
  service: "",
  name: "Ayşe Yılmaz",
  email: "ayse@ornek.com",
  site: "https://ornek.com/",
  need: "Teklif toplama süreci elle yürüyor, otomatikleştirmek istiyoruz.",
};
const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 202 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("webhook delivery", () => {
  it("signs with the shared helper", async () => {
    vi.stubEnv("LEAD_DELIVERY", "webhook");
    vi.stubEnv("LEAD_WEBHOOK_URL", "https://hooks.example/lead");
    vi.stubEnv("LEAD_WEBHOOK_SECRET", "hook-secret");
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
    expect(await deliverLead(lead)).toEqual({ ok: true, status: "delivered" });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers["X-Orkeflow-Signature"]).toBe(signBody(init.body, "hook-secret"));
  });
});

describe("gmail delivery", () => {
  function gmailEnv() {
    vi.stubEnv("LEAD_DELIVERY", "gmail");
    vi.stubEnv("GMAIL_TOKEN_JSON", JSON.stringify({ client_id: "cid", client_secret: "sec", refresh_token: "rt" }));
    vi.stubEnv("LEAD_EMAIL_TO", "info@orkeflow.test");
    vi.stubEnv("LEAD_EMAIL_FROM", "site@orkeflow.test");
  }
  const sent = () =>
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "at" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "msg_1" }), { status: 200 }));

  it("e-mails the lead with its phone and reports the Gmail message id", async () => {
    gmailEnv();
    sent();
    expect(await deliverLead({ ...lead, phone: "+90 532 000 00 00" })).toEqual({ ok: true, status: "delivered", reference: "msg_1" });
    const mime = Buffer.from(JSON.parse(fetchMock.mock.calls[1][1].body).raw, "base64url").toString("utf8");
    const body = Buffer.from(mime.split("\r\n\r\n")[1], "base64").toString("utf8");
    expect(body).toContain("Telefon: +90 532 000 00 00");
  });

  it("sends a UTF-8 message to the visitor with the owner in Bcc", async () => {
    gmailEnv();
    sent();
    await deliverLead(lead);
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe("https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    expect(init.headers.Authorization).toBe("Bearer at");
    const mime = Buffer.from(JSON.parse(init.body).raw, "base64url").toString("utf8");
    expect(mime).toContain("From: site@orkeflow.test");
    expect(mime).toContain(`To: ${lead.email}`);
    expect(mime).toContain("Bcc: info@orkeflow.test");
    expect(mime).not.toContain("Reply-To:");
    expect(mime).toContain(`Subject: =?UTF-8?B?${Buffer.from("Talebiniz alındı: OF-TEST-1").toString("base64")}?=`);
    const body = Buffer.from(mime.split("\r\n\r\n")[1], "base64").toString("utf8");
    expect(body).toContain("Talebiniz bize ulaştı. Talep numaranız: OF-TEST-1");
    expect(body).toContain("Merhaba Ayşe,");
  });

  it("sends no copy when LEAD_EMAIL_TO holds no address", async () => {
    gmailEnv();
    vi.stubEnv("LEAD_EMAIL_TO", "yok");
    sent();
    expect(await deliverLead(lead)).toMatchObject({ ok: true });
    const mime = Buffer.from(JSON.parse(fetchMock.mock.calls[1][1].body).raw, "base64url").toString("utf8");
    expect(mime).toContain(`To: ${lead.email}`);
    expect(mime).not.toContain("Bcc:");
  });

  it("fails honestly when Google refuses the grant", async () => {
    gmailEnv();
    fetchMock.mockResolvedValue(new Response(null, { status: 400 }));
    expect(await deliverLead(lead)).toEqual({ ok: false, code: "delivery_failed", detail: "gmail_token_400" });
  });

  it("fails honestly when Gmail does not accept the message", async () => {
    gmailEnv();
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "at" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }));
    expect(await deliverLead(lead)).toEqual({ ok: false, code: "delivery_failed", detail: "gmail_status_500" });
  });

  it("adds a delivered lead to the Notion list", async () => {
    gmailEnv();
    vi.stubEnv("NOTION_TOKEN", "ntn_test");
    vi.stubEnv("NOTION_TALEPLER_DB_ID", "db123");
    sent();
    expect(await deliverLead(lead)).toEqual({ ok: true, status: "delivered", reference: "msg_1" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[2][0]).toBe("https://api.notion.com/v1/pages");
  });

  it("keeps the delivery successful when Notion fails", async () => {
    gmailEnv();
    vi.stubEnv("NOTION_TOKEN", "ntn_test");
    vi.stubEnv("NOTION_TALEPLER_DB_ID", "db123");
    sent().mockResolvedValueOnce(new Response("{}", { status: 503 }));
    expect(await deliverLead(lead)).toEqual({ ok: true, status: "delivered", reference: "msg_1" });
  });

  it("does not add a lead to Notion when the e-mail was not sent", async () => {
    gmailEnv();
    vi.stubEnv("NOTION_TOKEN", "ntn_test");
    vi.stubEnv("NOTION_TALEPLER_DB_ID", "db123");
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "at" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }));
    await deliverLead(lead);
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("api.notion.com"))).toBe(false);
  });
});
