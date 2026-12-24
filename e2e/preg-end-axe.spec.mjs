/* axe-core on "My pregnancy has ended" (spec §3.5q): the row, the sheet's three steps opened up, and Home afterwards, in
   the nine styles, light and dark. 0 violations. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoYou, setStyle } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";
import { STYLES } from "./lib/axeAudit.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const audit = async (page, name) => {
  await settled(page);
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(bad, `${name}: axe violations`).toEqual([]);
};
const iso = (plusDays) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + plusDays); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

for (const scheme of ["light", "dark"]) {
  test(`my pregnancy has ended in nine styles, ${scheme}`, async ({ browser }) => {
    test.setTimeout(300000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "Pregnant", dueDate: iso(123) });
    const sheet = page.locator("#pregend-sheet"), open = () => page.locator("#you-pregend").getByRole("button").click();
    for (const style of STYLES) {
      await setStyle(page, style);
      await gotoYou(page, "Your profile");
      await audit(page, `row, ${style} ${scheme}`);
      await open();
      await audit(page, `confirm, ${style} ${scheme}`);
      const small = await sheet.locator("button, a, input").evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.textContent));
      expect(small).toEqual([]);
      await sheet.getByRole("button", { name: "Turn off pregnancy tracking" }).click();
      for (const name of ["When to get medical help", "Someone to talk to", "If you have had a loss"]) await sheet.getByRole("button", { name }).click();
      await audit(page, `next, ${style} ${scheme}`);
      const small2 = await sheet.locator("button, a").evaluateAll((els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent));
      expect(small2).toEqual([]);
      await sheet.getByRole("button", { name: /^Not now/ }).click();
      await gotoTab(page, "Home");
      await audit(page, `Home, ${style} ${scheme}`);
      await gotoYou(page, "Your profile"); await open();
      await sheet.getByRole("button", { name: "What you logged in pregnancy" }).click();
      await audit(page, `after, ${style} ${scheme}`);
      await sheet.getByRole("button", { name: /^Undo/ }).click();
    }
    await ctx.close();
  });
}
