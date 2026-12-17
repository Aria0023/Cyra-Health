/* The website's pages for the e2e specs (docs/plans/website.md): one list, so a new page is audited everywhere by adding
   it here. `path` is asked of process.env.E2E_SITE_URL; the front page is opened with ?site=1 so it is shown even to a
   browser that already holds a record. */
import { expect } from "@playwright/test";

export const SITE_PAGES = [
  { id: "home", path: "/?site=1", h1: /Tracking that lives on your device/ },
  { id: "support", path: "/support/", h1: "Support" },
  { id: "delete-account", path: "/delete-account/", h1: "Delete your Solia Health account and data" },
  { id: "accessibility", path: "/accessibility/", h1: "Accessibility" },
  { id: "not-found", path: "/no-such-page", h1: "This page doesn't exist", status: 404 },
];

/* The front page of the flags bundle (e2e/lib/serve.mjs FLAGS_BUILD_ENV), the one build with the launch-list form switched
   on. Its address is process.env.E2E_FLAGS_SITE_URL, set by a spec's beforeAll (startFlagsServer). Same title as the
   front page, so `sameTitleAs` tells the title check it is that page again. */
export const SIGNUP_HOME = { id: "home-signup", path: "/?site=1", h1: /Tracking that lives on your device/, site: () => process.env.E2E_FLAGS_SITE_URL, sameTitleAs: "home" };

export const WIDTHS = [390, 1280];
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
