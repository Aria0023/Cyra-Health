/* The Home cycle wheel as a phase ribbon (2026-12-22, components/CycleWheel.jsx; spec §3.5n): the slider still works by
   keys, by the 44px buttons and by a tap; everything written on the ring is also in words; the motion is off under
   reduced motion; and it fits a 360px and a 320px phone. Screenshots land in the test's output folder. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { mockApi, newApiState } from "./lib/api.mjs";
import { gotoGallery } from "./lib/nav.mjs";

const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

test("Home: the ribbon wheel says in words what it draws, and moves by keys, buttons and taps", async ({ page }, info) => {
  await register(page, { stage: "My Cycle", pcos: "no", });
  const dial = page.getByRole("slider", { name: /Cycle day/ });
  await expect(dial).toBeVisible();
  // the harness build carries a demo log, so today's cycle day is read from the wheel, not assumed
  const N = Number(await dial.getAttribute("aria-valuenow"));
  expect(N).toBeGreaterThan(2);
  await expect(dial).toHaveAttribute("aria-valuetext", new RegExp(`^Day ${N}, .+, today\\. `));
  // the centre: phase, day, the length the estimate uses, the countdown (decoration; the words are in the lists below)
  const mid = page.locator(".herowheel .cw-mid");
  await expect(mid.locator("b")).toHaveText(`Day ${N}`);
  await expect(mid.locator(".cw-of")).toHaveText(/^of about \d+$/);
  await expect(mid.locator(".cw-count")).toHaveText(/^(Period (in about \d+ days?|any day now)|Later than usual)$/);
  await expect(page.locator(".herowheel svg")).toHaveAttribute("aria-hidden", "true");
  // facts and legend, in words
  const facts = page.locator(".cw-facts li");
  await expect(facts.filter({ hasText: "Next period likely" })).toHaveText(/Next period likely .+ – .+/);
  await expect(facts.filter({ hasText: "Fertile window, estimated" })).toHaveText(/Fertile window, estimated .+ – .+/);
  await expect(facts.filter({ hasText: "Logged" })).toHaveText(new RegExp(`Logged \\d+ of ${N} days`));
  for (const t of ["Estimated fertile window", "Next period likely to start", "Estimated ovulation day", "Today", "Colour follows the estimated phase"]) await expect(page.locator(".cw-legend li", { hasText: t }).first()).toBeVisible();
  // Quick log still starts on the first screen
  expect((await page.locator("#quicklog-t").boundingBox()).y).toBeLessThan(844);
  await page.locator(".homehero").screenshot({ path: info.outputPath("home-wheel.png") });
  // keys
  await dial.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(dial).toHaveAttribute("aria-valuenow", String(N - 1));
  await expect(mid.locator("b")).toHaveText(`Day ${N - 1}`);
  await expect(page.locator(".cw-cap")).toContainText(`Day ${N - 1}`);
  await page.keyboard.press("Home");
  await expect(dial).toHaveAttribute("aria-valuenow", "1");
  await expect(mid.locator(".cw-eyebrow")).toHaveText("Menstrual");
  // the 44px buttons
  const later = page.getByRole("button", { name: "Later day" });
  for (const b of [later, page.getByRole("button", { name: "Earlier day" })]) { const box = await b.boundingBox(); expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44); }
  await later.click();
  await expect(dial).toHaveAttribute("aria-valuenow", "2");
  await page.getByRole("button", { name: "Back to today" }).click();
  await expect(dial).toHaveAttribute("aria-valuenow", String(N));
  // a tap on the ribbon at 3 o'clock picks a day about a quarter of the way round
  const box = await dial.boundingBox();
  const len = Number(await dial.getAttribute("aria-valuemax"));
  await page.mouse.click(box.x + box.width / 2 + (96 / 300) * box.width, box.y + box.height / 2 + 2);
  const picked = Number(await dial.getAttribute("aria-valuenow"));
  expect(Math.abs(picked - Math.round(len / 4))).toBeLessThanOrEqual(1);
  // the same as text
  await page.getByRole("button", { name: "The same as text" }).click();
  const lines = page.locator(".cw-lines li");
  await expect(lines.filter({ hasText: "Phases on the ring" })).toHaveText(/menstrual days 1 to 5, .*fertile window days \d+ to \d+, luteal/);
  await expect(lines.filter({ hasText: "Ovulation is estimated" })).toHaveText(/around day \d+ \(.+\): an estimate only\./);
  await expect(lines.filter({ hasText: "This estimate uses a cycle of about" })).toHaveCount(1);
  await expect(lines.filter({ hasText: "Not contraception" })).toHaveCount(1);
  // reduced motion (the harness default): nothing on the wheel animates, and the shimmer is not shown
  const anim = await page.locator(".herowheel").evaluate((el) => [...el.querySelectorAll(".cw-shimmer, .cw-halo, .cw-day")].map((n) => getComputedStyle(n).animationName).filter((a) => a !== "none"));
  expect(anim).toEqual([]);
  expect(await page.locator(".cw-shimmer").evaluate((n) => getComputedStyle(n).opacity)).toBe("0");
});

test("Home: with motion allowed the ribbon shimmers and today's halo breathes", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "no-preference" });
  const page = await ctx.newPage();
  await register(page, { stage: "My Cycle", pcos: "no", lastPeriod: daysAgo(11) });
  await expect(page.locator(".cw-shimmer")).toHaveCSS("animation-name", "cw-shimmer");
  await expect(page.locator(".cw-halo")).toHaveCSS("animation-name", "cw-breathe");
  await ctx.close();
});

for (const width of [360, 320]) {
  test(`Home at ${width}px: the wheel stays inside the screen and its centre text inside the disc`, async ({ browser }, info) => {
    const ctx = await browser.newContext({ viewport: { width, height: 740 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await register(page, { stage: "My Cycle", pcos: "no", lastPeriod: daysAgo(20) });
    const dial = page.getByRole("slider", { name: /Cycle day/ });
    const box = await dial.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    // the disc is 168/300 of the ring; every centre line fits its chord
    const r = (84 / 300) * box.width, cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    for (const el of await page.locator(".herowheel .cw-mid > *").all()) {
      const b = await el.boundingBox();
      if (!b || !b.width) continue;
      const far = Math.max(...[[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => Math.hypot(x - cx, y - cy)));
      expect(far, await el.textContent()).toBeLessThanOrEqual(r + 1);
    }
    await page.locator(".homehero").screenshot({ path: info.outputPath(`home-wheel-${width}.png`) });
    await ctx.close();
  });
}

test("the gallery wheels: on her period, later than usual, a day selected, short and long cycles", async ({ page }, info) => {
  await gotoGallery(page, { stage: "cycle", scheme: "light", style: "aura" });
  await expect(page.locator("#dg-wheel-period .cw-mid .cw-eyebrow")).toHaveText(/menstrual phase/i);
  await expect(page.locator("#dg-wheel-late .cw-mid .cw-count")).toHaveText("Later than usual");
  await expect(page.locator("#dg-wheel-late .cw-fact-next")).toHaveText("Next period later than your usual range");
  await expect(page.locator("#dg-wheel-picked").getByRole("slider")).toHaveAttribute("aria-valuenow", "9");
  await expect(page.locator("#dg-wheel-picked .cw-mid .cw-count")).toHaveCount(0);
  await expect(page.locator("#dg-wheel-short").getByRole("slider")).toHaveAttribute("aria-valuemax", /^2\d$/);
  await expect(page.locator("#dg-wheel-long").getByRole("slider")).toHaveAttribute("aria-valuemax", /^4\d$/);
  // phase names: every name drawn is one of ours, and the long name is only used where it fits
  for (const id of ["mid", "luteal", "period", "late", "picked", "short", "long"]) {
    const labs = await page.locator(`#dg-wheel-${id} text.cw-lab`).allTextContents();
    expect(labs.length).toBeGreaterThan(0);
    for (const l of labs) expect(["Menstrual", "Follicular", "Fertile window · est.", "Fertile", "Luteal"]).toContain(l);
    await page.locator(`#dg-wheel-${id}`).screenshot({ path: info.outputPath(`gallery-${id}.png`) });
  }
});

/* No period start yet (2026-12-23, CycleWheelGhost): the ring is a faint placeholder that says nothing about her. */
test("Home with no period start: a faint placeholder ring, words in the middle, nothing that reads as her data", async ({ page }, info) => {
  await mockApi(page, newApiState()); // a real account starts with no logs (the skip path seeds sample days)
    await register(page, { url: process.env.E2E_API_URL, stage: "Perimenopause", pcos: "no", signin: "email" });
  const hero = page.locator('.homehero[data-kind="start"]');
  const ring = hero.locator(".heroring.cw-ghost .ringwrap");
  await expect(ring).toHaveAttribute("role", "img");
  await expect(ring).toHaveAccessibleName(/^No cycle yet\. Your cycle starts here, [A-Z][a-z]+ \d+$/);
  await expect(ring.locator("svg")).toHaveAttribute("aria-hidden", "true");
  // a placeholder only: no today knob, numbers, names, marks, dots or countdown, and it is not a control
  for (const sel of [".cw-today", ".cw-halo", ".cw-num", ".cw-lab", ".cw-tag", ".cw-ovu", ".cw-dot", ".cw-mark-period", ".cw-mark-fertile", ".cw-predicted", ".cw-count"]) await expect(hero.locator(sel)).toHaveCount(0);
  await expect(page.getByRole("slider", { name: /Cycle day/ })).toHaveCount(0);
  await expect(hero.locator(".cw-panel")).toHaveCount(0);
  await expect(ring).not.toHaveAttribute("tabindex", /.*/);
  expect(Number(await hero.locator(".cw-ghost-ribbon").evaluate((g) => getComputedStyle(g).opacity))).toBeLessThan(0.5);
  // the words stay inside the raised centre, and the ring inside the screen
  const disc = await hero.locator(".cw-glass").boundingBox(), mid = await ring.locator(".ringmid b").boundingBox(), fig = await hero.locator(".heroring").boundingBox();
  expect(mid.x).toBeGreaterThanOrEqual(disc.x); expect(mid.x + mid.width).toBeLessThanOrEqual(disc.x + disc.width);
  expect(fig.x).toBeGreaterThanOrEqual(0); expect(fig.x + fig.width).toBeLessThanOrEqual(390);
  // the row under it is still the one way in
  const line = hero.locator("button.heroline");
  await expect(line).toContainText("Log a period start to see your cycle day");
  await hero.screenshot({ path: info.outputPath("empty-hero.png") });
  await line.click();
  await expect(page.locator(".viewpanel main h1")).toBeVisible();
});

test("the placeholder ring: still under reduced motion, a slow shimmer when motion is allowed", async ({ browser }) => {
  for (const [reducedMotion, name] of [["reduce", "none"], ["no-preference", "cw-shimmer"]]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion });
    const page = await ctx.newPage();
    await mockApi(page, newApiState()); // a real account starts with no logs (the skip path seeds sample days)
    await register(page, { url: process.env.E2E_API_URL, stage: "Perimenopause", pcos: "no", signin: "email" });
    await expect(page.locator(".cw-ghost .cw-ghost-shimmer")).toHaveCSS("animation-name", name);
    await ctx.close();
  }
});
