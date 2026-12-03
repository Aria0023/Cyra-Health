/* The detailed report (Pro, src/lib/detailedReport.js, components/DetailedReportCard.jsx), in the harness build (no
   server; proDev = Pro; the demo seed's 75 days):
   - Patterns → Report shows the card under the free Appointment PDF, which is unchanged and still one page;
   - the period picker (3 months to start), the "Questions to ask" list she can change, and "Make detailed PDF": a
     multi-page file with her questions in it, made with NO network request of any kind;
   - the write-up tick is not offered when no write-up is saved; in the gallery (a card handed a saved write-up) it is
     off to start and adds one page when ticked;
   - without Pro (the gallery's state: both e2e bundles are Pro) the card is one line and "See Pro", nothing else;
   - the Pro sheet lists "A detailed doctor report" and no longer lists a richer PDF as planned; not in Pregnancy,
     which has no Report screen. */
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

test("Pro: the card sits under the free PDF; the period, the questions and a multi-page PDF made with no network request", async ({ page }) => {
  await register(page, { stage: "Perimenopause", pcos: "no" });
  await gotoTab(page, "Patterns");
  await gotoSegment(page, "Report");
  // the free card is unchanged and comes first
  const free = page.locator(".pdfcard");
  await expect(free.locator(".pdfin")).toHaveText("A one-page clinician summary, made on this device. Free, always.");
  const card = page.locator("#detailed-report");
  await expect(card).toHaveAttribute("data-state", "on");
  await expect(card.getByRole("heading", { level: 2 })).toHaveText("Detailed report");
  await expect(card.locator(".vchip")).toHaveText("Pro");
  expect(await page.evaluate(() => { const a = document.querySelector(".pdfcard"), q = document.querySelector(".qcard:not(.dcard)"), d = document.querySelector("#detailed-report"); return !!(a.compareDocumentPosition(d) & 4) && !!(q.compareDocumentPosition(d) & 4); })).toBe(true);
  await expect(card).toContainText("Made on this device. Nothing is sent to make it, and it leaves your device only if you share the file yourself.");

  // the period: 3 months to start; picking another changes what is covered
  const period = card.getByRole("group", { name: "Period to cover" });
  await expect(period.getByRole("button")).toHaveText(["1 month", "3 months", "6 months", "12 months"]);
  await expect(period.getByRole("button", { name: "3 months" })).toHaveAttribute("aria-pressed", "true");
  const covers = card.locator(".dcovers");
  await expect(covers).toContainText(/days logged of (89|90|91|92)$/);
  await period.getByRole("button", { name: "12 months" }).click();
  await expect(covers).toContainText(/days logged of 36[56]$/);
  await period.getByRole("button", { name: "3 months" }).click();

  // the questions: starters phrased as questions; she changes one, removes one and adds her own
  const qs = card.getByRole("group", { name: "Questions to ask" });
  const boxes = qs.getByRole("textbox");
  const n = await boxes.count();
  expect(n).toBeGreaterThanOrEqual(2);
  for (const v of await boxes.evaluateAll((els) => els.map((e) => e.value))) expect(v).toMatch(/\?$/);
  await expect(boxes.nth(n - 1)).toHaveValue("If we try something, how will we know in a few months whether it's working?");
  await expect(qs.getByRole("button", { name: "Start again from the suggestions" })).toHaveCount(0);
  await boxes.first().fill("E2E: could my thyroid be checked?");
  await qs.getByRole("button", { name: `Remove question ${n}` }).click();
  await qs.getByRole("button", { name: "Add a question" }).click();
  await qs.getByRole("textbox", { name: `Question ${n}` }).fill("E2E: what would you look at first?");
  await expect(qs.getByRole("button", { name: "Start again from the suggestions" })).toBeVisible();

  // no saved write-up in this build: the tick is not offered at all
  await expect(card.getByRole("checkbox", { name: "Include my latest weekly write-up" })).toHaveCount(0);

  // making the file: no request of any kind (the PDF writer is in the bundle; the file is a blob on this device)
  const requests = [];
  page.on("request", (r) => { const u = r.url(); if (!u.startsWith("blob:") && !u.startsWith("data:")) requests.push(`${r.method()} ${u}`); });
  const made = await download(page, card.getByRole("button", { name: /Make detailed PDF/ }));
  await expect(page.locator(".toast")).toContainText("Detailed PDF downloaded");
  await page.waitForTimeout(600);
  expect(requests, "requests while the detailed PDF was made").toEqual([]);
  expect(made.name).toMatch(/^solia-health-detailed-\d{4}-\d{2}-\d{2}\.pdf$/);
  expect(pdfPages(made.bytes)).toBeGreaterThanOrEqual(3); // the summary and cycles, the symptoms and daily tables, the questions
  const t = text(made.bytes);
  expect(t.startsWith("%PDF-1.4")).toBe(true);
  for (const s of ["Solia Health \xb7 Detailed report", "(CYCLES)", "(SYMPTOMS)", "(SLEEP, MOOD AND MOVEMENT)", "(MEDICINES AND SUPPLEMENTS)", "(QUESTIONS TO ASK)", "E2E: could my thyroid be checked?", "E2E: what would you look at first?", "Observations, not a diagnosis.", "Prepared by the patient from her own log. Not a diagnosis."]) expect(t, s).toContain(s);
  expect(t).not.toContain("If we try something, how will we know"); // the one she removed
  expect(t).not.toContain("WRITE-UP");
  expect(t).not.toMatch(/\((PCOS|POTS|GLUCOSE)\)/); // no module is on
  fs.mkdirSync("e2e/shots", { recursive: true });
  fs.writeFileSync("e2e/shots/detailed-report.pdf", made.bytes);

  // "Start again from the suggestions" brings the starters back
  await qs.getByRole("button", { name: "Start again from the suggestions" }).click();
  await expect(qs.getByRole("textbox").first()).not.toHaveValue("E2E: could my thyroid be checked?");

  // the free PDF is still the one-page file
  const freeFile = await download(page, free.getByRole("button", { name: /Download PDF/ }));
  expect(freeFile.name).toMatch(/^solia-health-summary-/);
  expect(pdfPages(freeFile.bytes)).toBe(1);
});

test("the PCOS section is in the file only with the module on", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "yes" });
  await gotoTab(page, "Patterns");
  await gotoSegment(page, "Report");
  const card = page.locator("#detailed-report");
  await card.getByRole("button", { name: "What's in it" }).click();
  await expect(card.locator(".dcontents li")).toContainText(["Cycles", "Symptoms", "Sleep, mood and movement", "Medicines and supplements", "PCOS", "Questions to ask"]);
  const made = await download(page, card.getByRole("button", { name: /Make detailed PDF/ }));
  const t = text(made.bytes);
  expect(t).toContain("(PCOS)");
  expect(t).toContain("Values as entered; Solia Health does not interpret lab results.");
  expect(t).toContain("Associations to raise with your clinician, not a diagnosis or medical advice.");
});

test("without Pro the card is one line and See Pro; with a saved write-up the tick is off and adds one page", async ({ page }) => {
  await gotoGallery(page);
  const locked = page.locator("#dg-detail-pro");
  await expect(locked).toHaveAttribute("data-state", "pro");
  await expect(locked.locator(".vchip")).toHaveText("Pro");
  await expect(locked.locator(".dline")).toHaveText("A longer PDF for your appointment, covering up to 12 months, made on this device. It's part of Pro. The one-page Appointment PDF above stays free.");
  await expect(locked.getByRole("button")).toHaveText(["See Pro"]);
  await expect(locked.getByRole("textbox")).toHaveCount(0);
  expect((await locked.textContent()) || "").not.toMatch(/\b(left|hurry|only today|last chance)\b/i);

  const on = page.locator("#dg-detail-on");
  const tick = on.getByRole("checkbox", { name: "Include my latest weekly write-up" });
  await expect(tick).toHaveAttribute("aria-checked", "false");
  await expect(on).toContainText("Your saved weekly write-up stays out of the PDF unless this is ticked.");
  const requests = [];
  page.on("request", (r) => { const u = r.url(); if (!u.startsWith("blob:") && !u.startsWith("data:")) requests.push(u); });
  const without = await download(page, on.getByRole("button", { name: /Make detailed PDF/ }));
  expect(text(without.bytes)).not.toContain("Hot flashes came up on 9 days.");
  await tick.click();
  await expect(tick).toHaveAttribute("aria-checked", "true");
  await expect(on).toContainText("Your saved write-up goes on its own page, marked as written by the AI. It's copied from this device; nothing is sent to make the PDF.");
  const withIt = await download(page, on.getByRole("button", { name: /Make detailed PDF/ }));
  expect(pdfPages(withIt.bytes)).toBe(pdfPages(without.bytes) + 1);
  expect(text(withIt.bytes)).toContain("Hot flashes came up on 9 days.");
  expect(text(withIt.bytes)).toContain("Written by the AI from the counts she chose to send. Not a diagnosis; not reviewed by a clinician.");
  expect(requests, "requests while the PDFs were made").toEqual([]);
});

test("the Pro sheet lists the detailed report where the Report screen exists, and nothing about a richer PDF as planned", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  await page.locator("header.mast .planbadge").click();
  const sheet = page.locator("#pro-sheet");
  await expect(sheet.locator(".prolist li b")).toContainText(["A detailed doctor report"]);
  await expect(sheet.locator(".prolist")).toContainText("Made on this device; nothing is sent to make it. Part of Pro, never a separate charge.");
  await expect(sheet.locator(".pronone")).toHaveCount(0);
  await expect(sheet.locator(".proplanned li")).toHaveText(["Your own experiments, beyond the starter ones", "Medicine and supplement reminders"]);
});

test("Pregnancy has no Report screen, so its Pro sheet does not list the detailed report", async ({ page }) => {
  await register(page, { stage: "Pregnant" });
  await page.locator("header.mast .planbadge").click();
  const sheet = page.locator("#pro-sheet");
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(".prolist")).not.toContainText("A detailed doctor report");
});
