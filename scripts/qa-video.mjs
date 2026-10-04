// Verify the delivered film in the actual homepage without submitting forms.
// node scripts/qa-video.mjs http://localhost:3000
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3000";
const out = ".impeccable/review/video-quality";
await mkdir(out, { recursive: true });
const hash = (data) => createHash("sha256").update(data).digest("hex");
const original = await readFile("brand/output/orkeflow-hero-1080p.mp4");
assert.equal(hash(original), hash(await readFile("public/media/orkeflow-hero-1080p.mp4")));
const browser = await chromium.launch({ channel: "msedge", headless: true });
const reports = [];
try {
  for (const width of [1440, 375]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(base, { waitUntil: "networkidle" });
    const video = page.locator("video");
    await video.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const film = document.querySelector("video");
      return film && !film.paused && film.readyState >= 3 && film.currentTime > 0;
    }, null, { timeout: 15000 });
    const state = await video.evaluate((film) => ({
      source: film.currentSrc, width: film.videoWidth, height: film.videoHeight,
      duration: film.duration, muted: film.muted, loop: film.loop,
      decodedFrames: film.getVideoPlaybackQuality().totalVideoFrames,
      error: film.error?.message ?? null,
    }));
    assert.equal(state.width, 1920);
    assert.equal(state.height, 1080);
    assert.equal(state.duration, 12);
    assert(state.muted && state.loop && state.decodedFrames > 0);
    assert.equal(state.error, null);
    assert(state.source.includes("v=20261004-hq"));
    const response = await page.request.get(state.source);
    assert.equal(response.status(), 200);
    assert(response.headers()["content-type"].includes("video/mp4"));
    assert.equal(hash(await response.body()), hash(original));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await video.evaluate(async (film) => {
      film.pause();
      await new Promise((resolve) => {
        film.addEventListener("seeked", resolve, { once: true });
        film.currentTime = 4;
      });
    });
    await page.locator("figure").first().screenshot({ path: `${out}/film-${width}.png` });
    assert.deepEqual(errors, []);
    reports.push({ viewport: width, ...state, servedFileMatchesSource: true, horizontalOverflow: false });
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(`${out}/browser-check.json`, JSON.stringify(reports, null, 2) + "\n");
console.log(JSON.stringify(reports, null, 2));
