/* /accessibility/ — the website's accessibility statement (owner request 2026-12-01: "don't forget ADA compliance").
   It names the standard the site is built and tested against and says only what is really tested, by which file. No
   "ADA compliant", "fully accessible" or certification claim: a unit test scans every page for those words. */
import { LABEL, esc } from "./copy.mjs";
import { head, header, footer, hrefFor } from "./layout.mjs";
import { headSeo } from "../build/seo.mjs";

export const ACCESSIBILITY_TITLE = "Accessibility · Solia Health";
export const ACCESSIBILITY_DESCRIPTION = { text: "How the Solia Health website is built and tested for accessibility, and how to report a barrier.", source: "site/pages/accessibility.mjs (what the page holds)" };
/** The day this statement was last checked against the tests it names. Change it when the statement changes. */
export const ACCESSIBILITY_REVIEWED = "1 December 2026";

const AXE = "e2e/site-axe.spec.mjs";
const WCAG = "e2e/site-wcag.spec.mjs";

export function accessibilityPage(ctx, c) {
  const { d } = ctx;
  const mail = d.links.supportEmail;
  const support = hrefFor(ctx, "support", "/?site=1#q-cancel");
  const p = (html, src) => `<p>${c.h(html, src)}</p>`;
  const li = (html, src) => `<li>${c.h(html, src)}</li>`;
  return `${head(ctx, c, { title: ACCESSIBILITY_TITLE, description: ACCESSIBILITY_DESCRIPTION, extra: headSeo(ctx, c, { path: "/accessibility/", title: ACCESSIBILITY_TITLE, description: ACCESSIBILITY_DESCRIPTION.text }) })}
<body>
${header(ctx, c)}
<main id="content">
<article class="doc">
<div class="wrap narrow">
<h1>${c.t("Accessibility", LABEL)}</h1>
<p class="lead">${c.t("This website is built and tested to meet WCAG 2.1 Level AA.", `${AXE} (wcag2a, wcag2aa, wcag21a, wcag21aa); ${WCAG}`)}</p>

<h2 id="tested">${c.t("How we test it", LABEL)}</h2>
<ul class="bul">
${li("Automated axe-core audits of every page, in light and dark mode, at phone and desktop widths.", `${AXE}; e2e/lib/site.mjs (SITE_PAGES, WIDTHS 390 and 1280, SCHEMES light and dark)`)}
${li("Text contrast measured against the colours really behind each line.", `e2e/lib/contrast.mjs; ${AXE}`)}
${li("Keyboard only: every link and question in order, with a visible focus outline and a working skip link.", WCAG)}
${li("Pages at 320 pixels wide, text at twice its size and wider text spacing, with nothing cut off.", WCAG)}
${li("High-contrast (forced colours) mode and reduced motion.", WCAG)}
${li("Touch targets of at least 44 pixels, one main heading per page and text for every picture.", `${WCAG}; e2e/site.spec.mjs`)}
</ul>
${p("These checks are part of the site's automated tests.", `${AXE}; ${WCAG}; package.json (e2e, e2e:axe)`)}

<h2 id="limits">${c.t("Known limitations", LABEL)}</h2>
<ul class="bul">
${li("The site has not yet been reviewed by people who use screen readers or other assistive technology.", "docs/WEBSITE-COMPLIANCE.md (accessibility: what was not done)")}
${li("The app screenshots are pictures. Each has a text description.", "site/img/shots.json (alt text for every screenshot); src/lib/site.test.mjs")}
</ul>

<h2 id="report">${c.t("Report a barrier", LABEL)}</h2>
${mail
    ? p(`<strong>By email.</strong> Write to <a href="mailto:${esc(mail)}?subject=${encodeURIComponent("Accessibility")}">${esc(mail)}</a> to report a barrier or to ask for anything on this site in another way.`, "src/lib/feedback.js SUPPORT_EMAIL (VITE_SUPPORT_EMAIL at build time)")
    : p("<strong>In the app.</strong> Open You → Help &amp; about. An email address for reports has not been set up yet.", "src/lib/youMenu.js (the page name); src/components/Feedback.jsx (HelpCard); src/lib/feedback.js SUPPORT_EMAIL (VITE_SUPPORT_EMAIL is not set in this build)")}
${p(`Last reviewed ${esc(ACCESSIBILITY_REVIEWED)}.`, "site/pages/accessibility.mjs ACCESSIBILITY_REVIEWED")}
<p class="more"><a href="${support}">${c.t("Get help on the Support page", LABEL)}</a></p>
</div>
</article>
</main>
${footer(ctx, c)}
</body>
</html>
`;
}
