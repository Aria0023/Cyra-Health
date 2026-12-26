/* The website (docs/plans/website.md Task 2). What the page tells a visitor about itself has to be true in a real
   browser: it asks no other origin for anything, sets no cookie, keeps nothing, and creates no database or worker; its
   own strict policy blocks nothing it needs. Plus the basics a marketing page must not get wrong: one h1, landmarks, a
   skip link, sized pictures that load, 44px targets, no sideways scroll, links that go somewhere. Every page of the list is opened, a group at a time. */
import { test, expect } from "@playwright/test";
import { SITE_PAGES, SIGNUP_HOME, WIDTHS, CREDITED, inGroups, openSitePage } from "./lib/site.mjs";
import { SITE_ADDRESS, API_BASE, startFlagsServer } from "./lib/serve.mjs";

const SITE = () => process.env.E2E_SITE_URL;

for (const width of WIDTHS) for (const [group, pages] of inGroups(SITE_PAGES)) {
  test(`at ${width}px, ${group}: no request leaves this origin, no cookie, nothing stored, nothing blocked; pictures, targets and layout hold`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: width < 1000 ? 844 : 800 });
    const origin = new URL(SITE()).origin;
    const requests = [], errors = [], setCookie = [];
    page.on("request", (r) => { if (!r.url().startsWith("data:")) requests.push(r.url()); });
    page.on("response", (r) => { if (r.headers()["set-cookie"]) setCookie.push(r.url()); });
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(String(e)));
    for (const p of pages) {
      errors.length = 0;
      await openSitePage(page, p);
      // 404 answers log "Failed to load resource" for the page itself: that is the page's own status, not a blocked file
      expect(errors.filter((e) => !(p.status === 404 && /404/.test(e))), `${p.id}: console errors (a policy violation shows here)`).toEqual([]);
      // structure
      await expect(page.locator("h1")).toHaveCount(1);
      for (const role of ["banner", "main", "contentinfo"]) await expect(page.getByRole(role)).toHaveCount(1);
      expect(await page.getByRole("navigation").count()).toBeGreaterThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${p.id}: no sideways scroll`).toBe(true);
      // every picture loaded at its declared shape
      const pics = await page.evaluate(() => [...document.images].map((i) => ({ src: i.currentSrc, ok: i.complete && i.naturalWidth > 0, ratio: i.naturalWidth / i.naturalHeight, attr: Number(i.getAttribute("width")) / Number(i.getAttribute("height")), alt: i.alt })));
      for (const pic of pics) { expect(pic.ok, pic.src).toBe(true); expect(Math.abs(pic.ratio - pic.attr), `${pic.src}: width/height match the file`).toBeLessThan(0.01); expect(pic.alt.length).toBeGreaterThan(20); }
      // targets: every button-like link, nav link, footer link and question is at least 44px tall
      const small = await page.evaluate(() => [...document.querySelectorAll(".btn, .top-nav a, .menu-btn, .foot-nav a, .rail a, .tlist a, .stage a, .go, .brand, summary")].filter((el) => el.offsetParent !== null).map((el) => ({ text: el.textContent.trim().slice(0, 30), h: Math.round(el.getBoundingClientRect().height) })).filter((x) => x.h < 44));
      expect(small, `${p.id}: targets under 44px`).toEqual([]);
      // the faces really are Fraunces and Karla, from this origin
      const faces = await page.evaluate(() => ({ h1: getComputedStyle(document.querySelector("h1")).fontFamily, body: getComputedStyle(document.body).fontFamily, loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/["']/g, "")) }));
      expect(faces.h1).toContain("Fraunces Variable"); expect(faces.body).toContain("Karla Variable");
      expect(faces.loaded).toEqual(expect.arrayContaining(["Fraunces Variable", "Karla Variable"]));
      // the privacy notice: a labelled region, never a dialog; nothing sits behind it at the end of the page; Got it
      // hides it for this page view and keeps nothing, so a fresh load shows it again
      const bar = page.getByRole("region", { name: "Privacy notice" });
      await expect(bar).toBeVisible();
      await expect(bar).toHaveText(/No cookies\. No trackers\. This website stores nothing on your device\.\s*Privacy Policy\s*Got it/);
      await expect(page.locator('[role="dialog"], [role="alertdialog"], dialog, [aria-modal]')).toHaveCount(0);
      expect(await page.evaluate(() => document.activeElement === document.body), `${p.id}: the notice takes no focus`).toBe(true);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      expect(await page.evaluate(() => { const b = document.getElementById("notice").getBoundingClientRect(), f = document.querySelector("footer").getBoundingClientRect(); return f.bottom <= b.top + 1; }), `${p.id}: at the end of the page the footer is clear of the notice`).toBe(true);
      await bar.getByRole("button", { name: "Got it" }).click();
      await expect(bar).toBeHidden();
      expect(await page.evaluate(() => document.activeElement.id), `${p.id}: focus goes to the content`).toBe("content");
      expect(await page.evaluate(async () => [localStorage.length, sessionStorage.length, document.cookie, (await indexedDB.databases()).length, (await caches.keys()).length]), `${p.id}: Got it stores nothing`).toEqual([0, 0, "", 0, 0]);
      await openSitePage(page, p);
      await expect(bar, `${p.id}: the notice is back on the next load, because nothing remembered it`).toBeVisible();
    }
    // the claims of "Does this website track me?"
    expect(requests.filter((u) => !u.startsWith(origin)), "requests to another origin").toEqual([]);
    expect(setCookie, "responses that set a cookie").toEqual([]);
    expect(await context.cookies(), "cookies").toEqual([]);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie])).toEqual([0, 0, ""]);
    expect(await page.evaluate(async () => (await indexedDB.databases()).length), "no database").toBe(0);
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), "no worker").toBe(0);
    expect(await page.evaluate(async () => (await caches.keys()).length), "no cache").toBe(0);
  });
}

/* The header's two menus are the browser's own popovers: no script of ours, so they open with JavaScript off too. */
test("the menus: life stages on a wide window, everything on a phone; by click and by keyboard, Escape closes", async ({ page }) => {
  for (const [width, menu, first, count] of [[1280, "Life stages", "Life stage pages", 5], [390, "Menu", "All pages", 10], [320, "Menu", "All pages", 10]]) {
    await page.setViewportSize({ width, height: 844 });
    await openSitePage(page, SITE_PAGES[0]);
    const button = page.getByRole("button", { name: menu, exact: true }), nav = page.getByRole("navigation", { name: first });
    await expect(nav).toBeHidden();
    await button.click();
    await expect(nav).toBeVisible();
    await expect(nav.getByRole("link")).toHaveCount(count);
    for (const a of await nav.getByRole("link").all()) { const b = await a.boundingBox(); expect(b.height).toBeGreaterThanOrEqual(44); expect(b.x >= 0 && b.x + b.width <= width).toBe(true); }
    await page.keyboard.press("Escape");
    await expect(nav).toBeHidden();
    // the keyboard: Enter opens it, Tab goes into it, Enter follows the link
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(nav).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(nav.getByRole("link").first()).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("h1")).toHaveText("My Cycle");
    await expect(page.locator('.menu a[aria-current="page"]').first()).toHaveAttribute("href", "/my-cycle/");
  }
});

/* A Library topic, read by someone who needs it fast: the way to "When to see a clinician" is at the top, and the list is
   there without opening anything. */
test("a topic page: from the question at the top straight to when to call, the whole list in the open", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSitePage(page, SITE_PAGES.find((p) => p.id === "library/your-babys-movements"));
  const go = page.locator("main").getByRole("link", { name: "See when to call" });
  expect((await go.boundingBox()).y).toBeLessThan(700);
  await go.click();
  await expect(page).toHaveURL(/#clinician$/);
  await expect(page.locator("#clinician")).toBeInViewport();
  await expect(page.locator(".see")).toContainText("Your baby is moving less than usual.");
  await expect(page.locator("main details")).toHaveCount(0);
  // the pregnancy page leads to the same place
  await openSitePage(page, SITE_PAGES.find((p) => p.id === "pregnancy"));
  await page.getByRole("link", { name: "See when to call" }).click();
  await expect(page).toHaveURL(/\/library\/your-babys-movements\/#clinician$/);
});

test("the front page: skip link, section links, questions by keyboard, the app's prices", async ({ page }) => {
  await openSitePage(page, SITE_PAGES[0]);
  // the skip link is the first stop and lands on the content
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#content$/);
  // the store lines are text, not links, while no store address is set
  await expect(page.locator(".hero .soon")).toHaveText(["Coming soon to the App Store", "Coming soon to Google Play"]);
  await expect(page.locator('.hero a[href*="apple.com"], .hero a[href*="google.com"]')).toHaveCount(0);
  // a question opens and closes from the keyboard
  const q = page.locator("#q-data");
  await expect(q).not.toHaveAttribute("open", "");
  await q.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(q).toHaveAttribute("open", "");
  await expect(q).toContainText("On your device.");
  await expect(q).toContainText("servers don't keep a copy");
  await page.keyboard.press("Enter");
  await expect(q).not.toHaveAttribute("open", "");
  // the pricing is the app's
  await expect(page.locator("#pricing .plan-price")).toHaveText(["7 days free", "$45.95 a year", "$9.95 a month"]);
  await expect(page.locator("#pricing")).toContainText("Prices are set by the App Store and Google Play and can differ by country");
  await expect(page.locator("#pricing")).toContainText("Cancel any time in the App Store or Google Play.");
  await expect(page.locator("#pricing .plan-terms")).toHaveText(["Free for 7 days, then $45.95 a year. Renews every year until you cancel.", "Renews every month until you cancel."]);
});

test("the Questions page: what it is comes first, and an answer opened by keyboard leads to the page it names", async ({ page }) => {
  await openSitePage(page, SITE_PAGES.find((p) => p.id === "questions"));
  await expect(page.locator("main h2")).toHaveText(["About Solia Health", "Your privacy and data", "Plans and price", "Health information"]);
  await expect(page.locator("main details h3").first()).toHaveText("What is Solia Health?");
  const track = page.locator("#q-tracking");
  await track.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(track).toContainText("These pages set no cookies and load nothing from other sites.");
  await expect(track).toContainText("our host receives the usual request details, such as your IP address");
  const leaves = page.locator("#q-leaves");
  await leaves.locator("summary").click();
  await leaves.getByRole("link", { name: "See the full list" }).click();
  await expect(page.locator("h1")).toHaveText("Privacy in plain words");
});

test("every link on every page answers, the only ones that leave are the Library's sources, and no page offers the web app", async ({ page, request }) => {
  test.setTimeout(240_000);
  const seen = new Set();
  for (const p of SITE_PAGES) {
    await openSitePage(page, p);
    // (the canonical link names the site's public address and is never fetched)
    const hrefs = await page.evaluate(() => [...document.querySelectorAll('a[href], link[href]:not([rel="canonical"]), script[src], img[src], source[srcset]')].map((el) => el.getAttribute("href") || el.getAttribute("src") || el.getAttribute("srcset")));
    for (const h of hrefs) if (!h.startsWith("#") && !h.startsWith("mailto:")) seen.add(h.split("#")[0]);
  }
  for (const h of [...seen]) if (CREDITED.has(h)) seen.delete(h); // named, never opened here
  for (const h of seen) { expect(h.startsWith("/"), `${h} stays on this site`).toBe(true); expect((await request.get(`${SITE()}${h}`)).status(), h).toBe(200); }
  // no page offers the web app (the owner's decision, 2026-12-01), and it still answers at its own address
  expect([...seen].filter((h) => h.startsWith("/app/") && !/\/(icons|assets)\/|\.(png|svg|ico)$/.test(h))).toEqual([]);
  await page.goto(`${SITE()}/app/`);
  await expect(page.getByRole("button", { name: "Get started" })).toBeVisible();
});

/* Task 3: the store and law pages, and what search engines and sharing cards are told. */
test("support and delete-account: the real steps, the support address only when it is set, what is kept and for how long", async ({ page }) => {
  const byId = (id) => SITE_PAGES.find((p) => p.id === id);
  // this bundle has a support address (e2e/lib/serve.mjs BUILD_ENV)
  await openSitePage(page, byId("support"));
  await expect(page.locator("#help ~ p").first()).toContainText("Write to us.");
  await expect(page.getByRole("link", { name: "help@solia.example" })).toHaveAttribute("href", "mailto:help@solia.example?subject=Solia%20Health%20support");
  await expect(page.locator("main")).toContainText("Cancel any time in Settings → your name → Subscriptions.");
  await expect(page.locator("main")).toContainText("Cancel any time in Google Play → Payments & subscriptions → Subscriptions.");
  await expect(page.locator("main")).toContainText("Open You → Plan & account and tap Restore purchases.");
  await expect(page.locator("main")).toContainText("call your local emergency number (911 in the United States)");
  await openSitePage(page, byId("delete-account"));
  await expect(page.locator("#account + ol li")).toHaveText(["Open Solia Health and tap You.", "Open Plan & account.", "Tap Delete account, then Delete my account."]);
  await expect(page.locator("#everything + ol li")).toHaveText(["Open Solia Health and tap You.", "Open Privacy & your data.", "Tap Delete everything and confirm."]);
  for (const s of ["It is deleted 365 days after it arrived.", "kept 400 days", "It doesn't cancel Pro", "At once, and it can't be undone."]) await expect(page.locator("main")).toContainText(s);
  await expect(page.locator("#request ~ p").first().getByRole("link")).toHaveAttribute("href", "mailto:help@solia.example?subject=Delete%20my%20Solia%20Health%20account");
  // the other bundle has none: no invented address, and the page says so
  const other = process.env.E2E_API_SITE_URL;
  await openSitePage(page, byId("support"), { site: other });
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.locator("#help ~ p").first()).toContainText("In the app. Open You → Help & about.");
  await openSitePage(page, byId("delete-account"), { site: other });
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.locator("#request ~ p").first()).toHaveText("By email. An email address for deletion requests has not been set up yet. Until it is, use the steps above in the app.");
  // and the front page's footer and questions now lead to the two pages
  await openSitePage(page, SITE_PAGES[0]);
  await expect(page.locator(".foot-nav").getByRole("link", { name: "Support", exact: true })).toHaveAttribute("href", "/support/");
  await expect(page.locator(".foot-nav").getByRole("link", { name: "Delete your account" })).toHaveAttribute("href", "/delete-account/");
});

test("search and sharing: canonical, the card and its 1200x630 image, no rating anywhere, robots, sitemap, the app is noindex", async ({ page, request }) => {
  test.setTimeout(240_000);
  const site = process.env.E2E_SITE_URL;
  for (const p of SITE_PAGES.filter((x) => !x.status)) {
    await openSitePage(page, p);
    const path = p.id === "home" ? "/" : p.path;
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE_ADDRESS}${path}`);
    const meta = (sel) => page.locator(`meta[${sel}]`).getAttribute("content");
    expect(await meta('property="og:url"')).toBe(`${SITE_ADDRESS}${path}`);
    expect(await meta('property="og:title"')).toBe(await page.title());
    expect(await meta('property="og:description"')).toBe(await meta('name="description"'));
    expect(await meta('property="og:image"')).toBe(`${SITE_ADDRESS}/site/img/og.jpg`);
    expect([await meta('property="og:image:width"'), await meta('property="og:image:height"'), await meta('name="twitter:card"')]).toEqual(["1200", "630", "summary_large_image"]);
    expect((await meta('property="og:image:alt"')).length).toBeGreaterThan(40);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  }
  // the card's picture is this site's own file, and really 1200x630
  const og = await request.get(`${site}/site/img/og.jpg`);
  expect(og.status()).toBe(200); expect(og.headers()["content-type"]).toBe("image/jpeg");
  await page.goto(`${site}/site/img/og.jpg`);
  expect(await page.evaluate(() => [document.images[0].naturalWidth, document.images[0].naturalHeight])).toEqual([1200, 630]);
  // SoftwareApplication, on the front page only, with no rating or review
  await openSitePage(page, SITE_PAGES[0]);
  const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  expect(ld["@type"]).toBe("SoftwareApplication");
  expect(ld.name).toBe("Solia Health");
  expect(ld.operatingSystem, "no store address is set, so no platform is named, and never the web app").toBeUndefined();
  expect(ld.offers).toBeUndefined();
  expect(JSON.stringify(ld)).not.toMatch(/aggregateRating|ratingValue|ratingCount|"review|award|interactionStatistic|downloads/i);
  for (const p of SITE_PAGES.slice(1)) { await openSitePage(page, p); await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0); }
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex"); // the 404 page (the last one)
  // robots.txt and sitemap.xml
  const robots = await request.get(`${site}/robots.txt`);
  expect(robots.headers()["content-type"]).toContain("text/plain");
  expect(await robots.text()).toBe(`# Solia Health\nUser-agent: *\nAllow: /\n\nSitemap: ${SITE_ADDRESS}/sitemap.xml\n`);
  const sitemap = await (await request.get(`${site}/sitemap.xml`)).text();
  expect([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])).toEqual(SITE_PAGES.filter((x) => !x.status).map((p) => `${SITE_ADDRESS}${p.id === "home" ? "/" : p.path}`));
  // the app is not for search engines; the legal drafts keep their own noindex
  expect(await (await request.get(`${site}/app/`)).text()).toContain('<meta name="robots" content="noindex" />');
  expect(await (await request.get(`${site}/legal/privacy.html`)).text()).toContain('<meta name="robots" content="noindex, nofollow">');
  // a build that doesn't know its address writes no canonical link and no sitemap, rather than a guessed one
  const other = process.env.E2E_API_SITE_URL;
  await openSitePage(page, SITE_PAGES[0], { site: other });
  await expect(page.locator('link[rel="canonical"], meta[property="og:url"]')).toHaveCount(0);
  expect(await page.locator('meta[property="og:image"]').getAttribute("content")).toBe("/site/img/og.jpg");
  expect((await request.get(`${other}/sitemap.xml`)).status()).toBe(404);
  expect(await (await request.get(`${other}/robots.txt`)).text()).toBe("# Solia Health\nUser-agent: *\nAllow: /\n");
});


/* The launch list (owner, 2026-12-17: "Add it, switched off"; docs/plans/website.md). Off in the default bundle and in the
   bundle that has a backend address but no switch; on only in the flags bundle (VITE_SITE_SIGNUP=on, e2e/lib/serve.mjs). */
test.describe("launch list", () => {
  let srv;
  test.beforeAll(async () => { test.setTimeout(240_000); srv = await startFlagsServer(); process.env.E2E_FLAGS_SITE_URL = srv.site; });
  test.afterAll(async () => { await srv?.stop(); });

  test("off by default and with the backend address alone; on, a plain form that posts her typed address to our backend only", async ({ page, context }) => {
    test.setTimeout(240_000);
    const policy = () => page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
    for (const site of [process.env.E2E_SITE_URL, process.env.E2E_API_SITE_URL]) {
      for (const p of SITE_PAGES) { await openSitePage(page, p, { site }); await expect(page.locator("form, input"), `${p.id}: a form while switched off`).toHaveCount(0); expect(await policy()).toMatch(/form-action 'none'$/); }
    }
    // switched on: one form, at the end of the front page, its parts named and in order
    const origin = new URL(srv.site).origin;
    const requests = [];
    page.on("request", (r) => { if (!r.url().startsWith("data:")) requests.push(r); });
    await openSitePage(page, SIGNUP_HOME);
    expect(await policy()).toBe(`default-src 'none'; img-src 'self'; style-src 'self'; font-src 'self'; script-src 'self'; manifest-src 'self'; base-uri 'none'; form-action ${API_BASE}`);
    const form = page.locator("form");
    await expect(form).toHaveCount(1);
    await expect(form).toHaveAttribute("method", "post");
    await expect(form).toHaveAttribute("action", `${API_BASE}/api/marketing/subscribe`);
    const email = page.getByLabel("Email address");
    await expect(email).toBeVisible();
    await expect(email).toHaveAttribute("type", "email");
    await expect(email).toHaveAttribute("autocomplete", "email");
    await expect(email).toHaveAccessibleDescription(/We'll email a link to confirm\. News about Solia Health only\. Unsubscribe any time\. Never sold, never shared for advertising\./);
    await expect(page.locator('input[name="company"]'), "the honeypot is hidden from everyone").toBeHidden();
    const join = page.getByRole("button", { name: "Join the launch list" });
    await expect(join).toBeVisible();
    expect((await join.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(form.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/legal/privacy.html");
    // the keyboard reaches the address, then the button
    await email.focus();
    await page.keyboard.press("Tab");
    await expect(join).toBeFocused();
    // nothing has left the site yet: loading the page asks nothing of the backend
    expect(requests.map((r) => r.url()).filter((u) => !u.startsWith(origin)), "requests before submitting").toEqual([]);
    // an address the browser can't accept is never sent
    await email.fill("not an address");
    await join.click();
    expect(await email.evaluate((el) => el.validity.valid)).toBe(false);
    expect(requests.map((r) => r.url()).filter((u) => !u.startsWith(origin))).toEqual([]);
    // a real one: one POST, urlencoded, exactly the two fields, no cookie, no referrer; answered here by the test
    let sent = null;
    await page.route(`${API_BASE}/api/marketing/subscribe`, async (route) => {
      const r = route.request();
      sent = { method: r.method(), type: r.headers()["content-type"], body: r.postData(), cookie: r.headers().cookie, referer: r.headers().referer };
      await route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: "<!doctype html><title>Check your inbox</title><h1>Check your inbox</h1>" });
    });
    await email.fill("her@solia.example");
    await Promise.all([page.waitForURL(`${API_BASE}/api/marketing/subscribe`), join.click()]);
    await expect(page.locator("h1")).toHaveText("Check your inbox");
    expect(sent).toEqual({ method: "POST", type: "application/x-www-form-urlencoded", body: "email=her%40solia.example&company=", cookie: undefined, referer: undefined });
    expect(requests.map((r) => r.url()).filter((u) => !u.startsWith(origin)), "the one request that left the site").toEqual([`${API_BASE}/api/marketing/subscribe`]);
    expect(await context.cookies(), "no cookie anywhere").toEqual([]);
    // and the site itself kept nothing
    await openSitePage(page, SIGNUP_HOME);
    expect(await page.evaluate(async () => [localStorage.length, sessionStorage.length, document.cookie, (await indexedDB.databases()).length, (await caches.keys()).length])).toEqual([0, 0, "", 0, 0]);
  });
});
