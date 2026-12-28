/* Captures the website's app screenshots (docs/plans/website.md Task 2): real screens of the web app, from the demo seed
   (VITE_DEMO_SEED=true: illustrative check-ins, no real person), in the default Soft style, light and dark, saved as
   optimised WebP in site/img/ with their sizes in site/img/shots.json. Run by hand when the app's look changes:
     npm run site:shots            (builds dist-shots/, gitignored, then captures)
     SHOTS_SKIP_BUILD=1 npm run site:shots
     SHOTS_ONLY=windows npm run site:shots   (only the stage pages' ten round windows)
   Chromium is the one the e2e harness uses (e2e/lib/browser.mjs); nothing is installed or downloaded. The build has the
   shipping default features and no server, so every screen is one the public web app can show. */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { chromiumExecutable } from "../e2e/lib/browser.mjs";
import { register } from "../e2e/lib/onboard.mjs";
import { gotoSegment, gotoTab, openLog } from "../e2e/lib/nav.mjs";
import { serveStatic } from "./build/serve.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = "dist-shots";
const OUT = path.join(ROOT, "site", "img");
const VIEW = { width: 390, height: 844 };
const QUALITY = 0.82;

/* Two whole screens only (owner, 2026-12-27: "careful not to show too much of phone interface, otherwise others will rip it").
   "home" is the website's hero (and og.jpg); "log" is drawn into the ad kit (site/ads.mjs) and is never published: the
   build copies only the pictures a page uses (site/build/site.mjs usedImages).
   Each shot: the file name, what the alt text says (every one names the example data), and how to get there. */
export const SHOTS = [
  { id: "home", alt: "Solia Health's Home screen with example data: a ring showing the cycle day, the phases and the estimated fertile window, with the range of days the next period is likely to start.", go: async () => {} },
  { id: "log", alt: "Solia Health's Log something sheet with example data: a list of what can be logged today, opened from the plus button.", go: async (page) => { await openLog(page); } },
];

/* Two round windows per life-stage page (owner, 2026-12-27: "just image can probably use 2 screens"): the stage's dial on
   Home, and a part of one other screen. A screen is cut here, as it is captured, and rounded, so the rest of it is in no
   file, in the repo or on the site. A window is a circle on the phone's screen: `r` its radius in CSS px, centred on the
   element `at`, or `x`, `y` from that element's top left corner. `shows` is the alt text's own part. */
const inWeeks = (n) => { const d = new Date(); d.setDate(d.getDate() + n * 7); return d.toISOString().slice(0, 10); };
const seg = (tab, segment) => async (page) => { await gotoTab(page, tab); if (segment) await gotoSegment(page, segment); };
const dial = (r, shows = "the Home dial with the cycle day in its middle") => ({ id: "home", go: seg("Home"), at: ".homehero .heroring", r, shows });
export const WINDOWS = [
  { page: "my-cycle", of: "My Cycle", who: { stage: "My Cycle", pcos: "no" }, windows: [dial(149),
    { id: "calendar", go: seg("Body", "Calendar"), at: ".calgrid", x: 169, y: 140, r: 128, shows: "days of the month in Calendar" }] },
  { page: "trying-to-conceive", of: "Trying to conceive", who: { stage: "Trying to conceive", pcos: "no" }, windows: [dial(149),
    { id: "logs", go: seg("Body"), at: ".bodylog", x: 183, y: 107, r: 130, shows: "Logs, with buttons for the period and for fertility signs above the days of the week" }] },
  { page: "pregnancy", of: "Pregnancy", who: { stage: "Pregnant", dueDate: inWeeks(14) }, windows: [dial(116, "the Home ring with the week of pregnancy in its middle"),
    { id: "calendar", go: seg("Body", "Calendar"), at: ".calgrid", x: 116, y: 165, r: 124, shows: "Calendar, with each pregnancy week marked on the day it starts" }] },
  { page: "menopause", of: "Perimenopause", who: { stage: "Perimenopause", pcos: "no" }, windows: [dial(149),
    { id: "patterns", go: seg("Patterns"), at: ".tlcard", x: 147, y: 117, r: 134, shows: "the cycle timeline in Patterns, with one bar for each cycle" }] },
  { page: "pcos", of: "PCOS", who: { stage: "My Cycle", pcos: "yes" }, windows: [dial(149),
    { id: "cycles", go: seg("Body", "Cycles"), at: ".pcoslong", x: 129, y: 109, r: 117, shows: "the Long cycles card in Cycles, which counts cycles longer than 35 days" }] },
];
export const windowId = (p, w) => `window-${p.page}-${w.id}`;
export const windowAlt = (p, w) => `Part of a real Solia Health screen for ${p.of}, with example data: ${w.shows}.`;
/** How much of the phone's screen a window shows, 0 to 1. */
export const windowShare = (w) => (Math.PI * w.r ** 2) / (VIEW.width * VIEW.height);
const WINDOW_PX = 860; // the published picture: twice its largest size on a page

/* Tips and the getting-started card are first-week helpers; a visitor should see the screen itself. */
async function tidy(page) {
  for (let i = 0; i < 4; i++) {
    const got = page.getByRole("button", { name: "Got it" }).first();
    if (!(await got.isVisible().catch(() => false))) break;
    await got.click();
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(350);
}

async function toWebp(page, png) {
  const b64 = await page.evaluate(async ({ data, q }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext("2d").drawImage(img, 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, "image/webp", q));
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, { data: png.toString("base64"), q: QUALITY });
  return Buffer.from(b64, "base64");
}

async function windows(browser, server, meta) {
  for (const scheme of ["light", "dark"]) for (const p of WINDOWS) {
    const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 4, colorScheme: scheme, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await register(page, { url: `${server.url}/app`, ...p.who });
    await expect(page.locator(".cy")).toHaveAttribute("data-scheme", scheme);
    for (const w of p.windows) {
      await w.go(page);
      await tidy(page);
      const box = await page.locator(w.at).boundingBox();
      const clip = { x: box.x + (w.x ?? box.width / 2) - w.r, y: box.y + (w.y ?? box.height / 2) - w.r, width: 2 * w.r, height: 2 * w.r };
      if (clip.x < 0 || clip.y < 0 || clip.x + clip.width > VIEW.width || clip.y + clip.height > VIEW.height) throw new Error(`${windowId(p, w)}: the window is not wholly on the screen`);
      const png = await page.screenshot({ type: "png", clip });
      // rounded at the size it is published, with nothing outside the circle
      const flat = await browser.newContext({ viewport: { width: WINDOW_PX, height: WINDOW_PX }, offline: true });
      const sheet = await flat.newPage();
      await sheet.setContent(`<style>html,body{margin:0;background:none}img{display:block;width:100%;border-radius:50%}</style><img alt="" src="data:image/png;base64,${png.toString("base64")}">`, { waitUntil: "load" });
      const webp = await toWebp(sheet, await sheet.screenshot({ type: "png", omitBackground: true })), id = windowId(p, w), file = `${id}-${scheme}.webp`;
      await flat.close();
      fs.writeFileSync(path.join(OUT, file), webp);
      meta[id] = { ...(meta[id] || {}), [scheme]: file, width: WINDOW_PX, height: WINDOW_PX, alt: windowAlt(p, w) };
      console.log(`[solia] ${file}  ${(webp.length / 1024).toFixed(0)} kB  ${(100 * windowShare(w)).toFixed(1)}% of the screen`);
    }
    await ctx.close();
  }
}

async function main() {
  if (process.env.SHOTS_SKIP_BUILD !== "1" || !fs.existsSync(path.join(ROOT, DIST, "app", "index.html"))) {
    const r = spawnSync(process.execPath, ["scripts/build-web.mjs", "--outDir", DIST], { cwd: ROOT, stdio: "inherit", env: { ...process.env, VITE_DEMO_SEED: "true", VITE_FEATURES: "", VITE_API_BASE: "", VITE_SUPPORT_EMAIL: "", CYRA_SKIP_POLICY_FETCH: "1" } });
    if (r.status !== 0) throw new Error("the screenshot build failed");
  }
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serveStatic({ root: path.join(ROOT, DIST) });
  const executablePath = chromiumExecutable();
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  const kept = path.join(OUT, "shots.json"), onlyWindows = process.env.SHOTS_ONLY === "windows";
  const had = onlyWindows && fs.existsSync(kept) ? JSON.parse(fs.readFileSync(kept, "utf8")) : {};
  const meta = Object.fromEntries(SHOTS.filter((s) => had[s.id]).map((s) => [s.id, had[s.id]]));
  try {
    if (!onlyWindows) for (const scheme of ["light", "dark"]) {
      const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await register(page, { url: `${server.url}/app`, stage: "My Cycle", pcos: "no" });
      await expect(page.locator(".cy")).toHaveAttribute("data-scheme", scheme);
      for (const shot of SHOTS) {
        const sheet = page.locator(".v2sheet .v2sheet-close");
        if (await sheet.isVisible().catch(() => false)) await sheet.click();
        await gotoTab(page, "Home");
        await tidy(page);
        await shot.go(page);
        await tidy(page);
        const png = await page.screenshot({ type: "png" });
        const webp = await toWebp(page, png);
        const file = `${shot.id}-${scheme}.webp`;
        fs.writeFileSync(path.join(OUT, file), webp);
        meta[shot.id] = { ...(meta[shot.id] || {}), [scheme]: file, width: VIEW.width * 2, height: VIEW.height * 2, alt: shot.alt };
        console.log(`[solia] ${file}  ${(webp.length / 1024).toFixed(0)} kB`);
      }
      await ctx.close();
    }
    await windows(browser, server, meta);
  } finally { await browser.close(); await server.stop(); }
  fs.writeFileSync(kept, JSON.stringify(meta, null, 2) + "\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
