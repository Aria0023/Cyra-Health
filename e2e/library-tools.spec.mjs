/* The Library in every life stage and with the PCOS module (2026-12-24, spec §3.5r): what the index lists and what it must
   not, one topic per stage through all five parts and the jump to help, search inside her stage, and every kind of tool on
   the screen it names. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoYou } from "./lib/nav.mjs";
import { LIBRARY, topicsFor } from "../src/lib/library/topics.js";
import { toolsFor } from "../src/lib/library.js";

const daysAhead = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const lib$ = (page) => page.locator("main.libpage");
const part = (page, name) => lib$(page).getByRole("tab", { name, exact: true });
const openLibrary = async (page) => { await gotoYou(page, "Help & about"); await page.getByRole("button", { name: "Open the Library" }).click(); await expect(lib$(page).locator(".librow").first()).toBeVisible(); };
const openTopic = async (page, id) => { await openLibrary(page); await lib$(page).locator(`#lib-row-${id}`).click(); await expect(lib$(page).getByRole("heading", { level: 1, name: LIBRARY.find((t) => t.id === id).title, exact: true })).toBeFocused(); };

const tab = (name) => async (page) => { await expect(page.getByRole("tab", { name, exact: true })).toHaveAttribute("aria-selected", "true"); await expect(lib$(page)).toHaveCount(0); };
const focused = (nav, sel) => async (page) => { await tab(nav)(page); await expect(page.locator(sel).first()).toBeFocused(); await expect(page.locator(sel).first()).toBeInViewport(); };
const sheet = (id) => async (page) => { await expect(page.locator(id)).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.locator(id)).toHaveCount(0); await expect(lib$(page)).toBeVisible(); };
/* Where each target must land. */
const LANDS = {
  report: async (page) => { await tab("Patterns")(page); await expect(page.locator(".prep")).toBeVisible(); },
  "open:flow": focused("Body", "#bodypanel button"),
  "open:note": async (page) => { await tab("Body")(page); await expect(page.locator("#day-note")).toBeFocused(); },
  "open:symptom-list": async (page) => { await tab("Body")(page); await expect(page.locator("#sym-sheet")).toBeVisible(); await expect(page.locator("#sym-sheet")).toContainText("Bladder urgency"); },
  "open:fertility": focused("Body", ".fertsigns button"),
  "open:ovulation-test": focused("Body", '[aria-labelledby="fert-opk-lab"] button'),
  "open:pregnancy-test": focused("Body", ".ptestrow button"),
  "open:fertility-summary": focused("Patterns", ".fertsum"),
  "open:fertile-reminder": focused("You", "#cr-fertile-b"),
  "open:period-reminder": focused("You", "#cr-period-b"),
  "open:calendar": async (page) => { await tab("Body")(page); await expect(page.locator(".cal, .calgrid, [class*='cal']").first()).toBeVisible(); await expect(page.locator(".viewpanel h1").first()).toContainText(/20\d\d/); },
  "open:cycles": async (page) => { await tab("Body")(page); await expect(page.locator(".viewpanel h1").first()).toContainText(/cycles/i); },
  "open:home-cycle": focused("Home", ".cw-dial"),
  "open:mood": focused("Mind", ".moodbtn"),
  "open:connection": async (page) => { await tab("Mind")(page); await expect(page.locator(".viewpanel h1").first()).toHaveText("Connection"); },
  "open:visits": focused("Home", '#home-appts input[type="date"]'),
  "open:trying": focused("Home", "#home-meds input"),
  "open:questions": focused("Patterns", "#q-new"),
  "open:fatigue": focused("Body", 'input.slider[aria-label^="Fatigue,"]'),
  "open:week": focused("Body", ".pregwk .pwtitle .rsec"),
  "open:sleep": sheet("#sleep-sheet"), "open:move": sheet("#move-sheet"), "open:kicks": sheet("#kick-sheet"), "open:pcos": sheet("#pcos-sheet"),
  "open:test-results": async (page) => { await expect(page.locator("#pcos-sheet .labkinds button").first()).toBeInViewport(); await sheet("#pcos-sheet")(page); },
  "open:heat-sleep": async (page) => { await tab("Patterns")(page); await expect(page.locator('[data-key="sleep:hf"], #learn-h').first()).toBeVisible(); },
  "open:cycle-length": async (page) => { await tab("Patterns")(page); await expect(page.locator('[data-key="pcos:pcos-cycle-length"]')).toBeVisible(); },
};
const lands = (target) => LANDS[target]
  || (target.startsWith("log:") ? focused("Body", `.chip[data-sym="${target.slice(4)}"]`)
    : target.startsWith("patterns:") ? async (page) => { await tab("Patterns")(page); await expect(page.locator(`[data-key="cycle:${target.slice(9)}"], #learn-h`).first()).toBeVisible(); }
      : target.startsWith("practice:") ? async (page) => { const d = page.getByRole("dialog"); await expect(d).toBeVisible(); await page.keyboard.press("Escape"); await expect(d).toHaveCount(0); await expect(lib$(page)).toBeVisible(); } : null);

const WHO = [
  { name: "My Cycle", reg: { stage: "My Cycle", pcos: "no" }, key: "periods", topic: "heavy-periods", search: ["period", 5] },
  { name: "Trying to conceive", reg: { stage: "Trying to conceive", pcos: "no" }, key: "ttc", topic: "using-ovulation-tests", search: ["pregnan", 2] },
  { name: "Pregnant", reg: { stage: "Pregnant", dueDate: daysAhead(100) }, key: "preg", topic: "your-babys-movements", search: ["sleep", 1] },
  { name: "Perimenopause", reg: { stage: "Perimenopause", pcos: "no" }, key: "peri", topic: "hot-flashes", search: ["sleep", 1] },
  { name: "Menopause", reg: { stage: "Menopause & beyond", pcos: "no" }, key: "peri", who: { meno: true }, topic: "vaginal-dryness", search: ["sleep", 1] },
  { name: "PCOS in My Cycle", reg: { stage: "My Cycle", pcos: "yes" }, key: "periods", who: { pcos: true }, topic: "pcos-blood-sugar", search: ["pcos", 5] },
  { name: "PCOS in Trying to conceive", reg: { stage: "Trying to conceive", pcos: "yes" }, key: "ttc", who: { pcos: true }, topic: "pcos-long-gaps", search: ["pcos", 5] },
];

for (const w of WHO) {
  const mine = topicsFor(w.key, w.who), t = LIBRARY.find((x) => x.id === w.topic);
  test(`${w.name}: her topics only, search, five parts and the jump to help`, async ({ page }) => {
    await register(page, w.reg);
    await openLibrary(page);
    const lib = lib$(page);
    expect(await lib.locator(".librow").evaluateAll((r) => r.map((x) => x.id.replace("lib-row-", "")).sort())).toEqual(mine.map((x) => x.id).sort());
    const box = lib.getByRole("searchbox", { name: "Search topics" });
    const [q] = w.search, hits = mine.filter((x) => x.title.toLowerCase().includes(q));
    expect(hits.length).toBeGreaterThan(0);
    await box.fill(q);
    await expect(lib.locator(".librow")).toHaveCount(hits.length);
    const other = LIBRARY.find((x) => !mine.includes(x) && !mine.some((m) => m.title === x.title));
    await box.fill(other.title); // another stage's topic is never found
    await expect(lib.locator(".librow")).toHaveCount(0);
    await box.fill("");
    await lib.locator(`#lib-row-${t.id}`).click();
    for (const name of ["Points", "What helps", "Tools", "Products", "Talk"]) {
      await part(page, name).click();
      await expect(lib.getByRole("tabpanel")).toHaveCount(1);
      await expect(lib.getByRole("tabpanel", { name })).toBeVisible();
      await expect(lib.locator(".libhelp")).toContainText(t.help.ask);
    }
    await part(page, "Tools").click();
    await expect(lib.locator(".libtool")).toHaveCount(toolsFor(t, w.key).length);
    await lib.getByRole("button", { name: t.help.link }).click();
    const see = lib.getByRole("heading", { name: "When to see a clinician" });
    await expect(see).toBeFocused(); await expect(see).toBeInViewport();
    await expect(lib.locator(".libsee li")).toHaveCount(t.seeClinician.soon.length + t.seeClinician.now.length);
    for (const line of t.seeClinician.now) await expect(lib.locator(".libsee").getByText(line, { exact: true })).toBeVisible(); // nothing behind a tap
  });

  test(`${w.name}: every tool opens the screen it names`, async ({ page }) => {
    test.setTimeout(240_000);
    await register(page, w.reg);
    const done = new Set();
    // the stage's own test topic in full, then every other kind of target once
    for (const x of [t, ...mine.filter((m) => m !== t)]) {
      for (const [sel, list] of [[".libtool", toolsFor(x, w.key)], [".libacts button", x.quick]]) {
        for (const a of list) {
          if (done.has(a.target)) continue;
          done.add(a.target);
          await openTopic(page, x.id);
          if (sel === ".libtool") await part(page, "Tools").click();
          await lib$(page).locator(`${sel}[data-target="${a.target}"]`).click();
          await test.step(`${x.id}: ${a.target}`, () => lands(a.target)(page));
        }
      }
    }
    expect(done.size).toBeGreaterThan(4);
  });
}

test("Pregnancy: no Patterns, no Report, no products and no count for baby's movements", async ({ page }) => {
  await register(page, { stage: "Pregnant", dueDate: daysAhead(100) });
  await openTopic(page, "your-babys-movements");
  const lib = lib$(page);
  await expect(lib.locator(".libown")).toHaveCount(0);
  await part(page, "Products").click();
  await expect(lib.getByRole("tabpanel")).toContainText("No products for this topic.");
  await expect(lib.locator(".shopcard")).toHaveCount(0);
  await expect(lib.locator('[data-target="report"], [data-target^="patterns:"]')).toHaveCount(0);
  await part(page, "What helps").click();
  await expect(lib.locator(".libsee h4")).toHaveText(["Make an appointment if", "Get medical help right away if", "Also call right away if"]);
  await expect(lib.locator(".libsee ul").nth(1).locator("li")).toHaveCount(3);
});

test("A topic's explainer opens the Learn sheet; a topic with nothing for her stage in the Shop says so", async ({ page }) => {
  await register(page, { stage: "Perimenopause", pcos: "no" });
  await openTopic(page, "changing-periods-in-perimenopause");
  const lib = lib$(page);
  await lib.locator('.libmore [data-learn="peri"]').click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await part(page, "Products").click();
  await expect(lib.getByRole("tabpanel")).toContainText("No products for this topic.");
});

test("With the topics' file missing, the page says so and Try again works", async ({ page }) => {
  let block = true;
  await page.route(/\/assets\/Library-[^/]+\.js$/, (r) => (block ? r.abort() : r.continue()));
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoYou(page, "Help & about");
  await page.getByRole("button", { name: "Open the Library" }).click();
  await expect(lib$(page).getByRole("status")).toContainText("The Library didn't open.");
  block = false;
  await lib$(page).getByRole("button", { name: "Try again" }).click();
  await expect(lib$(page).locator("#lib-row-cramps")).toBeVisible();
});
