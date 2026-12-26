/* The site's four pages about Solia Health itself (owner, 2026-12-24): privacy in plain words, how the health content is
   sourced, pricing, and every question. Prices, plan lines and privacy lines are the app's own strings. */
import { LABEL } from "./copy.mjs";
import { band, page } from "./layout.mjs";
import { UI, VOW, contents, keep, plans, question, sixQuestions, storeButtons } from "./parts.mjs";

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
export const QUESTIONS_DESCRIPTION = { text: "Short answers about Solia Health: medical questions, your data, plans and the Library.", source: "site/pages/plain.mjs (what the page holds)" };
export function questionsPage(ctx, c) {
  const { d } = ctx;
  const six = Object.fromEntries(sixQuestions(ctx).map((q) => [q.id, q]));
  const H = "src/lib/feedback.js helpItems";
  const groups = [
    ["about", "About Solia Health", [six["q-medical"], six["q-contraception"],
      { id: "q-stage", q: "Can I follow more than one life stage?", src: "src/lib/onboarding.js primaryStage", body: [[keep(d.app.oneStage), `${UI} you.cyraIsShapedAroundOne; src/lib/onboarding.js primaryStage`]] },
      { id: "q-device", q: "Do I need a watch or ring?", src: "src/lib/devices.js DEVICE_COPY", body: [[`<strong>No.</strong> ${keep(d.devices.lead)}`, "src/lib/devices.js DEVICE_COPY.lead"]] }]],
    ["data", "Your data", [six["q-data"], six["q-delete"], six["q-tracking"],
      { id: "q-leaves", q: "What can leave my device?", src: `${FLOWS}.label`, body: [[keep(VOW.choose[0]), VOW.choose[1]], ["Privacy in plain words", "site/pages/plain.mjs privacyPage", "/privacy/"]] }]],
    ["plans", "Plans", [
      { id: "q-week", q: "What happens after the free week?", src: `${H} (How does the free week work?)`, body: [[keep(d.pricing.freeKeeps), "src/components/ProSheet.jsx FREE_KEEPS_TRIAL; src/lib/trial.js canLog"]] },
      six["q-cancel"],
      { id: "q-keep", q: "What happens to my log if Pro ends?", src: "src/lib/pricing.js KEEP_LINE", body: [[keep(d.pricing.keep), "src/lib/pricing.js KEEP_LINE; src/lib/trial.js"]] },
      { id: "q-shop", q: "Does Solia Health earn from the Shop?", src: "src/lib/shop.js AFFILIATE_LINE", body: [[`It can. ${keep(`${d.shop.affiliateCount > 0 ? "Some product links are affiliate links" : "Some product links may be affiliate links"}: Solia Health may earn a commission.`)} ${keep(d.shop.notAdvice)}`, "src/lib/shop.js SHOP_COPY.affiliate, AFFILIATE_LINE, SHOP_COPY.notAdvice; src/config/affiliates.json; public/legal/privacy.html section 5"]] }]],
    ["library", "The Library", [
      { id: "q-reviewed", q: "Has a clinician checked the Library?", src: "docs/CLINICIAN-REVIEW.md (Library)", body: [["<strong>Not yet.</strong> The topics are awaiting clinician review. Each one ends with its sources.", "docs/CLINICIAN-REVIEW.md (every topic: \"Awaiting clinician sign-off\"); src/lib/library/topics.js (sources)"], ["How we source our health content", "site/pages/plain.mjs sourcesPage", "/sources/"]] },
      { id: "q-urgent", q: "What if something feels urgent?", src: "public/legal/medical-disclaimer.html", body: [["Call your local emergency number (911 in the United States). If you are thinking about harming yourself, in the United States call or text 988.", "public/legal/medical-disclaimer.html (the emergency notice); public/legal/terms.html; site/pages/support.mjs"]] }]],
  ];
  return page(ctx, c, { path: "/questions/", title: QUESTIONS_TITLE, description: QUESTIONS_DESCRIPTION, body: `${band("iris", `<h1>${c.t("Questions", LABEL)}</h1>`, { cls: "head", wrap: "bhead" })}
${groups.map(([id, title, list], i) => band(["plain", "sky", "plain", "rose"][i], `<h2 id="${id}">${c.t(title, LABEL)}</h2>
<div class="qs">
${list.map((q) => question(ctx, c, q)).join("\n")}
</div>${i === groups.length - 1 ? `
<p class="more"><a href="/support/">${c.t("Get help from Support", LABEL)}</a></p>` : ""}`, { label: id, wrap: "bsec", cls: "short" })).join("\n")}` });
}
