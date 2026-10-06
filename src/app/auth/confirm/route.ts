import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth/redirects";

// Only the flows this panel sends emails for. Public signup is disabled in Supabase.
type LinkType = "invite" | "recovery";
const isLinkType = (value: string | null): value is LinkType => value === "invite" || value === "recovery";

// A response that sets (or refuses to set) auth cookies must never be cached or replayed.
const NO_STORE = {
  "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
  Expires: "0",
  Pragma: "no-cache",
};

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url), { headers: NO_STORE });
  const failed = () => go("/giris?error=link");

  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  if (!tokenHash || !isLinkType(type)) return failed();

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) return failed();

  return go(safeNext(params.get("next")));
}
