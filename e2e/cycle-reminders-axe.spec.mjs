/* axe-core on the cycle reminders (components/CycleReminders.jsx; spec §3.5o), 0 violations: the settings in You → Devices &
   reminders with all three on, and the Home note, in all nine styles, light and dark. Switches and the Home button at 44px. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
import { gotoYou, gotoTab, setStyle } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";
import { STYLES, targets } from "./lib/axeAudit.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const audit = async (page, name, include) => {
  await settled(page);
  const r = await new AxeBuilder({ page }).withTags(TAGS).include(include).analyze();
  const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(bad, `${name}: axe violations`).toEqual([]);
};
const openRem = async (page) => {
  await gotoYou(page, "Devices & reminders");
  const d = page.locator("#you-checkins").getByRole("button", { name: "Cycle reminders" });
  if ((await d.getAttribute("aria-expanded")) !== "true") await d.click();
  return page.locator("#cycle-reminders");
};

for (const scheme of ["light", "dark"]) {
  test(`Cycle reminders in nine styles, ${scheme}`, async ({ browser }, info) => {
    test.setTimeout(300_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "My Cycle", pcos: "no" });
    await gotoYou(page, "Your profile");
    const about = page.locator("#you-about");
    await about.getByRole("button", { name: "Your answers" }).click();
    await about.getByRole("button", { name: "Reproductive history" }).click();
    await about.getByRole("button", { name: "Pill", exact: true }).click();
    let box = await openRem(page);
    for (const n of ["Period coming", "Fertile window", "Daily pill"]) await box.getByRole("button", { name: n }).click();
    await box.locator("#cr-pill-time").fill("00:00");
    for (const style of STYLES) {
      await setStyle(page, style);
      box = await openRem(page);
      await expect(box.getByRole("button", { name: "Daily pill" })).toHaveAttribute("aria-pressed", "true");
      await audit(page, `Cycle reminder settings ${style} ${scheme}`, "#you-checkins");
      await targets(page, "#cycle-reminders button, #cycle-reminders select, #cycle-reminders input", `Cycle reminder settings ${style} ${scheme}`);
      if (style === "Aura") await page.locator("#you-checkins").screenshot({ path: info.outputPath(`remind-settings-${scheme}.png`) });
      await gotoTab(page, "Home");
      await expect(page.locator("#home-reminders li[data-kind=pill]")).toBeVisible();
      await audit(page, `Home reminder note ${style} ${scheme}`, "#home-reminders");
      await targets(page, "#home-reminders button", `Home reminder note ${style} ${scheme}`);
      if (style === "Aura") { await page.locator("#home-reminders").scrollIntoViewIfNeeded(); await page.screenshot({ path: info.outputPath(`remind-home-${scheme}.png`) }); await page.locator("#home-reminders").screenshot({ path: info.outputPath(`remind-home-card-${scheme}.png`) }); }
    }
    await ctx.close();
  });
}
