import { describe, expect, it } from "vitest";
import { wwwRedirect } from "../../cloudflare/www.mjs";

describe("wwwRedirect", () => {
  it("sends www to the bare domain, keeping path and query", () => {
    const res = wwwRedirect(new Request("https://www.orkeflow.com/blog/a?x=1"));
    expect(res?.status).toBe(308);
    expect(res?.headers.get("location")).toBe("https://orkeflow.com/blog/a?x=1");
  });

  it("leaves other hosts alone", () => {
    expect(wwwRedirect(new Request("https://orkeflow.com/"))).toBeNull();
    expect(wwwRedirect(new Request("https://orkeflow-website.orkeflow-website.workers.dev/"))).toBeNull();
  });
});
