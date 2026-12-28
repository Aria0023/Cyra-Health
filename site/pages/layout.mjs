/* The frame every website page shares: <head>, the header, the footer, a phone with a real app screenshot.
   Plain strings, no inline style and no inline script (the pages carry a strict Content-Security-Policy). */
import { LABEL, escAttr } from "./copy.mjs";
import { headSeo } from "../build/seo.mjs";

/* Nothing but this site's own files may load, and no form can post anywhere: the browser enforces "requests nothing from
   another origin" even if a later edit slips a link in. */
export const CSP = "default-src 'none'; img-src 'self'; style-src 'self'; font-src 'self'; script-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'";
/* The one written exception (owner, 2026-12-17, docs/plans/website.md): when the build turns the launch-list form on
   (site/build/app-data.mjs launchAction), the front page's policy lets a form post to our own backend's origin, and to
   nothing else. Every other directive is unchanged: still no connect-src, no script, style or font from elsewhere. */
export const cspFor = (formOrigin = "") => (formOrigin ? CSP.replace("form-action 'none'", `form-action ${formOrigin}`) : CSP);

const SRC_BRAND = "docs/brand/README.md the product's name";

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

/* The header's pages and the footer's site map, one list each, so the two menus never disagree. */
const STAGES_SRC = "src/lib/onboarding.js STAGE_CARDS (the five stages); src/lib/modules.js (the PCOS module)";
const STAGE_NAV = [["/my-cycle/", "My Cycle"], ["/trying-to-conceive/", "Trying to conceive"], ["/pregnancy/", "Pregnancy"], ["/menopause/", "Perimenopause and menopause"], ["/pcos/", "PCOS"]];
const MAIN_NAV = [["/library/", "Library"], ["/pricing/", "Pricing"], ["/questions/", "Questions"], ["/privacy/", "Privacy"]];

/* The menus are the browser's own popovers (popovertarget): no script, Escape and a tap outside close them, focus goes
   back to the button, and the browser itself tells a screen reader whether the menu is open. A browser without popovers
   shows the same links as a plain list under the header, and no button (site.css). `at` is the page's own address, or
   the section it belongs to. */
export function header(ctx, c, { at = "" } = {}) {
  const here = (href) => (href === at ? ' aria-current="page"' : at.startsWith(href) ? ' aria-current="true"' : "");
  const link = ([href, label], src = LABEL) => `<a href="${href}"${here(href)}>${c.t(label, src)}</a>`;
  const inStages = STAGE_NAV.some(([h]) => h === at);
  const stageLinks = () => `<ul>\n${STAGE_NAV.map((x) => `<li>${link(x, STAGES_SRC)}</li>`).join("\n")}\n</ul>`;
  return `<a class="skip" href="#content">${c.t("Skip to the content", LABEL)}</a>
<header class="top">
<div class="wrap top-in">
<a class="brand" href="/?site=1">${ctx.d.brandMark}<span class="brand-name">${c.t("Solia", SRC_BRAND)}</span> <span class="brand-sub">${c.t("Health", SRC_BRAND)}</span></a>
<nav class="top-nav" aria-label="${c.attr("Main", LABEL)}">
<button type="button" class="menu-btn${inStages ? " is-here" : ""}" popovertarget="stage-menu">${c.t("Life stages", LABEL)}${ctx.d.icons.chevron}</button>
${MAIN_NAV.map((x) => link(x)).join("\n")}
</nav>
<button type="button" class="menu-btn menu-all" popovertarget="site-menu">${c.t("Menu", LABEL)}${ctx.d.icons.chevron}</button>
</div>
<nav class="menu menu-stages" id="stage-menu" popover aria-label="${c.attr("Life stage pages", LABEL)}">
${stageLinks()}
</nav>
<nav class="menu menu-site" id="site-menu" popover aria-label="${c.attr("All pages", LABEL)}">
<p>${c.t("Life stages", LABEL)}</p>
${stageLinks()}
<p>${c.t("Explore", LABEL)}</p>
<ul>
${[...MAIN_NAV, ["/sources/", "How we source"]].map((x) => `<li>${link(x)}</li>`).join("\n")}
</ul>
</nav>
</header>`;
}

/* The front page says the guidance line in its hero, so its footer doesn't repeat it. */
export function footer(ctx, c, { home = false } = {}) {
  const { d } = ctx;
  const L = "public/legal/";
  const col = (id, title, items) => `<nav class="foot-nav" aria-labelledby="${id}">
<h2 id="${id}">${c.t(title, LABEL)}</h2>
<ul>
${items.map(([href, label, src = LABEL]) => `<li><a href="${href}">${c.t(label, src)}</a></li>`).join("\n")}
</ul>
</nav>`;
  return `<footer class="foot">
<div class="wrap foot-in">
<div class="foot-brand">
<a class="brand" href="/?site=1">${d.brandMark}<span class="brand-name">${c.t("Solia", SRC_BRAND)}</span> <span class="brand-sub">${c.t("Health", SRC_BRAND)}</span></a>
${home ? "" : `<p>${c.t(d.splash.guidance, "src/locales/en-ui.js splash.guidanceNeverADiagnosisFor (the app's first screen)")}</p>`}
</div>
${col("foot-stages", "Life stages", STAGE_NAV.map((x) => [...x, STAGES_SRC]))}
${col("foot-explore", "Explore", [["/library/", "Library"], ["/pricing/", "Pricing"], ["/questions/", "Questions"], ["/?site=1#organizations", "Clinics and employers"]])}
${col("foot-trust", "Trust", [["/privacy/", "Privacy"], ["/sources/", "How we source"], ["/legal/medical-disclaimer.html", "Medical disclaimer", `${L}medical-disclaimer.html`], ["/accessibility/", "Accessibility"]])}
${col("foot-help", "Help", [["/support/", "Support"], ["/delete-account/", "Delete your account"]])}
<nav class="foot-nav foot-legal" aria-label="${c.attr("Policies", LABEL)}">
<ul>
<li><a href="/legal/privacy.html">${c.t("Privacy Policy", `${L}privacy.html`)}</a></li>
<li><a href="/legal/health-data.html">${c.t("Consumer Health Data Privacy Policy", `${L}health-data.html`)}</a> <span class="foot-note">${c.t("(Washington My Health My Data Act)", `${L}health-data.html: "required by Washington's My Health My Data Act (RCW 19.373)"`)}</span></li>
<li><a href="/legal/terms.html">${c.t("Terms of Use", `${L}terms.html`)}</a></li>
</ul>
</nav>
${d.legalDraft ? `<p class="foot-draft">${c.t("Draft policies, awaiting attorney review.", `${L}*.html: every page carries the "Draft, not in effect" notice (checked at build time, site/build/app-data.mjs legalDraft)`)}</p>\n` : ""}<p class="foot-copy">${c.t("© Solia Health", LABEL)}</p>
</div>
</footer>
${notice(ctx, c)}`;
}

/** A section of the page as one flat band from edge to edge (owner, 2026-12-25: "some seperation between section"), its
    matter in the page's own width inside it. tone: plain | iris | sky | rose | peach | mint | blush (site.css .band-*);
    label: the id of the heading that names the section (without one it is a plain block); name: a spoken name instead, already escaped, for a section with no heading; cls: more classes on the band;
    wrap: the classes, and any attributes, of the box inside. Neighbours never share a tone, except a `join`ed one. */
export function band(tone, inner, { id = "", label = "", name = "", cls = "", wrap = "", attrs = "" } = {}) {
  const tag = label || name ? "section" : "div";
  return `<${tag} class="band band-${tone}${cls ? ` ${cls}` : ""}"${id ? ` id="${id}"` : ""}${label ? ` aria-labelledby="${label}"` : ""}${name ? ` aria-label="${name}"` : ""}>
<div class="wrap${wrap ? ` ${wrap}` : ""}"${attrs}>
${inner}
</div>
</${tag}>`;
}

/** A whole page of the site: head with its sharing card, header, main, footer. */
export function page(ctx, c, { path, title, titleSource = LABEL, description, body, at = path }) {
  return `${head(ctx, c, { title, titleSource, description, extra: headSeo(ctx, c, { path, title, description: description.text }) })}
<body>
${header(ctx, c, { at })}
<main id="content">
${body}
</main>
${footer(ctx, c)}
</body>
</html>
`;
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

/** One committed picture (site/img/shots.json), light or dark with the visitor's scheme. */
function picture(ctx, c, id, eager = false) {
  const s = ctx.shots[id];
  if (!s) throw new Error(`[solia] no screenshot "${id}" in site/img/shots.json: run npm run site:shots`);
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"';
  return `<picture>
<source media="(prefers-color-scheme: dark)" srcset="${ctx.assets.img}${s.dark}">
<img src="${ctx.assets.img}${s.light}" width="${s.width}" height="${s.height}" alt="${c.attr(s.alt, "site/img/shots.json: a screenshot of the web app captured by site/shots.mjs from the demo seed (VITE_DEMO_SEED)")}" ${load}>
</picture>`;
}
/** A phone showing one screenshot: the front page's hero. */
export const phone = (ctx, c, id, { eager = false, cls = "" } = {}) => `<figure class="phone${cls ? ` ${cls}` : ""}">
${picture(ctx, c, id, eager)}
</figure>`;
/* The line that joins the round windows: decoration, in the front page arc's five hues. */
const line = (box, d, { id = "arc-g", cls = "" } = {}) => `<svg class="arc${cls}" viewBox="${box}" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}" x1="0" x2="1"><stop class="g1" offset="0"/><stop class="g2" offset=".25"/><stop class="g3" offset=".5"/><stop class="g4" offset=".75"/><stop class="g5" offset="1"/></linearGradient></defs><path class="arc-band" stroke="url(#${id})" d="${d}"/></svg>`;
const port = (ctx, c, id) => `<figure class="port">\n${picture(ctx, c, id)}\n</figure>`;
/** Two round windows on the app (site/shots.mjs WINDOWS): one line in the front page's five hues runs over the first and on
    under the second. */
export const portholes = (ctx, c, stage) => `<div class="ports">
${line("0 0 1000 500", "M33.5 375 A250 250 0 1 1 500 250 A250 250 0 1 0 966.5 125")}
${Object.keys(ctx.shots).filter((id) => id.startsWith(`window-${stage}-`)).map((id) => port(ctx, c, id)).join("\n")}
</div>`;
/** Four of the same windows for the front page: in a row, where the line runs over and under them in turn, or two by two on
    a narrow screen, where each pair has it as on a stage page (two drawings; site.css shows the one that fits). */
export const portholeRow = (ctx, c, ids) => `<div class="ports ports-4">
${line("0 0 1000 250", "M16.75 187.5 A125 125 0 1 1 250 125 A125 125 0 0 0 500 125 A125 125 0 0 1 750 125 A125 125 0 1 0 983.25 62.5", { id: "arc-row", cls: " arc-row" })}
${line("0 0 500 500", "M16.75 187.5 A125 125 0 1 1 250 125 A125 125 0 1 0 483.25 62.5 M16.75 437.5 A125 125 0 1 1 250 375 A125 125 0 1 0 483.25 312.5", { id: "arc-sq", cls: " arc-sq" })}
${ids.map((id) => port(ctx, c, id)).join("\n")}
</div>`;

export const iconChip = (ctx, name) => `<span class="chip-ico" aria-hidden="true">${ctx.d.icons[name]}</span>`;
export const mailto = (email) => `mailto:${escAttr(email)}`;
