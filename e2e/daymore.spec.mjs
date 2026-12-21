/* "More about today" (src/lib/dayMore.js, components/DayMore.jsx): sex, feeling unwell and her own tags on a cycle
   day, saved on the entry and shown on the Logs card; the extra symptoms she can add from "Your symptoms", with its
   search box; nothing is sent anywhere. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab } from "./lib/nav.mjs";

test("More about today saves on the day and shows on the Logs card; the pill check stays hidden without a Pill profile", async ({ page }) => {
  const sent = [];
  page.on("request", (r) => { if (!["GET", "HEAD"].includes(r.method())) sent.push(`${r.method()} ${r.url()}`); });
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoTab(page, "Body");
  const toggle = page.locator('button[aria-controls="daymore"]');
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  const panel = page.locator("#daymore");
  await expect(panel).toBeVisible();
  await expect(panel.getByText("Today's pill")).toHaveCount(0);
  await panel.getByRole("button", { name: "Unprotected", exact: true }).click();
  await panel.getByRole("button", { name: "Cold or flu", exact: true }).click();
  await panel.getByLabel("New tag").fill("night shift");
  await panel.getByRole("button", { name: "Add", exact: true }).click();
  await expect(panel.getByRole("button", { name: "night shift", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Save today's check-in" }).click();
  await gotoTab(page, "Body");
  const row = page.locator('.logrow[data-row="more"]');
  await expect(row).toContainText("Unprotected sex");
  await expect(row).toContainText("unwell: cold or flu");
  // the saved answers come back in the form, with the panel open
  await expect(page.locator("#daymore").getByRole("button", { name: "Unprotected", exact: true })).toHaveAttribute("aria-pressed", "true");
  // tapping a choice again clears it
  await page.locator("#daymore").getByRole("button", { name: "Unprotected", exact: true }).click();
  await expect(page.locator("#daymore").getByRole("button", { name: "Unprotected", exact: true })).toHaveAttribute("aria-pressed", "false");
  expect(sent, "nothing is sent by logging").toEqual([]);
});

test("Your symptoms: search finds an extra symptom, adding it puts a chip on the check-in with its guidance line", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoTab(page, "Body");
  await page.getByRole("button", { name: "more detail" }).click();
  await expect(page.locator(".chips").getByRole("button", { name: /Burning when peeing/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Edit symptoms" }).click();
  const sheet = page.locator("#sym-sheet");
  await sheet.getByLabel("Search symptoms").fill("pee");
  await expect(sheet.locator("#sym-search-n")).toContainText("1 match");
  await sheet.getByRole("button", { name: "Add Burning when peeing" }).click();
  await sheet.getByLabel("Search symptoms").fill("zzzz");
  await expect(sheet.locator("#sym-search-n")).toContainText("Nothing by that name");
  await sheet.getByRole("button", { name: "Done", exact: true }).click();
  const chip = page.locator(".chips").getByRole("button", { name: /Burning when peeing/ });
  await expect(chip).toBeVisible();
  await chip.click();
  await expect(page.getByText("commonly a urinary infection")).toBeVisible();
});
