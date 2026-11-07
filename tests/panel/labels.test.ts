import { describe, expect, it } from "vitest";
import { ROLE_LABEL } from "@/lib/panel/labels";
import { Constants } from "@/lib/supabase/database.types";

describe("role labels", () => {
  it("labels every user_role value of the generated database types, and nothing else", () => {
    expect(Object.keys(ROLE_LABEL).sort()).toEqual([...Constants.public.Enums.user_role].sort());
  });

  it("uses the agreed Turkish wording", () => {
    expect(ROLE_LABEL).toEqual({ owner: "Ajans sahibi", team: "Ekip", client: "Müşteri" });
  });
});
