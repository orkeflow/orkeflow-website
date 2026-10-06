import { describe, expect, it } from "vitest";
import { AGENT_STATUS_LABEL, ROLE_LABEL } from "@/lib/panel/labels";
import { Constants } from "@/lib/supabase/database.types";

describe("agent status labels", () => {
  it("labels every agent_status value of the generated database types, and nothing else", () => {
    expect(Object.keys(AGENT_STATUS_LABEL).sort()).toEqual([...Constants.public.Enums.agent_status].sort());
  });

  it("uses the agreed Turkish wording", () => {
    expect(AGENT_STATUS_LABEL).toEqual({
      idle: "Boşta",
      working: "Çalışıyor",
      waiting_approval: "Onay bekliyor",
      blocked: "Engellendi",
      offline: "Çevrim dışı",
    });
  });
});

describe("role labels", () => {
  it("labels every user_role value of the generated database types, and nothing else", () => {
    expect(Object.keys(ROLE_LABEL).sort()).toEqual([...Constants.public.Enums.user_role].sort());
  });

  it("uses the agreed Turkish wording", () => {
    expect(ROLE_LABEL).toEqual({ owner: "Ajans sahibi", team: "Ekip", client: "Müşteri" });
  });
});
