/* axe-core on the Home cycle wheel as a phase ribbon (components/CycleWheel.jsx), 0 violations: Home with today and with
   another day selected, in all nine styles, light and dark; and the seven gallery wheels. The ‹ › buttons are checked at 44px. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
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

  test(`Gallery wheels, ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    for (const style of ["aura", "mono", "clear", "journal", "sunset"]) {
      await gotoGallery(page, { stage: "cycle", scheme, style });
      for (const id of ["mid", "luteal", "period", "late", "picked", "short", "long"]) await audit(page, `gallery wheel ${id} ${style} ${scheme}`, `#dg-wheel-${id}`);
    }
    await ctx.close();
  });
}
