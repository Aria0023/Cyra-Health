/* axe-core on the care roadmap and the appointment options (2026-12-21, lib/schedule.js), light and dark: a card open
   with the schedule form, a scheduled card with the calendar option, a skipped and a done card, and Home →
   Appointments with an entry's options open. 0 violations; every new control is at least 44px tall. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
import { gotoTab, openHomeMore } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const audit = async (page, name) => {
  await settled(page);
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(bad, `${name}: axe violations`).toEqual([]);
};
const iso = (plusDays) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + plusDays); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const card = (page, name) => page.locator(".plancard", { hasText: name });

for (const scheme of ["light", "dark"]) {
  test(`care roadmap actions, ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "Pregnant", dueDate: iso(70) });
    await gotoTab(page, "Patterns");
    const tdap = card(page, "Tdap vaccine");
    await tdap.getByRole("button", { name: "Schedule" }).click();
    await audit(page, `Roadmap, schedule form open ${scheme}`);
    for (const b of await tdap.locator(".planact button, .planact .plancheck, .planact input.inp, .plancard .disclosure").all()) {
      if (await b.isVisible()) expect((await b.boundingBox()).height, await b.textContent()).toBeGreaterThanOrEqual(44);
    }
    await tdap.getByLabel("Day", { exact: true }).fill(iso(5));
    await tdap.getByRole("button", { name: "Save" }).click();
    await audit(page, `Roadmap, scheduled with the calendar option ${scheme}`);
    const scan = card(page, "Anatomy scan");
    await scan.getByRole("button", { name: "Details and what you can do" }).click();
    await audit(page, `Roadmap, a not-marked card open ${scheme}`);
    await scan.getByRole("button", { name: "Skip, not for me" }).click();
    await audit(page, `Roadmap, skipped ${scheme}`);
    const fol = card(page, "Folate + vaccines");
    await fol.getByRole("button", { name: "Details and what you can do" }).click();
    await fol.getByRole("button", { name: "Mark done" }).click();
    await fol.getByRole("button", { name: "Save" }).click();
    await audit(page, `Roadmap, done with where to get it ${scheme}`);
    await gotoTab(page, "Home");
    await openHomeMore(page);
    await page.getByRole("button", { name: /^Appointments/ }).click();
    await page.locator("#home-appts .apptitem").first().getByRole("button", { name: /^Options for/ }).click();
    await audit(page, `Home appointments, options open ${scheme}`);
    await ctx.close();
  });
}
