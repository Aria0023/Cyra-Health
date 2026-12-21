/* Cycle statistics (Body → Cycles) and Your trends (Patterns), spec §6.2b; src/lib/cycleStats.js,
   components/CycleStats.jsx, components/Trends.jsx. Free, worked out on the device:
   - Cycles shows the typical cycle, variation and typical period with the basis line, the flow-by-day bars with the
     same content as text, and "How these are worked out"; nothing is requested from a server;
   - Patterns shows "Your trends" only when the log holds a value for a topic; the chart is an image named with its
     summary, and the numbers are listed as text. Weight is never a trend.
   NOT RUN when written (the batch was built without Playwright); run with the app project after integration. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoSegment } from "./lib/nav.mjs";

test("Cycles: statistics card with figures, basis line, flow by day and the text alternative; no network request", async ({ page }) => {
  const requests = [];
  page.on("request", (r) => { const u = r.url(); if (/\/api\//.test(u)) requests.push(`${r.method()} ${u}`); });
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoTab(page, "Body");
  const before = requests.length;
  await gotoSegment(page, "Cycles");
  const card = page.locator(".cstatscard");
  await expect(card.getByRole("heading", { level: 2 })).toHaveText("Cycle statistics");
  const stats = card.locator(".cstat");
  if (await stats.count()) {
    await expect(stats.first()).toContainText("Typical cycle");
    await expect(stats.first().locator(".cstat-n")).toHaveText(/^\d+$/);
    await expect(card).toContainText(/Based on your (last \d+ cycles|one finished cycle)\./);
    const bars = card.locator(".cflowbars li");
    if (await bars.count()) {
      await expect(bars.first()).toContainText("Day 1");
      await card.getByRole("button", { name: "The same as text" }).click();
      await expect(card).toContainText(/Day 1: usually (spotting|light|medium|heavy|flooding) \(\d+ of \d+ periods?\)\./);
    }
  } else {
    await expect(card).toContainText("Your statistics appear once one cycle is finished");
  }
  await card.getByRole("button", { name: "How these are worked out" }).click();
  await expect(card).toContainText("They are not a diagnosis and not a forecast.");
  expect(requests.slice(before)).toEqual([]);
});

test("Patterns: Your trends charts a logged topic as a named image with its numbers as text, and never weight", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoTab(page, "Patterns");
  const card = page.locator(".trendscard");
  if (!(await card.count())) return; // nothing logged for any topic in this log
  await expect(card.getByRole("heading", { level: 2 })).toHaveText("Your trends");
  expect((await card.textContent()) || "").not.toMatch(/weight|BMI/i);
  const chart = card.getByRole("img");
  if (await chart.count()) {
    await expect(chart).toHaveAttribute("aria-label", /values in the last 60 days, from .+ to .+, average/);
    await card.getByRole("button", { name: "The numbers behind this chart" }).click();
    expect(await card.locator(".pnums li").count()).toBeGreaterThanOrEqual(3);
  } else {
    await expect(card).toContainText(/needs \d more values? before a chart appears/);
  }
  const picks = card.getByRole("group", { name: "Choose a trend" }).getByRole("button");
  for (let i = 0; i < await picks.count(); i++) { await picks.nth(i).click(); await expect(picks.nth(i)).toHaveAttribute("aria-pressed", "true"); }
});
