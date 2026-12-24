/* axe-core on the Library (2026-12-24, spec §3.5r), 0 violations: the index, all five parts of a topic and the open sources
   in all nine styles, light and dark; 44px targets; and a narrow and a wide screen without sideways scroll. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoYou, setStyle } from "./lib/nav.mjs";
import { STYLES, audit, targets } from "./lib/axeAudit.mjs";

const PARTS = ["Talk", "Points", "What helps", "Tools", "Products"];
const lib$ = (page) => page.locator("main.libpage");
const openLibrary = async (page) => { await gotoYou(page, "Help & about"); await page.getByRole("button", { name: "Open the Library" }).click(); await expect(lib$(page).locator("#lib-row-cramps")).toBeVisible(); };
const TARGETS = "main.libpage button, main.libpage .libsearch input, main.libpage a.shopgo, main.libpage .libsources a";

for (const scheme of ["light", "dark"]) {
  test(`Library in nine styles, ${scheme}`, async ({ browser }) => {
    test.setTimeout(420_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "My Cycle", pcos: "no" });
    for (const style of STYLES) {
      await setStyle(page, style);
      await openLibrary(page);
      await audit(page, `Library index ${style} ${scheme}`);
      await targets(page, TARGETS, `Library index ${style} ${scheme}`);
      await lib$(page).locator("#lib-row-cramps").click();
      await lib$(page).getByRole("button", { name: "Sources", exact: true }).click();
      for (const p of PARTS) {
        await lib$(page).getByRole("tab", { name: p, exact: true }).click();
        await audit(page, `Library ${p} ${style} ${scheme}`);
        await targets(page, TARGETS, `Library ${p} ${style} ${scheme}`);
      }
    }
    await ctx.close();
  });
}

test("Library at 320px and 1280px: nothing scrolls sideways, the five parts fit", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await register(page, { stage: "My Cycle", pcos: "no" });
  await openLibrary(page);
  await lib$(page).locator("#lib-row-cramps").click();
  for (const width of [320, 360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const p of PARTS) {
      await lib$(page).getByRole("tab", { name: p, exact: true }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${p} at ${width}`).toBe(true);
      expect(await lib$(page).locator(".libseg").evaluate((e) => [...e.children].every((b) => b.scrollWidth <= b.clientWidth + 1) && e.scrollWidth <= e.clientWidth + 1), `the bar at ${width}`).toBe(true);
    }
    await audit(page, `Library ${width}`);
  }
  await ctx.close();
});
