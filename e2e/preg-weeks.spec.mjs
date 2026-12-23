/* Pregnancy week by week (2026-12-23, src/lib/pregWeeks.js, components/PregWeekCard.jsx): the This week card with her
   dates, the typical length with its Open Government Licence credit (weeks 4 to 40) and Solia's own comparison, the lists with their source, what the roadmap offers around now, and the week
   browser. No due date: no card and no week. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab } from "./lib/nav.mjs";

const iso = (plusDays) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + plusDays); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

test("this week: dates for her, the typical length with its licence credit, the lists with their MedlinePlus source and the roadmap line", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: iso(123) }); // 22 weeks + 3 days
  await gotoTab(page, "Body");
  const card = page.locator(".pregwk");
  await expect(card).toContainText("This week · Week 22");
  await expect(card.locator(".pwdates")).toHaveText(/^For you: \d/);
  await expect(card).toContainText("Typical length");
  await expect(card).toContainText("about 27.8 cm (10.9 in), head to heel");
  await expect(card).toContainText("About as long as a sheet of writing paper, top to bottom.");
  await expect(card).toContainText("not a measurement of your pregnancy");
  await expect(card).toContainText("Contains public sector information licensed under the Open Government Licence v3.0.");
  const lic = card.getByRole("link", { name: /Open Government Licence v3\.0 on nationalarchives\.gov\.uk/ });
  await expect(lic).toHaveAttribute("href", "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/");
  expect((await lic.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(card).not.toContainText(/NHS/);
  await expect(card).not.toContainText(/\d\s?(kg|g)\b/);
  await expect(card.getByText("What is usually developing")).toBeHidden();
  await card.getByRole("button", { name: "More about week 22" }).click();
  await expect(card.getByText("What is usually developing")).toBeVisible();
  await expect(card).toContainText("What you may notice");
  await expect(card).toContainText("To ask at your next visit");
  await expect(card).toContainText("Often offered around now");
  await expect(card).toContainText("Anatomy scan (weeks 18–22)");
  await expect(card).toContainText("Source: MedlinePlus (U.S. National Library of Medicine)");
  await card.getByRole("button", { name: /about this note/i }).click();
  await expect(card.getByRole("link", { name: /Open the article on MedlinePlus\.gov/ })).toHaveAttribute("href", "https://medlineplus.gov/ency/article/002398.htm");
  await expect(card.getByRole("link", { name: /Common symptoms during pregnancy.*MedlinePlus\.gov/ })).toHaveAttribute("href", "https://medlineplus.gov/ency/patientinstructions/000583.htm");
  await expect(card).not.toContainText(/papaya|banana|mango|tulip|your baby is the size/i);
  await expect(card.locator("svg.pwart")).toHaveAttribute("aria-hidden", "true");
  await expect(card.getByRole("button", { name: "Back to this week" })).toHaveCount(0);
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
  await expect(card).toContainText("about 11.6 cm (4.6 in), head to bottom");
  await expect(card).toContainText("About as long as a pocket comb.");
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
  await expect(card).toContainText("about 3 to 4 kg (6.6 to 8.8 lb)");
  await expect(card).not.toContainText("About as long as");
});

test("no due date: no week card, nothing invented", async ({ page }) => {
  await register(page, { stage: "Pregnant" });
  await gotoTab(page, "Body");
  await expect(page.locator(".pregwk")).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText(/Typical length|About as long as/);
});
