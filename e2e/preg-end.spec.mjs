/* "My pregnancy has ended" (spec §3.5q): the way in, the sheet, every pregnancy surface gone, reload, undo, delete. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoYou, gotoSegment, openHomeMore, openLog, closeSheet, toast } from "./lib/nav.mjs";

const iso = (plusDays) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + plusDays); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const BABY = /\bbaby\b|\bdue\b|trimester|\bkicks?\b|week 2[0-9]|pregnan|weeks? to go|roadmap/i;
const sheet = (page) => page.locator("#pregend-sheet");
const row = (page) => page.locator("#you-pregend");
const openRow = async (page) => { await gotoYou(page, "Your profile"); await row(page).getByRole("button").click(); await expect(sheet(page)).toBeVisible(); };

// what is on screen (closed general help, such as "When to leave one out", is not)
const clean = (page) => expect.poll(() => page.locator(".viewpanel").innerText()).not.toMatch(BABY);

async function noPregnancyAnywhere(page) {
  await gotoTab(page, "Home"); await openHomeMore(page);
  await clean(page);
  await expect(page.locator(".homehero")).toHaveAttribute("data-kind", "calm");
  await gotoTab(page, "Body");
  await expect(page.locator(".pregwk")).toHaveCount(0);
  await clean(page);
  await gotoSegment(page, "Calendar");
  await clean(page);
  await expect(page.locator(".viewpanel")).toContainText("They start again after you log a new period.");
  await gotoSegment(page, "Cycles");
  await clean(page);
  await gotoTab(page, "Mind"); await clean(page);
  await gotoTab(page, "Patterns"); await clean(page);
  const log = await openLog(page); await expect(log).not.toContainText(/kick/i); await closeSheet(page);
  await gotoTab(page, "You"); await clean(page);
}

test("the whole flow: cancel, confirm, nothing left on screen, reload, choose, undo", async ({ page }) => {
  test.setTimeout(120000);
  await register(page, { stage: "Pregnant", dueDate: iso(123) });
  await expect(page.locator(".viewpanel")).not.toContainText("My pregnancy has ended"); // never on Home
  const log = await openLog(page); await log.getByRole("button", { name: /kick/i }).click();
  await page.locator(".v2sheet .cta-kick").click(); await closeSheet(page);
  await gotoTab(page, "Home");

  // cancel changes nothing
  await openRow(page);
  await expect(sheet(page).getByRole("heading", { name: "My pregnancy has ended" })).toBeFocused();
  await expect(sheet(page)).toContainText("Nothing you logged is deleted.");
  await sheet(page).getByRole("button", { name: "Cancel" }).click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.locator("#you-stage")).toContainText("Pregnancy");

  await openRow(page);
  await sheet(page).getByRole("button", { name: "Turn off pregnancy tracking" }).click();
  await expect(sheet(page).getByRole("heading", { name: "Pregnancy tracking is off" })).toBeFocused();
  await expect(sheet(page)).not.toContainText(/trying to conceive|sorry/i);
  await expect(sheet(page)).toContainText("Get medical help right away");
  // help lines: US first, then UK, each a plain call or text link
  const lines = sheet(page).locator(".pelines:visible a");
  const hrefs = () => lines.evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  await sheet(page).getByRole("button", { name: "Someone to talk to" }).click();
  await expect(lines).toHaveCount(4);
  const elsewhere = sheet(page).locator(".pelines + p:visible");
  await expect(elsewhere).toHaveText(/^Outside the US and UK, ask your doctor or midwife/);
  expect(await hrefs()).toEqual(["tel:988", "tel:+18338526262", "tel:116123", "sms:85258"]);
  await expect(sheet(page).getByRole("link", { name: "National Maternal Mental Health Hotline, 1-833-852-6262" })).toBeVisible();
  await sheet(page).getByRole("button", { name: "Someone to talk to" }).click();
  await expect(lines).toHaveCount(0);
  await sheet(page).getByRole("button", { name: "If you have had a loss" }).click();
  await expect(lines).toHaveCount(3);
  await expect(elsewhere).toHaveText(/^Outside the US and UK, ask your doctor or midwife/);
  expect(await hrefs()).toEqual(["tel:+18338526262", "tel:03030036464", "tel:08000147800"]);
  await expect(sheet(page).getByRole("link", { name: /^US support after a pregnancy loss, listed on nichd\.nih\.gov/ })).toBeVisible();
  await sheet(page).getByRole("button", { name: /^Not now/ }).click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.locator("#you-stage")).toContainText("Not chosen yet");
  await noPregnancyAnywhere(page);
  await gotoTab(page, "Home"); await expect(page.locator(".homehero")).toContainText("Here when you want it");

  // the Shop, saved or not
  await page.locator(".shopbtn").click();
  await expect(page.locator(".viewpanel h1")).toBeVisible();
  await expect(page.locator(".viewpanel")).not.toContainText(/prenatal|pregnancy|ovulation|trying to conceive/i);

  await page.waitForTimeout(1800); // the record's autosave
  await page.reload(); await expect(page.locator(".navpill")).toBeVisible();
  await noPregnancyAnywhere(page);

  // what she logged is still there, and she can choose
  await openRow(page);
  await sheet(page).getByRole("button", { name: "What you logged in pregnancy" }).click();
  await expect(sheet(page).locator(".peentries li")).toHaveCount(1);
  await expect(sheet(page).locator(".peentries")).toContainText("1 kick");
  await sheet(page).getByRole("button", { name: /^My Cycle/ }).click();
  await expect(toast(page)).toContainText("My Cycle is on");
  await gotoTab(page, "Home"); await expect(page.locator(".homehero")).toContainText("No predictions for now");

  // undo: the weeks and the kicks come back
  await openRow(page);
  await sheet(page).getByRole("button", { name: "Undo: turn pregnancy tracking back on" }).click();
  await expect(page.locator("#you-stage")).toContainText("Pregnancy");
  await gotoTab(page, "Home"); await expect(page.locator(".homehero")).toContainText("Week 22");
  await gotoTab(page, "Body"); await expect(page.locator(".pregwk")).toContainText("This week · Week 22");
});

test("the way out is also beside the stage questions and the due date; a period she logs starts predictions again", async ({ page }) => {
  await register(page, { stage: "My Cycle", lastPeriod: iso(-100) });
  await gotoYou(page, "Your profile");
  await expect(row(page)).toHaveCount(0); // only in Pregnancy
  await page.locator("#you-stage").getByRole("button").click();
  await expect(page.getByRole("button", { name: "My pregnancy has ended" })).toHaveCount(0);
  await page.getByRole("button", { name: "Yes", exact: true }).click();
  await expect(page.locator(".homehero")).toContainText("Add your due date");
  await gotoYou(page, "Your profile");
  await page.getByRole("button", { name: "Your answers" }).click();
  await page.getByRole("button", { name: "Your pregnancy" }).click();
  await expect(page.locator("#you-about").getByRole("button", { name: "My pregnancy has ended" })).toBeVisible();
  await page.locator("#you-stage").getByRole("button").click();
  await page.getByRole("button", { name: "My pregnancy has ended" }).click();
  await sheet(page).getByLabel("The date it ended (optional)").fill(iso(-20));
  await sheet(page).getByRole("button", { name: "Turn off pregnancy tracking" }).click();
  await sheet(page).getByRole("button", { name: /^My Cycle/ }).click();
  await gotoTab(page, "Home");
  await expect(page.locator(".homehero")).toContainText("No predictions for now"); // not from the sign-up answer
  const log = await openLog(page); await log.getByRole("button", { name: /period/i }).click();
  await page.locator(".v2sheet, .viewpanel").getByRole("button", { name: "Medium", exact: true }).first().click();
  const save = page.getByRole("button", { name: /^Save/ }).first(); if (await save.count()) await save.click();
  await gotoTab(page, "Home");
  await expect(page.locator(".homehero")).toContainText("Day 1");
});

test("Delete everything takes it too", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: iso(100) });
  await openRow(page);
  await sheet(page).getByRole("button", { name: "Turn off pregnancy tracking" }).click();
  await sheet(page).getByRole("button", { name: /^Not now/ }).click();
  await gotoYou(page, "Privacy & your data");
  await page.getByRole("button", { name: "Delete everything" }).first().click();
  await page.getByRole("button", { name: /yes, delete|delete everything/i }).last().click();
  await expect(page.getByRole("button", { name: "Get started" })).toBeVisible({ timeout: 15000 });
  await register(page, { stage: "My Cycle", lastPeriod: iso(-10) });
  await expect(page.locator(".homehero")).toHaveAttribute("data-kind", "cycle"); // a prediction again: nothing of the ending is left
  await gotoYou(page, "Your profile"); await expect(row(page)).toHaveCount(0);
});
