import { describe, expect, it } from "vitest";
import { parseNewAgent, parseNewSkill, parseSkillId, slugify } from "@/lib/agents/validation";

const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const AGENT = "3582f9b4-6b82-442f-82b9-cb11425e9458";

describe("slugify", () => {
  it("turns Turkish names into database keys", () => {
    expect(slugify("Çağrı Işık Ajanı")).toBe("cagri-isik-ajani");
    expect(slugify("  Café — Ölçüm!  ")).toBe("cafe-olcum");
    expect(slugify("🙂")).toBe("");
  });

  it("stays inside the skill_key / mascot_key limit", () => {
    const key = slugify("a".repeat(30) + " " + "b".repeat(30));
    expect(key).toMatch(/^[a-z0-9][a-z0-9-]{0,39}$/);
    expect(key.endsWith("-")).toBe(false);
  });
});

describe("parseNewAgent", () => {
  it("accepts a name and an optional title", () => {
    expect(parseNewAgent(fd({ name: " Nova ", title: "" }))).toEqual({ ok: true, value: { name: "Nova", title: "" } });
  });

  it.each([
    [{ name: "" }, "Ajan adı gerekli"],
    [{ name: "x".repeat(61) }, "Ajan adı gerekli"],
    [{ name: "🙂" }, "harf ya da rakam"],
    [{ name: "Nova", title: "x".repeat(81) }, "Görev"],
  ])("refuses %o", (input, message) => {
    expect(parseNewAgent(fd(input))).toMatchObject({ ok: false, error: expect.stringContaining(message) });
  });
});

describe("parseNewSkill", () => {
  const valid = { agentId: AGENT, name: "Playwright", sourceUrl: "https://github.com/microsoft/playwright", description: "" };

  it("accepts an agent, a name and a GitHub source", () => {
    expect(parseNewSkill(fd(valid))).toEqual({ ok: true, value: valid });
  });

  it.each([
    [{ agentId: "graf" }, "ajan seçin"],
    [{ name: "" }, "Yetenek adı"],
    [{ description: "x".repeat(501) }, "Açıklama"],
    [{ sourceUrl: "https://example.com/readme.md" }, "GitHub"],
    [{ sourceUrl: "http://169.254.169.254/latest" }, "GitHub"],
  ])("refuses %o", (change, message) => {
    expect(parseNewSkill(fd({ ...valid, ...change }))).toMatchObject({ ok: false, error: expect.stringContaining(message) });
  });
});

describe("parseSkillId", () => {
  it("accepts only a uuid", () => {
    expect(parseSkillId(fd({ skillId: AGENT.toUpperCase() }))).toBe(AGENT);
    expect(parseSkillId(fd({ skillId: "1 or 1=1" }))).toBeNull();
  });
});
