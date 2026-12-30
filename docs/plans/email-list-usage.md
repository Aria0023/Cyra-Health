# Email list and anonymous usage counts — brief (owner request 2026-12-17)

Owner: "want backend to collect some info. Emails for marketing and whatever else we can gather unidentified
information for analytics in future that doesn't violate our mantra." Owner chose to stay on Render's free plan for
now, which erases every stored file on each restart, so **both features are built switched OFF** and are turned on
only after the backend has a persistent disk (see "Turning it on").

The read-only map behind this brief is the 2026-12-17 code map (claims in the app, on the website and in the legal
drafts; backend, portal, app and website structure). Its main findings are restated here where they bind the design.

## Rules that decide the design (CLAUDE.md and the map)

- Health data never goes to a server; every privacy sentence must stay literally true; never weaken a claim.
- These sentences stay as they are, so the usage message must NOT carry style, light/dark, language or install age:
  `src/components/settingsParts.jsx:149` (appearance "stays on this device"), `src/locales/en.js:52` (language
  "stays on this device"), `public/legal/privacy.html:59` ("Your settings, theme and app lock PIN" never sent),
  `src/lib/promos.js:7-8` (the server never learns whether she started within 14 days).
- So `plan` is reported only as `free` or `pro` (guest, trial and ended all reveal how recently she started).
- Never count: life stage, palette, modules, logging, Home cards, Learn or practice ids, Shop or its categories, AI
  feature use, devices or sources, organization, partner share, dates, any id, email or token.
- The list never uses the optional email typed during registration (promised device-only, `en-ui.js:443-444`); it
  uses only the signed-in account's address, read by the server from the account.
- The JSON store loads a corrupt file as empty and rewrites whole files: write with `store.apply()` only.

## Feature 1: marketing email list (backend module `marketing`)

Opt-in only. Nothing is pre-ticked. Unsubscribe in one step. Removed with the account. Never sold, and never shared
for advertising (the owner's email tool and Resend hold copies only to send the mail).
Mail itself is sent from the owner's chosen tool using the CSV export; this server sends only the website
confirmation mail (Resend, text only, no tracking).

Store `marketing_list` rows: `{ id, email (normalised), accountId|null, source: "app"|"website",
status: "pending"|"subscribed", consent: "<version id>", consentAt, confirmedAt|null }`.
Unsubscribe deletes the row. Pending rows expire 48 hours after the FIRST sign-up (consentAt never moves; repeats
re-send at most once per 15 minutes and at most 3 times, counted in memory). Account deletion removes rows with
that accountId, and the deletion must have finished before DELETE /api/accounts/me answers.

Routes (base `/api/marketing`):
- `GET /me` [app Bearer, `ctx.accountWho`] → `{ email: string|null, subscribed: boolean, canSubscribe: boolean,
  reason?: "no-email" }`.
- `PUT /me` [app Bearer] body `{ subscribed: boolean }` → same shape. The address comes from the account record
  (normalised), never from the body. `subscribed:true` creates a `subscribed` row (source app, consent
  `app-2026-12`), `false` deletes it. No email on the account → 409 `{ reason: "no-email" }`.
- `POST /subscribe` (website form, `application/x-www-form-urlencoded`: `email`, honeypot `company`) → always the
  same small HTML page ("If that address can get mail, we've sent a link to confirm"), whatever happened, so nobody
  can test which addresses are listed; the page is sent BEFORE anything is looked up, saved or mailed, so its timing
  can't tell either. Creates a `pending` row (source website) and mails a confirm link. A filled honeypot keeps nothing.
- `GET /confirm?i=<id>&t=<token>` → HTML page with one Confirm button (changes nothing: mail scanners open links);
  `POST /confirm` (form `i`, `t`) → pending → subscribed.
- `GET /unsubscribe?i&t` → HTML page with one button; `POST /unsubscribe` (query or form `i`,`t`; also accepts the
  RFC 8058 one-click body `List-Unsubscribe=One-Click`) → deletes the row → HTML "You're off the list".
- Tokens: HMAC-SHA256 over `purpose:id` with the server's `authSecret`, base64url, compared in constant time.
- Owner [portal owner, `ctx.portal.auth("owner")`]: `GET /list` → `{ totals: { subscribed, pending, app, website },
  rows: [{ id, email, source, status, consentAt, confirmedAt }] }`; `DELETE /:id` → 204;
  `GET /list.csv` → confirmed rows only: `email,source,subscribed_at,unsubscribe_url`, every cell that starts with
  `= + - @` or a tab is prefixed with `'`. Every owner action goes to the portal audit log.
- Own body parsers (8 kB JSON, 4 kB urlencoded) mounted before the global ones, never logging a body.
- Rate limits per client IP, in memory only. The server never stores an IP address.
- In production without `DATA_DIR` set, every route answers 503 `{ error: "the email list needs persistent
  storage (DATA_DIR)" }` so an unsubscribe can never be silently lost.
- HTML pages: same security headers as the portal page (CSP `default-src 'self'`, no inline script or style).

## Feature 2: anonymous usage counts (backend module `usage`)

Opt-in (off by default), previewed before it can send, at most one message a day, modelled on Shop taps
(`src/lib/shopTaps.js`, `shop/index.js:383-414`), masked like organization dashboards (`orgs/stats.js` `masked`).

- `POST /api/usage/daily` body exactly `{ v: 1, platform: "ios"|"android"|"web", version: "<BUILD_STAMP>",
  plan: "free"|"pro", areas: [<allowlist ids>] }`. Any other key, value or type → 400 and nothing counted. No
  Authorization, no cookie (`credentials: "omit"`, `referrerPolicy: "no-referrer"`, `cache: "no-store"`).
- Areas allowlist (opened on the last earlier local day she used the app, tab level and You pages only): `home, body, mind, patterns,
  you, profile, privacy, ai, plan, app, help, pro, feedback, settings`. Max 14, no duplicates.
- The server never stores the message. It adds 1 to `devices` and to each `dim:value` for its own UTC receive day,
  buffered in memory, merged with `store.apply("usage_days", …)` on a timer and at shutdown. Rows
  `{ day, key, n }`, kept 400 days (swept on every flush and at start).
- Owner: `GET /api/usage/totals?days=7|30|90` → `{ days, devices: masked, series: [{ day, ...masked }],
  dims: { platform: [{ value, ...masked }], version, plan, areas } }`, sums masked AFTER summing (under 10 →
  "fewer than 10"), every shown number rounded to the nearest 5, and any number that would let a hidden one be worked
  out by subtraction (the total, the days and each list add up to the same total) shown as "hidden". No
  cross-tabulation is ever offered. `GET /api/usage/totals.csv` the same, masked.
- Same production `DATA_DIR` guard (503) and in-memory IP rate limit.

## The app

- Feature flags `usage` and `marketing` in `src/lib/features.js`, default OFF, `FEATURE_MODULE` → `usage` /
  `marketing`, both in `REMOTE_OFF` (the portal can switch them off). Both also need `hasServer()`.
- Usage: switch "Share anonymous usage counts" on You → Privacy & your data (card `you-usage`) AND a row in
  "What can leave this device" (`privacyFlows.js`), off by default, turning it on first opens a preview sheet built
  from the exact body (feedback / AiSendSheet pattern). Pure `src/lib/usage.js` (allowlist, body builder that returns
  null on anything unknown, area notes per local day, due check, send). Device-only, not-in-backup record keys.
  Send from the once-per-launch and became-visible hooks, under a Web Lock, writing the send day first (pulse pattern).
  Turning it off is stored at once, before the app says "Nothing more will be sent" (2026-12-30).
- Marketing: an UNTICKED box "Email me news from Solia Health" at account creation (`SignInStep.jsx`), saved on the
  device before any redirect and applied after sign-in with `PUT /api/marketing/me`; a switch in You → Plan & account
  showing `GET /api/marketing/me`. Hidden when the account has no email (shown as a plain line instead).
- Every sentence listing what the server keeps, what an account holds, what deleting removes, or what can leave the
  device gains the new item (the map lists them: `signin.js:130,134,142,148`, `privacyFlows.js:124`,
  `disclosures.js:41,48-59`, `DataControls.jsx:76`, and their tests). Nothing is removed from any promise.
- Tests that must keep passing unchanged in spirit: exact request lists in `e2e/account.spec.mjs`, `guest.spec.mjs`,
  `account-seen.spec.mjs`, zero-request windows, `e2e/privacy.spec.mjs`, `features.test.mjs` module list,
  `record.test.mjs`, `disclosures.test.mjs`. With both flags off by default these must not change.

## Portal (owner only)

Two pages after "Feedback": **Email list** (template: `launch.js` renderFeedback + `subs.js` grants table) and
**Usage** (template: `reports.js` renderClicks). Plain warnings on Email list: who opted in and how; export again
before each send; delete old exports; every mail needs the unsubscribe link and your postal address. The footer
disclosure sentence gains both. Axe specs light and dark, phone and desktop, 44px targets.

## Legal drafts and docs (attorney review)

Privacy policy draft: a marketing-email section and a usage-counts section; the "one usage count" sentences
(`privacy.html:21`, `:113`), the CCPA row (`:153`) and the Resend line (`:101`) made true; the Shop taps sentence
that still says "Unless you turn it off" (`:106`) fixed to say it is off until she turns it on (the code is opt-in).
`docs/PRIVACY-AUDIT.md` logs every wording change for the attorney. `docs/STORE-SETUP.md` notes the label answers
that change when each feature is turned on. `render.yaml`'s backend block and URL match the live service.

## Turning it on (owner, later)

1. Render: upgrade cyra-backend to Starter, add a 1 GB disk at `/var/data`, set `DATA_DIR=/var/data`.
2. Backend: add `marketing` and `usage` to `backend/config/app.json` (after shop and accounts).
3. Resend: `RESEND_API_KEY`, `EMAIL_FROM`; open and click tracking OFF for the sending domain.
4. Static site: `VITE_FEATURES` gains `usage,marketing`; `VITE_API_BASE=https://cyra-backend-w4y3.onrender.com`.
5. Attorney approves the policy wording, and it is published, before the first address is collected.

## Website launch-list form

Owner decision 2026-12-17: "Add it, switched off". Built: a plain form on the front page (`site/pages/home.mjs`
launchList) posting `email` and the honeypot `company` to `POST /api/marketing/subscribe`, shown only in a build with
`VITE_SITE_SIGNUP=on` and an https `VITE_API_BASE`; then the page's CSP `form-action` is that backend origin only. The
owner's one written exception to the 2026-11-26 rule is recorded in docs/plans/website.md. Turn it on as step 6, after
steps 1-5 above.
