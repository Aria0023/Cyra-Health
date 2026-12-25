/* The WCAG 2.1 AA checks axe can't make on its own (owner request 2026-12-01, the /accessibility/ statement names
   this file), on every website page: the keyboard path and its focus outline, the skip link and the questions; reflow at
   320px; text at 200%; the WCAG 1.4.12 text-spacing overrides; forced colours; reduced motion; the document basics;
   link text out of context; text for pictures; 44px targets.
   bypassCSP lets the test add its own override style sheets (text size, text spacing): nothing else is loaded. */
import { test, expect } from "@playwright/test";
import { SITE_PAGES as DEFAULT_PAGES, SIGNUP_HOME, inGroups, openSitePage } from "./lib/site.mjs";
import { startFlagsServer } from "./lib/serve.mjs";

/* Every website page, plus the front page of the one build with the launch-list form switched on (owner, 2026-12-17;
   e2e/lib/serve.mjs FLAGS_BUILD_ENV), so the form is audited like everything else. */
const SITE_PAGES = [...DEFAULT_PAGES, SIGNUP_HOME];
let flags;
test.beforeAll(async () => { test.setTimeout(240_000); flags = await startFlagsServer(); process.env.E2E_FLAGS_SITE_URL = flags.site; });
test.afterAll(async () => { await flags?.stop(); });

test.use({ bypassCSP: true });

/* Numbers every element a keyboard can reach, in document order, outside closed questions (the skip link is parked
   off-screen until it has focus, so it counts), and says how many there are. */
const MARK_REACHABLE = () => {
  const list = [...document.querySelectorAll('a[href], button, summary, input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.closest("details:not([open]) > :not(summary)") && (el.classList.contains("skip") || el.getClientRects().length > 0) && getComputedStyle(el).visibility !== "hidden");
  list.forEach((el, i) => { el.dataset.kbi = String(i); });
  return list.length;
};

/* Lines of text that are cut off: outside the window sideways, or outside an ancestor that clips its overflow. */
const CLIPPED = () => {
  const out = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!n.textContent.trim() || !el || el.closest(".skip, script, style, svg, details:not([open]) > :not(summary)")) continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      if (r.width < 1 || r.height < 1) continue;
      if (r.left < -1 || r.right > document.documentElement.clientWidth + 1) { out.push(`${n.textContent.trim().slice(0, 40)}: outside the page`); continue; }
      for (let a = el; a && a !== document.body; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (cs.overflowX === "visible" && cs.overflowY === "visible") continue;
        const b = a.getBoundingClientRect();
        if (r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1) out.push(`${n.textContent.trim().slice(0, 40)}: clipped by ${a.tagName.toLowerCase()}.${a.className}`);
        break;
      }
    }
  }
  return out;
};

/* Lines of text from different elements that sit on top of each other. */
const OVERLAPS = () => {
  const boxes = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!n.textContent.trim() || !el || el.closest(".skip, script, style, svg, details:not([open]) > :not(summary)")) continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) if (r.width > 2 && r.height > 2) boxes.push({ n, r, bar: !!el.closest("#notice"), text: n.textContent.trim().slice(0, 30) });
  }
  const out = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.n === b.n || a.bar !== b.bar) continue; // the privacy notice lies over the page on purpose: its own lines are compared with each other
    const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (w > 2 && h > 0.3 * Math.min(a.r.height, b.r.height)) out.push(`"${a.text}" over "${b.text}"`);
  }
  return out;
};

const openAll = (page) => page.evaluate(() => { for (const d of document.querySelectorAll("details")) d.open = true; });

for (const width of [390, 1280]) for (const [group, pages] of inGroups(SITE_PAGES, 6)) {
  test(`keyboard at ${width}px, ${group}: every link and question in order, a visible focus outline, the skip link and the questions work`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    for (const p of pages) {
      await openSitePage(page, p);
      const count = await page.evaluate(MARK_REACHABLE);
      expect(count, `${p.id}: something to reach`).toBeGreaterThan(5);
      const seen = [];
      let last = "";
      for (let i = 0; i < count; i++) {
        await page.keyboard.press("Tab");
        const f = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const cs = getComputedStyle(el), r = el.getBoundingClientRect();
          // the privacy notice stays at the bottom of the window: whatever has focus must be clear of it (or inside it)
          const bar = document.getElementById("notice"), b = bar && !bar.hidden ? bar.getBoundingClientRect() : null;
          const clear = !b || bar.contains(el) || r.bottom <= b.top + 1 || r.top >= b.bottom - 1 || r.right <= b.left + 1 || r.left >= b.right - 1;
          return { i: el.dataset.kbi, text: (el.textContent || "").trim().slice(0, 30), visible: el.matches(":focus-visible"), outline: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 2, inView: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth, clear };
        });
        if (!f || f.i === undefined) break; // left the page too early: the comparison below says what was missed
        seen.push(f.i);
        expect(f.visible && f.outline, `${p.id}: "${f.text}" shows no focus outline`).toBe(true);
        expect(f.inView, `${p.id}: "${f.text}" has focus but is out of view`).toBe(true);
        expect(f.clear, `${p.id}: "${f.text}" has focus behind the privacy notice`).toBe(true);
        last = f.text;
      }
      expect(seen, `${p.id}: the Tab order is the reading order and reaches everything`).toEqual([...Array(count).keys()].map(String));
      // the privacy notice is the last stop: its link, then Got it; Enter hides it and focus goes to the content
      expect(last, `${p.id}: the last stop is the notice's button`).toBe("Got it");
      await page.keyboard.press("Enter");
      await expect(page.locator("#notice")).toBeHidden();
      expect(await page.evaluate(() => document.activeElement.id)).toBe("content");
      // the skip link moves focus past the header to the content
      await openSitePage(page, p); // a fresh load: Tab starts at the top again
      await page.keyboard.press("Tab");
      await expect(page.locator(".skip")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/#content$/);
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => !!document.activeElement.closest("main")), `${p.id}: after the skip link, Tab is inside the content`).toBe(true);
      // every question opens and closes from the keyboard (Enter and Space)
      for (const s of await page.locator("summary").all()) {
        const d = s.locator("xpath=..");
        await s.focus();
        await page.keyboard.press("Enter");
        await expect(d).toHaveAttribute("open", "");
        await page.keyboard.press("Space");
        await expect(d).not.toHaveAttribute("open", "");
      }
    }
  });
}

test("reflow at 320px: no sideways scroll and no text cut off, questions closed and open", async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 320, height: 640 });
  for (const p of SITE_PAGES) {
    await openSitePage(page, p);
    for (const open of [false, true]) {
      if (open) await openAll(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${p.id}: sideways scroll`).toBe(true);
      expect(await page.evaluate(CLIPPED), `${p.id}${open ? " (open)" : ""}: text cut off`).toEqual([]);
    }
  }
});

for (const width of [390, 1280]) for (const [group, pages] of inGroups(SITE_PAGES)) {
  test(`text at 200% and the WCAG 1.4.12 text spacing at ${width}px, ${group}: nothing cut off or overlapping`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const sheets = {
      "text at 200%": "html { font-size: 200% !important; }",
      "text spacing": "* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }",
    };
    for (const [name, css] of Object.entries(sheets)) {
      for (const p of pages) {
        await openSitePage(page, p);
        await page.addStyleTag({ content: css });
        await openAll(page);
        await page.evaluate(() => document.fonts.ready);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${p.id} ${name}: sideways scroll`).toBe(true);
        expect(await page.evaluate(CLIPPED), `${p.id} ${name}: text cut off`).toEqual([]);
        expect(await page.evaluate(OVERLAPS), `${p.id} ${name}: text overlapping`).toEqual([]);
      }
    }
  });
}

test("forced colours: the system's colours apply everywhere, and every button, card and question keeps an edge", async ({ page }) => {
  test.setTimeout(240_000);
  for (const scheme of ["light", "dark"]) {
    await page.emulateMedia({ forcedColors: "active", colorScheme: scheme });
    for (const p of SITE_PAGES) {
      await openSitePage(page, p);
      const r = await page.evaluate(() => {
        const opted = [...document.querySelectorAll("*")].filter((el) => getComputedStyle(el).forcedColorAdjust === "none").map((el) => el.tagName.toLowerCase());
        const edgeless = [...document.querySelectorAll(".btn, .soon, .menu-all, .feat, .prod, .plan, .pro, .see, .src, .pv, .track, summary, .note, .notice")].filter((el) => el.getClientRects().length)
          .filter((el) => { const cs = getComputedStyle(el); const side = (s) => cs[`border${s}Style`] !== "none" && parseFloat(cs[`border${s}Width`]) > 0; return el.tagName === "SUMMARY" ? !(side("Top") || getComputedStyle(el.parentElement).borderTopStyle !== "none") : !(side("Top") && side("Bottom")); })
          .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
        const body = getComputedStyle(document.body);
        return { opted, edgeless, differ: body.color !== body.backgroundColor };
      });
      expect(r.opted, `${p.id} ${scheme}: elements that opt out of forced colours`).toEqual([]);
      expect(r.edgeless, `${p.id} ${scheme}: no edge in forced colours`).toEqual([]);
      expect(r.differ).toBe(true);
    }
  }
});

test("reduced motion is honoured: no transition, animation or smooth scrolling", async ({ page }) => {
  test.setTimeout(240_000);
  const moving = () => ({
    moving: [...document.querySelectorAll("*")].filter((el) => { const cs = getComputedStyle(el); return cs.transitionDuration.split(",").some((t) => parseFloat(t) > 0) || (cs.animationName !== "none" && cs.animationDuration.split(",").some((t) => parseFloat(t) > 0)); }).map((el) => `${el.tagName.toLowerCase()}.${el.className}`),
    smooth: getComputedStyle(document.documentElement).scrollBehavior === "smooth",
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openSitePage(page, SITE_PAGES[0]);
  const free = await page.evaluate(moving);
  expect(free.moving.length, "without the setting the page does move (so this test can see motion)").toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const p of SITE_PAGES) {
    await openSitePage(page, p);
    expect(await page.evaluate(moving), `${p.id}: motion with reduced motion on`).toEqual({ moving: [], smooth: false });
  }
});

test("the document basics, link text, text for pictures and 44px targets on every page", async ({ page }) => {
  test.setTimeout(360_000);
  const titles = new Set();
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const p of SITE_PAGES) {
      await openSitePage(page, p);
      await openAll(page);
      const r = await page.evaluate(() => {
        const name = (el) => (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim();
        const links = [...document.querySelectorAll("a[href]")].map((a) => ({ name: name(a), href: new URL(a.getAttribute("href"), location.href).href.replace(/#content$/, "") }));
        const byName = {};
        for (const l of links) (byName[l.name] ||= new Set()).add(l.href);
        const navs = [...document.querySelectorAll("nav")].map((n) => n.getAttribute("aria-label") || document.getElementById(n.getAttribute("aria-labelledby"))?.textContent.trim());
        const skip = document.querySelector(".skip"); skip.focus();
        // a link or control standing on its own (not a word in a sentence) is a 44px target
        const own = [...document.querySelectorAll("a[href], summary, button")].filter((el) => el.getClientRects().length && (el === skip || name(el.parentElement) === name(el) || el.closest("nav, .cta, .top, summary") || el.tagName !== "A"));
        const small = own.map((el) => { const b = el.getBoundingClientRect(); return { text: name(el).slice(0, 30), w: Math.round(b.width), h: Math.round(b.height) }; }).filter((x) => x.w < 44 || x.h < 44);
        skip.blur();
        return {
          lang: document.documentElement.lang, title: document.title,
          h1: document.querySelectorAll("h1").length,
          landmarks: ["header", "main", "footer"].map((t) => document.querySelectorAll(`body > ${t}, body > * > ${t}`).length),
          navs, emptyLinks: links.filter((l) => !l.name).length,
          vague: links.filter((l) => /^(click here|here|more|read more|learn more|link|this|go)$/i.test(l.name)).map((l) => l.name),
          sameNameElsewhere: Object.entries(byName).filter(([, s]) => s.size > 1).map(([n, s]) => `${n} → ${[...s].join(", ")}`),
          imgs: [...document.images].filter((i) => !(i.alt && i.alt.trim().length > 10) && !(i.getAttribute("alt") === "" && i.getAttribute("role") === "presentation")).map((i) => i.src),
          svgs: [...document.querySelectorAll("svg")].filter((s) => s.getAttribute("aria-hidden") !== "true" && !(s.getAttribute("role") === "img" && (s.getAttribute("aria-label") || s.querySelector("title")))).length,
          small,
        };
      });
      expect(r.lang, p.id).toBe("en");
      if (width === 390 && !p.sameTitleAs) { expect(titles.has(r.title), `${p.id}: the title "${r.title}" is used by another page`).toBe(false); titles.add(r.title); }
      expect(r.h1, p.id).toBe(1);
      expect(r.landmarks, `${p.id}: one header, one main, one footer`).toEqual([1, 1, 1]);
      expect(r.navs.every(Boolean) && new Set(r.navs).size === r.navs.length, `${p.id}: every nav has its own label`).toBe(true);
      expect(r.emptyLinks, `${p.id}: links without a name`).toBe(0);
      expect(r.vague, `${p.id}: link text that says nothing out of context`).toEqual([]);
      expect(r.sameNameElsewhere, `${p.id}: links with the same text going to different places`).toEqual([]);
      expect(r.imgs, `${p.id}: pictures without a description`).toEqual([]);
      expect(r.svgs, `${p.id}: drawings neither hidden nor named`).toBe(0);
      expect(r.small, `${p.id} at ${width}px: targets under 44px`).toEqual([]);
    }
  }
});
