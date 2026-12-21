/* MedlinePlus summaries (2026-12-21, lib/medlineplus.js). Demo build, which carries the devGallery flag, so the bundled
   placeholder topics are listed (a shipping build lists only imported NLM text). Opening a summary sends nothing; only her
   tap on the link opens medlineplus.gov, in a new tab with no opener and no referrer. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoYou, gotoSegment } from "./lib/nav.mjs";

const SHOTS = process.env.MP_SHOTS || "";

test("You → Learn lists MedlinePlus topics; a summary shows the credit, address, date and a link that leaves only on her tap", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const mp = [];
  await ctx.route("https://medlineplus.gov/**", (r) => { mp.push(r.request().url()); return r.fulfill({ status: 200, contentType: "text/html", body: "<title>stub</title>" }); });
  const page = await ctx.newPage();
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoYou(page, "Help & about");
  const card = page.locator("#you-learn");
  const sec = card.locator(".mpsection");
  await expect(sec.getByRole("heading", { name: "Health topics from MedlinePlus" })).toBeVisible();
  await expect(sec).toContainText("Reading one sends nothing.");
  await expect(sec).toContainText("Source: MedlinePlus.gov, U.S. National Library of Medicine");
  const rows = sec.locator(".learnrow");
  expect(await rows.count()).toBeGreaterThanOrEqual(8);
  await expect(rows.first()).toContainText("Menstruation"); // My Cycle: her stage's topics first
  for (const b of await rows.all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await sec.getByRole("button", { name: /Endometriosis/ }).click();
  const sheet = page.getByRole("dialog", { name: "Endometriosis" });
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(".mpnote")).toContainText("Placeholder");
  await expect(sheet).toContainText("Source: MedlinePlus.gov, U.S. National Library of Medicine");
  await expect(sheet).toContainText("https://medlineplus.gov/endometriosis.html");
  await expect(sheet).toContainText("Date not added yet");
  await expect(sheet).toContainText("This is general information, not a diagnosis.");
  await expect(sheet).toContainText("Leaves Solia Health and opens medlineplus.gov in your browser. MedlinePlus sees that visit; nothing from your log is sent.");
  await expect(sheet).toContainText("isn't affiliated with or endorsed by the National Library of Medicine");
  const link = sheet.getByRole("link", { name: /Read the full topic on MedlinePlus\.gov \(leaves Solia Health/ });
  await expect(link).toHaveAttribute("href", "https://medlineplus.gov/endometriosis.html");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  await expect(link).toHaveAttribute("target", "_blank");
  expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/medline-summary-1.png` });
  expect(mp, "nothing goes to MedlinePlus before her tap").toEqual([]);
  const [tab] = await Promise.all([ctx.waitForEvent("page"), link.click()]);
  await tab.waitForLoadState();
  expect(tab.url()).toBe("https://medlineplus.gov/endometriosis.html");
  expect(await tab.evaluate(() => [window.opener, document.referrer])).toEqual([null, ""]);
  expect(mp).toEqual(["https://medlineplus.gov/endometriosis.html"]);
  await tab.close();
  await sheet.getByRole("button", { name: /^Close/ }).click();
  await expect(page.locator("#learn-sheet")).toHaveCount(0);
  await ctx.close();
});

test("the matching Learn explainer and an answer from Ask's library offer the summary; urgent answers never do", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const off = [];
  const page = await ctx.newPage();
  page.on("request", (r) => { if (/medlineplus\.gov|nlm\.nih\.gov/.test(r.url())) off.push(r.url()); });
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoYou(page, "Help & about");
  await page.locator("#you-learn").getByRole("button", { name: /Irregular cycles and PCOS basics/ }).click();
  await page.locator("#learn-sheet").getByRole("button", { name: "More on Polycystic Ovary Syndrome from MedlinePlus" }).click();
  await expect(page.getByRole("dialog", { name: "Polycystic Ovary Syndrome" })).toContainText("https://medlineplus.gov/polycysticovarysyndrome.html");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/medline-summary-2.png` });
  await page.locator("#learn-sheet").getByRole("button", { name: /^Close/ }).click();
  await gotoTab(page, "Mind"); await gotoSegment(page, "Journey");
  const ask = page.locator("#ask");
  await ask.getByLabel("Your question").fill("Could my cramps be endometriosis?");
  await ask.getByRole("button", { name: "Ask", exact: true }).click();
  const more = ask.locator(".askmp .learnlink");
  await expect(more).toHaveCount(2);
  await expect(more.nth(1)).toContainText("Read more from MedlinePlus: Endometriosis");
  await more.nth(1).click();
  await expect(page.getByRole("dialog", { name: "Endometriosis" })).toBeVisible();
  await page.locator("#learn-sheet").getByRole("button", { name: /^Close/ }).click();
  await ask.getByLabel("Your question").fill("I'm soaking a pad every hour with my period");
  await ask.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(ask.locator(".askurgent")).toBeVisible();
  await expect(ask.locator(".askmp")).toHaveCount(0);
  expect(off, "no request to MedlinePlus or NLM").toEqual([]);
  await ctx.close();
});
