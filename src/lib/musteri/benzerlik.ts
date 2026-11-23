// Every customer mail must read differently (owner rule, 2026-11-13). Two mails count as "the same" when they share
// the subject line, a run of 4 content words, the question, the second sentence, or more than 60% of their words.
// Greeting, signature and opt-out line may repeat; names, firm and city never count as shared words.
// The center (Python, benzerlik.py) runs the same rules again right before sending; keep the two in step.

export type MailMetni = { konu: string; metin: string; haric?: string[] };

const ORTAK_ESIK = 0.6;
const DIZI = 4;
const CUMLE_EN_AZ = 3;

const DOLGU = new Set(
  (
    "ve ile bir bu şu o da de mi mı mu mü için gibi çok daha en ne ki ya veya ama fakat ancak size sizin siz sizi sizinle " +
    "biz bizim bize bizi olarak olan olur var yok her hem kadar sonra önce nasıl neden niçin ise ben benim beni bana " +
    "merhaba sayın bey hanım iyi günler teşekkür teşekkürler ederim eder saygılarımla selamlar orkeflow ayrıca zaten " +
    "şimdi yine artık sadece yalnız bile çünkü eğer acaba belki tam olarak birlikte üzere göre karşı dolayı diye"
  ).split(" "),
);

/** Turkish-aware lower case and letters/digits only. */
export function kelimeler(metin: string): string[] {
  return metin
    .replace(/I/g, "ı")
    .replace(/İ/g, "i")
    .toLocaleLowerCase("tr")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(" ")
    .filter(Boolean);
}

function haricKume(haric: string[] | undefined): Set<string> {
  return new Set((haric ?? []).flatMap(kelimeler));
}

function icerik(metin: string, haric: Set<string>): string[] {
  return kelimeler(metin).filter((k) => k.length > 1 && !DOLGU.has(k) && !haric.has(k));
}

const SELAM = /^\s*(merhaba|sayın|selam|iyi günler)\b/iu;

/** The body without its greeting line. */
function govde(metin: string): string {
  const satirlar = metin.trim().split(/\r?\n/);
  if (satirlar.length > 1 && SELAM.test(satirlar[0])) satirlar.shift();
  return satirlar.join("\n");
}

function cumleler(metin: string): { metin: string; soru: boolean }[] {
  const parcalar = metin.match(/[^.!?\n]+[.!?]*/g) ?? [];
  return parcalar.map((p) => p.trim()).filter(Boolean).map((p) => ({ metin: p, soru: p.endsWith("?") }));
}

function oran(a: string[], b: string[]): number {
  const sa = new Set(a);
  const sb = new Set(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let ortak = 0;
  for (const k of sa) if (sb.has(k)) ortak += 1;
  return ortak / Math.min(sa.size, sb.size);
}

function diziler(k: string[]): Set<string> {
  const s = new Set<string>();
  for (let i = 0; i + DIZI <= k.length; i += 1) s.add(k.slice(i, i + DIZI).join(" "));
  return s;
}

function cumleBenzer(a: string, b: string, ha: Set<string>, hb: Set<string>): boolean {
  const ka = icerik(a, ha);
  const kb = icerik(b, hb);
  return ka.length >= CUMLE_EN_AZ && kb.length >= CUMLE_EN_AZ && oran(ka, kb) > ORTAK_ESIK;
}

/** Why `a` repeats `b`, or null when they read differently. */
export function benzerlikSebebi(a: MailMetni, b: MailMetni): string | null {
  const ha = haricKume(a.haric);
  const hb = haricKume(b.haric);

  const konuA = icerik(a.konu, ha).join(" ");
  const konuB = icerik(b.konu, hb).join(" ");
  if (konuA && konuA === konuB) return "Konu satırı başka bir mailin konusuyla aynı.";

  const ga = govde(a.metin);
  const gb = govde(b.metin);
  const ka = icerik(ga, ha);
  const kb = icerik(gb, hb);

  const db = diziler(kb);
  for (const d of diziler(ka)) if (db.has(d)) return `Başka bir mailde de geçen ifade: "${d}".`;

  if (oran(ka, kb) > ORTAK_ESIK) return "Kelimelerin çoğu başka bir mailde de var.";

  const ca = cumleler(ga);
  const cb = cumleler(gb);
  const sorularB = cb.filter((c) => c.soru);
  for (const s of ca.filter((c) => c.soru)) {
    if (sorularB.some((t) => cumleBenzer(s.metin, t.metin, ha, hb))) return "Sorulan soru başka bir mailde de soruluyor.";
  }
  if (ca[1] && cb[1] && cumleBenzer(ca[1].metin, cb[1].metin, ha, hb)) return "İkinci cümle başka bir mailin ikinci cümlesiyle aynı.";

  return null;
}

/** The first reason `aday` repeats any of `digerleri`, or null. */
export function ilkBenzerlik(aday: MailMetni, digerleri: MailMetni[]): string | null {
  for (const d of digerleri) {
    const sebep = benzerlikSebebi(aday, d);
    if (sebep) return sebep;
  }
  return null;
}
