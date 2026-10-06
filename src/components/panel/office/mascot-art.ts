// Procedural pixel-art mascots for the office floor.
//
// Adapted from the portrait technique in HarnessMD/munder-difflin
// (src/renderer/src/scene/office/portraitArt.ts, MIT, Copyright (c) 2026 Chaitanya Giri):
// draw into a raw RGBA buffer layer by layer (skin, clothes, face, hair), then trace a dark
// outline around everything. The characters themselves are new: instead of a fixed cast, every
// agent's look is derived from its mascot_key, so the same key always yields the same mascot.
// See THIRD_PARTY_NOTICES.md.

export const MASCOT_W = 16;
export const MASCOT_H = 22;

type RGB = readonly [number, number, number];

const OUTLINE: RGB = [10, 14, 26];
const WHITE: RGB = [244, 248, 255];
const PUPIL: RGB = [24, 28, 40];

const SKINS: ReadonlyArray<{ base: RGB; shade: RGB }> = [
  { base: [247, 206, 176], shade: [214, 164, 132] },
  { base: [222, 172, 128], shade: [184, 134, 94] },
  { base: [170, 122, 88], shade: [134, 94, 64] },
  { base: [124, 86, 60], shade: [96, 64, 44] },
];
const HAIRS: ReadonlyArray<RGB> = [
  [46, 36, 34], [92, 60, 38], [168, 120, 70], [214, 186, 120], [120, 124, 140], [150, 70, 52],
];
// Shirts lean on the site palette (cyan, blue, violet) plus a few calmer neutrals.
const SHIRTS: ReadonlyArray<RGB> = [
  [79, 240, 219], [79, 140, 255], [160, 120, 255], [236, 120, 140], [244, 196, 92], [110, 196, 132], [210, 220, 236],
];
const HAIR_STYLES = ["short", "long", "bun", "spiky"] as const;

export type HairStyle = (typeof HAIR_STYLES)[number];
export interface MascotPalette {
  skin: { base: RGB; shade: RGB };
  hair: RGB;
  hairStyle: HairStyle;
  shirt: RGB;
  glasses: boolean;
}

// FNV-1a: tiny, stable across runtimes, good enough to spread a few dozen keys.
function hash(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function mascotPalette(key: string): MascotPalette {
  const h = hash(key);
  return {
    skin: SKINS[h % SKINS.length],
    hair: HAIRS[(h >>> 3) % HAIRS.length],
    hairStyle: HAIR_STYLES[(h >>> 7) % HAIR_STYLES.length],
    shirt: SHIRTS[(h >>> 11) % SHIRTS.length],
    glasses: ((h >>> 15) & 3) === 0,
  };
}

/** Shirt colour as a 0xRRGGBB number, for accents drawn outside the sprite (e.g. the chair). */
export function shirtColor(key: string): number {
  const [r, g, b] = mascotPalette(key).shirt;
  return (r << 16) | (g << 8) | b;
}

const darken = (c: RGB, f = 0.7): RGB => [Math.round(c[0] * f), Math.round(c[1] * f), Math.round(c[2] * f)];

function painter(buf: Uint8ClampedArray) {
  const set = (x: number, y: number, c: RGB) => {
    if (x < 0 || x >= MASCOT_W || y < 0 || y >= MASCOT_H) return;
    const i = (y * MASCOT_W + x) * 4;
    buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
  };
  const rect = (x0: number, y0: number, x1: number, y1: number, c: RGB) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
  };
  const filled = (x: number, y: number) =>
    x >= 0 && x < MASCOT_W && y >= 0 && y < MASCOT_H && buf[(y * MASCOT_W + x) * 4 + 3] > 0;
  return { set, rect, filled };
}

/**
 * Paints a seated, front-facing bust into a fresh RGBA buffer (MASCOT_W × MASCOT_H).
 * `blink` closes the eyes, for the idle blink frame.
 */
export function paintMascot(key: string, { blink = false } = {}): Uint8ClampedArray {
  const p = mascotPalette(key);
  const buf = new Uint8ClampedArray(MASCOT_W * MASCOT_H * 4);
  const { set, rect, filled } = painter(buf);
  const { base: skin, shade } = p.skin;
  const hairShade = darken(p.hair);
  const shirtShade = darken(p.shirt);

  // Long hair falls behind the shoulders, so it goes down first.
  if (p.hairStyle === "long") rect(3, 4, 12, 15, hairShade);

  // Shoulders and torso.
  rect(2, 15, 13, 21, p.shirt);
  rect(2, 15, 2, 21, shirtShade);
  rect(13, 15, 13, 21, shirtShade);
  rect(6, 15, 9, 16, shade); // neck shadow / collar opening
  set(7, 17, shirtShade); set(8, 17, shirtShade);

  // Head.
  rect(4, 4, 11, 13, skin);
  rect(5, 14, 10, 14, shade);
  rect(11, 5, 11, 13, shade);
  set(3, 8, skin); set(3, 9, shade); set(12, 8, skin); set(12, 9, shade); // ears

  // Face.
  if (blink) {
    rect(5, 9, 6, 9, PUPIL);
    rect(9, 9, 10, 9, PUPIL);
  } else {
    set(5, 8, WHITE); set(6, 8, PUPIL); set(5, 9, WHITE); set(6, 9, PUPIL);
    set(9, 8, PUPIL); set(10, 8, WHITE); set(9, 9, PUPIL); set(10, 9, WHITE);
  }
  if (p.glasses) {
    for (const x0 of [4, 8]) {
      set(x0, 7, OUTLINE); set(x0 + 1, 7, OUTLINE); set(x0 + 2, 7, OUTLINE); set(x0 + 3, 7, OUTLINE);
    }
  }
  rect(7, 12, 8, 12, darken(skin, 0.6)); // mouth

  // Hair on top.
  rect(4, 2, 11, 4, p.hair);
  rect(3, 3, 3, 6, p.hair);
  rect(12, 3, 12, 6, p.hair);
  switch (p.hairStyle) {
    case "short":
      rect(4, 5, 7, 5, p.hair);
      break;
    case "long":
      rect(3, 3, 3, 13, p.hair);
      rect(12, 3, 12, 13, p.hair);
      rect(4, 5, 11, 5, p.hair);
      break;
    case "bun":
      rect(6, 0, 9, 1, p.hair);
      rect(4, 5, 5, 5, p.hair);
      rect(10, 5, 11, 5, p.hair);
      break;
    case "spiky":
      for (const x of [4, 6, 8, 10]) set(x, 1, p.hair);
      rect(5, 5, 6, 5, p.hair);
      rect(9, 5, 10, 5, p.hair);
      break;
  }
  rect(5, 2, 9, 2, darken(p.hair, 1.25)); // highlight

  // Outline: every empty pixel that touches a filled one becomes the outline colour.
  const edge: Array<[number, number]> = [];
  for (let y = 0; y < MASCOT_H; y++) {
    for (let x = 0; x < MASCOT_W; x++) {
      if (filled(x, y)) continue;
      if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) edge.push([x, y]);
    }
  }
  for (const [x, y] of edge) set(x, y, OUTLINE);

  return buf;
}
