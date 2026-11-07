import { safeNext } from "./redirects";

// Only the flows this panel sends emails for. Public signup is disabled in Supabase.
export type LinkType = "invite" | "recovery";
const isLinkType = (value: unknown): value is LinkType => value === "invite" || value === "recovery";

export type ConfirmLink = { tokenHash: string; type: LinkType; next: string };

/**
 * Reads the fields of an email link, from the page's query string or from the form it posts.
 * Anything that is not a plain string (a repeated parameter, an uploaded file) counts as missing.
 * `next` is reduced to a same-site panel path here, so no caller can forget to.
 */
export function parseConfirmLink(input: { token_hash?: unknown; type?: unknown; next?: unknown }): ConfirmLink | null {
  const { token_hash: tokenHash, type } = input;
  if (typeof tokenHash !== "string" || !tokenHash || !isLinkType(type)) return null;
  return { tokenHash, type, next: safeNext(input.next) };
}
