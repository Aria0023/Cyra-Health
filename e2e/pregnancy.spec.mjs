/* Pregnancy completeness (2026-12-21, src/lib/pregnancy.js): the week comes only from her due date (no due date, no
   week), weeks + days and the week note, the due date worked out from her last period, the four new symptom chips and
   the timed count of 10 movements. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab } from "./lib/nav.mjs";

const iso = (plusDays) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + plusDays); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

test("no due date: no week is invented anywhere, and the app asks for one", async ({ page }) => {
  await register(page, { stage: "Pregnant" });
  await expect(page.locator(".homehero")).toContainText("Add your due date");
  await expect(page.locator(".homehero")).not.toContainText(/Week \d/);
  await gotoTab(page, "Body");
  await expect(page.locator(".pregnodue")).toContainText("Add your due date to see your week");
  await expect(page.locator("main")).not.toContainText(/papaya|Second trimester|weeks to go/);
  await page.getByRole("button", { name: "Add my due date" }).click();
  await expect(page.locator(".yousub h1")).toHaveText("Your profile");
});

test("with a due date: weeks + days, trimester, time to go and this week's note with its source", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: iso(123) }); // 157 days in: 22 weeks + 3 days
  await expect(page.locator(".homehero")).toContainText("Week 22");
  await gotoTab(page, "Body");
  await expect(page.locator(".pregweek")).toHaveText("22 weeks + 3 days");
  await expect(page.locator(".pregmeta")).toContainText("Second trimester");
  await expect(page.locator(".pregmeta")).toContainText("17 weeks and 4 days to go");
  const card = page.locator(".readcard");
  await expect(card).toContainText("This week · Week 22");
  await expect(card).toContainText("Movement you can feel");
  await card.getByText("About this note").click();
  await card.getByRole("button", { name: "Where the lengths come from" }).click();
  await expect(card).toContainText("Office on Women's Health");
  await expect(card.getByRole("link", { name: /Open “Stages of pregnancy” on womenshealth\.gov/ })).toHaveAttribute("href", "https://womenshealth.gov/pregnancy/youre-pregnant-now-what/stages-pregnancy");
  for (const s of ["Leg cramps", "Nosebleeds", "Stuffy nose", "Heart flutters"]) await expect(page.locator(".chips .chip", { hasText: s })).toBeVisible();
});

test("the due date can be worked out from the first day of her last period, in About you", async ({ page }) => {
  await register(page, { stage: "Pregnant" });
  await gotoTab(page, "Body");
  await page.getByRole("button", { name: "Add my due date" }).click();
  // "Add my due date" opens "Your answers" and "Your pregnancy" and puts the cursor in the field
  await expect(page.getByLabel("When is your baby due? (optional)")).toBeFocused();
  await page.getByRole("button", { name: "Work it out from my last period" }).click();
  await page.getByLabel("First day of your last period").fill(iso(-157));
  await expect(page.locator(".duefrom [role=status]")).toContainText("Estimated due date:");
  await expect(page.locator(".aboutyou")).toContainText("If your midwife or doctor gives you a date");
  await expect(page.getByLabel("When is your baby due? (optional)")).toHaveValue(iso(123));
  await gotoTab(page, "Body");
  await expect(page.locator(".pregweek")).toHaveText("22 weeks + 3 days");
});

test("timed count: ten taps end the count, every tap is saved at once, and the reduced-movement line is always there", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: iso(60) });
  await gotoTab(page, "Body");
  const card = page.locator(".viewpanel .kickcard");
  await expect(card).toContainText("call your maternity unit or care team straight away");
  await expect(card).toContainText("Every tap is saved on this device as you go");
  await card.getByRole("button", { name: "Time 10 movements" }).click();
  await expect(card.locator(".kickrun")).toContainText("0 of 10");
  const kick = card.getByRole("button", { name: /Kick!/ });
  for (let i = 0; i < 10; i++) await kick.click();
  await expect(card.locator(".kicklist li")).toHaveCount(1);
  await expect(card.locator(".kicklist li")).toContainText("10 movements in 0 minutes");
  await expect(card.locator(".kickcount b")).toHaveText("10");
  await expect(card.getByRole("button", { name: "Time 10 movements" })).toBeVisible();
  // Stopping early keeps what was counted and says so
  await card.getByRole("button", { name: "Time 10 movements" }).click();
  await kick.click();
  await card.getByRole("button", { name: "Stop timing" }).click();
  await expect(card.locator(".kicklist li")).toHaveCount(2);
  await expect(card.locator(".kicklist li").last()).toContainText("1 movement in 0 minutes (stopped early)");
  // A mis-tap can be taken back
  await kick.click();
  await expect(card.locator(".kickcount b")).toHaveText("12");
  await card.getByRole("button", { name: "Undo last tap" }).click();
  await expect(card.locator(".kickcount b")).toHaveText("11");
  // Nothing was "saved" by hand, and it is all still there after a reload
  await page.waitForTimeout(1500); // the autosave settles (it runs at once when the app is hidden)
  await page.reload();
  await expect(page.locator(".navpill")).toBeVisible();
  await gotoTab(page, "Body");
  await expect(page.locator(".viewpanel .kickcard .kicklist li")).toHaveCount(2);
  await expect(page.locator(".viewpanel .kickcard .kickcount b")).toHaveText("11");
});

test("kicks are one tap from Home and from the + sheet, and a timed count survives closing the app", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: iso(60) });
  // Home: Kicks is the first quick-log tile in pregnancy
  const tile = page.locator(".quicklog").getByRole("button", { name: /Kicks/ });
  await expect(tile).toBeVisible();
  await tile.click();
  const sheet = page.getByRole("dialog", { name: "Kick counter" });
  await expect(sheet).toContainText("call your maternity unit or care team straight away");
  const kick = sheet.getByRole("button", { name: /Kick!/ });
  await kick.click();
  await kick.click();
  await expect(sheet.locator(".kickcount b")).toHaveText("2");
  await sheet.getByRole("button", { name: "Time 10 movements" }).click();
  await kick.click();
  await expect(sheet.locator(".kickrun")).toContainText("1 of 10");
  // "Closing the app" mid-count: the count and the day's total are still there
  await page.waitForTimeout(1500); // the autosave settles (it runs at once when the app is hidden)
  await page.reload();
  await expect(page.locator(".navpill")).toBeVisible();
  await expect(page.locator(".quicklog").getByRole("button", { name: /Kicks/ })).toContainText("Logged");
  // The + sheet offers it too
  await page.getByRole("button", { name: "Log something" }).click();
  await page.getByRole("dialog", { name: "Log something" }).getByRole("button", { name: "Kicks" }).click();
  const again = page.getByRole("dialog", { name: "Kick counter" });
  await expect(again.locator(".kickcount b")).toHaveText("3");
  await expect(again.locator(".kickrun")).toContainText("1 of 10");
  await again.getByRole("button", { name: "Stop timing" }).click();
  await expect(again.locator(".kicklist li")).toContainText("1 movement in 0 minutes (stopped early)");
  // The day's entry was made without "Save today": the pregnancy log shows the same count
  await again.getByRole("button", { name: "Open the full pregnancy log" }).click();
  await expect(page.locator(".viewpanel .kickcard .kickcount b")).toHaveText("3");
});

test("the Kicks tile and log item are pregnancy only", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  await expect(page.locator(".quicklog").getByRole("button", { name: /Kicks/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Log something" }).click();
  await expect(page.getByRole("dialog", { name: "Log something" }).getByRole("button", { name: "Kicks" })).toHaveCount(0);
});
