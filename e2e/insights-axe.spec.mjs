/* axe-core on "What's affecting me" (Pro, components/patterns/AffectingCard.jsx) and the visit report's month-by-month pages built from the
   demo log, light and dark, 0 violations:
   - Patterns with the section (Pro; the harness build), "How these are found" open, in Aura, Soft and Mono;
   - the gallery's locked, demo (Show all open) and thin cards and the demo's visit report in Aura, Soft and Mono.
   Every control on the section is checked at 44px. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoGallery, setStyle } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const STYLES = ["Aura", "Soft", "Mono"];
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
  test(`Patterns with What's affecting me (Pro), ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "My Cycle", pcos: "no" });
    for (const style of STYLES) {
      await setStyle(page, style);
      await gotoTab(page, "Patterns");
      const card = page.locator("#affecting");
      await expect(card).toHaveAttribute("data-state", "on");
      await card.getByRole("button", { name: "How these are found" }).click();
      await audit(page, `Patterns, What's affecting me, ${style} ${scheme}`);
      await targets(page, "#affecting button", `section ${style} ${scheme}`);
    }
    await ctx.close();
  });

  test(`What's affecting me locked, demo and thin, and its report (gallery), ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    for (const style of STYLES) {
      await gotoGallery(page, { stage: "cycle", scheme, style: style.toLowerCase() });
      await expect(page.locator("#dg-aff-pro")).toHaveAttribute("data-state", "pro");
      const on = page.locator("#dg-aff-on");
      // the gallery URL changes only its hash between styles, so what was opened stays open
      const all = on.getByRole("button", { name: /^Show all/ });
      if (await all.count()) await all.click();
      await expect(on.getByRole("button", { name: "Show fewer" })).toHaveAttribute("aria-expanded", "true");
      const how = on.getByRole("button", { name: "How these are found" });
      if ((await how.getAttribute("aria-expanded")) !== "true") await how.click();
      // the patterns in the visit report: its Pro month-by-month pages, ticked and open (they print "Patterns worth discussing")
      const rep = page.locator("#dg-visit-on");
      const tick = rep.getByRole("checkbox", { name: /Month-by-month pages/ });
      if ((await tick.getAttribute("aria-checked")) !== "true") await tick.click();
      const pages = rep.getByRole("button", { name: "Month by month", exact: true });
      if ((await pages.getAttribute("aria-expanded")) !== "true") await pages.click();
      await expect(rep.locator('[data-sec="dg-visit-on-monthly"]')).toContainText("Patterns worth discussing");
      await audit(page, `gallery, What's affecting me, ${style} ${scheme}`, '[id^="dg-aff-"]');
      await audit(page, `gallery, the visit report with its month-by-month pages, ${style} ${scheme}`, "#dg-visit-on");
      await targets(page, '[id^="dg-aff-"] button, #dg-visit-on button', `gallery ${style} ${scheme}`);
    }
    await ctx.close();
  });
}
