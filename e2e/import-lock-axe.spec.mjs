/* axe-core on Bring your history once the free week is over without Pro (the locked card, e2e/import-lock.spec.mjs),
   light and dark, Aura and Soft, with 44px targets. 0 violations. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
import { gotoYou, setStyle } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
for (const scheme of ["light", "dark"]) {
  test(`Bring your history locked after the free week, ${scheme}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "My Cycle", pcos: "no" });
    await page.waitForTimeout(1500); // let the record save
    await page.clock.install({ time: new Date(Date.now() + 8 * 86400000) }); // eight days later
    await page.reload();
    for (const style of ["Aura", "Soft"]) {
      await setStyle(page, style);
      await gotoYou(page, "Privacy & your data");
      const card = page.locator("#you-history");
      await expect(card.getByRole("button", { name: "See what Pro adds" })).toBeVisible();
      await settled(page);
      const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`), `locked ${style} ${scheme}`).toEqual([]);
      const small = await card.locator("button").evaluateAll((els) => els.filter((el) => el.offsetParent !== null && el.getBoundingClientRect().height < 44).map((el) => el.textContent));
      expect(small, `locked ${style} ${scheme}: targets under 44px`).toEqual([]);
    }
    await ctx.close();
  });
}
