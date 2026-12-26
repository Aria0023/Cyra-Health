/* The legal pages in public/legal/ (docs/legal/README.md): drafts stay unpublishable until filled in, every link
   between them works, the clauses the stores and California require are present, and no page makes a promise the
   build can't keep. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "public");
const DIR = join(ROOT, "legal");
const PAGES = readdirSync(DIR).filter((f) => f.endsWith(".html"));
const read = (f) => readFileSync(join(DIR, f), "utf8");
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");

test("the five legal pages exist", () => {
  assert.deepEqual([...PAGES].sort(), ["health-data.html", "index.html", "medical-disclaimer.html", "privacy.html", "terms.html"]);
});

test("a page with an unfilled placeholder or a draft notice is marked draft and kept out of search engines", () => {
  for (const f of PAGES) {
    const h = read(f);
    const unfilled = h.includes('class="ph"');
    const draft = /class="draft"/.test(h);
    if (unfilled) assert.ok(draft, `${f}: placeholders without the draft notice`);
    if (unfilled || draft) assert.match(h, /<meta name="robots" content="noindex, nofollow">/, `${f}: a draft must be noindex`);
  }
});

test("every page is a complete, accessible document", () => {
  for (const f of PAGES) {
    const h = read(f);
    assert.match(h, /^<!doctype html>/i, f);
    assert.match(h, /<html lang="en">/, f);
    assert.match(h, /<meta name="viewport"/, f);
    assert.match(h, /<title>[^<]+· Solia Health<\/title>/, f);
    assert.match(h, /<main id="content">/, f);
    assert.equal((h.match(/<h1>/g) || []).length, 1, `${f}: one h1`);
    assert.match(h, /class="skip" href="#content"/, f);
  }
});

test("every internal link and anchor resolves", () => {
  for (const f of PAGES) {
    const h = read(f);
    for (const [, href] of h.matchAll(/href="([^"]+)"/g)) {
      if (/^https?:|^mailto:/.test(href)) continue;
      if (href.startsWith("#")) { assert.ok(h.includes(`id="${href.slice(1)}"`), `${f}: missing anchor ${href}`); continue; }
      const p = href.split("#")[0];
      if (p === "/") continue; // the app itself
      assert.ok(existsSync(join(ROOT, p)), `${f}: broken link ${href}`);
    }
  }
});

test("the Terms carry the protections and the disclosures the stores and California require", () => {
  const t = text(read("terms.html"));
  for (const must of [
    /not a medical device/i, /Do not rely on the Service to prevent pregnancy/, /call 911/, /988/,
    /AI output can be inaccurate/, /cannot see, recover or restore your log/,
    /Pro subscriptions renew automatically/, /until you cancel/, /Settings → your name → Subscriptions/, /Payments & subscriptions/,
    /free trial/i, /Tips are voluntary/,
    /"AS IS"/, /FIFTY U\.S\. DOLLARS/, /indemnify/, /Civil Code section 1542/,
    /individual arbitration/, /CLASS-ACTION AND JURY WAIVER|Class-action and jury waiver/i, /opt out of this agreement to arbitrate/, /within 30 days/, /Mass filings/, /public injunctive relief/,
    /Federal Arbitration Act/, /State of California/, /1789\.3/, /\(800\) 952-5210/,
    /Apple and Apple's subsidiaries are third-party beneficiaries/, /maintenance and support/, /terrorist supporting/,
    /Digital Millennium Copyright Act/,
  ]) assert.match(t, must, String(must));
});

test("the privacy pages say what the build does and promise nothing it can't keep", () => {
  const p = text(read("privacy.html")), h = text(read("health-data.html"));
  for (const must of [/never sell/i, /Global Privacy Control/, /Health Breach Notification Rule/, /Confidentiality of Medical Information Act/, /RevenueCat/, /Anthropic/, /Render/, /50 contributions/, /365 days/]) assert.match(p, must, String(must));
  for (const must of [/RCW 19\.373/, /withdraw your consent/i, /appeal/i, /do not sell consumer health data/i, /geofences/]) assert.match(h, must, String(must));
  for (const f of PAGES) {
    const s = text(read(f));
    for (const bad of [/HIPAA[- ]compliant/i, /100% (secure|safe|private)/i, /can(not|'t) be hacked/i, /guarantee(s|d)? (the )?(security|privacy)/i, /FDA[- ](approved|cleared)/i, /SOC ?2/i])
      assert.ok(!bad.test(s.replace(/cannot guarantee the security/gi, "")), `${f}: ${bad}`);
  }
});

test("the policy sentences corrected on 2026-12-19 stay true of the build (docs/legal/PRIVACY-GAP-ANALYSIS.md Part 3)", () => {
  const p = text(read("privacy.html")), h = text(read("health-data.html"));
  // the app's cloud backup is the account backup: backend backup module accountTtlDays 365 after the last write
  assert.match(p, /deleted automatically 365 days after you last saved it/);
  assert.match(p, /deleted automatically 365 days after you last saved a backup with it/);
  // chat sends the message, up to 6 earlier messages and the summary (backend ai/tasks.js)
  assert.match(p, /in chat, your message \(up to 500 characters\) with your last few messages in that chat \(up to 6/);
  // "Ask with evidence" uses the provider's web search; the wording waits for Anthropic's terms
  for (const s of [p, h]) assert.match(s, /may run web searches based on what you send/);
  // phone builds start RevenueCat at launch (src/lib/purchase.js startStore); the web build has no store
  assert.doesNotMatch(p, /no third party is contacted when you simply use the app\b/);
  assert.match(p, /On the iPhone and Android apps, each time the app starts it asks RevenueCat/);
  assert.doesNotMatch(h, /email hash/);
  assert.match(h, /anonymous weekly counts, where offered/);
  assert.match(h, /Your encrypted backup \(where offered\)/);
});

test("the legal pages wear the website's bands, in the website's own colours", async () => {
  const { loadAppData } = await import("../../site/build/app-data.mjs");
  const { siteDark, siteFills, siteLight, mixHex } = await import("../../site/build/tokens.mjs");
  const { tokens } = await loadAppData();
  const L = siteLight(tokens), D = siteDark(tokens), F = siteFills(tokens), p = tokens.palette.light;
  const css = read("legal.css"), dark = css.slice(css.indexOf("@media"));
  const has = (part, scheme, o) => { for (const [k, v] of Object.entries(o)) assert.ok(part.includes(`--${k}: ${v.toLowerCase()};`), `${scheme} --${k} is ${v}`); };
  const link = mixHex(p.ink, p.primary, 0.74);
  has(css.slice(0, css.indexOf("@media")), "light", { bg: L["--band-plain"], ink: p.ink, muted: L["--soft"], line: mixHex(p.card, p.ink, 0.2), link, focus: link, card: F["--fill-iris"], band: L["--band-iris"], foot: L["--band-foot"], note: F["--fill-rose"] });
  has(dark, "dark", { bg: D["--band-plain"], ink: D["--ink"], muted: D["--soft"], line: mixHex(D["--band-plain"], D["--ink"], 0.3), link: D["--link-night"], focus: D["--ink"], card: D["--band-iris"], band: D["--band-iris"], foot: D["--band-foot"], note: D["--band-rose"] });
  for (const f of PAGES) assert.match(read(f), /<main id="content">\n<div class="head"><div class="in">\n<div class="draft"[\s\S]*?<h1>[\s\S]*?<p class="meta">[\s\S]*?<\/div><\/div>\n<div class="in">/, `${f}: the draft notice and the title sit in the tinted band`);
});
