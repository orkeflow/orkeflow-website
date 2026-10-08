import { describe, expect, it } from "vitest";
import { panelHomeFor, safeNext } from "@/lib/auth/redirects";

describe("safeNext", () => {
  it.each(["/panel", "/panel/talepler", "/panel/sifre", "/panel/ekip"])("keeps %s", (p) => {
    expect(safeNext(p)).toBe(p);
  });
  it.each([
    "//evil.com", "/\\evil.com", "https://evil.com", "/panel/../giris", "/panelx", "/giris",
    "/panel//evil.com", "/panel?x=1", "", undefined, null, ["/panel"], "/panel/%2e%2e",
  ])("rejects %j", (p) => {
    expect(safeNext(p)).toBe("/panel");
  });
  it("uses the given fallback", () => {
    expect(safeNext("//x", "/panel/musteri")).toBe("/panel/musteri");
  });
});

describe("panelHomeFor", () => {
  it("routes by role", () => {
    expect(panelHomeFor("owner")).toBe("/panel/talepler");
    expect(panelHomeFor("team")).toBe("/panel/talepler");
    expect(panelHomeFor("client")).toBe("/panel/musteri");
  });
});
