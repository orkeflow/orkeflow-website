import { barlowLatin, barlowLatinExt, emblem } from "./og-assets.generated";

/** Emblem and Barlow 500 for the share images, packed in at build time (scripts/og-assets.mjs). */
export const emblemSrc = `data:image/png;base64,${emblem}`;

export const barlowFonts = [
  { name: "Barlow", data: Buffer.from(barlowLatin, "base64"), weight: 500 as const, style: "normal" as const },
  { name: "Barlow", data: Buffer.from(barlowLatinExt, "base64"), weight: 500 as const, style: "normal" as const },
];
