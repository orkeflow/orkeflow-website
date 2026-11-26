import { describe, expect, it } from "vitest";
import { clientKey } from "@/lib/lead/guard";

describe("clientKey", () => {
  it("prefers the visitor address Cloudflare reports", () => {
    const headers = new Headers({ "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1, 10.0.0.1" });
    expect(clientKey(headers)).toBe("203.0.113.7");
  });

  it("falls back to the first forwarded address, then x-real-ip", () => {
    expect(clientKey(new Headers({ "x-forwarded-for": "198.51.100.1, 10.0.0.1" }))).toBe("198.51.100.1");
    expect(clientKey(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientKey(new Headers())).toBe("unknown");
  });
});
