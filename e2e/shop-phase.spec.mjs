/* The Shop's "For you" view (2026-12-24, lib/shopPhase.js): the hero follows the Home ring's own line, My Cycle never
   sees a fertility pick, shelves swipe and "See all" opens the full list, hearts persist across a reload and go with
   Delete everything, and nothing leaves the device while she browses. Links are checked, never followed. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoYou } from "./lib/nav.mjs";
import { mockApi, newApiState } from "./lib/api.mjs";

const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const shop$ = (page) => page.locator("main.shoppage");
const openShop = async (page) => { await page.locator("header.mast").getByRole("button", { name: "Shop", exact: true }).click(); await expect(shop$(page).getByRole("heading", { level: 1, name: "Shop by need" })).toBeFocused(); };
const TRUST_CYCLE = "Chosen on this phone from your cycle estimate. The Shop never sends your phase, and no link carries it.";
const TRUST_STAGE = "Chosen on this phone from your stage. The Shop never sends your stage, and no link carries it.";
const PLAIN = { "heat-wrap": "https://www.thermacare.com/", "period-underwear": "https://www.thinx.com/" };

for (const [phase, ago, sub] of [["menstrual", 2, "Things people often use on period days."], ["follicular", 7, "For tracking between periods."], ["fertile", 13, "Everyday tracking and sleep."], ["luteal", 21, "Things people often keep ready."]]) {
  test(`My Cycle, ${phase}: the hero says what the Home ring says and picks on this phone`, async ({ page }) => {
    // the build with a server and no demo log: the cycle is exactly what sign-up was told, and every request is seen
    const state = newApiState();
    await mockApi(page, state);
    await register(page, { url: process.env.E2E_API_URL, stage: "My Cycle", pcos: "no", lastPeriod: daysAgo(ago), signin: "email" });
    await expect(page.locator(".herowheel .cw-count")).toBeVisible();
    const sentBefore = state.sent.length;
    const ring = (await page.locator(".herowheel .cw-count").textContent()).trim();
    await openShop(page);
    const hero = shop$(page).locator(".shopfor");
    await expect(hero).toHaveAttribute("data-state", phase);
    await expect(hero.locator(".shopfor-eyebrow")).toHaveText("For this part of your cycle");
    await expect(hero.getByRole("heading", { level: 2 })).toHaveText(phase === "menstrual" ? `Day ${ago + 1} of your cycle` : ring);
    await expect(hero.locator(".shopfor-sub")).toHaveText(sub);
    await expect(hero.locator(".shopfor-trust")).toHaveText(TRUST_CYCLE);
    await expect(hero.locator(".shopring")).toHaveAttribute("aria-hidden", "true");
    const picks = hero.locator(".shoppick");
    const n = await picks.count();
    expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(3);
    // never a fertility, ovulation or pregnancy product for My Cycle, in any phase
    await expect(hero).not.toContainText(/fertil|ovulat|pregnan|contracept|conceiv/i);
    // each pick: the brand's own link, new tab, no referrer, nothing appended
    for (const a of await hero.locator("a.shopgo").all()) {
      const href = await a.getAttribute("href");
      expect(href).toMatch(/^https:\/\/[^?#]+$/);
      expect(href).not.toMatch(/phase|luteal|follic|menstr|cycle|stage|utm_/i);
      await expect(a).toHaveAttribute("target", "_blank");
      expect(await a.getAttribute("rel")).toContain("noreferrer");
    }
    if (phase === "luteal" || phase === "menstrual") {
      for (const [id, url] of Object.entries(PLAIN)) await expect(hero.locator(`[data-pick="${id}"] a.shopgo`)).toHaveAttribute("href", url);
      // the same product's card further down has the very same link
      await expect(shop$(page).locator(`[data-rail="periods"] [data-item="heat-wrap"] a.shopgo`)).toHaveAttribute("href", PLAIN["heat-wrap"]);
    }
    expect(page.url()).not.toMatch(/phase|luteal|follic|menstr|fertile|cycle/i);
    // opening the Shop and its hero sent nothing about her: at most the plain catalogue GET, with no query and no body
    const after = state.sent.slice(sentBefore);
    for (const r of after) { expect(r.path).toBe("/api/shop/catalog"); expect(JSON.stringify(r)).not.toMatch(/phase|luteal|follic|menstr|fertile|cycleDay|shopSaved/i); }
    expect(state.sent.filter((r) => r.path === "/api/shop/tap")).toEqual([]);
  });
}

test("Trying to conceive in the estimated fertile window: named as an estimate, never as contraception", async ({ page }) => {
  await mockApi(page, newApiState());
  await register(page, { url: process.env.E2E_API_URL, stage: "Trying to conceive", pcos: "no", lastPeriod: daysAgo(13), signin: "email" });
  await openShop(page);
  const hero = shop$(page).locator(".shopfor");
  await expect(hero).toHaveAttribute("data-state", "fertile");
  await expect(hero.getByRole("heading", { level: 2 })).toHaveText("Fertile window, estimated");
  await expect(hero.locator(".shopfor-sub")).toHaveText("For timing. An estimate, not a confirmation of ovulation, and not contraception.");
  await expect(hero.locator(".shoppick").first()).toContainText(/Ovulation/);
});

test("Pregnant: a stage hero, no cycle phase", async ({ page }) => {
  await register(page, { stage: "Pregnant", pcos: "no" });
  await openShop(page);
  const hero = shop$(page).locator(".shopfor");
  await expect(hero).toHaveAttribute("data-hero", "stage");
  await expect(hero.locator(".shopfor-eyebrow")).toHaveText("For your stage");
  await expect(hero.getByRole("heading", { level: 2 })).toHaveText("For pregnancy");
  await expect(hero.locator(".shopfor-trust")).toHaveText(TRUST_STAGE);
  await expect(hero.locator(".shopring")).toHaveCount(0);
  await expect(hero).not.toContainText(/Period in|Day \d|phase/);
  expect(await hero.locator(".shoppick").count()).toBeGreaterThanOrEqual(2);
  // one life-stage experience: the first shelf is hers
  await expect(shop$(page).locator(".shoprail").first()).toHaveAttribute("data-rail", "pregnancy");
});

test("No cycle yet: a plain stage hero that makes no phase claim", async ({ page }) => {
  const state = newApiState();
  await mockApi(page, state);
  await register(page, { url: process.env.E2E_API_URL, stage: "My Cycle", pcos: "no", cycleLen: "Not sure", signin: "email" });
  await expect(page.getByText("No cycle yet").first()).toBeVisible();
  await openShop(page);
  const hero = shop$(page).locator(".shopfor");
  await expect(hero).toHaveAttribute("data-hero", "stage");
  await expect(hero.getByRole("heading", { level: 2 })).toHaveText("For tracking your cycle");
  await expect(hero.locator(".shopfor-sub")).toHaveText("When Solia Health has a cycle estimate, this follows your cycle.");
  await expect(hero.locator(".shopfor-trust")).toHaveText(TRUST_STAGE);
  await expect(hero).not.toContainText(/Period in|Day \d|fertil/i);
});

test("Shelves: one per need, hers first, reachable by keyboard; See all opens the full list and For you comes back", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no", lastPeriod: daysAgo(21) });
  await openShop(page);
  const shop = shop$(page);
  await expect(shop.getByRole("button", { name: "For you", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(shop.getByRole("button", { name: "By need" })).toHaveAttribute("aria-pressed", "true");
  const rails = shop.locator(".shoprail");
  await expect(rails.first()).toHaveAttribute("data-rail", "periods");
  expect(await rails.count()).toBeGreaterThanOrEqual(4);
  // a shelf is a CSS scroll-snap row: it scrolls sideways, nothing moves by itself, and no shelf holds more than 6
  const wear = shop.locator('[data-rail="wearables"]');
  const list = wear.locator("ul.shopgrid");
  await expect(list).toHaveCSS("scroll-snap-type", /x mandatory/);
  await expect(list).toHaveCSS("overflow-x", "auto");
  expect(await list.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(await list.locator("> li").count()).toBeLessThanOrEqual(6);
  const before = await list.evaluate((el) => el.scrollLeft);
  await page.waitForTimeout(600);
  expect(await list.evaluate((el) => el.scrollLeft)).toBe(before); // no autoplay
  // the keyboard reaches a card that starts off-screen, and it scrolls into view
  const last = list.locator("> li").last().locator("a.shopgo");
  await last.focus();
  await expect(last).toBeInViewport();
  // every card keeps its evidence label, Learn more and Visit; no price, no image and no affiliate label is invented
  const card = wear.locator(".shopcard").first();
  await expect(card.locator(".ev")).toBeVisible();
  await expect(card.getByRole("button", { name: "Learn more" })).toBeVisible();
  await expect(shop.locator(".shopprice")).toHaveCount(0);
  await expect(shop.locator(".shopimg img")).toHaveCount(0);
  await expect(shop.locator(".affpill")).toHaveCount(0);
  // targets
  for (const el of [wear.getByRole("button", { name: "See all: Wearables" }), card.locator(".shopheart"), shop.getByRole("button", { name: "For you", exact: true })]) {
    const b = await el.boundingBox(); expect(b.height).toBeGreaterThanOrEqual(44); expect(b.width).toBeGreaterThanOrEqual(44);
  }
  // See all
  await wear.getByRole("button", { name: "See all: Wearables" }).click();
  await expect(shop.locator("h2.shoplist-h")).toHaveText("Wearables");
  await expect(shop.locator("h2.shoplist-h")).toBeFocused();
  await expect(shop.locator('.shopchip[data-cat="wearables"]')).toHaveAttribute("aria-pressed", "true");
  await expect(shop.locator(".shopfor")).toHaveCount(0);
  await expect(shop.locator(".shopbrand")).toHaveCount(5);
  await expect(shop.locator(".shopcard")).toHaveCount(5);
  // By brand is still there
  await shop.getByRole("button", { name: "By brand" }).click();
  await expect(shop.getByRole("button", { name: "All brands" })).toHaveAttribute("aria-pressed", "true");
  await shop.getByRole("button", { name: "By need" }).click();
  await shop.getByRole("button", { name: "For you", exact: true }).click();
  await expect(shop.locator(".shopfor")).toBeVisible();
  // the footer says where the choice is made, and keeps its disclaimer
  const foot = shop.locator(".shopfoot");
  await foot.getByRole("button", { name: /Details|More/ }).first().click();
  await expect(foot).toContainText("The top of this page is chosen on this phone, from your stage and, when there is one, your cycle estimate. The Shop never sends either, and no link carries them.");
  await expect(foot).toContainText("What you save with the heart stays in your record on this phone, and in your encrypted backup if you make one. No shop gets it, and Solia Health can't read it.");
  await expect(foot).toContainText("Not medical advice, and not an endorsement of any product as a treatment.");
});

test("Saved: the heart saves on this phone, survives a reload, and Delete everything clears it", async ({ page }) => {
  const outside = [];
  page.on("request", (r) => { if (!r.url().startsWith(process.env.E2E_URL)) outside.push(r.url()); });
  await register(page, { stage: "My Cycle", pcos: "no", lastPeriod: daysAgo(21) });
  await openShop(page);
  const shop = shop$(page);
  await expect(shop.locator('[data-rail="saved"]')).toHaveCount(0);
  const heart = shop.locator('[data-rail="wearables"] [data-item="oura"]').getByRole("button", { name: "Save Oura Ring" });
  await expect(heart).toHaveAttribute("aria-pressed", "false");
  await heart.click();
  await expect(page.locator(".toast")).toContainText("Saved on this phone");
  const saved = shop.locator('[data-rail="saved"]');
  await expect(saved.getByRole("heading", { level: 2, name: "Saved" })).toBeVisible();
  await expect(saved).toContainText("Kept on this phone.");
  await expect(saved.locator(".shopcard")).toHaveCount(1);
  await expect(shop.locator('[data-rail="wearables"] [data-item="oura"]').getByRole("button", { name: "Remove Oura Ring from saved" })).toHaveAttribute("aria-pressed", "true");
  // a hero pick's heart is the same list
  await shop.locator('.shopfor [data-pick="heat-wrap"]').getByRole("button", { name: "Save Menstrual heat wraps" }).click();
  await expect(saved.locator(".shopcard")).toHaveCount(2);
  await expect(saved.locator(".shopcard").first()).toHaveAttribute("data-item", "oura"); // in the order she saved them
  // the Saved shelf sits above the need shelves
  await expect(shop.locator(".shoprail").first()).toHaveAttribute("data-rail", "saved");
  // across a reload
  await page.waitForTimeout(1200); // the autosave
  await page.reload();
  await expect(page.locator(".navpill")).toBeVisible();
  await openShop(page);
  await expect(shop$(page).locator('[data-rail="saved"] .shopcard')).toHaveCount(2);
  // un-save one
  await shop$(page).locator('[data-rail="saved"] [data-item="oura"]').getByRole("button", { name: "Remove Oura Ring from saved" }).click();
  await expect(shop$(page).locator('[data-rail="saved"] .shopcard')).toHaveCount(1);
  expect(outside).toEqual([]); // saving sent nothing anywhere
  // Delete everything
  await shop$(page).getByRole("button", { name: "Back" }).click();
  await gotoYou(page, "Privacy & your data");
  await page.getByRole("button", { name: "Delete everything" }).first().click();
  await page.locator("#data-wipe-panel").getByRole("button", { name: /Delete everything|Yes, delete/ }).click();
  await expect(page.getByRole("button", { name: "Get started" })).toBeVisible();
  await register(page, { stage: "My Cycle", pcos: "no", lastPeriod: daysAgo(21) });
  await openShop(page);
  await expect(shop$(page).locator('[data-rail="saved"]')).toHaveCount(0);
  await expect(shop$(page).locator(".shopheart[aria-pressed='true']")).toHaveCount(0);
});

test("a contextual link still opens straight on its need, and the five tabs are unchanged", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no", hash: "#/shop/sleep" });
  const shop = shop$(page);
  if (!(await shop.count())) await page.goto(`${process.env.E2E_URL}/#/shop/sleep`);
  await expect(shop.locator('.shopchip[data-cat="sleep"]')).toHaveAttribute("aria-pressed", "true");
  await expect(shop.locator(".shopfor")).toHaveCount(0);
  await expect(page.getByRole("tab")).toHaveText(["Home", "Body", "Mind", "Patterns", "You"]);
  await gotoTab(page, "Home");
});
