import { describe, expect, it } from "vitest";
import config from "../../next.config";

describe("redirects", () => {
  it("sends the retired resources addresses to the blog permanently", async () => {
    const list = await config.redirects!();
    expect(list).toContainEqual({ source: "/kaynaklar", destination: "/blog", permanent: true });
    expect(list).toContainEqual({ source: "/kaynaklar/:slug", destination: "/blog/:slug", permanent: true });
  });

  it("keeps the existing redirects", async () => {
    const list = await config.redirects!();
    expect(list).toContainEqual({ source: "/iletisim", destination: "/#iletisim", permanent: true });
    expect(list).toContainEqual({ source: "/admin", destination: "/", permanent: true });
  });
});
