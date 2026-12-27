/* Captures the website's app screenshots (docs/plans/website.md Task 2): real screens of the web app, from the demo seed
   (VITE_DEMO_SEED=true: illustrative check-ins, no real person), in the default Soft style, light and dark, saved as
   optimised WebP in site/img/ with their sizes in site/img/shots.json. Run by hand when the app's look changes:
     npm run site:shots            (builds dist-shots/, gitignored, then captures)
     SHOTS_SKIP_BUILD=1 npm run site:shots
     SHOTS_ONLY=peek npm run site:shots   (only the five "A sneak peek" banners)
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
import { loadAppData } from "./build/app-data.mjs";
import { siteCss } from "./build/site.mjs";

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

/* "A sneak peek" (owner, 2026-12-27: "almost, maybe sneak peak at like clue"): one banner per life-stage page, three phones
   side by side and cut off by the banner's foot. A screen is cut here, as it is captured, and the three are flattened into
   one picture, so the hidden part of a screen is in no file, in the repo or on the site. PEEK_KEEP: how much of a screen's
   height is kept, from the top. Each screen: its name in the alt text, how to get there, and `who` when it belongs to
   another registration than the banner's (the menopause page covers two stages). Left, middle, right. */
export const PEEK_KEEP = Object.freeze({ middle: 0.54, side: 0.5 });
const inWeeks = (n) => { const d = new Date(); d.setDate(d.getDate() + n * 7); return d.toISOString().slice(0, 10); };
const seg = (tab, segment) => async (page) => { await gotoTab(page, tab); if (segment) await gotoSegment(page, segment); };
const HOME = { name: "Home", go: async () => {} };
const CALENDAR = { name: "Calendar", go: seg("Body", "Calendar") };
const PATTERNS = { name: "Patterns", go: seg("Patterns") };
export const PEEKS = [
  { id: "peek-my-cycle", of: "My Cycle", who: { stage: "My Cycle", pcos: "no" }, screens: [CALENDAR, HOME, PATTERNS] },
  { id: "peek-trying-to-conceive", of: "Trying to conceive", who: { stage: "Trying to conceive", pcos: "no" }, screens: [{ name: "Logs", go: seg("Body") }, HOME, CALENDAR] },
  { id: "peek-pregnancy", of: "Pregnancy", who: { stage: "Pregnant", dueDate: inWeeks(14) }, screens: [CALENDAR, HOME, { name: "Care roadmap", go: seg("Patterns") }] },
  { id: "peek-menopause", of: "Perimenopause and menopause", who: { stage: "Perimenopause", pcos: "no" }, screens: [{ ...PATTERNS, name: "Patterns in perimenopause" }, { ...HOME, name: "Home in perimenopause" }, { ...CALENDAR, name: "Calendar in menopause", who: { stage: "Menopause & beyond" } }] },
  { id: "peek-pcos", of: "PCOS", who: { stage: "My Cycle", pcos: "yes" }, screens: [{ name: "Cycles", go: seg("Body", "Cycles") }, HOME, PATTERNS] },
];
export const peekAlt = ({ of, screens: [a, b, c] }) => `A cropped preview of three Solia Health screens for ${of}, with example data: ${a.name}, ${b.name} and ${c.name}. Only the top of each screen shows.`;

/* The banner's picture, in CSS px at its full size on the page: the hero's own phone frame (site.css .phone), the middle one
   larger and in front. Transparent around the phones; the panel behind them is the page's (site.css .peek). */
const PEEK = { width: 1040, top: 26, middle: 372, side: 316, tuck: 17, frame: 9, scale: 1.75 };
const peekScreenHeight = (frameWidth, keep) => Math.floor((frameWidth - 2 * PEEK.frame) * (VIEW.height * keep) / VIEW.width);
const PEEK_HEIGHT = PEEK.top + PEEK.frame + peekScreenHeight(PEEK.middle, PEEK_KEEP.middle);
function peekHtml(css, pngs) {
  const mid = (PEEK.width - PEEK.middle) / 2;
  const at = [mid - PEEK.side + PEEK.tuck, mid, mid + PEEK.middle - PEEK.tuck];
  const phones = pngs.map((png, i) => {
    const w = i === 1 ? PEEK.middle : PEEK.side;
    const top = i === 1 ? PEEK.top : PEEK_HEIGHT - PEEK.frame - peekScreenHeight(PEEK.side, PEEK_KEEP.side);
    return `<figure class="phone${i === 1 ? " mid-phone" : ""}" style="left:${at[i]}px;top:${top}px;width:${w}px"><img src="data:image/png;base64,${png.toString("base64")}" alt=""></figure>`;
  }).join("");
  return `<!doctype html><html lang="en"><head><style>${css}
html,body{height:${PEEK_HEIGHT}px;overflow:hidden;background:none}
.phone{position:absolute;padding-bottom:0;border-bottom:0;border-radius:42px 42px 0 0;box-shadow:0 10px 26px color-mix(in srgb, var(--day-ink, var(--ink)) 14%, transparent)}
.phone img{border-radius:34px 34px 0 0}
.mid-phone{z-index:1;border-radius:48px 48px 0 0;box-shadow:0 14px 40px color-mix(in srgb, var(--day-ink, var(--ink)) 24%, transparent)}
.mid-phone img{border-radius:40px 40px 0 0}
</style></head><body>${phones}</body></html>`;
}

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

const whoIs = (peek, screen) => JSON.stringify(screen.who || peek.who);
async function peeks(browser, server, meta) {
  const css = siteCss(await loadAppData());
  const all = PEEKS.flatMap((p) => p.screens.map((s, i) => ({ key: `${p.id}:${i}`, who: whoIs(p, s), go: s.go, keep: i === 1 ? PEEK_KEEP.middle : PEEK_KEEP.side })));
  for (const scheme of ["light", "dark"]) {
    const taken = {};
    for (const who of new Set(all.map((s) => s.who))) {
      const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await register(page, { url: `${server.url}/app`, ...JSON.parse(who) });
      await expect(page.locator(".cy")).toHaveAttribute("data-scheme", scheme);
      for (const shot of all.filter((s) => s.who === who)) {
        await gotoTab(page, "Home");
        await shot.go(page);
        await tidy(page);
        taken[shot.key] = await page.screenshot({ type: "png", clip: { x: 0, y: 0, width: VIEW.width, height: Math.floor(VIEW.height * shot.keep) } });
      }
      await ctx.close();
    }
    const ctx = await browser.newContext({ viewport: { width: PEEK.width, height: PEEK_HEIGHT }, deviceScaleFactor: PEEK.scale, colorScheme: scheme, offline: true });
    const page = await ctx.newPage();
    for (const p of PEEKS) {
      await page.setContent(peekHtml(css, p.screens.map((_, i) => taken[`${p.id}:${i}`])), { waitUntil: "load" });
      const png = await page.screenshot({ type: "png", omitBackground: true });
      const webp = await toWebp(page, png), file = `${p.id}-${scheme}.webp`;
      fs.writeFileSync(path.join(OUT, file), webp);
      meta[p.id] = { ...(meta[p.id] || {}), [scheme]: file, width: png.readUInt32BE(16), height: png.readUInt32BE(20), alt: peekAlt(p) };
      console.log(`[solia] ${file}  ${(webp.length / 1024).toFixed(0)} kB`);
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
  const kept = path.join(OUT, "shots.json"), onlyPeek = process.env.SHOTS_ONLY === "peek";
  const meta = onlyPeek && fs.existsSync(kept) ? JSON.parse(fs.readFileSync(kept, "utf8")) : {};
  try {
    if (!onlyPeek) for (const scheme of ["light", "dark"]) {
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
    await peeks(browser, server, meta);
  } finally { await browser.close(); await server.stop(); }
  fs.writeFileSync(kept, JSON.stringify(meta, null, 2) + "\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
