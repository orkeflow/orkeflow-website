// How long after opening an invite or recovery link the session may set a password without
// proving the old one: the link itself was the proof of owning the mailbox.
const LINK_SESSION_SECONDS = 15 * 60;

// verifyOtp records both invite and recovery links as "otp" in the access token's amr claim
// (checked against Supabase); the other two names are accepted in case that ever changes.
const LINK_METHODS = new Set(["otp", "recovery", "invite"]);

/**
 * Whether changing the password must be confirmed with the current one. Only a session that came
 * from an invite or recovery link in the last 15 minutes is exempt. Everything else asks, so a
 * stolen or shared session cookie cannot be turned into a permanent takeover.
 *
 * Takes the claims from `auth.getClaims()`, whose `amr` is `{ method, timestamp (seconds) }[]`.
 * Unknown or malformed claims ask for the password.
 */
export function needsCurrentPassword(claims: { amr?: unknown } | null | undefined, now = Date.now()): boolean {
  const amr = claims?.amr;
  if (!Array.isArray(amr)) return true;
  const nowSeconds = now / 1000;
  const fresh = amr.some((entry: unknown) => {
    if (typeof entry !== "object" || entry === null) return false;
    const { method, timestamp } = entry as { method?: unknown; timestamp?: unknown };
    return (
      typeof method === "string" &&
      LINK_METHODS.has(method) &&
      typeof timestamp === "number" &&
      Number.isFinite(timestamp) &&
      nowSeconds - timestamp <= LINK_SESSION_SECONDS
    );
  });
  return !fresh;
}
