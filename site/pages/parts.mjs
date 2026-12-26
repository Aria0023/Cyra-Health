/* Pieces several website pages share: the store lines, icon circles, topic lists, the Library's source credits, the
   questions. Every word goes through the claims register (copy.mjs), like the pages'. */
import { LABEL, esc, escAttr } from "./copy.mjs";
import { iconChip } from "./layout.mjs";

export const UI = "src/locales/en-ui.js";
/* The app's strings are plain text: escape them when they sit inside authored HTML. */
export const keep = esc;
export const arrow = (ctx) => `<span class="arr" aria-hidden="true">${ctx.d.icons["arrow-right"]}</span>`;
export const chip = (ctx, name, k = 0) => iconChip(ctx, name).replace('class="chip-ico"', `class="chip-ico k${k % 5}"`);
/** A link that stands on its own line, with an arrow. */
export const go = (ctx, c, href, text, source = LABEL) => `<a class="go" href="${href}">${c.t(text, source)}${arrow(ctx)}</a>`;

/* The owner's decision (2026-12-01): the website offers the iPhone and Android apps only, never the web app. */
export function storeButtons(ctx, c) {
  const { links } = ctx.d;
  const src = "src/lib/links.js APP_STORE_URL / PLAY_STORE_URL (VITE_APP_STORE_URL, VITE_PLAY_STORE_URL at build time)";
  const one = (href, get, soon) => (href ? `<a class="btn btn-primary" href="${href}" rel="noopener">${c.t(get, src)}</a>` : `<span class="soon">${c.t(soon, src)}</span>`);
  return `<div class="cta">
${one(links.appStore, "Get it on the App Store", "Coming soon to the App Store")}
${one(links.playStore, "Get it on Google Play", "Coming soon to Google Play")}
</div>`;
}

/* ---- life stages ---- */
/** The life-stage pages. Information about each stage for anyone who visits; nothing here chooses a stage in the app.
    tone: the tint of the stage's band, on its own page, in the Library and at the top of its topics. */
export const STAGE_PAGES = [
  { id: "my-cycle", name: "My Cycle", art: "cycle", tone: "iris", keys: ["cycle"], topics: (t) => t.stages[0] === "periods" && t.module !== "pcos" },
  { id: "trying-to-conceive", name: "Trying to conceive", art: "ttc", tone: "peach", keys: ["ttc"], topics: (t) => t.stages[0] === "ttc" },
  { id: "pregnancy", name: "Pregnancy", art: "preg", tone: "rose", keys: ["preg"], topics: (t) => t.stages[0] === "preg" },
  { id: "menopause", name: "Perimenopause and menopause", art: "peri", tone: "mint", keys: ["peri", "meno"], topics: (t) => t.stages[0] === "peri" },
  { id: "pcos", name: "PCOS", art: "cycle", tone: "iris", keys: [], topics: (t) => t.module === "pcos" },
];
export const stagePageOf = (topic) => STAGE_PAGES.find((s) => s.topics(topic));
export const topicsOf = (d, stage) => d.library.topics.filter(stage.topics);
export const topicHref = (t) => `/library/${t.id}/`;
export const topicSrc = (t) => `${t.file} ${t.id}`;

/* What each stage tracks, in a few words: the stage's own loggers, said neutrally (never as a fact about the visitor). */
export const STAGE_LINES = {
  cycle: ["Periods, PMS and symptoms across each cycle.", "src/lib/onboarding.js STAGE_CARDS (periods & PMS); src/lib/constants.js PSYM; src/lib/routes.js LOG_ITEMS (Period, Symptoms)"],
  ttc: ["Fertile-window estimates, ovulation tests and temperature.", "src/lib/fertility.js FERT_COPY.settingTtc (cervical mucus, ovulation tests and basal temperature, with the fertile-window read on Home); src/lib/engine.js (the fertile window is estimated)"],
  preg: ["Week by week: symptoms, kick counts and a care roadmap.", `src/lib/onboarding.js STAGE_CARDS (week by week); src/lib/constants.js GSYM; ${UI} pregBody.kickCounter, roadmap.yourCareRoadmap; src/lib/routes.js PREG_VIEWS (Roadmap)`],
  peri: ["Hot flashes, sleep and cycles that are changing.", "src/lib/onboarding.js STAGE_CARDS (changing cycles); src/lib/constants.js SYM (Hot flashes, Sleep disruption); src/lib/routes.js LOG_ITEMS (Sleep, Period)"],
  meno: ["Hot flashes, sleep, mood and any bleeding.", `src/lib/constants.js SYM (the library perimenopause and menopause share: src/lib/daylog.js); src/lib/routes.js LOG_ITEMS (Sleep, Mood); ${UI} cal.loggedDaysAndAnyBleeding`],
};
export const PCOS_LINE = ["Cycle lengths, PCOS signals and test results.", "src/lib/modules.js (the pcos module); src/lib/library.js LIBRARY_PLACES (pcos, cycle-length, test-results)"];
export const PCOS_MODULE = ["Plus an optional PCOS module.", "src/lib/modules.js (the pcos module); src/lib/onboarding.js (the PCOS question, cycle stages only); e2e/lib/onboard.mjs"];

/* ---- the Library ---- */
/** A ruled list of topic links; with `sum`, each topic's own summary under its title. */
export const topicList = (ctx, c, topics, { sum = false, two = false } = {}) => `<ul class="tlist${two ? " two" : ""}">
${topics.map((t) => `<li><a href="${topicHref(t)}"><span class="tl"><b>${c.t(t.title, topicSrc(t))}</b>${sum ? ` <small>${c.t(t.summary, topicSrc(t))}</small>` : ""}</span>${arrow(ctx)}</a></li>`).join("\n")}
</ul>`;
/** Topics under their Library group titles, in the app's group order. */
export const topicGroups = (ctx, c, topics, h = "h3") => ctx.d.library.groups.map((g) => ({ ...g, list: topics.filter((t) => t.group === g.id) })).filter((g) => g.list.length).map((g) => `<div class="tgroup">
<${h}>${c.t(g.title, "src/lib/library.js LIBRARY_GROUPS")}</${h}>
${topicList(ctx, c, g.list, { sum: true })}
</div>`).join("\n");

/** What Solia offers, as the app's own tool names and lines: a plain list, because the tools live in the app. */
export const toolList = (ctx, c, tools, h = "h3") => `<ul class="rows">
${tools.map(({ tool: x, topic }, i) => `<li>${chip(ctx, x.icon, i + 1)}<div><${h}>${c.t(x.title, topicSrc(topic))}</${h}><p>${c.t(x.line, topicSrc(topic))}</p></div></li>`).join("\n")}
</ul>`;

/** The page's own contents list beside a long read. items: [id, words, source, name], the last
   only when the same words are also a link to somewhere else on the page. */
export const contents = (c, items, extra = "") => `<div class="rail">
<nav aria-label="${c.attr("On this page", LABEL)}">
<p class="rail-h">${c.t("On this page", LABEL)}</p>
<ul>
${items.map(([id, text, src = LABEL, name]) => `<li><a href="#${id}"${name ? ` aria-label="${c.attr(name, src)}"` : ""}>${c.t(text, src)}</a></li>`).join("\n")}
</ul>
</nav>
${extra}</div>`;

/** One source, credited exactly as the app does (src/components/Library.jsx Source): UK public sector information by its
    title, the licence sentence and the licence link, never by the publisher's name; everything else by title, linked, with
    who published it and when. */
export function sourceItem(ctx, c, s, src) {
  const { ogl } = ctx.d.library;
  if (s.ogl) return `<li><b>${c.t(s.title, src)}</b><span>${c.t(`${ogl.credit} ${s.year[0].toUpperCase()}${s.year.slice(1)}.`, `${src}; src/lib/pregWeeks.js WEEK_COPY.sizeCredit; src/components/Library.jsx Source`)}</span><a href="${ogl.url}" rel="noopener noreferrer">${c.t(ogl.name, "src/lib/pregWeeks.js WEEK_COPY.sizeLicence, OGL_URL")}</a></li>`;
  return `<li><a href="${escAttr(s.url)}" rel="noopener noreferrer" aria-label="${c.attr(`${s.title} (${s.org}, ${s.year})`, src)}">${c.t(s.title, src)}</a><span>${c.t(`${s.org}, ${s.year}`, src)}</span></li>`;
}

/* ---- products: names from the Shop, never a price or a link ---- */
export const AFFILIATE = (d) => [`${d.shop.affiliateCount > 0 ? "Some product links are affiliate links" : "Some product links may be affiliate links"}: Solia Health may earn a commission.`, "src/lib/shop.js SHOP_COPY.affiliate, AFFILIATE_LINE; src/config/affiliates.json (how many links are affiliate links is counted at build time); public/legal/privacy.html section 5"];
export const productNote = (d, c) => `<p>${c.t(...AFFILIATE(d))}</p>
<p>${c.t(d.shop.notAdvice, "src/lib/shop.js SHOP_COPY.notAdvice")}</p>`;

/* ---- privacy: the promise, in the app's words (docs/PRIVACY-AUDIT.md) ---- */
export const VOW = {
  line: ["Your health log lives on your device.", `${UI} splash.yourHealthLogLivesOn (first sentence); src/lib/storage.js (IndexedDB on the web, and on a phone the app's own files, kept out of iCloud and device backup); src/lib/disclosures.js storeCopyLine`],
  fact: (d) => [d.privacy.storeCopy, "src/lib/disclosures.js storeCopyLine (the app's own line in Privacy & your data, for a build without account backup); src/lib/features.js (cloudBackup is off); src/lib/storage.js; docs/PRIVACY-AUDIT.md"],
  choose: ["Nothing about your health leaves unless you choose.", `${UI} splash.yourHealthLogLivesOn (second sentence: only a feature she turns on, which says what it sends, or a message she writes to us); src/lib/features.js (every opt-in starts off); src/lib/privacyFlows.js flowRows; docs/PRIVACY-AUDIT.md`],
  trackers: ["No ad networks, no trackers.", "package.json (no advertising or analytics dependency); public/legal/privacy.html (the short version, section 6); docs/MONETIZATION.md sections 6 and 7; e2e/privacy.spec.mjs"],
};

/* ---- pricing: B's plans, and what Pro adds ---- */
const PRO_SHORT = { check: "Keep logging after your free week", chart: "What's affecting me: deeper patterns from your log", book: "Ask with evidence", note: "A weekly write-up and chat", clipboard: "A detailed doctor report" };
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
/** The three plans in a row and what Pro adds under them. `full`: each Pro line with the app's own sentence, for the Pricing page. h: the plans' heading level. */
export function plans(ctx, c, { h = "h3", full = false } = {}) {
  const { d } = ctx, p = d.pricing;
  const [yearly, monthly] = p.tiles;
  const tile = (t, terms) => `<li class="plan${t.best ? " plan-best" : ""}">
${t.best ? `<p class="plan-badge">${c.t(p.best, "src/lib/plans.js PLANS_COPY.best")}</p>` : ""}
<${h}>${c.t(t.title, "src/lib/pricing.js planLines; src/lib/plans.js webTiles")}</${h}>
<p class="plan-price">${c.t(t.price, "src/lib/pricing.js PRO_PRODUCTS (the US reference price); src/lib/plans.js webTiles")}</p>
${t.note ? `<p class="plan-note">${c.t(t.note, "src/lib/pricing.js perMonthOf; src/lib/plans.js webTiles")}</p>` : ""}
<p class="plan-terms">${c.t(shortTerms(terms, t.price), "src/lib/pricing.js planLines (terms, with the reference price: the trial, then the price, and that it renews); src/lib/pricing.js PRO_PRODUCTS.annual.trialDays; docs/STORE-SETUP.md")}</p>
</li>`;
  const add = (a, i) => (full
    ? `<li>${chip(ctx, a.icon, i)}<div><h3>${c.t(a.title, PRO_SRC[a.icon] || "src/components/ProSheet.jsx proAddsFor; src/lib/plan.js PRO_PLAN")}</h3><p>${c.t(a.icon === "calendar" ? "Add past period days from a file or a simple list of dates. The file is read on your device and never uploaded." : a.body, "src/components/ProSheet.jsx proAddsFor (the app's own line)")}</p></div></li>`
    : `<li>${chip(ctx, a.icon, i)}<span>${c.t(PRO_SHORT[a.icon] || a.title, PRO_SRC[a.icon] || "src/components/ProSheet.jsx proAddsFor (PRO_LOG, PRO_EVIDENCE, PRO_AI); src/lib/plan.js PRO_PLAN")}</span></li>`);
  const H = full ? "h2" : "h3";
  return `<div class="pricing">
<ul class="plans">
<li class="plan">
<${h}>${c.t("Free week", "src/lib/trial.js")}</${h}>
<p class="plan-price">${c.t(`${p.trialDays} days free`, "src/lib/trial.js TRIAL_DAYS")}</p>
<p class="plan-note">${c.t("No card, and nothing to cancel.", "src/lib/trial.js (the week is counted on the device; no purchase is involved)")}</p>
</li>
${tile(yearly, p.terms.annual)}
${tile(monthly, p.terms.monthly)}
</ul>
<div class="pro${full ? " pro-full" : ""}">
<${H} id="pro-h">${c.t("What Pro adds", "src/components/ProSheet.jsx (the sheet's title)")}</${H}>
<ul class="pro-list">
${d.pro.adds.map(add).join("\n")}
</ul>
${d.pro.aiPaidOnly ? `<p class="pro-note">${c.t(d.pro.aiPaidOnly, "src/components/ProSheet.jsx AI_PAID_ONLY; src/lib/plan.js AI_FEATURES and PRO_UNPAID_PLAN (no AI in the free week or a store free trial); src/lib/purchase.js paidPro; backend/src/modules/ai/proStatus.js and usage.js (402 pro-required)")}</p>` : ""}
</div>
</div>
<p class="terms">${c.t("Cancel any time in the App Store or Google Play.", "src/lib/pricing.js CANCEL_LINES")} ${c.t("Prices are set by the App Store and Google Play and can differ by country.", "src/lib/pricing.js (header: on a phone only the store's price is shown, and the web names the US reference price); src/lib/plans.js planTiles; docs/STORE-SETUP.md")}</p>`;
}

/* ---- questions: B's cards that open ---- */
export const question = (ctx, c, { id, q, src, body }, h = "h3") => `<details class="q" id="${id}">
<summary><${h}>${c.t(q, src)}</${h}>${ctx.d.icons.chevron}</summary>
<div class="q-body">
${body.filter(Boolean).map(([html, s, href]) => (href ? `<p class="more"><a href="${href}">${c.t(html, s)}</a></p>` : `<p>${c.h(html, s)}</p>`)).join("\n")}
</div>
</details>`;

/** The six questions the front page answers, in the order a first visitor asks; the Questions page answers more. */
export function sixQuestions(ctx) {
  const { d } = ctx;
  return [
    { id: "q-what", q: "What is Solia Health?", src: "src/lib/onboarding.js STAGE_CARDS", body: [
      ["<strong>A private health tracker</strong> for your cycle, trying to conceive, pregnancy, perimenopause and menopause.", "src/lib/onboarding.js STAGE_CARDS (the five stages); src/lib/storage.js (the record is kept on the device)"],
      ["You log how you feel in a few taps and see what tends to go together. In every stage except pregnancy, you can also make a visit report to take to your doctor.", `src/lib/routes.js LOG_ITEMS, PREG_VIEWS (no Report in pregnancy); ${UI} logSheet.oneTapOpensTheRight; src/lib/guide.js VIEW_HINTS.patterns; src/lib/providerReport.js`]] },
    { id: "q-different", q: "How is it different from other tracking apps?", src: LABEL, body: [
      ["We can only speak for Solia Health. Here is what you get with us:", LABEL],
      ["<strong>Your log stays with you.</strong> It lives on your device, and our servers don't keep a copy. There are no ad networks and no trackers.", "src/lib/storage.js; src/lib/disclosures.js storeCopyLine; src/lib/features.js (cloudBackup is off); package.json (no advertising or analytics dependency); public/legal/privacy.html section 6; e2e/privacy.spec.mjs"],
      ["<strong>One app for five life stages.</strong> When your stage changes, everything you logged comes with you.", `src/lib/onboarding.js STAGE_CARDS; ${UI} you.cyraIsShapedAroundOne`],
      ["<strong>Made to help at appointments.</strong> A visit report turns your log into a few clear charts, in every stage except pregnancy.", "src/lib/providerReport.js REPORT_COPY.lead; src/lib/routes.js PREG_VIEWS (no Report in pregnancy)"],
      ["<strong>Sources you can check.</strong> Every Library topic lists where its information comes from.", "src/lib/library/topics.js (sources on every topic); src/components/Library.jsx; src/lib/library.test.mjs"]] },
    { id: "q-data", q: "Where is my data kept?", src: "src/lib/feedback.js helpItems (Where does my data live?)", body: [
      [`<strong>On your device.</strong> What you log is saved there, and ${keep(d.privacy.storeCopy)} That also means we can't see your log or get it back for you, so save a backup now and then.`, "src/lib/storage.js; src/lib/disclosures.js storeCopyLine; src/lib/feedback.js helpItems (Where does my data live?); src/lib/backup.js; public/legal/privacy.html section 2"]] },
    { id: "q-free", q: "Is it free?", src: "src/lib/trial.js TRIAL_DAYS", body: [
      [`<strong>The first ${d.pricing.trialDays} days are free,</strong> with all logging and tracking and no card needed. After that, adding new entries needs Pro, our paid plan.`, "src/lib/trial.js TRIAL_DAYS, canLog (the week is counted on the device; no purchase is involved)"],
      ["Without Pro, you can still open, export or delete everything you logged. Every guided practice and our safety guidance stay free too.", "src/components/ProSheet.jsx FREE_KEEPS_TRIAL; src/lib/trial.js; src/lib/mind.js PRACTICES (free: true)"]] },
    { id: "q-medical", q: "Is it a medical device?", src: "public/legal/medical-disclaimer.html", body: [
      ["<strong>No.</strong> It shows patterns in what you log and gives general health information. It does not diagnose or treat any condition, and it does not replace your clinician. It has not been reviewed or cleared by the U.S. Food and Drug Administration.", "public/legal/medical-disclaimer.html (\"Solia Health is not a medical device\"); public/legal/terms.html"]] },
    { id: "q-contraception", q: "Is it birth control?", src: "src/lib/learn.js; public/legal/medical-disclaimer.html", body: [
      [`<strong>No.</strong> ${keep(d.learn.fertile[4])} Its predictions are estimates and can be wrong, even if your cycles are regular, so do not use it to prevent pregnancy.`, "src/lib/learn.js LEARN fertile; public/legal/medical-disclaimer.html (\"Not for birth control\"); src/screens/CalendarScreen.jsx (\"Estimates — not contraception.\")"]] },
  ];
}
