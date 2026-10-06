// Office floor geometry, in world pixels (one tile = 16px). The scene scales the whole world to the
// container width, so everything here is resolution-free and safe to unit test.

export const TILE = 16;
export const COLS = 4;
export const ROWS = 4;
export const DESK_COUNT = COLS * ROWS; // matches the desk_slot check (0–15) in the database

export const CELL_W = 64;
export const CELL_H = 64;
export const PAD_X = 16;
export const WALL_H = 40;
export const PAD_BOTTOM = 12;

export const WORLD_W = PAD_X * 2 + COLS * CELL_W;
export const WORLD_H = WALL_H + ROWS * CELL_H + PAD_BOTTOM;

/** Top-left of a desk cell. Slots fill left to right, then top to bottom. */
export function deskOrigin(slot: number): { x: number; y: number } {
  if (!Number.isInteger(slot) || slot < 0 || slot >= DESK_COUNT) {
    throw new RangeError(`desk_slot out of range: ${slot}`);
  }
  return {
    x: PAD_X + (slot % COLS) * CELL_W,
    y: WALL_H + Math.floor(slot / COLS) * CELL_H,
  };
}

// Pieces inside a cell, relative to its origin. The agent sits behind the desk facing the room,
// the monitor stands on the left of the desk with its screen towards the viewer.
export const CELL = {
  chair: { x: 28, y: 6, w: 20, h: 22 },
  mascot: { x: 30, y: 6 }, // 16×22 bust, the desk hides the lower rows
  desk: { x: 4, y: 26, w: 56, h: 16 },
  monitor: { x: 8, y: 12, w: 18, h: 14 },
  screen: { x: 10, y: 14, w: 14, h: 9 },
  bubble: { x: 46, y: 0 },
  label: { x: 32, y: 47 }, // horizontal centre, top of the name text
} as const;

/** Largest scale the floor is drawn at: 2.5 × 288 = 720px wide on a desktop. */
export const MAX_SCALE = 2.5;

/** Scale that fits the world into the given width, capped so a wide screen does not blow it up. */
export function fitScale(width: number, maxScale = MAX_SCALE): number {
  if (!(width > 0)) return 1;
  return Math.min(width / WORLD_W, maxScale);
}
