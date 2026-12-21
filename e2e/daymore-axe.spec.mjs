/* axe-core on "More about today" (components/DayMore.jsx) and the "Your symptoms" search (components/SymptomSheet.jsx),
   light and dark, Aura (default) and Soft. Targets are checked at 44px. 0 violations. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab, setStyle } from "./lib/nav.mjs";
import { audit, targets } from "./lib/axeAudit.mjs";

for (const scheme of ["light", "dark"]) {
  test(`More about today and the symptom search, ${scheme}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "My Cycle", pcos: "no" });
    for (const style of ["Aura", "Soft"]) {
      await setStyle(page, style);
      await gotoTab(page, "Body");
      const toggle = page.locator('button[aria-controls="daymore"]');
      if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
      const panel = page.locator("#daymore");
      await panel.getByRole("button", { name: "Withdrawal", exact: true }).click();
      await panel.getByRole("button", { name: "Fever", exact: true }).click();
      await audit(page, `panel ${style} ${scheme}`);
      await targets(page, "#daymore :is(button, input)", `panel ${style} ${scheme}`);
      await panel.getByRole("button", { name: "Withdrawal", exact: true }).click();
      await panel.getByRole("button", { name: "Fever", exact: true }).click();
      const detail = page.getByRole("button", { name: "more detail" });
      if (await detail.count()) await detail.click();
      await page.getByRole("button", { name: "Edit symptoms" }).click();
      await page.locator("#sym-sheet").getByLabel("Search symptoms").fill("pain");
      await audit(page, `search ${style} ${scheme}`);
      await targets(page, "#sym-sheet :is(button, input)", `search ${style} ${scheme}`);
      await page.locator("#sym-sheet").getByRole("button", { name: "Done", exact: true }).click();
    }
    await ctx.close();
    expect(true).toBe(true);
  });
}
