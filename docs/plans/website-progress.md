# Progress: the Solia Health website (docs/plans/website.md)

Branch `feature/website`, worktree `/home/user/cyra-website` (base main 530af43 + the plan commit 873c93a).
Resume from here after a restart. Baselines on 530af43: 737 unit, 148 backend, 120 e2e, 74 axe, 0 lint errors / 23 warnings.

## Task 1: "Web app moves to /app; nobody loses her log" — DONE

**The mechanism (the smallest that works).** One Vite config, two commands, one `dist/`:

| Command | What it writes | Who uses it |
| --- | --- | --- |
| `npm run build` → `node scripts/build-web.mjs` | `vite build` with `base: "/app/"` into `dist/app/`; `public/legal/` moved from `dist/app/legal/` to `dist/legal/`; the app manifest's `id` set to `/`; then the website (`site/build/site.mjs`) beside it: `/index.html`, `/404.html`, `/go.js`, `/site.css`, the retiring `/sw.js` | Render, `npm run preview`, the e2e harness |
| `npm run build:native` → plain `vite build` | exactly what the build was before: the app at the root of `dist/`, no website | `npm run cap:sync` / `cap:ios` / `cap:android` |

- `site/build/hosting.mjs`: the hosting rules in one place (`/app/*` → `/app/index.html`; the no-cache list). `render.yaml`
  carries the same rules and `src/lib/site.test.mjs` fails if the two differ. The catch-all rewrite to `/index.html` is
  gone; an unknown address gets `404.html` with status 404.
- `site/build/serve.mjs`: a small static server that follows those rules (`npm run preview`, and the e2e harness instead
  of `vite preview`, whose SPA fallback would hide a missing page).
- `site/build/native-check.mjs` + `package.json` `capacitor:copy:before`: Capacitor runs it before every `cap copy` /
  `cap sync` and stops if `dist/` holds the web build, so the website can never be copied into a phone app by mistake.
  Tried here: `npx cap copy android` on a web build stops with the explanation; on the phone build it copies.
- App: `src/lib/pwa.js` `WORKER_URL` (`<base>sw.js`; `/app/sw.js` on the web, scope `/app/`), used by `registerWorker`
  and by `src/lib/notifications.js`. `public/sw.js`: a tapped notification opens `BUILD.base` (was `/`) and
  `<base>#/confirm/<day>`. Fonts, voice clips and shop images already followed Vite's base.
- `/sw.js` is now the retiring worker (`site/static/sw.js`): deletes only `cyra-shell-…` caches that hold the old shell
  (`/index.html`), unregisters, reloads the pages it controlled. No fetch, push or message handler.
- `/` sends an existing user to `/app/` (`site/static/go.js`, loaded from `<head>` without `defer`): an installed app
  (display-mode standalone / fullscreen, iOS `navigator.standalone`), an app link (`#/…`, `#oauth=…`, `?org=…`) or a record
  in this browser's IndexedDB (`cyra` / `state` / `v1`, read only, never created). The query and hash are kept.
  `/?site=1` always shows the website. No request, no cookie, nothing stored.
- `/legal/*` did not move. The manifest moved with the app (`start_url` and `scope` are `./` = `/app/`).
- Links the app builds to itself: the portal's "How people join" line now names `/app/?org=<slug>` (and says `/?org=<slug>`
  is passed on); README and docs/NATIVE.md §2 describe the two builds. `links.js` builds no link to the app itself (only
  the Terms / Privacy / store addresses from the environment), and the install tip uses the browser's own prompt, so
  neither needed a change. CI (`.github/workflows/e2e.yml`) now counts the build stamp across all of `dist/`.
- e2e harness, shared helpers only: `e2e/lib/serve.mjs` builds with `scripts/build-web.mjs`, serves with
  `site/build/serve.mjs`, and publishes `E2E_URL` / `E2E_API_URL` as `<origin>/app` (so every existing
  `` `${E2E_URL}/…` `` in the specs is the app, unchanged) plus `E2E_SITE_URL` / `E2E_API_SITE_URL` (the origin). No spec
  was edited for the move.

**Decisions and deviations**
- **"Before paint" is "nothing is painted before the answer".** The record is in IndexedDB, which can only be read
  asynchronously. An installed app or an app link is redirected synchronously in `<head>`. For the record check `go.js`
  hides the page (`html[data-wait]`), reads the one key and then either leaves or shows the page; a 700 ms cap shows the
  page whatever the database does. No network call is involved.
- **`go.js` is a file, not inline**, so the site can carry a strict Content-Security-Policy (Task 2).
- **The manifest `id` is pinned to `/`** in the web build. Before the move the manifest's `id` (`./` at `/`) was the
  origin root; left alone it would become `/app/`, and browsers would treat the moved app as a different app and never
  update an installed copy's start address. NOT VERIFIED here: no installed-PWA update can be exercised in this container.
- **An already-installed web app** keeps its old start address `/` until the browser updates its manifest. `/` forwards
  an installed app to `/app/` when online. Offline, an old installed copy that has been online once since the move has
  no cached page at `/` (the old worker was retired, as the brief asks) until the browser has picked up the new start
  address. iOS Home Screen copies never re-read the manifest: they open `/` and are forwarded.
- **Web reminders (web push):** the push subscription belongs to the retired registration. The app re-subscribes on the
  new registration the next time reminders are applied. The backend is not deployed, so nothing is live to verify.
- **CLAUDE.md was not edited** (it still says `npm run build`; that is now the web build and still prints the stamp).

**New user-facing sentences (Task 1), verbatim**
- Front page (replaced in Task 2): "Solia Health" · "Cycle, fertility, pregnancy, perimenopause and menopause tracking.
  Your health log lives on your device." · "Open the web app"
- 404 page: "This page doesn't exist" · "The address may have changed. The web app is at /app/." · "Go to the Solia Health
  website"
- Portal (owner-facing, `backend/public/portal/orgs.js`): "With the invite code {code} on registration or in You → Your
  profile, or with a link to the web app that ends in /app/?org={slug}. The web app lives under /app/ on the Solia
  Health website; the same ending on the website's front page (/?org={slug}) is passed on to the app."

**Tests added:** unit `src/lib/site.test.mjs` (+8), `pwa.test.mjs` (+1), `sw.test.mjs` (+1); e2e `e2e/site-move.spec.mjs` (+3).

**Verified 2026-11-26 on the Task 1 tree (full runs from the worktree)**

| Check | Result |
| --- | --- |
| `npm run lint` (now also lints `site/`) | 0 errors, 23 warnings (the same 23 as 530af43) |
| `npm run test:unit` | 747/747 (737 + 10) |
| `cd backend && npm test` | 148/148 |
| `cd backend && npm run smoke:all` | exit 0 |
| `npm run build` | ok; "BUILD 2026.10.07-D" exactly once in `dist/` (in `dist/app/assets/index-*.js`) |
| e2e (`npm run e2e -- --trace off`) | 123/123 (120 + 3 in `site-move.spec.mjs`) |
| axe (`npm run e2e:axe -- --trace off`) | 74/74 |
| Native path | `npm run build:native`: the app at the root of `dist/`, stamp once, no website file. `npx cap copy android` and `npx cap copy ios` ran here: the guard passed and both `public/` folders hold `index.html`, `assets/`, `fonts/`, `icons/`, `legal/`, `voice/`, `shop/`, `sw.js`, `manifest.webmanifest` and Capacitor's two cordova files, nothing else. On a web build the same command stops before copying. NOT RUN: Xcode and Android Studio builds (not available in this container). |

## Task 2: "Website: what Solia Health is, and where to get it" — DONE

**What was built**
- `site/` is the source: `site/pages/` (the pages as plain strings: `home.mjs`, `layout.mjs`, `copy.mjs`), `site/css/site.css`
  (the rules), `site/build/` (`site.mjs` the builder, `app-data.mjs` reads the app's modules through Vite, `tokens.mjs`
  writes the CSS tokens, `claims.mjs` writes the claims list), `site/img/` (the screenshots), `site/shots.mjs` (retakes
  them), `site/static/` (`go.js`, the retiring `sw.js`).
- Output beside `dist/app/`: `/index.html`, `/404.html`, `/sw.js`, and the site's own files under `/site/`
  (`site.css`, `go.js`, `fonts/` ×4, `img/` ×10). No React, no bundle, one CSS file, one script (front page only).
- **The look is the app's Soft style, generated, not retyped:** the seven palette tokens of Periwinkle & Rose (the brand's
  colour) and every Soft scheme token, light and dark, from `src/lib/constants.js`; each life stage card wears the palette
  the app gives that stage (`stagePalettes`); Fraunces + Karla are the same `@fontsource-variable` files the app bundles;
  StageArt, the icons and the brand mark are rendered from the app's components at build time. `site/css/site.css` has
  no colour literal (a unit test scans it) and no data-viz ramp or family colour is used (a unit test checks).
  The page background is the app's own wash recipe (`styles.js .cy`), the phones sit in soft halos like Home's cycle
  ring, the buttons are the app's pills. Dark follows `prefers-color-scheme`.
- **Screenshots are real:** `npm run site:shots` builds the web app with the shipping default features, no server and the
  demo seed, registers in My Cycle and captures Home, the Log something sheet, Patterns, the Calendar and the Report at
  390×844 @2x, light and dark, re-encoded as WebP (37–80 kB each, 780×1688). Each `<img>` has width, height and an alt
  text that says the data is an example; each has a dark twin (`<picture>`); only the first loads eagerly.
- **Sections, in the brief's order:** hero · "Your privacy, plainly" · five life stages · what it does · what Pro adds ·
  pricing · clinics and employers · six questions · footer (Privacy Policy, Consumer Health Data Privacy Policy with
  "(Washington My Health My Data Act)", Terms of Use, Medical disclaimer, Support, Delete your account, "© Solia Health").
  Until Task 3 adds the two pages, "Support" and "Delete your account" go to the matching question on the front page
  (`layout.mjs hrefFor`), so no link is dead in this commit.
- **Every sentence, verbatim, with its source:** `docs/plans/website-claims.md` (generated from the pages; 169 claims and
  13 labels on the front page). That file is the list of every new user-facing sentence this task added.
- Download buttons: `VITE_APP_STORE_URL` / `VITE_PLAY_STORE_URL` through the app's own `src/lib/links.js`; unset →
  "Coming soon to the App Store" / "Coming soon to Google Play" as text; `VITE_APP_STORE_ID` adds the Smart App Banner.
  `render.yaml`, `.env.example` and `docs/STORE-SETUP.md` §8 (the official badges note) say so.
- A strict Content-Security-Policy on every page (this origin only; no inline script or style anywhere).

**Deviations from the brief, each because the brief's wording would not have been literally true of the build**
1. **Affiliate links:** the brief asks to "say plainly that some product links are affiliate links". This build has none
   configured (`src/config/affiliates.json` is all empty), so the page says "Some product links may be affiliate links,
   labelled "Affiliate link" in the app. Solia Health may earn a commission if you buy through one." The build changes
   "may be" to "are" by itself when at least one is configured.
2. **"The optional encrypted backup":** the encrypted backup on Solia Health's server (`cloudBackup`) is not in the
   shipping features, so the website describes the encrypted backup FILE she makes, which never reaches a server.
3. **"The only things that ever leave":** the app's shipping build can send more than the brief's six (a question to the
   AI, browser reminders, wearable connections, Pro's ids to RevenueCat, joining an organization). The section lists all
   of the app's own rows instead of claiming a shorter list.
4. **"Stays on her phone":** the hero says "lives on your device" (the app's own words; on the web it is the browser).
5. **Clinics and employers contact link:** shown only when `VITE_SUPPORT_EMAIL` is set (it is unset here), as the brief
   says "when set"; with it unset there is no contact line at all rather than an invented address.
6. **The meta description does not say "for iPhone and Android"** while the store links are unset.
7. **No "About the website" link was added to the app** (changing the app's screens is out of scope); `/?site=1` works.
8. **No italic for the slogan** (the italic Fraunces file would add 81 kB for three words).

**Tests added:** unit `src/lib/site.test.mjs` 8 → 18 (+10; Task 1's page test was rewritten for the real pages);
e2e `e2e/site.spec.mjs` (+3); axe `e2e/site-axe.spec.mjs` (+4: light and dark × 390 and 1280, questions closed and
open). Shared page list for the specs: `e2e/lib/site.mjs`.

**Verified 2026-11-26 on the Task 2 tree (WIP f606222; lint, unit, backend, smoke and build in the worktree before any
Task 3 edit; e2e and axe as full runs from a clean temporary worktree of f606222, removed after the eval)**

| Check | Result |
| --- | --- |
| `npm run lint` | 0 errors, 23 warnings (the same 23) |
| `npm run test:unit` | 757/757 (747 + 10) |
| `cd backend && npm test` | 148/148 |
| `cd backend && npm run smoke:all` | exit 0 |
| `npm run build` | ok; "BUILD 2026.10.07-D" exactly once in `dist/`; the site's own files are 804 kB in `dist/site/` |
| e2e (`npm run e2e -- --trace off`) | 126/126 (123 + 3 in `site.spec.mjs`) |
| axe (`npm run e2e:axe -- --trace off`) | 78/78 (74 + 4 in `site-axe.spec.mjs`: front page and 404, light and dark, 390 and 1280, questions closed and open) |
| Native path | `npm run build:native` then the Capacitor guard: passes on the phone build, stops on the web build (now recognised by `app/`, `site/`, `404.html`). Xcode / Android Studio builds NOT RUN (not available here). |

Note for whoever reruns the suite: `e2e/orgs.spec.mjs:68` ("a ?org= link…") reads the mock's request list on the line after
a click, without waiting. It passed in every quiet run (Task 1, and this clean run) and failed twice while another suite
and a build were running on the same machine. It was not edited (it is not about the website).

## Task 3: "Store and law pages: support, delete your account, policies" — DONE

**What was built**
- **`/support/`** (`site/pages/support.mjs`), the App Store "Support URL": Get help (the support address when
  `VITE_SUPPORT_EMAIL` is set, otherwise the app's You → Help & about; Send feedback and Report a problem where the app has a
  server; an emergency note), Cancel a subscription (the app's own answer and both stores' cancel lines), Restore
  purchases (phone, nothing found, the web), and the app's own answers to three common questions.
- **`/delete-account/`** (`site/pages/delete.mjs`), Google Play's account-deletion page: the real steps for Delete account
  (You → Plan & account → Delete account → Delete my account) and Delete everything (You → Privacy & your data → Delete
  everything), the app's own words before each confirm, what the server deletes and how fast (at once, in the one
  request), what is kept and why, and how to ask without the app. Written from the backend's code; a unit test pins the
  lines of `accounts`, `feedback`, `subscriptions`, `shop` and `ai/spend` it relies on.
- **`public/legal/privacy.html` §3 gains "This website"** (no cookies, nothing stored, nothing from another company, the
  one script, the host's request details). Nothing else in the policy changed; the two earlier rows stay.
- **Search and sharing, first-party** (`site/build/seo.mjs`): title and description per page, canonical, Open Graph and
  Twitter card with the site's own 1200×630 picture (`site/img/og.jpg`, drawn by `npm run site:cards` from the headline and
  the Home screenshot), `robots.txt`, `sitemap.xml`, JSON-LD `SoftwareApplication` on the front page with no rating or
  review field, the app's favicon and touch icon. `/app/` gets `<meta name="robots" content="noindex">` in the web build
  only (`scripts/build-web.mjs`); the 404 page is `noindex`; the legal drafts keep their own.
- **`docs/STORE-SETUP.md` §9:** which address goes in which store field, and what still needs the owner. §5a's old line
  ("There is none in this repo yet") now points at the page.
- The front page's footer and its cancel / delete questions now link the two pages (they pointed at the questions in
  Task 2); `e2e/lib/site.mjs` lists the two pages, so every site spec and the axe spec cover them without further edits.

**Decisions and deviations**
1. **The site only writes its own address when it knows it.** `VITE_SITE_URL` (a custom domain) or, on Render, the
   address Render gives the static site (`RENDER_EXTERNAL_URL`). Without either there is no canonical link, no `og:url`
   and no `sitemap.xml`, and the build says so: a guessed address would be a false claim. NOT VERIFIED: that Render sets
   `RENDER_EXTERNAL_URL` during a static site's build (no access to Render from here). If it does not, set `VITE_SITE_URL`.
2. **"How to ask by email without the app" has no address in this build** (`VITE_SUPPORT_EMAIL` is unset), so the page
   says, verbatim, "An email address for deletion requests has not been set up yet. Until it is, use the steps above in
   the app." With the variable set it gives the address. It promises nothing about handling, because **the backend has
   no owner-side action that deletes an account on request** (found while reading it; flagged in docs/PRIVACY-AUDIT.md
   and docs/STORE-SETUP.md §9).
3. **A deleted account leaves a free Pro grant's row, with the email it was made for,** until an owner revokes the
   grant. The page says so because the code does it; flagged for the attorney.
4. **`robots.txt` disallows nothing.** `/app/` and the legal drafts carry `noindex` themselves; a `Disallow` would stop a
   search engine from ever seeing that line.
5. **Structured data names only "Web"** as the operating system until the store links are set, and one free offer
   ("The web app is free to use."). No price is put in structured data: prices are the stores'.
6. **The legal pages keep their own look** (`public/legal/legal.css`, plain and readable). Restyling them was not asked
   for and they are attorney drafts; the website links to them as they are.
7. **The developer's name is not on the delete-account page** (Google asks for it): the company's legal name is still a
   placeholder in the legal drafts.

**New user-facing sentences:** every one, verbatim with its source, is in `docs/plans/website-claims.md` (sections
`/support/` and `/delete-account/`, and the sharing card's alt text on each page). The policy's two new paragraphs are
verbatim in docs/PRIVACY-AUDIT.md ("Task 3").

**Tests added:** unit `src/lib/site.test.mjs` 18 → 22 (+4); e2e `e2e/site.spec.mjs` 3 → 5 (+2); the axe spec's four
tests now audit four pages each (no new test, more pages).

**Verified 2026-11-26 on the Task 3 tree (full runs from the worktree, nothing else running)**

| Check | Result |
| --- | --- |
| `npm run lint` | 0 errors, 23 warnings (the same 23) |
| `npm run test:unit` | 761/761 (757 + 4) |
| `cd backend && npm test` | 148/148 |
| `cd backend && npm run smoke:all` | exit 0 |
| `npm run build` | ok; "BUILD 2026.10.07-D" exactly once in `dist/`; `dist/app/index.html` carries `noindex`; without a known address the build warns and writes no `sitemap.xml` |
| e2e (`npm run e2e -- --trace off`) | 128/128 (126 + 2) |
| axe (`npm run e2e:axe -- --trace off`) | 78/78 (the four website tests now cover `/`, `/support/`, `/delete-account/` and the 404 page, light and dark, 390 and 1280) |
| Native path | `npm run build:native`: the app at the root, its `index.html` has no `noindex` line and no website file; `npx cap copy android` passes the guard and copies only the app. Xcode / Android Studio builds NOT RUN. |

After those runs one line of `site/build/app-data.mjs` changed (the helper server no longer pre-bundles, which had
sometimes printed "The build was canceled" into the build log). The e2e build made afterwards with the same settings is
byte-for-byte identical to the one the e2e and axe runs used (`diff -rq`), and lint and the 761 unit tests were run again.

## Task 4: "Ad kit: images and copy that pass the ad platforms' health rules" — DONE

**What was built**
- **`docs/marketing/ads/`: twelve pictures**, three concepts × four sizes, light only, drawn from HTML with the e2e
  harness's Chromium at deviceScaleFactor 2 (`site/cards.mjs`, rules in `site/css/cards.css`, tokens only):
  `privacy-first-*` (the Home screenshot), `life-stages-*` (the five stage illustrations from the app, each in its own
  stage palette), `quick-log-*` (the Log something sheet) at 1080×1080, 1080×1350, 1080×1920 and 1200×628, saved as
  JPEG at twice those sizes (156–453 kB each, 3.3 MB in all). Fonts and pictures are inside each card as data: URIs;
  the drawing context is offline with scripts off. Not in `dist/`: the site builder copies `site/img/` only.
- **`docs/marketing/ADS.md`**, generated from `site/ads.mjs` (`npm run site:ads`; `-- --md` for the words only): how to use
  the kit, the picture table, and per concept the words on the picture, three headlines of at most 30 characters, three
  of 31 to 40, two primary texts of at most 125, a long primary text, two descriptions and the call to action; the App
  Store / Play listing text (name 12/30, subtitle 29/30, short description 70/80, promotional text 136/170, keywords
  99/100); and the checklist of rules the lines were written to (Meta personal attributes, Meta health and reproductive
  health, Google healthcare and medicines, Google personalised advertising, Apple 1.4.1 and 5.1.3, Google Play, FTC truth
  in advertising, FTC Health Breach Notification Rule, affiliate disclosure, state law). It says plainly, at the top and
  on the checklist's heading, that it is not legal advice and needs the attorney, and that no policy page could be read
  while it was written.
- Every line carries the file that makes it true, in the table beside it. **Every new sentence of this task, verbatim, is
  in `docs/marketing/ADS.md`.**

**Decisions and deviations**
1. **JPEG, not PNG.** Soft gradients at 2160×3840 are several megabytes each as PNG; the twelve JPEGs at quality 90 are
   3.3 MB together and every ad platform takes them.
2. **"No ad networks. No trackers." and "on your device", not "No ads" and "private".** While writing the kit the
   website's line "No ads and no trackers" was found to say more than the build does (the Shop lists products, some
   through affiliate links), so the website's sentence changed too: "No ad networks and no trackers. The app shows no
   advertising from ad networks and has no third-party analytics or tracking code. Its Shop lists products, and says
   which links are affiliate links." (docs/PRIVACY-AUDIT.md, flagged.)
3. **The call to action is "Learn more"**, the platform's own button, because the apps are not in the stores yet.
4. **No dark set**: the brief asks for light.
5. **The checklist is from memory of the platforms' rules.** NOT VERIFIED against their current text (no outside host is
   reachable from this session); ADS.md says so.

**Tests added:** unit `src/lib/site.test.mjs` 22 → 25 (+3: limits and sources; the wording rules; ADS.md up to date, the
twelve pictures at twice the named size, nothing of the kit in the website build).

**Verified 2026-11-26 on the Task 4 tree (full runs from the worktree, nothing else running)**

| Check | Result |
| --- | --- |
| `npm run lint` | 0 errors, 23 warnings (the same 23) |
| `npm run test:unit` | 764/764 (761 + 3) |
| `cd backend && npm test` | 148/148 |
| `cd backend && npm run smoke:all` | exit 0 |
| `npm run build` | ok; "BUILD 2026.10.07-D" exactly once in `dist/`; no ad picture and no ADS.md in `dist/` |
| e2e (`npm run e2e -- --trace off`) | 128/128 |
| axe (`npm run e2e:axe -- --trace off`) | 78/78 |
| Native path | `npm run build:native` + `npx cap copy android`: the app at the root, no website page, no ad kit. Xcode / Android Studio builds NOT RUN. |

## Eval — DONE (`docs/plans/website-eval.md`, commit "Eval: the Solia Health website")
- The eval file has: commits per task; the verification table per task; the returning-user redirect and record
  carry-over proof (the test, and measurements on the final build); page weight and request counts with zero
  third-party requests and zero cookies; the Lighthouse-style basics; axe results; the pointer to every public claim
  (`docs/plans/website-claims.md`, `docs/marketing/ADS.md`); the screenshot list; and what was not verified.
- Screenshots: session scratchpad `shots17/`, 32 files (every page at 390 and 1280, light and dark, full page and first
  screen), from the final build.
- **Added with the eval:** `e2e/lib/contrast.mjs` and its use in the four website axe tests. The site's backgrounds are
  gradients, and axe marks text over a gradient "needs review", so axe alone decided the contrast of only the text on flat
  surfaces. The helper measures every line of text against the worst pixel actually behind it: 1,424 lines per scheme,
  lowest 5.75:1 in light and 7.04:1 in dark, none below AA.
- **Changed with the eval:** on the front page `go.js` is now the first thing in `<head>` after the charset, viewport and
  policy lines (it was after the stylesheet), so a returning user is sent on as early as a script can run. Measured:
  nothing is painted on `/` before she leaves it.
- Final verification on the final tree (full runs): lint 0 errors / 23 warnings; unit 764/764; backend 148/148; smoke
  exit 0; build ok with the stamp exactly once; native path as before (android and ios copies).
  - e2e: 127/128 and 127/128 on 2026-11-26 (`e2e/guest.spec.mjs:38` both times), 128/128 on 2026-11-27.
  - axe: 78/78 on 2026-11-26; on 2026-11-27 two reruns were 69 passed / 3 failed / 6 not run and 71 / 1 / 6, all in
    `e2e/axe.spec.mjs:31` and `e2e/meal-photos-axe.spec.mjs:20` (app screens; axe reads a 100 ms colour change half-way).
    The untouched baseline 530af43 fails the same tests the same day (run by itself back to back, `axe.spec.mjs:31` passed 3 of 8
    times there and 2 of 8 here). None of these tests was edited; the website's own tests passed in every run. Details in the eval.

## Brief copy — DONE (commit "Website: brief copy", branch `feature/website-brief`)
- Owner, 2026-12-01: "Love the site and graphics but explanations too detailed can be copied by anyone keep it brief."
  Words only: every section is a heading and at most one short line; features and Pro items are a name and a few words;
  the privacy section is four promises and a link to the Privacy Policy; answers are one or two sentences. Nothing on the
  pages says how predictions are worked out, what the AI receives, how data moves, which vendors are used, limits, the
  evidence sources or how the Shop matches. Layout, screenshots and illustrations are unchanged.
- Kept: prices with the free week and the Yearly trial, the renewal and cancel line, "Prices are set by the App Store and
  Google Play and can differ by country", the affiliate line, the footer's legal links (the Consumer Health Data Privacy
  Policy named on its own), the medical disclaimer line, "Solia Health is not a contraceptive." and the FDA sentence.
- /support/ and /delete-account/ are short; the delete page still has what Google Play asks for, as bullets.
- Every changed privacy wording: docs/PRIVACY-AUDIT.md "Brief copy" (flagged for the attorney).

## No way into the web app — DONE (commit "Website: no way into the web app")
- Owner, 2026-12-01: "don't allow web app to be opened". No site page links to /app/ or mentions the web app: the
  header and footer "Open the web app" links, the hero's button and the 404 page's button and line are gone. With no
  store address set, the hero's actions are the two "Coming soon" lines, now shown as status tags with a dot (not
  buttons: they are not links).
- /app/ itself still works: site/static/go.js still sends a browser that already holds a record (or runs installed, or
  follows an app link) straight to it, so nobody loses her log. /app/ stays noindex and is not in sitemap.xml.
- Structured data names no platform and no offer until a store page is set, and never the web app; with a store set,
  the offer reads "Free to download, with an optional Pro subscription."
- Unit and e2e tests now fail if any site page links into /app/ or says "web app"; the e2e still opens /app/ directly.

## Accessibility statement and compliance checks — DONE (commit "Website: accessibility statement and compliance checks")
- Owner, 2026-12-01: "don't forget ADA compliance, and all the components of making a compliant website".
- `/accessibility/` (site/pages/accessibility.mjs), linked in every footer and in the sitemap: the target (WCAG 2.1
  Level AA), what is tested and how (only the checks that exist, each naming its test file), the known limitation (no
  review by assistive-technology users yet), how to report a barrier (the support email when set, else You → Help &
  about), and the review date. No "ADA compliant", "fully accessible" or certification claim (a unit test scans every
  page).
- `e2e/site-wcag.spec.mjs` on every site page: keyboard order and visible focus, skip link, questions by Enter and Space;
  reflow at 320px; text at 200%; WCAG 1.4.12 text spacing; forced colours; reduced motion; lang, unique titles,
  landmarks, one h1, labelled navs; link text out of context; text for pictures; 44px targets.
- Fixed what they found: long words (perimenopause) spilled out of the hero and the stage cards with text at 200%
  (headings now break long words); standalone links ("Read the Privacy Policy" and the like) were 20px tall (now 44px,
  `.more`); the medical-disclaimer link sits on its own line.
- `docs/WEBSITE-COMPLIANCE.md`: each component, where it lives, its status; not legal advice.
- Security headers on every path in render.yaml (HSTS, nosniff, X-Frame-Options DENY, frame-ancestors 'none', a
  referrer policy), mirrored by the local server and pinned by a unit test. Not verified on a live Render deploy.

## Concise layout and copy — DONE (commit "Website: concise layout and copy", branch `feature/website-concise`)
- Owner, 2026-12-01: "Just want less text and formation more concise but I love all the images."
- Front page, measured in Chromium (questions closed / open): 625 / 758 words before, 338 / 460 after at 390 px
  (346 / 468 at 1280 px, where the header's five section links show). Page height 11,023 → 5,318 CSS px at 390 px and
  8,069 → 3,629 at 1280 px.
- Every picture is kept: the hero phone, the four other app screenshots (same files, in their phone frames, about
  244 to 250 px wide), the five stage illustrations and every icon.
- Layout: the four feature screens are one row of phones (four across from 1000 px; below that a row to swipe, which
  holds pictures only so no text is ever off the page, with the four names under it); devices, practices and the Shop
  are three inline items; "What Pro adds" is a panel beside the three plan cards inside Pricing; clinics and employers
  is one line (`#organizations`); the six questions sit in two columns on a wide screen; the stage cards are short rows
  on a phone and five across on a wide screen; the footer's links wrap in rows.
- Words: headings of one to six words; privacy is three promises and the Privacy Policy link; each feature is a name
  and at most six words (the Shop item carries the affiliate disclosure in full).
- Kept, as short as honest: prices, the free week, the Yearly trial and renewal line, "Cancel any time in the App Store
  or Google Play.", "Prices are set by the App Store and Google Play and can differ by country.", the affiliate line,
  "Solia Health is not a contraceptive.", the medical-device and FDA answer, the hero's guidance line, the footer's
  legal links (the Consumer Health Data Privacy Policy named on its own, Accessibility), the "Coming soon" tags.
- /support/, /delete-account/ and /accessibility/ are shorter (187, 353 and 194 words at 390 px, footer included; were
  207, 377 and 228); the delete page still has what Google Play asks for.
- Every changed privacy wording: docs/PRIVACY-AUDIT.md "Concise layout and copy" (flagged for the attorney).
- Verification on the final tree (2026-12-01): lint 0 errors / 23 warnings; unit 770/770; backend 148/148; build ok with
  the stamp exactly once in dist; e2e 141/141; axe 82/82 (site-axe and site-wcag included: 320 px reflow, text at 200%,
  text spacing, keyboard, 44 px targets, forced colours, measured contrast).

## Balanced copy — DONE (commit "Website: balanced copy", branch `feature/website-balance`)
- Owner, 2026-12-02: likes the concise page, agreed it was too thin in places beside similar apps' sites. About 100
  words back, in four places; every picture kept; the app unchanged.
- Front page, measured in Chromium (questions closed / open): 338 / 460 words before, 444 / 566 after at 390 px
  (346 → 452 closed at 1280 px, where the header's five section links show). Page height 5,318 → 6,040 CSS px at
  390 px (+13.6%) and 3,629 → 4,162 at 1280 px (+14.7%).
- What it does: each of the four screens has one sentence about what she gains (11 to 14 words; the calendar keeps
  "Estimates, not contraception."); practices gains "Short guided breathing and relaxation."; devices and the affiliate
  disclosure are unchanged.
- Life stages: the lead says one app covers all five and that changing stage keeps everything logged (the app's own
  two sentences after a bold lead-in); each card has one line of what the stage tracks, worded about the stage and
  never about the visitor. The five cards share one height at every width.
- Privacy: one large panel right after the hero (the Soft tokens only, light and dark): a filled lock, the section's
  name as a small heading, "Your health log lives on your device." at the size of the headline, the app's storage line
  under it, the other two promises as two small cards, then the Privacy Policy link. No promise reworded.
- Closing section before the footer: the headline again and the two store tags (the same function as the hero's, so
  the real buttons appear when the store addresses are set). Nothing about the app on the web.
- Tests changed only where they pin text or order: the section order gains `close-h`; the privacy test pins the large
  line and the fact under it. `docs/plans/website-claims.md` regenerated.
- Every changed sentence: docs/PRIVACY-AUDIT.md "Balanced copy" (flagged for the attorney).
- The closing block is a plain block, not a named region: its heading repeats the hero's, and axe (landmark-unique)
  fails two regions with one name.
- Verification on the final tree (2026-12-02): lint 0 errors / 23 warnings; unit 770/770; backend 148/148; build ok with
  the stamp exactly once in dist; e2e 141/141; axe 82/82 (site-axe and site-wcag included).

## Privacy notice bar — DONE (commit "Website: privacy notice bar", branch `feature/website-balance`)
- Owner, 2026-12-02: wanted a privacy pop-up. The site has no cookie or tracker to consent to, so it is a notice:
  "No cookies. No trackers. This website stores nothing on your device.", a Privacy Policy link and "Got it".
- `site/pages/layout.mjs notice()` (the last element of every site page, after the footer; `role="region"`,
  `aria-label="Privacy notice"`), `site/static/notice.js` (external, deferred; hides it in memory only), `.notice` in
  `site/css/site.css` (sticky at the bottom of the window, Soft tokens, no animation; rests under the footer at the end
  of the page so nothing is behind it; `scroll-padding-bottom` keeps a focused link clear of it; static in a very small
  or much-enlarged window).
- Without JavaScript the bar stays and its button (shipped `hidden`, revealed by the script) never shows.
- Not on `/legal/*` or in the app. `public/legal/privacy.html` "This website" names the second script.
- Front page with the bar: 459 words at 390 px (467 at 1280 px); the bar adds 15 words and, at the end of the page,
  its own height (122 px at 390 px, 62 px at 1280 px): 6,174 and 4,236 CSS px in all.
- Tests: unit (every page has it once, last, not a dialog; the script stores and sends nothing and runs as described;
  not on the legal pages), `e2e/site.spec.mjs` (visible, takes no focus, clear of the footer at the end, Got it hides it
  and stores nothing, back on reload), `e2e/site-wcag.spec.mjs` (last Tab stops, Enter hides it, nothing focused sits
  behind it, an edge in forced colours; its text may lie over the page, so the overlap check compares its lines only
  with each other), `e2e/site-axe.spec.mjs` (audited with the bar showing; contrast measured at the end of the page,
  where the bar covers no other text).
- Verification on the final tree (2026-12-02): lint 0 errors / 23 warnings; unit 771/771 (one test added for the
  notice); backend 148/148; build ok with the stamp exactly once in dist; e2e 141/141; axe 82/82.
