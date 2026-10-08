import { describe, expect, it } from "vitest";
import { normalizeSite, validateLead } from "@/lib/lead/schema";

const valid = { name: "Ada Lovelace", email: "ada@ornek.com", site: "", need: "Gelen talepleri her gün elle CRM'e giriyoruz." };

describe("normalizeSite", () => {
  it("treats an empty value as not given", () => {
    expect(normalizeSite("")).toBe("");
    expect(normalizeSite("   ")).toBe("");
  });

  it("adds https:// to a bare domain", () => {
    expect(normalizeSite("ornek.com")).toBe("https://ornek.com/");
    expect(normalizeSite(" www.ornek.com.tr/hakkimizda ")).toBe("https://www.ornek.com.tr/hakkimizda");
  });

  it("keeps http and https addresses", () => {
    expect(normalizeSite("http://x.co")).toBe("http://x.co/");
    expect(normalizeSite("HTTPS://Ornek.com")).toBe("https://ornek.com/");
  });

  it("rejects other schemes, hosts without a dot and values with spaces", () => {
    expect(normalizeSite("ftp://ornek.com")).toBeNull();
    expect(normalizeSite("javascript://ornek.com")).toBeNull();
    expect(normalizeSite("asd")).toBeNull();
    expect(normalizeSite("localhost:3000")).toBeNull();
    expect(normalizeSite("ornek .com")).toBeNull();
  });
});

describe("validateLead site", () => {
  it("is optional", () => {
    expect(validateLead(valid)).toEqual({});
  });

  it("accepts a bare domain", () => {
    expect(validateLead({ ...valid, site: "ornek.com" })).toEqual({});
  });

  it("reports an invalid address", () => {
    expect(validateLead({ ...valid, site: "asd" }).site).toMatch(/ornek\.com/);
  });

  it("reports an address over the limit", () => {
    expect(validateLead({ ...valid, site: `ornek.com/${"a".repeat(200)}` }).site).toMatch(/en fazla/);
  });
});
