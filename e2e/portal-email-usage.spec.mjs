/* The portal's Email list and Usage pages (docs/plans/email-list-usage.md) against a real development backend
   (e2e/lib/portal.mjs; development mounts both modules). Email list: an app opt-in and a confirmed website sign-up show,
   a pending one is labelled, the plain warnings are there, the CSV holds subscribed addresses only with formula cells
   escaped and a working unsubscribe page, Delete asks first. Usage: 9 devices show as "fewer than 10" in the page, the
   API and the CSV, 10 shows as 10. Both owner only (a partner gets no link, Products instead, and 403; nobody 401).
   A server that doesn't mount them says the feature is turned off. */
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { startBackend, portalSignIn, portalToken, OWNER } from "./lib/portal.mjs";

const nav = (page, name) => page.getByRole("navigation", { name: "Portal" }).getByRole("link", { name, exact: true }).click();
const json = (url, method, body, token) => fetch(url, { method, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
const DAILY = { v: 1, platform: "ios", version: "BUILD 2026.10.07-D", plan: "free", areas: ["home", "privacy"] };

async function appSession(be, email) {
  await json(`${be.url}/api/accounts/email/start`, "POST", { email });
  await expect.poll(() => be.codeFor(email)).not.toBeNull();
  return (await json(`${be.url}/api/accounts/email/verify`, "POST", { email, code: be.codeFor(email) })).json();
}
async function websiteSignUp(be, email, { confirm = true } = {}) {
  const r = await fetch(`${be.url}/api/marketing/subscribe`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ email, company: "" }).toString() });
  expect(r.status).toBe(200);
  const re = new RegExp(`"Confirm: news from Solia Health" for ${email.replace(/[.@+=]/g, "\\$&")}: (\\S+)`);
  await expect.poll(() => re.exec(be.log())?.[1] || null).not.toBeNull();
  if (!confirm) return;
  // the link (what a mail scanner opens) only shows a Confirm button; the POST confirms
  const link = new URL(re.exec(be.log())[1]);
  const g = await fetch(link);
  expect(g.status).toBe(200);
  expect(await g.text()).toContain('<button type="submit" class="btn primary">Confirm</button>');
  const p = await fetch(`${be.url}/api/marketing/confirm`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ i: link.searchParams.get("i"), t: link.searchParams.get("t") }).toString() });
  expect(p.status).toBe(200);
  expect(await p.text()).toContain("You&#39;re on the list");
}
async function partnerPage(browser, be, owner) {
  await json(`${be.url}/api/shop/invites`, "POST", { email: "pat@oura.example", brandIds: ["oura"] }, owner);
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await portalSignIn(page, be, "pat@oura.example", "Products");
  return { ctx, page, token: await portalToken(page) };
}

test.describe("with both modules (development)", () => {
  let be;
  test.beforeAll(async () => { be = await startBackend(); });
  test.afterAll(async () => { await be?.stop(); });

  test("Email list: opt-ins, warnings, CSV of subscribed addresses, unsubscribe page, delete; owner only", async ({ page, browser }) => {
    const maya = await appSession(be, "maya@clinic.example");
    expect((await json(`${be.url}/api/marketing/me`, "PUT", { subscribed: true }, maya.token)).status).toBe(200);
    await websiteSignUp(be, "=sum@clinic.example");
    await websiteSignUp(be, "waiting@clinic.example", { confirm: false });

    await portalSignIn(page, be, OWNER, "Overview");
    await nav(page, "Email list");
    await expect(page.getByRole("heading", { level: 1, name: "Email list" })).toBeFocused();
    await expect(page.getByRole("navigation", { name: "Portal" }).getByRole("link", { name: "Email list" })).toHaveAttribute("aria-current", "page");
    for (const [id, n] of [["el-subscribed", "2"], ["el-pending", "1"], ["el-app", "1"], ["el-website", "2"]]) await expect(page.locator(`[data-stat="${id}"] b`)).toHaveText(n);
    const warn = page.locator("[data-warnings]");
    for (const s of ["Everyone here opted in", "Export again right before each send", "Delete old exports", "unsubscribe link from the export and your postal address"]) await expect(warn).toContainText(s);
    const rows = page.locator("[data-address]");
    await expect(rows).toHaveCount(3);
    await expect(page.locator('[data-address][data-status="pending"]')).toContainText("waiting@clinic.example");
    await expect(page.locator('[data-address][data-status="pending"]')).toContainText("Waiting for confirmation");
    expect(await page.locator("main").innerText()).not.toContain(maya.account.id);
    await page.getByRole("group", { name: "Status" }).getByRole("button", { name: "Waiting" }).click();
    await expect(rows).toHaveCount(1);
    await page.getByRole("group", { name: "Status" }).getByRole("button", { name: "All" }).click();
    await expect(rows).toHaveCount(3);

    // the CSV: subscribed addresses only, a formula-looking address escaped, an unsubscribe link each
    const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export subscribed addresses (CSV)" }).click()]);
    expect(dl.suggestedFilename()).toBe("solia-email-list.csv");
    const csv = fs.readFileSync(await dl.path(), "utf8").trim().split(/\r\n/);
    expect(csv[0]).toBe("email,source,subscribed_at,unsubscribe_url");
    expect(csv).toHaveLength(3);
    expect(csv.some((l) => l.startsWith("'=sum@clinic.example,website,"))).toBe(true);
    expect(csv.some((l) => l.includes("waiting@"))).toBe(false);

    // delete asks first
    let asked = "";
    page.once("dialog", (d) => { asked = d.message(); d.dismiss(); });
    await page.getByRole("button", { name: "Delete waiting@clinic.example" }).click();
    expect(asked).toContain("Delete waiting@clinic.example from Solia Health's email list?");
    expect(asked).not.toContain("Nothing about it is kept");
    await expect(rows).toHaveCount(3);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Delete waiting@clinic.example" }).click();
    await expect(page.locator(".msgbox")).toContainText("Deleted waiting@clinic.example.");
    await expect(rows).toHaveCount(2);

    // the unsubscribe page from the export: one button, and the address is gone
    const unsub = csv.find((l) => l.startsWith("'=sum")).split(",").at(-1);
    const u = await browser.newContext();
    const up = await u.newPage();
    await up.goto(unsub);
    await expect(up.getByRole("heading", { level: 1, name: "Unsubscribe" })).toBeVisible();
    await up.getByRole("button", { name: "Unsubscribe" }).click();
    await expect(up.getByRole("heading", { level: 1, name: "You're off the list" })).toBeVisible();
    await u.close();
    await page.reload();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("maya@clinic.example");

    // owner only
    const owner = await portalToken(page);
    const partner = await partnerPage(browser, be, owner);
    await expect(partner.page.getByRole("navigation", { name: "Portal" }).getByRole("link", { name: "Email list" })).toHaveCount(0);
    await partner.page.goto(`${be.url}/portal/#/email-list`);
    await expect(partner.page.getByRole("heading", { level: 1, name: "Products" })).toBeVisible();
    for (const p of ["/api/marketing/list", "/api/marketing/list.csv"]) {
      expect((await json(`${be.url}${p}`, "GET", undefined, partner.token)).status, p).toBe(403);
      expect((await fetch(`${be.url}${p}`)).status, p).toBe(401);
    }
    await partner.ctx.close();
  });

  test("Usage: masked by the server; 9 is \"fewer than 10\", 10 is 10; CSV; owner only", async ({ page, browser }) => {
    for (let i = 0; i < 9; i++) expect((await json(`${be.url}/api/usage/daily`, "POST", DAILY)).status).toBe(204);
    await portalSignIn(page, be, OWNER, "Overview");
    await nav(page, "Usage");
    await expect(page.getByRole("heading", { level: 1, name: "Usage" })).toBeFocused();
    await expect(page.locator('[data-stat="usage-devices"] b')).toHaveText("fewer than 10");
    await expect(page.locator('[data-value="ios"] td')).toHaveText("fewer than 10");
    await expect(page.locator("figure.chart")).toHaveCount(0);
    const owner = await portalToken(page);
    const raw = await (await json(`${be.url}/api/usage/totals?days=30`, "GET", undefined, owner)).text();
    expect(raw).not.toMatch(/"n":[1-9][,}]/);
    expect((await json(`${be.url}/api/usage/daily`, "POST", DAILY)).status).toBe(204);
    await page.getByRole("group", { name: "Period" }).getByRole("button", { name: "Last 7 days" }).click();
    await expect(page.locator('[data-stat="usage-devices"] b')).toHaveText("10");
    await expect(page.locator('[data-value="ios"] td')).toHaveText("10");
    await expect(page.locator('[data-value="home"] td')).toHaveText("10");
    await expect(page.locator('[data-value="android"] td')).toHaveText("fewer than 10");
    await expect(page.locator("figure.chart svg")).toHaveAttribute("aria-label", /Home 10/);
    await expect(page.locator("main")).toContainText('Any number under 10 shows as "fewer than 10"');
    await expect(page.locator("main")).toContainText("every other number is rounded to the nearest 5");
    await expect(page.locator("main")).toContainText("opened on the last earlier day it used the app");
    const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export CSV" }).click()]);
    expect(dl.suggestedFilename()).toBe("solia-usage-7d.csv");
    const csv = fs.readFileSync(await dl.path(), "utf8").trim().split(/\r\n/);
    expect(csv[0]).toBe("section,key,count");
    expect(csv).toContain("platform,ios,10");
    expect(csv).toContain("platform,android,fewer than 10");
    // one Android device more: 11 in all, iPhone 10, Android 1. "10" for the total and for iPhone would give Android away
    // (11 - 10), so iPhone and the total are held back as "hidden", and Android stays "fewer than 10"
    // (the daily route allows 10 a minute per client: wait for the next minute)
    test.setTimeout(180_000);
    await expect.poll(async () => (await json(`${be.url}/api/usage/daily`, "POST", { ...DAILY, platform: "android" })).status, { timeout: 90_000, intervals: [10_000] }).toBe(204);
    await page.reload();
    await page.getByRole("group", { name: "Period" }).getByRole("button", { name: "Last 7 days" }).click();
    await expect(page.locator('[data-value="android"] td')).toHaveText("fewer than 10");
    await expect(page.locator('[data-value="ios"] td')).toHaveText("hidden");
    await expect(page.locator('[data-stat="usage-devices"] b')).toHaveText("hidden");
    const t11 = await (await json(`${be.url}/api/usage/totals?days=7`, "GET", undefined, owner)).json();
    expect([t11.devices, ...t11.series, ...Object.values(t11.dims).flat()].every((c) => c.n === null || (c.n >= 10 && c.n % 5 === 0))).toBe(true);
    const partner = await partnerPage(browser, be, owner);
    await expect(partner.page.getByRole("navigation", { name: "Portal" }).getByRole("link", { name: "Usage" })).toHaveCount(0);
    expect((await json(`${be.url}/api/usage/totals`, "GET", undefined, partner.token)).status).toBe(403);
    expect((await fetch(`${be.url}/api/usage/totals`)).status).toBe(401);
    await partner.ctx.close();
    expect(be.log()).not.toMatch(/BUILD 2026\.10\.07-D|"areas"/);
  });
});

test("a server that doesn't mount them: both pages say the feature is turned off", async ({ page }) => {
  const be = await startBackend({ env: { CYRA_CONFIG: "config/app.json" } });
  try {
    await portalSignIn(page, be, OWNER, "Overview");
    await nav(page, "Email list");
    await expect(page.locator("[data-off]")).toContainText("The email list is turned off on this server");
    await nav(page, "Usage");
    await expect(page.locator("[data-off]")).toContainText("Usage counts are turned off on this server");
  } finally { await be.stop(); }
});
