import { describe, expect, it } from "vitest";
import { authorize, INTERNAL_ROLES, isRole, panelNavFor, type SessionUser } from "@/lib/auth/access";

const user = (role: SessionUser["role"]): SessionUser => ({
  id: "u1", email: "u@x.test", fullName: "U", role, orgId: role === "client" ? "o1" : null,
});

describe("authorize", () => {
  it("asks anonymous visitors to log in", () => {
    expect(authorize(null, INTERNAL_ROLES)).toBe("login");
  });
  it("hides internal areas from clients", () => {
    expect(authorize(user("client"), INTERNAL_ROLES)).toBe("not_found");
  });
  it("lets owner and team into internal areas", () => {
    expect(authorize(user("owner"), INTERNAL_ROLES)).toBe("ok");
    expect(authorize(user("team"), INTERNAL_ROLES)).toBe("ok");
  });
  it("hides owner-only areas from team", () => {
    expect(authorize(user("team"), ["owner"])).toBe("not_found");
  });
  it("hides the client panel from internal users", () => {
    expect(authorize(user("owner"), ["client"])).toBe("not_found");
  });
});

describe("isRole", () => {
  it("accepts only known roles", () => {
    expect(isRole("owner")).toBe(true);
    expect(isRole("admin")).toBe(false);
    expect(isRole(undefined)).toBe(false);
  });
});

describe("panelNavFor", () => {
  const hrefs = (role: SessionUser["role"]) => panelNavFor(role).map((i) => i.href);
  it("never gives clients the internal links", () => {
    expect(hrefs("client")).toEqual(["/panel/musteri", "/panel/sifre"]);
  });
  it("gives team Talepler and Graphify but not team management", () => {
    expect(hrefs("team")).toEqual(["/panel/talepler", "/panel/graphify", "/panel/sifre"]);
  });
  it("gives owner Yönetim, the agent center pages and the password page", () => {
    expect(hrefs("owner")).toEqual(["/panel/yonetim", "/panel/yonetim/musteri-listesi", "/panel/ajanlar", "/panel/onaylar", "/panel/hafiza", "/panel/sifre"]);
  });
});
