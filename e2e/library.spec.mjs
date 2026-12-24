/* The Library (2026-12-24, spec §3.5r; lib/library.js, components/Library.jsx): in from You → Help & about, topics for her
   stage only, search on the device, five parts by click and by keyboard, each tool on its real screen, products with the
   Shop's own links, "In your log" empty and filled, and no request while she reads. Links are checked, never followed. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoYou } from "./lib/nav.mjs";
import { mockApi, newApiState } from "./lib/api.mjs";

const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const lib$ = (page) => page.locator("main.libpage");
const part = (page, name) => lib$(page).getByRole("tab", { name, exact: true });
const openLibrary = async (page) => { await gotoYou(page, "Help & about"); await page.getByRole("button", { name: "Open the Library" }).click(); await expect(lib$(page).getByRole("heading", { level: 1, name: "Library" })).toBeFocused(); };
const openCramps = async (page) => { await openLibrary(page); await lib$(page).locator("#lib-row-cramps").click(); await expect(lib$(page).getByRole("heading", { level: 1, name: "Period cramps" })).toBeFocused(); };

test("In from You, search, a topic, and back to where she was; no request at all", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoYou(page, "Help & about");
  await expect(page.locator("#you-learn")).toBeVisible(); // Learn stays as it is
  const sent = []; // the browser may re-read the page's own icon when the address changes; that says nothing about her
  page.on("request", (r) => { if (!/^(data|blob):|\/icons\/favicon\.svg$/.test(r.url())) sent.push(r.url()); });
  await openLibrary(page);
  const lib = lib$(page);
  await expect(lib.locator(".libfromlog")).toContainText("Period cramps"); // the demo log holds cramps
  const row = lib.locator("#lib-row-cramps");
  await expect(row).toContainText("Log cramps"); await expect(row).toContainText("2 products");
  const box = lib.getByRole("searchbox", { name: "Search topics" });
  await box.fill("cramp");
  await expect(row).toBeVisible(); await expect(lib.locator(".libfromlog")).toHaveCount(0);
  await expect(lib.getByRole("status")).toHaveText("1 match");
  await box.fill("zzz");
  await expect(row).toHaveCount(0); await expect(lib.getByRole("status")).toHaveText("No topic by that name yet.");
  await box.fill("");
  await row.click();
  await expect(lib.getByRole("heading", { level: 1 })).toHaveText("Period cramps");
  await lib.getByRole("button", { name: "Library", exact: true }).click();
  await expect(row).toBeFocused();
  // an explainer is the same Learn sheet
  await lib.locator('[data-learn="cycle"]').click();
  await expect(page.getByRole("dialog", { name: "The menstrual cycle and its phases" })).toBeVisible();
  await page.keyboard.press("Escape");
  await lib.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.locator("#you-library button")).toBeFocused();
  expect(sent).toEqual([]);
  expect(page.url()).not.toMatch(/cramp|library/i);
  await expect(page.getByRole("tab", { name: "You", exact: true })).toHaveAttribute("aria-selected", "true");
});

test("Five parts, one at a time, by click and by keyboard; help is one tap away on each", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  await openCramps(page);
  const lib = lib$(page), names = ["Talk", "Points", "What helps", "Tools", "Products"];
  await expect(lib.getByRole("tablist", { name: "Parts of this topic" }).getByRole("tab")).toHaveText(names);
  const only = async (name) => {
    await expect(part(page, name)).toHaveAttribute("aria-selected", "true");
    await expect(lib.getByRole("tabpanel")).toHaveCount(1);
    await expect(lib.getByRole("tabpanel", { name })).toBeVisible();
    await expect(lib.getByRole("button", { name: "See when to get help" })).toBeVisible();
  };
  await only("Talk");
  for (const n of names) { await part(page, n).click(); await only(n); }
  await page.keyboard.press("ArrowRight"); await only("Talk"); await expect(part(page, "Talk")).toBeFocused();
  await page.keyboard.press("ArrowLeft"); await only("Products");
  await page.keyboard.press("Home"); await only("Talk");
  await page.keyboard.press("ArrowRight"); await only("Points");
  await page.keyboard.press("End"); await only("Products"); await expect(part(page, "Products")).toBeFocused();
  expect(await lib.getByRole("tab").evaluateAll((t) => t.map((x) => x.tabIndex))).toEqual([-1, -1, -1, -1, 0]);
  // from any part, and again from What helps itself
  for (const from of ["Talk", "What helps"]) {
    await part(page, from).click();
    await lib.getByRole("button", { name: "See when to get help" }).click();
    await only("What helps");
    const see = lib.getByRole("heading", { name: "When to see a clinician" });
    await expect(see).toBeFocused(); await expect(see).toBeInViewport();
  }
  await expect(lib.locator(".libsee")).toContainText("You have a fever with pelvic pain.");
  await expect(lib.locator(".libsee")).toContainText("You are over 25 and have severe cramps for the first time.");
});

test("Each tool opens its real screen", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  const go = async (target) => { await openCramps(page); await part(page, "Tools").click(); await lib$(page).locator(`.libtool[data-target="${target}"]`).click(); };
  const tab = (name) => expect(page.getByRole("tab", { name, exact: true })).toHaveAttribute("aria-selected", "true");
  await go("log:crm");
  await tab("Body");
  await expect(page.locator('.chip[data-sym="crm"]')).toBeFocused();
  await expect(page.locator('.chip[data-sym="crm"]')).toBeInViewport();
  await go("patterns:crm");
  await tab("Patterns");
  await expect(page.locator('[data-key="cycle:crm"]')).toBeVisible();
  await expect(page.locator('[data-key="cycle:crm"] .patview')).toBeFocused();
  await expect(page.locator('[data-key="cycle:crm"]')).toContainText("Cramps");
  await go("report");
  await tab("Patterns");
  await expect(page.locator(".prep")).toBeVisible();
  await go("practice:slow");
  await expect(page.getByRole("dialog", { name: "Slow breathing" })).toBeVisible();
  // the three actions at the top use the same doors
  await page.keyboard.press("Escape");
  await expect(lib$(page).getByRole("heading", { level: 1 })).toHaveText("Period cramps");
  await lib$(page).locator('.libacts [data-target="log:crm"]').click();
  await expect(page.locator('.chip[data-sym="crm"]')).toBeFocused();
});

test("Products are the Shop's own cards: plain links, no affiliate marker; sources are dated", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  await openCramps(page);
  await part(page, "Products").click();
  const lib = lib$(page), panel = lib.getByRole("tabpanel");
  await expect(panel.locator(".shopcard")).toHaveCount(2);
  await expect(panel).not.toContainText(/affiliate|commission/i);
  const links = await panel.locator("a.shopgo").all();
  expect(links).toHaveLength(2);
  for (const a of links) {
    expect(await a.getAttribute("href")).toMatch(/^https:\/\/[^?#]+$/);
    expect(await a.getAttribute("rel")).toContain("noreferrer");
  }
  await expect(lib).toContainText("Sources checked December 2026");
  await lib.getByRole("button", { name: "Sources", exact: true }).click();
  const src = lib.locator(".libsources li");
  await expect(src).toHaveCount(7);
  await expect(src.filter({ hasText: "Open Government Licence" })).toHaveCount(1);
  await expect(lib).not.toContainText(/Encyclopedia|NHS|medically reviewed/i);
  await expect(lib).toContainText("Naming a source does not mean it endorses Solia Health.");
});

test("In your log: empty says so with a way to log; then it counts exactly what she logged", async ({ page }) => {
  const state = newApiState();
  await mockApi(page, state);
  // the build with a server and no demo log
  await register(page, { url: process.env.E2E_API_URL, stage: "My Cycle", pcos: "no", lastPeriod: daysAgo(1), signin: "email" });
  const before = state.sent.length;
  await openLibrary(page);
  await expect(lib$(page).locator(".libfromlog")).toHaveCount(0);
  await lib$(page).locator("#lib-row-cramps").click();
  const own = lib$(page).locator(".libown");
  await expect(own).toHaveAttribute("data-log", "none");
  await expect(own).toContainText("Nothing here yet"); await expect(own).not.toContainText(/\d/); await expect(own.locator("svg")).toHaveCount(0);
  await part(page, "Products").click();
  expect(state.sent.slice(before).filter((r) => r.path !== "/api/shop/catalog")).toEqual([]);
  // log a period day with cramps, through the real form
  await lib$(page).locator('.libacts [data-target="log:crm"]').click();
  const chip = page.locator('.chip[data-sym="crm"]');
  await expect(chip).toBeFocused();
  await chip.click();
  await page.getByRole("button", { name: /^Body signals/ }).click();
  await page.locator(".bodylogs").getByRole("button", { name: /^Medium/ }).first().click();
  await page.getByRole("button", { name: "Save today's check-in" }).click();
  await openCramps(page);
  await expect(own).toHaveAttribute("data-log", "days");
  await expect(own).toContainText("Cramps on day 1"); await expect(own).toContainText("1 day of this period so far");
});

test("After \"My pregnancy has ended\", before she chooses: no topic, no stage and no explainer", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: daysAgo(-120) });
  await gotoYou(page, "Your profile");
  await page.locator("#you-pregend").getByRole("button").click();
  const sheet = page.locator("#pregend-sheet");
  await sheet.getByRole("button", { name: "Turn off pregnancy tracking" }).click();
  await sheet.getByRole("button", { name: /^Not now/ }).click();
  await openLibrary(page);
  await expect(lib$(page)).toContainText("Topics follow your stage.");
  await expect(lib$(page)).not.toContainText(/pregnan|cramp|my cycle/i);
  await expect(lib$(page).locator(".librow, .learnrow, .libsearch")).toHaveCount(0);
});

for (const [stage, extra] of [["Trying to conceive", {}], ["Pregnant", {}], ["Perimenopause", {}], ["Menopause & beyond", {}]]) {
  test(`${stage}: no My Cycle topic, an honest line instead`, async ({ page }) => {
    await register(page, { stage, pcos: "no", ...extra });
    await openLibrary(page);
    const lib = lib$(page);
    await expect(lib).toContainText("More topics are on the way.");
    await expect(lib).not.toContainText(/cramp/i);
    await expect(lib.locator(".librow")).toHaveCount(0);
  });
}
