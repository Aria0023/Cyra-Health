/* Captures the website's app screenshots (docs/plans/website.md Task 2): real screens of the web app, from the demo seed
   (VITE_DEMO_SEED=true: illustrative check-ins, no real person), in the default Soft style, light and dark, saved as
   optimised WebP in site/img/ with their sizes in site/img/shots.json. Run by hand when the app's look changes:
     npm run site:shots            (builds dist-shots/, gitignored, then captures)
     SHOTS_SKIP_BUILD=1 npm run site:shots
   Chromium is the one the e2e harness uses (e2e/lib/browser.mjs); nothing is installed or downloaded. The build has the
   shipping default features and no server, so every screen is one the public web app can show. */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { chromiumExecutable } from "../e2e/lib/browser.mjs";
import { register } from "../e2e/lib/onboard.mjs";
import { gotoTab, gotoSegment, openLog } from "../e2e/lib/nav.mjs";
import { serveStatic } from "./build/serve.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = "dist-shots";
const OUT = path.join(ROOT, "site", "img");
const VIEW = { width: 390, height: 844 };
const QUALITY = 0.82;

/* Each shot: the file name, what the alt text says (every one names the example data), and how to get there. */
export const SHOTS = [
  { id: "home", alt: "Solia Health's Home screen with example data: a ring showing the cycle day, the phases and the estimated fertile window, with the range of days the next period is likely to start.", go: async () => {} },
  { id: "log", alt: "Solia Health's Log something sheet with example data: a list of what can be logged today, opened from the plus button.", go: async (page) => { await openLog(page); } },
  { id: "patterns", alt: "Solia Health's Patterns screen with example data: a timeline of the last cycles with their lengths, and this week's body and mind rings.", go: async (page) => { await gotoTab(page, "Patterns"); } },
  { id: "calendar", alt: "Solia Health's Calendar with example data: a month with logged period days, the predicted next period and the estimated fertile window.", go: async (page) => { await gotoTab(page, "Body"); await gotoSegment(page, "Calendar"); } },
  { id: "report", alt: "Solia Health's Report screen with example data: the visit report for a clinician, with the time it covers and the typical cycle and period lengths.", go: async (page) => { await gotoTab(page, "Patterns"); await gotoSegment(page, "Report"); } },
];

/* One or two screens of every other life stage, and of the PCOS module, for the website's stage pages. Same demo seed; each
   stage is its own registration (one life-stage experience per person). Only these: SHOTS_ONLY=stages npm run site:shots. */
const inWeeks = (n) => { const d = new Date(); d.setDate(d.getDate() + n * 7); return d.toISOString().slice(0, 10); };
export const STAGE_SHOTS = [
  { id: "ttc-home", who: { stage: "Trying to conceive", pcos: "no" }, alt: "Solia Health's Home screen for Trying to conceive with example data: a ring showing the cycle day and the estimated fertile window, with the days the next period is likely to start.", go: async () => {} },
  { id: "ttc-body", who: { stage: "Trying to conceive", pcos: "no" }, alt: "Solia Health's Logs screen for Trying to conceive with example data: buttons for symptoms, period, fertility signs and medicines above today's log.", go: async (page) => { await gotoTab(page, "Body"); } },
  { id: "preg-home", who: { stage: "Pregnant", dueDate: inWeeks(14) }, alt: "Solia Health's Home screen for Pregnancy with example data: a ring showing the week of pregnancy, the due date, and quick log buttons for kicks, symptoms, sleep and mood.", go: async () => {} },
  { id: "preg-roadmap", who: { stage: "Pregnant", dueDate: inWeeks(14) }, alt: "Solia Health's care roadmap for Pregnancy with example data: the usual rhythm of visits, and the visits, scans and tests planned for each part of pregnancy.", go: async (page) => { await gotoTab(page, "Patterns"); } },
  { id: "peri-home", who: { stage: "Perimenopause", pcos: "no" }, alt: "Solia Health's Home screen for Perimenopause with example data: a ring showing the cycle day, with a wide range of days for when the next period may start.", go: async () => {} },
  { id: "peri-patterns", who: { stage: "Perimenopause", pcos: "no" }, alt: "Solia Health's Patterns screen for Perimenopause with example data: a timeline of the last cycles with their lengths, and this week's body and mind rings.", go: async (page) => { await gotoTab(page, "Patterns"); } },
  { id: "pcos-patterns", who: { stage: "My Cycle", pcos: "yes" }, alt: "Solia Health's Patterns screen with the PCOS module on, with example data: a timeline of the last cycles that points out one longer than 35 days.", go: async (page) => { await gotoTab(page, "Patterns"); } },
];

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

async function main() {
  if (process.env.SHOTS_SKIP_BUILD !== "1" || !fs.existsSync(path.join(ROOT, DIST, "app", "index.html"))) {
    const r = spawnSync(process.execPath, ["scripts/build-web.mjs", "--outDir", DIST], { cwd: ROOT, stdio: "inherit", env: { ...process.env, VITE_DEMO_SEED: "true", VITE_FEATURES: "", VITE_API_BASE: "", VITE_SUPPORT_EMAIL: "", CYRA_SKIP_POLICY_FETCH: "1" } });
    if (r.status !== 0) throw new Error("the screenshot build failed");
  }
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serveStatic({ root: path.join(ROOT, DIST) });
  const executablePath = chromiumExecutable();
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  const kept = path.join(OUT, "shots.json");
  const meta = process.env.SHOTS_ONLY && fs.existsSync(kept) ? JSON.parse(fs.readFileSync(kept, "utf8")) : {};
  const all = [...(process.env.SHOTS_ONLY === "stages" ? [] : SHOTS.map((s) => ({ ...s, who: { stage: "My Cycle", pcos: "no" } }))), ...STAGE_SHOTS];
  const people = [...new Set(all.map((s) => JSON.stringify(s.who)))];
  try {
    for (const scheme of ["light", "dark"]) for (const who of people) {
      const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await register(page, { url: `${server.url}/app`, ...JSON.parse(who) });
      await expect(page.locator(".cy")).toHaveAttribute("data-scheme", scheme);
      for (const shot of all.filter((s) => JSON.stringify(s.who) === who)) {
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
  } finally { await browser.close(); await server.stop(); }
  fs.writeFileSync(path.join(OUT, "shots.json"), JSON.stringify(meta, null, 2) + "\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
