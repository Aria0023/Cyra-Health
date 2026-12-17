/* The frame every website page shares: <head>, the header, the footer, a phone with a real app screenshot.
   Plain strings, no inline style and no inline script (the pages carry a strict Content-Security-Policy). */
import { LABEL, escAttr } from "./copy.mjs";

/* Nothing but this site's own files may load, and no form can post anywhere: the browser enforces "requests nothing from
   another origin" even if a later edit slips a link in. */
export const CSP = "default-src 'none'; img-src 'self'; style-src 'self'; font-src 'self'; script-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'";
/* The one written exception (owner, 2026-12-17, docs/plans/website.md): when the build turns the launch-list form on
   (site/build/app-data.mjs launchAction), the front page's policy lets a form post to our own backend's origin, and to
   nothing else. Every other directive is unchanged: still no connect-src, no script, style or font from elsewhere. */
export const cspFor = (formOrigin = "") => (formOrigin ? CSP.replace("form-action 'none'", `form-action ${formOrigin}`) : CSP);

const SRC_BRAND = "docs/brand/README.md the product's name";

/** Where a link goes: a page when the site has it, else the fallback (an anchor on the front page). */
export const hrefFor = (ctx, page, fallback) => (ctx.pages.includes(page) ? `/${page}/` : fallback);

/* On the front page go.js comes first in <head>, before the stylesheet and the font preloads: someone who already uses the
   app is sent on as early as the browser can run a script, and nothing has been drawn yet. */
export function head(ctx, c, { title, titleSource = LABEL, description, redirect = false, noindex = false, extra = "", formOrigin = "" }) {
  const { theme, assets } = ctx;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${escAttr(cspFor(formOrigin))}">
${redirect ? `<script src="${assets.go}"></script>\n` : ""}<meta name="referrer" content="no-referrer">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="${theme.light}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="${theme.dark}" media="(prefers-color-scheme: dark)">
<title>${c.t(title, titleSource)}</title>
<meta name="description" content="${c.attr(description.text, description.source)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ""}${extra}<link rel="icon" type="image/svg+xml" href="/app/icons/favicon.svg">
<link rel="icon" type="image/png" sizes="192x192" href="/app/icons/icon-192.png">
<link rel="apple-touch-icon" href="/app/icons/apple-touch-icon.png">
${assets.preload.map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join("\n")}
<link rel="stylesheet" href="${assets.css}">
<script src="${assets.notice}" defer></script>
</head>`;
}

export function header(ctx, c, { home = false } = {}) {
  const at = (id) => (home ? `#${id}` : `/?site=1#${id}`);
  const nav = [["privacy", "Privacy"], ["stages", "Life stages"], ["features", "What it does"], ["pricing", "Pricing"], ["questions", "Questions"]];
  return `<a class="skip" href="#content">${c.t("Skip to the content", LABEL)}</a>
<header class="top">
<div class="wrap top-in">
<a class="brand" href="/?site=1">${ctx.d.brandMark}<span class="brand-name">${c.t("Solia", SRC_BRAND)}</span> <span class="brand-sub">${c.t("Health", SRC_BRAND)}</span></a>
<nav class="top-nav" aria-label="${c.attr("Sections", LABEL)}">
${nav.map(([id, label]) => `<a href="${at(id)}">${c.t(label, LABEL)}</a>`).join("\n")}
</nav>
</div>
</header>`;
}

/* The front page says the guidance line in its hero, so its footer doesn't repeat it. */
export function footer(ctx, c, { home = false } = {}) {
  const { d } = ctx;
  const support = hrefFor(ctx, "support", "/?site=1#q-cancel");
  const del = hrefFor(ctx, "delete-account", "/?site=1#q-delete");
  const L = "public/legal/";
  return `<footer class="foot">
<div class="wrap foot-in">
<div class="foot-brand">
<a class="brand" href="/?site=1">${d.brandMark}<span class="brand-name">${c.t("Solia", SRC_BRAND)}</span> <span class="brand-sub">${c.t("Health", SRC_BRAND)}</span></a>
${home ? "" : `<p>${c.t(d.splash.guidance, "src/locales/en-ui.js splash.guidanceNeverADiagnosisFor (the app's first screen)")}</p>`}
</div>
<nav class="foot-nav" aria-label="${c.attr("Policies and help", LABEL)}">
<ul>
<li><a href="/legal/privacy.html">${c.t("Privacy Policy", `${L}privacy.html`)}</a></li>
<li><a href="/legal/health-data.html">${c.t("Consumer Health Data Privacy Policy", `${L}health-data.html`)}</a> <span class="foot-note">${c.t("(Washington My Health My Data Act)", `${L}health-data.html: "required by Washington's My Health My Data Act (RCW 19.373)"`)}</span></li>
<li><a href="/legal/terms.html">${c.t("Terms of Use", `${L}terms.html`)}</a></li>
<li><a href="/legal/medical-disclaimer.html">${c.t("Medical disclaimer", `${L}medical-disclaimer.html`)}</a></li>
</ul>
<ul>
<li><a href="${support}">${c.t("Support", LABEL)}</a></li>
<li><a href="${del}">${c.t("Delete your account", LABEL)}</a></li>
<li><a href="${hrefFor(ctx, "accessibility", "/accessibility/")}">${c.t("Accessibility", LABEL)}</a></li>
</ul>
</nav>
${d.legalDraft ? `<p class="foot-draft">${c.t("Draft policies, awaiting attorney review.", `${L}*.html: every page carries the "Draft, not in effect" notice (checked at build time, site/build/app-data.mjs legalDraft)`)}</p>\n` : ""}<p class="foot-copy">${c.t("© Solia Health", LABEL)}</p>
</div>
</footer>
${notice(ctx, c)}`;
}

/* The privacy notice at the foot of every site page (owner, 2026-12-02). A notice, not a consent banner: the site sets
   no cookie and runs no tracker, so there is nothing to accept or refuse, and an Accept / Reject pair would mislead.
   Not a dialog: it takes no focus and blocks nothing. It comes last in the page so the reading and Tab order end on it,
   and it sticks to the bottom of the window while the page is longer than the window (site.css .notice). "Got it"
   (site/static/notice.js) hides it for this page view, in memory: nothing is stored, so it shows again on the next
   load. The button ships hidden and the script reveals it, so without JavaScript there is no button that does nothing. */
export function notice(ctx, c) {
  return `<section class="notice" id="notice" role="region" aria-label="${c.attr("Privacy notice", LABEL)}">
<p>${c.h("<strong>No cookies. No trackers.</strong> This website stores nothing on your device.", "site/pages/layout.mjs CSP (nothing loads from another origin); site/static/notice.js and site/static/go.js (neither stores, reads or sends anything); package.json (no advertising or analytics dependency); src/lib/site.test.mjs; e2e/site.spec.mjs (a real browser: no cookie, nothing in localStorage, sessionStorage, IndexedDB or a cache, no worker, after Got it too); public/legal/privacy.html (This website)")}</p>
<div class="notice-acts">
<a href="/legal/privacy.html">${c.t("Privacy Policy", "public/legal/privacy.html")}</a>
<button type="button" class="btn btn-primary" hidden>${c.t("Got it", "site/static/notice.js (hides the notice for this page view, in memory only)")}</button>
</div>
</section>`;
}

/** A phone showing one committed screenshot (site/img/shots.json), light or dark with the visitor's scheme. */
export function phone(ctx, c, id, { eager = false, cls = "" } = {}) {
  const s = ctx.shots[id];
  if (!s) throw new Error(`[solia] no screenshot "${id}" in site/img/shots.json: run npm run site:shots`);
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"';
  return `<figure class="phone${cls ? ` ${cls}` : ""}">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="${ctx.assets.img}${s.dark}">
<img src="${ctx.assets.img}${s.light}" width="${s.width}" height="${s.height}" alt="${c.attr(s.alt, "site/img/shots.json: a screenshot of the web app captured by site/shots.mjs from the demo seed (VITE_DEMO_SEED)")}" ${load}>
</picture>
</figure>`;
}

export const iconChip = (ctx, name) => `<span class="chip-ico" aria-hidden="true">${ctx.d.icons[name]}</span>`;
export const mailto = (email) => `mailto:${escAttr(email)}`;
