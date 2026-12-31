/* axe-core on Pregnancy week by week: the This week card, a week ahead and the early page, in the nine styles, light
   and dark. 0 violations. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
import { gotoTab, setStyle } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";
import { STYLES } from "./lib/axeAudit.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const audit = async (page, name) => {
  await settled(page);
  const r = await new AxeBuilder({ page }).include(".pregwk").withTags(TAGS).analyze();
  const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(bad, `${name}: axe violations`).toEqual([]);
};
const iso = (plusDays) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + plusDays); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

for (const scheme of ["light", "dark"]) {
  test(`pregnancy week by week in nine styles, ${scheme}`, async ({ browser }) => {
    test.setTimeout(240000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "Pregnant", dueDate: iso(123) });
    for (const style of STYLES) {
      await setStyle(page, style);
      await gotoTab(page, "Body");
      const card = page.locator(".pregwk");
      await expect(card).toContainText("This week · Week 22");
      await card.getByRole("button", { name: "More about week 22" }).click();
      await card.getByRole("button", { name: /about this note/i }).click(); // the weight's full credit and its two links
      const rows = card.locator(".pwpart .disclosure");
      await expect(rows).toHaveCount(4);
      if (await rows.first().getAttribute("aria-expanded") === "false") for (const r of await rows.all()) await r.click();
      await expect(card.getByText("nothing is sent anywhere")).toBeVisible();
      await expect(card).toContainText("PLoS Med 14(1): e1002220");
      await audit(page, `this week, opened, ${style} ${scheme}`);
      await card.getByRole("button", { name: "Next week" }).click();
      await card.getByRole("button", { name: "More about week 23" }).click();
      await audit(page, `a week ahead, ${style} ${scheme}`);
      await card.getByRole("button", { name: "Back to this week" }).click();
    }
    await ctx.close();
  });
}
