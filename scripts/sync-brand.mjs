// Copies the binding brand assets from brand/output into public/ without changing them.
// Run with `npm run sync:brand` after the brand kit is regenerated.
import { copyFile, mkdir, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "brand", "output");

const map = [
  ["orkeflow-logo-dark.svg", "brand/orkeflow-logo-dark.svg"],
  ["orkeflow-logo-light.svg", "brand/orkeflow-logo-light.svg"],
  ["orkeflow-logo-white.svg", "brand/orkeflow-logo-white.svg"],
  ["orkeflow-logo-black.svg", "brand/orkeflow-logo-black.svg"],
  ["orkeflow-mark.svg", "brand/orkeflow-mark.svg"],
  ["orkeflow-logo-transparent.png", "brand/orkeflow-logo-transparent.png"],
  ["favicon.svg", "favicon.svg"],
  ["favicon.png", "favicon.png"],
  ["orkeflow-hero-1080p.mp4", "media/orkeflow-hero-1080p.mp4"],
  ["orkeflow-hero-poster.jpg", "media/orkeflow-hero-poster.jpg"],
];

let missing = 0;
for (const [from, to] of map) {
  const src = join(source, from);
  const dest = join(root, "public", to);
  try {
    await stat(src);
  } catch {
    console.warn(`EKSİK: ${from} bulunamadı; yerine başka bir dosya konulmadı.`);
    missing += 1;
    continue;
  }
  await mkdir(dirname(dest), { recursive: true });
  await copyFile(src, dest);
  console.log(`kopyalandı: ${from} -> public/${to}`);
}
if (missing) process.exitCode = 1;
