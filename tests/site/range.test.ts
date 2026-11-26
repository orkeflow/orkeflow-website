import { describe, expect, it } from "vitest";
import { parseRange, serveWithRanges } from "../../cloudflare/range.mjs";

const file = new Uint8Array(Array.from({ length: 100 }, (_, i) => i));
const asset = async () =>
  new Response(file, { status: 200, headers: { "Content-Type": "video/mp4", "Cache-Control": "public, max-age=604800" } });
const get = (range?: string) =>
  new Request("https://orkeflow.com/media/a.mp4", { headers: range ? { range } : {} });

describe("parseRange", () => {
  it("reads start-end, open-ended and suffix ranges", () => {
    expect(parseRange("bytes=0-1", 100)).toEqual({ start: 0, end: 1 });
    expect(parseRange("bytes=90-", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=50-500", 100)).toEqual({ start: 50, end: 99 });
  });

  it("rejects ranges outside the file and ignores what it cannot read", () => {
    expect(parseRange("bytes=100-", 100)).toBe("unsatisfiable");
    expect(parseRange("bytes=-0", 100)).toBe("unsatisfiable");
    expect(parseRange("bytes=0-1,5-6", 100)).toBeNull();
    expect(parseRange(null, 100)).toBeNull();
  });
});

describe("serveWithRanges", () => {
  it("answers a range with 206 and only those bytes, keeping the file headers", async () => {
    const res = await serveWithRanges(get("bytes=0-1"), asset);
    expect(res.status).toBe(206);
    expect(res.headers.get("content-range")).toBe("bytes 0-1/100");
    expect(res.headers.get("cache-control")).toBe("public, max-age=604800");
    expect([...new Uint8Array(await res.arrayBuffer())]).toEqual([0, 1]);
  });

  it("answers without a range with the whole file and advertises ranges", async () => {
    const res = await serveWithRanges(get(), asset);
    expect(res.status).toBe(200);
    expect(res.headers.get("accept-ranges")).toBe("bytes");
    expect((await res.arrayBuffer()).byteLength).toBe(100);
  });

  it("answers 416 past the end and passes a missing file through", async () => {
    expect((await serveWithRanges(get("bytes=200-"), asset)).status).toBe(416);
    const missing = await serveWithRanges(get("bytes=0-1"), async () => new Response("no", { status: 404 }));
    expect(missing.status).toBe(404);
  });
});
