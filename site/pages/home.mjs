/* The front page (docs/plans/website.md Task 2; the owner's choice of 2026-12-24: design B's circle, Products, Pricing and
   Questions, design A for everything else). Wherever the app already has
   the sentence, the page uses the app's own string (ctx.d, read by site/build/app-data.mjs); the rest is written here
   and names the file that makes it true. No testimonials, numbers of users, ratings, awards or health promises. */
import { LABEL, escAttr } from "./copy.mjs";
import { band, head, header, footer, phone, portholeRow } from "./layout.mjs";
import { UI, STAGE_LINES, PCOS_MODULE, VOW, arrow, chip, go, keep, plans, productNote, question, sixQuestions, storeButtons, topicHref, topicList, topicSrc } from "./parts.mjs";
import { headSeo, softwareApplication } from "../build/seo.mjs";

export const HOME_TITLE = "Solia Health: cycle, pregnancy and menopause tracking that lives on your device";
export const HOME_HEADLINE = "Cycle, fertility, pregnancy, perimenopause and menopause tracking that lives on your device.";
/** The hero's heading: the half of HOME_HEADLINE that is the promise; the five stages are the line under it. */
export const HERO_HEADLINE = "Tracking that lives on your device.";
export const HOME_SOURCE = "src/lib/onboarding.js STAGE_CARDS (the five stages); src/lib/storage.js (the record is kept on the device)";
export const HOME_DESCRIPTION = { text: "Cycle, pregnancy and menopause tracking that lives on your device.", source: HOME_SOURCE };

/* The hero (owner, 2026-12-24: "I like B circle"): the five stage drawings on an arc round the app's Home screen. The arc
   and its drawings are decoration, hidden from a screen reader; the line above names the stages in words. */
function hero(ctx, c) {
  const { d } = ctx;
  const arc = `<svg class="arc" viewBox="0 0 1000 520" aria-hidden="true" focusable="false"><defs><linearGradient id="arc-g" x1="0" x2="1"><stop class="g1" offset="0"/><stop class="g2" offset=".25"/><stop class="g3" offset=".5"/><stop class="g4" offset=".75"/><stop class="g5" offset="1"/></linearGradient></defs><path class="arc-band" stroke="url(#arc-g)" d="M70 510 A430 430 0 0 1 930 510"/></svg>`;
  return band("iris", `<p class="slogan">${c.t(d.splash.slogan, `${UI} splash.slogan`)}</p>
<h1 id="hero-h">${c.t(HERO_HEADLINE, "src/lib/storage.js (the record: IndexedDB in a browser, the app's own files on a phone)")}</h1>
<p class="lead">${c.t("Cycle, fertility, pregnancy, perimenopause and menopause.", "src/lib/onboarding.js STAGE_CARDS (My Cycle, Trying to conceive, Pregnant, Perimenopause, Menopause & beyond)")}</p>
${storeButtons(ctx, c)}
<div class="stagearc">
<div class="ring" aria-hidden="true">${arc}${d.stages.map((s, i) => `<span class="node n${i + 1}" data-stage="${s.key}">${s.art}</span>`).join("")}</div>
<div class="mid">
${phone(ctx, c, "home", { eager: true })}
</div>
</div>
<ul class="points">
<li>${chip(ctx, "clock", 2)}<span>${c.t(d.splash.track, `${UI} splash.trackIn30SecondsA`)}</span></li>
<li>${chip(ctx, "chart", 1)}<span>${c.t(d.splash.patterns, `${UI} splash.seeYourRealPatterns`)}</span></li>
<li>${chip(ctx, "clipboard", 3)}<span>${c.t("Walk into appointments with evidence.", `${UI} splash.walkIntoAppointmentsWithEvidence (its first half)`)}</span></li>
</ul>
<p class="fine">${c.t(d.splash.guidance, `${UI} splash.guidanceNeverADiagnosisFor`)}</p>`, { cls: "hero", label: "hero-h" });
}

/* The five stages as an index: each row is one link to that stage's page. Information for anyone reading; it sets nothing
   in the app, where each person has one stage at a time. */
function stages(ctx, c) {
  const { d } = ctx;
  const to = { cycle: "/my-cycle/", ttc: "/trying-to-conceive/", preg: "/pregnancy/", peri: "/menopause/", meno: "/menopause/" };
  return band("plain", `<div class="lab">
<h2 id="stages-h">${c.t("Five life stages", "src/lib/onboarding.js STAGE_CARDS")}</h2>
<p>${c.h(`<strong>One app, all five stages.</strong> ${keep(d.app.oneStage)}`, `src/lib/onboarding.js STAGE_CARDS (the five), primaryStage (one experience per person); ${UI} you.cyraIsShapedAroundOne (the app's own two sentences); src/screens/YouScreen.jsx (the stage card says it, above its Change control)`)}</p>
<p class="fine">${c.t(...PCOS_MODULE)}</p>
${go(ctx, c, "/pcos/", "See the PCOS page")}
</div>
<ol class="index">
${d.stages.map((s) => `<li class="stage" data-stage="${s.key}"><a href="${to[s.key]}">
<div class="stage-art">${s.art}</div>
<div class="stage-text"><h3>${c.t(s.label, "src/lib/onboarding.js STAGE_CARDS")}</h3><p class="stage-sub">${c.t(...STAGE_LINES[s.key])}</p></div>${arrow(ctx)}
</a></li>`).join("\n")}
</ol>`, { id: "stages", label: "stages-h", wrap: "asec" });
}

/* The app's own promises, large (A's band). No promise is worded more strongly than the app words it (docs/PRIVACY-AUDIT.md). */
function privacy(ctx, c) {
  const { d } = ctx;
  return band("sky", `<h2 id="privacy-h">${c.t(d.splash.privacyTitle, `${UI} splash.yourPrivacyPlainly`)}</h2>
<div class="say">
<p class="vow-line">${c.t(...VOW.line)}</p>
<p class="vow-fact">${c.t(...VOW.fact(d))}</p>
<p class="vow-line">${c.t(...VOW.choose)}</p>
<p class="vow-fact">${c.t(...VOW.trackers)}</p>
</div>
<div class="acts">
${go(ctx, c, "/privacy/", "Privacy in plain words")}
<p class="more"><a href="/legal/privacy.html">${c.t("Read the Privacy Policy", "public/legal/privacy.html")}</a></p>
</div>`, { id: "privacy", label: "privacy-h", cls: "apriv" });
}

function library(ctx, c) {
  const { d } = ctx, L = d.library;
  const lead = L.topics.find((t) => t.id === "cramps"), src = topicSrc(lead);
  const more = ["pms-and-mood", "fertile-window", "morning-sickness", "your-babys-movements", "hot-flashes", "night-sweats-and-sleep", "pcos-basics"].map((id) => L.topics.find((t) => t.id === id));
  return band("plain", `<article class="feat">
<p class="crumb">${c.t("From the Library", LABEL)}</p>
<h2 id="library-h">${c.t(lead.title, src)}</h2>
<p class="lead">${c.t(lead.summary, src)}</p>
<p>${c.t(lead.talk[0], src)}</p>
<p>${c.t(lead.talk[1], src)}</p>
${go(ctx, c, topicHref(lead), "Read about period cramps")}
<p class="fine">${c.t(L.checked(lead.checked), `src/lib/library.js LIBRARY_COPY.checked; ${src}`)}</p>
</article>
<div class="more-t">
<h3>${c.t("More topics", LABEL)}</h3>
${topicList(ctx, c, more)}
${go(ctx, c, "/library/", "See the whole Library")}
</div>`, { id: "library", label: "library-h", wrap: "alib" });
}

/* Six things in words and icons; the pictures are in the hero and in the band of round windows below. */
function features(ctx, c) {
  const { d } = ctx;
  const count = d.practices.length;
  const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const allFree = d.practices.every((p) => p.free);
  const DOES = [
    ["pulse", "Quick log", `src/screens/HomeScreen.jsx (Quick log); ${UI} splash.trackIn30SecondsA`, "Log symptoms, sleep and mood in a few taps, while it's still fresh.", `src/lib/routes.js LOG_ITEMS, logItemsFor (Symptoms, Sleep, Mood); ${UI} logSheet.oneTapOpensTheRight (most things save as you tap), splash.trackIn30SecondsA`],
    ["chart", "Your patterns", "src/lib/patterns.js; src/lib/insights.js", "See what tends to go together in your log, like short sleep and headaches.", "src/lib/guide.js VIEW_HINTS.patterns (the app's own words); src/lib/patterns.js"],
    ["calendar", "Calendar", `${UI} cal.loggedPeriodsPredictionsAndThe`, "See your logged periods and what's likely next at a glance. Estimates, not contraception.", `${UI} cal.loggedPeriodsPredictionsAndThe; src/screens/CalendarScreen.jsx ("Next period likely", "Estimates — not contraception."); src/lib/engine.js (the prediction is a range)`],
    ["clipboard", "Doctor summary", "src/lib/providerReport.js REPORT_COPY (\"The 1-month and 3-month report is free, always.\"; made on this device)", "Take a free visit report to your doctor instead of relying on memory.", "src/lib/guide.js VIEW_HINTS.report (a visit report to take to your doctor); src/lib/providerReport.js REPORT_COPY.free (free, always); src/lib/pdf.js; src/lib/trial.js (exports stay open after the free week); e2e/smoke.spec.mjs (the PDF downloads without Pro ranges)"],
    ["breath", `${cap(words[count] || String(count))}${allFree ? " free" : ""} practices`, "src/lib/mind.js PRACTICES (the count and free: true are read at build time); src/components/ProSheet.jsx FREE_KEEPS", `Short guided breathing and relaxation. ${d.supportLine}`, "src/lib/guide.js VIEW_HINTS.mind (short guided breathing and relaxation); src/lib/mind.js PRACTICES, SUPPORT_LINE"],
    ["watch", "Devices", "src/lib/devices.js DEVICE_COPY", "Optional watch, ring or glucose sensor.", "src/lib/devices.js DEVICE_COPY.lead; src/lib/features.js (device connections start off)"],
  ];
  return band("rose", `<h2 id="features-h">${c.t("What it does", LABEL)}</h2>
<ul class="does">
${DOES.map(([icon, title, titleSrc, text, src], i) => `<li>${chip(ctx, icon, [1, 3, 2, 4, 0, 1][i])}<div><h3>${c.t(title, titleSrc)}</h3><p>${c.t(text, src)}</p></div></li>`).join("\n")}
</ul>`, { id: "features", label: "features-h", wrap: "bsec" });
}

/* Four of the stage pages' own round windows and not a word (owner, 2026-12-28: "a bit more on main page? like few sneak peak
   of app but not too revealing?"): one for each of four life stages, in the order the page lists them. Only pictures a stage
   page already shows, and not the cycle dial, which the hero has. */
export const HOME_WINDOWS = ["window-my-cycle-calendar", "window-trying-to-conceive-logs", "window-pregnancy-home", "window-menopause-patterns"];
const windows = (ctx, c) => band("mint", portholeRow(ctx, c, HOME_WINDOWS), { name: c.attr("Parts of four real app screens, with example data", "site/shots.mjs WINDOWS (captured from the app with the demo seed, VITE_DEMO_SEED)") });

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function sourcing(ctx, c) {
  return band("plain", `<div class="lab">
<h2 id="sourcing-h">${c.t("How we source health information", LABEL)}</h2>
</div>
<div class="sourcing">
<p class="big">${c.t("Each Library topic ends with its sources and the month they were checked.", "src/lib/library/topics.js (sources and checked on every topic); src/components/Library.jsx; src/lib/library.test.mjs")}</p>
<p>${c.t("Evidence labels follow those sources. The topics are awaiting clinician review.", "src/lib/library.js LIBRARY_COPY.labels; docs/CLINICIAN-REVIEW.md (every topic: \"Awaiting clinician sign-off\")")}</p>
${go(ctx, c, "/sources/", "How we choose sources")}
</div>`, { id: "sourcing", label: "sourcing-h", wrap: "asec" });
}

/* Products as B draws them: a picture band, the Shop's name, who sells it; the Shop's own comfort note where it has one.
   No price, no link out and no claim that a product works. */
function products(ctx, c) {
  const { d } = ctx;
  const art = { "heat-wrap": "sun", "period-underwear": "drop" };
  const src = "src/lib/shop.js SHOP_ITEMS";
  return band("peach", `<h2 id="products-h">${c.t("Products", LABEL)}</h2>
<ul class="prods">
${d.products.map((p) => `<li class="prod p-${p.id}"><div class="pic" aria-hidden="true"><span>${d.icons[art[p.id]]}</span></div><div class="pt"><h3>${c.t(p.name, `${src} ${p.id}`)}</h3><p>${c.t(d.soldBy(p.brand), `${src} ${p.id}; src/lib/shop.js SHOP_PAGE_COPY.soldBy`)}</p>${p.tone === "comfort" ? `<span class="ev ev-comfort">${c.t(p.ev, `${src} ${p.id}`)}</span>` : ""}</div></li>`).join("\n")}
<li class="prod note-p">${chip(ctx, "bag", 4)}<h3>${c.t("Shop by need", "src/lib/shop.js SHOP_COPY.eyebrow")}</h3>
${productNote(d, c)}</li>
</ul>`, { id: "products", label: "products-h", wrap: "bsec" });
}

function pricing(ctx, c) {
  return band("plain", `<h2 id="pricing-h">${c.t("Pricing", LABEL)}</h2>
${plans(ctx, c)}
${go(ctx, c, "/pricing/", "What stays free, and what Pro adds")}`, { id: "pricing", label: "pricing-h", wrap: "bsec" });
}

/* One line, on the white of Pricing above it. Its privacy promise is the app's own (ORG_COPY.totals), in short. */
function orgs(ctx, c) {
  const { d } = ctx;
  const mail = d.links.supportEmail;
  return band("plain", `<p class="orgs" id="organizations">${c.h("<strong>Clinics and employers:</strong> your own version. Admins see totals only, never anyone's log.", "src/lib/org.js (cleanOrgConfig, orgTheme), ORG_COPY.totals; backend/src/modules/orgs/stats.js (masked); backend/test/orgs-stats.test.mjs; e2e/orgs.spec.mjs")}${mail ? ` ${c.h(`Write to <a href="${d.links.supportHref}">${keep(mail)}</a>.`, "src/lib/feedback.js SUPPORT_EMAIL (VITE_SUPPORT_EMAIL at build time)")}` : ""}</p>`, { cls: "join" });
}

function questions(ctx, c) {
  return band("iris", `<h2 id="questions-h">${c.t("Questions", LABEL)}</h2>
<div class="qs">
${sixQuestions(ctx).map((q) => question(ctx, c, q)).join("\n")}
</div>
${go(ctx, c, "/questions/", "See all questions")}`, { id: "questions", label: "questions-h", wrap: "bsec" });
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
  return band("blush", `<h2 id="close-h">${c.t(HERO_HEADLINE, "src/lib/storage.js (the record: IndexedDB in a browser, the app's own files on a phone)")}</h2>
${storeButtons(ctx, c)}
${launchList(ctx, c)}`, { cls: "close" });
}

export function homePage(ctx, c) {
  const { d } = ctx;
  const banner = d.links.appStoreId ? `<meta name="apple-itunes-app" content="app-id=${d.links.appStoreId}">\n` : "";
  const ld = softwareApplication(ctx, { description: HOME_DESCRIPTION.text });
  if (ld.offers) c.attr(ld.offers.description, "src/lib/trial.js TRIAL_DAYS (a free week, no purchase); src/lib/pricing.js PRO_PRODUCTS (Pro is an optional subscription in the stores)");
  const seo = headSeo(ctx, c, { path: "/", title: HOME_TITLE, description: HOME_DESCRIPTION.text, jsonLd: ld });
  return `${head(ctx, c, { title: HOME_TITLE, titleSource: HOME_SOURCE, description: HOME_DESCRIPTION, redirect: true, extra: banner + seo, formOrigin: d.launch?.action ? new URL(d.launch.action).origin : "" })}
<body>
${header(ctx, c, { at: "/" })}
<main id="content">
${hero(ctx, c)}
${stages(ctx, c)}
${privacy(ctx, c)}
${library(ctx, c)}
${features(ctx, c)}
${windows(ctx, c)}
${sourcing(ctx, c)}
${products(ctx, c)}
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
${band("rose", `<h1>${c.t("This page doesn't exist", LABEL)}</h1>
<p class="lead">${c.t("The address may have changed.", "render.yaml (unknown addresses get 404.html)")}</p>
<div class="cta">
<a class="btn btn-primary" href="/?site=1">${c.t("Go to the Solia Health website", LABEL)}</a>
</div>`, { cls: "lone", wrap: "narrow" })}
</main>
${footer(ctx, c)}
</body>
</html>
`;
}
