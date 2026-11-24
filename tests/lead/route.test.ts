import { beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({ delivered: [] as unknown[] }));
vi.mock("@/lib/lead/delivery", () => ({
  deliverLead: async (record: unknown) => { s.delivered.push(record); return { ok: true, status: "stored" }; },
  findStoredSubmission: async () => null,
  resolveDeliveryMode: () => "file",
}));

import { POST } from "@/app/api/lead/route";
import { serviceOptions } from "@/content/services";

let ip = 0;
function post(body: Record<string, unknown>) {
  ip += 1; // a fresh client per call keeps the rate limiter out of the way
  return POST(
    new Request("http://localhost/api/lead", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${ip}` },
      body: JSON.stringify(body),
    }),
  );
}

const base = () => ({
  name: "Ayşe Yılmaz",
  email: "ayse@ornek.com",
  phone: "+90 532 000 00 00",
  site: "",
  need: "",
  service: "raporlama",
  kvkk: true,
  source: "/landing",
  submissionId: crypto.randomUUID(),
  startedAt: Date.now() - 10_000,
  website: "",
});

beforeEach(() => { s.delivered = []; });

describe("POST /api/lead", () => {
  it("accepts a request with a service and the KVKK box ticked, filling need from the service", async () => {
    const res = await post(base());
    expect(res.status).toBe(201);
    expect(s.delivered).toHaveLength(1);
    expect(s.delivered[0]).toMatchObject({ service: "raporlama", need: "İlgilendiği hizmet: Raporlama", kvkk: true });
  });

  it("keeps a need the visitor wrote", async () => {
    await post({ ...base(), need: "Haftalık raporu elle hazırlıyoruz." });
    expect(s.delivered[0]).toMatchObject({ need: "Haftalık raporu elle hazırlıyoruz." });
  });

  it("rejects a missing service", async () => {
    const res = await post({ ...base(), service: "" });
    expect(res.status).toBe(422);
    expect((await res.json()).message).toMatch(/hizmeti seçin/);
    expect(s.delivered).toHaveLength(0);
  });

  it("rejects an unknown service", async () => {
    const res = await post({ ...base(), service: "reklam-yonetimi" });
    expect(res.status).toBe(422);
  });

  it("rejects a request without KVKK approval", async () => {
    for (const kvkk of [undefined, false, "true"]) {
      const res = await post({ ...base(), kvkk });
      expect(res.status).toBe(422);
      expect((await res.json()).message).toMatch(/KVKK/);
    }
    expect(s.delivered).toHaveLength(0);
  });
});

describe("serviceOptions", () => {
  it("lists the order assistant first and the not-sure option last", () => {
    expect(serviceOptions[0]).toEqual({ value: "siparis-asistani", label: "WhatsApp Sipariş Asistanı" });
    expect(serviceOptions.at(-1)?.value).toBe("emin-degilim");
    expect(serviceOptions).toHaveLength(8);
  });
});
