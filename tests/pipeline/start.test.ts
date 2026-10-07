import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signBody } from "@/lib/pipeline/signing";
import { pipelineConfigured, startRun } from "@/lib/pipeline/start";

const RUN = "00000000-0000-4000-8000-000000000001";
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubEnv("PIPELINE_START_URL", "https://engine.example/start");
  vi.stubEnv("PIPELINE_WEBHOOK_SECRET", "test-secret");
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 202 }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("signBody", () => {
  // Same vector as engine/tests/test_signing.py, which pins the two sides together.
  it("matches the engine's HMAC", () => {
    const body = JSON.stringify({ type: "orkeflow.pipeline.start", runId: RUN });
    expect(signBody(body, "test-secret")).toBe("sha256=fb0b06e2acfdc9fa8346fabb84633eafd8eac1f7b40dfa3b551a5400878c6355");
  });
});

describe("startRun", () => {
  it("posts only the run id, signed", async () => {
    expect(await startRun(RUN)).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://engine.example/start");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ type: "orkeflow.pipeline.start", runId: RUN });
    expect(init.headers["X-Orkeflow-Signature"]).toBe(signBody(init.body, "test-secret"));
  });
  it("reports an engine error status", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }));
    expect(await startRun(RUN)).toEqual({ ok: false, detail: "engine_status_503" });
  });
  it("reports an unreachable engine without throwing", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    expect(await startRun(RUN)).toEqual({ ok: false, detail: "engine_TypeError" });
  });
  it("does nothing when the engine is not configured", async () => {
    vi.stubEnv("PIPELINE_START_URL", "");
    expect(pipelineConfigured()).toBe(false);
    expect(await startRun(RUN)).toEqual({ ok: false, detail: "pipeline_not_configured" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
