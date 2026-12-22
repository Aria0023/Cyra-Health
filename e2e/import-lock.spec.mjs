/* Bring your history locks with the logging once the free week is over (owner decision 2026-12-22, lib/trial.js
   canImportHistory, spec §3.5l "Who"). The e2e build has the free-week gate on (trialGate) and no store. During the
   free week the card is the file picker as before; after it, without Pro, it shows one line, what stays hers, the Pro
   chip and "See what Pro adds". Days brought in during the free week are still there afterwards. The file is SYNTHETIC. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoYou } from "./lib/nav.mjs";

const pad = (n) => String(n).padStart(2, "0");
const day = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const file = (from) => ({ name: "periods.csv", mimeType: "text/csv", buffer: Buffer.from(`date,flow\n${[0, 1, 2, 3].map((k) => { const d = new Date(from); d.setDate(d.getDate() + k); return `${day(d)},medium`; }).join("\n")}\n`) });
const statLine = (page) => page.locator('#you-privacy [data-fact="days"]');

test("free week: the import is open; after it, without Pro, it is locked and what she brought in stays", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoYou(page, "Privacy & your data");
  const card = page.locator("#you-history");
  await expect(card.getByLabel("Your export file")).toBeVisible();
  await expect(card.getByRole("button", { name: "See what Pro adds" })).toHaveCount(0);
  await expect(card.locator(".vchip.v-pro")).toHaveCount(0);
  const before = (await statLine(page).textContent()).match(/(\d+) days logged/);
  await card.getByLabel("Your export file").setInputFiles(file(new Date(Date.now() - 200 * 86400000)));
  await card.getByRole("button", { name: "Add 4 days to my log" }).click();
  await expect(card.getByRole("status")).toContainText("Added 4 days.");
  const after = Number(before[1]) + 4;
  await expect(statLine(page)).toContainText(`${after} days logged`);
  await page.waitForTimeout(1500); // let the record save

  // eight days later (the clock is moved only now, so registration and the import ran on real timers)
  await page.clock.install({ time: new Date(Date.now() + 8 * 86400000) });
  await page.reload();
  await expect(page.locator("header.mast .planbadge")).toContainText("Free week over");
  await gotoYou(page, "Privacy & your data");
  await expect(card.getByRole("heading", { name: "Bring your history" })).toBeVisible();
  await expect(card.locator(".vchip.v-pro")).toHaveText("Pro");
  await expect(card).toContainText("Bringing history in from another app needs Pro now that your free week is over.");
  await expect(card).toContainText("Everything already in your log stays, including anything you brought in before. You can still open it, export it or delete it.");
  await expect(card.getByLabel("Your export file")).toHaveCount(0);
  await expect(card.locator('input[type="file"]')).toHaveCount(0);
  await expect(card.getByRole("button", { name: "How to get your file" })).toHaveCount(0);
  await expect(statLine(page)).toContainText(`${after} days logged`); // nothing was taken away
  const btn = card.getByRole("button", { name: "See what Pro adds" });
  expect((await btn.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await btn.click();
  const sheet = page.locator("#pro-sheet");
  await expect(sheet.getByRole("heading", { name: "Your free week is over" })).toBeVisible();
  await expect(sheet.locator(".prolist")).toContainText("Bring your history after your free week");
});
