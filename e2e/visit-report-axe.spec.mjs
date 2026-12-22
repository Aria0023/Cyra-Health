/* axe-core on the visit report (components/ProviderReport.jsx), light and dark, 0 violations:
   - Patterns → Report with every section open, a cycle, a cycle day on a curve and a calendar day picked, in Soft
     and Clear;
   - the card without Pro, with Pro and for Menopause (the dev gallery) in all nine styles.
   Every extra page on offer is ticked first, so the detail pages, the month-by-month pages (Pro) and the AI write-up
   are on the card when it is audited. Every control on the card is checked at 44px. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoSegment, gotoGallery, setStyle } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const STYLES = ["Soft", "Mono", "Clear", "Journal", "Aura", "Sky", "Blush", "Mint", "Sunset"];
const audit = async (page, name, include = null) => {
  await settled(page);
  let b = new AxeBuilder({ page }).withTags(TAGS);
  if (include) b = b.include(include);
  const r = await b.analyze();
  const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(bad, `${name}: axe violations`).toEqual([]);
};
const targets = async (page, sel, name) => {
  const small = await page.locator(sel).evaluateAll((els) => els.filter((el) => el.offsetParent !== null).map((el) => { const r = el.getBoundingClientRect(); return { t: (el.textContent || el.getAttribute("aria-label") || el.id || "").trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((b) => b.w < 44 || b.h < 44));
  expect(small, `${name}: targets under 44px`).toEqual([]);
};
const openAll = async (card) => {
  // every extra page on offer, ticked, so its block (tables, lists) is on the card and audited too
  for (const b of await card.getByRole("group", { name: "Extra pages" }).getByRole("checkbox").all()) if ((await b.getAttribute("aria-checked")) !== "true") await b.click();
  for (const b of await card.locator(".prep-sech button").all()) if ((await b.getAttribute("aria-expanded")) !== "true") await b.click();
  if (await card.locator(".ptl-row").count()) await card.locator(".ptl-row").first().click();
  if (await card.locator(".pmap-row").count()) await card.locator(".pmap-row").first().click();
  if (await card.locator(".pcal-day").count()) await card.locator(".pcal-day").nth(8).click();
};

for (const scheme of ["light", "dark"]) {
  test(`Report with the visit report open, ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "My Cycle", pcos: "no" });
    for (const style of ["Soft", "Clear"]) {
      if (style !== "Soft") await setStyle(page, style);
      await gotoTab(page, "Patterns");
      await gotoSegment(page, "Report");
      const card = page.locator("#visit-report");
      await card.getByRole("checkbox", { name: /My day notes/ }).click();
      await openAll(card);
      await card.locator('[data-sec="visit-report-symptoms"]').getByRole("button", { name: "The same as text" }).click();
      await audit(page, `Report, visit report, ${style} ${scheme}`);
      await targets(page, "#visit-report button", `visit report ${style} ${scheme}`);
      // nothing in the card is wider than the page
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    }
    await ctx.close();
  });

  test(`the visit report without Pro, with Pro and for Menopause (gallery) in nine styles, ${scheme}`, async ({ browser }) => {
    test.setTimeout(240_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    for (const style of STYLES) {
      await gotoGallery(page, { stage: "cycle", scheme, style: style.toLowerCase() });
      for (const id of ["dg-visit-free", "dg-visit-on", "dg-visit-meno"]) await openAll(page.locator(`#${id}`));
      await audit(page, `gallery, visit report, ${style} ${scheme}`, '[id^="dg-visit-"]');
      await targets(page, '[id^="dg-visit-"] button', `gallery visit report ${style} ${scheme}`);
    }
    await ctx.close();
  });
}
