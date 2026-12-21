/* axe-core on Cycle statistics (Body → Cycles) and Your trends (Patterns), light and dark, in Aura, Soft and Mono,
   0 violations, with every control at 44px. NOT RUN when written; run with the axe project after integration. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoSegment, setStyle } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const STYLES = ["Aura", "Soft", "Mono"];
const audit = async (page, name) => {
  await settled(page);
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(bad, `${name}: axe violations`).toEqual([]);
};
const targets = async (page, sel, name) => {
  const small = await page.locator(sel).evaluateAll((els) => els.filter((el) => el.offsetParent !== null).map((el) => { const r = el.getBoundingClientRect(); return { t: (el.textContent || "").trim().slice(0, 30), h: Math.round(r.height) }; }).filter((x) => x.h < 44));
  expect(small, `${name}: targets under 44px`).toEqual([]);
};

for (const scheme of ["light", "dark"]) {
  test(`Cycle statistics and Your trends, ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "My Cycle", pcos: "no" });
    for (const style of STYLES) {
      await setStyle(page, style);
      await gotoTab(page, "Body");
      await gotoSegment(page, "Cycles");
      const card = page.locator(".cstatscard");
      await expect(card).toBeVisible();
      for (const b of await card.locator("button.disclosure").all()) await b.click();
      await audit(page, `Cycles statistics, ${style} ${scheme}`);
      await targets(page, ".cstatscard button", `statistics ${style} ${scheme}`);
      await gotoTab(page, "Patterns");
      const trends = page.locator(".trendscard");
      if (await trends.count()) {
        for (const b of await trends.locator("button.disclosure").all()) await b.click();
        await audit(page, `Patterns trends, ${style} ${scheme}`);
        await targets(page, ".trendscard button", `trends ${style} ${scheme}`);
      }
    }
    await ctx.close();
  });
}
