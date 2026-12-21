/* axe-core on Bring your history (docs/plans/import-history.md): the entry on registration's cycle step, the card on
   You → Privacy & your data, the preview, the done state and the error, light and dark, Aura (default) and Soft.
   Targets are checked at 44px. 0 violations. The file is synthetic. */
import { test, expect } from "@playwright/test";
import { makeZip } from "./lib/zipfix.mjs";
import AxeBuilder from "@axe-core/playwright";
import { register } from "./lib/onboard.mjs";
import { gotoYou, setStyle } from "./lib/nav.mjs";
import { settled } from "./lib/settle.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const audit = async (page, name) => {
  await settled(page);
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(bad, `${name}: axe violations`).toEqual([]);
};
const targets = async (page, sel, name) => {
  const small = await page.locator(sel).evaluateAll((els) => els.filter((el) => el.offsetParent !== null).map((el) => { const r = el.getBoundingClientRect(); return { t: (el.textContent || el.getAttribute("aria-label") || el.type || "").trim().slice(0, 30), h: Math.round(r.height) }; }).filter((x) => x.h < 44));
  expect(small, `${name}: targets under 44px`).toEqual([]);
};
const iso = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const file = () => ({ name: "measurements.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify([
  ...[140, 139, 138, 112, 111, 110].map((n, i) => ({ type: "period", date: iso(n), value: { option: i % 3 === 1 ? "very_heavy" : "medium" } })),
  { type: "pain", date: iso(140), value: [{ option: "period_cramps" }] },
  { type: "period", date: "1980-01-01", value: { option: "light" } },
])) });
const CTRL = "button, input, .disclosure";

for (const scheme of ["light", "dark"]) {
  test(`Bring your history on You: empty, error, preview, done, ${scheme}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await register(page, { stage: "My Cycle", pcos: "no" });
    for (const style of ["Aura", "Soft"]) {
      await setStyle(page, style);
      await gotoYou(page, "Privacy & your data");
      const card = page.locator("#you-history");
      await card.getByRole("button", { name: "How to get your file" }).click();
      await audit(page, `card ${style} ${scheme}`);
      await targets(page, `#you-history :is(${CTRL})`, `card ${style} ${scheme}`);
      await card.getByLabel("Your export file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{nope") });
      await expect(card.getByRole("alert")).toBeVisible();
      await audit(page, `error ${style} ${scheme}`);
      await card.getByLabel("Your export file").setInputFiles(file());
      await expect(card.getByRole("region", { name: "What we found" })).toBeVisible();
      await audit(page, `preview ${style} ${scheme}`);
      await targets(page, `#you-history :is(${CTRL})`, `preview ${style} ${scheme}`);
      if (style === "Aura") {
        await card.getByRole("button", { name: /^Add \d+ days to my log$/ }).click();
        await expect(card.getByRole("status")).toBeVisible();
        await audit(page, `done ${style} ${scheme}`);
        await targets(page, `#you-history :is(${CTRL})`, `done ${style} ${scheme}`);
      } else await card.getByRole("button", { name: /Cancel|Back/ }).click();
    }
    await ctx.close();
  });

  test(`Bring your history on registration's cycle step, ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(`${process.env.E2E_URL}/`);
    await page.getByRole("button", { name: "Get started" }).click();
    await page.getByRole("button", { name: "Continue for now" }).click();
    await page.locator(".stagecard", { hasText: "My Cycle" }).first().click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("button", { name: "No", exact: true }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await audit(page, `cycle step closed ${scheme}`);
    await page.getByRole("button", { name: "Coming from another app? Bring your history" }).click();
    await audit(page, `cycle step open ${scheme}`);
    await targets(page, `#reg-history :is(${CTRL}), [aria-controls="reg-history"]`, `cycle step open ${scheme}`);
    await page.locator("#reg-history").getByLabel("Your export file").setInputFiles(file());
    await expect(page.getByRole("region", { name: "What we found" })).toBeVisible();
    await audit(page, `cycle step preview ${scheme}`);
    await page.getByRole("button", { name: /^Add \d+ days to my log$/ }).click();
    await expect(page.locator("#reg-history").getByRole("status")).toBeVisible();
    await audit(page, `cycle step done ${scheme}`);
    await ctx.close();
  });
  /* The locked-zip steps (2026-12-21, src/lib/zipRead.js): the password field, its error, and the due-date offer. */
  test(`a locked zip on registration's pregnancy step: password, error, due date, ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(`${process.env.E2E_URL}/`);
    await page.getByRole("button", { name: "Get started" }).click();
    await page.getByRole("button", { name: "Continue for now" }).click();
    await page.locator(".stagecard", { hasText: "Pregnant" }).first().click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("button", { name: "Coming from another app? Bring your history" }).click();
    const panel = page.locator("#reg-history");
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 90);
    const due = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const zip = makeZip([{ name: "pregnancy.json", text: JSON.stringify([{ dueDate: due, endReason: null }]), password: "s3cret", descriptor: true }, { name: "user.json", text: JSON.stringify({ email: "someone@example.com", analyticsId: "x" }), password: "s3cret", descriptor: true }]);
    await panel.getByLabel("Your export file").setInputFiles({ name: "ClueDataDownload.zip", mimeType: "application/zip", buffer: Buffer.from(zip) });
    await expect(panel.getByRole("region", { name: "This zip file is locked" })).toBeVisible();
    await audit(page, `password step ${scheme}`);
    await targets(page, `#reg-history :is(${CTRL})`, `password step ${scheme}`);
    await panel.getByLabel("Password for the zip file").fill("wrong");
    await panel.getByRole("button", { name: "Open the file" }).click();
    await expect(panel.getByRole("alert")).toBeVisible();
    await audit(page, `password error ${scheme}`);
    await panel.getByLabel("Password for the zip file").fill("s3cret");
    await panel.getByRole("button", { name: "Open the file" }).click();
    await expect(panel.getByRole("button", { name: "Use this due date" })).toBeVisible();
    await audit(page, `due date offer ${scheme}`);
    await targets(page, `#reg-history :is(${CTRL})`, `due date offer ${scheme}`);
    await ctx.close();
  });
}
