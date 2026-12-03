/* axe-core on the detailed report card (Pro, components/DetailedReportCard.jsx), light and dark, 0 violations:
   - Patterns → Report with the card (Pro; the harness build), with "What's in it" open, in Soft and Clear;
   - the card without Pro and with Pro and a saved write-up (the dev gallery) in all nine styles.
   Every control on the card is checked at 44px. */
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
  const small = await page.locator(sel).evaluateAll((els) => els.filter((el) => el.offsetParent !== null).map((el) => { const r = el.getBoundingClientRect(); return { t: (el.textContent || el.getAttribute("aria-label") || el.id || "").trim().slice(0, 30), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44));
  expect(small, `${name}: targets under 44px`).toEqual([]);
};

for (const scheme of ["light", "dark"]) {
  test(`Report with the detailed report card (Pro), ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "Perimenopause", pcos: "no" });
    for (const style of ["Soft", "Clear"]) {
      if (style !== "Soft") await setStyle(page, style);
      await gotoTab(page, "Patterns");
      await gotoSegment(page, "Report");
      const card = page.locator("#detailed-report");
      await expect(card).toHaveAttribute("data-state", "on");
      await card.getByRole("button", { name: "Add a question" }).click();
      await card.getByRole("button", { name: "What's in it" }).click();
      await audit(page, `Report, detailed report card, ${style} ${scheme}`);
      await targets(page, "#detailed-report button, #detailed-report textarea", `card ${style} ${scheme}`);
    }
    await ctx.close();
  });

  test(`the detailed report card without Pro and with it (gallery) in nine styles, ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    for (const style of STYLES) {
      await gotoGallery(page, { stage: "peri", scheme, style: style.toLowerCase() });
      await expect(page.locator("#dg-detail-pro")).toHaveAttribute("data-state", "pro");
      await expect(page.locator("#dg-detail-on")).toHaveAttribute("data-state", "on");
      await expect(page.locator("#dg-detail-on").getByRole("checkbox", { name: "Include my latest weekly write-up" })).toBeVisible();
      await audit(page, `gallery, detailed report card, ${style} ${scheme}`, '[id^="dg-detail-"]');
      await targets(page, '[id^="dg-detail-"] button, [id^="dg-detail-"] textarea', `gallery detailed report ${style} ${scheme}`);
    }
    await ctx.close();
  });
}
