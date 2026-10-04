// Verify all delivered scenario films in an actual browser, at desktop and mobile sizes.
// node scripts/qa-scenario-videos.mjs
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const destination = resolve('brand/output/scenarios');
await mkdir(destination, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const reports = [];
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(resolve('public/media/scenarios/index.html')).href);
    assert.equal(await page.locator('video').count(), 4);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    for (const video of await page.locator('video').all()) {
      await video.scrollIntoViewIfNeeded();
      const state = await video.evaluate(async (film) => {
        film.load();
        await film.play();
        await new Promise((resolve) => setTimeout(resolve, 400));
        const state = {
          source: film.currentSrc, width: film.videoWidth, height: film.videoHeight,
          duration: film.duration, decodedFrames: film.getVideoPlaybackQuality().totalVideoFrames,
          time: film.currentTime, controls: film.controls, muted: film.muted,
          error: film.error?.message ?? null,
        };
        film.pause();
        await new Promise((resolve) => {
          film.addEventListener('seeked', resolve, { once: true });
          film.currentTime = 10;
        });
        return state;
      });
      assert.equal(state.width, 1920);
      assert.equal(state.height, 1080);
      assert.equal(state.duration, 12);
      assert(state.controls && state.muted && state.decodedFrames > 0 && state.time > 0);
      assert.equal(state.error, null);
      const slug = state.source.split('/').at(-1).replace('-1080p.mp4', '');
      await video.screenshot({ path: `${destination}/browser-${slug}-${width}.png` });
      reports.push({ viewport: width, slug, ...state, horizontalOverflow: false });
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(`${destination}/browser-validation.json`, JSON.stringify(reports, null, 2) + '\n');
console.log(JSON.stringify(reports.map(({ viewport, slug, width, height, duration, decodedFrames, error }) =>
  ({ viewport, slug, width, height, duration, decodedFrames, error })), null, 2));
