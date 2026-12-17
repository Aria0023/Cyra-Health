/* axe-core on the portal's Email list and Usage pages (docs/plans/email-list-usage.md), light and dark, phone and wide,
   against a real development backend (e2e/lib/portal.mjs): both pages empty, with data (a pending and a subscribed
   address, a long one; usage totals above and below 10 with the chart and the day table open), an error message, the
   website sign-up, confirm and unsubscribe pages the server writes, and both pages on a server that doesn't mount them. Every
   target is checked at 44px. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { startBackend, portalSignIn, OWNER } from "./lib/portal.mjs";
import { settled } from "./lib/settle.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const audit = async (page, name, { rules = [] } = {}) => {
  await settled(page);
  const r = await new AxeBuilder({ page }).withTags(TAGS).disableRules(rules).analyze();
  const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(bad, `${name}: axe violations`).toEqual([]);
  const small = await page.evaluate(() => [...document.querySelectorAll("main button, main a.btn, main select, main input:not([type=checkbox]):not([type=hidden]):not([tabindex='-1']), main textarea, main summary, #nav a, .who button")]
    .filter((el) => el.offsetParent !== null).map((el) => { const r = el.getBoundingClientRect(); return { t: el.textContent.trim().slice(0, 30) || el.id, h: r.height }; }).filter((x) => x.h < 44));
  expect(small, `${name}: targets under 44px`).toEqual([]);
};
const nav = (page, name) => page.getByRole("navigation", { name: "Portal" }).getByRole("link", { name, exact: true }).click();
const json = (url, method, body, token) => fetch(url, { method, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
const signUp = (be, email) => fetch(`${be.url}/api/marketing/subscribe`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ email }).toString() });
const DAILY = { v: 1, platform: "web", version: "BUILD 2026.10.07-D", plan: "pro", areas: ["home", "you", "privacy"] };

for (const scheme of ["light", "dark"]) {
  test(`portal Email list and Usage, ${scheme}`, async ({ browser }) => {
    const be = await startBackend();
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    try {
      await portalSignIn(page, be, OWNER, "Overview");
      // empty
      await nav(page, "Email list");
      await expect(page.locator("[data-empty]")).toHaveText("Nobody has signed up yet.");
      await audit(page, `email list, empty ${scheme}`);
      await nav(page, "Usage");
      await expect(page.locator('[data-stat="usage-devices"] b')).toHaveText("fewer than 10");
      await audit(page, `usage, empty ${scheme}`);
      // with data
      const email = "maya@clinic.example";
      await json(`${be.url}/api/accounts/email/start`, "POST", { email });
      await expect.poll(() => be.codeFor(email)).not.toBeNull();
      const s = await (await json(`${be.url}/api/accounts/email/verify`, "POST", { email, code: be.codeFor(email) })).json();
      await json(`${be.url}/api/marketing/me`, "PUT", { subscribed: true }, s.token);
      await signUp(be, `a-very-long-address-${"x".repeat(40)}@a-very-long-clinic-domain-name-without-any-breaks.example`);
      for (let i = 0; i < 10; i++) await json(`${be.url}/api/usage/daily`, "POST", i < 3 ? { ...DAILY, plan: "free", areas: ["home"] } : DAILY);
      await nav(page, "Email list");
      await expect(page.locator("[data-address]")).toHaveCount(2);
      await audit(page, `email list with addresses ${scheme}`);
      page.once("dialog", (d) => d.accept());
      await page.getByRole("button", { name: `Delete ${email}` }).click();
      await expect(page.locator(".msgbox")).toContainText(`Deleted ${email}.`);
      await audit(page, `email list after a delete ${scheme}`);
      await page.setViewportSize({ width: 1200, height: 900 });
      await audit(page, `email list, wide ${scheme}`);
      await page.setViewportSize({ width: 390, height: 844 });
      await nav(page, "Usage");
      await expect(page.locator('[data-stat="usage-devices"] b')).toHaveText("10");
      await expect(page.locator("figure.chart")).toBeVisible();
      await page.locator("details.guide summary").click();
      await audit(page, `usage with totals ${scheme}`);
      await page.setViewportSize({ width: 1200, height: 900 });
      await audit(page, `usage, wide ${scheme}`);
      await page.setViewportSize({ width: 390, height: 844 });
      // an error message (role=alert) on the Email list: the address was deleted in another tab
      await nav(page, "Email list");
      const id = await page.locator("[data-address]").first().getAttribute("data-address");
      const owner = await page.evaluate(() => JSON.parse(sessionStorage.getItem("solia.portal")).token);
      expect((await json(`${be.url}/api/marketing/${id}`, "DELETE", undefined, owner)).status).toBe(204);
      page.once("dialog", (d) => d.accept());
      await page.locator("[data-address] button").first().click();
      await expect(page.getByRole("alert")).toContainText("isn't on the list any more");
      await audit(page, `email list with an error ${scheme}`);
      // the pages the server writes for the website and the email links
      const sp = await ctx.newPage();
      const resp = await sp.request.post(`${be.url}/api/marketing/subscribe`, { form: { email: "lea@clinic.example" } });
      expect(resp.status()).toBe(200);
      await expect.poll(() => /for lea@clinic\.example: (\S+)/.exec(be.log())?.[1] || null).not.toBeNull();
      await sp.goto(/for lea@clinic\.example: (\S+)/.exec(be.log())[1]);
      // the link only shows a Confirm button (mail scanners open links); pressing it confirms
      await expect(sp.getByRole("heading", { level: 1, name: "Confirm news from Solia Health" })).toBeVisible();
      await audit(sp, `confirm page ${scheme}`);
      await sp.getByRole("button", { name: "Confirm" }).click();
      await expect(sp.getByRole("heading", { level: 1, name: "You're on the list" })).toBeVisible();
      await audit(sp, `confirmed page ${scheme}`);
      await sp.close();
    } finally { await ctx.close(); await be.stop(); }
  });

  test(`portal Email list and Usage turned off, and the unsubscribe page, ${scheme}`, async ({ browser }) => {
    const be = await startBackend({ env: { CYRA_CONFIG: "config/app.json" } });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    try {
      await portalSignIn(page, be, OWNER, "Overview");
      await nav(page, "Email list");
      await expect(page.locator("[data-off]")).toBeVisible();
      await audit(page, `email list turned off ${scheme}`);
      await nav(page, "Usage");
      await expect(page.locator("[data-off]")).toBeVisible();
      await audit(page, `usage turned off ${scheme}`);
    } finally { await ctx.close(); await be.stop(); }
    // the unsubscribe page (development server, both modules)
    const be2 = await startBackend();
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const p2 = await ctx2.newPage();
    try {
      await signUp(be2, "lea@clinic.example");
      await expect.poll(() => /for lea@clinic\.example: (\S+)/.exec(be2.log())?.[1] || null).not.toBeNull();
      const confirm = new URL(/for lea@clinic\.example: (\S+)/.exec(be2.log())[1]);
      await p2.goto(confirm.href);
      await p2.getByRole("button", { name: "Confirm" }).click();
      await expect(p2.getByRole("heading", { level: 1, name: "You're on the list" })).toBeVisible();
      await portalSignIn(p2, be2, OWNER, "Overview");
      const owner = await p2.evaluate(() => JSON.parse(sessionStorage.getItem("solia.portal")).token);
      const csv = await (await json(`${be2.url}/api/marketing/list.csv`, "GET", undefined, owner)).text();
      await p2.goto(csv.trim().split(/\r\n/)[1].split(",").at(-1));
      await expect(p2.getByRole("heading", { level: 1, name: "Unsubscribe" })).toBeVisible();
      await audit(p2, `unsubscribe page ${scheme}`);
      await p2.getByRole("button", { name: "Unsubscribe" }).click();
      await expect(p2.getByRole("heading", { level: 1, name: "You're off the list" })).toBeVisible();
      await audit(p2, `unsubscribed page ${scheme}`);
      await p2.setViewportSize({ width: 1200, height: 900 });
      await audit(p2, `unsubscribed page, wide ${scheme}`);
    } finally { await ctx2.close(); await be2.stop(); }
  });
}
