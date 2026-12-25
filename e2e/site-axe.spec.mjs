/* axe-core on every website page (docs/plans/website.md Task 2), light and dark, at 320, 390 and 1280px, with the questions
   closed and then open: 0 violations and no sideways scroll. Runs in the axe project (npm run e2e:axe).
   Beside axe's own contrast rule, every line of text on every page is measured from the page's own pixels
   (e2e/lib/contrast.mjs) and must reach WCAG AA against the worst pixel behind it; and in both schemes every focus
   outline must reach 3:1 against the band it lies on. */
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
          // axe's contrast rule ran on the page's text; every line is measured from the pixels below as well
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

/* The look is still (owner, 2026-12-25: toned down): with motion allowed nothing on a page moves on its own. And the bands
   really are bands: each reaches both edges of the window, touches the next, and differs from it. */
for (const scheme of SCHEMES) for (const width of WIDTHS) {
  test(`website ${scheme} at ${width}px: bands from edge to edge, each unlike its neighbour, a focus outline that shows on every one, nothing moving`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "no-preference" });
    for (const p of SITE_PAGES) {
      await openSitePage(page, p);
      expect(await page.evaluate(() => document.getAnimations().length), `${p.id}: something moves on its own`).toBe(0);
      const r = await page.evaluate(() => {
        const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        const rgb = (css) => { probe.clearRect(0, 0, 1, 1); probe.fillStyle = css; probe.fillRect(0, 0, 1, 1); return [...probe.getImageData(0, 0, 1, 1).data]; };
        const lum = (c) => { const [r, g, b] = c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const strips = [document.querySelector(".top"), ...document.querySelectorAll(".band"), document.querySelector(".foot")];
        const boxes = strips.map((el) => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, color: getComputedStyle(el).backgroundColor, join: el.classList.contains("join"), cls: el.className }; });
        const wide = document.documentElement.clientWidth, out = [];
        boxes.forEach((b, i) => {
          if (Math.abs(b.left) > 0.5 || Math.abs(b.right - wide) > 0.5) out.push(`${b.cls}: not edge to edge`);
          if (rgb(b.color)[3] !== 255) out.push(`${b.cls}: not a solid colour`);
          if (i && Math.abs(b.top - boxes[i - 1].bottom) > 0.5) out.push(`${b.cls}: a gap above it`);
          if (i && (b.color === boxes[i - 1].color) !== b.join) out.push(`${b.cls}: the same colour as the band above it`);
        });
        // the outline each link and control would get, against the nearest painted surface it is drawn on
        const weak = []; let seen = 0;
        for (const el of document.querySelectorAll("a[href], summary, button, input")) {
          if (!el.getClientRects().length || el.classList.contains("skip")) continue;
          el.focus({ focusVisible: true, preventScroll: true });
          if (document.activeElement !== el) continue; // inside a closed answer or menu: nobody can reach it
          seen++;
          const cs = getComputedStyle(el), line = rgb(cs.outlineColor);
          let up = el.parentElement;
          while (up && rgb(getComputedStyle(up).backgroundColor)[3] !== 255) up = up.parentElement;
          const on = rgb(getComputedStyle(up || document.body).backgroundColor), got = ratio(line.slice(0, 3), on.slice(0, 3));
          if (cs.outlineStyle === "none" || parseFloat(cs.outlineWidth) < 3 || got < 3) weak.push(`${(el.textContent || el.id).trim().slice(0, 30)}: ${cs.outlineStyle} ${got.toFixed(2)}`);
        }
        return { out, weak, seen };
      });
      expect(r.out, `${p.id} ${scheme} ${width}`).toEqual([]);
      expect(r.seen, `${p.id}: links and controls measured`).toBeGreaterThan(8);
      expect(r.weak, `${p.id} ${scheme} ${width}: focus outlines under 3:1`).toEqual([]);
    }
  });
}
