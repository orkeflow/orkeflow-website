import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addLeadToNotion, replyLink } from "@/lib/lead/notion";
import type { LeadRecord } from "@/lib/lead/delivery";

const lead: LeadRecord = {
  requestId: "OF-TEST-1",
  submissionId: "22222222-2222-4222-8222-222222222222",
  createdAt: "2026-11-24T10:00:00.000Z",
  sourcePage: "/iletisim",
  service: "emin-degilim",
  name: "Ayşe Yılmaz",
  email: "ayse@ornek.com",
  site: "https://ornek.com/",
  need: "İlgilendiği hizmet: Henüz emin değilim, sizi arayalım",
  phone: "+90 532 000 00 00",
};
const fetchMock = vi.fn();
const notionEnv = () => {
  vi.stubEnv("NOTION_TOKEN", "ntn_test");
  vi.stubEnv("NOTION_TALEPLER_DB_ID", "db123");
};

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("addLeadToNotion", () => {
  it("adds the request as a new row in Site Talepleri", async () => {
    notionEnv();
    await addLeadToNotion(lead);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.notion.com/v1/pages");
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer ntn_test");
    expect(init.headers["Notion-Version"]).toBe("2022-06-28");
    const body = JSON.parse(init.body);
    expect(body.parent).toEqual({ database_id: "db123" });
    const p = body.properties;
    expect(p.Ad.title[0].text.content).toBe("Ayşe Yılmaz");
    expect(p["E-posta"].email).toBe("ayse@ornek.com");
    expect(p.Telefon.phone_number).toBe("+90 532 000 00 00");
    // Notion select names cannot hold commas; the label is cut at the first one.
    expect(p.Hizmet.select.name).toBe("Henüz emin değilim");
    expect(p["Web Sitesi"].url).toBe("https://ornek.com/");
    expect(p.Durum.select.name).toBe("Yeni");
    expect(p.Tarih.date.start).toBe("2026-11-24T10:00:00.000Z");
    expect(p["Talep No"].rich_text[0].text.content).toBe("OF-TEST-1");
    expect(p["Kaynak Sayfa"].rich_text[0].text.content).toBe("/iletisim");
    expect(p["Cevap Yaz"].url).toBe(replyLink("ayse@ornek.com"));
  });

  it("leaves out empty phone, site and service", async () => {
    notionEnv();
    await addLeadToNotion({ ...lead, phone: undefined, site: "", service: "", sourcePage: null });
    const p = JSON.parse(fetchMock.mock.calls[0][1].body).properties;
    expect(p.Telefon).toBeUndefined();
    expect(p["Web Sitesi"]).toBeUndefined();
    expect(p.Hizmet).toBeUndefined();
    expect(p["Kaynak Sayfa"]).toBeUndefined();
  });

  it("does nothing without the Notion settings", async () => {
    await addLeadToNotion(lead);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never throws when Notion refuses or times out", async () => {
    notionEnv();
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 500 }));
    await expect(addLeadToNotion(lead)).resolves.toBeUndefined();
    fetchMock.mockRejectedValueOnce(Object.assign(new Error("t"), { name: "TimeoutError" }));
    await expect(addLeadToNotion(lead)).resolves.toBeUndefined();
    const logged = vi.mocked(console.info).mock.calls.map(([line]) => JSON.parse(String(line)));
    expect(logged).toEqual([
      { event: "lead_notion_failed", requestId: "OF-TEST-1", code: "status_500" },
      { event: "lead_notion_failed", requestId: "OF-TEST-1", code: "TimeoutError" },
    ]);
  });
});

describe("replyLink", () => {
  it("opens Gmail compose as info@orkeflow.com with the recipient and subject filled in", () => {
    const u = new URL(replyLink("ayse@ornek.com"));
    expect(u.origin + u.pathname).toBe("https://mail.google.com/mail/");
    expect(u.searchParams.get("authuser")).toBe("info@orkeflow.com");
    expect(u.searchParams.get("view")).toBe("cm");
    expect(u.searchParams.get("to")).toBe("ayse@ornek.com");
    expect(u.searchParams.get("su")).toBe("Orkeflow: talebiniz hakkında");
    expect(replyLink("a@b.com")).not.toContain("+");
  });
});
