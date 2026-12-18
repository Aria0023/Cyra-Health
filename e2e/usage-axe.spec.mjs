/* axe-core on "Share anonymous usage counts" (2026-12-17, lib/usage.js): the You → Privacy & your data card, its "What usage
   counts send" sheet and the dashboard row, on the flags bundle (e2e/lib/serve.mjs startFlagsServer), light and dark, in
   every style. Its switch, link and the sheet's buttons are checked at 44px. 0 violations. */
import { test } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoYou, setStyle } from "./lib/nav.mjs";
import { mockApi, newApiState } from "./lib/api.mjs";
import { startFlagsServer } from "./lib/serve.mjs";
import { audit, targets, STYLES } from "./lib/axeAudit.mjs";

let srv;
test.beforeAll(async () => { test.setTimeout(240_000); srv = await startFlagsServer(); });
test.afterAll(async () => { await srv?.stop(); });

for (const scheme of ["light", "dark"]) {
  test(`usage counts card and preview sheet, every style, ${scheme}`, async ({ browser }) => {
    test.setTimeout(240_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await mockApi(page, newApiState());
    await register(page, { url: srv.url, stage: "My Cycle", pcos: "no", signin: "email" });
    for (const style of STYLES) {
      await setStyle(page, style);
      await gotoYou(page, "Privacy & your data");
      await page.locator("#you-usage").scrollIntoViewIfNeeded();
      await audit(page, `Privacy & your data with usage counts, ${style} ${scheme}`);
      await targets(page, "#you-usage [role=switch], #you-usage .usage-look", `usage card ${style} ${scheme}`);
      if (style === "Soft" || style === "Aura") {
        await page.locator("#you-usage").getByRole("switch", { name: "Share anonymous usage counts" }).click();
        const sheet = page.getByRole("dialog", { name: "What usage counts send" });
        await sheet.waitFor();
        await audit(page, `usage preview sheet, ${style} ${scheme}`);
        await targets(page, "#usage-preview .aisend-acts button", `usage sheet ${style} ${scheme}`);
        await sheet.getByRole("button", { name: "Not now" }).click();
      }
    }
    await ctx.close();
  });
}
