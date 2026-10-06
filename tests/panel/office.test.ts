import { describe, expect, it } from "vitest";
import { CELL_H, CELL_W, DESK_COUNT, MAX_SCALE, WORLD_H, WORLD_W, deskOrigin, fitScale } from "@/components/panel/office/layout";
import { MASCOT_H, MASCOT_W, mascotPalette, paintMascot } from "@/components/panel/office/mascot-art";

describe("office layout", () => {
  it("has a desk for every desk_slot the database allows", () => {
    expect(DESK_COUNT).toBe(16);
  });

  it("fills slots left to right, then top to bottom", () => {
    const first = deskOrigin(0);
    expect(deskOrigin(1)).toEqual({ x: first.x + CELL_W, y: first.y });
    expect(deskOrigin(4)).toEqual({ x: first.x, y: first.y + CELL_H });
  });

  it("keeps every desk inside the world", () => {
    for (let slot = 0; slot < DESK_COUNT; slot++) {
      const { x, y } = deskOrigin(slot);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + CELL_W).toBeLessThanOrEqual(WORLD_W);
      expect(y + CELL_H).toBeLessThanOrEqual(WORLD_H);
    }
  });

  it("rejects slots outside 0–15", () => {
    expect(() => deskOrigin(-1)).toThrow(RangeError);
    expect(() => deskOrigin(16)).toThrow(RangeError);
    expect(() => deskOrigin(1.5)).toThrow(RangeError);
  });

  it("scales to the container width but never past the cap", () => {
    expect(fitScale(WORLD_W * 2)).toBe(2);
    expect(fitScale(10_000)).toBe(MAX_SCALE);
    expect(fitScale(0)).toBe(1);
  });
});

describe("mascot art", () => {
  it("gives the same key the same look every time", () => {
    expect(mascotPalette("atlas")).toEqual(mascotPalette("atlas"));
    expect(paintMascot("atlas")).toEqual(paintMascot("atlas"));
  });

  it("tells the seeded agents apart", () => {
    const keys = ["atlas", "lina", "kuzey", "mira", "deniz", "ece", "ruzgar", "nova"];
    const looks = new Set(keys.map((k) => JSON.stringify(mascotPalette(k))));
    expect(looks.size).toBe(keys.length);
  });

  it("paints a full RGBA buffer with a visible body", () => {
    const buf = paintMascot("lina");
    expect(buf.length).toBe(MASCOT_W * MASCOT_H * 4);
    let opaque = 0;
    for (let i = 3; i < buf.length; i += 4) if (buf[i] === 255) opaque++;
    expect(opaque).toBeGreaterThan((MASCOT_W * MASCOT_H) / 3);
  });

  it("only changes the eyes when blinking", () => {
    const open = paintMascot("mira");
    const blink = paintMascot("mira", { blink: true });
    expect(blink).not.toEqual(open);
    const changedRows = new Set<number>();
    for (let i = 0; i < open.length; i++) if (open[i] !== blink[i]) changedRows.add(Math.floor(i / 4 / MASCOT_W));
    expect([...changedRows].every((y) => y === 8 || y === 9)).toBe(true);
  });
});
