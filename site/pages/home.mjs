/* The front page (docs/plans/website.md Task 2), section by section in the brief's order. Wherever the app already has
   the sentence, the page uses the app's own string (ctx.d, read by site/build/app-data.mjs); the rest is written here
   and names the file that makes it true. No testimonials, numbers of users, ratings, awards or health promises. */
import { LABEL, escAttr } from "./copy.mjs";
import { head, header, footer, phone, iconChip, hrefFor } from "./layout.mjs";
import { headSeo, softwareApplication } from "../build/seo.mjs";

const UI = "src/locales/en-ui.js";

export const HOME_TITLE = "Solia Health: cycle, pregnancy and menopause tracking that lives on your device";
export const HOME_HEADLINE = "Cycle, fertility, pregnancy, perimenopause and menopause tracking that lives on your device.";
/** The hero's heading: the half of HOME_HEADLINE that is the promise; the five stages are the line under it. */
export const HERO_HEADLINE = "Tracking that lives on your device.";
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
  /* The owner's decision (2026-12-01): the website offers the iPhone and Android apps only, never the web app. */
  return `<div class="cta">
${apple}
${play}
</div>`;
}

/* Concise by the owner's request (2026-12-01: "less text and formation more concise but I love all the images"): a
   heading of a few words, at most one short line under it, and every picture kept. The detail is in the app and in
   the Privacy Policy; each line that stays is still literally true of the build and names the file that makes it so.
   Balanced (owner, 2026-12-02): the first cut was too thin in four places, so each screen says what she gains in one
   sentence, each stage says what it tracks, privacy is the bold section after the hero, and the page closes on the
   headline and the stores. Still nothing about how the app works inside. */
function hero(ctx, c) {
  const { d } = ctx;
  return `<section class="hero" aria-labelledby="hero-h">
<div class="wrap hero-in">
<div class="hero-text">
<p class="slogan">${c.t(d.splash.slogan, `${UI} splash.slogan`)}</p>
<h1 id="hero-h">${c.t(HERO_HEADLINE, "src/lib/storage.js (the record: IndexedDB in a browser, the app's own files on a phone)")}</h1>
<p class="lead">${c.t("Cycle, fertility, pregnancy, perimenopause and menopause.", "src/lib/onboarding.js STAGE_CARDS (My Cycle, Trying to conceive, Pregnant, Perimenopause, Menopause & beyond)")}</p>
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

/* The bold section after the hero: the app's own first promise, large, with one fact under it (the app's storage line),
   the other two promises smaller beneath, and the Privacy Policy for the detail. No promise is worded more strongly
   than the app words it (docs/PRIVACY-AUDIT.md). */
function privacy(ctx, c) {
  const { d } = ctx;
  const row = (icon, text, src) => `<li>${iconChip(ctx, icon)}<p>${c.t(text, src)}</p></li>`;
  return `<section class="band" id="privacy" aria-labelledby="privacy-h">
<div class="wrap">
<div class="vow">
${iconChip(ctx, "lock")}
<h2 id="privacy-h">${c.t(d.splash.privacyTitle, `${UI} splash.yourPrivacyPlainly`)}</h2>
<p class="vow-line">${c.t("Your health log lives on your device.", `${UI} splash.yourHealthLogLivesOn (first sentence); src/lib/storage.js (IndexedDB on the web, and on a phone the app's own files, kept out of iCloud and device backup); src/lib/disclosures.js storeCopyLine`)}</p>
<p class="vow-fact">${c.t(d.privacy.storeCopy, "src/lib/disclosures.js storeCopyLine (the app's own line in Privacy & your data, for a build without account backup); src/lib/features.js (cloudBackup is off); src/lib/storage.js; docs/PRIVACY-AUDIT.md")}</p>
<ul class="promises">
${row("user", "Nothing about your health leaves unless you choose.", `${UI} splash.yourHealthLogLivesOn (second sentence: only a feature she turns on, which says what it sends, or a message she writes to us); src/lib/features.js (every opt-in starts off); src/lib/privacyFlows.js flowRows; docs/PRIVACY-AUDIT.md`)}
${row("shield", "No ad networks, no trackers.", "package.json (no advertising or analytics dependency); public/legal/privacy.html (the short version, section 6); docs/MONETIZATION.md sections 6 and 7; e2e/privacy.spec.mjs")}
</ul>
<p class="more"><a href="/legal/privacy.html">${c.t("Read the Privacy Policy", "public/legal/privacy.html")}</a></p>
</div>
</div>
</section>`;
}

/* What each stage tracks, in a few words: the stage's own loggers, said neutrally (never as a fact about the visitor). */
const STAGE_LINES = {
  cycle: ["Periods, PMS and symptoms across each cycle.", "src/lib/onboarding.js STAGE_CARDS (periods & PMS); src/lib/constants.js PSYM; src/lib/routes.js LOG_ITEMS (Period, Symptoms)"],
  ttc: ["Fertile-window estimates, ovulation tests and temperature.", "src/lib/fertility.js FERT_COPY.settingTtc (cervical mucus, ovulation tests and basal temperature, with the fertile-window read on Home); src/lib/engine.js (the fertile window is estimated)"],
  preg: ["Week by week: symptoms, kick counts and a care roadmap.", `src/lib/onboarding.js STAGE_CARDS (week by week); src/lib/constants.js GSYM; ${UI} pregBody.kickCounter, roadmap.yourCareRoadmap; src/lib/routes.js PREG_VIEWS (Roadmap)`],
  peri: ["Hot flashes, sleep and cycles that are changing.", "src/lib/onboarding.js STAGE_CARDS (changing cycles); src/lib/constants.js SYM (Hot flashes, Sleep disruption); src/lib/routes.js LOG_ITEMS (Sleep, Period)"],
  meno: ["Hot flashes, sleep, mood and any bleeding.", `src/lib/constants.js SYM (the library perimenopause and menopause share: src/lib/daylog.js); src/lib/routes.js LOG_ITEMS (Sleep, Mood); ${UI} cal.loggedDaysAndAnyBleeding`],
};

function stages(ctx, c) {
  const { d } = ctx;
  return `<section class="band band-tint" id="stages" aria-labelledby="stages-h">
<div class="wrap">
<h2 id="stages-h">${c.t("Five life stages", "src/lib/onboarding.js STAGE_CARDS")}</h2>
<p class="lead">${c.h(`<strong>One app, all five stages.</strong> ${escKeep(d.app.oneStage)}`, `src/lib/onboarding.js STAGE_CARDS (the five), primaryStage (one experience per person); ${UI} you.cyraIsShapedAroundOne (the app's own two sentences); src/screens/YouScreen.jsx (the stage card says it, above its Change control)`)}</p>
<ol class="stages">
${d.stages.map((s) => `<li class="stage" data-stage="${s.key}">
<div class="stage-art">${s.art}</div>
<div class="stage-text">
<h3>${c.t(s.label, "src/lib/onboarding.js STAGE_CARDS")}</h3>
<p class="stage-sub">${c.t(...STAGE_LINES[s.key])}</p>
</div>
</li>`).join("\n")}
</ol>
<p class="fine">${c.t("Plus an optional PCOS module.", "src/lib/modules.js (the pcos module); src/lib/onboarding.js (the PCOS question, cycle stages only); e2e/lib/onboard.mjs")}</p>
</div>
</section>`;
}

function features(ctx, c) {
  const { d } = ctx;
  const count = d.practices.length;
  const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const allFree = d.practices.every((p) => p.free);
  const affiliate = `${d.shop.affiliateCount > 0 ? "Some product links are affiliate links" : "Some product links may be affiliate links"}: Solia Health may earn a commission.`;
  /* Four screens: the pictures in one row (a row to swipe on a phone, so it holds pictures only and no text is ever
     off the page), and under them a title and one sentence each about what she gains, in the same order. */
  const SCREENS = [
    ["log", "Quick log", `src/screens/HomeScreen.jsx (Quick log); ${UI} splash.trackIn30SecondsA`, "Log symptoms, sleep and mood in a few taps, while it's still fresh.", `src/lib/routes.js LOG_ITEMS, logItemsFor (Symptoms, Sleep, Mood); ${UI} logSheet.oneTapOpensTheRight (most things save as you tap), splash.trackIn30SecondsA`],
    ["patterns", "Your patterns", "src/lib/patterns.js; src/lib/insights.js", "See what tends to go together in your log, like short sleep and headaches.", "src/lib/guide.js VIEW_HINTS.patterns (the app's own words); src/lib/patterns.js"],
    ["calendar", "Calendar", `${UI} cal.loggedPeriodsPredictionsAndThe`, "See your logged periods and what's likely next at a glance. Estimates, not contraception.", `${UI} cal.loggedPeriodsPredictionsAndThe; src/screens/CalendarScreen.jsx ("Next period likely", "Estimates — not contraception."); src/lib/engine.js (the prediction is a range)`],
    ["report", "Doctor summary", "src/lib/providerReport.js REPORT_COPY (\"The 1-month and 3-month report is free, always.\"; made on this device)", "Take a free visit report to your doctor instead of relying on memory.", "src/lib/guide.js VIEW_HINTS.report (a visit report to take to your doctor); src/lib/providerReport.js REPORT_COPY.free (free, always); src/lib/pdf.js; src/lib/trial.js (exports stay open after the free week); e2e/smoke.spec.mjs (the PDF downloads without Pro ranges)"],
  ];
  const item = (icon, title, titleSrc, text, src) => `<li>${iconChip(ctx, icon)}<div><h3>${c.t(title, titleSrc)}</h3><p>${c.t(text, src)}</p></div></li>`;
  return `<section class="band" id="features" aria-labelledby="features-h">
<div class="wrap">
<h2 id="features-h">${c.t("What it does", LABEL)}</h2>
<div class="screens">
<div class="shots" role="region" aria-label="${c.attr("App screens", LABEL)}" tabindex="0">
${SCREENS.map(([shot]) => phone(ctx, c, shot)).join("\n")}
</div>
<ul class="caps">
${SCREENS.map(([, title, titleSrc, text, src]) => `<li><h3>${c.t(title, titleSrc)}</h3><p>${c.t(text, src)}</p></li>`).join("\n")}
</ul>
</div>
<ul class="trio">
${item("watch", "Devices", "src/lib/devices.js DEVICE_COPY", "Optional watch, ring or glucose sensor.", "src/lib/devices.js DEVICE_COPY.lead; src/lib/features.js (device connections start off)")}
${item("breath", `${cap(words[count] || String(count))}${allFree ? " free" : ""} practices`, "src/lib/mind.js PRACTICES (the count and free: true are read at build time); src/components/ProSheet.jsx FREE_KEEPS", `Short guided breathing and relaxation. ${d.supportLine}`, "src/lib/guide.js VIEW_HINTS.mind (short guided breathing and relaxation); src/lib/mind.js PRACTICES, SUPPORT_LINE")}
${item("bag", "Shop by need", "src/lib/shop.js SHOP_COPY.eyebrow", affiliate, "src/lib/shop.js SHOP_COPY.affiliate, AFFILIATE_LINE; src/config/affiliates.json (how many links are affiliate links is counted at build time); public/legal/privacy.html section 5")}
</ul>
</div>
</section>`;
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* What Pro adds, a few words each; which lines show still follows the build (ProSheet.jsx proAddsFor). */
const PRO_SHORT = { check: "Keep logging after your free week", chart: "What's affecting me: deeper patterns from your log", book: "Ask with evidence", note: "A weekly write-up and chat", bowl: "Meal photos", clipboard: "A detailed doctor report" };
const PRO_SRC = {
  clipboard: "src/components/ProSheet.jsx proAddsFor (PRO_REPORT); src/lib/plan.js PRO_PLAN.detailedReport; src/lib/providerReport.js (the Pro ranges and pages of the visit report, made on the device; Patterns → Report, every life stage but Pregnancy)",
  chart: "src/components/ProSheet.jsx proAddsFor (PRO_INSIGHTS); src/lib/plan.js PRO_PLAN.insightsPlus; src/lib/affecting.js (worked out on the device; Patterns, every life stage but Pregnancy)",
};

/* The app's own terms line for a plan (src/lib/pricing.js planLines), up to and including its renewal sentence, without
   a first sentence that only repeats the price shown above it. */
function shortTerms(terms, price) {
  const s = terms.split(/(?<=\.) /);
  const i = s.findIndex((x) => x.startsWith("Renews"));
  if (i < 0) throw new Error(`[solia] the plan terms no longer say when the plan renews: "${terms}"`);
  return s.slice(0, i + 1).filter((x) => x !== `${price}.`).join(" ");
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
<p class="plan-terms">${c.t(shortTerms(terms, t.price), "src/lib/pricing.js planLines (terms, with the reference price: the trial, then the price, and that it renews); src/lib/pricing.js PRO_PRODUCTS.annual.trialDays; docs/STORE-SETUP.md")}</p>
</li>`;
  return `<section class="band band-tint" id="pricing" aria-labelledby="pricing-h">
<div class="wrap">
<h2 id="pricing-h">${c.t("Pricing", LABEL)}</h2>
<div class="pricing">
<ul class="plans">
<li class="plan">
<h3>${c.t("Free week", "src/lib/trial.js")}</h3>
<p class="plan-price">${c.t(`${p.trialDays} days free`, "src/lib/trial.js TRIAL_DAYS")}</p>
<p class="plan-note">${c.t("No card, and nothing to cancel.", "src/lib/trial.js (the week is counted on the device; no purchase is involved)")}</p>
</li>
${tile(yearly, p.terms.annual)}
${tile(monthly, p.terms.monthly)}
</ul>
<div class="pro">
<h3 id="pro-h">${c.t("What Pro adds", "src/components/ProSheet.jsx (the sheet's title)")}</h3>
<ul class="pro-list">
${d.pro.adds.map((a) => `<li>${iconChip(ctx, a.icon)}<span>${c.t(PRO_SHORT[a.icon] || a.title, PRO_SRC[a.icon] || "src/components/ProSheet.jsx proAddsFor (PRO_LOG, PRO_EVIDENCE, PRO_AI, PRO_MEAL); src/lib/plan.js PRO_PLAN")}</span></li>`).join("\n")}
</ul>
${d.pro.aiPaidOnly ? `<p class="pro-note">${c.t(d.pro.aiPaidOnly, "src/components/ProSheet.jsx AI_PAID_ONLY; src/lib/plan.js AI_FEATURES and PRO_UNPAID_PLAN (no AI in the free week or a store free trial); src/lib/purchase.js paidPro; backend/src/modules/ai/proStatus.js and usage.js (402 pro-required)")}</p>` : ""}
</div>
</div>
<p class="terms">${c.t("Cancel any time in the App Store or Google Play.", "src/lib/pricing.js CANCEL_LINES")} ${c.t("Prices are set by the App Store and Google Play and can differ by country.", "src/lib/pricing.js (header: on a phone only the store's price is shown, and the web names the US reference price); src/lib/plans.js planTiles; docs/STORE-SETUP.md")}</p>
</div>
</section>`;
}

/* One line. Its privacy promise is the app's own (ORG_COPY.totals), in short. */
function orgs(ctx, c) {
  const { d } = ctx;
  const mail = d.links.supportEmail;
  return `<div class="wrap">
<p class="orgs" id="organizations">${c.h("<strong>Clinics and employers:</strong> your own version. Admins see totals only, never anyone's log.", "src/lib/org.js (cleanOrgConfig, orgTheme), ORG_COPY.totals; backend/src/modules/orgs/stats.js (masked); backend/test/orgs-stats.test.mjs; e2e/orgs.spec.mjs")}${mail ? ` ${c.h(`Write to <a href="${d.links.supportHref}">${escKeep(mail)}</a>.`, "src/lib/feedback.js SUPPORT_EMAIL (VITE_SUPPORT_EMAIL at build time)")}` : ""}</p>
</div>`;
}

/* The app's strings are plain text: escape them when they sit inside authored HTML. */
const escKeep = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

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
<div class="wrap">
<h2 id="questions-h">${c.t("Questions", LABEL)}</h2>
<div class="qs">
${q("q-medical", "Is it a medical device?", "public/legal/medical-disclaimer.html", [
    para("<strong>No.</strong> It does not diagnose or treat any condition. It has not been reviewed or cleared by the U.S. Food and Drug Administration.", "public/legal/medical-disclaimer.html (\"Solia Health is not a medical device\"); public/legal/terms.html"),
  ].join("\n"))}
${q("q-contraception", "Is it birth control?", "src/lib/learn.js; public/legal/medical-disclaimer.html", [
    para(`<strong>No.</strong> ${escKeep(d.learn.fertile[4])} Its predictions are estimates and can be wrong.`, "src/lib/learn.js LEARN fertile; public/legal/medical-disclaimer.html (\"Not for birth control\"); src/screens/CalendarScreen.jsx (\"Estimates — not contraception.\")"),
  ].join("\n"))}
${q("q-data", "Where is my data?", "src/lib/feedback.js helpItems (Where does my data live?)", [
    para(`<strong>On your device.</strong> ${escKeep(d.privacy.storeCopy)} So save a backup now and then.`, "src/lib/storage.js; src/lib/disclosures.js storeCopyLine; src/lib/feedback.js helpItems (Where does my data live?); src/lib/backup.js"),
  ].join("\n"))}
${q("q-cancel", "How do I cancel?", "src/lib/feedback.js helpItems (How do I cancel Pro?)", [
    para("<strong>In the App Store or Google Play,</strong> where you subscribed. Deleting the app doesn't cancel it.", "src/lib/feedback.js helpItems (How do I cancel Pro?); src/lib/pricing.js CANCEL_LINES"),
    support ? `<p class="more"><a href="${support}">${c.t("Steps for each store", "site/pages/support.mjs (the Support page: Cancel a subscription); src/lib/pricing.js CANCEL_LINES")}</a></p>` : "",
  ].join("\n"))}
${q("q-delete", "How do I delete everything?", "src/lib/disclosures.js; src/lib/signin.js", [
    para("<strong>In the app, at any time:</strong> You → Privacy &amp; your data → Delete everything.", "src/components/DataControls.jsx (Delete everything); src/lib/youMenu.js (the page names); src/lib/disclosures.js ACCOUNT_DELETE_LINE, wipeConfirm; e2e/store-checks.spec.mjs"),
    del ? `<p class="more"><a href="${del}">${c.t("What is deleted and kept", "site/pages/delete.mjs (the page's sections)")}</a></p>` : "",
  ].join("\n"))}
${q("q-tracking", "Does the website track me?", "site/pages/layout.mjs CSP; src/lib/site.test.mjs", [
    para("<strong>No.</strong> These pages set no cookies and load nothing from other sites. Like any website, our host receives the usual request details, such as your IP address.", "site/pages/layout.mjs CSP (the browser refuses anything from another origin); src/lib/site.test.mjs and e2e/site.spec.mjs (fail on another origin, a cookie or stored data); render.yaml (the site is a Render static site); public/legal/privacy.html (\"Every connection to our server\")"),
  ].join("\n"))}
</div>
</div>
</section>`;
}

/* The launch list (owner, 2026-12-17: "Add it, switched off"). Shown only when the build turns it on
   (site/build/app-data.mjs launchAction: VITE_SITE_SIGNUP=on and an https VITE_API_BASE); otherwise nothing at all, and
   the page is byte for byte the page without it. A plain form, no script: she types her address and presses the button,
   and the browser posts it to our own backend (POST /api/marketing/subscribe, urlencoded `email` and the honeypot
   `company`), which answers with its own page and emails a confirm link. Nothing is stored on her device by the site.
   The honeypot is display:none (never off-screen: e2e/site-wcag.spec.mjs counts every visible input in the Tab order). */
const SRC_LIST = "backend/src/modules/marketing/index.js";
const SRC_POLICY = "public/legal/privacy.html (Our email list)";
function launchList(ctx, c) {
  const { action } = ctx.d.launch || {};
  if (!action) return "";
  return `<form class="launch" method="post" action="${escAttr(action)}" enctype="application/x-www-form-urlencoded" accept-charset="utf-8">
<label for="launch-email">${c.t("Email address", LABEL)}</label>
<div class="launch-row">
<input id="launch-email" name="email" type="email" autocomplete="email" required maxlength="254" spellcheck="false" autocapitalize="off" aria-describedby="launch-note">
<button type="submit" class="btn btn-primary">${c.t("Join the launch list", `${SRC_LIST} POST /subscribe (nothing is kept unless she presses the emailed link); ${SRC_POLICY}`)}</button>
</div>
<p class="fine" id="launch-note">${c.h("We'll email a link to confirm. News about Solia Health only. Unsubscribe any time. Never sold, never shared for advertising. <a href=\"/legal/privacy.html\">Privacy Policy</a>", `${SRC_LIST} POST /subscribe (the confirm email), GET /confirm, POST /unsubscribe (one step, deletes the entry); ${SRC_POLICY}: "We never sell the list, never share it for advertising"`)}</p>
<div class="launch-hp" hidden><label for="launch-company">${c.t("Leave this empty", LABEL)}</label> <input id="launch-company" name="company" type="text" tabindex="-1" autocomplete="off"></div>
</form>`;
}

/* The page closes on its headline and the two stores (the same tags or buttons as the hero; never the web app). A plain
   block, not a named region: its heading repeats the hero's, and two regions may not share a name (axe landmark-unique). */
function closing(ctx, c) {
  return `<div class="band close">
<div class="wrap">
<h2 id="close-h">${c.t(HERO_HEADLINE, "src/lib/storage.js (the record: IndexedDB in a browser, the app's own files on a phone)")}</h2>
${storeButtons(ctx, c)}
${launchList(ctx, c)}</div>
</div>`;
}

export function homePage(ctx, c) {
  const { d } = ctx;
  const banner = d.links.appStoreId ? `<meta name="apple-itunes-app" content="app-id=${d.links.appStoreId}">\n` : "";
  const ld = softwareApplication(ctx, { description: HOME_DESCRIPTION.text });
  if (ld.offers) c.attr(ld.offers.description, "src/lib/trial.js TRIAL_DAYS (a free week, no purchase); src/lib/pricing.js PRO_PRODUCTS (Pro is an optional subscription in the stores)");
  const seo = headSeo(ctx, c, { path: "/", title: HOME_TITLE, description: HOME_DESCRIPTION.text, jsonLd: ld });
  return `${head(ctx, c, { title: HOME_TITLE, titleSource: HOME_SOURCE, description: HOME_DESCRIPTION, redirect: true, extra: banner + seo, formOrigin: d.launch?.action ? new URL(d.launch.action).origin : "" })}
<body>
${header(ctx, c, { home: true })}
<main id="content">
${hero(ctx, c)}
${privacy(ctx, c)}
${stages(ctx, c)}
${features(ctx, c)}
${pricing(ctx, c)}
${orgs(ctx, c)}
${questions(ctx, c)}
${closing(ctx, c)}
</main>
${footer(ctx, c, { home: true })}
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
<p class="lead">${c.t("The address may have changed.", "render.yaml (unknown addresses get 404.html)")}</p>
<div class="cta">
<a class="btn btn-primary" href="/?site=1">${c.t("Go to the Solia Health website", LABEL)}</a>
</div>
</div>
</section>
</main>
${footer(ctx, c)}
</body>
</html>
`;
}
