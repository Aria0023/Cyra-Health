/* "What's affecting me" (Pro, plan.js `insightsPlus`; src/lib/affecting.js, components/patterns/AffectingCard.jsx) and the
   visit report's "Patterns worth discussing" (docs/plans/pro-insights.md), in the harness build (proDev = Pro):
   - Patterns shows the section under "What you're learning", with the association line, counted items or "Not enough
     information yet.", and "How these are found"; working it out makes NO network request;
   - without Pro (the gallery: both e2e bundles are Pro) it is one calm card: the line, the Pro chip and "See what Pro
     adds", none of her data;
   - the demo log (gallery) shows counted, per-cycle sentences with a safety line, never a cause or a verdict;
   - the visit report's month-by-month pages carry "Patterns worth discussing" and rule-based questions; the Pro sheet lists the section.
   Screenshots (deviceScaleFactor 2) go to E2E_SHOTS when set. */
import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoSegment, gotoGallery, setStyle } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";

const SHOTS = process.env.E2E_SHOTS || "";
const shot = async (loc, name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await settled(loc.page()); await loc.screenshot({ path: path.join(SHOTS, name) }); };
const text = (bytes) => Buffer.from(bytes).toString("latin1");
const download = async (page, button) => {
  const [dl] = await Promise.all([page.waitForEvent("download"), button.click()]);
  return fs.readFileSync(await dl.path());
};
const BANNED = /\b(causes?|caused|because|triggers?|due to|you should|safe days?|score|grade|verdict)\b/i;

test("Pro: the section sits on Patterns under What you're learning, counted or Not enough information yet, with no network request", async ({ page }) => {
  const requests = [];
  page.on("request", (r) => { const u = r.url(); if (/\/api\//.test(u)) requests.push(`${r.method()} ${u}`); });
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoTab(page, "Patterns");
  const card = page.locator("#affecting");
  await expect(card).toHaveAttribute("data-state", "on");
  await expect(card.getByRole("heading", { level: 2 })).toHaveText("What's affecting me");
  await expect(card.locator(".vchip")).toHaveText("Pro");
  await expect(card.locator(".afflead")).toHaveText("These are associations in your own log, not a diagnosis.");
  const items = await card.locator(".affitem").count();
  if (items) {
    expect(items).toBeLessThanOrEqual(4);
    for (const s of await card.locator(".affsent").allTextContents()) { expect(s).toMatch(/\d/); expect(s).not.toMatch(BANNED); }
  } else {
    await expect(card).toContainText("Not enough information yet.");
  }
  await card.getByRole("button", { name: "How these are found" }).click();
  await expect(card).toContainText("each of your last 6 complete cycles is counted once");
  expect((await card.textContent()) || "").not.toMatch(/safe days?/i);
  expect(requests, "API requests while Patterns was open").toEqual([]);
  if (SHOTS) {
    for (const scheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: scheme });
      await setStyle(page, "Aura");
      await gotoTab(page, "Patterns");
      await shot(page.locator("#affecting"), `app-section-aura-${scheme}.png`);
    }
  }
});

test("without Pro: one calm card, the line, the Pro chip and See what Pro adds, nothing of her data", async ({ page }) => {
  await gotoGallery(page, { stage: "cycle", style: "aura" });
  const locked = page.locator("#dg-aff-pro");
  await expect(locked).toHaveAttribute("data-state", "pro");
  await expect(locked.locator(".vchip")).toHaveText("Pro");
  await expect(locked.locator(".affline")).toHaveText("Pro looks deeper into your own log: what tends to come before or with your period, what lines up with the next day, and what's changed over your last few cycles. Worked out on this device.");
  await expect(locked.getByRole("button")).toHaveText(["See what Pro adds"]);
  await expect(locked.locator(".affitem")).toHaveCount(0);
  expect((await locked.textContent()) || "").not.toMatch(/\d|\b(left|hurry|only today|last chance)\b/i);
  await expect(page.locator("#dg-aff-thin")).toContainText("Not enough information yet.");
});

test("the demo log: counted per-cycle sentences, cycles named, a safety line, never a cause; Show all", async ({ page }) => {
  for (const scheme of ["light", "dark"]) {
    await gotoGallery(page, { stage: "cycle", scheme, style: "aura" });
    const on = page.locator("#dg-aff-on");
    await expect(on).toHaveAttribute("data-state", "on");
    await expect(on.locator(".affitem")).toHaveCount(4);
    const sents = await on.locator(".affsent").allTextContents();
    expect(sents.some((s) => /came in the (3 days before your period|first 3 days of your period) in \d of your last 6 cycles\.$/.test(s)), sents.join(" | ")).toBe(true);
    for (const s of sents) expect(s).not.toMatch(BANNED);
    await expect(on.locator(".afflines").first()).toContainText(/Seen in the periods that started/);
    await expect(on.locator(".affitem .advice").first()).toBeVisible();
    await expect(on.locator(".affdots").first()).toHaveAttribute("aria-hidden", "true");
    const all = on.getByRole("button", { name: /^Show all/ });
    if (scheme === "light" && await all.count()) {
      await expect(all).toHaveAttribute("aria-expanded", "false");
      await all.click();
      await expect(on.getByRole("button", { name: "Show fewer" })).toHaveAttribute("aria-expanded", "true");
      expect(await on.locator(".affitem").count()).toBeGreaterThan(4);
      await on.getByRole("button", { name: "Show fewer" }).click();
    }
    await shot(on, `gallery-section-aura-${scheme}.png`);
    await shot(page.locator("#dg-aff-pro"), `gallery-locked-aura-${scheme}.png`);
  }
});

test("the visit report (Pro): Patterns worth discussing in its month-by-month pages and rule-based suggested questions, made with no network request", async ({ page }) => {
  for (const scheme of ["light", "dark"]) {
    await gotoGallery(page, { stage: "cycle", scheme, style: "aura" });
    const card = page.locator("#dg-visit-on");
    // the gallery URL changes only its hash between schemes, so what was ticked and opened stays that way
    const open = async (b) => { if ((await b.getAttribute("aria-expanded")) !== "true") await b.click(); };
    const tick = card.getByRole("checkbox", { name: /Month-by-month pages/ });
    if ((await tick.getAttribute("aria-checked")) !== "true") await tick.click();
    await open(card.getByRole("button", { name: "Month by month", exact: true }));
    await expect(card.locator('[data-sec="dg-visit-on-monthly"]')).toContainText("Patterns worth discussing");
    await open(card.getByRole("button", { name: "My questions for the visit", exact: true }));
    const qs = await card.getByRole("group", { name: /Suggested from your log/ }).locator(".qsug li > span:first-child").allTextContents();
    for (const q of qs) expect(q).toMatch(/\?$/);
    expect(qs.some((q) => /endometriosis/i.test(q)), qs.join(" | ")).toBe(true);
    expect(qs.some((q) => /^In my log, /.test(q)), qs.join(" | ")).toBe(true);
    await shot(card, `gallery-report-aura-${scheme}.png`);
    if (scheme === "dark") continue;
    const requests = [];
    page.on("request", (r) => { const u = r.url(); if (!u.startsWith("blob:") && !u.startsWith("data:")) requests.push(u); });
    const t = text(await download(page, card.getByRole("button", { name: /Download visit report/ })));
    for (const s of ["(MONTH BY MONTH)", "(Patterns worth discussing)", "These are associations in her own log, not a diagnosis."]) expect(t, s).toContain(s);
    expect(t).not.toMatch(/safe days?/i);
    await page.waitForTimeout(400);
    expect(requests, "requests while the PDF was made").toEqual([]);
  }
});

test("the app's visit report offers the month-by-month pages; the Pro sheet lists What's affecting me", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoTab(page, "Patterns");
  await gotoSegment(page, "Report");
  const card = page.locator("#visit-report");
  await expect(page.locator("#detailed-report")).toHaveCount(0);
  await card.getByRole("checkbox", { name: /Month-by-month pages/ }).click();
  await card.getByRole("button", { name: "Month by month", exact: true }).click();
  await expect(card.locator('[data-sec="visit-report-monthly"]')).toContainText("Patterns worth discussing");
  if (SHOTS) {
    for (const scheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: scheme });
      await setStyle(page, "Aura");
      await gotoTab(page, "Patterns");
      await gotoSegment(page, "Report");
      await shot(page.locator("#visit-report"), `app-report-aura-${scheme}.png`);
    }
  }
  await page.locator("header.mast .planbadge").click();
  const sheet = page.locator("#pro-sheet");
  await expect(sheet.locator(".prolist li b")).toContainText(["What's affecting me", "A detailed doctor report"]);
  await expect(sheet.locator(".prolist")).toContainText("Each is counted, and named only when it holds up across your cycles. Worked out on this device; nothing is sent.");
});
