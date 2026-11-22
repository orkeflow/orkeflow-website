import type { Role } from "./access";

const PANEL_PATH = /^\/panel(?:\/[a-z0-9-]+)*$/;

/** Only same-site panel paths survive; anything else falls back. Prevents open redirects. */
export function safeNext(next: unknown, fallback = "/panel"): string {
  return typeof next === "string" && PANEL_PATH.test(next) ? next : fallback;
}

export function panelHomeFor(role: Role): string {
  if (role === "owner") return "/panel/yonetim";
  return role === "client" ? "/panel/musteri" : "/panel/talepler";
}
