/* axe-core on the news email choice (2026-12-17, lib/marketing.js): the sign-in step's unticked box and You → Plan & account's
   switch, on the flags bundle (e2e/lib/serve.mjs startFlagsServer), light and dark, in every style. The box and the switch are
   checked at 44px. 0 violations. */
import { test, expect } from "@playwright/test";
import { register, emailSignIn } from "./lib/onboard.mjs";
import { gotoYou, setStyle } from "./lib/nav.mjs";
import { mockApi, newApiState } from "./lib/api.mjs";
import { startFlagsServer } from "./lib/serve.mjs";
import { audit, targets, STYLES } from "./lib/axeAudit.mjs";

let srv;
test.beforeAll(async () => { test.setTimeout(240_000); srv = await startFlagsServer(); });
test.afterAll(async () => { await srv?.stop(); });

for (const scheme of ["light", "dark"]) {
  test(`news email box at sign-in and the Plan & account switch, every style, ${scheme}`, async ({ browser }) => {
    test.setTimeout(240_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await mockApi(page, newApiState());
    await page.goto(`${srv.url}/`);
    await page.getByRole("button", { name: "Get started" }).click();
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
    await audit(page, `Create your account with the news box, ${scheme}`);
    await targets(page, ".signin-news [role=checkbox], .signin-list .signinbtn", `sign-in ${scheme}`);
    await page.getByRole("checkbox", { name: "Email me news from Solia Health" }).click();
    await audit(page, `Create your account, news box ticked, ${scheme}`);
    await emailSignIn(page);
    await register(page, { stage: "My Cycle", pcos: "no", signin: null, resume: true });
    for (const style of STYLES) {
      await setStyle(page, style);
      await gotoYou(page, "Plan & account");
      await expect(page.locator("#you-signin [role=switch]")).toBeVisible();
      await audit(page, `Plan & account with the news switch, ${style} ${scheme}`);
      await targets(page, "#you-signin [role=switch]", `news switch ${style} ${scheme}`);
    }
    await ctx.close();
  });
}
