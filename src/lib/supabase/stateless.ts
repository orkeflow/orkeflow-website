import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

/**
 * Anon client with no session and no cookie access, for one-off checks such as "is this really
 * the user's current password?". Signing in with it cannot replace or refresh the visitor's session.
 */
export function createSupabaseStatelessClient() {
  const { url, anonKey } = supabaseEnv();
  return createClient<Database>(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
