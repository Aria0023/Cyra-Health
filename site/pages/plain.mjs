/* The site's four pages about Solia Health itself (owner, 2026-12-24): privacy in plain words, how the health content is
   sourced, pricing, and every question. Prices, plan lines and privacy lines are the app's own strings. */
import { LABEL } from "./copy.mjs";
import { band, page } from "./layout.mjs";
import { AFFILIATE, UI, VOW, contents, keep, plans, question, sixQuestions, storeButtons } from "./parts.mjs";

const FLOWS = "src/lib/privacyFlows.js FLOW_COPY";
const read = (c, { tone, title, titleSrc = LABEL, lead, items, body, extra = "" }) => `${band(tone, `<div>
<h1>${c.t(title, titleSrc)}</h1>
<p class="lead">${c.t(...lead)}</p>
</div>`, { cls: "head", wrap: "ahead" })}
${band("plain", `${contents(c, items, extra)}
<div class="body">
${body}
</div>`, { wrap: "read" })}`;

/* ---- privacy in plain words ---- */
export const PRIVACY_TITLE = "Privacy in plain words · Solia Health";
export const PRIVACY_DESCRIPTION = { text: "Where your health log lives, what can leave your device and when, and how to delete it.", source: `${FLOWS}; src/lib/storage.js; src/lib/disclosures.js` };
/* What the phone apps this website offers can send: the app's own rows (You → Privacy & your data), without the ones this
   build leaves out (weekly counts, usage counts, account backup: src/lib/features.js) and without the browser-only one. */
export const flowsShown = (d) => ["remindersPhone", ...(d.features.ai ? ["ai", "aiWeekly", "aiChat"] : []), ...(d.features.wearables ? ["wearables"] : []), ...(d.features.shop ? ["shopTaps"] : []), "feedback", "files", ...(d.features.counts ? ["counts"] : []), ...(d.features.usage ? ["usage"] : []), ...(d.features.cloudBackup ? ["cloud"] : [])];

export function privacyPage(ctx, c) {
  const { d } = ctx, F = d.privacy.copy;
  const h2 = (id, text, src = LABEL) => `<h2 id="${id}">${c.t(text, src)}</h2>`;
  const p = (text, src) => `<p>${c.t(text, src)}</p>`;
  const flow = (id) => `<li><h3>${c.t(F.names[id], `${FLOWS}.names.${id}`)}</h3><p>${c.t(F.lines[id], `${FLOWS}.lines.${id}`)}</p></li>`;
  return page(ctx, c, { path: "/privacy/", title: PRIVACY_TITLE, description: PRIVACY_DESCRIPTION, body: read(c, {
    tone: "sky", title: "Privacy in plain words", lead: VOW.line,
    items: [["lives", "Where your log lives"], ["leave", "What can leave your device"], ["others", "Other connections"], ["delete", "Deleting it"], ["site", "This website"], ["policy", "The full policies"]],
    body: `<section aria-labelledby="lives">
${h2("lives", "Where your log lives")}
<p class="open">${c.t(...VOW.fact(d))}</p>
${p("That also means we can't get it back for you. Save an encrypted backup now and then, and keep the file and its passphrase somewhere safe.", "src/lib/feedback.js helpItems (Where does my data live?); src/lib/backup.js")}
${p(F.backupLocked, `${FLOWS}.details.backupLocked`)}
${p(VOW.trackers[0], VOW.trackers[1])}
</section>
<section aria-labelledby="leave">
${h2("leave", "What can leave your device")}
<p class="open">${c.t(...VOW.choose)}</p>
${p("This is the app's own list, from You → Privacy & your data. Each one happens only if you turn it on, connect it, or send or save it yourself.", "src/lib/privacyFlows.js flowRows; src/lib/features.js (every opt-in starts off); src/components/PrivacyFlows.jsx; src/lib/youMenu.js (the page name)")}
<ul class="rows flows">
${flowsShown(d).map(flow).join("\n")}
</ul>
</section>
<section aria-labelledby="others">
${h2("others", "Other connections")}
${p(F.other.server, `${FLOWS}.other.server`)}
${d.features.signin ? p(F.other[d.features.marketing ? "signinNews" : "signin"], `${FLOWS}.other.signin; backend/src/modules/accounts/index.js`) : ""}
${p(d.privacy.whoKnows, "src/lib/purchase.js STORE_LINES.whoKnows")}
${p(`If you join an organization: ${d.privacy.org.privacy.charAt(0).toLowerCase()}${d.privacy.org.privacy.slice(1)}`, "src/lib/org.js ORG_COPY.privacy; backend/src/modules/orgs/stats.js")}
</section>
<section aria-labelledby="delete">
${h2("delete", "Deleting it")}
<p>${c.h("<strong>In the app, at any time:</strong> You → Privacy &amp; your data → Delete everything.", "src/components/DataControls.jsx (Delete everything); src/lib/youMenu.js (the page names); src/lib/disclosures.js ACCOUNT_DELETE_LINE, wipeConfirm; e2e/store-checks.spec.mjs")}</p>
<p class="more"><a href="/delete-account/">${c.t("What is deleted and kept", "site/pages/delete.mjs (the page's sections)")}</a></p>
</section>
<section aria-labelledby="site">
${h2("site", "This website")}
${p("These pages set no cookies and load nothing from other sites. Like any website, our host receives the usual request details, such as your IP address.", "site/pages/layout.mjs CSP; src/lib/site.test.mjs; e2e/site.spec.mjs; render.yaml (a Render static site); public/legal/privacy.html (This website)")}
${p("Source links in the Library open other organizations' websites, which have their own privacy rules.", "site/pages/parts.mjs sourceItem (the only links that leave the site, beside the store pages); site/pages/layout.mjs head (referrer policy no-referrer)")}
</section>
<section class="pv" aria-labelledby="policy">
${h2("policy", "The full policies")}
${p("This page is a short version. The policies say it in full.", "public/legal/privacy.html; public/legal/health-data.html")}
<p class="more"><a href="/legal/privacy.html">${c.t("Read the Privacy Policy", "public/legal/privacy.html")}</a></p>
<p class="more"><a href="/legal/health-data.html">${c.t("Read the Consumer Health Data Privacy Policy", "public/legal/health-data.html")}</a></p>
</section>` }) });
}

/* ---- how we source our health content ---- */
export const SOURCES_TITLE = "How we source our health content · Solia Health";
export const SOURCES_DESCRIPTION = { text: "Where the Library's health information comes from, what the evidence labels mean, and what has not been checked yet.", source: "src/lib/library/topics.js (sources and labels); docs/CLINICIAN-REVIEW.md" };
const TOPICS = "src/lib/library/topics.js (the sources on every topic)";
const REVIEW = "docs/CLINICIAN-REVIEW.md (Library)";
/* The labels the topics really use, with what each one stands for. A label that appears in the data without a line here stops the build. */
export const LABEL_MEANS = {
  "Good evidence": "The sources give it strong support.",
  "Some evidence": "Studies or reviews point to a benefit, with limits.",
  "Limited evidence": "Studies are few, small or weak.",
  "Usual first treatment": "The sources describe it as a usual first step.",
  "Ask a clinician": "Something to decide with a clinician.",
  "Not rated yet": "Our sources mention it, and we have not given it an evidence label.",
};
const ORDER = ["Good evidence", "Some evidence", "Limited evidence", "Usual first treatment", "Ask a clinician", "Not rated yet"];

export function sourcesPage(ctx, c) {
  const { d } = ctx, L = d.library;
  const tones = new Map(L.topics.flatMap((t) => t.helps.map((h) => [h.label, h.tone])));
  for (const label of tones.keys()) if (!LABEL_MEANS[label]) throw new Error(`[solia] the Library uses the label "${label}": explain it in site/pages/plain.mjs LABEL_MEANS`);
  const h2 = (id, text) => `<h2 id="${id}">${c.t(text, LABEL)}</h2>`;
  const months = [...new Set(L.topics.map((t) => t.checked))];
  const step = (title, line) => `<li><h3>${c.t(title, TOPICS)}</h3><p>${c.t(line, TOPICS)}</p></li>`;
  return page(ctx, c, { path: "/sources/", title: SOURCES_TITLE, description: SOURCES_DESCRIPTION, body: read(c, {
    tone: "peach", title: "How we source our health content", lead: ["Each Library topic ends with its sources and the month they were checked.", "src/lib/library/topics.js (sources and checked on every topic); src/components/Library.jsx; src/lib/library.test.mjs"],
    items: [["order", "Where we look, in order"], ["labels", "What the labels mean"], ["review", "What is not done yet"], ["credit", "How we credit sources"]],
    body: `<section aria-labelledby="order">
${h2("order", "Where we look, in order")}
<ol class="steps">
${step("ACOG and UK public sector health information", "The American College of Obstetricians and Gynecologists, and public sector health information from the United Kingdom.")}
${step("Systematic reviews", "Papers that gather and weigh the studies on one question. Some topics also name a guideline or a single study.")}
${step("US government health sources", "Such as the Office on Women's Health, the National Institutes of Health and MedlinePlus.")}
${step("Academic medical centers", "Hospitals and clinics that are part of a university.")}
</ol>
</section>
<section aria-labelledby="labels">
${h2("labels", "What the labels mean")}
<p>${c.t("Each thing under \"What can help\" has a label. The labels are Solia Health's own reading of the sources.", `${REVIEW}: the labels are Solia Health's own reading; src/lib/library.js LIBRARY_COPY.helpsEye`)}</p>
<ul class="helps labels">
${ORDER.filter((x) => tones.has(x)).map((x) => `<li><h3 class="ev ev-${tones.get(x)}">${c.t(x, "src/lib/library/topics.js helps[].label")}</h3><p>${c.t(LABEL_MEANS[x], "src/lib/library/topics.js (how the topics use this label); docs/CLINICIAN-REVIEW.md (Library)")}</p></li>`).join("\n")}
</ul>
</section>
<section aria-labelledby="review">
${h2("review", "What is not done yet")}
<p class="open">${c.t("The Library topics and their labels are awaiting clinician review. No clinician has signed them off yet.", `${REVIEW}: every topic is "Awaiting clinician sign-off"`)}</p>
<p>${c.t("Some research papers were read as published summaries, not in full.", `${REVIEW}: "Read as a summary only"`)}</p>
<p>${c.t(`The sources were last checked in ${months.join(" and ")}.`, "src/lib/library/topics.js checked")}</p>
<p>${c.t("General information, not medical advice. For anything medical, talk with your clinician.", `src/lib/library.js LIBRARY_COPY.foot; ${UI} splash.guidanceNeverADiagnosisFor`)}</p>
</section>
<section class="src" aria-labelledby="credit">
${h2("credit", "How we credit sources")}
<p>${c.t("Naming a source does not mean it endorses Solia Health.", "src/lib/library.js LIBRARY_COPY.foot")}</p>
<p>${c.t(L.ogl.credit, "src/lib/pregWeeks.js WEEK_COPY.sizeCredit")} <a href="${L.ogl.url}" rel="noopener noreferrer">${c.t(L.ogl.name, "src/lib/pregWeeks.js WEEK_COPY.sizeLicence, OGL_URL")}</a></p>
<p class="more"><a href="/library/">${c.t("See the whole Library", LABEL)}</a></p>
</section>` }) });
}

/* ---- pricing ---- */
export const PRICING_TITLE = "Pricing · Solia Health";
export const PRICING_DESCRIPTION = { text: "A free week, then an optional Pro subscription through the App Store or Google Play.", source: "src/lib/trial.js TRIAL_DAYS; src/lib/pricing.js PRO_PRODUCTS; src/lib/plans.js" };
export function pricingPage(ctx, c) {
  const { d } = ctx;
  return page(ctx, c, { path: "/pricing/", title: PRICING_TITLE, description: PRICING_DESCRIPTION, body: `<section id="pricing" aria-labelledby="pricing-h">
${band("iris", `<h1 id="pricing-h">${c.t("Pricing", LABEL)}</h1>
<p class="lead">${c.t(d.pricing.webOnly, "src/lib/plans.js PLANS_COPY.webOnly")}</p>`, { cls: "head", wrap: "bhead" })}
${band("plain", plans(ctx, c, { h: "h2", full: true }))}
</section>
${band("sky", `<h2 id="after-h">${c.t("After the free week", LABEL)}</h2>
<div class="after">
<p>${c.t(d.pricing.freeKeeps, "src/components/ProSheet.jsx FREE_KEEPS_TRIAL; src/lib/trial.js canLog")}</p>
<p>${c.t("If you subscribe during your free week, the yearly plan's 7 free days start when you subscribe, and the monthly plan is charged from that day.", "src/lib/plans.js freeWeekLine; src/lib/pricing.js PRO_PRODUCTS (the yearly plan's 7 free days)")}</p>
<p>${c.t(d.pricing.keep, "src/lib/pricing.js KEEP_LINE; src/lib/trial.js")}</p>
<p class="more"><a href="/support/">${c.t("How to cancel, for each store", "site/pages/support.mjs (the Support page: Cancel a subscription); src/lib/pricing.js CANCEL_LINES")}</a></p>
${storeButtons(ctx, c)}
</div>`, { label: "after-h", wrap: "sec" })}` });
}

/* ---- questions ---- */
export const QUESTIONS_TITLE = "Questions · Solia Health";
export const QUESTIONS_DESCRIPTION = { text: "What Solia Health is, what it tracks, how your data is kept private, what it costs and where the health information comes from.", source: "site/pages/plain.mjs questionsPage (what the page holds)" };
export function questionsPage(ctx, c) {
  const { d } = ctx, F = d.features, P = d.pricing, { appStore, playStore } = d.links;
  const six = Object.fromEntries(sixQuestions(ctx).map((q) => [q.id, q]));
  const H = "src/lib/feedback.js helpItems", REPORT = "src/lib/providerReport.js";
  const [yearly, monthly] = P.tiles;
  const account = !d.account.required ? "<strong>No.</strong> You can sign in if you like, or carry on without an account."
    : d.account.guest ? `<strong>Not to start.</strong> You can try Solia Health as a guest for ${keep(d.account.guest)}. After that, the app asks you to create a free account by signing in.`
      : "<strong>Yes.</strong> The app asks you to create a free account by signing in.";
  const groups = [
    ["about", "About Solia Health", [six["q-what"],
      { id: "q-who", q: "Who is it for?", src: "src/lib/onboarding.js STAGE_CARDS", body: [
        ["<strong>People in any of five life stages:</strong> tracking a cycle, trying to conceive, pregnancy, perimenopause or menopause. You pick your stage when you start, and the app is set up around it.", "src/lib/onboarding.js STAGE_CARDS, primaryStage, stageSummary; src/screens/RegisterScreen.jsx"],
        ["There is also an optional PCOS module for the cycle, trying to conceive and perimenopause stages.", "src/lib/onboarding.js PCOS_STAGES; src/lib/modules.js (the pcos module)"]] },
      six["q-different"],
      { id: "q-track", q: "What can I track?", src: LABEL, body: [
        ["<strong>In every stage:</strong> symptoms, mood, sleep, movement, medicines and notes.", "src/lib/routes.js LOG_ITEMS, logItemsFor; src/App.jsx (logItems: only Period, PCOS signals and Kicks depend on the stage)"],
        ["<strong>Depending on your stage:</strong> periods and flow, ovulation tests, cervical mucus, basal temperature, baby kick counts, hot flashes, night sweats, and any bleeding after menopause.", `src/lib/routes.js LOG_ITEMS (Period, Kicks); src/lib/fertility.js (cervical mucus, ovulation tests, basal temperature); src/components/KickCounter.jsx; src/lib/constants.js SYM; ${UI} cal.loggedDaysAndAnyBleeding`]] },
      { id: "q-accurate", q: "How accurate are the predictions?", src: LABEL, body: [
        ["<strong>They are estimates, and they can be wrong.</strong> Solia Health works them out from the periods you log, and they get steadier after two or three cycles. If your cycles vary, the predicted range gets wider. Never rely on them to prevent pregnancy.", "src/lib/engine.js predict (the median of up to six logged cycles, with a range as wide as they vary); src/lib/guide.js VIEW_HINTS.cycles; src/lib/learn.js LEARN fertile; public/legal/medical-disclaimer.html (\"Not for birth control\")"]] },
      six["q-medical"], six["q-contraception"],
      { id: "q-stage", q: "What if my life stage changes?", src: "src/lib/onboarding.js primaryStage", body: [
        ["<strong>Change it in the app at any time.</strong> Everything you've logged is kept. Solia Health follows one stage at a time, so what you see fits where you are now.", `${UI} you.cyraIsShapedAroundOne; src/lib/onboarding.js primaryStage, STEP_COPY.stage; src/screens/YouScreen.jsx (the stage card's Change control)`]] },
      { id: "q-device", q: "Do I need a watch or ring?", src: "src/lib/devices.js DEVICE_COPY", body: [
        ["<strong>No.</strong> Solia Health works fully without a device. If you have a watch or ring, connecting it can add your sleep, resting heart rate, heart rate variability and nightly temperature. A glucose sensor can add your blood glucose. You can disconnect at any time.", "src/lib/devices.js DEVICE_COPY.lead; src/lib/features.js (wearables, deviceSync)"]] },
      { id: "q-when", q: "When can I get it?", src: LABEL, body: [
        [`${appStore ? "The iPhone app is on the App Store now." : "The iPhone app is coming soon to the App Store."} ${playStore ? "The Android app is on Google Play now." : "The Android app is coming soon to Google Play."}${appStore || playStore ? "" : " We don't have a date to share yet."}`, "src/lib/links.js APP_STORE_URL / PLAY_STORE_URL (VITE_APP_STORE_URL, VITE_PLAY_STORE_URL at build time)"]] }]],
    ["data", "Your privacy and data", [six["q-data"],
      { id: "q-sell", q: "Do you sell my data or show ads?", src: LABEL, body: [
        ["<strong>No.</strong> We don't sell your data, and the app has no ad networks and no trackers.", "public/legal/privacy.html section 6 (What we never do); package.json (no advertising or analytics dependency); docs/MONETIZATION.md sections 6 and 7; e2e/privacy.spec.mjs"],
        ...(F.shop ? [["The app does have a Shop with products people often use at each stage. Your stage and what you log are never sent to the shops.", "src/lib/shop.js SHOP_COPY.lead, SHOP_COPY.privacy; public/legal/privacy.html section 5"]] : [])] },
      { id: "q-leaves", q: "What can leave my device?", src: `${FLOWS}.label`, body: [
        [`<strong>${keep(VOW.choose[0])}</strong> Here is what you can choose to send:`, VOW.choose[1]],
        F.ai && ["<strong>AI, part of Pro:</strong> the questions you type and, for some features, a summary of your log with no dates, notes or name. You see the summary before it is sent. It goes through our server to Anthropic, which keeps it for a limited time.", `${FLOWS}.lines.ai, lines.aiWeekly, lines.aiChat; src/lib/aiSummary.js; src/components/ProSheet.jsx PRO_EVIDENCE, PRO_AI; backend/src/modules/ai/index.js`],
        F.wearables && ["<strong>Some devices:</strong> readings from Oura, Fitbit, Garmin or Whoop pass through our server to reach your phone. Terra, the service that connects Fitbit, Garmin and Whoop, keeps its own copy. Readings from Apple Health or Health Connect are never sent to a server.", `${FLOWS}.lines.wearables; src/lib/devices.js; ${H} (How do I connect a watch or ring?)`],
        ["<strong>Files and feedback:</strong> backups and reports go only where you send them. Feedback reaches us only when you press Send.", `${FLOWS}.lines.files, lines.feedback`],
        ["A few things that aren't about your health are sent too, such as your sign-in details.", `${FLOWS}.other.signin, other.server; src/lib/purchase.js STORE_LINES.whoKnows; public/legal/privacy.html section 3`],
        ["See the full list", "site/pages/plain.mjs privacyPage", "/privacy/"]] },
      { id: "q-account", q: "Do I need an account?", src: "src/lib/signin.js", body: [
        [account, "src/lib/signin.js signinMode, REQUIRE_SIGNIN; src/lib/guest.js GUEST_HOURS, guestSpan; render.yaml (VITE_REQUIRE_SIGNIN, VITE_GUEST_HOURS)"],
        ["Your account keeps how you signed in, your email, and your name if it was shared. It never holds your health log.", `${FLOWS}.other.signin; backend/src/modules/accounts/index.js`]] },
      { id: "q-phone", q: "What if I lose or change my phone?", src: "src/lib/backup.js", body: [
        ["<strong>Your log moves with a backup file.</strong> Make one in You → Privacy &amp; your data, lock it with a passphrase you choose, and keep it somewhere other than your phone. Open it with the same passphrase on your new phone to bring your log back.", "src/components/DataControls.jsx (Encrypted backup, Restore from an encrypted backup); src/lib/backup.js encryptBackup, decryptBackup; src/lib/youMenu.js (the page name)"],
        ["Without a backup, we can't recover your log. Signing in on a new phone doesn't bring it back, and we can't reset your passphrase.", `${H} (Where does my data live?); src/components/DataControls.jsx; src/lib/features.js (cloudBackup is off)`]] },
      { id: "q-delete", q: "How do I delete everything?", src: "src/lib/disclosures.js; src/lib/signin.js", body: [
        ["<strong>In the app, at any time:</strong> You → Privacy &amp; your data → Delete everything. This clears your log from your device and deletes your Solia Health account if you made one. It can't be undone, and it doesn't cancel a Pro subscription.", "src/components/DataControls.jsx (Delete everything); src/lib/youMenu.js (the page names); src/lib/disclosures.js ACCOUNT_DELETE_LINE, wipeConfirm; src/lib/signin.js SIGNIN_COPY.deleteBody; e2e/store-checks.spec.mjs"],
        ["What is deleted and kept", "site/pages/delete.mjs (the page's sections)", "/delete-account/"]] },
      { id: "q-tracking", q: "Does this website track me?", src: "site/pages/layout.mjs CSP; src/lib/site.test.mjs", body: [
        ["<strong>No.</strong> These pages set no cookies and load nothing from other sites. Like any website, our host receives the usual request details, such as your IP address.", "site/pages/layout.mjs CSP (the browser refuses anything from another origin); src/lib/site.test.mjs and e2e/site.spec.mjs (fail on another origin, a cookie or stored data); render.yaml (the site is a Render static site); public/legal/privacy.html (\"Every connection to our server\")"]] }]],
    ["plans", "Plans and price", [six["q-free"],
      { id: "q-cost", q: "What does Pro cost?", src: "src/lib/pricing.js PRO_PRODUCTS", body: [
        [`<strong>${keep(yearly.price)} or ${keep(monthly.price)}.</strong> The yearly plan starts with ${yearly.trialDays} free days. Each plan renews until you cancel.`, "src/lib/pricing.js PRO_PRODUCTS, planLines; src/lib/plans.js webTiles"],
        ["These are US prices. The App Store and Google Play set the final price, and it can differ by country.", "src/lib/pricing.js (header: on a phone only the store's price is shown, and the web names the US reference price); docs/STORE-SETUP.md"]] },
      { id: "q-adds", q: "What does Pro add?", src: "src/components/ProSheet.jsx proAddsFor", body: [
        [`<strong>Pro lets you keep logging after the free week.</strong> It also adds deeper patterns from your log and a more detailed doctor report, in every stage except pregnancy.${F.ai ? " AI features, such as answers that cite their sources, start with your first payment." : ""}`, "src/components/ProSheet.jsx proAddsFor, PRO_LOG, PRO_INSIGHTS, PRO_REPORT, PRO_EVIDENCE, AI_PAID_ONLY; src/lib/plan.js PRO_PLAN, AI_FEATURES; src/lib/routes.js PREG_VIEWS (no Patterns or Report in pregnancy)"],
        ["See everything Pro adds", "site/pages/plain.mjs pricingPage", "/pricing/"]] },
      { id: "q-week", q: "What happens after the free week?", src: `${H} (How does the free week work?)`, body: [
        ["<strong>You aren't charged, and nothing is deleted.</strong> The free week simply ends. To add new entries, subscribe to Pro whenever you like. Until then you can still open, export or delete what you logged.", "src/lib/trial.js (the week is counted on the device; no purchase is involved), canLog, TRIAL_COPY.sheetBody"]] },
      { id: "q-cancel", q: "How do I cancel?", src: `${H} (How do I cancel Pro?)`, body: [
        ["<strong>In the App Store or Google Play,</strong> wherever you subscribed. Solia Health can't cancel Pro for you, and deleting the app doesn't cancel it either.", `${H} (How do I cancel Pro?); src/lib/pricing.js CANCEL_LINES`],
        ["Steps for each store", "site/pages/support.mjs (the Support page: Cancel a subscription); src/lib/pricing.js CANCEL_LINES", "/support/"]] },
      { id: "q-keep", q: "What happens to my log if Pro ends?", src: "src/lib/pricing.js KEEP_LINE", body: [
        [`<strong>It stays yours.</strong> ${keep(P.keep)} You need Pro again only to add new entries.`, "src/lib/pricing.js KEEP_LINE; src/lib/trial.js canLog"]] },
      { id: "q-shop", q: "Does Solia Health earn from the Shop?", src: "src/lib/shop.js AFFILIATE_LINE", body: [
        [`<strong>It can.</strong> ${keep(AFFILIATE(d)[0])} That never changes what we show you. A product in the Shop is not medical advice or an endorsement of it as a treatment.`, `${AFFILIATE(d)[1]}; src/lib/shop.js SHOP_COPY.notAdvice`]] }]],
    ["library", "Health information", [
      { id: "q-sources", q: "Where does the health information come from?", src: TOPICS, body: [
        ["<strong>From published medical sources.</strong> We look first to the American College of Obstetricians and Gynecologists and UK public sector health information, then to reviews of studies, US government health sources and academic medical centers. Every Library topic lists its sources and the month they were checked.", `${TOPICS}; src/components/Library.jsx; src/lib/library.test.mjs`],
        ["How we source our health content", "site/pages/plain.mjs sourcesPage", "/sources/"]] },
      { id: "q-reviewed", q: "Has a clinician checked the Library?", src: REVIEW, body: [
        ["<strong>Not yet.</strong> The topics are awaiting clinician review, and no clinician has signed them off. Please treat them as general information, and talk with your clinician about anything medical.", `${REVIEW}: every topic is "Awaiting clinician sign-off"; src/lib/library.js LIBRARY_COPY.foot`]] },
      { id: "q-doctor", q: "Can I share my log with my doctor?", src: REPORT, body: [
        ["<strong>Yes, with a visit report.</strong> The app turns your log into a PDF on your device, and you choose who gets it. Reports covering 1 or 3 months are always free. Pro adds longer reports with more detail.", `${REPORT} FREE_RANGES, REPORT_COPY.free; src/lib/pdf.js; src/lib/plan.js PRO_PLAN.detailedReport; src/lib/trial.js (exports stay open after the free week)`],
        ["The pregnancy stage doesn't have a visit report.", "src/lib/routes.js PREG_VIEWS (no Report in pregnancy)"]] },
      { id: "q-urgent", q: "What if something feels urgent?", src: "public/legal/medical-disclaimer.html", body: [
        ["<strong>Get help right away.</strong> Call your local emergency number (911 in the United States). If you are thinking about harming yourself, in the United States call or text 988. Solia Health does not watch over you and can't call for help.", "public/legal/medical-disclaimer.html (the emergency notice; What Solia Health does not do); public/legal/terms.html; site/pages/support.mjs"]] }]],
  ];
  return page(ctx, c, { path: "/questions/", title: QUESTIONS_TITLE, description: QUESTIONS_DESCRIPTION, body: `${band("iris", `<h1>${c.t("Questions", LABEL)}</h1>`, { cls: "head", wrap: "bhead" })}
${groups.map(([id, title, list], i) => band(["plain", "sky", "plain", "rose"][i], `<h2 id="${id}">${c.t(title, LABEL)}</h2>
<div class="qs">
${list.map((q) => question(ctx, c, q)).join("\n")}
</div>${i === groups.length - 1 ? `
<p class="more"><a href="/support/">${c.t("Get help from Support", LABEL)}</a></p>` : ""}`, { label: id, wrap: "bsec", cls: "short" })).join("\n")}` });
}
