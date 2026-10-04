// Visual QA: captures full-page screenshots and reports horizontal overflow.
// Uses the locally installed Microsoft Edge or Chrome through playwright-core
// (no browser download). Usage:
//   node scripts/qa-screens.mjs --base http://localhost:3000 --out qa-output \
//     --paths /,/hizmetler --widths 390,1440
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pairs, value, index, all) => {
    if (value.startsWith("--")) pairs.push([value.slice(2), all[index + 1]]);
    return pairs;
  }, []),
);

const base = args.base ?? "http://localhost:3000";
const out = args.out ?? "qa-output";
const paths = (args.paths ?? "/").split(",");
const widths = (args.widths ?? "390,1440").split(",").map(Number);
const fullPage = args.full !== "false";
const height = Number(args.height ?? 900);

const channel = args.channel ?? "msedge";
const browser = await chromium.launch({ channel, headless: true });
await mkdir(out, { recursive: true });

let problems = 0;
for (const width of widths) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: args.motion === "reduce" ? "reduce" : "no-preference",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  for (const path of paths) {
    errors.length = 0;
    const response = await page.goto(new URL(path, base).toString(), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      const offenders = [];
      if (doc.scrollWidth > doc.clientWidth) {
        for (const el of document.querySelectorAll("body *")) {
          const r = el.getBoundingClientRect();
          if (r.right > doc.clientWidth + 1 && r.width > 0) {
            offenders.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)} right=${Math.round(r.right)}`);
          }
          if (offenders.length > 6) break;
        }
      }
      return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, offenders };
    });
    const name = `${path === "/" ? "home" : path.replace(/^\//, "").replace(/[/?=&]/g, "_")}-${width}.png`;
    await page.screenshot({ path: join(out, name), fullPage });
    const status = response?.status();
    const flags = [];
    if (status !== 200) flags.push(`status ${status}`);
    if (overflow.scrollWidth > overflow.clientWidth) flags.push(`overflow ${overflow.scrollWidth}>${overflow.clientWidth} ${overflow.offenders.join(" | ")}`);
    if (errors.length) flags.push(`console: ${errors.slice(0, 3).join(" | ")}`);
    if (flags.length) problems += 1;
    console.log(`${width}px ${path} -> ${name}${flags.length ? `  !! ${flags.join("; ")}` : "  ok"}`);
  }
  await context.close();
}

await browser.close();
if (problems) process.exitCode = 1;
