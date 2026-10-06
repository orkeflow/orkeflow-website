// Pixi office floor: sixteen desks, one per desk_slot, each showing its agent and status.
//
// Structure and the desk-screen animation are adapted from HarnessMD/munder-difflin
// (src/renderer/src/scene/office/OfficeFloor.tsx, DeskScreen.ts, ThoughtBubble.ts; MIT,
// Copyright (c) 2026 Chaitanya Giri). The LimeZu tileset that project paints with is not used:
// its licence does not allow passing the files on, so the floor and furniture here are drawn
// with plain Graphics in the site's own colours. See THIRD_PARTY_NOTICES.md.

import { Application, Container, Graphics, Sprite, Text, Texture } from "pixi.js";
import { AGENT_STATUS_LABEL, type AgentStatus } from "@/lib/panel/labels";
import { CELL, DESK_COUNT, TILE, WALL_H, WORLD_H, WORLD_W, deskOrigin, fitScale } from "./layout";
import { MASCOT_H, MASCOT_W, mascotPalette, paintMascot, shirtColor } from "./mascot-art";

export interface OfficeAgent {
  id: string;
  name: string;
  title: string;
  mascot_key: string;
  desk_slot: number;
  status: AgentStatus;
}

export interface OfficeScene {
  setAgents(agents: readonly OfficeAgent[]): void;
  /** Fits the scene to the given CSS width; returns the resulting CSS height. */
  resize(width: number): number;
  destroy(): void;
}

// Mirrors the colour tokens in src/app/globals.css.
const C = {
  night: 0x070c18,
  deep: 0x0b1222,
  surface: 0x101a2d,
  floorA: 0x0d1526,
  floorB: 0x0f182b,
  cyan: 0x4ff0db,
  blue: 0x4f8cff,
  violet: 0xa078ff,
  ink: 0xf1f7ff,
  mute: 0x91a2b9,
  rule: 0x253247,
  field: 0x52647f,
  danger: 0xff8f8f,
  amber: 0xf4c45c,
  wood: 0x2a3a55,
  woodTop: 0x34476a,
};

const STATUS_COLOR: Record<AgentStatus, number> = {
  idle: C.mute,
  working: C.cyan,
  waiting_approval: C.amber,
  blocked: C.danger,
  offline: C.field,
};

// 3×5 pixel glyphs for the status bubbles; drawn as rects so they stay crisp at any scale.
const GLYPHS: Record<"?" | "!", string[]> = {
  "?": ["###", "..#", ".##", "...", ".#."],
  "!": [".#.", ".#.", ".#.", "...", ".#."],
};

type MascotTextures = { open: Texture; blink: Texture };

function bufferTexture(buf: Uint8ClampedArray): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = MASCOT_W;
  canvas.height = MASCOT_H;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.putImageData(new ImageData(new Uint8ClampedArray(buf), MASCOT_W, MASCOT_H), 0, 0);
  const texture = Texture.from(canvas);
  texture.source.scaleMode = "nearest";
  return texture;
}

function drawRoom(g: Graphics): void {
  // Floor tiles.
  for (let y = WALL_H; y < WORLD_H; y += TILE) {
    for (let x = 0; x < WORLD_W; x += TILE) {
      g.rect(x, y, TILE, TILE).fill(((x + y) / TILE) % 2 === 0 ? C.floorA : C.floorB);
    }
  }
  // Back wall with a baseboard.
  g.rect(0, 0, WORLD_W, WALL_H).fill(C.deep);
  g.rect(0, WALL_H - 4, WORLD_W, 4).fill(C.rule);
  g.rect(0, WALL_H, WORLD_W, 1).fill({ color: C.night, alpha: 0.6 });

  // Windows with a faint cyan city glow.
  for (const wx of [20, 196]) {
    g.rect(wx, 8, 72, 22).fill(C.night);
    g.rect(wx + 2, 10, 68, 18).fill({ color: C.cyan, alpha: 0.08 });
    for (let i = 0; i < 6; i++) {
      const bx = wx + 6 + i * 11;
      const bh = 6 + ((i * 7) % 9);
      g.rect(bx, 28 - bh, 7, bh).fill({ color: C.blue, alpha: 0.22 });
      g.rect(bx + 2, 28 - bh + 2, 1, 1).fill({ color: C.cyan, alpha: 0.7 });
    }
    g.rect(wx, 8, 72, 22).stroke({ color: C.rule, width: 2 });
    g.rect(wx + 35, 8, 2, 22).fill(C.rule);
  }
  // Whiteboard between the windows.
  g.rect(116, 8, 56, 22).fill(0x1a2740);
  g.rect(116, 8, 56, 22).stroke({ color: C.field, width: 1 });
  g.rect(122, 13, 22, 1).fill({ color: C.violet, alpha: 0.8 });
  g.rect(122, 17, 34, 1).fill({ color: C.cyan, alpha: 0.6 });
  g.rect(122, 21, 16, 1).fill({ color: C.blue, alpha: 0.7 });
  g.rect(150, 20, 14, 6).stroke({ color: C.violet, width: 1, alpha: 0.7 });

  // Plants in the side gutters.
  for (const [px, py] of [[2, WALL_H + 4], [WORLD_W - 14, WORLD_H - 30]] as const) {
    g.rect(px + 2, py + 14, 8, 8).fill(0x3a2f2a);
    g.circle(px + 6, py + 9, 6).fill(0x2f6b4f);
    g.circle(px + 3, py + 6, 3).fill(0x3f8a64);
    g.circle(px + 9, py + 5, 3).fill(0x3f8a64);
  }
}

class Desk {
  readonly root = new Container();
  private chair = new Graphics();
  private mascot = new Sprite();
  private desk = new Graphics();
  private hands = new Graphics();
  private screen = new Graphics();
  private bubble = new Graphics();
  readonly name: Text;
  readonly status: Text;
  private agent: OfficeAgent | null = null;
  private textures: MascotTextures | null = null;
  private t = Math.random() * 10; // desks should not breathe in lockstep

  constructor(
    readonly slot: number,
    fontFamily: string,
    private getTextures: (key: string) => MascotTextures,
  ) {
    const o = deskOrigin(slot);
    this.root.position.set(o.x, o.y);
    this.mascot.position.set(CELL.mascot.x, CELL.mascot.y);
    this.root.addChild(this.chair, this.mascot, this.desk, this.hands, this.screen, this.bubble);
    this.name = new Text({ text: "", style: { fontFamily, fontSize: 11, fontWeight: "600", fill: C.ink } });
    this.status = new Text({ text: "", style: { fontFamily, fontSize: 10, fill: C.mute } });
    this.name.anchor.set(0.5, 0);
    this.status.anchor.set(0.5, 0);
    this.set(null);
  }

  set(agent: OfficeAgent | null): void {
    this.agent = agent;
    this.textures = agent ? this.getTextures(agent.mascot_key) : null;
    const present = agent !== null && agent.status !== "offline";

    this.root.alpha = agent === null ? 0.4 : agent.status === "offline" ? 0.7 : 1;
    this.mascot.visible = present;
    this.hands.visible = present;
    if (this.textures) this.mascot.texture = this.textures.open;

    this.drawChair(agent ? shirtColor(agent.mascot_key) : C.field, present ? 0 : 3);
    this.drawDesk();
    this.name.text = agent?.name ?? "";
    this.name.style.fill = agent?.status === "offline" ? C.mute : C.ink;
    this.status.text = agent ? AGENT_STATUS_LABEL[agent.status] : "";
    this.status.style.fill = agent ? STATUS_COLOR[agent.status] : C.mute;
    this.update(0);
  }

  private drawChair(accent: number, pushedBack: number): void {
    const { x, y, w, h } = CELL.chair;
    const g = this.chair.clear();
    g.roundRect(x, y - pushedBack, w, h, 4).fill(0x1c2a44);
    g.roundRect(x + 2, y + 2 - pushedBack, w - 4, h - 8, 3).fill(0x22324f);
    g.rect(x + 3, y + 3 - pushedBack, w - 6, 2).fill({ color: accent, alpha: 0.85 });
  }

  private drawDesk(): void {
    const { x, y, w, h } = CELL.desk;
    const m = CELL.monitor;
    const g = this.desk.clear();
    g.rect(x, y, w, h - 6).fill(C.woodTop);
    g.rect(x, y + h - 6, w, 6).fill(C.wood);
    g.rect(x, y, w, 1).fill({ color: C.ink, alpha: 0.08 });
    g.rect(x + 2, y + h, 3, 2).fill(C.night); // leg shadows
    g.rect(x + w - 5, y + h, 3, 2).fill(C.night);
    // Monitor: frame and stand. The screen itself is drawn per frame.
    g.rect(m.x + 7, m.y + m.h, 4, 3).fill(0x1a2236);
    g.rect(m.x + 4, m.y + m.h + 2, 10, 2).fill(0x1a2236);
    g.roundRect(m.x, m.y, m.w, m.h, 2).fill(0x141c2e);
    // A mug on the right, coloured like its owner.
    if (this.agent) {
      g.rect(x + w - 10, y + 2, 5, 5).fill(shirtColor(this.agent.mascot_key));
      g.rect(x + w - 5, y + 3, 2, 2).fill({ color: shirtColor(this.agent.mascot_key), alpha: 0.7 });
    }
  }

  update(dt: number): void {
    this.t += dt;
    const t = this.t;
    const status = this.agent?.status;
    this.drawScreen(status, t);
    this.bubble.clear();
    this.hands.clear();
    if (!this.agent || status === "offline") return;

    const skin = mascotPalette(this.agent.mascot_key).skin.base;
    const skinColor = (skin[0] << 16) | (skin[1] << 8) | skin[2];
    const deskTop = CELL.desk.y;

    // Body: a slow breath for everyone, a blink every few seconds.
    const breathe = status === "working" ? 0 : Math.sin(t * 2.4) > 0.7 ? -1 : 0;
    this.mascot.y = CELL.mascot.y + breathe;
    if (this.textures) this.mascot.texture = t % 4.2 < 0.14 ? this.textures.blink : this.textures.open;

    // Hands on the desk; typing alternates them.
    const typing = status === "working";
    const beat = Math.floor(t / 0.14) % 2;
    const lift = (side: number) => (typing && beat === side ? -1 : 0);
    this.hands.rect(CELL.mascot.x + 2, deskTop + 1 + lift(0), 3, 2).fill(skinColor);
    this.hands.rect(CELL.mascot.x + 11, deskTop + 1 + lift(1), 3, 2).fill(skinColor);

    if (status === "waiting_approval") this.drawBubble("?", C.amber, Math.sin(t * 3) > 0 ? -1 : 0, 1);
    if (status === "blocked") this.drawBubble("!", C.danger, 0, t % 1.2 < 0.9 ? 1 : 0.45);
  }

  private drawScreen(status: AgentStatus | undefined, t: number): void {
    const { x, y, w, h } = CELL.screen;
    const g = this.screen.clear();
    if (!status || status === "offline") {
      g.rect(x, y, w, h).fill(0x05080f);
      return;
    }
    const tint = status === "working" ? C.cyan : status === "idle" ? C.blue : STATUS_COLOR[status];
    g.rect(x, y, w, h).fill(0x0a1424);
    g.rect(x, y, w, h).fill({ color: tint, alpha: status === "idle" ? 0.12 : 0.2 });
    if (status === "working") {
      // The eternal build log: two lines scrolling up, and a blinking cursor (from DeskScreen.ts).
      for (let i = 0; i < 2; i++) {
        const phase = (t * 3.2 + i * (h / 2)) % h;
        const ly = y + h - 1 - phase;
        const lw = 4 + ((i * 7 + Math.floor(t / 1.7)) % 7);
        g.rect(x + 2, Math.round(ly), lw, 1).fill({ color: C.cyan, alpha: 0.7 });
      }
      if (Math.floor(t / 0.53) % 2 === 0) g.rect(x + 2, y + h - 2, 2, 1).fill(C.ink);
    } else {
      g.rect(x + w / 2 - 2, y + h / 2 - 1, 4, 3).fill({ color: tint, alpha: 0.6 });
    }
  }

  private drawBubble(glyph: "?" | "!", color: number, dy: number, alpha: number): void {
    const { x, y } = CELL.bubble;
    const g = this.bubble;
    g.roundRect(x, y + dy, 11, 10, 3).fill({ color: C.night, alpha: 0.9 * alpha });
    g.roundRect(x, y + dy, 11, 10, 3).stroke({ color, width: 1, alpha });
    g.poly([x + 2, y + 9 + dy, x + 5, y + 9 + dy, x + 1, y + 13 + dy]).fill({ color, alpha });
    GLYPHS[glyph].forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] === "#") g.rect(x + 4 + rx, y + 2 + ry + dy, 1, 1).fill({ color, alpha });
      }
    });
  }

  /** Places the HTML-crisp labels in screen space, outside the scaled world. */
  layoutLabels(scale: number): void {
    const o = deskOrigin(this.slot);
    const cx = (o.x + CELL.label.x) * scale;
    const top = (o.y + CELL.label.y) * scale;
    const nameSize = Math.round(Math.min(13, Math.max(10, 8 + scale * 1.4)));
    this.name.style.fontSize = nameSize;
    this.name.position.set(cx, top);
    this.status.style.fontSize = nameSize - 2;
    this.status.position.set(cx, top + nameSize + 1);
    // Below 2× there is no room for a second line; colour and bubbles still carry the status.
    this.status.visible = scale >= 2 && this.agent !== null;
  }
}

export async function createOfficeScene(
  host: HTMLElement,
  { reducedMotion, fontFamily }: { reducedMotion: boolean; fontFamily: string },
): Promise<OfficeScene> {
  const app = new Application();
  await app.init({
    width: WORLD_W,
    height: WORLD_H,
    background: C.night,
    antialias: false,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true,
  });
  app.canvas.style.display = "block";
  app.canvas.style.margin = "0 auto";
  host.appendChild(app.canvas);

  const textures = new Map<string, MascotTextures>();
  const getTextures = (key: string) => {
    let entry = textures.get(key);
    if (!entry) {
      entry = { open: bufferTexture(paintMascot(key)), blink: bufferTexture(paintMascot(key, { blink: true })) };
      textures.set(key, entry);
    }
    return entry;
  };

  const world = new Container();
  const labels = new Container();
  const room = new Graphics();
  drawRoom(room);
  world.addChild(room);

  const desks = Array.from({ length: DESK_COUNT }, (_, slot) => new Desk(slot, fontFamily, getTextures));
  for (const desk of desks) {
    world.addChild(desk.root);
    labels.addChild(desk.name, desk.status);
  }
  app.stage.addChild(world, labels);

  let scale = 1;
  const relayout = () => desks.forEach((desk) => desk.layoutLabels(scale));

  // Reduced motion: no ticking at all; every change renders one still frame.
  if (reducedMotion) {
    app.ticker.stop();
  } else {
    app.ticker.add((ticker) => {
      const dt = Math.min(ticker.deltaMS / 1000, 0.1);
      for (const desk of desks) desk.update(dt);
    });
  }
  const renderStill = () => {
    if (reducedMotion) app.render();
  };

  return {
    setAgents(agents) {
      const bySlot = new Map(agents.map((a) => [a.desk_slot, a]));
      desks.forEach((desk) => desk.set(bySlot.get(desk.slot) ?? null));
      relayout();
      renderStill();
    },
    resize(width) {
      scale = fitScale(width);
      const w = Math.round(WORLD_W * scale);
      const h = Math.round(WORLD_H * scale);
      app.renderer.resize(w, h);
      world.scale.set(scale);
      relayout();
      renderStill();
      return h;
    },
    destroy() {
      app.destroy({ removeView: true }, { children: true });
      for (const { open, blink } of textures.values()) {
        open.destroy(true);
        blink.destroy(true);
      }
      textures.clear();
    },
  };
}
