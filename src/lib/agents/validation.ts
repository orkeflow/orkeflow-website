import type { Parsed } from "@/lib/team/validation";
import { resolveSkillSource } from "./skill-source";

export type NewAgentInput = { name: string; title: string };
export type NewSkillInput = { agentId: string; name: string; description: string; sourceUrl: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();
const TURKISH: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };

/** "Çağrı Ajanı" → "cagri-ajani". Matches the database checks on mascot_key and skill_key. */
export function slugify(value: string, max = 40): string {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşü]/g, (ch) => TURKISH[ch])
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, max)
    .replace(/-+$/, "");
}

export function parseNewAgent(fd: FormData): Parsed<NewAgentInput> {
  const name = text(fd, "name");
  const title = text(fd, "title");
  if (!name || name.length > 60) return { ok: false, error: "Ajan adı gerekli (en fazla 60 karakter)." };
  if (!slugify(name)) return { ok: false, error: "Ajan adında en az bir harf ya da rakam olmalı." };
  if (title.length > 80) return { ok: false, error: "Görev en fazla 80 karakter olabilir." };
  return { ok: true, value: { name, title } };
}

export function parseNewSkill(fd: FormData): Parsed<NewSkillInput> {
  const agentId = text(fd, "agentId").toLowerCase();
  const name = text(fd, "name");
  const description = text(fd, "description");
  const sourceUrl = text(fd, "sourceUrl");
  if (!UUID.test(agentId)) return { ok: false, error: "Bir ajan seçin." };
  if (!name || name.length > 80) return { ok: false, error: "Yetenek adı gerekli (en fazla 80 karakter)." };
  if (!slugify(name)) return { ok: false, error: "Yetenek adında en az bir harf ya da rakam olmalı." };
  if (description.length > 500) return { ok: false, error: "Açıklama en fazla 500 karakter olabilir." };
  if (!resolveSkillSource(sourceUrl)) {
    return { ok: false, error: "Kaynak bir GitHub reposu ya da GitHub'daki bir .md dosyası olmalı (https://github.com/…)." };
  }
  return { ok: true, value: { agentId, name, description, sourceUrl } };
}

export function parseSkillId(fd: FormData): string | null {
  const id = text(fd, "skillId").toLowerCase();
  return UUID.test(id) ? id : null;
}
