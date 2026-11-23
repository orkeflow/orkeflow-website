import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({
  rpc: { data: null as unknown, error: null as null | { code: string } },
  stored: null as null | { request_id: string },
  rpcCalls: [] as unknown[][],
  filters: [] as unknown[][],
  inserts: [] as unknown[][],
  insertResult: { error: null } as { error: null | { code: string } },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    rpc: async (...args: unknown[]) => { s.rpcCalls.push(args); return s.rpc; },
    from: (table: string) => {
      const b: Record<string, unknown> = {
        select: () => b,
        eq: (...args: unknown[]) => { s.filters.push([table, ...args]); return b; },
        maybeSingle: async () => ({ data: s.stored, error: null }),
        insert: async (row: unknown) => { s.inserts.push([table, row]); return s.insertResult; },
      };
      return b;
    },
  }),
}));

import { deliverLead, findStoredSubmission, resolveDeliveryMode, type LeadRecord } from "@/lib/lead/delivery";
import { signBody } from "@/lib/pipeline/signing";

const RUN = "11111111-1111-4111-8111-111111111111";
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

function pipelineEnv() {
  vi.stubEnv("LEAD_DELIVERY", "pipeline");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://ref.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("PIPELINE_START_URL", "https://engine.example/start");
  vi.stubEnv("PIPELINE_WEBHOOK_SECRET", "test-secret");
}

beforeEach(() => {
  s.rpc = { data: RUN, error: null };
  s.stored = null;
  s.rpcCalls = [];
  s.filters = [];
  s.inserts = [];
  s.insertResult = { error: null };
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 202 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("pipeline delivery", () => {
  it("is chosen only when the engine and the Supabase service role are configured", () => {
    pipelineEnv();
    expect(resolveDeliveryMode()).toBe("pipeline");
    vi.stubEnv("PIPELINE_WEBHOOK_SECRET", "");
    expect(resolveDeliveryMode()).toBe("none");
    pipelineEnv();
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(resolveDeliveryMode()).toBe("none");
  });

  it("stores the lead with its run, then sends only the signed run id", async () => {
    pipelineEnv();
    expect(await deliverLead(lead)).toEqual({ ok: true, status: "stored", reference: RUN });
    expect(s.rpcCalls).toEqual([["create_lead_run", {
      p_request_id: "OF-TEST-1", p_submission_id: lead.submissionId, p_name: "Ayşe Yılmaz", p_email: "ayse@ornek.com",
      p_site: "https://ornek.com/", p_need: lead.need, p_service: "", p_source_page: "/iletisim",
    }]]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://engine.example/start");
    expect(JSON.parse(init.body)).toEqual({ type: "orkeflow.pipeline.start", runId: RUN });
    expect(init.body).not.toContain("ayse@ornek.com");
    expect(init.headers["X-Orkeflow-Signature"]).toBe(signBody(init.body, "test-secret"));
  });

  it("stores the phone when the visitor gave one, and sends none when the field was empty", async () => {
    pipelineEnv();
    await deliverLead({ ...lead, phone: "+90 532 000 00 00" });
    await deliverLead({ ...lead, phone: "" });
    const [withPhone, withoutPhone] = s.rpcCalls.map(([, args]) => args as Record<string, unknown>);
    expect(withPhone.p_phone).toBe("+90 532 000 00 00");
    expect("p_phone" in withoutPhone && withoutPhone.p_phone !== undefined).toBe(false);
  });

  it.each([
    ["unreachable", () => fetchMock.mockRejectedValue(new TypeError("fetch failed"))],
    ["answering 500", () => fetchMock.mockResolvedValue(new Response(null, { status: 500 }))],
  ])("still accepts the lead when the engine is %s", async (_, breakEngine) => {
    pipelineEnv();
    breakEngine();
    expect(await deliverLead(lead)).toEqual({ ok: true, status: "stored", reference: RUN });
    // The trace names the run, never the visitor.
    const logged = vi.mocked(console.info).mock.calls.flat().join(" ");
    expect(logged).toContain(RUN);
    expect(logged).not.toContain("ayse@ornek.com");
  });

  it("fails without calling the engine when the lead cannot be stored", async () => {
    pipelineEnv();
    s.rpc = { data: null, error: { code: "23505" } };
    expect(await deliverLead(lead)).toEqual({ ok: false, code: "delivery_failed", detail: "pipeline_store_23505" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("finds an earlier submission by its id", async () => {
    pipelineEnv();
    s.stored = { request_id: "OF-OLD" };
    expect(await findStoredSubmission(lead.submissionId)).toBe("OF-OLD");
    expect(s.filters).toEqual([["leads", "submission_id", lead.submissionId]]);
  });
});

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
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://ref.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  }
  const sent = () =>
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "at" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "msg_1" }), { status: 200 }));

  it("e-mails the lead, then keeps a copy with the phone for the panel", async () => {
    gmailEnv();
    sent();
    expect(await deliverLead({ ...lead, phone: "+90 532 000 00 00" })).toEqual({ ok: true, status: "delivered", reference: "msg_1" });
    expect(s.inserts).toEqual([["leads", {
      request_id: "OF-TEST-1", submission_id: lead.submissionId, name: "Ayşe Yılmaz", email: "ayse@ornek.com",
      site: "https://ornek.com/", need: lead.need, service: "", source_page: "/iletisim", phone: "+90 532 000 00 00",
    }]]);
    expect(s.rpcCalls).toEqual([]);
  });

  it("stores no phone when the field was empty", async () => {
    gmailEnv();
    sent();
    await deliverLead({ ...lead, phone: "" });
    expect((s.inserts[0][1] as { phone: unknown }).phone).toBeNull();
  });

  it("still reports the e-mail as delivered when the copy cannot be stored, and logs no personal data", async () => {
    gmailEnv();
    sent();
    s.insertResult = { error: { code: "PGRST301" } };
    expect(await deliverLead(lead)).toEqual({ ok: true, status: "delivered", reference: "msg_1" });
    const logged = vi.mocked(console.info).mock.calls.flat().join(" ");
    expect(logged).toContain("OF-TEST-1");
    expect(logged).not.toContain("ayse@ornek.com");
  });

  it("keeps no copy without the Supabase service role", async () => {
    gmailEnv();
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    sent();
    expect(await deliverLead(lead)).toEqual({ ok: true, status: "delivered", reference: "msg_1" });
    expect(s.inserts).toEqual([]);
  });

  it("sends a UTF-8 message from the Gmail account with the visitor as reply-to", async () => {
    gmailEnv();
    sent();
    await deliverLead(lead);
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe("https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    expect(init.headers.Authorization).toBe("Bearer at");
    const mime = Buffer.from(JSON.parse(init.body).raw, "base64url").toString("utf8");
    expect(mime).toContain("From: site@orkeflow.test");
    expect(mime).toContain("To: info@orkeflow.test");
    expect(mime).toContain("Reply-To: ayse@ornek.com");
    expect(mime).toContain(`Subject: =?UTF-8?B?${Buffer.from("Yeni proje talebi OF-TEST-1: Ayşe Yılmaz").toString("base64")}?=`);
  });

  it("fails honestly when Google refuses the grant", async () => {
    gmailEnv();
    fetchMock.mockResolvedValue(new Response(null, { status: 400 }));
    expect(await deliverLead(lead)).toEqual({ ok: false, code: "delivery_failed", detail: "gmail_token_400" });
  });

  it("keeps no copy when the e-mail was not sent", async () => {
    gmailEnv();
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "at" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }));
    expect(await deliverLead(lead)).toEqual({ ok: false, code: "delivery_failed", detail: "gmail_status_500" });
    expect(s.inserts).toEqual([]);
  });
});
