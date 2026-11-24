import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import CikisPage from "@/app/(site)/abonelik/cik/[jeton]/page";
import { POST } from "@/app/api/abonelik/cik/route";

describe("opt-out after the customer list was removed", () => {
  it("the link in an old mail says no more mail will come, without a button", async () => {
    const html = renderToStaticMarkup(CikisPage());
    expect(html).toContain("bir daha tanıtım e-postası göndermeyeceğiz");
    expect(html).not.toContain("<form");
  });

  it("one-click POST from a mail app answers 200 whatever the token", async () => {
    const res = await POST();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});
