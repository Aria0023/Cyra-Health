/* The front page (docs/plans/website.md Task 2), section by section in the brief's order. Wherever the app already has
   the sentence, the page uses the app's own string (ctx.d, read by site/build/app-data.mjs); the rest is written here
   and names the file that makes it true. No testimonials, numbers of users, ratings, awards or health promises. */
import { LABEL } from "./copy.mjs";
import { head, header, footer, phone, iconChip, hrefFor } from "./layout.mjs";
import { headSeo, softwareApplication } from "../build/seo.mjs";

const UI = "src/locales/en-ui.js";
const FLOWS = "src/lib/privacyFlows.js";

export const HOME_TITLE = "Solia Health: cycle, pregnancy and menopause tracking that lives on your device";
export const HOME_HEADLINE = "Cycle, fertility, pregnancy, perimenopause and menopause tracking that lives on your device.";
export const HOME_SOURCE = "src/lib/onboarding.js STAGE_CARDS (the five stages); src/lib/storage.js (the record is kept on the device)";
export const HOME_DESCRIPTION = { text: "Cycle, pregnancy and menopause tracking that lives on your device.", source: HOME_SOURCE };

function storeButtons(ctx, c) {
  const { links } = ctx.d;
  const src = "src/lib/links.js APP_STORE_URL / PLAY_STORE_URL (VITE_APP_STORE_URL, VITE_PLAY_STORE_URL at build time)";
  const apple = links.appStore
    ? `<a class="btn btn-primary" href="${links.appStore}" rel="noopener">${c.t("Get it on the App Store", src)}</a>`
    : `<span class="soon">${c.t("Coming soon to the App Store", src)}</span>`;
  const play = links.playStore
    ? `<a class="btn btn-primary" href="${links.playStore}" rel="noopener">${c.t("Get it on Google Play", src)}</a>`
    : `<span class="soon">${c.t("Coming soon to Google Play", src)}</span>`;
  const both = links.appStore || links.playStore;
  return `<div class="cta">
${apple}
${play}
<a class="btn ${both ? "btn-quiet" : "btn-primary"}" href="/app/">${c.t("Open the web app", "site/build/hosting.mjs APP_BASE: the web app is served at /app/")}</a>
</div>`;
}

function hero(ctx, c) {
  const { d } = ctx;
  return `<section class="hero" aria-labelledby="hero-h">
<div class="wrap hero-in">
<div class="hero-text">
<p class="slogan">${c.t(d.splash.slogan, `${UI} splash.slogan`)}</p>
<h1 id="hero-h">${c.t(HOME_HEADLINE, "src/lib/onboarding.js STAGE_CARDS (My Cycle, Trying to conceive, Pregnant, Perimenopause, Menopause & beyond); src/lib/storage.js (the record: IndexedDB in a browser, the app's own files on a phone)")}</h1>
${storeButtons(ctx, c)}
<ul class="points">
<li>${iconChip(ctx, "clock")}<span>${c.t(d.splash.track, `${UI} splash.trackIn30SecondsA`)}</span></li>
<li>${iconChip(ctx, "chart")}<span>${c.t(d.splash.patterns, `${UI} splash.seeYourRealPatterns`)}</span></li>
<li>${iconChip(ctx, "clipboard")}<span>${c.t("Walk into appointments with evidence.", `${UI} splash.walkIntoAppointmentsWithEvidence (its first half)`)}</span></li>
</ul>
<p class="fine">${c.t(d.splash.guidance, `${UI} splash.guidanceNeverADiagnosisFor`)}</p>
</div>
<div class="hero-art">
${phone(ctx, c, "home", { eager: true })}
</div>
</div>
</section>`;
}

/* Brief by the owner's request (2026-12-01): promises, not mechanics. The detail is in the Privacy Policy, which the
   section links; every promise is still literally true of the build and names the file that makes it true. */
function privacy(ctx, c) {
  const { d } = ctx;
  const row = (html, src) => `<li><p>${c.h(html, src)}</p></li>`;
  return `<section class="band" id="privacy" aria-labelledby="privacy-h">
<div class="wrap">
<h2 id="privacy-h">${c.t(d.splash.privacyTitle, `${UI} splash.yourPrivacyPlainly`)}</h2>
<div class="privacy">
<div class="stays">
${iconChip(ctx, "lock")}
<h3>${c.t("Your health log lives on your device.", `${UI} splash.yourHealthLogLivesOn; src/lib/storage.js (IndexedDB on the web, and on a phone the app's own files, kept out of iCloud and device backup)`)}</h3>
<p>${c.t(d.privacy.storeCopy, "src/lib/disclosures.js storeCopyLine (a build without the optional backup account, the shipping default)")}</p>
</div>
<div class="leaves">
<ul class="rows">
${row("<strong>Only what you choose.</strong> Nothing about your health leaves your device unless you turn on a feature that tells you exactly what it sends, or you write it in a message you send us.", `${UI} splash.yourHealthLogLivesOn (second sentence); src/lib/features.js (every opt-in starts off and says what it sends); src/lib/privacyFlows.js flowRows; docs/PRIVACY-AUDIT.md`)}
${row("<strong>No ad networks and no trackers.</strong> No third-party analytics or tracking code.", "package.json (no advertising or analytics dependency); public/legal/privacy.html (the short version, section 6); docs/MONETIZATION.md sections 6 and 7; e2e/privacy.spec.mjs")}
${row("<strong>Delete everything, any time.</strong> Delete everything in the app erases your log, and your account if you made one.", "src/components/DataControls.jsx (Delete everything, then a confirm); src/lib/disclosures.js wipeConfirm, ACCOUNT_DELETE_LINE; e2e/store-checks.spec.mjs")}
</ul>
<p><a href="/legal/privacy.html">${c.t("Read the Privacy Policy", "public/legal/privacy.html")}</a></p>
</div>
</div>
</div>
</section>`;
}

function stages(ctx, c) {
  const { d } = ctx;
  const text = {
    cycle: ["Periods, symptoms and when your next one may start.", "src/lib/constants.js PSYM; src/lib/home.js heroModel; src/lib/engine.js (the prediction is a range)"],
    ttc: ["An estimated fertile window, plus ovulation signs.", "src/lib/learn.js LEARN fertile; src/lib/fertility.js; src/lib/signals.js"],
    preg: ["Your week, symptoms, a kick counter and visits.", "src/lib/home.js heroModel (preg); src/lib/constants.js GSYM, PRENATAL; src/locales/en-ui.js pregBody.kickCounter"],
    peri: ["Hot flashes, sleep and changing cycles.", "src/lib/constants.js SYM; src/screens/CalendarScreen.jsx (perimenopause ranges)"],
    meno: ["Symptoms, sleep and mood, with no cycle to predict.", `${UI} cal.loggedDaysAndAnyBleeding; src/lib/home.js heroModel (meno)`],
  };
  return `<section class="band band-tint" id="stages" aria-labelledby="stages-h">
<div class="wrap">
<h2 id="stages-h">${c.t("Five life stages, one at a time", "src/lib/onboarding.js STAGE_CARDS, primaryStage (one experience per person)")}</h2>
<p class="lead">${c.h(`<strong>One stage at a time.</strong> ${escKeep(d.app.oneStage.replace(/^One stage at a time\. /, ""))}`, `src/lib/onboarding.js primaryStage; ${UI} you.cyraIsShapedAroundOne`)}</p>
<ol class="stages">
${d.stages.map((s) => `<li class="stage" data-stage="${s.key}">
<div class="stage-art">${s.art}</div>
<h3>${c.t(s.label, "src/lib/onboarding.js STAGE_CARDS")}</h3>
<p class="stage-sub">${c.t(s.sub, "src/lib/onboarding.js STAGE_CARDS")}</p>
<p>${c.t(text[s.key][0], text[s.key][1])}</p>
</li>`).join("\n")}
</ol>
<p class="fine">${c.h("<strong>Living with PCOS?</strong> An optional module adds PCOS signals.", "src/lib/modules.js (the pcos module); src/lib/onboarding.js (the PCOS question, cycle stages only); e2e/lib/onboard.mjs")}</p>
</div>
</section>`;
}

/* The app's strings are plain text: escape them when they sit inside authored HTML. */
const escKeep = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function features(ctx, c) {
  const { d } = ctx;
  const count = d.practices.length;
  const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const allFree = d.practices.every((p) => p.free);
  const affiliate = `${d.shop.affiliateCount > 0 ? "Some product links are affiliate links" : "Some product links may be affiliate links"}: Solia Health may earn a commission.`;
  const show = (id, shot, title, titleSrc, [html, src], flip = false) => `<div class="show${flip ? " show-flip" : ""}" id="${id}">
<div class="show-text">
<h3>${c.t(title, titleSrc)}</h3>
<p>${c.h(html, src)}</p>
</div>
<div class="show-art">
${phone(ctx, c, shot)}
</div>
</div>`;
  return `<section class="band" id="features" aria-labelledby="features-h">
<div class="wrap">
<h2 id="features-h">${c.t("What it does", LABEL)}</h2>
${show("f-log", "log", "A quick log, and a 30-second check-in", `${UI} splash.trackIn30SecondsA; src/screens/HomeScreen.jsx (Quick log)`,
    ["<strong>Tap what you notice.</strong> Symptoms, sleep, mood, movement and notes.", "src/lib/routes.js LOG_ITEMS, logItemsFor"])}
${show("f-patterns", "patterns", "Patterns from your own log", "src/lib/patterns.js; src/lib/insights.js",
    ["<strong>What tends to go together,</strong> like short sleep and headaches.", "src/lib/guide.js VIEW_HINTS.patterns"], true)}
${show("f-calendar", "calendar", "A calendar with honest predictions", `${UI} cal.loggedPeriodsPredictionsAndThe`,
    ["<strong>A range, not a promise.</strong> Estimates, not contraception.", "src/screens/CalendarScreen.jsx (\"Estimates — not contraception.\"); src/lib/engine.js (the prediction is a range)"])}
${show("f-report", "report", "A one-page summary for your doctor", "src/screens/ReportScreen.jsx (\"A one-page clinician summary, made on this device. Free, always.\"); e2e/smoke.spec.mjs (the PDF is one page)",
    ["<strong>A free PDF.</strong> It goes only where you take it.", `src/screens/ReportScreen.jsx; src/lib/pdf.js; src/lib/trial.js (exports stay open after the free week); ${FLOWS} FLOW_COPY.lines.files`], true)}
<div class="trio">
<div class="trio-item">
${iconChip(ctx, "watch")}
<h3>${c.t("Devices, if you want them", "src/lib/devices.js DEVICE_COPY")}</h3>
<p>${c.h("<strong>Optional.</strong> A watch, ring or glucose sensor.", "src/lib/devices.js DEVICE_COPY.lead")}</p>
</div>
<div class="trio-item">
${iconChip(ctx, "breath")}
<h3>${c.t("Guided practices", "src/lib/mind.js PRACTICES")}</h3>
<p>${c.h(`<strong>${cap(words[count] || String(count))} short practices${allFree ? ", all free" : ""}.</strong> Each with an optional voice guide.`, "src/lib/mind.js PRACTICES (the count and free: true are read at build time); src/lib/voice.js; src/components/ProSheet.jsx FREE_KEEPS")}</p>
<p class="fine">${c.t(d.supportLine, "src/lib/mind.js SUPPORT_LINE")}</p>
</div>
<div class="trio-item">
${iconChip(ctx, "bag")}
<h3>${c.t("Shop by need", "src/lib/shop.js SHOP_COPY.eyebrow")}</h3>
<p>${c.h("<strong>Products people often use at your stage.</strong>", "src/lib/shop.js SHOP_COPY.lead")}</p>
<p class="fine">${c.t(affiliate, "src/lib/shop.js SHOP_COPY.affiliate, AFFILIATE_LINE; src/config/affiliates.json (how many links are affiliate links is counted at build time); public/legal/privacy.html section 5")}</p>
</div>
</div>
</div>
</section>`;
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* What Pro adds, one short line each; which lines show still follows the build (ProSheet.jsx proAddsFor). */
const PRO_SHORT = {
  check: ["Keep logging after your free week", "Everything you track, kept up to date."],
  book: ["Ask with evidence", "Answers with links to their sources."],
  note: ["A weekly write-up and chat", "Off until you turn them on."],
  bowl: ["Meal photos", "Foods named from a photo, if you turn it on."],
};

function pro(ctx, c) {
  const { d } = ctx;
  return `<section class="band" id="pro" aria-labelledby="pro-h">
<div class="wrap">
<div class="pro">
<div class="pro-head">
<h2 id="pro-h">${c.t("What Pro adds", "src/components/ProSheet.jsx (the sheet's title)")}</h2>
<p class="lead">${c.h(`<strong>In the iPhone and Android apps.</strong> ${escKeep(d.pricing.webOnly.replace(/^Pro is sold only in the iPhone and Android apps\. /, ""))}`, "src/lib/plans.js PLANS_COPY.webOnly; src/lib/purchase.js (no store on the web)")}</p>
</div>
<ul class="pro-list">
${d.pro.adds.map((a) => {
    const [title, body] = PRO_SHORT[a.icon] || [a.title, a.body];
    return `<li>${iconChip(ctx, a.icon)}<p><strong>${c.t(title, "src/components/ProSheet.jsx proAddsFor (PRO_LOG, PRO_EVIDENCE, PRO_AI, PRO_MEAL)")}.</strong> ${c.t(body, "src/components/ProSheet.jsx proAddsFor; src/lib/plan.js PRO_PLAN; src/lib/features.js (each AI feature starts off)")}</p></li>`;
  }).join("\n")}
</ul>
</div>
</div>
</section>`;
}

function pricing(ctx, c) {
  const { d } = ctx;
  const p = d.pricing;
  const [yearly, monthly] = p.tiles;
  const tile = (t, terms) => `<li class="plan${t.best ? " plan-best" : ""}">
${t.best ? `<p class="plan-badge">${c.t(p.best, "src/lib/plans.js PLANS_COPY.best")}</p>` : ""}
<h3>${c.t(t.title, "src/lib/pricing.js planLines; src/lib/plans.js webTiles")}</h3>
<p class="plan-price">${c.t(t.price, "src/lib/pricing.js PRO_PRODUCTS (the US reference price); src/lib/plans.js webTiles")}</p>
${t.note ? `<p class="plan-note">${c.t(t.note, "src/lib/pricing.js perMonthOf; src/lib/plans.js webTiles")}</p>` : ""}
${t.trial ? `<p class="plan-trial">${c.t(cap(t.trial), "src/lib/plans.js PLANS_COPY.trialBadge; src/lib/pricing.js PRO_PRODUCTS.annual.trialDays; docs/STORE-SETUP.md")}</p>` : ""}
<p class="plan-terms">${c.t(terms, "src/lib/pricing.js planLines (terms), with the reference price")}</p>
</li>`;
  return `<section class="band band-tint" id="pricing" aria-labelledby="pricing-h">
<div class="wrap">
<h2 id="pricing-h">${c.t("Pricing", LABEL)}</h2>
<p class="lead">${c.t("A free week, then Pro by the month or the year.", "src/lib/trial.js TRIAL_DAYS; src/lib/pricing.js PRO_PRODUCTS; docs/MONETIZATION.md sections 1a and 1c")}</p>
<ul class="plans">
<li class="plan">
<h3>${c.t("Free week", "src/lib/trial.js")}</h3>
<p class="plan-price">${c.t(`${p.trialDays} days free`, "src/lib/trial.js TRIAL_DAYS")}</p>
<p class="plan-note">${c.t("No card, and nothing to cancel.", "src/lib/trial.js (the week is counted on the device; no purchase is involved)")}</p>
<p class="plan-terms">${c.t(p.freeKeeps.split(". ")[0] + ".", "src/components/ProSheet.jsx FREE_KEEPS_TRIAL (its first sentence); src/lib/trial.js")}</p>
</li>
${tile(yearly, p.terms.annual)}
${tile(monthly, p.terms.monthly)}
</ul>
<ul class="terms">
<li>${c.h("<strong>It renews until you cancel.</strong> Cancel any time in the App Store or Google Play.", "src/lib/pricing.js planLines (\"Renews every … until you cancel.\"), CANCEL_LINES")}</li>
<li>${c.h("<strong>Reference prices.</strong> Prices are set by the App Store and Google Play and can differ by country.", "src/lib/pricing.js (header: on a phone only the store's price is shown, and the web names the US reference price); src/lib/plans.js planTiles; docs/STORE-SETUP.md")}</li>
<li>${c.h("<strong>Your log stays yours</strong> if Pro ends.", "src/lib/pricing.js KEEP_LINE; src/lib/trial.js")}</li>
</ul>
</div>
</section>`;
}

function orgs(ctx, c) {
  const { d } = ctx;
  const mail = d.links.supportEmail;
  return `<section class="band" id="organizations" aria-labelledby="orgs-h">
<div class="wrap orgs">
<h2 id="orgs-h">${c.t("For clinics and employers", "src/lib/org.js; backend/src/modules/orgs/index.js")}</h2>
<div class="orgs-text">
<p>${c.h("<strong>A version in your own look.</strong> Admins see totals only, never anyone's log.", "src/lib/org.js (cleanOrgConfig, orgTheme), ORG_COPY.totals; backend/src/modules/orgs/stats.js (masked); backend/test/orgs-stats.test.mjs; e2e/orgs.spec.mjs")}</p>
${mail ? `<p>${c.h(`<strong>To set one up,</strong> write to <a href="${d.links.supportHref}">${escKeep(mail)}</a>.`, "src/lib/feedback.js SUPPORT_EMAIL (VITE_SUPPORT_EMAIL at build time)")}</p>` : ""}
</div>
</div>
</section>`;
}

function questions(ctx, c) {
  const { d } = ctx;
  const support = hrefFor(ctx, "support", null);
  const del = hrefFor(ctx, "delete-account", null);
  const q = (id, question, qSrc, body) => `<details class="q" id="${id}">
<summary><h3>${c.t(question, qSrc)}</h3>${d.icons.chevron}</summary>
<div class="q-body">
${body}
</div>
</details>`;
  const para = (html, src) => `<p>${c.h(html, src)}</p>`;
  return `<section class="band band-tint" id="questions" aria-labelledby="questions-h">
<div class="wrap narrow">
<h2 id="questions-h">${c.t("Questions", LABEL)}</h2>
${q("q-medical", "Is Solia Health a medical device, or a diagnosis?", "public/legal/medical-disclaimer.html", [
    `<p>${c.h("<strong>No.</strong> It does not diagnose or treat any condition. It has not been reviewed or cleared by the U.S. Food and Drug Administration.", "public/legal/medical-disclaimer.html (\"Solia Health is not a medical device\"); public/legal/terms.html")} <a href="/legal/medical-disclaimer.html">${c.t("Read the medical disclaimer", "public/legal/medical-disclaimer.html")}</a></p>`,
  ].join("\n"))}
${q("q-contraception", "Can I use it as birth control?", "src/lib/learn.js; public/legal/medical-disclaimer.html", [
    para(`<strong>No.</strong> ${escKeep(d.learn.fertile[4])} Its predictions are estimates and can be wrong.`, "src/lib/learn.js LEARN fertile; public/legal/medical-disclaimer.html (\"Not for birth control\"); src/screens/CalendarScreen.jsx (\"Estimates — not contraception.\")"),
  ].join("\n"))}
${q("q-data", "Where is my data?", "src/lib/feedback.js helpItems (Where does my data live?)", [
    para(`<strong>On your device.</strong> ${escKeep(d.privacy.storeCopy)} So save a backup now and then.`, "src/lib/storage.js; src/lib/disclosures.js storeCopyLine; src/lib/feedback.js helpItems (Where does my data live?); src/lib/backup.js"),
  ].join("\n"))}
${q("q-cancel", "How do I cancel?", "src/lib/feedback.js helpItems (How do I cancel Pro?)", [
    para("<strong>In the App Store or Google Play,</strong> where you subscribed. Deleting the app doesn't cancel it.", "src/lib/feedback.js helpItems (How do I cancel Pro?); src/lib/pricing.js CANCEL_LINES"),
    support ? `<p><a href="${support}">${c.t("More help on the Support page", LABEL)}</a></p>` : "",
  ].join("\n"))}
${q("q-delete", "How do I delete my account and data?", "src/lib/disclosures.js; src/lib/signin.js", [
    para("<strong>In the app, at any time:</strong> You → Privacy &amp; your data → Delete everything.", "src/components/DataControls.jsx (Delete everything); src/lib/youMenu.js (the page names); src/lib/disclosures.js ACCOUNT_DELETE_LINE, wipeConfirm; e2e/store-checks.spec.mjs"),
    del ? `<p><a href="${del}">${c.t("What is deleted, and how to ask without the app", LABEL)}</a></p>` : "",
  ].join("\n"))}
${q("q-tracking", "Does the website track me?", "site/pages/layout.mjs CSP; src/lib/site.test.mjs", [
    para("<strong>No.</strong> These pages set no cookies and load nothing from other sites. Like any website, our host receives the usual request details, such as your IP address.", "site/pages/layout.mjs CSP (the browser refuses anything from another origin); src/lib/site.test.mjs and e2e/site.spec.mjs (fail on another origin, a cookie or stored data); render.yaml (the site is a Render static site); public/legal/privacy.html (\"Every connection to our server\")"),
  ].join("\n"))}
</div>
</section>`;
}

export function homePage(ctx, c) {
  const { d } = ctx;
  const banner = d.links.appStoreId ? `<meta name="apple-itunes-app" content="app-id=${d.links.appStoreId}">\n` : "";
  const ld = softwareApplication(ctx, { description: HOME_DESCRIPTION.text });
  c.attr(ld.offers.description, "src/locales/en-ui.js splash.freeToUse; src/lib/trial.js (the free-week gate is on only where Pro can be bought, never on the web); src/lib/plans.js PLANS_COPY.webOnly");
  const seo = headSeo(ctx, c, { path: "/", title: HOME_TITLE, description: HOME_DESCRIPTION.text, jsonLd: ld });
  return `${head(ctx, c, { title: HOME_TITLE, titleSource: HOME_SOURCE, description: HOME_DESCRIPTION, redirect: true, extra: banner + seo })}
<body>
${header(ctx, c, { home: true })}
<main id="content">
${hero(ctx, c)}
${privacy(ctx, c)}
${stages(ctx, c)}
${features(ctx, c)}
${pro(ctx, c)}
${pricing(ctx, c)}
${orgs(ctx, c)}
${questions(ctx, c)}
</main>
${footer(ctx, c)}
</body>
</html>
`;
}

export const NOT_FOUND_TITLE = "Page not found · Solia Health";
export function notFoundPage(ctx, c) {
  return `${head(ctx, c, { title: NOT_FOUND_TITLE, description: { text: "This page doesn't exist.", source: LABEL }, noindex: true })}
<body>
${header(ctx, c)}
<main id="content">
<section class="band lone">
<div class="wrap narrow">
<h1>${c.t("This page doesn't exist", LABEL)}</h1>
<p class="lead">${c.t("The address may have changed. The web app is at /app/.", "site/build/hosting.mjs APP_BASE; render.yaml (unknown addresses get 404.html)")}</p>
<div class="cta">
<a class="btn btn-primary" href="/?site=1">${c.t("Go to the Solia Health website", LABEL)}</a>
<a class="btn btn-quiet" href="/app/">${c.t("Open the web app", "site/build/hosting.mjs APP_BASE: the web app is served at /app/")}</a>
</div>
</div>
</section>
</main>
${footer(ctx, c)}
</body>
</html>
`;
}
