import { describe, expect, it } from "vitest";
import { metadata } from "@/app/(panel)/layout";

describe("panel route group metadata", () => {
  it("keeps every panel page out of search indexes", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("keeps the site title template so panel pages read 'Başlık | Orkeflow'", () => {
    expect(metadata.title).toEqual({ default: "Panel", template: "%s | Orkeflow" });
  });
});
