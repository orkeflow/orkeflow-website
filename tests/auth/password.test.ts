import { describe, expect, it } from "vitest";
import { needsCurrentPassword } from "@/lib/auth/password";

const NOW = Date.UTC(2026, 9, 6, 12, 0, 0);
const at = (secondsAgo: number) => Math.floor(NOW / 1000) - secondsAgo;
const claims = (...amr: { method: string; timestamp: number }[]) => ({ amr });

describe("needsCurrentPassword", () => {
  // verifyOtp records the method as "otp" for both invite and recovery links (checked against Supabase).
  it.each(["otp", "recovery", "invite"])("is not needed right after a %s link", (method) => {
    expect(needsCurrentPassword(claims({ method, timestamp: at(30) }), NOW)).toBe(false);
  });

  it("is still not needed exactly 15 minutes after the link", () => {
    expect(needsCurrentPassword(claims({ method: "otp", timestamp: at(15 * 60) }), NOW)).toBe(false);
  });

  it("is needed once the link session is older than 15 minutes", () => {
    expect(needsCurrentPassword(claims({ method: "otp", timestamp: at(15 * 60 + 1) }), NOW)).toBe(true);
    expect(needsCurrentPassword(claims({ method: "recovery", timestamp: at(3600) }), NOW)).toBe(true);
  });

  it("is needed for a password session, however fresh", () => {
    expect(needsCurrentPassword(claims({ method: "password", timestamp: at(0) }), NOW)).toBe(true);
  });

  it("is needed for other sign-in methods", () => {
    expect(needsCurrentPassword(claims({ method: "magiclink", timestamp: at(10) }), NOW)).toBe(true);
    expect(needsCurrentPassword(claims({ method: "oauth", timestamp: at(10) }), NOW)).toBe(true);
  });

  it("looks at every entry: an old password login does not hide a fresh link", () => {
    expect(
      needsCurrentPassword(claims({ method: "password", timestamp: at(7200) }, { method: "otp", timestamp: at(20) }), NOW),
    ).toBe(false);
  });

  it("is needed when the amr claim has no timestamps (string form)", () => {
    expect(needsCurrentPassword({ amr: ["otp"] }, NOW)).toBe(true);
  });

  it("is needed when the timestamp is missing or not a number", () => {
    expect(needsCurrentPassword({ amr: [{ method: "otp" }] }, NOW)).toBe(true);
    expect(needsCurrentPassword({ amr: [{ method: "otp", timestamp: "now" }] }, NOW)).toBe(true);
    expect(needsCurrentPassword({ amr: [{ method: "otp", timestamp: Number.NaN }] }, NOW)).toBe(true);
  });

  it("fails closed when the claims or the amr claim are absent or malformed", () => {
    expect(needsCurrentPassword(null, NOW)).toBe(true);
    expect(needsCurrentPassword(undefined, NOW)).toBe(true);
    expect(needsCurrentPassword({}, NOW)).toBe(true);
    expect(needsCurrentPassword({ amr: [] }, NOW)).toBe(true);
    expect(needsCurrentPassword({ amr: "otp" }, NOW)).toBe(true);
    expect(needsCurrentPassword({ amr: [null, 5, "x"] }, NOW)).toBe(true);
  });
});
