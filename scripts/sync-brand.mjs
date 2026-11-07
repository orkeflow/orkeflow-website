// Builds every logo and icon file the site serves from the one binding brand source:
// public/brand/orkeflow-emblem.png (the orange/graphite triadic emblem, transparent).
// The old ring logo (brand/output/orkeflow-logo-*, orkeflow-mark, favicon.svg) is retired and
// must not be copied back. Run with `npm run sync:brand` after the emblem file changes.
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const emblem = join(root, "public", "brand", "orkeflow-emblem.png");
const CREAM = { r: 245, g: 243, b: 238, alpha: 1 }; // #F5F3EE, the landing's light surface

// Trim the transparent margin once, then pad to a square so every icon is centred.
async function squareEmblem() {
  const trimmed = await sharp(emblem).trim().png().toBuffer();
  const { width, height } = await sharp(trimmed).metadata();
  const side = Math.max(width, height);
  return sharp(trimmed)
    .extend({
      top: Math.floor((side - height) / 2),
      bottom: Math.ceil((side - height) / 2),
      left: Math.floor((side - width) / 2),
      right: Math.ceil((side - width) / 2),
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
}

const sized = (square, size, pad = 0) =>
  sharp(square)
    .resize(size - pad * 2, size - pad * 2)
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toBuffer();

// An .ico that carries PNG images (supported by every current browser).
function ico(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const e = 6 + i * 16;
    header.writeUInt8(size >= 256 ? 0 : size, e);
    header.writeUInt8(size >= 256 ? 0 : size, e + 1);
    header.writeUInt8(0, e + 2);
    header.writeUInt8(0, e + 3);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(data.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((im) => im.data)]);
}

async function write(rel, data) {
  const dest = join(root, rel);
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, data);
  console.log(`yazıldı: ${rel} (${data.length} bayt)`);
}

const square = await squareEmblem();
await write("public/brand/orkeflow-emblem-128.png", await sized(square, 128));
await write("public/brand/orkeflow-emblem-512.png", await sized(square, 512));
await write("public/favicon.png", await sized(square, 256, 8));
await write(
  "public/apple-touch-icon.png",
  await sharp({ create: { width: 180, height: 180, channels: 4, background: CREAM } })
    .composite([{ input: await sized(square, 140) }])
    .png({ compressionLevel: 9 })
    .toBuffer(),
);
const icon = ico(await Promise.all([16, 32, 48].map(async (s) => ({ size: s, data: await sized(square, s, s >= 32 ? 1 : 0) }))));
await write("public/favicon.ico", icon);
await write("src/app/favicon.ico", icon);

// The hero film is still produced by the brand kit.
const media = [
  ["orkeflow-hero-1080p.mp4", "media/orkeflow-hero-1080p.mp4"],
  ["orkeflow-hero-poster.jpg", "media/orkeflow-hero-poster.jpg"],
];
for (const [from, to] of media) {
  const src = join(root, "brand", "output", from);
  try {
    await stat(src);
  } catch {
    console.warn(`EKSİK: ${from} bulunamadı; yerine başka bir dosya konulmadı.`);
    process.exitCode = 1;
    continue;
  }
  await copyFile(src, join(root, "public", to));
  console.log(`kopyalandı: ${from} -> public/${to}`);
}
