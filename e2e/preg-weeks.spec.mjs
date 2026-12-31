/* Pregnancy week by week (2026-12-23, src/lib/pregWeeks.js, components/PregWeekCard.jsx): the This week card with her
   dates, the length the Office on Women's Health states for this week or the next one it gives, with its credit and Solia's own comparison, the lists with their source, what the roadmap offers around now, and the week
   browser. No due date: no card and no week. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab } from "./lib/nav.mjs";

const iso = (plusDays) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + plusDays); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

test("this week: dates for her, the typical length with its credit, the lists with their source and the roadmap line", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: iso(123) }); // 22 weeks + 3 days
  await gotoTab(page, "Body");
  const card = page.locator(".pregwk");
  await expect(card).toContainText("This week · Week 22");
  await expect(card.locator(".pwdates")).toHaveText(/^For you: \d/);
  await expect(card).toContainText("Typical length");
  await expect(card).toContainText("By about week 24: about 12 inches (30 cm)");
  await expect(card).toContainText("That is about as long as a school ruler.");
  await expect(card).toContainText("not a measurement of your pregnancy");
  await expect(card).toContainText("Length: Office on Women's Health (U.S. Department of Health and Human Services), “Stages of pregnancy”.");
  await expect(card.getByRole("link", { name: /Open Government Licence/ })).toHaveCount(0);
  await expect(card).not.toContainText(/NHS|Open Government/);
  await expect(card).toContainText("Typical weight");
  await expect(card).toContainText("about 476 g (1 lb 1 oz)");
  await expect(card).toContainText("Most are between 412 g and 548 g (15 oz and 1 lb 3 oz).");
  await expect(card).toContainText("An estimate worked out from ultrasound measurements, not a weight on a scale.");
  await expect(card).toContainText("for your care team to read");
  await expect(card).toContainText("Weight: WHO Fetal Growth Charts, Kiserud and others, PLOS Medicine 2017, CC BY 4.0.");
  await expect(card.locator(".pwfig")).toHaveCount(2); // one length, one weight
  await expect(card).not.toContainText(/percentile|kilograms/i);
  await expect(card.getByText("What is usually developing")).toBeHidden();
  await card.getByRole("button", { name: "More about week 22" }).click();
  await expect(card.getByText("What is usually developing")).toBeVisible();
  await expect(card).toContainText("What you may notice");
  await expect(card).toContainText("To ask at your next visit");
  await expect(card).toContainText("Often offered around now");
  await expect(card).toContainText("Anatomy scan (weeks 18–22)");
  await expect(card).toContainText("Source: Office on Women's Health (U.S. Department of Health and Human Services)");
  await card.getByRole("button", { name: /about this note/i }).click();
  for (const row of ["Where the lengths come from", "Where the weights come from", "Who wrote this", "Your privacy"]) await card.getByRole("button", { name: row }).click();
  for (const link of [/Open “Stages of pregnancy” on/, /Open “About Pregnancy” on/]) { // the line on leaving the app is on screen with each link it describes
    const id = await card.getByRole("link", { name: link }).getAttribute("aria-describedby");
    await expect(page.locator(`[id="${id}"]`)).toBeVisible();
    await expect(page.locator(`[id="${id}"]`)).toContainText("Leaves Solia Health and opens womenshealth.gov or nichd.nih.gov");
  }
  await expect(card.getByText("Nothing on this card is worked out from anything you logged, and nothing is sent anywhere.")).toBeVisible();
  await expect(card.getByRole("link", { name: /Open “Stages of pregnancy” on womenshealth\.gov/ })).toHaveAttribute("href", "https://womenshealth.gov/pregnancy/youre-pregnant-now-what/stages-pregnancy");
  await expect(card).toContainText("PLoS Med 14(1): e1002220");
  await expect(card).toContainText("have not reviewed or endorsed this app");
  const art = card.getByRole("link", { name: /WHO Fetal Growth Charts article on doi\.org/ }), cc = card.getByRole("link", { name: /Creative Commons Attribution 4\.0 licence on creativecommons\.org/ });
  await expect(art).toHaveAttribute("href", "https://doi.org/10.1371/journal.pmed.1002220");
  await expect(cc).toHaveAttribute("href", "https://creativecommons.org/licenses/by/4.0/");
  for (const l of [art, cc]) expect((await l.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(card.getByRole("link", { name: /Open “Body changes and discomforts” on womenshealth\.gov/ })).toHaveAttribute("href", "https://womenshealth.gov/pregnancy/youre-pregnant-now-what/body-changes-and-discomforts");
  await expect(card.getByRole("link", { name: /Open “About Pregnancy” on nichd\.nih\.gov/ })).toHaveAttribute("href", "https://www.nichd.nih.gov/health/topics/pregnancy/conditioninfo");
  await expect(card).not.toContainText(/MedlinePlus|Encyclopedia/);
  await expect(card).not.toContainText(/papaya|banana|mango|tulip|your baby is the size/i);
  await expect(card.locator("svg.pwart")).toHaveAttribute("aria-hidden", "true");
  await expect(card.getByRole("button", { name: "Back to this week" })).toHaveCount(0);
});

test("About this note: four rows that open and close by keyboard, the weights row only with the chart's weight", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: iso(123) });
  await gotoTab(page, "Body");
  const card = page.locator(".pregwk");
  const about = card.getByRole("button", { name: /about this note/i });
  await about.focus();
  await page.keyboard.press("Enter");
  await expect(about).toHaveAttribute("aria-expanded", "true");
  const rows = [["Where the lengths come from", "how the lengths are measured"], ["Where the weights come from", "PLoS Med 14(1): e1002220"], ["Who wrote this", "Written by Solia Health from"], ["Your privacy", "nothing is sent anywhere"]];
  for (const [name, text] of rows) {
    const row = card.getByRole("button", { name }), said = card.getByText(text);
    await page.keyboard.press("Tab"); // a closed row's links are out of the tab order, so Tab goes row to row
    await expect(row).toBeFocused();
    expect(await row.evaluate((b) => b.matches(":focus-visible") && getComputedStyle(b).outlineStyle === "solid" && parseFloat(getComputedStyle(b).outlineWidth) >= 2)).toBe(true);
    expect((await row.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(row).toHaveAttribute("aria-expanded", "false");
    await expect(said).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(row).toHaveAttribute("aria-expanded", "true");
    await expect(said).toBeVisible();
    expect(await row.evaluate((b) => document.getElementById(b.getAttribute("aria-controls")).hidden)).toBe(false);
    await page.keyboard.press("Space");
    await expect(row).toHaveAttribute("aria-expanded", "false");
    await expect(said).toBeHidden();
    await expect(row).toBeFocused();
  }
  for (let i = 0; i < 13; i++) await card.getByRole("button", { name: "Next week" }).click(); // 35: no chart weight, so no row about it
  await expect(card).toContainText("Ahead · Week 35");
  await expect(card.getByRole("button", { name: "Where the lengths come from" })).toBeVisible();
  await expect(card.getByRole("button", { name: "Where the weights come from" })).toHaveCount(0);
});

test("at 320px every kind of week fits: two tiles, one tile, the long weight at birth, and no size", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await register(page, { stage: "Pregnant", dueDate: iso(123) });
  await gotoTab(page, "Body");
  const card = page.locator(".pregwk"), prev = card.getByRole("button", { name: "Previous week" }), next = card.getByRole("button", { name: "Next week" });
  const fits = async (week, tiles) => {
    await expect(card.locator(".pwtitle .rsec")).toContainText(week);
    await expect(card.locator(".pwfact")).toHaveCount(tiles);
    expect(await card.evaluate((c) => [...c.querySelectorAll("*")].filter((x) => x.clientWidth && getComputedStyle(x).display !== "inline" && x.scrollWidth > x.clientWidth + 1).map((x) => x.className)), week).toEqual([]);
    expect(await card.evaluate((c) => [c, ...c.querySelectorAll("*")].filter((x) => x.getBoundingClientRect().right > innerWidth).map((x) => x.className)), week).toEqual([]);
  };
  await fits("Week 22", 2);
  const [a, b] = await card.locator(".pwfact").evaluateAll((x) => x.map((n) => n.getBoundingClientRect().toJSON()));
  expect(a.top).toBeCloseTo(b.top, 0); expect(b.left).toBeGreaterThan(a.right); // side by side
  await prev.focus();
  for (let i = 0; i < 10; i++) await page.keyboard.press("Enter");
  await fits("Week 12", 1);
  for (let i = 0; i < 7; i++) await page.keyboard.press("Enter");
  await fits("Week 5", 1);
  for (let i = 0; i < 2; i++) await page.keyboard.press("Enter");
  await fits("Weeks 0 to 3", 0);
  await next.focus();
  for (let i = 0; i < 27; i++) await page.keyboard.press("Enter");
  await fits("Week 30", 2);
  for (let i = 0; i < 6; i++) await page.keyboard.press("Enter");
  await fits("Week 36", 1);
  for (let i = 0; i < 4; i++) await page.keyboard.press("Enter");
  await fits("Week 40", 2);
  await page.keyboard.press("Enter");
  await fits("Week 41 and after", 2);
});

test("the week browser: ahead and earlier are labelled, the ends stop, and Back returns to her week", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: iso(123) });
  await gotoTab(page, "Body");
  const card = page.locator(".pregwk");
  const next = card.getByRole("button", { name: "Next week" }), prev = card.getByRole("button", { name: "Previous week" });
  for (const b of [next, prev]) { const box = await b.boundingBox(); expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44); }
  await next.click();
  await expect(card).toContainText("Ahead · Week 23");
  await expect(card.getByRole("status")).toHaveText("Week 23, ahead");
  await expect(next).toBeFocused();
  await card.getByRole("button", { name: "Back to this week" }).click();
  await expect(card.locator(".pwtitle .rsec")).toBeFocused();
  await expect(card).toContainText("This week · Week 22");
  await prev.click();
  await expect(card).toContainText("Earlier · Week 21");
  await prev.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("Enter"); // 21 → 16
  await expect(card).toContainText("Earlier · Week 16");
  await expect(card).toContainText("At about week 16: about 4 to 5 inches (10 to 13 cm)");
  await expect(card).toContainText("That is about as long as a pocket comb.");
  await expect(card).toContainText("not a measurement of your pregnancy");
  for (let i = 0; i < 13; i++) await page.keyboard.press("Enter"); // 16 → 4 → the early page
  await expect(card).toContainText("Earlier · Weeks 0 to 3");
  await expect(prev).toBeDisabled();
  await expect(card).not.toContainText("Typical length");
  await next.focus();
  for (let i = 0; i < 38; i++) await page.keyboard.press("Enter"); // early → 4 → 41
  await expect(card).toContainText("Ahead · Week 41 and after");
  await expect(next).toBeDisabled();
  await expect(card).toContainText("Post-dates monitoring");
  await expect(card).toContainText("Typical weight");
  await expect(card).toContainText("At birth: 19 to 21 inches (48 to 53 cm)");
  await expect(card).toContainText("At birth: 6 pounds 2 ounces to 9 pounds 2 ounces (2.8 to 4.1 kg)");
  await expect(card).toContainText("Length and weight: Office on Women's Health");
});

test("one weight per card: none before week 14, and none on weeks 35 to 37 where the week note already states one", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: iso(25) }); // 36 weeks + 3 days
  await gotoTab(page, "Body");
  const card = page.locator(".pregwk");
  await expect(card).toContainText("This week · Week 36");
  await expect(card).toContainText("6 to 6½ pounds (2.7 to 2.9 kilograms)");
  await expect(card).toContainText("Typical length");
  await expect(card).not.toContainText("Typical weight");
  await expect(card).not.toContainText("WHO Fetal Growth Charts");
  await expect(card.locator(".pwfig")).toHaveCount(1);
  const next = card.getByRole("button", { name: "Next week" }), prev = card.getByRole("button", { name: "Previous week" });
  await next.click(); await next.click(); // 38
  await expect(card).toContainText("Ahead · Week 38");
  await expect(card).toContainText("about 3,186 g (7 lb)");
  await expect(card.locator(".pwfig")).toHaveCount(2);
  await prev.focus();
  for (let i = 0; i < 25; i++) await page.keyboard.press("Enter"); // 38 → 13
  await expect(card).toContainText("Earlier · Week 13");
  await expect(card).toContainText("Typical length");
  await expect(card).not.toContainText("Typical weight");
});

test("no due date: no week card, nothing invented", async ({ page }) => {
  await register(page, { stage: "Pregnant" });
  await gotoTab(page, "Body");
  await expect(page.locator(".pregwk")).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText(/Typical length|about as long as/i);
});
