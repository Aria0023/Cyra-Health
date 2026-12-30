/* Anonymous usage counts (2026-12-17, docs/plans/email-list-usage.md Feature 2, lib/usage.js), on the flags bundle (the
   shipping defaults plus usage and marketing, e2e/lib/serve.mjs startFlagsServer) against the mock backend:
   - off by default: nothing is noted or sent, on any day; the privacy dashboard lists the row as Off;
   - turning it on first shows exactly what would be sent (the switch stays off until "Turn on"; "Not now" keeps it off);
   - on a later day one POST /api/usage/daily goes out whose body is exactly the preview: only v, platform, version, plan
     and areas, with no authorization, cookie or referrer even though she is signed in, and no query;
   - a second launch the same day sends nothing; turned off, nothing more is sent, even when the app is closed the moment
     it says so (2026-12-30: the off is stored before the toast), and even with a second tab still showing On. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoYou } from "./lib/nav.mjs";
import { mockApi, newApiState } from "./lib/api.mjs";
import { startFlagsServer } from "./lib/serve.mjs";

const DAY = 24 * 3600000;
const START = new Date("2026-12-17T10:00:00");
const usage = (state) => state.sent.filter((r) => r.path.startsWith("/api/usage"));
let srv;
test.beforeAll(async () => { test.setTimeout(240_000); srv = await startFlagsServer(); });
test.afterAll(async () => { await srv?.stop(); });

/** The record as it is stored on the device right now, or undefined. */
const stored = (page) => page.evaluate(() => new Promise((res, rej) => { const r = indexedDB.open("cyra"); r.onerror = () => rej(r.error); r.onsuccess = () => { const g = r.result.transaction("state").objectStore("state").get("v1"); g.onsuccess = () => { r.result.close(); res(g.result); }; g.onerror = () => rej(g.error); }; }));
const usageOf = async (page) => { const r = await stored(page); return r && { on: r.usageOn ?? false, areas: r.usageDays?.areas ?? null }; };
const OFF = { on: false, areas: null };

/** Opens the app again n days after the start, once the record on the device says `saved`: the autosave's timer (400 ms)
    only starts an asynchronous write, so running the clock on is not enough. */
const openDay = async (page, n, saved) => {
  await page.clock.runFor(2000);
  await expect.poll(() => usageOf(page), "the record is stored before the app is opened again").toEqual(saved);
  await page.clock.setSystemTime(new Date(START.getTime() + n * DAY));
  await page.reload();
  await expect(page.locator(".navpill")).toBeVisible();
  await page.waitForTimeout(800);
};

test("usage counts: off by default; the preview first; the next day one bare POST that equals the preview; once a day; off stops it", async ({ page }) => {
  const state = newApiState();
  await page.clock.install({ time: START });
  await mockApi(page, state);
  await register(page, { url: srv.url, stage: "My Cycle", pcos: "no", signin: "email" });
  await gotoTab(page, "Body");
  await gotoTab(page, "Mind");
  await gotoYou(page, "Privacy & your data");
  const card = page.locator("#you-usage");
  const sw = card.getByRole("switch", { name: "Share anonymous usage counts" });
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await expect(page.locator("#flow-usage")).toHaveText("Anonymous usage counts");
  await expect(page.locator(".flowrow", { has: page.locator("#flow-usage") }).locator(".flowstate")).toHaveText("Off");

  // off: a later day sends nothing
  await openDay(page, 1, OFF);
  expect(usage(state), "off by default: nothing is sent").toEqual([]);
  const rec = await stored(page);
  expect(rec.usageOn ?? false).toBe(false);
  expect(rec.usageDays ?? null, "nothing is noted while off").toBeNull();

  // "See exactly what would be sent" and "Not now" leave it off
  await gotoYou(page, "Privacy & your data");
  await card.getByRole("switch", { name: "Share anonymous usage counts" }).click();
  const sheet = page.getByRole("dialog", { name: "What usage counts send" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Not now" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(card.getByRole("switch", { name: "Share anonymous usage counts" })).toHaveAttribute("aria-checked", "false");

  // turning it on: the preview first, built from the exact body
  await card.getByRole("switch", { name: "Share anonymous usage counts" }).click();
  await expect(sheet).toBeVisible();
  const preview = JSON.parse(await sheet.locator("pre.usage-json").textContent());
  expect(Object.keys(preview)).toEqual(["v", "platform", "version", "plan", "areas"]);
  expect(preview).toEqual({ v: 1, platform: "web", version: "BUILD 2026.10.07-D", plan: "free", areas: ["you", "privacy"] });
  await expect(sheet.locator(".aisend-row[data-key=areas] dd")).toHaveText("You, Privacy & your data");
  await expect(sheet).toContainText("no style, theme or language");
  await sheet.getByRole("button", { name: "Turn on" }).click();
  await expect(card.getByRole("switch", { name: "Share anonymous usage counts" })).toHaveAttribute("aria-checked", "true");
  await expect(page.locator(".toast")).toContainText("Anonymous usage counts are on.");
  await expect(page.locator(".flowrow", { has: page.locator("#flow-usage") }).locator(".flowstate")).toHaveText("On");
  await page.waitForTimeout(600);
  expect(usage(state), "turning it on sends nothing that day").toEqual([]);

  // the next day: exactly one message, exactly the preview, with nothing that could tie it to her
  await openDay(page, 2, { on: true, areas: ["you", "privacy"] });
  await expect.poll(() => usage(state).length).toBe(1);
  const r = usage(state)[0];
  expect(r.method).toBe("POST");
  expect(r.path).toBe("/api/usage/daily");
  expect(r.search).toBe("");
  expect(r.body, "the body is exactly what the preview showed").toEqual(preview);
  expect(r.auth, "no sign-in token, though she is signed in").toBeNull();
  expect(r.cookie).toBeNull();
  expect(r.referer, "no referrer").toBeNull();
  expect(r.headers.filter((h) => /^(authorization|cookie|referer|x-cyra|x-solia)/.test(h))).toEqual([]);
  const text = JSON.stringify(r.body);
  for (const bad of ["soft", "light", "dark", "en", "periods", "maya", "acct_", "2026-"]) expect(text.includes(`"${bad}`), bad).toBe(false);

  // the same day again: nothing more
  await page.reload();
  await expect(page.locator(".navpill")).toBeVisible();
  await page.waitForTimeout(1000);
  expect(usage(state).length, "at most one a day").toBe(1);

  // the preview now shows the next pending day only after it ends; turning off sends nothing more
  await gotoYou(page, "Privacy & your data");
  await page.locator("#you-usage").getByRole("switch", { name: "Share anonymous usage counts" }).click();
  await expect(page.locator(".toast")).toContainText("Anonymous usage counts are off. Nothing more will be sent.");
  expect(await usageOf(page), "the off is stored by the time the app says so").toEqual(OFF);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await openDay(page, 3, OFF);
  await openDay(page, 4, OFF);
  expect(usage(state).length, "off: nothing more").toBe(1);
});

test("usage counts: the look-only preview never turns it on, and the Shop and Devices aren't counted", async ({ page }) => {
  const state = newApiState();
  await page.clock.install({ time: START });
  await mockApi(page, state);
  await register(page, { url: srv.url, stage: "Pregnant", signin: "email" });
  await gotoYou(page, "Privacy & your data");
  const card = page.locator("#you-usage");
  await card.getByRole("button", { name: "See exactly what would be sent" }).click();
  const sheet = page.getByRole("dialog", { name: "What usage counts send" });
  await expect(sheet.getByRole("button", { name: "Turn on" })).toHaveCount(0);
  await sheet.getByRole("button", { name: "Close", exact: true }).last().click();
  await expect(card.getByRole("switch", { name: "Share anonymous usage counts" })).toHaveAttribute("aria-checked", "false");
  await card.getByRole("switch", { name: "Share anonymous usage counts" }).click();
  await page.getByRole("dialog", { name: "What usage counts send" }).getByRole("button", { name: "Turn on" }).click();
  await gotoYou(page, "Devices & reminders");
  await page.locator("header.mast").getByRole("button", { name: "Shop", exact: true }).click();
  await expect(page.locator("main.shoppage h1")).toBeFocused();
  await gotoTab(page, "Patterns");
  await expect(page.locator("main.shoppage")).toHaveCount(0); // the Shop page has its own h1, so wait for Patterns itself before moving the clock
  await expect(page.getByRole("tab", { name: "Patterns", exact: true })).toHaveAttribute("aria-selected", "true");
  await openDay(page, 1, { on: true, areas: ["patterns", "you", "privacy"] });
  await expect.poll(() => usage(state).length).toBe(1);
  expect(usage(state)[0].body.areas, "tab level and You pages only; never Devices, the Shop or a segment").toEqual(["patterns", "you", "privacy"]);
});

const turnOn = async (page) => {
  await gotoYou(page, "Privacy & your data");
  await page.locator("#you-usage").getByRole("switch", { name: "Share anonymous usage counts" }).click();
  await page.getByRole("dialog", { name: "What usage counts send" }).getByRole("button", { name: "Turn on" }).click();
  await expect(page.locator(".toast")).toContainText("Anonymous usage counts are on.");
};
const turnOff = async (page) => {
  await page.locator("#you-usage").getByRole("switch", { name: "Share anonymous usage counts" }).click();
  await expect(page.locator(".toast")).toContainText("Nothing more will be sent.");
};

test("usage counts: closing the app the moment it says off keeps it off, and later days send nothing", async ({ page }) => {
  const state = newApiState();
  await page.clock.install({ time: START });
  await mockApi(page, state);
  await register(page, { url: srv.url, stage: "My Cycle", pcos: "no", signin: "email" });
  await turnOn(page);
  await expect.poll(() => usageOf(page), "a day's places are waiting to be sent").toEqual({ on: true, areas: ["you", "privacy"] });
  await turnOff(page);
  await page.reload(); // no wait: the autosave has not run
  await expect(page.locator(".navpill")).toBeVisible();
  expect(await usageOf(page)).toEqual(OFF);
  await openDay(page, 1, OFF);
  await openDay(page, 2, OFF);
  expect(usage(state)).toEqual([]);
});

test("usage counts: a second tab that still shows On can't turn it back on or send", async ({ page, context }) => {
  const state = newApiState();
  await page.clock.install({ time: START });
  await mockApi(page, state);
  await register(page, { url: srv.url, stage: "My Cycle", pcos: "no", signin: "email" });
  await turnOn(page);
  await expect.poll(() => usageOf(page)).toEqual({ on: true, areas: ["you", "privacy"] });
  const other = await context.newPage();
  await other.clock.install({ time: START });
  await mockApi(other, state);
  await other.goto(`${srv.url}/`);
  await gotoYou(other, "Privacy & your data");
  await expect(other.locator("#you-usage").getByRole("switch", { name: "Share anonymous usage counts" })).toHaveAttribute("aria-checked", "true");
  await turnOff(page);
  await gotoTab(other, "Body"); // the other tab notes a place and saves its own copy
  await other.clock.runFor(2000);
  await gotoYou(other, "Privacy & your data");
  await expect(other.locator("#you-usage").getByRole("switch", { name: "Share anonymous usage counts" }), "it takes the stored off over").toHaveAttribute("aria-checked", "false");
  await openDay(other, 1, OFF);
  await openDay(page, 2, OFF);
  expect(usage(state)).toEqual([]);
});
