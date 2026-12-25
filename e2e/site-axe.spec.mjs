/* axe-core on every website page (docs/plans/website.md Task 2), light and dark, at 320, 390 and 1280px, with the questions
   closed and then open: 0 violations and no sideways scroll. Runs in the axe project (npm run e2e:axe).
   The site's backgrounds are gradients, and axe leaves text over a gradient as "needs review", so its contrast rule
   passes only the text on flat surfaces. The rest is measured from the page's own pixels (e2e/lib/contrast.mjs): every
   line of text on every page must reach WCAG AA against the worst pixel behind it. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { SITE_PAGES as DEFAULT_PAGES, SIGNUP_HOME, WIDTHS, SCHEMES, inGroups, openSitePage } from "./lib/site.mjs";
import { startFlagsServer } from "./lib/serve.mjs";

/* Every website page, plus the front page of the one build with the launch-list form switched on (owner, 2026-12-17;
   e2e/lib/serve.mjs FLAGS_BUILD_ENV), so the form is audited like everything else. */
const SITE_PAGES = [...DEFAULT_PAGES, SIGNUP_HOME];
let flags;
test.beforeAll(async () => { test.setTimeout(240_000); flags = await startFlagsServer(); process.env.E2E_FLAGS_SITE_URL = flags.site; });
test.afterAll(async () => { await flags?.stop(); });
import { measuredContrast } from "./lib/contrast.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];

for (const scheme of SCHEMES) {
  for (const width of WIDTHS) for (const [group, pages] of inGroups(SITE_PAGES)) {
    test(`website ${scheme} at ${width}px, ${group}: no axe violations, no sideways scroll`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      for (const p of pages) {
        await openSitePage(page, p);
        await expect(page.getByRole("region", { name: "Privacy notice" }), `${p.id}: the privacy notice is on the page while it is audited`).toBeVisible();
        for (const open of [false, true]) {
          if (open) { if (!(await page.locator("details").count())) break; await page.evaluate(() => { for (const d of document.querySelectorAll("details")) d.open = true; }); }
          const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
          const bad = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
          expect(bad, `${p.id} ${scheme} ${width}${open ? " (questions open)" : ""}: axe violations`).toEqual([]);
          // axe's contrast rule ran on the page's text: passed on flat surfaces, or left "needs review" over the gradients
          // (a page with no flat surface, since the header's web-app button went, has only those), which is why every
          // line is then measured from the pixels below
          expect([...r.passes, ...r.incomplete].some((x) => x.id === "color-contrast"), `${p.id}: contrast was checked`).toBe(true);
        }
        // every line of text, the open answers included, against the pixels really behind it
        // (measured at the end of the page, where the privacy notice rests under the footer and lies over no other text;
        // its own lines are measured there with the rest)
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        expect(await page.evaluate(() => document.querySelector("footer").getBoundingClientRect().bottom <= document.getElementById("notice").getBoundingClientRect().top + 1), `${p.id}: the notice is clear of the page while contrast is measured`).toBe(true);
        const contrast = await measuredContrast(page);
        expect(contrast.checked, `${p.id}: lines of text measured`).toBeGreaterThan(15);
        expect(contrast.failures.map((f) => `${f.ratio}:1 (needs ${f.need}) "${f.text}" ${f.tag}`), `${p.id} ${scheme} ${width}: text below AA contrast, measured`).toEqual([]);
        const sideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        expect(sideways, `${p.id} ${scheme} ${width}: sideways scroll`).toBe(false);
      }
    });
  }
}

/* ---- design/light-glow: the light scheme moves (pools of colour drift behind the hero, the dots on its arc
   travel, the "Best value" badge shimmers). The audits above run with reduced motion, so they see the
   still page only. Here the motion is on and stopped at five moments of the drift: every line of text must still reach
   AA against the pixels behind it, and the page must never scroll sideways. ---- */
for (const width of WIDTHS) {
  test(`website light at ${width}px with motion on: text keeps AA contrast and nothing scrolls sideways at any moment of the drift`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    for (const home of [DEFAULT_PAGES[0], SIGNUP_HOME]) {
      await openSitePage(page, home);
      expect(await page.evaluate(() => document.getAnimations().length), "the light scheme moves").toBeGreaterThan(3);
      for (const at of [0, 0.25, 0.5, 0.75, 1]) {
        await page.evaluate((t) => {
          for (const a of document.getAnimations()) { a.pause(); a.currentTime = a.effect.getComputedTiming().duration * t; }
          // at once (with motion on the page scrolls smoothly): measured at the end of the page, where the notice lies over no text
          window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
        }, at);
        expect(await page.evaluate(() => document.querySelector("footer").getBoundingClientRect().bottom <= document.getElementById("notice").getBoundingClientRect().top + 1), "the notice is clear of the page while contrast is measured").toBe(true);
        const contrast = await measuredContrast(page);
        expect(contrast.checked, "lines of text measured").toBeGreaterThan(15);
        expect(contrast.failures.map((f) => `${f.ratio}:1 (needs ${f.need}) "${f.text}" ${f.tag}`), `${home.id} light ${width} at ${at} of the drift: text below AA contrast, measured`).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), `light ${width} at ${at} of the drift: sideways scroll`).toBe(false);
      }
    }
  });
}
/* ---- end design/light-glow ---- */
