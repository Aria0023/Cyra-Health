/* /delete-account/ — the web page Google Play asks for (docs/plans/website.md Task 3): how to delete the account and the
   data from inside the app, what is deleted on the device and on the server and how fast, what is kept and why, and how
   to ask without the app. Read from the backend, not from memory:
     backend/src/modules/accounts/index.js   DELETE /api/accounts/me: every session, the account row, the delete hooks, the AI use counts
     backend/src/modules/feedback/index.js   feedback linked to the account goes with it; other feedback is kept 365 days
     backend/src/modules/subscriptions/index.js  the account number is dropped from a free Pro grant; the grant row stays
     backend/src/modules/shop/index.js (taps, 400 days), ai/spend.js (400 days), orgs/index.js (join totals): totals that name no one */
import { LABEL, esc } from "./copy.mjs";
import { head, header, footer, hrefFor } from "./layout.mjs";
import { headSeo } from "../build/seo.mjs";

const ACCOUNTS = "backend/src/modules/accounts/index.js";
export const DELETE_TITLE = "Delete your account and data · Solia Health";
export const DELETE_DESCRIPTION = { text: "How to delete your Solia Health account and data, and what is kept.", source: "site/pages/delete.mjs (what the page holds)" };

export function deleteAccountPage(ctx, c) {
  const { d } = ctx;
  const mail = d.links.supportEmail;
  const support = hrefFor(ctx, "support", "/?site=1#q-cancel");
  const p = (html, src) => `<p>${c.h(html, src)}</p>`;
  const li = (html, src) => `<li>${c.h(html, src)}</li>`;
  return `${head(ctx, c, { title: DELETE_TITLE, description: DELETE_DESCRIPTION, extra: headSeo(ctx, c, { path: "/delete-account/", title: DELETE_TITLE, description: DELETE_DESCRIPTION.text }) })}
<body>
${header(ctx, c)}
<main id="content">
<article class="doc">
<div class="wrap narrow">
<h1>${c.t("Delete your Solia Health account and data", LABEL)}</h1>
<p class="lead">${c.t("You can do it yourself, in the app, at any time.", `${ACCOUNTS}; src/components/DataControls.jsx; src/components/AccountParts.jsx; e2e/store-checks.spec.mjs`)}</p>

<h2 id="account">${c.t("Delete your account", LABEL)}</h2>
<ol class="num">
${li("Open Solia Health and tap <strong>You</strong>.", "src/lib/routes.js TABS; e2e/lib/nav.mjs")}
${li("Open <strong>Plan &amp; account</strong>.", "src/lib/youMenu.js; e2e/store-checks.spec.mjs")}
${li(`Tap <strong>${esc(d.deletion.accountButton)}</strong>, then <strong>${esc(d.deletion.accountConfirm)}</strong>.`, "src/lib/signin.js SIGNIN_COPY.deleteAcct, deleteGo; src/components/AccountParts.jsx; e2e/store-checks.spec.mjs")}
</ol>
${p("<strong>At once,</strong> and it can't be undone. It doesn't cancel Pro, and it leaves the log on your device.", `${ACCOUNTS} (DELETE /api/accounts/me removes account_sessions, accounts and ai_usage before it answers); src/lib/signin.js SIGNIN_COPY.deleteBody`)}

<h2 id="everything">${c.t("Delete everything on your device", LABEL)}</h2>
<ol class="num">
${li("Open Solia Health and tap <strong>You</strong>.", "src/lib/routes.js TABS; e2e/lib/nav.mjs")}
${li("Open <strong>Privacy &amp; your data</strong>.", "src/lib/youMenu.js; e2e/lib/nav.mjs YOU_PAGES")}
${li("Tap <strong>Delete everything</strong> and confirm.", "src/components/DataControls.jsx (WipeConfirm)")}
</ol>
${p("<strong>On that device, when you confirm.</strong> It also deletes your account, if you made one. Do it on each device you used.", "src/lib/storage.js (clear and delete the database, or the app's files); src/App.jsx (wipe); src/lib/disclosures.js wipeConfirm, ACCOUNT_DELETE_LINE")}

<h2 id="deleted">${c.t("What is deleted", LABEL)}</h2>
<ul class="bul">
${li("Your account and what it holds, such as your sign-in email and name.", `${ACCOUNTS} (the accounts row: provider, email, name, createdAt, lastSeenDay, orgSlug); backend/src/modules/orgs/index.js`)}
${li("Every signed-in session.", `${ACCOUNTS} (account_sessions)`)}
${li("Your AI use counts.", `${ACCOUNTS} (ai_usage rows of the account); backend/src/modules/ai/usage.js`)}
${li("Feedback you sent with “It's OK to reply to me” on.", "backend/src/modules/feedback/index.js (the account-delete hook)")}
${li("With Delete everything, also your reminder address and device connections.", "src/lib/disclosures.js deleteAlso; backend/src/modules/push/index.js (DELETE /api/push/subscribe); backend/src/modules/integrations/index.js")}
${li("Your health log was never on our server; Delete everything erases it from your device.", "src/lib/disclosures.js storeCopyLine; src/lib/storage.js; docs/PRIVACY-AUDIT.md")}
</ul>

<h2 id="kept">${c.t("What is kept, and for how long", LABEL)}</h2>
<ul class="bul">
${li("Feedback sent without “It's OK to reply to me”: it names no account. It is deleted 365 days after it arrived.", "backend/src/modules/feedback/index.js (FEEDBACK_KEEP_DAYS = 365; without reply nothing links the message to an account)")}
${li("Daily totals that name no one: Shop product opens (kept 400 days), AI use by everyone together (kept 400 days) and organization joins.", "backend/src/modules/shop/index.js (TAP_KEEP_DAYS = 400); backend/src/modules/ai/spend.js (SPEND_KEEP_DAYS = 400); backend/src/modules/orgs/index.js (org_joins: day, slug, joins)")}
${li("A free Pro grant made for your email stays, without your account, until it is revoked.", "backend/src/modules/subscriptions/index.js (subs_grants: email, accountIds; the account-delete hook drops the id and sets accountDeleted); public/legal/privacy.html (Pro and tips)")}
${li("Your subscription and its purchase records, under the store's own policy. Deleting your account does not cancel Pro.", "src/lib/signin.js SIGNIN_COPY.deleteBody; src/lib/purchase.js STORE_LINES.whoKnows; public/legal/privacy.html (Pro and tips)")}
${d.deletion.cantPullBack ? li("What already left, such as AI questions and meal photos, under those services' own terms.", "src/lib/disclosures.js consentDetails; public/legal/privacy.html section 5") : ""}
${li("Records kept by sign-in, email and hosting services, under their own policies.", "backend/src/modules/accounts/index.js (email codes); backend/src/modules/oauth/index.js; render.yaml; public/legal/privacy.html section 5")}
</ul>

<h2 id="request">${c.t("Ask without the app", LABEL)}</h2>
${mail
    ? p(`<strong>By email.</strong> Write to <a href="mailto:${esc(mail)}?subject=${encodeURIComponent("Delete my Solia Health account")}">${esc(mail)}</a> from the email address you signed in with.`, "src/lib/feedback.js SUPPORT_EMAIL (VITE_SUPPORT_EMAIL at build time)")
    : p("<strong>By email.</strong> An email address for deletion requests has not been set up yet. Until it is, use the steps above in the app.", "src/lib/feedback.js SUPPORT_EMAIL (VITE_SUPPORT_EMAIL is not set in this build)")}
${p("An email can delete what is on our server, not the log on your device.", "src/lib/storage.js; src/lib/disclosures.js storeCopyLine; backend/src/modules/accounts/index.js")}
<p class="more"><a href="/legal/privacy.html">${c.t("Read the Privacy Policy", "public/legal/privacy.html")}</a></p>
<p class="more"><a href="${support}">${c.t("Get help on the Support page", LABEL)}</a></p>
</div>
</article>
</main>
${footer(ctx, c)}
</body>
</html>
`;
}
