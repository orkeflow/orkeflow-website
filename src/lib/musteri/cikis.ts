import "server-only";
import { createHash } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// The opt-out link in every customer mail carries a random token; the database keeps only its SHA-256.
const JETON = /^[A-Za-z0-9_-]{32,64}$/;

export const gecerliJeton = (jeton: string) => JETON.test(jeton);
export const jetonOzeti = (jeton: string) => createHash("sha256").update(jeton).digest("hex");

/** Puts the link's owner on the never-mail-again list. "tamam" also when they had already left. */
export async function cikisYap(jeton: string): Promise<"tamam" | "yok" | "hata"> {
  if (!gecerliJeton(jeton)) return "yok";
  try {
    const { data, error } = await createSupabaseAdminClient().rpc("outbound_cikis", { p_ozet: jetonOzeti(jeton) });
    if (error) return "hata";
    return data === "tamam" ? "tamam" : "yok";
  } catch {
    return "hata";
  }
}
