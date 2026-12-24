/* axe-core on the Shop's "For you" view (2026-12-24, lib/shopPhase.js), 0 violations: the hero, the Saved shelf and the
   swipe shelves in all nine styles, light and dark; "See all"; the stage hero (Pregnant); and a wide screen. The heart,
   "See all" and the chips are checked at 44px. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { setStyle } from "./lib/nav.mjs";
import { STYLES, audit, targets } from "./lib/axeAudit.mjs";

const shop$ = (page) => page.locator("main.shoppage");
const openShop = async (page) => { await page.locator("header.mast").getByRole("button", { name: "Shop", exact: true }).click(); await expect(shop$(page).locator(".shopfor")).toBeVisible(); };

for (const scheme of ["light", "dark"]) {
  test(`Shop "For you" in nine styles, ${scheme}`, async ({ browser }) => {
    test.setTimeout(300_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "My Cycle", pcos: "no" });
    for (const style of STYLES) {
      await setStyle(page, style);
      await openShop(page);
      const shop = shop$(page);
      if (style === STYLES[0]) await shop.locator('[data-rail="wearables"] [data-item="oura"] .shopheart').click();
      await expect(shop.locator('[data-rail="saved"] .shopcard')).toHaveCount(1);
      await audit(page, `Shop For you ${style} ${scheme}`);
      await targets(page, "main.shoppage .shopheart, main.shoppage .shopseeall, main.shoppage .shopchip, main.shoppage a.shopgo", `Shop For you ${style} ${scheme}`);
      if (style === "Soft" || style === "Mono") {
        await shop.getByRole("button", { name: "See all: Wearables" }).click();
        await expect(shop.locator("h2.shoplist-h")).toBeFocused();
        await audit(page, `Shop See all ${style} ${scheme}`);
      }
      await shop.getByRole("button", { name: "Back" }).click();
    }
    await ctx.close();
  });

  test(`Shop stage hero (Pregnant) and a wide screen, ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "Pregnant", pcos: "no" });
    await openShop(page);
    await expect(shop$(page).locator(".shopfor")).toHaveAttribute("data-hero", "stage");
    await audit(page, `Shop stage hero ${scheme}`);
    await page.setViewportSize({ width: 1280, height: 900 });
    await audit(page, `Shop For you wide ${scheme}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await ctx.close();
  });
}

test("with motion allowed nothing in the Shop moves by itself", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "no-preference" });
  const page = await ctx.newPage();
  await register(page, { stage: "My Cycle", pcos: "no" });
  await openShop(page);
  const moving = await shop$(page).locator(".shopfor, .shopfor *, .shoprail, .shoprail-head *, .shopheart").evaluateAll((els) => els.filter((el) => { const c = getComputedStyle(el); return c.animationName !== "none" || c.scrollBehavior === "smooth"; }).length);
  expect(moving).toBe(0);
  await ctx.close();
});
