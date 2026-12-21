/* axe-core on the MedlinePlus parts (2026-12-21): You → Help & about with the topic list, a summary sheet, and an Ask answer
   with its "Read more from MedlinePlus" links, light and dark. 0 violations. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoYou, gotoSegment } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const audit = async (page, name) => {
  await settled(page);
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(bad, `${name}: axe violations`).toEqual([]);
};

for (const scheme of ["light", "dark"]) {
  test(`MedlinePlus list, summary and Ask links, ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "Perimenopause" });
    await gotoYou(page, "Help & about");
    await expect(page.locator("#you-learn .mpsection")).toBeVisible();
    await audit(page, `You → Help & about with MedlinePlus ${scheme}`);
    await page.locator("#you-learn .mpsection .learnrow").first().click();
    await expect(page.locator("#learn-sheet .mpcredit")).toBeVisible();
    await audit(page, `MedlinePlus summary ${scheme}`);
    await page.locator("#learn-sheet .v2sheet-close").click();
    await gotoTab(page, "Mind"); await gotoSegment(page, "Journey");
    await page.locator("#ask").getByLabel("Your question").fill("Does hormone therapy help with menopause?");
    await page.locator("#ask").getByRole("button", { name: "Ask", exact: true }).click();
    await expect(page.locator("#ask .askmp .learnlink").first()).toBeVisible();
    await audit(page, `Ask with MedlinePlus links ${scheme}`);
    await ctx.close();
  });
}
