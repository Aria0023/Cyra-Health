/* News emails (2026-12-17, docs/plans/email-list-usage.md Feature 1, lib/marketing.js), on the flags bundle (the shipping
   defaults plus usage and marketing, e2e/lib/serve.mjs startFlagsServer) against the mock backend:
   - "Create your account" shows an UNTICKED "Email me news from Solia Health" with one plain sentence; Apple stays first;
   - left unticked, signing in sends nothing to /api/marketing, and the request list is the default one;
   - ticked, the email sign-in is followed by exactly one PUT /api/marketing/me {"subscribed":true} with her sign-in;
     ticked before a Google redirect, the choice survives the page change (this tab's sessionStorage) and is applied once;
     ticked with Facebook (no email) nothing is sent;
   - ticked before a redirect whose exchange FAILS (or that she abandons): a later sign-in with the box unticked sends
     nothing, and the kept flag is gone (it is read only on the redirect's own return);
   - You → Plan & account reads her choice (one GET with her sign-in) and the switch round-trips with PUTs. */
import { test, expect } from "@playwright/test";
import { register, emailSignIn } from "./lib/onboard.mjs";
import { gotoYou } from "./lib/nav.mjs";
import { mockApi, newApiState, TOKEN } from "./lib/api.mjs";
import { startFlagsServer } from "./lib/serve.mjs";

const news = (state) => state.sent.filter((r) => r.path.startsWith("/api/marketing"));
let srv;
test.beforeAll(async () => { test.setTimeout(240_000); srv = await startFlagsServer(); });
test.afterAll(async () => { await srv?.stop(); });

const toSignIn = async (page) => {
  await page.goto(`${srv.url}/`);
  await page.getByRole("button", { name: "Get started" }).click();
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
};
const box = (page) => page.getByRole("checkbox", { name: "Email me news from Solia Health" });

test("unticked by default: signing in sends nothing to the news list; the switch reads and round-trips", async ({ page }) => {
  const state = newApiState();
  await mockApi(page, state);
  await toSignIn(page);
  await expect(page.locator(".signin-list .signinbtn")).toHaveText(["Continue with Apple", "Continue with Google", "Continue with Facebook", "Continue with email"]);
  await expect(box(page)).toHaveAttribute("aria-checked", "false");
  await expect(page.locator(".signin-news-d")).toHaveText("Optional. News and offers sent to your account email; unsubscribe any time. Never sold, and never shared for advertising. Your health log is never involved.");
  await expect(page.locator(".signin-sharedshort")).toContainText("whether you asked for news emails");
  await emailSignIn(page);
  await page.waitForTimeout(500);
  expect(news(state), "an unticked box sends nothing").toEqual([]);
  expect(state.sent.map((r) => r.path).filter((p) => p !== "/api/app-config")).toEqual(["/api/accounts/config", "/api/accounts/email/start", "/api/accounts/email/verify"]);
  expect(await page.evaluate(() => sessionStorage.getItem("solia.newsAsk"))).toBeNull();
  await register(page, { stage: "My Cycle", pcos: "no", signin: null, resume: true });
  expect(news(state)).toEqual([]);

  // You → Plan & account: one GET with her sign-in, then the switch
  await gotoYou(page, "Plan & account");
  const card = page.locator("#you-signin");
  await expect(card).toContainText("whether you asked for news emails");
  const sw = card.getByRole("switch", { name: "Email me news from Solia Health" });
  await expect(sw).toHaveAttribute("aria-checked", "false");
  expect(news(state).map((r) => [r.method, r.auth, r.body, r.cookie, r.search])).toEqual([["GET", `Bearer ${TOKEN}`, null, null, ""]]);
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await expect(page.locator(".toast")).toContainText("You'll get news from Solia Health at maya@example.com.");
  expect(state.news.subscribed).toBe(true);
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await expect(page.locator(".toast")).toContainText("You're off Solia Health's news list.");
  expect(state.news.subscribed).toBe(false);
  const puts = news(state).filter((r) => r.method === "PUT");
  expect(puts.map((r) => r.body)).toEqual([{ subscribed: true }, { subscribed: false }]);
  for (const r of puts) { expect(r.auth).toBe(`Bearer ${TOKEN}`); expect(r.cookie).toBeNull(); expect(r.referer).toBeNull(); }
  // the account's delete confirm names the list
  await card.getByRole("button", { name: "Delete account" }).click();
  await expect(card).toContainText("and your email on the news list, if you asked for news emails.");
});

test("ticked: exactly one PUT {subscribed:true} with her sign-in, right after the email sign-in", async ({ page }) => {
  const state = newApiState();
  await mockApi(page, state);
  await toSignIn(page);
  await box(page).click();
  await expect(box(page)).toHaveAttribute("aria-checked", "true");
  await page.waitForTimeout(300);
  expect(news(state), "ticking sends nothing").toEqual([]);
  await emailSignIn(page);
  await expect.poll(() => news(state).length).toBe(1);
  const r = news(state)[0];
  expect([r.method, r.path, r.auth, r.body, r.cookie, r.referer]).toEqual(["PUT", "/api/marketing/me", `Bearer ${TOKEN}`, { subscribed: true }, null, null]);
  await expect(page.locator(".toast")).toContainText("You'll get news from Solia Health at maya@example.com.");
  await register(page, { stage: "My Cycle", pcos: "no", signin: null, resume: true });
  await page.waitForTimeout(500);
  expect(news(state).length, "applied once").toBe(1);
  await gotoYou(page, "Plan & account");
  await expect(page.locator("#you-signin").getByRole("switch", { name: "Email me news from Solia Health" })).toHaveAttribute("aria-checked", "true");
});

test("ticked before a Google redirect: kept in this tab, applied once after the return; Facebook (no email) sends nothing", async ({ page }) => {
  const state = newApiState();
  await mockApi(page, state);
  await toSignIn(page);
  await box(page).click();
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page.getByRole("heading", { name: "Where are you right now?" })).toBeVisible(); // back from Google, signed in
  await expect.poll(() => news(state).length).toBe(1);
  expect(news(state)[0].body).toEqual({ subscribed: true });
  expect(news(state)[0].auth).toBe(`Bearer ${TOKEN}`);
  expect(await page.evaluate(() => sessionStorage.getItem("solia.newsAsk")), "read once, then forgotten").toBeNull();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.locator(".signin-done")).toContainText("Signed in as maya@google.example (Google).");
  await expect(box(page)).toHaveCount(0);

  const fb = newApiState();
  const page2 = await page.context().newPage();
  await mockApi(page2, fb);
  await page2.goto(`${srv.url}/`);
  await page2.evaluate(() => indexedDB.deleteDatabase("cyra"));
  await page2.goto(`${srv.url}/?fresh`);
  await page2.getByRole("button", { name: "Get started" }).click();
  await box(page2).click();
  await page2.getByRole("button", { name: "Continue with Facebook" }).click();
  await expect(page2.getByRole("heading", { name: "Where are you right now?" })).toBeVisible();
  await expect(page2.locator(".toast")).toContainText("Your sign-in didn't share an email address, so you weren't added to the news emails.");
  await page2.waitForTimeout(500);
  expect(news(fb), "no email: nothing is sent").toEqual([]);
  await register(page2, { stage: "My Cycle", pcos: "no", signin: null, resume: true });
  await gotoYou(page2, "Plan & account");
  await expect(page2.locator("#you-signin")).toContainText("Your sign-in didn't share an email address, so Solia Health has nowhere to send news.");
  await expect(page2.locator("#you-signin").getByRole("switch")).toHaveCount(0);
  expect(news(fb), "nothing is asked for an account without an email").toEqual([]);
});

test("a failed redirect sign-in leaves nothing behind: a later email sign-in with the box unticked sends nothing", async ({ page }) => {
  const state = newApiState();
  await mockApi(page, state);
  // the provider exchange fails once (last route wins)
  let failed = 0;
  await page.route("**/api/accounts/provider", (route) => { failed++; return route.fulfill({ status: 500, headers: { "access-control-allow-origin": "*", "content-type": "application/json" }, body: "{}" }); });
  await toSignIn(page);
  await box(page).click();
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect.poll(() => failed).toBe(1);
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("solia.newsAsk")), "the failed sign-in forgets the kept choice").toBeNull();
  await expect(box(page)).toHaveAttribute("aria-checked", "false");
  await emailSignIn(page);
  await page.waitForTimeout(800);
  expect(news(state), "unticked: nothing is sent").toEqual([]);

  // a stale flag from an abandoned redirect (Back from the provider) is dropped on any load that isn't the return
  const page2 = await page.context().newPage();
  const st2 = newApiState();
  await mockApi(page2, st2);
  await page2.goto(`${srv.url}/`);
  await page2.evaluate(() => { indexedDB.deleteDatabase("cyra"); sessionStorage.setItem("solia.newsAsk", "1"); });
  await page2.goto(`${srv.url}/?fresh`);
  await page2.getByRole("button", { name: "Get started" }).click();
  await expect(page2.getByRole("heading", { name: "Create your account" })).toBeVisible();
  expect(await page2.evaluate(() => sessionStorage.getItem("solia.newsAsk")), "forgotten on a load that isn't the return").toBeNull();
  await expect(box(page2)).toHaveAttribute("aria-checked", "false");
  await emailSignIn(page2);
  await page2.waitForTimeout(800);
  expect(news(st2), "unticked: nothing is sent").toEqual([]);
});
