/* The website and the web app's address (docs/plans/website.md). Run with `npm run test:unit`.
   Task 1: the hosting rules the local server follows are the ones render.yaml gives Render; the retiring worker at
   /sw.js only deletes the old shell, unregisters and reloads; the one script on "/" asks nothing of a network and
   stores nothing; the phone build is not the web build.
   Task 2: the site's colours and faces are the app's tokens; prices, plan lines and privacy rows are the app's own
   strings; no page references another origin, sets a cookie or carries an inline script or style; every word a page
   shows is in the claims register with a source file that exists; the copy rules of the brief hold.
   Task 3: the support and delete-account pages say what the app and the backend really do; canonical links, the
   sitemap and the sharing card; structured data without any rating; the Privacy Policy's "This website" section.
   Task 4: the ad kit's lines are within their limits, each names a file that makes it true, none addresses the reader's
   own health, and the twelve pictures exist at the sizes the kit names and are never part of the website build. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { APP_BASE, REWRITES, NO_CACHE, SECURITY_HEADERS, fileFor, rewriteFor } from "../../site/build/hosting.mjs";
import { nativeDistProblems } from "../../site/build/native-check.mjs";
import { HOME_WINDOWS } from "../../site/pages/home.mjs";
import { renderPages, usedImages, siteCss, siteFonts, siteContext, ASSETS } from "../../site/build/site.mjs";
import { siteDark, siteLight, siteFills, stageTile, mixHex, pastelOf, themeColors, HUES, TONE } from "../../site/build/tokens.mjs";
import { loadAppData, siteUrl, launchAction } from "../../site/build/app-data.mjs";
import { WINDOWS, windowAlt, windowId, windowShare } from "../../site/shots.mjs";
import { robotsTxt, sitemapXml, OG_IMAGE } from "../../site/build/seo.mjs";
import { adConcepts, storeListing, adCards, adsMarkdown, AD_SIZES, LIMITS, RULES, ADS_DIR, ADS_FILE } from "../../site/ads.mjs";
import { tokensCss } from "../../site/build/tokens.mjs";
import { claimsMarkdown, CLAIMS_FILE } from "../../site/build/claims.mjs";
import { LABEL, plain } from "../../site/pages/copy.mjs";
import { CSP, cspFor } from "../../site/pages/layout.mjs";
import { PALETTES, SCHEME_TOKENS, STYLE_SHAPE, STYLE_SKINS, stagePalettes, RAMPS, RAMPS_DARK, SOFT_RAMP, FAMILIES } from "./constants.js";
import { PRO_PRODUCTS, KEEP_LINE, CANCEL_LINES } from "./pricing.js";
import { TRIAL_DAYS } from "./trial.js";
import { webTiles } from "./plans.js";
import { DEFAULT_FEATURES } from "./features.js";
import { FLOW_COPY } from "./privacyFlows.js";
import { LIBRARY } from "./library/topics.js";
import { LIBRARY_COPY } from "./library.js";
import { OGL_URL } from "./pregWeeks.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

/* ---------- hosting ---------- */

test("render.yaml gives Render the rules the local server follows", () => {
  const yaml = read("render.yaml");
  const site = yaml.slice(yaml.indexOf("name: cyra-health"), yaml.indexOf("name: cyra-backend"));
  assert.match(site, /buildCommand: npm install && npm run build\n/);
  assert.match(site, /staticPublishPath: \.\/dist\n/);
  const routes = [...site.matchAll(/- type: rewrite\n\s+source: (\S+)\n\s+destination: (\S+)/g)].map(([, source, destination]) => ({ source, destination }));
  assert.deepEqual(routes, REWRITES.map((r) => ({ ...r })));
  assert.ok(!routes.some((r) => r.source === "/*"), "no catch-all rewrite: an unknown address is a 404");
  const headers = [...site.matchAll(/- path: (\S+)\n\s+name: Cache-Control\n\s+value: no-cache/g)].map((m) => m[1]);
  assert.deepEqual(headers.sort(), [...NO_CACHE].sort());
  for (const p of ["/index.html", "/sw.js", `${APP_BASE}index.html`, `${APP_BASE}sw.js`, `${APP_BASE}manifest.webmanifest`]) assert.ok(NO_CACHE.includes(p), `${p} is revalidated`);
  // the security headers, on every path (docs/WEBSITE-COMPLIANCE.md)
  const sec = [...site.matchAll(/- path: \/\*\n\s+name: (\S+)\n\s+value: (.+)\n/g)].map(([, name, value]) => [name, value.replace(/^"(.*)"$/, "$1")]);
  assert.deepEqual(sec, SECURITY_HEADERS.map((h) => [...h]));
  for (const name of ["Strict-Transport-Security", "X-Content-Type-Options", "X-Frame-Options", "Content-Security-Policy", "Referrer-Policy"]) assert.ok(SECURITY_HEADERS.some(([n]) => n === name), name);
  assert.ok(read("site/build/serve.mjs").includes("for (const [name, value] of SECURITY_HEADERS) headers[name] = value;"), "the local server sends them too");
});

test("fileFor and rewriteFor: files first, /app/* to the app, nothing climbs out", () => {
  assert.equal(fileFor("/"), "index.html");
  assert.equal(fileFor("/app/"), "app/index.html");
  assert.equal(fileFor("/legal/privacy.html"), "legal/privacy.html");
  assert.equal(fileFor("/support/"), "support/index.html");
  assert.equal(fileFor("/a%20b.txt"), "a b.txt");
  for (const bad of ["/../x", "/a/../../x", "/%2e%2e/x", "/a\0b", "x", "/%zz"]) assert.equal(fileFor(bad), null, bad);
  assert.equal(rewriteFor("/app/anything/here"), "/app/index.html");
  assert.equal(rewriteFor("/app/"), "/app/index.html");
  for (const p of ["/", "/nope", "/legal/nope.html", "/application", "/apps/x"]) assert.equal(rewriteFor(p), null, p);
});

test("the web build and the phone build are different commands, and Capacitor refuses the web build", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.scripts.build, "node scripts/build-web.mjs");
  assert.equal(pkg.scripts["build:native"], "vite build");
  assert.equal(pkg.scripts["cap:sync"], "npm run build:native && cap sync");
  assert.equal(pkg.scripts["capacitor:copy:before"], "node site/build/native-check.mjs");
  assert.equal(JSON.parse(read("capacitor.config.json")).webDir, "dist");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "solia-native-"));
  try {
    assert.equal(nativeDistProblems(tmp).length, 1, "an empty folder is refused");
    fs.writeFileSync(path.join(tmp, "index.html"), '<!doctype html><body><div id="root"></div></body>');
    fs.mkdirSync(path.join(tmp, "legal")); fs.writeFileSync(path.join(tmp, "sw.js"), "");
    assert.deepEqual(nativeDistProblems(tmp), [], "the app at the root, with its legal pages and worker file: the phone build");
    fs.mkdirSync(path.join(tmp, "app")); fs.writeFileSync(path.join(tmp, "app", "index.html"), "");
    assert.deepEqual(nativeDistProblems(tmp), ["app/index.html belongs to the website"]);
    fs.mkdirSync(path.join(tmp, "site")); fs.writeFileSync(path.join(tmp, "404.html"), "");
    assert.deepEqual(nativeDistProblems(tmp), ["app/index.html belongs to the website", "site belongs to the website", "404.html belongs to the website"]);
    fs.writeFileSync(path.join(tmp, "index.html"), "<!doctype html><body><main></main></body>");
    assert.ok(nativeDistProblems(tmp).includes("index.html is not the app's page"));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

/* ---------- the retiring worker (/sw.js) ---------- */

function loadRetiring() {
  const listeners = {};
  const log = { deleted: [], unregistered: 0, navigated: [], skipWaiting: 0, order: [] };
  const store = new Map([
    ["cyra-shell-old1", new Set(["/index.html", "/assets/index-old.js"])],
    ["cyra-shell-new1", new Set(["/app/index.html", "/app/assets/index-new.js"])],
    ["someone-elses", new Set(["/index.html"])],
  ]);
  const self = {
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: () => { log.skipWaiting++; },
    registration: { unregister: async () => { log.unregistered++; log.order.push("unregister"); return true; } },
    clients: { matchAll: async (o) => { log.matchAll = o; return [{ url: "https://x.test/", navigate: async (u) => { log.navigated.push(u); log.order.push("navigate"); } }, { url: "https://x.test/app/", navigate: async () => { throw new Error("not controlled"); } }]; } },
  };
  const caches = {
    keys: async () => [...store.keys()],
    open: async (name) => ({ match: async (p) => (store.get(name)?.has(p) ? {} : undefined) }),
    delete: async (name) => { log.deleted.push(name); log.order.push("delete"); return store.delete(name); },
  };
  vm.runInNewContext(read("site/static/sw.js"), { self, caches });
  return { listeners, log, store };
}

test("the retiring worker deletes only the old shell's caches, unregisters, then reloads its pages", async () => {
  const w = loadRetiring();
  assert.deepEqual(Object.keys(w.listeners).sort(), ["activate", "install"], "no fetch, push or message handler");
  w.listeners.install({});
  assert.equal(w.log.skipWaiting, 1);
  let done;
  w.listeners.activate({ waitUntil: (p) => { done = p; } });
  await done;
  assert.deepEqual(w.log.deleted, ["cyra-shell-old1"], "the new app's cache and other caches stay");
  assert.equal(w.log.unregistered, 1);
  assert.deepEqual(w.log.navigated, ["https://x.test/"], "each page is reloaded at its own address; one that refuses is skipped");
  assert.deepEqual({ ...w.log.matchAll }, { type: "window" });
  assert.deepEqual(w.log.order, ["delete", "unregister", "navigate"]);
  const src = read("site/static/sw.js");
  assert.ok(!/indexedDB|fetch\(|\.put\(|importScripts|postMessage/.test(src), "it opens no database, fetches nothing and keeps nothing");
});

/* ---------- the script on "/" (go.js) ---------- */

/* A fake window for go.js: the address, display mode and IndexedDB contents are given; replace() and the wait flag are recorded. */
function runGo({ search = "", hash = "", standalone = false, iosStandalone = false, db = "none", noIdb = false } = {}) {
  const log = { replaced: null, wait: [], opened: [], aborted: 0, timers: [] };
  const root = { setAttribute: (k) => { log.wait.push(`+${k}`); }, removeAttribute: (k) => { log.wait.push(`-${k}`); } };
  const open = () => {
    const req = { transaction: { abort: () => { log.aborted++; } } };
    queueMicrotask(() => {
      if (db === "none") { req.onupgradeneeded?.(); req.onerror?.({ preventDefault() {} }); return; }
      const stores = db === "empty-db" ? [] : ["state"];
      const value = db === "record" ? { v: 1 } : undefined;
      req.result = {
        objectStoreNames: { contains: (n) => stores.includes(n) },
        close: () => { log.closed = true; },
        transaction: (name, mode) => { log.mode = mode; return { objectStore: () => ({ get: (key) => { log.key = key; const g = {}; queueMicrotask(() => { g.result = value; g.onsuccess?.(); }); return g; } }) }; },
      };
      req.onsuccess?.();
    });
    return req;
  };
  const window = {
    location: { search, hash, replace: (u) => { log.replaced = u; } },
    matchMedia: (q) => ({ matches: standalone && /display-mode: standalone/.test(q) }),
    navigator: { standalone: iosStandalone },
    setTimeout: (fn, ms) => { log.timers.push(ms); return 1; },
    indexedDB: noIdb ? undefined : { open: (name, version) => { log.opened.push([name, version]); return open(); } },
  };
  vm.runInNewContext(read("site/static/go.js"), { window, document: { documentElement: root } });
  return new Promise((resolve) => setTimeout(() => resolve(log), 5));
}

test("go.js: an installed app or an app link goes to /app/ with the query and hash kept", async () => {
  assert.equal((await runGo({ standalone: true })).replaced, "/app/");
  assert.equal((await runGo({ iosStandalone: true })).replaced, "/app/");
  assert.equal((await runGo({ hash: "#/you/privacy" })).replaced, "/app/#/you/privacy");
  assert.equal((await runGo({ hash: "#oauth=abc" })).replaced, "/app/#oauth=abc");
  assert.equal((await runGo({ search: "?org=lakeside" })).replaced, "/app/?org=lakeside");
  assert.equal((await runGo({ search: "?utm=x&org=lakeside", hash: "#/shop" })).replaced, "/app/?utm=x&org=lakeside#/shop");
});

test("go.js: everyone else sees the website, a browser with a record included, and nothing on the device is read", async () => {
  for (const db of ["none", "empty-db", "no-record", "record"]) {
    const log = await runGo({ db });
    assert.equal(log.replaced, null, db);
    assert.deepEqual(log.wait, [], `${db}: the page is never hidden`);
    assert.deepEqual(log.opened, [], `${db}: no database is opened`);
    assert.deepEqual(log.timers, []);
  }
  assert.equal((await runGo({ db: "record", search: "?x=1", hash: "#pricing" })).replaced, null);
  assert.equal((await runGo({ db: "record", search: "?a=1&site=1", standalone: true, hash: "#/you" })).replaced, null, "?site=1 wins over everything");
  assert.equal((await runGo({ search: "?website=1" })).replaced, null);
  assert.equal((await runGo({ noIdb: true })).replaced, null);
});

test("go.js reads and keeps nothing", () => {
  const go = read("site/static/go.js");
  assert.ok(!/indexedDB|fetch\(|XMLHttpRequest|sendBeacon|document\.cookie|localStorage|sessionStorage|\.put\(|\.add\(|\.delete\(|createObjectStore|import\(/.test(go), "no request, no cookie, nothing read, stored or changed");
});

/* ---------- pages (Task 2) ---------- */

const D = await loadAppData();
const PAGES = renderPages(D);
const page = (rel) => PAGES.find((p) => p.rel === rel);
const HOME = page("index.html").html;
const STAGE_PATHS = ["my-cycle", "trying-to-conceive", "pregnancy", "menopause", "pcos"];
/* A page's claims without the Library's own sentences: those are health text, frozen and reviewed with the topics
   (src/lib/library.test.mjs), and use words the marketing rules ban ("Not rated yet", "a leading cause"). */
const fromLibrary = (claim) => /^src\/lib\/library\//.test(claim.source);
const CSS = siteCss(D);
const withLinks = (links) => renderPages({ ...D, links: { ...D.links, ...links } }).find((p) => p.rel === "index.html").html;

test("every site page is a complete, accessible document; only the front page loads go.js", () => {
  assert.deepEqual(PAGES.map((p) => p.rel), ["index.html", ...STAGE_PATHS.map((p) => `${p}/index.html`), "library/index.html", ...LIBRARY.map((t) => `library/${t.id}/index.html`), ...["privacy", "sources", "pricing", "questions", "support", "delete-account", "accessibility"].map((p) => `${p}/index.html`), "404.html"]);
  assert.equal(LIBRARY.length, 26);
  for (const { rel, html } of PAGES) {
    assert.match(html, /^<!doctype html>\n<html lang="en">/, rel);
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/, rel);
    assert.match(html, /<meta name="color-scheme" content="light dark">/, rel);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `${rel}: one h1`);
    assert.equal((html.match(/<title>/g) || []).length, 1, `${rel}: one title`);
    assert.match(html, /<meta name="description" content="[^"]{10,}">/, rel);
    assert.match(html, /<a class="skip" href="#content">/, `${rel}: a skip link`);
    for (const landmark of ["<header", "<main id=\"content\">", "<nav", "<footer"]) assert.ok(html.includes(landmark), `${rel}: ${landmark}`);
    assert.equal(/<script src="\/site\/go\.js\?v=[0-9a-f]{10}"><\/script>/.test(html), rel === "index.html", `${rel}: go.js`);
    assert.ok(!html.includes("BUILD 2026.10.07-D"), `${rel}: the build stamp stays in the app, once`);
    // heading levels never skip one
    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    levels.forEach((l, i) => assert.ok(i === 0 ? l === 1 : l <= levels[i - 1] + 1, `${rel}: h${l} after h${levels[i - 1]}`));
    // ids are unique and every in-page link has its target
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${rel}: duplicate id`);
    for (const [, hash] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(hash), `${rel}: #${hash} has no target`);
  }
  const homeIds = [...HOME.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const { rel, html } of PAGES) for (const [, hash] of html.matchAll(/href="\/\?site=1#([^"]+)"/g)) assert.ok(homeIds.includes(hash), `${rel}: /?site=1#${hash} has no target on the front page`);
});

test("the sections come in the brief's order", () => {
  // the owner's choice of 2026-12-24: the arc hero, the reading-room sections, then Products, Pricing and Questions
  // concise layout (owner, 2026-12-01): what Pro adds sits inside Pricing, and clinics and employers is one line
  const order = ["hero-h", "stages-h", "privacy-h", "library-h", "features-h", "sourcing-h", "products-h", "pricing-h", "pro-h", "organizations", "questions-h", "close-h", "<footer"].map((id) => HOME.indexOf(id.startsWith("<") ? id : `id="${id}"`));
  assert.ok(order.every((i) => i > 0), "every section is there");
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  const qs = ["q-what", "q-different", "q-data", "q-free", "q-medical", "q-contraception"].map((id) => HOME.indexOf(`id="${id}"`));
  assert.ok(qs.every((i) => i > 0) && [...qs].sort((a, b) => a - b).every((v, i) => v === qs[i]), "the six questions, in order");
  for (const href of ["/legal/privacy.html", "/legal/health-data.html", "/legal/terms.html", "/legal/medical-disclaimer.html"]) { assert.ok(HOME.includes(`href="${href}"`), href); assert.ok(fs.existsSync(path.join(ROOT, "public", href)), `${href} exists`); }
  assert.match(HOME, /Consumer Health Data Privacy Policy<\/a> <span class="foot-note">\(Washington My Health My Data Act\)/);
  assert.ok(HOME.includes("© Solia Health"));
});

/* The Questions page (owner, 2026-12-26: "the questions seem illogical"): what it is first, then the rest in the order a first
   visitor asks; every answer is whole sentences; no other app is named or compared with, and nothing is called the only or the most. */
test("the questions: four groups in order, whole answers, no other app named, prices and account rules read from the app", () => {
  const html = page("questions/index.html").html, main = html.slice(html.indexOf('<main id="content">'), html.indexOf("</main>"));
  assert.deepEqual([...main.matchAll(/<h2 id="[^"]+">([^<]+)<\/h2>/g)].map((m) => m[1]), ["About Solia Health", "Your privacy and data", "Plans and price", "Health information"]);
  assert.deepEqual([...main.matchAll(/<details class="q" id="([^"]+)">/g)].map((m) => m[1]), [
    "q-what", "q-who", "q-different", "q-track", "q-accurate", "q-medical", "q-contraception", "q-stage", "q-device", "q-when",
    "q-data", "q-sell", "q-leaves", "q-account", "q-phone", "q-delete", "q-tracking",
    "q-free", "q-cost", "q-adds", "q-week", "q-cancel", "q-keep", "q-shop",
    "q-sources", "q-reviewed", "q-doctor", "q-urgent"]);
  const answer = (id, from = html) => { const s = from.slice(from.indexOf(`id="${id}"`)); return plain(s.slice(s.indexOf('<div class="q-body">'), s.indexOf("</details>"))); };
  for (const [, id] of main.matchAll(/<details class="q" id="([^"]+)">/g)) assert.ok(answer(id).split(" ").length >= 14, `${id}: a whole answer`);
  const text = plain(main);
  assert.ok(!/\b(Clue|Flo|Ovia|Natural Cycles|Stardust)\b|\bthe only\b|\bmost private\b|unlike other|medically reviewed|web app|—/i.test(text), "no other app, no superlative, no review claim, no em dash");
  assert.ok(answer("q-cost").includes(`${D.pricing.tiles[0].price} or ${D.pricing.tiles[1].price}.`));
  assert.ok(answer("q-reviewed").startsWith("Not yet."));
  assert.ok(answer("q-account").startsWith("Not to start. You can try Solia Health as a guest for 2 days."));
  const as = (more) => answer("q-account", renderPages({ ...D, account: { ...D.account, ...more } }).find((p) => p.rel === "questions/index.html").html);
  assert.ok(as({ guest: "" }).startsWith("Yes.") && as({ required: false }).startsWith("No."), "the answer follows the build's sign-in rules");
  // the store answer follows the store links, like the buttons
  assert.equal(answer("q-when"), "The iPhone app is coming soon to the App Store. The Android app is coming soon to Google Play. We don't have a date to share yet.");
  const out = renderPages({ ...D, links: { ...D.links, playStore: "https://play.google.com/store/apps/details?id=com.cyrahealth.app" } }).find((p) => p.rel === "questions/index.html").html;
  assert.equal(answer("q-when", out), "The iPhone app is coming soon to the App Store. The Android app is on Google Play now.");
});

/* "some seperation between section" (owner, 2026-12-25): every page is bands from edge to edge, and no two that touch are alike. */
test("every page is a run of bands: a tinted one first, white between, no two neighbours the same", () => {
  const css = read("site/css/site.css");
  for (const { rel, html } of PAGES) {
    const main = html.slice(html.indexOf('<main id="content">'), html.indexOf("</main>"));
    const run = [...main.matchAll(/class="band band-([a-z]+)([^"]*)"/g)].map((m) => ({ tone: m[1], join: m[2].includes("join") }));
    assert.ok(run.length >= (rel === "404.html" ? 1 : 2), `${rel}: ${run.length} bands`);
    assert.notEqual(run[0].tone, "plain", `${rel}: the band under the white header is tinted`);
    run.forEach((b, i) => { if (i) assert.equal(b.tone === run[i - 1].tone, b.join, `${rel}: band ${i + 1} (${b.tone}) after ${run[i - 1].tone}`); });
    for (const b of run) if (b.tone !== "plain") assert.ok(css.includes(`.band-${b.tone} {`), b.tone);
  }
  const home = [...HOME.matchAll(/class="band band-([a-z]+)/g)].map((m) => m[1]);
  assert.deepEqual(home, ["iris", "plain", "sky", "plain", "rose", "mint", "plain", "peach", "plain", "plain", "iris", "blush"], "the order the owner chose, with the round windows after What it does, then the close");
});

/* The privacy notice (owner, 2026-12-02): a notice, not a consent banner, because there is nothing to accept or refuse. */
test("the privacy notice: on every site page, last in the page, not a dialog, and its script stores and sends nothing", () => {
  for (const { rel, html } of PAGES) {
    assert.equal((html.match(/<section class="notice" id="notice" role="region" aria-label="Privacy notice">/g) || []).length, 1, `${rel}: one notice`);
    const bar = html.slice(html.indexOf('<section class="notice"'));
    assert.ok(html.indexOf('<section class="notice"') > html.indexOf("</footer>") && /<\/section>\n<\/body>/.test(bar), `${rel}: the notice is the last thing in the page`);
    assert.equal(plain(bar.slice(0, bar.indexOf("</section>"))), "No cookies. No trackers. This website stores nothing on your device. Privacy Policy Got it", rel);
    assert.ok(bar.includes("<strong>No cookies. No trackers.</strong>") && bar.includes('<a href="/legal/privacy.html">Privacy Policy</a>'), rel);
    assert.ok(bar.includes('<button type="button" class="btn btn-primary" hidden>Got it</button>'), `${rel}: the button ships hidden, so without JavaScript nothing on the page does nothing`);
    assert.ok(!/role="(dialog|alertdialog)"|aria-modal|<dialog|autofocus|Accept|Reject|Deny|consent/i.test(bar), `${rel}: not a dialog and not a consent banner`);
    assert.match(html, /<script src="\/site\/notice\.js\?v=[0-9a-f]{10}" defer><\/script>/, `${rel}: the notice's script is this site's own file`);
  }
  const js = read("site/static/notice.js");
  assert.ok(!/indexedDB|fetch\(|XMLHttpRequest|sendBeacon|document\.cookie|localStorage|sessionStorage|caches|\.put\(|\.add\(|createObjectStore|import\(|location|navigator/.test(js.replace(/\/\*[\s\S]*?\*\//g, "")), "no request, no cookie, nothing read, stored or changed");
  // it runs: the button appears, and Got it hides the notice and hands focus to the content
  const made = (o) => ({ hidden: false, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, ...o });
  const button = made({ hidden: true, addEventListener(type, fn) { this.on = { type, fn }; } });
  const bar = made({ querySelector: (q) => (q === "button" ? button : null) });
  const main = made({ focus(opts) { this.focused = opts; } });
  vm.runInNewContext(js, { document: { getElementById: (id) => ({ notice: bar, content: main })[id] || null } });
  assert.equal(button.hidden, false); assert.equal(bar.hidden, false); assert.equal(button.on.type, "click");
  button.on.fn();
  assert.equal(bar.hidden, true); assert.deepEqual([main.attrs.tabindex, main.focused.preventScroll], ["-1", true]);
  vm.runInNewContext(js, { document: { getElementById: () => null } }); // a page without the notice: nothing happens, nothing throws
  // the stylesheet: it sticks (it is not fixed, so the end of the page is never covered), hides when told, and never moves
  assert.match(CSS, /\.notice \{ position: sticky; bottom: 12px;/); assert.match(CSS, /\.notice\[hidden\] \{ display: none; \}/);
  assert.ok(!/\.notice[^{]*\{[^}]*(transition|animation)/.test(CSS), "the notice does not animate");
  // only the website's pages have it: the legal pages and the app are other documents
  for (const f of fs.readdirSync(path.join(ROOT, "public", "legal")).filter((n) => n.endsWith(".html"))) assert.ok(!/id="notice"|notice\.js/.test(read(`public/legal/${f}`)), f);
  assert.ok(!/notice\.js/.test(read("index.html")), "the app's own page does not load it");
  const policy = plain(read("public/legal/privacy.html"));
  assert.ok(policy.includes('Every page of the website also shows a short privacy notice; a second small script hides it when you press "Got it". It keeps that only until the page is loaded again, so it stores nothing, and it sends nothing.'), "the policy's This website section names the second script");
});

/* The claim "this website loads nothing from another origin and sets no cookie" (Questions → Does this website track me?). */
test("no page, stylesheet or script references another origin, sets a cookie, or carries inline script or style", () => {
  const sameOrigin = (u) => u.startsWith("/") && !u.startsWith("//");
  for (const { rel, html } of PAGES) {
    assert.ok(html.includes(`<meta http-equiv="Content-Security-Policy" content="${CSP}">`), `${rel}: the policy`);
    for (const m of html.matchAll(/<(link|script|img|source|iframe|video|audio|object|embed|form|use|image)\b[^>]*>/g)) {
      const tag = m[0];
      if (/^<link rel="canonical"/.test(tag)) continue; // the page's own public address: a name, never fetched (checked below)
      assert.ok(!/<(iframe|video|audio|object|embed|form)\b/.test(tag), `${rel}: ${tag}`);
      for (const [, attr, url] of tag.matchAll(/\s(href|src|srcset|action|data|poster)="([^"]*)"/g)) for (const u of url.split(",").map((x) => x.trim().split(/\s+/)[0])) assert.ok(sameOrigin(u), `${rel}: ${attr}="${u}" leaves this origin`);
    }
    for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) assert.ok(/\ssrc="\//.test(m[1]) && !m[2].trim() || /type="application\/ld\+json"/.test(m[1]), `${rel}: an inline script`);
    assert.ok(!/<style\b|\sstyle="|\son[a-z]+="|javascript:/i.test(html), `${rel}: inline style, an event attribute or a javascript: link`);
    assert.ok(!/http-equiv="(set-cookie|refresh)"/i.test(html), `${rel}: a cookie or refresh meta`);
    // a link that leaves the site is only ever a store page, set at build time, or a Library source and its licence
    const topic = LIBRARY.find((t) => rel === `library/${t.id}/index.html`);
    const credited = topic ? [...topic.sources.map((x) => x.url), OGL_URL] : rel === "sources/index.html" ? [OGL_URL] : [];
    for (const [tag, href] of html.matchAll(/<a\b[^>]*\shref="([^"]+)"[^>]*>/g)) {
      const url = href.replace(/&amp;/g, "&");
      assert.ok(sameOrigin(url) || url.startsWith("#") || url.startsWith("mailto:") || credited.includes(url), `${rel}: <a href="${href}">`);
      if (credited.includes(url)) assert.match(tag, / rel="noopener noreferrer"/, `${rel}: ${href}`);
    }
  }
  for (const [, u] of CSS.matchAll(/url\(([^)]+)\)/g)) assert.ok(sameOrigin(u.replace(/["']/g, "")), `site.css: url(${u})`);
  assert.ok(!/@import/.test(CSS), "site.css imports nothing");
  assert.equal(CSP.includes("'unsafe-inline'") || CSP.includes("*") || /https?:/.test(CSP), false, "the policy allows this origin only");
  for (const d of ["default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self'", "font-src 'self'", "form-action 'none'", "base-uri 'none'"]) assert.ok(CSP.includes(d), d);
});

test("download buttons: unset says Coming soon and links nowhere; set links the store pages and adds Apple's banner", () => {
  assert.deepEqual(D.links, { appStore: "", playStore: "", appStoreId: "", supportEmail: "", supportHref: "" }, "the repository's defaults: nothing set");
  assert.ok(HOME.includes('<span class="soon">Coming soon to the App Store</span>') && HOME.includes('<span class="soon">Coming soon to Google Play</span>'));
  assert.ok(!/apps\.apple\.com|play\.google\.com|apple-itunes-app/.test(HOME));
  // the owner's decision (2026-12-01): no page offers the web app; it still answers at /app/ for those who use it
  for (const { rel, html } of PAGES) { assert.ok(!/href="\/app\/[^"]*"/.test(html.replace(/<link rel="(icon|apple-touch-icon)"[^>]*>/g, "")), `${rel}: a link into the web app`); assert.ok(!/web app/i.test(plain(html)), `${rel}: "web app" in the text`); }
  const set = withLinks({ appStore: "https://apps.apple.com/us/app/solia-health/id1234567890", playStore: "https://play.google.com/store/apps/details?id=com.cyrahealth.app", appStoreId: "1234567890" });
  assert.ok(set.includes('<a class="btn btn-primary" href="https://apps.apple.com/us/app/solia-health/id1234567890" rel="noopener">Get it on the App Store</a>'));
  assert.ok(set.includes('<a class="btn btn-primary" href="https://play.google.com/store/apps/details?id=com.cyrahealth.app" rel="noopener">Get it on Google Play</a>'));
  assert.ok(set.includes('<meta name="apple-itunes-app" content="app-id=1234567890">'));
  assert.ok(!set.includes("Coming soon"));
  const one = withLinks({ playStore: "https://play.google.com/store/apps/details?id=com.cyrahealth.app" });
  assert.ok(one.includes("Coming soon to the App Store") && one.includes("Get it on Google Play") && !one.includes("apple-itunes-app"));
  // the support address appears only when set
  assert.ok(!HOME.includes("mailto:"));
  assert.ok(withLinks({ supportEmail: "help@solia.example", supportHref: "mailto:help@solia.example?subject=Solia%20Health%20support" }).includes('<a href="mailto:help@solia.example?subject=Solia%20Health%20support">help@solia.example</a>'));
});

/* The launch list (owner, 2026-12-17: "Add it, switched off"; docs/plans/website.md, the one written exception to
   "requests nothing from another origin"). Off unless the build has VITE_SITE_SIGNUP=on AND an https VITE_API_BASE. */
const LAUNCH_ORIGIN = "https://api.solia.example";
const LAUNCH_ACTION = `${LAUNCH_ORIGIN}/api/marketing/subscribe`;
const withLaunch = (action) => renderPages({ ...D, launch: { action } });

test("launch list: the switch needs both values, and only a bare https origin; the repository's default is off", () => {
  assert.deepEqual(D.launch, { action: "" }, "the repository's defaults: no form");
  assert.equal(launchAction("on", LAUNCH_ORIGIN), LAUNCH_ACTION);
  assert.equal(launchAction(" on ", `${LAUNCH_ORIGIN}/`), LAUNCH_ACTION, "a trailing slash is the same origin");
  for (const [on, base] of [
    ["", LAUNCH_ORIGIN], [undefined, LAUNCH_ORIGIN], ["true", LAUNCH_ORIGIN], ["ON", LAUNCH_ORIGIN], ["1", LAUNCH_ORIGIN], ["off", LAUNCH_ORIGIN], // the address alone never turns it on
    ["on", ""], ["on", undefined], ["on", "http://api.solia.example"], ["on", "//api.solia.example"], ["on", "api.solia.example"], ["on", "https://localhost"],
    ["on", "https://api.solia.example/v1"], ["on", "https://api.solia.example?x=1"], ["on", "https://api.solia.example#x"], ["on", "https://user:pw@api.solia.example"], ["on", "javascript:alert(1)"],
  ]) assert.equal(launchAction(on, base), "", `${on} + ${base}: off`);
  // off: no form, no input, no off-origin action, the strict policy on every page (byte for byte the same pages)
  for (const { rel, html } of PAGES) {
    assert.ok(!/<form\b|<input\b|<label\b|\saction="/.test(html), `${rel}: a form while the switch is off`);
    assert.ok(html.includes(`content="${CSP}"`) && CSP.endsWith("form-action 'none'"), `${rel}: form-action 'none'`);
  }
  assert.deepEqual(withLaunch("").map((p) => p.html), PAGES.map((p) => p.html), "an empty action renders exactly the default pages");
  assert.equal(cspFor(""), CSP);
});

test("launch list on: one plain form on the front page, posting to our backend only, and the policy allows exactly that origin", () => {
  const pages = withLaunch(LAUNCH_ACTION);
  const home = pages.find((p) => p.rel === "index.html").html;
  // every other page is unchanged
  for (const p of pages.filter((x) => x.rel !== "index.html")) assert.equal(p.html, page(p.rel).html, `${p.rel} changes`);
  // exactly one form, in the closing band, after the store lines
  assert.equal((home.match(/<form\b/g) || []).length, 1);
  const form = home.slice(home.indexOf("<form"), home.indexOf("</form>") + 7);
  assert.ok(home.indexOf("<form") > home.indexOf('id="close-h"') && home.indexOf("<form") < home.indexOf("<footer"), "in the closing band");
  assert.ok(form.startsWith(`<form class="launch" method="post" action="${LAUNCH_ACTION}" enctype="application/x-www-form-urlencoded" accept-charset="utf-8">`), form.slice(0, 200));
  // the fields: the backend reads `email` and the honeypot `company` (backend/src/modules/marketing/index.js POST /subscribe)
  const inputs = [...form.matchAll(/<input\b[^>]*>/g)].map((m) => m[0]);
  assert.deepEqual(inputs.map((i) => i.match(/\sname="([^"]+)"/)[1]), ["email", "company"]);
  assert.match(read("backend/src/modules/marketing/index.js"), /router\.post\("\/subscribe"[\s\S]*?b\.email[\s\S]*?b\.company/, "the backend reads those two names");
  const email = inputs[0];
  for (const a of ['id="launch-email"', 'type="email"', 'autocomplete="email"', " required", 'aria-describedby="launch-note"']) assert.ok(email.includes(a), `email input: ${a}`);
  assert.ok(form.includes('<label for="launch-email">Email address</label>'), "the label is tied to the input");
  assert.ok(form.includes('<p class="fine" id="launch-note">'), "the note it describes");
  assert.ok(!/placeholder=|autofocus|checked/.test(form), "no placeholder, no autofocus, nothing pre-ticked");
  // the honeypot: hidden from everyone (display:none, never off-screen), out of the Tab order, never filled by the browser
  assert.match(form, /<div class="launch-hp" hidden><label for="launch-company">Leave this empty<\/label> <input id="launch-company" name="company" type="text" tabindex="-1" autocomplete="off"><\/div>/);
  assert.match(CSS, /\.launch-hp, \.launch-hp\[hidden\] \{ display: none; \}/);
  // one submit button, its words the consent action; the sentence under it, with the policy link
  assert.deepEqual([...form.matchAll(/<button\b[^>]*>([^<]*)<\/button>/g)].map((m) => [m[0].includes('type="submit"'), m[1]]), [[true, "Join the launch list"]]);
  assert.equal(plain(form.match(/<p class="fine" id="launch-note">[\s\S]*?<\/p>/)[0]), "We'll email a link to confirm. News about Solia Health only. Unsubscribe any time. Never sold, never shared for advertising. Privacy Policy");
  assert.ok(form.includes('<a href="/legal/privacy.html">Privacy Policy</a>'));
  assert.ok(!/<script/.test(form) && !/\son[a-z]+=/.test(form), "no script");
  // the policy: form-action is exactly the backend's origin; nothing else changes
  const meta = home.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)[1];
  assert.equal(meta, CSP.replace("form-action 'none'", `form-action ${LAUNCH_ORIGIN}`));
  assert.equal(meta, cspFor(LAUNCH_ORIGIN));
  const dirs = (p) => Object.fromEntries(p.split("; ").map((d) => [d.split(" ")[0], d]));
  const on = dirs(meta), off = dirs(CSP);
  assert.deepEqual(Object.keys(on), Object.keys(off), "the same directives");
  for (const k of Object.keys(off)) if (k !== "form-action") assert.equal(on[k], off[k], k);
  assert.equal(on["form-action"], `form-action ${LAUNCH_ORIGIN}`);
  assert.ok(!("connect-src" in on) && on["default-src"] === "default-src 'none'", "still no fetch or XHR to anywhere");
  // every other reference on the page is still this origin; the only one that leaves it is the form's action
  const away = [...home.matchAll(/\s(href|src|srcset|action|data|poster)="([^"]*)"/g)].filter(([, , u]) => !(u.startsWith("/") && !u.startsWith("//")) && !u.startsWith("#") && !u.startsWith("mailto:"));
  assert.deepEqual(away.map(([, a, u]) => `${a}=${u}`), [`action=${LAUNCH_ACTION}`]);
  // every word is in the register with a real source (the register test covers the default pages)
  const claims = pages.find((p) => p.rel === "index.html").claims;
  for (const t of ["Email address", "Join the launch list", "Leave this empty"]) assert.ok(claims.some((c) => c.text === t), t);
  let rest = plain(form);
  for (const c of [...claims].sort((a, b) => b.text.length - a.text.length)) rest = rest.split(c.text).join(" ");
  assert.equal(rest.replace(/[\s.,;:()→]+/g, ""), "", "the form shows no word outside the register");
  for (const c of claims.filter((x) => plain(form).includes(x.text))) if (c.source !== LABEL) for (const part of c.source.split(/; (?![^()]*\))/)) assert.ok(fs.existsSync(path.join(ROOT, part.split(/[ :,]/)[0])), part);
  const note = claims.find((c) => c.text.startsWith("We'll email a link to confirm."));
  assert.ok(note && note.source.includes("backend/src/modules/marketing/index.js") && note.source.includes("public/legal/privacy.html"));
  // the sentence is literally what the backend and the policy say
  const policy = plain(read("public/legal/privacy.html"));
  assert.ok(policy.includes("We never sell the list, never share it for advertising"));
  assert.ok(read("backend/src/modules/marketing/index.js").includes("To confirm, open this link within 48 hours"));
  // the copy rules still hold with the form shown
  assert.ok(!/guarantee|\bbest\b(?! value)|consent/i.test(plain(form)));
});

test("prices, plan lines and the cancel and keep lines are the app's own, never retyped", () => {
  const [yearly, monthly] = webTiles();
  for (const s of [yearly.price, yearly.note, monthly.price, `${TRIAL_DAYS} days free`, "Best value"]) assert.ok(HOME.includes(s), s);
  assert.ok(HOME.includes(`${PRO_PRODUCTS.annual.ref} a year`) && HOME.includes(`${PRO_PRODUCTS.monthly.ref} a month`));
  // concise by the owner's request: each plan says that it renews, where to cancel is under the plans; each store's steps are on /support/
  assert.ok(plain(HOME).includes("Cancel any time in the App Store or Google Play."));
  assert.ok(plain(HOME).includes(`${monthly.price} Renews every month until you cancel.`));
  assert.ok(plain(HOME).includes(`Free for ${PRO_PRODUCTS.annual.trialDays} days, then ${PRO_PRODUCTS.annual.ref} a year. Renews every year until you cancel.`));
  assert.ok(plain(HOME).includes("Prices are set by the App Store and Google Play and can differ by country"));
  // no price is written in the site's own source: every "$" comes from the app's modules
  for (const f of ["site/pages/home.mjs", "site/pages/layout.mjs", "site/css/site.css"]) assert.ok(!/\$\d/.test(read(f)), `${f}: a price typed by hand`);
});

test("the privacy rows are the app's rows for the features this build ships, and nothing it doesn't ship is claimed", () => {
  const text = plain(HOME);
  assert.ok(text.includes("Your health log lives on your device."));
  // brief by the owner's request: the app's own promise, not its rows; the rows' detail is in the Privacy Policy, linked
  assert.ok(text.includes(D.privacy.storeCopy));
  assert.ok(D.splash.privacy.endsWith("Nothing about your health leaves it unless you turn on a feature that tells you exactly what it sends, or you write it in a message you send us."));
  assert.ok(text.includes("Nothing about your health leaves unless you choose."), "the app's promise in short: the two ways out it names are both her own choice");
  assert.ok(text.includes("No ad networks, no trackers."));
  // balanced (owner, 2026-12-02): the first promise is the section's large line, with the app's storage line as the fact under it
  assert.ok(HOME.includes('<p class="vow-line">Your health log lives on your device.</p>') && HOME.includes(`<p class="vow-fact">${D.privacy.storeCopy}</p>`));
  assert.ok(HOME.includes('<a href="/legal/privacy.html">Read the Privacy Policy</a>'));
  for (const id of ["ai", "wearables", "remindersWeb", "files"]) assert.ok(!text.includes(FLOW_COPY.lines[id]), `row ${id}: the detail stays in the app and the policy`);
  assert.equal(DEFAULT_FEATURES.counts, false); assert.equal(DEFAULT_FEATURES.cloudBackup, false);
  assert.ok(!text.includes(FLOW_COPY.lines.counts) && !text.includes(FLOW_COPY.lines.cloud) && !/weekly counts|cloud backup/i.test(text), "features the shipping build doesn't offer are not described");
  assert.ok(text.includes("Solia Health is not a contraceptive."));
  assert.ok(text.includes("Some product links may be affiliate links: Solia Health may earn a commission."), "the affiliate disclosure, true with no affiliate link configured");
  const some = renderPages({ ...D, shop: { ...D.shop, affiliateCount: 3 } }).find((p) => p.rel === "index.html").html;
  assert.ok(plain(some).includes("Some product links are affiliate links"));
});

test("copy rules: no testimonials, numbers of users, ratings, awards, outcome promises, HIPAA or age claims", () => {
  for (const { rel, html, claims } of PAGES) {
    let text = plain(html.replace(/<head>[\s\S]*?<\/head>/, (h) => h.replace(/<(link|script)[^>]*>/g, "")));
    for (const c of claims.filter(fromLibrary).sort((a, b) => b.text.length - a.text.length)) text = text.split(c.text).join(" ");
    const banned = [/testimonial/i, /\b\d[\d,.]*\+?\s*(million|thousand|k)?\s*(users|women|people|downloads|reviews)\b/i, /★|⭐|\bstars?\b|\brated\b|\brating/i, /award/i, /as seen in|featured in/i,
      /clinically (proven|tested|validated)/i, /doctor[- ]recommended|recommended by (doctors|clinicians)/i, /HIPAA/i, /\bcures?\b(?! or prevent)/i, /guarantee/i, /\b(1[2-9]|21)\+|years? (old|of age)|\bminimum age|\bunder 1[38]\b|\bover 1[38]\b/i,
      /\byour (PCOS|endometriosis|infertility|condition|diagnosis|disease)\b/i, /#1|\bbest\b(?! value)|most accurate|most trusted|leading/i, /\bFDA[- ](approved|cleared)\b(?<!not been reviewed or cleared)/i];
    for (const re of banned) assert.ok(!re.test(text), `${rel}: ${re} matched "${(text.match(re) || [""])[0]}"`);
  }
  assert.ok(plain(HOME).includes("It has not been reviewed or cleared by the U.S. Food and Drug Administration."));
});

test("every word a page shows is in the claims register, and every source names a file that exists", () => {
  for (const { rel, html, claims } of PAGES) {
    // visible text, alt text and labels, the head's title and description, the sharing card's words and the structured data's
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const words = [...html.matchAll(/<meta (?:name="(?:description|twitter:title|twitter:description)"|property="og:(?:title|description|image:alt|site_name)") content="([^"]*)"/g)].map((m) => m[1]);
    for (const x of ld) words.push(x.name, x.description, ...(x.offers ? [x.offers.description] : []));
    let rest = plain(html.replace(/<svg[\s\S]*?<\/svg>|<script[\s\S]*?<\/script>/g, " ")) + " " + [...html.matchAll(/\s(?:alt|aria-label)="([^"]*)"/g)].map((m) => m[1]).concat(words).map(plain).join(" ");
    for (const c of [...claims].sort((a, b) => b.text.length - a.text.length)) { assert.ok(c.text.length > 0, `${rel}: an empty claim`); rest = rest.split(c.text).join(" "); }
    assert.equal(rest.replace(/[\s.,;:()→]+/g, ""), "", `${rel}: text that is not in the register`);
    for (const c of claims) {
      if (c.source === LABEL) continue;
      for (const part of c.source.split(/; (?![^()]*\))/)) { // "; " between entries, not inside a note in brackets
        const file = part.split(/[ :,]/)[0];
        assert.ok(/^(src|backend|site|public|docs|e2e|scripts)\/|^(package\.json|render\.yaml|capacitor\.config\.json)$/.test(file), `${rel}: "${c.text.slice(0, 40)}…" names no file (${part})`);
        const exists = file.includes("*") ? fs.readdirSync(path.join(ROOT, path.dirname(file))).length > 0 : fs.existsSync(path.join(ROOT, file));
        assert.ok(exists, `${rel}: source ${file} does not exist ("${c.text.slice(0, 40)}…")`);
      }
    }
  }
  assert.equal(fs.readFileSync(CLAIMS_FILE, "utf8"), claimsMarkdown(D), "docs/plans/website-claims.md is out of date: run npm run site:claims");
});

/* ---------- the look (Task 2): the app's Soft tokens, not copies ---------- */

test("the site's colours are the app's Soft tokens, generated; site.css itself holds no colour", () => {
  const base = PALETTES.periods[0];
  const tokens = tokensCss(D.tokens);
  assert.equal(D.tokens.palette.id, "periwinkle");
  for (const k of ["primary", "accent", "paper", "card", "ink", "soft", "line"]) {
    assert.ok(tokens.includes(`--${k}:${base[k]}`), `light --${k}`);
    assert.ok(tokens.includes(`--${k}:${base.dark[k]}`), `dark --${k}`);
  }
  for (const scheme of ["light", "dark"]) for (const [k, v] of Object.entries(SCHEME_TOKENS[scheme])) assert.ok(tokens.includes(`${k}:${v}`), `${scheme} ${k}`);
  assert.equal(base.primary, SCHEME_TOKENS.light["--brand"], "the site's palette is the brand's colour");
  assert.ok(tokens.includes(`--ff-display:${STYLE_SHAPE.soft["--ff-display"]}`) && tokens.includes(`--ff-body:${STYLE_SHAPE.soft["--ff-body"]}`));
  assert.match(tokens, /@media \(prefers-color-scheme:dark\)\{:root\{/);
  // each life stage wears the palette the app gives it
  const stage = { cycle: stagePalettes("periods", "My Cycle")[0], ttc: stagePalettes("periods", "Trying to Conceive")[0], preg: stagePalettes("preg", "Pregnancy")[0], peri: stagePalettes("peri", "Perimenopause")[0], meno: stagePalettes("peri", "Menopause")[0] };
  for (const [k, p] of Object.entries(stage)) { assert.ok(tokens.includes(`[data-stage="${k}"]{--primary:${p.primary};--accent:${p.accent}}`), k); assert.ok(tokens.includes(`[data-stage="${k}"]{--primary:${p.dark.primary};--accent:${p.dark.accent}}`), `${k} dark`); }
  assert.notEqual(stage.meno.primary, stage.peri.primary, "Menopause wears the soft teal, Perimenopause the lavender");
  // the hand-written stylesheet: tokens only
  const own = (read("site/css/site.css") + read("site/css/cards.css")).replace(/\/\*[\s\S]*?\*\//g, ""); // cards.css: the sharing card and the ad pictures
  assert.deepEqual(own.match(/#[0-9a-fA-F]{3,8}\b|\b(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\(/g) || [], [], "a colour literal in site/css/site.css or cards.css");
  assert.deepEqual(own.match(/\b(white|black|red|blue|green|gray|grey|purple|pink|orange|yellow|navy|teal|silver|gold|beige|ivory|lavender|coral|salmon|crimson|indigo|violet|magenta|cyan|maroon|olive|lime|aqua|fuchsia|tan|khaki|plum|orchid|peru|sienna|snow|linen)\b(?=[^-{]*[;}])/g) || [], [], "a named colour in site/css/site.css");
  // UI palettes and data-viz ramps stay separate: no ramp or family colour reaches the site
  const viz = new Set([...Object.values(RAMPS), ...Object.values(RAMPS_DARK)].flat(Infinity).concat(SOFT_RAMP.light, SOFT_RAMP.dark, FAMILIES.flatMap((f) => Object.values(f).filter((v) => typeof v === "string" && v.startsWith("#")))).map((v) => String(v).toLowerCase()));
  const used = new Set((CSS.match(/#[0-9a-fA-F]{6}\b/g) || []).map((v) => v.toLowerCase()));
  const ui = new Set([...Object.values(PALETTES).flat().flatMap((p) => [...Object.values(p), ...Object.values(p.dark)]), ...Object.values(SCHEME_TOKENS.light), ...Object.values(SCHEME_TOKENS.dark)].filter((v) => typeof v === "string").flatMap((v) => v.match(/#[0-9a-fA-F]{6}\b/g) || []).map((v) => v.toLowerCase()));
  /* ---- "Tinted bands" (owner, 2026-12-25). Every hex the look adds is generated from an app UI token: the fills and the
     day bands from Aura's four domain tints and the Menopause teal, the tiles from six palettes' own primaries, the night bands
     from the same primaries mixed into the page and the ink. ---- */
  const aura = STYLE_SKINS.aura.light, card = base.card, ink = base.ink;
  const hues = { periwinkle: PALETTES.periods[0], sky: PALETTES.periods[1], lavender: PALETTES.peri[0], seafoam: PALETTES.peri[1], rose: PALETTES.preg[0], apricot: PALETTES.preg[2] };
  assert.deepEqual(Object.keys(D.tokens.hues), Object.keys(hues));
  for (const [id, p] of Object.entries(hues)) assert.deepEqual([p.id, D.tokens.hues[id]], [id, { light: p.primary, dark: p.dark.primary }]);
  const names = ["iris", "sky", "rose", "peach", "mint"];
  assert.deepEqual({ ...HUES }, { iris: "lavender", sky: "sky", rose: "rose", peach: "apricot", mint: "seafoam" });
  const fills = siteFills(D.tokens), day = siteLight(D.tokens), night = siteDark(D.tokens);
  const from = { iris: aura["--tint-you"], sky: aura["--tint-mind"], rose: aura["--tint-body"], peach: aura["--tint-patterns"], mint: hues.seafoam.primary };
  for (const h of names) {
    assert.equal(fills[`--fill-${h}`], mixHex(card, from[h], TONE.fill[h]), `${h}: the fill`);
    assert.equal(fills[`--${h}-deep`], hues[HUES[h]].primary, `${h}: the deep hue`);
    assert.equal(day[`--band-${h}`], fills[`--fill-${h}`], `${h}: by day the band is the fill`);
    assert.deepEqual([day[`--tile-${h}`], night[`--tile-${h}`]], [hues[HUES[h]].primary, hues[HUES[h]].dark.primary], `${h}: the icon tile, deep by day and pastel at night`);
  }
  assert.deepEqual([fills["--pic-peach"], fills["--pic-iris"]], [aura["--tint-patterns"], aura["--tint-you"]]);
  assert.deepEqual([day["--band-plain"], day["--tile-ink"], day["--soft"]], [card, card, mixHex(base.soft, ink, 0.3)]);
  assert.deepEqual([night["--ink"], night["--soft"], night["--line"], night["--primary"], night["--card"], night["--night"]], [card, base.dark.ink, base.dark.soft, card, card, base.dark.paper]);
  assert.deepEqual([night["--day-ink"], night["--day-soft"], night["--day-line"], night["--day-paper"], night["--day-edge"], night["--day-primary"], night["--day-accent"]], [ink, day["--soft"], base.line, base.paper, SCHEME_TOKENS.light["--edge"], base.primary, base.accent], "inside a box at night, the day's words");
  assert.equal(mixHex("#000000", "#FFFFFF", 0.5), "#808080"); assert.equal(pastelOf("#808080"), "#DEDEDE", "a grey stays grey");
  for (const [k, p] of Object.entries(stage)) {
    assert.deepEqual(stageTile(D.tokens.stages[k], card), { "--stage-fill": mixHex(card, pastelOf(p.primary), 0.42), "--stage-p": p.primary, "--stage-a": p.accent }, k);
    assert.ok(tokens.includes(`[data-stage="${k}"]{--stage-fill:${mixHex(card, pastelOf(p.primary), 0.42)};`), `${k}: its own tile`);
  }
  // the words keep their contrast on every band, both schemes; the icon on every tile; neighbours are told apart
  const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const [scheme, t, inks] of [["light", day, [ink, day["--soft"], base.primary]], ["dark", night, [card, night["--soft"], night["--link-night"], night["--warm-night"]]]]) {
    const bands = Object.keys(t).filter((k) => k.startsWith("--band-"));
    assert.deepEqual(bands.map((k) => k.slice(7)).sort(), ["blush", "foot", "iris", "mint", "peach", "plain", "rose", "sky"]);
    for (const k of bands) for (const c of inks) assert.ok(ratio(c, t[k]) >= 4.5, `${scheme}: ${c} on ${k} is ${ratio(c, t[k]).toFixed(2)}`);
    assert.equal(new Set(bands.map((k) => t[k])).size, bands.length, `${scheme}: every band its own colour`);
    for (const h of names) assert.ok(ratio(t["--tile-ink"], t[`--tile-${h}`]) >= 4.5, `${scheme}: the icon on its ${h} tile`);
  }
  for (const h of names) for (const c of [ink, day["--soft"], base.primary]) assert.ok(ratio(c, fills[`--fill-${h}`]) >= 4.5, `${c} on the ${h} box`);
  // the site's own values come after the app's, and none of them is a data-viz colour
  assert.ok(tokens.includes(`@media (prefers-color-scheme:light){:root{--soft:${day["--soft"]};`) && tokens.indexOf(`--soft:${day["--soft"]}`) > tokens.indexOf(`--soft:${base.soft}`));
  assert.ok(tokens.indexOf(`--band-plain:${night["--band-plain"]}`) > tokens.indexOf(`--paper:${base.dark.paper}`));
  for (const v of [...Object.values(fills), ...Object.values(day), ...Object.values(night), ...Object.keys(stage).flatMap((k) => Object.values(stageTile(D.tokens.stages[k], card)))].map((x) => x.toLowerCase())) { if (/^#/.test(v)) { assert.ok(!viz.has(v) || ui.has(v), `${v} is a data-viz colour`); ui.add(v); } }
  // the browser's own chrome is the header's band
  assert.deepEqual(themeColors(D.tokens), { light: card, dark: night["--band-plain"] });
  assert.deepEqual(siteContext(D).theme, themeColors(D.tokens));
  assert.ok(HOME.includes(`<meta name="theme-color" content="${card}" media="(prefers-color-scheme: light)">`), "the light theme colour is on the page");
  // flat: no gradient painted, nothing glassy, a shadow only under what floats (the skip link, the menus, the notice)
  const flat = read("site/css/site.css").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.deepEqual((flat.match(/[\w-]+:\s*[^;{}]*gradient\(/g) || []).map((x) => x.split(":")[0]), ["-webkit-mask", "mask"], "a gradient only fades the phone's foot");
  assert.ok(!/backdrop-filter|@keyframes|animation/.test(flat));
  assert.deepEqual([...flat.matchAll(/([^{}]+)\{[^{}]*box-shadow/g)].map((m) => m[1].trim()), [".skip:focus", ".menu", ".notice"]);
  // its motion is CSS only and written only for a visitor who has not asked for less (e2e/site-wcag.spec.mjs sees the page)
  const still = (css) => { let out = "", i = 0; for (;;) { const at = css.indexOf("@media", i); if (at < 0) return out + css.slice(i); const open = css.indexOf("{", at); if (!/prefers-reduced-motion:\s*no-preference/.test(css.slice(at, open))) { out += css.slice(i, open + 1); i = open + 1; continue; } let depth = 1, j = open + 1; for (; depth > 0; j++) depth += css[j] === "{" ? 1 : css[j] === "}" ? -1 : 0; out += css.slice(i, at); i = j; } };
  assert.equal(still("a{b:c}@media (x) and (prefers-reduced-motion: no-preference){d{animation:e}@media (hover){f{g:h}}}i{j:k}"), "a{b:c}i{j:k}");
  assert.deepEqual(still(read("site/css/site.css").replace(/\/\*[\s\S]*?\*\//g, "")).match(/@keyframes|animation|transition|scroll-behavior:\s*smooth/g) || [], [], "motion outside prefers-reduced-motion: no-preference");
  for (const c of used) assert.ok(ui.has(c), `${c} in the site's CSS is not a UI token`);
  for (const c of used) assert.ok(!viz.has(c) || ui.has(c), `${c} is a data-viz colour`);
  assert.ok(!/--ramp-|--fam-/.test(CSS));
});

test("the faces are the app's own font files, served by the site itself", () => {
  const { css, files } = siteFonts();
  assert.deepEqual(files.map((f) => f.name).sort(), ["fraunces-latin-ext-opsz-normal.woff2", "fraunces-latin-opsz-normal.woff2", "karla-latin-ext-wght-normal.woff2", "karla-latin-wght-normal.woff2"]);
  for (const f of files) assert.ok(fs.statSync(f.from).size > 1000, f.name);
  assert.equal((css.match(/@font-face/g) || []).length, 4);
  assert.ok(css.includes("font-family: 'Fraunces Variable'") && css.includes("font-family: 'Karla Variable'"));
  assert.ok(STYLE_SHAPE.soft["--ff-display"].startsWith("'Fraunces Variable'") && STYLE_SHAPE.soft["--ff-body"].startsWith("'Karla Variable'"), "the same family names the app's tokens ask for");
  for (const [, u] of css.matchAll(/url\(([^)]+)\)/g)) assert.ok(u.startsWith(`${ASSETS}fonts/`) && files.some((f) => u.endsWith(f.name)), u);
  const main = read("src/main.jsx");
  assert.ok(main.includes("@fontsource-variable/fraunces/opsz.css") && main.includes("@fontsource-variable/karla/index.css"), "the same packages the app imports");
  for (const p of siteContext(D).assets.preload) assert.ok(files.some((f) => p.endsWith(f.name)), p);
  for (const f of ["OFL-Fraunces.txt", "OFL-Karla.txt"]) assert.ok(fs.existsSync(path.join(ROOT, "public", "fonts", f)), `${f}: the licence text ships with the app`);
});

test("screenshots are committed, sized and described; the stage illustrations and icons are the app's", () => {
  const shots = JSON.parse(read("site/img/shots.json"));
  const used = [...HOME.matchAll(/<img src="\/site\/img\/([^"]+)" width="(\d+)" height="(\d+)" alt="([^"]+)"/g)];
  assert.deepEqual(used.map((m) => m[1]), ["home-light.webp", ...HOME_WINDOWS.map((id) => `${id}-light.webp`)], "one phone on the front page, Home inside the arc, then the round windows");
  assert.equal((HOME.match(/<figure class="phone/g) || []).length, 1, "one phone");
  assert.equal((HOME.match(/<img\b/g) || []).length, used.length, "every img has src, width, height and alt");
  for (const [, file, w, h, alt] of used) {
    const s = Object.values(shots).find((x) => x.light === file);
    assert.ok(s, file);
    assert.deepEqual([Number(w), Number(h)], [s.width, s.height]);
    assert.ok(alt.length > 40 && /example data/.test(alt), `${file}: the alt text says what is shown and that the data is an example`);
    for (const f of [s.light, s.dark]) { const b = fs.readFileSync(path.join(ROOT, "site", "img", f)); assert.equal(b.subarray(0, 4).toString(), "RIFF"); assert.equal(b.subarray(8, 12).toString(), "WEBP"); assert.ok(b.length < 120_000, `${f} is ${b.length} bytes`); }
    assert.ok(HOME.includes(`<source media="(prefers-color-scheme: dark)" srcset="/site/img/${s.dark}">`), `${file}: its dark twin`);
  }
  assert.equal((HOME.match(/fetchpriority="high"/g) || []).length, 1, "the hero's picture loads first");
  assert.deepEqual([...HOME.matchAll(/<li class="stage" data-stage="([a-z]+)">/g)].map((m) => m[1]), ["cycle", "ttc", "preg", "peri", "meno"]);
  assert.deepEqual([...HOME.matchAll(/<svg class="stageart" data-art="([a-z]+)"/g)].map((m) => m[1]), ["cycle", "ttc", "preg", "peri", "meno", "cycle", "ttc", "preg", "peri", "meno"], "StageArt, rendered from src/components/StageArt.jsx: on the arc, then in the list");
  assert.ok(HOME.includes('<svg class="brandmark" aria-hidden="true"'));
  assert.ok(!/<svg(?![^>]*aria-hidden="true")/.test(HOME), "every drawing is decorative: the words beside it carry the meaning");
});

/* ---------- the stage pages, the Library and the plain pages (owner, 2026-12-24) ---------- */

test("every link inside the site resolves: the page exists, and so does the place on it", () => {
  const ids = Object.fromEntries(PAGES.map((p) => [`/${p.rel.replace(/index\.html$/, "")}`, [...p.html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])]));
  let checked = 0;
  for (const { rel, html } of PAGES) for (const [, href] of html.matchAll(/<a\b[^>]*\shref="(\/[^"]*)"/g)) {
    const u = new URL(href.replace(/&amp;/g, "&"), "https://x.example");
    if (u.pathname.startsWith("/legal/")) assert.ok(fs.existsSync(path.join(ROOT, "public", u.pathname)), `${rel}: ${href}`);
    else {
      assert.ok(ids[u.pathname], `${rel}: ${href} is not a page of the site`);
      if (u.hash) assert.ok(ids[u.pathname].includes(u.hash.slice(1)), `${rel}: ${href} has no target`);
    }
    checked++;
  }
  assert.ok(checked > 1000, `${checked} links checked`);
  // and nothing is an orphan: every page but the 404 is linked from another page
  const linked = new Set(PAGES.flatMap((p) => [...p.html.matchAll(/<a\b[^>]*\shref="(\/[^"#?]*)/g)].map((m) => m[1])));
  for (const p of Object.keys(ids)) if (p !== "/404.html") assert.ok(linked.has(p), `${p} is linked from nowhere`);
});

test("a topic page is the app's topic, whole: every part, every sign to act on, every source, with nothing folded away", () => {
  for (const t of LIBRARY) {
    const { html } = page(`library/${t.id}/index.html`), text = plain(html);
    const lines = [t.title, t.summary, ...t.talk, ...t.points, ...t.helps.flatMap((h) => [h.title, h.label, h.body]), ...t.seeClinician.now, ...t.seeClinician.soon, t.help.ask, t.help.link, ...t.tools.flatMap((x) => [x.title, x.line]), ...t.sources.map((x) => x.title), LIBRARY_COPY.checked(t.checked), LIBRARY_COPY.foot];
    for (const line of lines) assert.ok(text.includes(plain(line)), `${t.id}: "${line.slice(0, 60)}"`);
    assert.ok(!/<details|\shidden(?=[\s>])(?![^<]*Got it)/.test(html), `${t.id}: something is folded away`);
    assert.ok(html.indexOf('href="#clinician"') < html.indexOf('id="talk"'), `${t.id}: the way to "When to see a clinician" comes before the reading`);
    // sources: public sector pages are credited by their licence and never linked or named; every other source is a link
    for (const x of t.sources) assert.ok(x.ogl ? !x.url || !html.includes(x.url) : html.includes(`href="${x.url.replace(/&/g, "&amp;")}"`), `${t.id}: ${x.title}`);
    assert.ok(!/\bNHS\b|nhs\.uk/i.test(html), `${t.id}: names the public sector site`);
    assert.ok(text.includes("This topic is awaiting clinician review."), t.id);
    assert.ok(!/\$\d/.test(text), `${t.id}: a price`);
  }
});

test("no page says or implies that a clinician has reviewed the content", () => {
  for (const { rel, html } of PAGES) assert.ok(!/medically reviewed|clinician[- ]reviewed|reviewed by (a|our|an) |doctor[- ]approved|expert[- ]reviewed|verified by/i.test(plain(html)), rel);
  assert.ok(plain(page("sources/index.html").html).includes("No clinician has signed them off yet."));
  assert.ok(!/\bNHS\b/.test(plain(page("sources/index.html").html)));
});

test("stage pages: every topic of the stage, what Solia does in words, two round windows without a word, and links to the rest", () => {
  const seen = [];
  for (const p of STAGE_PATHS) {
    const { html } = page(`${p}/index.html`);
    const topics = [...html.matchAll(/href="\/library\/([a-z-]+)\/"/g)].map((m) => m[1]);
    assert.ok(new Set(topics).size >= 5, p); seen.push(...new Set(topics));
    assert.ok(!/id="screens"|href="#screens"/.test(html), `${p}: the Screens section is gone`);
    assert.equal((html.match(/<img\b/g) || []).length, 2, `${p}: two pictures`);
    const band = html.match(/<section class="band band-([a-z]+)" aria-label="Parts of two real app screens, with example data">([\s\S]*?)<\/section>/);
    assert.ok(band, `${p}: the windows' band, named for a screen reader`);
    assert.equal(plain(band[2]), "", `${p}: pictures only, no words (owner, 2026-12-27: "just image")`);
    assert.ok(!/sneak pea?k/i.test(html) && !/<h[1-6]|<a\b/.test(band[2]), p);
    const imgs = [...band[2].matchAll(/<figure class="port">\s*<picture>\s*<source media="\(prefers-color-scheme: dark\)" srcset="\/site\/img\/([\w-]+)-dark\.webp">\s*<img src="\/site\/img\/([\w-]+)-light\.webp" width="860" height="860" alt="([^"]+)" loading="lazy" decoding="async">/g)];
    const own = WINDOWS.find((x) => x.page === p);
    assert.deepEqual(imgs.map((m) => m.slice(1)), own.windows.map((w) => [windowId(own, w), windowId(own, w), windowAlt(own, w)]), `${p}: its own two, light and dark, the dial first`);
    for (const [, , , alt] of imgs) assert.match(alt, /^Part of a real Solia Health screen for .+, with example data: .+\.$/, p);
    assert.notEqual(band[1], "iris", `${p}: no violet block`);
    const at = html.indexOf(band[0]); assert.ok(html.indexOf('id="does"') < at && at < html.indexOf('id="topics"'), `${p}: after What Solia does`);
    assert.equal((html.match(/<ul class="rows">[\s\S]*?<\/ul>/)[0].match(/<li>/g) || []).length, 8, `${p}: the tools, in words`);
  }
  assert.deepEqual([...new Set(seen)].sort(), LIBRARY.map((t) => t.id).sort(), "every topic is on a stage page");
});

/* "careful not to show too much of phone interface, otherwise others will rip it" (owner, 2026-12-27) */
/** [width, height] of a WebP with an alpha channel (its VP8X header). */
const webpSize = (b) => { assert.equal(b.subarray(12, 16).toString(), "VP8X"); return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; };
/* "maybe a bit more on main page? like few sneak peak of app but not too revealing?" (owner, 2026-12-28) */
test("the front page: four round windows without a word, each from another life stage and already on that stage's page", () => {
  const band = HOME.match(/<section class="band band-([a-z]+)" aria-label="Parts of four real app screens, with example data">([\s\S]*?)<\/section>/);
  assert.ok(band, "the band, named for a screen reader");
  assert.equal(plain(band[2]), "", "pictures only, no words");
  assert.ok(!/sneak pea?k/i.test(HOME) && !/<h[1-6]|<a\b|<button|tabindex/.test(band[2]), "no heading, and nothing to focus");
  assert.notEqual(band[1], "iris", "no violet block");
  const imgs = [...band[2].matchAll(/<figure class="port">\s*<picture>\s*<source media="\(prefers-color-scheme: dark\)" srcset="\/site\/img\/([\w-]+)-dark\.webp">\s*<img src="\/site\/img\/([\w-]+)-light\.webp" width="860" height="860" alt="([^"]+)" loading="lazy" decoding="async">/g)];
  assert.deepEqual(imgs.map((m) => m[1]), ["window-my-cycle-calendar", "window-trying-to-conceive-logs", "window-pregnancy-home", "window-menopause-patterns"]);
  const from = imgs.map(([, dark, light, alt]) => {
    const p = WINDOWS.find((x) => x.windows.some((w) => windowId(x, w) === dark)), w = p.windows.find((x) => windowId(p, x) === dark);
    assert.deepEqual([light, alt], [dark, windowAlt(p, w)], dark);
    assert.ok(page(`${p.page}/index.html`).html.includes(`/site/img/${dark}-light.webp`), `${dark}: nothing the stage page doesn't show`);
    return p.page;
  });
  assert.equal(new Set(from).size, 4, "four different life stages");
  assert.ok(HOME.indexOf('id="features"') < HOME.indexOf(band[0]) && HOME.indexOf(band[0]) < HOME.indexOf('id="sourcing"'), "after What it does");
  const ids = [...HOME.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, "no id twice (the lines' gradients)");
});

test("the site publishes one whole screen, the hero's, and two round windows per stage page (four of them on the front page too), each a small part of a screen", () => {
  const windows = WINDOWS.flatMap((p) => p.windows.flatMap((w) => ["dark", "light"].map((s) => `${windowId(p, w)}-${s}.webp`)));
  const shots = JSON.parse(read("site/img/shots.json"));
  assert.deepEqual(usedImages(PAGES), ["home-dark.webp", "home-light.webp", "og.jpg", ...windows].sort());
  for (const { rel, html } of PAGES) assert.equal((html.match(/<img\b/g) || []).length, rel === "index.html" ? 5 : STAGE_PATHS.includes(path.dirname(rel)) ? 2 : 0, rel);
  // the repo keeps only those and the ad kit's own source
  assert.deepEqual(fs.readdirSync(path.join(ROOT, "site", "img")).sort(), ["home-dark.webp", "home-light.webp", "log-dark.webp", "log-light.webp", "og.jpg", "shots.json", ...windows].sort());
  assert.deepEqual(Object.keys(shots).sort(), ["home", "log", ...WINDOWS.flatMap((p) => p.windows.map((w) => windowId(p, w)))].sort());
  // cropped when captured (never by the stylesheet), and never more than 55% of the screen
  assert.ok(read("site/shots.mjs").includes("width: 2 * w.r, height: 2 * w.r }") && read("site/shots.mjs").includes('page.screenshot({ type: "png", clip })'));
  assert.deepEqual(WINDOWS.map((p) => p.page).sort(), [...STAGE_PATHS].sort());
  for (const p of WINDOWS) {
    assert.equal(p.windows.length, 2, `${p.page}: exactly two windows`);
    assert.equal(new Set(p.windows.map((w) => w.at)).size, 2, `${p.page}: of two different screens`);
    for (const w of p.windows) {
      const id = windowId(p, w), s = shots[id];
      assert.ok(windowShare(w) > 0 && windowShare(w) <= 0.55, `${id} keeps ${windowShare(w)} of the screen`);
      assert.equal(s.alt, windowAlt(p, w));
      for (const f of [s.light, s.dark]) {
        const b = fs.readFileSync(path.join(ROOT, "site", "img", f));
        assert.deepEqual(webpSize(b), [860, 860], `${f}: a round window's square, not a phone's shape`); assert.deepEqual([s.width, s.height], [860, 860]);
        assert.ok(b.length < 120_000, `${f} is ${b.length} bytes`);
      }
    }
  }
  assert.ok(read("site/build/site.mjs").includes("for (const name of usedImages(pages)) put("), "the build copies what the pages use, not the folder");
});

/* ---------- Task 3: support, delete your account, search and sharing ---------- */

/** [width, height] of a JPEG, from its frame header. */
const jpegSize = (b) => { for (let i = 2; i < b.length - 9;) { if (b[i] !== 0xff) return null; const m = b[i + 1]; if (m >= 0xc0 && m <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } return null; };

const SUPPORT = page("support/index.html").html;
const DELETE = page("delete-account/index.html").html;
const withData = (over, rel) => renderPages({ ...D, ...over }).find((p) => p.rel === rel).html;
const MAIL = { links: { ...D.links, supportEmail: "help@solia.example", supportHref: "mailto:help@solia.example?subject=Solia%20Health%20support" } };

/* ---------- the accessibility statement (owner request 2026-12-01) ---------- */

test("accessibility: the standard it is tested against, what is tested and by which file, how to report a barrier; no compliance claim", () => {
  const html = page("accessibility/index.html").html, text = plain(html);
  assert.ok(text.includes("This website is built and tested to meet WCAG 2.1 Level AA."));
  for (const f of ["e2e/site-axe.spec.mjs", "e2e/site-wcag.spec.mjs", "e2e/lib/contrast.mjs"]) assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  assert.ok(read("e2e/site-axe.spec.mjs").includes('"wcag21aa"'), "the axe audit really asks for WCAG 2.1 AA");
  for (const check of ["320", "200%", "1.4.12", "forcedColors", "reducedMotion", "44px", "skip"]) assert.ok(read("e2e/site-wcag.spec.mjs").includes(check), `the statement's ${check} check exists`);
  assert.ok(text.includes("has not yet been reviewed by people who use screen readers"), "the known limitation is said");
  assert.match(text, /Last reviewed \d{1,2} [A-Z][a-z]+ 20\d\d\./);
  for (const { rel, html: h } of PAGES) {
    assert.ok(!/ADA[- ]compliant|ADA compliance|fully accessible|100% accessible|certified|certification|guarantee/i.test(plain(h)), `${rel}: a compliance or certification claim`);
    assert.ok(h.includes('<a href="/accessibility/">Accessibility</a>'), `${rel}: the footer links the statement`);
  }
  // the address only when it is set; otherwise the app's Help, as on /support/
  assert.ok(!html.includes("mailto:") && text.includes("In the app. Open You → Help & about. An email address for reports has not been set up yet."));
  assert.ok(withData(MAIL, "accessibility/index.html").includes('<a href="mailto:help@solia.example?subject=Accessibility">help@solia.example</a>'));
  assert.ok(sitemapXml("https://x.example", ["/", "/support/", "/delete-account/", "/accessibility/"]).includes("<loc>https://x.example/accessibility/</loc>"));
});

test("support: help, cancelling on each store and restoring purchases, in the app's own words", () => {
  const text = plain(SUPPORT);
  for (const line of Object.values(CANCEL_LINES)) assert.ok(text.includes(line), line);
  assert.ok(text.includes(KEEP_LINE));
  assert.ok(text.includes("Pro is bought through the App Store or Google Play and renews there until you cancel."));
  assert.ok(text.includes("Open You → Plan & account and tap Restore purchases."));
  for (const id of ["help", "cancel", "restore"]) assert.ok(SUPPORT.includes(`<h2 id="${id}">`), id);
  // the address only when it is set; otherwise the app's Help, never an invented address
  assert.ok(!SUPPORT.includes("mailto:") && text.includes("In the app. Open You → Help & about."));
  const mailed = withData(MAIL, "support/index.html");
  assert.ok(mailed.includes('<a href="mailto:help@solia.example?subject=Solia%20Health%20support">help@solia.example</a>') && !plain(mailed).includes("In the app. Open You → Help & about."));
  // You → Help & about, Plan & account and Privacy & your data are the app's real page names
  const menu = read("src/lib/youMenu.js");
  for (const name of ["Help & about", "Plan & account", "Privacy & your data"]) assert.ok(menu.includes(name), name);
});

test("delete your account: the real steps, and what the backend really deletes and keeps", () => {
  const text = plain(DELETE);
  assert.deepEqual([...DELETE.matchAll(/<h2 id="([a-z]+)">/g)].map((m) => m[1]), ["account", "everything", "deleted", "kept", "request"]);
  assert.ok(text.includes("Tap Delete account , then Delete my account .") || text.includes("Tap Delete account, then Delete my account."));
  assert.ok(text.includes("Tap Delete everything and confirm."));
  // what each confirm does, briefly (the app's own words before each confirm say the same, in full)
  assert.ok(D.deletion.account.includes("It can't be undone. It doesn't cancel a Pro subscription") && D.deletion.account.includes("Your health log on this device isn't touched"));
  assert.ok(text.includes("At once, and it can't be undone. It doesn't cancel Pro, and it leaves the log on your device."));
  assert.ok(D.deletion.wipePhone.includes(D.deletion.accountLine) && text.includes("It also deletes your account, if you made one."));
  // what the server does, pinned against the backend's own code
  const accounts = read("backend/src/modules/accounts/index.js");
  for (const s of ['store.remove("account_sessions", (r) => r.accountId === w.acct.id)', 'store.remove("accounts", (a) => a.id === w.acct.id)', "runHooks(ctx.onAccountDelete", 'store.remove("ai_usage"']) assert.ok(accounts.includes(s), s);
  const feedback = read("backend/src/modules/feedback/index.js");
  assert.ok(feedback.includes("export const FEEDBACK_KEEP_DAYS = 365;") && feedback.includes('store.remove("feedback", (r) => r.accountId === id)'));
  assert.ok(text.includes("It is deleted 365 days after it arrived."));
  assert.ok(read("backend/src/modules/shop/index.js").includes("export const TAP_KEEP_DAYS = 400;") && read("backend/src/modules/ai/spend.js").includes("export const SPEND_KEEP_DAYS = 400;"));
  assert.equal((text.match(/kept 400 days/g) || []).length, 2, "the two daily totals and how long each is kept");
  const grants = read("backend/src/modules/subscriptions/index.js");
  assert.ok(grants.includes("r.accountIds = r.accountIds.filter((a) => a !== id); r.accountDeleted = true;"), "a grant keeps its row and loses the account id");
  assert.ok(text.includes("A free Pro grant made for your email stays, without your account, until it is revoked."));
  // without the app: an address only when one is set
  assert.ok(!DELETE.includes("mailto:") && text.includes("An email address for deletion requests has not been set up yet."));
  const mailed = withData(MAIL, "delete-account/index.html");
  assert.ok(mailed.includes('<a href="mailto:help@solia.example?subject=Delete%20my%20Solia%20Health%20account">help@solia.example</a>') && !plain(mailed).includes("has not been set up yet"));
  // the front page now leads here, and to Support
  assert.ok(HOME.includes('<a href="/support/">Support</a>') && HOME.includes('<a href="/delete-account/">Delete your account</a>'));
  const QUESTIONS = page("questions/index.html").html;
  assert.ok(QUESTIONS.includes('<a href="/delete-account/">What is deleted and kept</a>') && QUESTIONS.includes('<a href="/support/">Steps for each store</a>'));
});

test("search and sharing: canonical and the sitemap only with a known address; the card; no rating, ever", () => {
  assert.equal(D.site.url, "", "the repository's default: the site doesn't know its address");
  assert.equal(siteUrl("", "https://cyra-health.onrender.com"), "https://cyra-health.onrender.com");
  assert.equal(siteUrl("https://soliahealth.example/some/path?x=1", "https://cyra-health.onrender.com"), "https://soliahealth.example", "VITE_SITE_URL wins, as an origin");
  for (const bad of ["http://insecure.example", "soliahealth.example", "https://localhost", "javascript:alert(1)", undefined]) assert.equal(siteUrl(bad), "", String(bad));
  for (const { rel, html } of PAGES) {
    assert.ok(!html.includes('rel="canonical"') && !html.includes('property="og:url"'), `${rel}: no guessed address`);
    assert.equal(html.includes('<meta name="robots" content="noindex">'), rel === "404.html", `${rel}: noindex`);
    if (rel === "404.html") { assert.ok(!html.includes("og:image")); continue; }
    assert.ok(html.includes('<meta property="og:image" content="/site/img/og.jpg">') && html.includes('<meta name="twitter:card" content="summary_large_image">'), rel);
    assert.ok(html.includes('<meta property="og:image:width" content="1200">') && html.includes('<meta property="og:image:height" content="630">'), rel);
    const title = html.match(/<title>([^<]+)<\/title>/)[1], desc = html.match(/<meta name="description" content="([^"]+)">/)[1];
    assert.ok(html.includes(`<meta property="og:title" content="${title}">`) && html.includes(`<meta property="og:description" content="${desc}">`), `${rel}: the card says what the page says`);
  }
  // with an address
  const at = renderPages({ ...D, site: { url: "https://soliahealth.example" } });
  const paths = { "index.html": "/", "support/index.html": "/support/", "delete-account/index.html": "/delete-account/", "accessibility/index.html": "/accessibility/" };
  for (const p of PAGES) if (p.rel !== "404.html") paths[p.rel] ||= `/${p.rel.replace(/index\.html$/, "")}`;
  assert.equal(new Set(at.map((p) => p.html.match(/<title>([^<]+)</)[1])).size, at.length, "every page has its own title");
  for (const p of at) {
    if (!paths[p.rel]) { assert.ok(!p.html.includes('rel="canonical"')); continue; }
    assert.ok(p.html.includes(`<link rel="canonical" href="https://soliahealth.example${paths[p.rel]}">`) && p.html.includes(`<meta property="og:url" content="https://soliahealth.example${paths[p.rel]}">`), p.rel);
    assert.ok(p.html.includes('<meta property="og:image" content="https://soliahealth.example/site/img/og.jpg">'));
  }
  assert.equal(sitemapXml("", ["/"]), null);
  assert.deepEqual([...sitemapXml("https://soliahealth.example", ["/", "/support/", "/delete-account/"]).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]), ["https://soliahealth.example/", "https://soliahealth.example/support/", "https://soliahealth.example/delete-account/"]);
  assert.equal(robotsTxt(""), "# Solia Health\nUser-agent: *\nAllow: /\n");
  assert.ok(robotsTxt("https://soliahealth.example").endsWith("\nSitemap: https://soliahealth.example/sitemap.xml\n"));
  assert.ok(!/Disallow/.test(robotsTxt("https://x.example")), "nothing is hidden from robots: /app/ and the draft legal pages say noindex themselves");
  // the sharing card is a committed 1200x630 JPEG of this site's own
  const og = fs.readFileSync(path.join(ROOT, "site", "img", OG_IMAGE.file));
  assert.deepEqual([og[0], og[1]], [0xff, 0xd8], "a JPEG");
  assert.deepEqual(jpegSize(og), [OG_IMAGE.width, OG_IMAGE.height]); assert.deepEqual([OG_IMAGE.width, OG_IMAGE.height], [1200, 630]);
  assert.ok(og.length < 200_000);
  // structured data: on the front page only; never a rating, a review or a count
  const ldOf = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.equal(ldOf(HOME).length, 1); assert.equal(ldOf(SUPPORT).length + ldOf(DELETE).length, 0);
  const ld = ldOf(HOME)[0];
  assert.deepEqual(Object.keys(ld).sort(), ["@context", "@type", "applicationCategory", "description", "name"], "no store page set: no platform and no offer, and never the web app");
  assert.equal(ld["@type"], "SoftwareApplication");
  const full = ldOf(renderPages({ ...D, site: { url: "https://soliahealth.example" }, links: { ...D.links, appStore: "https://apps.apple.com/app/id1234567890", playStore: "https://play.google.com/store/apps/details?id=com.cyrahealth.app" } })[0].html)[0];
  assert.equal(full.operatingSystem, "iOS, Android"); assert.equal(full.offers.description, "Free to download, with an optional Pro subscription."); assert.equal(full.url, "https://soliahealth.example/"); assert.equal(full.installUrl.length, 2);
  for (const x of [ld, full]) assert.ok(!/aggregateRating|ratingValue|ratingCount|"review|award|interactionStatistic|downloads/i.test(JSON.stringify(x)), "no rating or review field");
  assert.ok(!/aggregateRating|"review"|ratingValue/.test(read("site/build/seo.mjs").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")), "the code has no such field to fill");
  // the web build marks the app noindex; the phone build's page is left alone
  assert.ok(read("scripts/build-web.mjs").includes('<meta name="robots" content="noindex" />') && !read("index.html").includes("noindex"));
});

test("the Privacy Policy's \"This website\" section says what the site does, and the earlier rows are still there", () => {
  const html = read("public/legal/privacy.html");
  const i = html.indexOf('<h3 id="p-site">This website</h3>');
  assert.ok(i > html.indexOf('<h2 id="p3">') && i < html.indexOf('<h2 id="p4">'), "inside section 3");
  const part = plain(html.slice(i, html.indexOf("<p>We do not collect your precise location")));
  for (const s of ["sets no cookies, stores nothing in your browser and loads nothing from any other company", "no analytics, no advertising or tracking pixels, and no fonts or scripts from elsewhere", "That script reads nothing from your device and sends nothing to us or to anyone else.", "shows our hosting provider (Render) your device's internet (IP) address, your browser type and the time"]) assert.ok(part.includes(s), s);
  for (const row of ["<td>App settings</td>", "<td>Joining an organization (optional, with an invite code or link from a clinic or employer)</td>", "<td>Every connection to our server</td>"]) assert.ok(html.includes(row), row);
  assert.ok(read("docs/PRIVACY-AUDIT.md").includes('`public/legal/privacy.html` §3 gains "This website"'), "the change is in the audit, flagged for the attorney");
});

/* ---------- Task 4: the ad kit ---------- */

const sourcesExist = (src, what) => {
  if (src === LABEL) return;
  for (const part of src.split(/; (?![^()]*\))/)) {
    const file = part.split(/[ :,]/)[0];
    assert.ok(/^(src|backend|site|public|docs|e2e|scripts)\/|^(package\.json|render\.yaml|capacitor\.config\.json)$/.test(file) && fs.existsSync(path.join(ROOT, file)), `${what}: source ${file} does not exist`);
  }
};

test("ad kit: three concepts, every line within its limit and with a source that exists", () => {
  const concepts = adConcepts(D);
  assert.deepEqual(concepts.map((c) => c.id), ["privacy-first", "life-stages", "quick-log"]);
  for (const c of concepts) {
    assert.ok(c.headlines30.length >= 3 && c.headlines40.length >= 3 && c.primary.length >= 2 && c.descriptions.length >= 2, `${c.id}: enough lines to rotate`);
    for (const l of c.headlines30) assert.ok(l.text.length <= LIMITS.headline30, `${c.id}: "${l.text}" is ${l.text.length} > 30`);
    for (const l of c.headlines40) assert.ok(l.text.length <= LIMITS.headline40 && l.text.length > LIMITS.headline30, `${c.id}: "${l.text}" is ${l.text.length} (31 to 40)`);
    for (const l of c.primary) assert.ok(l.text.length <= LIMITS.primary, `${c.id}: primary text is ${l.text.length} > 125`);
    for (const l of c.descriptions) assert.ok(l.text.length <= LIMITS.description, `${c.id}: "${l.text}"`);
    assert.ok(c.cta.text.length <= LIMITS.cta);
    for (const l of [c.image.headline, c.image.sub, ...c.headlines30, ...c.headlines40, ...c.primary, ...c.primaryLong, ...c.descriptions, c.cta]) sourcesExist(l.src, `${c.id} "${l.text.slice(0, 30)}"`);
  }
  const s = storeListing(D);
  for (const k of ["name", "subtitle", "short", "promo", "keywords"]) { assert.ok(s[k].text.length <= LIMITS[k], `${k} is ${s[k].text.length} > ${LIMITS[k]}`); sourcesExist(s[k].src, k); }
  assert.deepEqual([LIMITS.name, LIMITS.subtitle, LIMITS.short, LIMITS.promo, LIMITS.keywords], [30, 30, 80, 170, 100]);
  assert.equal(s.name.text, JSON.parse(read("capacitor.config.json")).appName);
  assert.ok(!/[A-Z]{4,}|!|free|best|#1|\$|\d/.test(`${s.name.text} ${s.subtitle.text} ${s.short.text}`), "no price, ranking, shouting or number in the name, subtitle or short description");
  assert.ok(s.keywords.text.split(",").every((k) => /^[a-z]+$/.test(k)) && !/flo|clue|natural cycles|ovia|apple|google/i.test(s.keywords.text), "plain keywords, no other app's name");
  // the app's own sentences are still the app's
  assert.equal(concepts[2].image.headline.text, "Track in 30 seconds a day.");
  assert.equal(concepts[1].image.sub.text, "One stage at a time. Changing it keeps everything you've logged.");
});

test("ad kit: no line speaks about the reader's own health, promises a result, names a price or breaks the copy rules", () => {
  const lines = [...adConcepts(D).flatMap((c) => [c.image.headline, c.image.sub, ...c.headlines30, ...c.headlines40, ...c.primary, ...c.primaryLong, ...c.descriptions]), ...Object.values(storeListing(D))].map((l) => l.text);
  const banned = [/\?/, /\bare you\b|\bdo you\b|\bstruggling\b|\bsuffering\b|\btired of\b/i,
    /\byour (period|periods|cycle|cycles|pregnancy|baby|fertility|ovulation|menopause|perimenopause|pcos|symptoms?|hot flashes|body|hormones|weight|condition|diagnosis)\b/i,
    /\byou(?:'re| are) (pregnant|trying|menopausal|perimenopausal|ovulating|late)\b/i,
    /testimonial|\b\d[\d,.]*\+?\s*(million|thousand|k)?\s*(users|women|people|downloads|reviews)\b/i, /★|⭐|\bstars?\b|\brated\b|\brating/i, /award|as seen in|featured in/i,
    /clinically|doctor[- ]recommended|recommended by|HIPAA|\bcures?\b|\btreats?\b|\bprevents?\b|guarantee|\bproven\b|\baccurate\b|\bbalance your\b|\bfix\b|\bboost\b|lose weight/i,
    /\$\s?\d|\bfree trial\b|\b\d+% off\b|\bdiscount\b/i, /#1|\bbest\b|most trusted|\bleading\b|\bonly app\b/i, /\b(1[2-9]|21)\+|years? (old|of age)|\bminimum age/i];
  for (const text of lines) for (const re of banned) assert.ok(!re.test(text), `"${text}" matches ${re}`);
  // "your" appears only with a device, a phone or the log itself
  for (const text of lines) for (const [, noun] of text.matchAll(/\byour ([a-z]+)/gi)) assert.ok(["device", "phone", "log", "health"].includes(noun.toLowerCase()), `"your ${noun}" in "${text}"`);
  for (const text of lines.filter((t) => /your health\b/i.test(t))) assert.ok(/your health log|about your health leaves/i.test(text), `"${text}": "your health" only as the app's own privacy sentence`);
  // fertility is never mentioned without the estimate / not-a-contraceptive line beside it
  for (const text of lines.filter((t) => /fertile window/i.test(t))) assert.ok(/estimate/i.test(text) && /not a contraceptive/i.test(text), text);
  const rules = RULES.map(([title]) => title).join(" | ");
  for (const must of ["Meta", "personal attributes", "Google Ads: healthcare", "personalised advertising", "1.4.1 and 5.1.3", "FTC: truth in advertising", "Health Breach Notification Rule", "Affiliate disclosure"]) assert.ok(rules.includes(must), `the checklist covers ${must}`);
});

test("ad kit: ADS.md is generated and says it is not legal advice; twelve pictures at twice the named size, never in the website build", () => {
  const md = adsMarkdown(D);
  assert.equal(fs.readFileSync(ADS_FILE, "utf8"), md, "docs/marketing/ADS.md is out of date: run npm run site:ads -- --md");
  assert.ok(md.includes("**This is not legal advice.**") && md.includes("Have your attorney review the kit and the checklist before any") && md.includes("(not legal advice)"));
  assert.ok(md.includes("No outside page could be opened while this was written"), "it says the policies were not re-read");
  assert.deepEqual(AD_SIZES.map((s) => s.id), ["1080x1080", "1080x1350", "1080x1920", "1200x628"]);
  const cards = adCards(D);
  assert.equal(cards.length, 12);
  for (const c of cards) {
    assert.equal(path.dirname(c.out), ADS_DIR); assert.equal(c.scale, 2, "deviceScaleFactor 2");
    assert.ok(fs.existsSync(c.out), `${path.basename(c.out)}: run npm run site:ads`);
    assert.deepEqual(jpegSize(fs.readFileSync(c.out)), [c.width * 2, c.height * 2], path.basename(c.out));
    assert.ok(!/prefers-color-scheme/.test(c.html), "light only");
    assert.ok(!/https?:\/\//.test(c.html.replace(/xmlns="http:\/\/www\.w3\.org\/[^"]+"/g, "")), "a card loads nothing from anywhere: fonts and pictures are inside it");
  }
  assert.deepEqual(fs.readdirSync(ADS_DIR).sort(), cards.map((c) => path.basename(c.out)).sort(), "nothing else in docs/marketing/ads/");
  // not shipped: the site builder copies only the pictures the pages use, and the ads are not there
  const builder = read("site/build/site.mjs");
  assert.ok(!/marketing|ads\.mjs/.test(builder.replace(/\/\*[\s\S]*?\*\//g, "")));
  assert.ok(!fs.readdirSync(path.join(ROOT, "site", "img")).some((f) => /privacy-first|life-stages|quick-log/.test(f)));
});

