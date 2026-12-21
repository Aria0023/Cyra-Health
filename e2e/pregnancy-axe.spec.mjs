/* axe-core on the pregnancy screens changed 2026-12-21, light and dark: Body with no due date, Body with a due date
   (week note open, a timed count running and one finished), and the due-date helper in About you. 0 violations. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
import { gotoTab } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const audit = async (page, name) => {
  await settled(page);
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(bad, `${name}: axe violations`).toEqual([]);
};
const iso = (plusDays) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + plusDays); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

for (const scheme of ["light", "dark"]) {
  test(`pregnancy: no due date, then the due-date helper, ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "Pregnant" });
    await audit(page, `Home without a due date ${scheme}`);
    await gotoTab(page, "Body");
    await audit(page, `Body without a due date ${scheme}`);
    await page.getByRole("button", { name: "Add my due date" }).click();
  // "Add my due date" opens "Your answers" and "Your pregnancy" and puts the cursor in the field
  await expect(page.getByLabel("When is your baby due? (optional)")).toBeFocused();
    await page.getByRole("button", { name: "Work it out from my last period" }).click();
    await page.getByLabel("First day of your last period").fill(iso(-157));
    await audit(page, `About you, due date from last period ${scheme}`);
    await ctx.close();
  });
  test(`pregnancy: week note and timed count, ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "Pregnant", dueDate: iso(123) });
    await gotoTab(page, "Body");
    await page.locator(".readcard").getByText("About this note").click();
    const card = page.locator(".kickcard");
    await card.getByRole("button", { name: "Time 10 movements" }).click();
    await card.getByRole("button", { name: /Kick!/ }).click();
    await audit(page, `Body, week note open and a count running ${scheme}`);
    await card.getByRole("button", { name: "Stop timing" }).click();
    await audit(page, `Body, a finished count ${scheme}`);
    await gotoTab(page, "Patterns");
    await audit(page, `Roadmap ${scheme}`);
    await ctx.close();
  });
}
