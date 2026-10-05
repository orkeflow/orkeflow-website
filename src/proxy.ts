import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// Optimistic gate only: it refreshes the session and turns away visitors with none.
// Role decisions happen in the pages, handlers and actions (src/lib/auth/dal.ts) and in RLS.
export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const { pathname } = request.nextUrl;

  if (!userId && (pathname === "/panel" || pathname.startsWith("/panel/"))) {
    const login = new URL("/giris", request.url);
    login.searchParams.set("next", pathname);
    const redirect = NextResponse.redirect(login);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    // Keep the no-store headers that accompany refreshed or cleared auth cookies.
    for (const name of ["cache-control", "expires", "pragma"]) {
      const value = response.headers.get(name);
      if (value) redirect.headers.set(name, value);
    }
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/panel/:path*", "/giris", "/auth/:path*", "/api/panel/:path*"],
};
