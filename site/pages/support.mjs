/* /support/ — the App Store "Support URL" (docs/plans/website.md Task 3): how to get help, how to cancel on each store,
   how to restore purchases. The answers are the app's own Help answers (src/lib/feedback.js helpItems) wherever it has one. */
import { LABEL, esc } from "./copy.mjs";
import { head, header, footer, hrefFor } from "./layout.mjs";
import { headSeo } from "../build/seo.mjs";

const HELP = "src/lib/feedback.js helpItems";
export const SUPPORT_TITLE = "Support · Solia Health";
export const SUPPORT_DESCRIPTION = { text: "Get help with Solia Health, cancel a subscription or restore purchases.", source: "site/pages/support.mjs (what the page holds)" };

export function supportPage(ctx, c) {
  const { d } = ctx;
  const mail = d.links.supportEmail;
  const del = hrefFor(ctx, "delete-account", "/?site=1#q-delete");
  const p = (html, src) => `<p>${c.h(html, src)}</p>`;
  return `${head(ctx, c, { title: SUPPORT_TITLE, description: SUPPORT_DESCRIPTION, extra: headSeo(ctx, c, { path: "/support/", title: SUPPORT_TITLE, description: SUPPORT_DESCRIPTION.text }) })}
<body>
${header(ctx, c)}
<main id="content">
<article class="doc">
<div class="wrap narrow">
<h1>${c.t("Support", LABEL)}</h1>
<p class="lead">${c.t("Help, cancelling and restoring purchases.", SUPPORT_DESCRIPTION.source)}</p>

<h2 id="help">${c.t("Get help", LABEL)}</h2>
${mail
    ? p(`<strong>Write to us.</strong> Send your question to <a href="${d.links.supportHref}">${esc(mail)}</a>.`, "src/lib/feedback.js SUPPORT_EMAIL (VITE_SUPPORT_EMAIL at build time), supportHref")
    : p("<strong>In the app.</strong> Open You → Help &amp; about.", "src/lib/youMenu.js (the page name); src/components/Feedback.jsx (HelpCard); src/lib/feedback.js helpItems")}
<div class="note">
${p("<strong>In an emergency,</strong> call your local emergency number (911 in the United States). If you are thinking about harming yourself, in the United States call or text 988.", "public/legal/medical-disclaimer.html (the emergency notice); public/legal/terms.html")}
</div>

<h2 id="cancel">${c.t("Cancel a subscription", LABEL)}</h2>
${p(esc(d.help.cancel.a[0].replace(/ Cancel it in that store's subscription settings: Solia Health can't cancel it for you\.$/, "")), `${HELP} (${d.help.cancel.q})`)}
${p(`<strong>On iPhone.</strong> ${esc(d.pricing.cancel["app-store"])}`, "src/lib/pricing.js CANCEL_LINES.app-store")}
${p(`<strong>On Android.</strong> ${esc(d.pricing.cancel.play)}`, "src/lib/pricing.js CANCEL_LINES.play")}
${p(`<strong>Your log stays yours.</strong> ${esc(d.pricing.keep)}`, "src/lib/pricing.js KEEP_LINE; src/lib/trial.js")}

<h2 id="restore">${c.t("Restore purchases", "src/locales/en-ui.js pro.restorePurchases")}</h2>
${p("Open You → Plan &amp; account and tap Restore purchases. Use the Apple or Google account you subscribed with.", "src/lib/purchase.js restorePurchases; src/screens/YouScreen.jsx; docs/STORE-SETUP.md section 5a; e2e/store-checks.spec.mjs")}

<p class="more"><a href="${del}">${c.t("Delete your account and data", LABEL)}</a></p>
</div>
</article>
</main>
${footer(ctx, c)}
</body>
</html>
`;
}
