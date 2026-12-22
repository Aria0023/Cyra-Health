/* Cycle reminders (2026-12-22, lib/cycleReminders.js, components/CycleReminders.jsx; spec §3.5o): three optional reminders in
   You → Devices & reminders, each off until she turns it on; the pill one only while About you says Pill; in a browser they are
   notes on Home (no request is made for them); pregnancy has none. Screenshots land in the test's output folder. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoYou, gotoTab } from "./lib/nav.mjs";

const openRem = async (page) => {
  await gotoYou(page, "Devices & reminders");
  const d = page.locator("#you-checkins").getByRole("button", { name: "Cycle reminders" });
  if ((await d.getAttribute("aria-expanded")) !== "true") await d.click();
  return page.locator("#cycle-reminders");
};

test("My Cycle: period and fertile reminders are off until turned on; the pill one appears with Pill and shows on Home", async ({ page }, info) => {
  const posts = [];
  page.on("request", (r) => { if (r.method() !== "GET") posts.push(`${r.method()} ${r.url()}`); });
  await register(page, { stage: "My Cycle", pcos: "no" });
  let box = await openRem(page);
  // two reminders offered, both off; no pill row without Pill; nothing to set until one is on
  const per = box.getByRole("button", { name: "Period coming" }), fer = box.getByRole("button", { name: "Fertile window" });
  await expect(per).toHaveAttribute("aria-pressed", "false");
  await expect(fer).toHaveAttribute("aria-pressed", "false");
  await expect(box.getByRole("button", { name: "Daily pill" })).toHaveCount(0);
  await expect(box.locator("input[type=time]")).toHaveCount(0);
  await expect(box.locator("#cr-fertile-s")).toContainText("not contraception");
  await expect(box.locator("#cr-where")).toContainText("notes on Home");
  await expect(box.getByRole("checkbox")).toHaveCount(0); // the lock-screen tick is for the phone app only
  for (const b of [per, fer]) { const bb = await b.boundingBox(); expect(bb.height).toBeGreaterThanOrEqual(44); }
  // turn the period one on: how long before and a time appear, with the defaults
  await per.click();
  await expect(per).toHaveAttribute("aria-pressed", "true");
  await expect(box.getByLabel("How long before")).toHaveValue("2");
  await expect(box.getByLabel("Time")).toHaveValue("09:00");
  await box.getByLabel("How long before").selectOption("5");
  await box.getByLabel("Time").fill("07:30");
  await page.locator("#you-checkins").screenshot({ path: info.outputPath("settings.png") });
  // it is kept across a reload
  await page.reload();
  await expect(page.locator(".navpill")).toBeVisible();
  box = await openRem(page);
  await expect(box.getByRole("button", { name: "Period coming" })).toHaveAttribute("aria-pressed", "true");
  await expect(box.getByLabel("How long before")).toHaveValue("5");
  await expect(box.getByLabel("Time")).toHaveValue("07:30");
  // About you → Pill: the pill reminder is offered
  await gotoYou(page, "Your profile");
  const about = page.locator("#you-about");
  const pill = about.getByRole("button", { name: "Pill", exact: true });
  await about.getByRole("button", { name: "Your answers" }).click();
  await about.getByRole("button", { name: "Reproductive history" }).click();
  await pill.click();
  box = await openRem(page);
  const pr = box.getByRole("button", { name: "Daily pill" });
  await expect(pr).toHaveAttribute("aria-pressed", "false");
  await pr.click();
  await box.locator("#cr-pill-time").fill("00:00");
  // Home shows the note until today's pill is marked
  await gotoTab(page, "Home");
  const notes = page.locator("#home-reminders");
  await expect(notes.getByRole("heading", { name: "Reminders" })).toBeVisible();
  await expect(notes.locator("li[data-kind=pill]")).toContainText("Today's pill isn't marked yet.");
  const go = notes.getByRole("button", { name: "Open today's check-in" });
  expect((await go.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await notes.screenshot({ path: info.outputPath("home-note.png") });
  // turning it off removes the note
  box = await openRem(page);
  await box.getByRole("button", { name: "Daily pill" }).click();
  await gotoTab(page, "Home");
  await expect(page.locator("#home-reminders li[data-kind=pill]")).toHaveCount(0);
  // nothing was sent for any of it
  expect(posts.filter((u) => /remind|push|notif/i.test(u))).toEqual([]);
});

test("Pregnancy has no cycle reminders", async ({ page }) => {
  await register(page, { stage: "Pregnant" });
  await gotoYou(page, "Devices & reminders");
  await expect(page.locator("#cycle-reminders")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cycle reminders" })).toHaveCount(0);
  await gotoTab(page, "Home");
  await expect(page.locator("#home-reminders")).toHaveCount(0);
});

test("Perimenopause: a period reminder, never a fertile-window one", async ({ page }) => {
  await register(page, { stage: "Perimenopause", pcos: "no" });
  const box = await openRem(page);
  await expect(box.getByRole("button", { name: "Period coming" })).toBeVisible();
  await expect(box.getByRole("button", { name: "Fertile window" })).toHaveCount(0);
});
