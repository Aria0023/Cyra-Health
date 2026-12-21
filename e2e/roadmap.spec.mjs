/* Care roadmap actions (2026-12-21, src/lib/schedule.js): nothing is marked done for her; an item opens to its usual
   weeks and her own dates; she marks it done, scheduled or skipped; a scheduled item is an appointment on Home with the
   same controls; "Add to my calendar" downloads a discreet .ics file made in the page. */
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { register } from "./lib/onboard.mjs";
import { gotoTab, openHomeMore } from "./lib/nav.mjs";

const iso = (plusDays) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + plusDays); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const card = (page, name) => page.locator(".plancard", { hasText: name });

test("week 30: earlier items are 'not marked', never 'done'; done, skip and bring back work", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: iso(70) }); // 30 weeks
  await gotoTab(page, "Patterns");
  await expect(page.locator(".plancard .ppill", { hasText: "done" })).toHaveCount(0);
  const scan = card(page, "Anatomy scan");
  await expect(scan.locator(".ppill")).toHaveText("not marked");
  await scan.getByRole("button", { name: "Details and what you can do" }).click();
  await expect(scan).toContainText("Usual time: weeks 18–22. For you, that is");
  await expect(scan).toContainText("Your care team's schedule wins");
  await expect(scan).toContainText("If it happened, mark it done");
  await scan.getByRole("button", { name: "Mark done" }).click();
  await scan.getByLabel("Day it was done").fill(iso(-60));
  await scan.getByRole("button", { name: "Save" }).click();
  await expect(scan.locator(".ppill")).toContainText("done");
  await expect(scan.locator(".planline")).toContainText("Done on");
  await expect(page.locator(".rsec.tri", { hasText: "Second trimester" })).toContainText("1 of 5 done");
  // Skip another, then bring it back
  const quad = card(page, "Serum screen");
  await quad.getByRole("button", { name: "Details and what you can do" }).click();
  await quad.getByRole("button", { name: "Skip, not for me" }).click();
  await expect(quad.locator(".ppill")).toHaveText("skipped");
  await quad.getByRole("button", { name: "Bring it back" }).click();
  await expect(quad.locator(".ppill")).toHaveText("not marked");
  // Kept after a reload
  await page.waitForTimeout(1500); // the debounced autosave
  await page.reload();
  await gotoTab(page, "Patterns");
  await expect(card(page, "Anatomy scan").locator(".ppill")).toContainText("done");
});

test("schedule an item: it shows on Home → Appointments, and the calendar file is discreet unless she asks", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: iso(70) });
  await gotoTab(page, "Patterns");
  const tdap = card(page, "Tdap vaccine"); // weeks 27–36: in its window at 30, and the card that starts open
  await expect(tdap.locator(".ppill")).toHaveText("in window");
  await tdap.getByRole("button", { name: "Schedule" }).click();
  await tdap.getByLabel("Day", { exact: true }).fill(iso(5));
  await tdap.getByLabel("Time (optional)").fill("14:30");
  await tdap.getByRole("button", { name: "Save" }).click();
  await expect(tdap.locator(".ppill")).toHaveText("scheduled");
  await expect(tdap.locator(".planline")).toContainText("at 2:30 pm");
  const [dl] = await Promise.all([page.waitForEvent("download"), tdap.getByRole("button", { name: "Add to my calendar" }).click()]);
  expect(dl.suggestedFilename()).toBe(`solia-health-calendar-${iso(5)}.ics`);
  const text = fs.readFileSync(await dl.path(), "utf8");
  expect(text).toContain("SUMMARY:Appointment");
  expect(text).not.toMatch(/Tdap|vaccine/i);
  expect(text).toContain(`DTSTART:${iso(5).replace(/-/g, "")}T143000`);
  await tdap.getByLabel("Use its real name in my calendar").check();
  const [dl2] = await Promise.all([page.waitForEvent("download"), tdap.getByRole("button", { name: "Add to my calendar" }).click()]);
  expect(fs.readFileSync(await dl2.path(), "utf8")).toContain("SUMMARY:Tdap vaccine");
  // The web app has no plan reminders: it says so instead of offering a switch
  await expect(page.locator(".planremind")).toContainText("Reminders for these are in the phone app");
  // The same entry on Home, with the same controls
  await gotoTab(page, "Home");
  await openHomeMore(page);
  await page.getByRole("button", { name: /^Appointments/ }).click();
  const appt = page.locator("#home-appts .apptitem", { hasText: "Tdap vaccine" });
  await expect(appt).toContainText("2:30 pm");
  await appt.getByRole("button", { name: "Options for Tdap vaccine" }).click();
  await appt.getByRole("button", { name: "It didn't happen" }).click();
  await expect(page.locator("#home-appts .apptitem")).toHaveCount(0);
  await gotoTab(page, "Patterns");
  await expect(card(page, "Tdap vaccine").locator(".ppill")).toHaveText("skipped");
});

test("no due date: weeks only, a prompt for the due date, and marks still work; the vitamin item says where to get it", async ({ page }) => {
  await register(page, { stage: "Pregnant" });
  await gotoTab(page, "Patterns");
  const scan = card(page, "Dating ultrasound");
  await scan.getByRole("button", { name: "Details and what you can do" }).click();
  await expect(scan).toContainText("Usual time: weeks 8–12.");
  await expect(scan).not.toContainText("For you, that is");
  await expect(scan).toContainText("Add your due date in You → Profile to see these weeks as dates.");
  await scan.getByRole("button", { name: "Mark done" }).click();
  await scan.getByRole("button", { name: "Save" }).click(); // today by default
  await expect(scan.locator(".ppill")).toContainText("done");
  const fol = card(page, "Folate + vaccines");
  await fol.getByRole("button", { name: "Details and what you can do" }).click();
  await expect(fol).toContainText("From a pharmacy, or ask your care team which one suits you.");
  await expect(fol).toContainText("not medical advice");
  await expect(fol.getByRole("button", { name: "Schedule" })).toHaveCount(0); // nothing to book
});

test("cycle stage: an appointment can be marked done, set aside and put back, and added to the calendar", async ({ page }) => {
  await register(page);
  await openHomeMore(page);
  await page.getByRole("button", { name: /^Appointments/ }).click();
  const panel = page.locator("#home-appts");
  await panel.getByLabel("Appointment date").fill(iso(9));
  await panel.getByLabel("With whom (optional)").fill("Dr Lee");
  await panel.getByRole("button", { name: "Add", exact: true }).click();
  // Every stage has the day-before reminder by its appointments; the web app says where it lives instead of a switch
  await expect(panel.locator(".apptremind")).toContainText("Reminders for these are in the phone app");
  const appt = panel.locator(".apptitem", { hasText: "Dr Lee" });
  await appt.getByRole("button", { name: "Options for Dr Lee" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), appt.getByRole("button", { name: "Add to my calendar" }).click()]);
  const text = fs.readFileSync(await dl.path(), "utf8");
  expect(text).toContain("SUMMARY:Appointment"); expect(text).not.toContain("Dr Lee");
  expect(text).toContain(`DTSTART;VALUE=DATE:${iso(9).replace(/-/g, "")}`);
  await appt.getByRole("button", { name: "It didn't happen" }).click();
  await expect(panel.locator(".apptitem")).toHaveCount(0);
  await expect(panel).toContainText("Set aside");
  await panel.getByRole("button", { name: "Put it back" }).click();
  await expect(panel.locator(".apptitem", { hasText: "Dr Lee" })).toHaveCount(1);
});
