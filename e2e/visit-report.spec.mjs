/* The visit report (src/lib/providerReport.js, components/ProviderReport.jsx), in the harness build (no server;
   proDev = Pro; the demo seed's 75 days):
   - Patterns → Report opens with it, above the free Appointment PDF, which is unchanged and still one page;
   - the figures strip, the range picker, a cycle and a square she can open, sections she can fold;
   - "Choose what's included": notes start off; a section switched off leaves the screen AND the one-page PDF, which is
     made with NO network request of any kind;
   - without Pro (the gallery: both e2e bundles are Pro) 6 months, 12 months and All are marked Pro and change nothing;
   - Menopause (the gallery): no cycle sections, and the map runs by week. */
import fs from "node:fs";
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoSegment, gotoGallery } from "./lib/nav.mjs";
import { pdfPages } from "./lib/pdf.mjs";

const text = (bytes) => Buffer.from(bytes).toString("latin1");
const download = async (page, button) => {
  const [dl] = await Promise.all([page.waitForEvent("download"), button.click()]);
  return { name: dl.suggestedFilename(), bytes: fs.readFileSync(await dl.path()) };
};

test("the visit report leads the Report screen: figures, range, a cycle and a square to open, and a one-page PDF of what is ticked", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoTab(page, "Patterns");
  await gotoSegment(page, "Report");
  const card = page.locator("#visit-report");
  await expect(card.getByRole("heading", { level: 2 })).toHaveText("Visit report");
  expect(await page.evaluate(() => !!(document.querySelector("#visit-report").compareDocumentPosition(document.querySelector(".pdfcard")) & 4))).toBe(true);

  // the figures strip: a number, or what it needs, never an empty tile
  await expect(card.locator(".pfig dt")).toHaveText(["Typical cycle", "Variation", "Typical period", "Days logged", "Range covered"]);
  for (const fig of await card.locator(".pfig").all()) await expect(fig.locator(".pfig-sub")).not.toBeEmpty();
  await expect(card.locator('[data-fig="logged"] .pfig-n')).toHaveText("75");
  for (const wait of await card.locator(".pfig.wait").all()) { await expect(wait.locator(".pfig-wait")).toHaveText("Not yet"); await expect(wait.locator(".pfig-sub")).toContainText(/^Needs /); }

  // the range: 3 months to start; with Pro every choice is a real choice
  const range = card.getByRole("group", { name: "Time covered" });
  await expect(range.getByRole("button")).toHaveText(["1 month", "3 months", "6 months", "12 months", "All"]);
  await expect(range.getByRole("button", { name: "3 months" })).toHaveAttribute("aria-pressed", "true");
  await expect(card.locator(".prep-covers")).toContainText(/75 days logged of (89|90|91|92)$/);
  await range.getByRole("button", { name: "12 months" }).click();
  await expect(card).toHaveAttribute("data-range", "12");
  await expect(card.locator(".prep-covers")).toContainText(/days logged of 36[56]$/);
  await range.getByRole("button", { name: "All" }).click();
  await expect(card.locator(".prep-covers")).toContainText(/75 days logged of 7[4-6]$/);
  await range.getByRole("button", { name: "3 months" }).click();

  // a cycle opens to its own sentence; tapping it again closes it
  const rows = card.locator(".ptl-row");
  expect(await rows.count()).toBeGreaterThanOrEqual(1);
  const tlDetail = card.locator('[data-sec="visit-report-cycles"] .prep-detail');
  await expect(tlDetail).toHaveText("Tap a cycle to read it.");
  await rows.first().click();
  await expect(rows.first()).toHaveAttribute("aria-pressed", "true");
  await expect(tlDetail).toContainText(/^Cycle from .* \d+ period days? logged/);
  await rows.first().click();
  await expect(rows.first()).toHaveAttribute("aria-pressed", "false");

  // the symptom map: a row by keyboard lands on its first logged square; Earlier / Later step through the squares
  const map = card.locator('[data-sec="visit-report-symptoms"]');
  const mapDetail = map.locator(".prep-detail");
  expect(await map.locator(".pmap-row").count()).toBeGreaterThanOrEqual(3);
  await map.locator(".pmap-row").first().focus();
  await page.keyboard.press("Enter");
  await expect(mapDetail).toContainText(/ on cycle day \d+: logged on \d+ days?, strongest (mild|moderate|strong)\.$/);
  const before = await mapDetail.textContent();
  await map.getByRole("button", { name: "Later cycle day" }).click();
  await expect(mapDetail).not.toHaveText(before);
  await map.getByRole("button", { name: "Earlier cycle day" }).click();
  await expect(mapDetail).toHaveText(before);
  await expect(map.locator(".prep-legend li")).toHaveText(["mild", "moderate", "strong", "not logged"]);
  // a tap on a square picks that square
  const svg = map.locator(".pmap-row").nth(1).locator("svg");
  const box = await svg.boundingBox();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height / 2);
  await expect(mapDetail).toContainText(/ on cycle day (1[4-9]|2[0-2]): /);

  // each chart has its text twin; sections fold
  await map.getByRole("button", { name: "The same as text" }).click();
  await expect(map.locator(".pnums li").first()).toContainText(/: logged on \d+ days/);
  const fold = card.getByRole("button", { name: "Cycle timeline", exact: true });
  await expect(fold).toHaveAttribute("aria-expanded", "true");
  await fold.click();
  await expect(fold).toHaveAttribute("aria-expanded", "false");
  await expect(card.locator(".ptl-row")).toHaveCount(0);
  for (const s of ["Bleeding", "Trends"]) { await card.getByRole("button", { name: s, exact: true }).click(); await expect(card.getByRole("button", { name: s, exact: true })).toHaveAttribute("aria-expanded", "true"); }
  await expect(card.locator(".pcounts dt")).toHaveText(["Period days", "Heavy days", "Flooding days", "Spotting days", "Spotting away from a period"]);

  // choose what's included: notes (and the marked-taken counts) start off; the promise about the private day fields
  const inc = card.getByRole("group", { name: "Choose what's included" });
  await expect(inc.locator(".consentopt > span:last-child")).toHaveText(["Cycle timeline", "Symptom map", "Bleeding", "Trends", "Medicines and what I'm trying", "Days I marked them taken · starts off", "My questions for the visit", "My day notes · starts off"]);
  await expect(inc.getByRole("checkbox", { name: /My day notes/ })).toHaveAttribute("aria-checked", "false");
  await expect(inc.getByRole("checkbox", { name: /Days I marked them taken/ })).toHaveAttribute("aria-checked", "false");
  await expect(inc).toContainText("Never in this report: sex, pregnancy tests, the pill check, your own tags and feeling unwell.");
  await expect(card.locator('[data-sec="visit-report-notes"]')).toHaveCount(0);
  await expect(card).toContainText("Made on this device. Nothing is sent to make it, and it leaves your device only if you share the file yourself.");

  // the file: one page, exactly the ticked sections, and no request of any kind while it is made
  const requests = [];
  page.on("request", (r) => { const u = r.url(); if (!u.startsWith("blob:") && !u.startsWith("data:")) requests.push(`${r.method()} ${u}`); });
  const full = await download(page, card.getByRole("button", { name: /Download visit report/ }));
  await expect(page.locator(".toast")).toContainText("Visit report downloaded");
  expect(full.name).toMatch(/^solia-health-visit-report-\d{4}-\d{2}-\d{2}\.pdf$/);
  expect(pdfPages(full.bytes)).toBe(1);
  let t = text(full.bytes);
  for (const s of ["Solia Health \xb7 Visit report", "Prepared by the patient from her own log. Not a diagnosis.", "(Patient-reported data)", "Not a diagnosis", "(CYCLE TIMELINE)", "(SYMPTOM MAP)", "(BLEEDING)", "(TRENDS)", "(MEDICINES AND WHAT SHE IS TRYING)", "(HER QUESTIONS FOR THIS VISIT)"]) expect(t, s).toContain(s);
  expect(t).not.toContain("(HER DAY NOTES)");
  fs.mkdirSync("e2e/shots", { recursive: true });
  fs.writeFileSync("e2e/shots/visit-report.pdf", full.bytes);

  // switch the symptom map off and her notes on: the screen and the file both follow
  await inc.getByRole("checkbox", { name: "Symptom map" }).click();
  await inc.getByRole("checkbox", { name: /My day notes/ }).click();
  await expect(card.locator('[data-sec="visit-report-symptoms"]')).toHaveCount(0);
  await expect(card.locator('[data-sec="visit-report-notes"]')).toHaveCount(1);
  const cut = await download(page, card.getByRole("button", { name: /Download visit report/ }));
  await page.waitForTimeout(600);
  expect(requests, "requests while the visit report was made").toEqual([]);
  expect(pdfPages(cut.bytes)).toBe(1);
  t = text(cut.bytes);
  expect(t).not.toContain("(SYMPTOM MAP)");
  expect(t).toContain("(HER DAY NOTES)");
  expect(t).toContain("(CYCLE TIMELINE)");

  // the free Appointment PDF is still there, still one page, and the detailed report still sits under it
  const free = page.locator(".pdfcard");
  await expect(free.locator(".pdfin")).toHaveText("A one-page clinician summary, made on this device. Free, always.");
  const freeFile = await download(page, free.getByRole("button", { name: /Download PDF/ }));
  expect(freeFile.name).toMatch(/^solia-health-summary-/);
  expect(pdfPages(freeFile.bytes)).toBe(1);
  await expect(page.locator("#detailed-report")).toHaveAttribute("data-state", "on");

  // the ticks are not saved: leaving and coming back starts from the same state
  await gotoSegment(page, "Patterns");
  await gotoSegment(page, "Report");
  await expect(page.locator("#visit-report").getByRole("checkbox", { name: /My day notes/ })).toHaveAttribute("aria-checked", "false");
  await expect(page.locator("#visit-report").getByRole("checkbox", { name: "Symptom map" })).toHaveAttribute("aria-checked", "true");
});

test("without Pro the longer ranges are marked Pro and change nothing; Menopause has no cycle sections (gallery)", async ({ page }) => {
  await gotoGallery(page, { stage: "cycle" });
  const free = page.locator("#dg-visit-free");
  const range = free.getByRole("group", { name: "Time covered" });
  await expect(range.getByRole("button")).toHaveText(["1 month", "3 months", "6 monthsPro", "12 monthsPro", "AllPro"]);
  for (const name of ["6 months Pro", "12 months Pro", "All Pro"]) {
    const b = range.getByRole("button", { name });
    await expect(b).toHaveAttribute("aria-haspopup", "dialog");
    await expect(b).not.toHaveAttribute("aria-pressed", /.*/);
    await b.click();
    await expect(free).toHaveAttribute("data-range", "3");
  }
  await range.getByRole("button", { name: "1 month" }).click();
  await expect(free).toHaveAttribute("data-range", "1");
  await expect(free.locator(".prep-covers")).toContainText(/days logged of (28|29|30|31)$/);
  // the marked-taken counts are part of the Pro detailed report: not offered here
  await expect(free.getByRole("checkbox", { name: /Days I marked them taken/ })).toHaveCount(0);
  await expect(free.getByRole("checkbox", { name: /My day notes/ })).toHaveAttribute("aria-checked", "false");
  const file = await download(page, free.getByRole("button", { name: /Download visit report/ }));
  expect(pdfPages(file.bytes)).toBe(1);

  // with Pro and a seven-month log: every range, flow by period day, and the marked-taken tick
  const on = page.locator("#dg-visit-on");
  await on.getByRole("group", { name: "Time covered" }).getByRole("button", { name: "6 months" }).click();
  await expect(on).toHaveAttribute("data-range", "6");
  expect(await on.locator(".ptl-row").count()).toBeGreaterThanOrEqual(5);
  await on.getByRole("button", { name: "Bleeding", exact: true }).click();
  expect(await on.locator(".pflow li").count()).toBeGreaterThanOrEqual(3);
  await on.getByRole("checkbox", { name: /Days I marked them taken/ }).click();
  await on.getByRole("button", { name: "Medicines and what I'm trying", exact: true }).click();
  await expect(on.locator('[data-sec="dg-visit-on-meds"] .prep-lines li').first()).toContainText(/Marked taken or done on \d+ of \d+ days? answered\.|No days answered\./);

  // Menopause: cycles are not tracked, so no timeline and no bleeding; the map runs by week
  const meno = page.locator("#dg-visit-meno");
  await expect(meno.locator(".pfig dt")).toHaveText(["Most logged", "Days logged", "Range covered"]);
  await expect(meno.getByRole("button", { name: "Cycle timeline", exact: true })).toHaveCount(0);
  await expect(meno.getByRole("button", { name: "Bleeding", exact: true })).toHaveCount(0);
  await expect(meno.locator(".consentopt > span:last-child")).toHaveText(["Symptom map", "Trends", "Medicines and what I'm trying", "Days I marked them taken · starts off", "My questions for the visit", "My day notes · starts off"]);
  await meno.locator(".pmap-row").first().click();
  await expect(meno.locator(".prep-detail")).toContainText(/, week of [A-Z][a-z]{2} \d+: /);
  await expect(meno.getByRole("button", { name: "Later week" })).toBeVisible();
});
