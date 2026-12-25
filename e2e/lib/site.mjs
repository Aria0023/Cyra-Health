/* The website's pages for the e2e specs (docs/plans/website.md): one list, so a new page is audited everywhere by adding
   it here. `path` is asked of process.env.E2E_SITE_URL; the front page is opened with ?site=1 so it is shown even to a
   browser that already holds a record. */
import { expect } from "@playwright/test";
import { LIBRARY } from "../../src/lib/library/topics.js";

export const SITE_PAGES = [
  { id: "home", path: "/?site=1", h1: /Tracking that lives on your device/ },
  { id: "my-cycle", path: "/my-cycle/", h1: "My Cycle" },
  { id: "trying-to-conceive", path: "/trying-to-conceive/", h1: "Trying to conceive" },
  { id: "pregnancy", path: "/pregnancy/", h1: "Pregnancy" },
  { id: "menopause", path: "/menopause/", h1: "Perimenopause and menopause" },
  { id: "pcos", path: "/pcos/", h1: "PCOS" },
  { id: "library", path: "/library/", h1: "Library" },
  ...LIBRARY.map((t) => ({ id: `library/${t.id}`, path: `/library/${t.id}/`, h1: t.title })), // one page per topic the app has
  { id: "privacy", path: "/privacy/", h1: "Privacy in plain words" },
  { id: "sources", path: "/sources/", h1: "How we source our health content" },
  { id: "pricing", path: "/pricing/", h1: "Pricing" },
  { id: "questions", path: "/questions/", h1: "Questions" },
  { id: "support", path: "/support/", h1: "Support" },
  { id: "delete-account", path: "/delete-account/", h1: "Delete your Solia Health account and data" },
  { id: "accessibility", path: "/accessibility/", h1: "Accessibility" },
  { id: "not-found", path: "/no-such-page", h1: "This page doesn't exist", status: 404 },
];

/* The front page of the flags bundle (e2e/lib/serve.mjs FLAGS_BUILD_ENV), the one build with the launch-list form switched
   on. Its address is process.env.E2E_FLAGS_SITE_URL, set by a spec's beforeAll (startFlagsServer). Same title as the
   front page, so `sameTitleAs` tells the title check it is that page again. */
export const SIGNUP_HOME = { id: "home-signup", path: "/?site=1", h1: /Tracking that lives on your device/, site: () => process.env.E2E_FLAGS_SITE_URL, sameTitleAs: "home" };

/** The pages in groups, so each test stays inside its time: [name, pages], in the list's order. */
export const inGroups = (pages, size = 8) => Array.from({ length: Math.ceil(pages.length / size) }, (_, i) => [`pages ${i * size + 1} to ${Math.min(pages.length, (i + 1) * size)} of ${pages.length}`, pages.slice(i * size, (i + 1) * size)]);
/** Where a page may link outside the site: the Library's credited sources and the Open Government Licence. */
export const CREDITED = new Set([...LIBRARY.flatMap((t) => t.sources.filter((x) => !x.ogl).map((x) => x.url)), "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/"]);

export const WIDTHS = [320, 390, 1280];
export const SCHEMES = ["light", "dark"];

/** Opens a site page and waits for its fonts and for every picture, lazy ones included. */
export async function openSitePage(page, p, { site = p.site ? p.site() : process.env.E2E_SITE_URL } = {}) {
  const res = await page.goto(`${site}${p.path}`);
  expect(res.status(), p.path).toBe(p.status || 200);
  await expect(page.locator("h1")).toHaveText(p.h1);
  await page.evaluate(async () => {
    for (const img of document.images) img.loading = "eager";
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    await document.fonts.ready;
  });
}
