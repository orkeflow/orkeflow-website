// www.orkeflow.com → orkeflow.com (Vercel did this at the domain level; on Cloudflare the Worker does it).
export function wwwRedirect(request) {
  const url = new URL(request.url);
  if (!url.hostname.startsWith("www.")) return null;
  url.hostname = url.hostname.slice(4);
  return Response.redirect(url.toString(), 308);
}
