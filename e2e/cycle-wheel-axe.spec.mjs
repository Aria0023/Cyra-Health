/* axe-core on the Home cycle wheel as a phase ribbon (components/CycleWheel.jsx), 0 violations: Home with today and with
   another day selected, in all nine styles, light and dark; the placeholder ring before any period start (its centre text also measured at 4.5:1); and the gallery wheels. The ‹ › buttons are checked at 44px. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
import { mockApi, newApiState } from "./lib/api.mjs";
import { gotoGallery, setStyle, gotoTab } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";
import { STYLES, targets } from "./lib/axeAudit.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const audit = async (page, name, include) => {
  await settled(page);
  const r = await new AxeBuilder({ page }).withTags(TAGS).include(include).analyze();
  const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(bad, `${name}: axe violations`).toEqual([]);
};
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

for (const scheme of ["light", "dark"]) {
  test(`Home wheel in nine styles, ${scheme}`, async ({ browser }) => {
    test.setTimeout(240_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "My Cycle", pcos: "no", lastPeriod: daysAgo(17) });
    for (const style of STYLES) {
      await setStyle(page, style);
      await gotoTab(page, "Home");
      await expect(page.getByRole("slider", { name: /Cycle day/ })).toBeVisible();
      await audit(page, `Home wheel ${style} ${scheme}`, ".homehero");
      await page.getByRole("button", { name: "Earlier day" }).click();
      await page.getByRole("button", { name: "The same as text" }).click();
      await audit(page, `Home wheel, a day picked, ${style} ${scheme}`, ".homehero");
      await targets(page, ".homehero button", `Home wheel ${style} ${scheme}`);
      await page.getByRole("button", { name: "The same as text" }).click();
      await page.getByRole("button", { name: "Back to today" }).click();
    }
    await ctx.close();
  });

  test(`Home with no period start (the placeholder ring) in nine styles, ${scheme}`, async ({ browser }) => {
    test.setTimeout(240_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await mockApi(page, newApiState()); // a real account starts with no logs (the skip path seeds sample days)
    await register(page, { url: process.env.E2E_API_URL, stage: "Perimenopause", pcos: "no", signin: "email" });
    for (const style of STYLES) {
      await setStyle(page, style);
      await gotoTab(page, "Home");
      await expect(page.locator(".homehero .cw-ghost")).toBeVisible();
      await audit(page, `Home placeholder ring ${style} ${scheme}`, ".homehero");
      await targets(page, ".homehero button", `Home placeholder ring ${style} ${scheme}`);
      // the words in the middle against the centre disc's own two colours (axe can't read text over an svg): 4.5:1
      const worst = await page.locator(".homehero .cw-ghost").evaluate((fig) => {
        const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        const rgb = (css) => { probe.clearRect(0, 0, 1, 1); probe.fillStyle = css; probe.fillRect(0, 0, 1, 1); return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
        const bgs = [...fig.querySelectorAll("radialGradient stop")].map((s) => rgb(getComputedStyle(s).stopColor));
        return Math.min(...[...fig.querySelectorAll(".ringmid > *")].flatMap((el) => bgs.map((bg) => ratio(rgb(getComputedStyle(el).color), bg))));
      });
      expect(worst, `placeholder ring text contrast ${style} ${scheme}`).toBeGreaterThanOrEqual(4.5);
    }
    await ctx.close();
  });

  test(`Gallery wheels, ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    for (const style of ["aura", "mono", "clear", "journal", "sunset"]) {
      await gotoGallery(page, { stage: "cycle", scheme, style });
      for (const id of ["mid", "luteal", "period", "late", "picked", "short", "long", "empty"]) await audit(page, `gallery wheel ${id} ${style} ${scheme}`, `#dg-wheel-${id}`);
    }
    await ctx.close();
  });
}
