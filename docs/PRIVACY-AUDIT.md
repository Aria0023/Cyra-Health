# Cyra privacy audit

This file records the privacy audit that the build spec's production checklist (section A12) asks for: every privacy statement Cyra makes was checked against what the build actually does. It is written for the product owner and for counsel reviewing the draft legal documents in `docs/Cyra-Legal-Documents.docx`. It describes the code as of 23 October 2026 (build stamp BUILD 2026.10.07-D; the L11 section is the latest change).

## How the audit was done and what it found

**What was checked.** Every privacy statement a user or reviewer can read: the web app's screens, the iOS and Android permission text, the iOS privacy manifest (PrivacyInfo.xcprivacy) and Android metadata, and notification text. The first audit also covered the docs, code comments and the draft legal documents.

**How.** Each statement was traced to the code that makes it true or false, and judged twice: as written, and as a reasonable user would understand it. Each finding went to an independent reviewer who tried to refute it, and only findings that survived were fixed. The final pass added a severity gate: a finding had to be fixed if it could give a user a wrong idea of what leaves the device, who receives it or how long it is kept.

**First audit: 571 statements.** 221 on web app screens, 38 in native screens and permission text, 39 in store metadata, 6 in notifications, 129 in docs and code comments, and 138 in the legal draft.
- 320 were false or misleading on at least one reading. 150 of those were plainly false.
- 16 could not be settled from code. Most were promises about future conduct in the legal draft.
- All 218 findings outside the legal draft were assigned to fixes: 28 changes to behavior, copy, native metadata and docs.
- The 102 findings in the legal draft were not edited, because the draft is waiting for attorney review. They are summarized below as 17 items.

**Final pass: 163 statements** in the changed build: every user-visible claim in the web app, the permission text, the privacy manifest and notifications.
- The reviewer upheld 2 material findings, and both were fixed:
  - Restore: the screen implied a restore replaces everything. In fact, a wearable connection that is on the device but not in the backup stays connected and keeps syncing through Cyra's server. The restore screen now says so.
  - Registration step 1 said that turning a feature off erases its data from Cyra's server, and that Cyra keeps asking until the server confirms. That was true for browser reminders but not for Fitbit/Garmin/Whoop. Now Cyra remembers a failed disconnect on the device and retries it until the server confirms. Meanwhile the wearable row shows a note, and Delete everything ends the connection too.
- 10 more were judged minor. They fell below the gate and did not have to be fixed.
- A second round re-checked the 2 fixes and found nothing.

After the final pass, the longer on-screen notices were split into a short summary with a details panel underneath ("Exactly what's sent", "Exactly what's kept"). That rewrite got its own check:
- 255 statements in the rewritten screens were traced to the code again, panels included. A separate sweep compared each screen with its pre-rewrite text, looking for any detail the rewrite dropped. It found 2 candidates; on review, both were still stated elsewhere in the same flow.
- No material findings. 13 were minor. 8 of those were wording fixes, and they were made. Among them: restore names Oura and Fitbit/Garmin/Whoop; a failed disconnect says Cyra got no answer rather than that it couldn't reach the server; the Delete everything result no longer claims waiting readings were collected; Ask says AI answers are labelled; the weekly counts footer says each phone or browser counts once a week.
- The other 5 need code changes rather than wording, and are left to the final review. They cover a phone reminder cancel that fails during Delete everything, a weekly-count flag edited across midnight, and restoring a connection that was ended after the backup was made.

This document quotes the current wording.

### Verification

Run on the final tree before commit:
- `npm run build` passes, and the bundle carries the stamp BUILD 2026.10.07-D. `npx cap sync` passes.
- ESLint: 0 errors (2 warnings for unused variables in `src/App.jsx`).
- `cd backend && npm run smoke:all`: all passed, including the production smoke test (exactly five modules mounted, secrets never logged, everything else 404).
- Emulated phone bridge (iOS and Android plugin calls against the production bundle, three builds: with a server, without one, and with policy links): 240 checks, all passed.
- Live web test against the real backend in production mode, with mock identity providers and mock Oura and Terra: 164 passed, 0 failed.
- axe-core (WCAG 2.0/2.1 A and AA plus best practice) on 28 screens, run twice (panels closed, then every panel open): 0 violations.

Not run: native compilation. Xcode and the Android SDK aren't available in the build environment, so the Swift and Kotlin code was checked by reading and against stubs only.

## Decisions for the product owner

Each of these was settled with a default so that the build is truthful today. If you change one, the copy must change with it. Several depart from the registration table in the build spec (section 4.2), which still lists a password, a required email and a required ZIP. Update the spec to match what you decide.

1. **Splash promise.** Keep the absolute "Your health data stays on your device — always", or state it precisely?
   - Applied: precise wording. The other option was to keep "always" and remove every server path for health data (Ask AI, weekly counts, Oura, Fitbit/Garmin/Whoop).
   - The build now: the splash says "Your health log lives on your device. Nothing about your health leaves it unless you turn on a feature that tells you exactly what it sends."
   - Recommendation: keep it. The spec requires the counts, the wearable hub and the AI proxy, so "always" can't be true while they exist.
2. **Anonymous Mode.** Drop the promise "If anyone ever demands we identify you, we can't"?
   - Applied: dropped. In its place, the app says no profile is kept and that the server sees the device's internet address.
   - The build now: the sentence is gone. The Device step's (step 2 since L11) "What Cyra's server sees" panel says Anonymous Mode skips name and email, Cyra keeps no account or profile in either mode, and "our server and its host see your device's internet address and app or browser type when the app connects. Cyra's own code doesn't keep the address."
   - Recommendation: keep this for now. Before making a stronger promise later, use infrastructure that doesn't see or log addresses (an oblivious relay, no address logging at the host) and re-verify. Cyra can't promise how infrastructure it doesn't control responds to legal process.
3. **Ask Cyra.** Keep an opt-in AI fallback, or ship the written library only?
   - Applied: library first, AI only by explicit opt-in on each device, question text only. Until an exact retention period is confirmed, the copy says Anthropic keeps questions "for a limited time under its own terms".
   - The build now: `src/lib/askLibrary.js` answers on the device with no network call. The AI checkbox is off by default and appears only when the build has a backend. A restored backup never turns it on. Only the typed question (up to 500 characters) is sent, with no name or life stage. The backend forwards it to Anthropic and stores nothing.
   - Recommendation: keep it, and sign a data processing agreement plus zero data retention with Anthropic before launch, so the disclosure can state an exact retention period.
4. **Weekly counts window.** Show last week's closed counts or the live current week?
   - Applied: the last closed week.
   - The build now: the app asks for every life stage at once with no stage in the request, and the server returns the last closed ISO week. A count stays hidden until it reaches 50 contributions.
   - Recommendation: keep it. Live counts would let someone see a single contribution arrive.
5. **Fake contributors.** Make weekly counts resistant to scripted contributions (app attestation)?
   - Applied: no attestation. Tallies are only rate-limited (30 a minute per address, 600 a minute overall), and the numbers are labeled "contributors" and "contributions", not people.
   - The build now: Home shows "contributors logged …" and "shows once 50 contributions are counted". The heading still says the counts come "from people who share counts".
   - Recommendation differs: before marketing the counts as people, add App Attest and Play Integrity on phones and drop web tallies. Without them anyone can create contributions, so the 50 threshold is a display rule, not a guarantee about people.
6. **Research.** Run real named studies with per-study consent?
   - Applied: no studies now. The only choice is "Share anonymous weekly counts".
   - The build now: that toggle appears on the consent step and in Settings, off by default. No study screens exist.
   - Recommendation: keep it. No studies exist, and the old copy promised per-study consent that wasn't built.
7. **Email on the Device step** (step 1 before L11, step 2 since). Optional or removed?
   - Applied: optional, labeled as kept on the device.
   - The build now: the field's accessible name is "Email (optional, kept only on this device and in backups you save)"; since UI O1 the placeholder reads "Email (optional)" and the clause "Kept only on this device and in backups you save." is a visible helper line under the field. Anonymous Mode hides both. No code sends it anywhere.
   - Recommendation differs: remove the field unless a feature will use it soon, since nothing reads it.
8. **ZIP.** Optional or removed?
   - Applied: optional, described truthfully; since L11 it is no longer asked at registration at all, only in Settings → About you → Age and ZIP.
   - The build now: "ZIP is optional and stays on this device. Cyra doesn't use it yet and never sends it anywhere." Backups leave it out.
   - Recommendation differs: remove it until a local feature uses it. It is unused, and combined with other details it can help identify someone.
9. **Care shelf brands.** Show real company names (such as Midi Health) with a "Partner" label?
   - Applied: hide the Partner label and the commission line until signed agreements exist, and keep the names as illustrative listings.
   - The build now: no item is marked as a partner, so no Partner label shows. Every item's partner button is disabled and reads "Partner link coming soon", and no commission wording appears. Real names such as Midi Health still appear. Since UI CC1 each card also has a live "Add to what I'm trying" button; it writes to the on-device `meds` record only (see "UI CC1").
   - Recommendation differs: for any brand without a signed agreement, use clearly fictional placeholders. A real company next to "Partner link coming soon" still implies a relationship that isn't on record.
10. **Backend modules.** Unload the partner, FHIR, organization and admin modules in production?
    - Applied: yes. Production loads only what the shipped app calls.
    - The build now (local-first L4, owner decision D2): `backend/config/app.json` loads only web reminders (push) and AI (ai), what the app's default build calls. Sign-in (oauth), wearables (integrations), weekly counts (pulse) and the encrypted backup scaffold (backup) are present in the code, mounted in development (`config/app-dev.json`), and re-enabled in production by listing them, for a build whose `VITE_FEATURES` offers them (see "Local-first L4"). The other modules run only in the development setup. Production refuses to start without real ADMIN_KEY and AUTH_SECRET values.
    - Recommendation: keep it. Those modules were publicly reachable, some had no authentication, they held demo secrets, and the FHIR and telehealth webhooks would trigger a HIPAA business-associate review.
11. **Minimum age and teens.**
    - Planned default: a 13+ gate, plus an "Under 18" band that hides weekly counts and AI.
    - The build now: not built, and deferred to counsel. There is no age gate, and the age bands start at "Under 25", so the app can't tell a minor from an adult. Since L11 the age band is not asked at registration at all; it is an optional chip row in Settings → About you → Age and ZIP.
    - Recommendation: counsel to choose. A 13+ gate is the minimum consistent with the draft Terms, and the draft policy promises teen protections the app can't apply today.
12. **Publishing the policy, and a release gate.**
    - Planned default: publish the attorney-reviewed Terms and Privacy Policy, link them from the consent checkbox, and fail web and iOS builds when the policy address is empty.
    - The build now uses a softer gate. Web and iOS builds still pass with no addresses set, but print a warning. The consent box then reads "I agree to how Cyra handles my data, as described above", and the screen says the documents aren't published yet. Once VITE_TERMS_URL and VITE_PRIVACY_URL are set, the box reads "I agree to the Terms & Privacy Policy" with links beside it. A production build then fetches each address and fails unless it serves an HTML or PDF document (CYRA_SKIP_POLICY_FETCH=1 skips the check for offline CI). Android release builds fail while `privacy_policy_url` is empty, and it is empty now. Settings has no policy link.
    - Recommendation: publish the documents. Paste VITE_TERMS_URL and VITE_PRIVACY_URL into Render → Environment for the static site (and `.env.local` for phone builds), and set `privacy_policy_url`. Consider failing web and iOS release builds on an empty address too. Agreement to documents people can't read isn't valid consent, and Washington's My Health My Data Act (MHMDA) requires a linked consumer health data policy.
13. **Facebook sign-in.** Keep it?
    - Applied: kept, with a disclosure.
    - The build now: the buttons appear as Apple, Google, Facebook (Apple first). The app says "Apple, Google or Facebook will know you're setting up Cyra." Facebook fills in the name only, and its email is never passed on. Since local-first L4 the providers appear only in builds with the `signin` flag, which is off by default (production mounts no oauth module), so the default build offers no third-party login at all.
    - Recommendation: counsel and owner to decide. Removing Facebook means an ad company doesn't learn that someone tried to sign in to a hormonal-health app, which happens even if she cancels.

## Where the draft privacy policy does not match the build

The legal draft is marked for attorney review and was not edited. These are the statements counsel needs to rewrite before publishing; the policy must describe the build exactly.

1. **Policy says:** §1 'Our servers do not receive your raw health entries' / §5 'None of these include your raw health entries' / §3.1 'Our servers do not receive it in identifiable form'  
   **The build does:** Some opt-in features send health information to Cyra's server: the Ask question (forwarded to Anthropic), the life-stage group and yes/no symptom flags in weekly counts, Oura readings passing through, and Fitbit/Garmin/Whoop readings held in server memory for up to 7 days. Like any web request, each one carries the device's internet address. The app says so on registration step 1 and in the weekly-counts details on the consent step and in Settings.  
   **Recommended:** List each opt-in flow: what it sends, who receives it and how long it is kept. Say the daily log, journal and Apple Health/Health Connect data are never sent.
2. **Policy says:** §1/§5 'If you enable backup, your data is uploaded only as an encrypted blob… the key stays on your device'; §11 'deleting it in the app… clears any encrypted backup you enabled'  
   **The build does:** A backup is a file the user downloads or shares, and it never goes to Cyra. It is encrypted on the device (AES-256-GCM) with a key derived from a passphrase (PBKDF2-SHA256, 600,000 rounds) that is never stored. It leaves out the ZIP, the age band and browser push addresses. Deleting in the app doesn't touch exported files.  
   **Recommended:** Describe a file the user keeps, encrypted with a key derived from her passphrase. Say Cyra never receives it, and that deleting in the app doesn't delete exported files.
3. **Policy says:** §3.1 'Account information: optional first name, email address, and password'; §10 'account information'; Terms §3 'account credentials'; Terms §11 'delete your account'  
   **The build does:** There is no server account and no password field. Email is optional and stays on the device and in backups the user saves. Anonymous Mode skips name and email. With social sign-in, the provider sends the server tokens, name, email and an account ID. The server drops the tokens and account ID at once; for Apple it first sends Apple's token to Apple's revoke endpoint, asking Apple to end Cyra's access. It holds only the name, plus the email when Apple or Google says it is verified, in memory for up to 5 minutes. Facebook's email is never passed on.  
   **Recommended:** Say Cyra keeps no account. Describe the sign-in hand-off and that the provider learns you use Cyra. Remove the credential and account-deletion language.
4. **Policy says:** §3.1 'Approximate location: ZIP… used to surface local care options and regional averages'  
   **The build does:** ZIP is optional, unused, never sent and left out of backups. The server's web reminder record stores the browser's time zone.  
   **Recommended:** Say ZIP stays on the device, unused. Disclose that web reminders store the time zone.
5. **Policy says:** §3.1 health categories list (medications yes/no only)  
   **The build does:** The app also stores named medication and supplement trials, an intimacy and relationship log, appointments, journal entries, pregnancy kick counts and wearable readings. With the POTS add-on it also stores heart rate and blood pressure readings, medicine names and times, fainting episodes, symptoms, drinks and salt, and exercise sessions with how she felt after them, her answers about crashing after effort and about a clinician's OK to exercise. The POTS report and spreadsheet she can export are unencrypted files she makes and sends herself.  
   **Recommended:** List all of these categories.
6. **Policy says:** §3.2 'device type, OS version, app version, crash and performance diagnostics'; 'Usage information: features used'  
   **The build does:** There are no analytics, crash-reporting or usage SDKs. Cyra's server and its host see each request's IP address, user agent and origin. The host (Render) keeps request logs. Cyra's own code keeps only a salted hash of the address, for about a minute, for rate limiting.  
   **Recommended:** Replace with network information (IP address, user agent, request time) and how long the host keeps logs. Remove the diagnostics and usage claims.
7. **Policy says:** §4/§9 'send you the notifications and emails you have chosen (see Section 8)'; 'reminders and insights through… push and, if you opt in, email'; unsubscribe link in each email  
   **The build does:** Cyra sends no email, and the consent step has no email option. Reminders are generic ("Time for your 30-second check-in."). Phones schedule local notifications. The web uses push, and the server stores the push address and keys, reminder days and time, time zone and the last day a reminder went out. The cross-reference should be Section 9.  
   **Recommended:** Describe generic reminders only, phone versus web, what the server stores, and that no email is sent. Fix the section number.
8. **Policy says:** §5 'What our servers do receive: account basics (such as email…), app diagnostics, and… an anonymous referral token'  
   **The build does:** None of those are received. The real list: the sign-in hand-off; opt-in weekly counts; opt-in Ask questions; the web push address, keys, schedule and time zone; Oura readings in transit and Oura tokens while connecting (up to 5 minutes); Fitbit/Garmin/Whoop readings held for up to 7 days; and the IP address in host logs, plus a salted hash of it in rate limiting for about a minute.  
   **Recommended:** Replace with the complete, accurate list.
9. **Policy says:** §1/§6 partner referrals 'anonymous referral token… so we can be credited'; Terms §5 commission  
   **The build does:** No partner tap-through exists. The Care tab shows no Partner label, and each item's button is disabled ("Partner link coming soon"). The referral module, which stored a user reference with codes and partner patient hashes, runs only in the development setup. Production doesn't load it.  
   **Recommended:** Say Cyra currently sends partners nothing. Add referral language only when a reviewed flow ships.
10. **Policy says:** §6 service providers 'host our servers, send our emails and notifications, and provide security and analytics'  
    **The build does:** The actual recipients are Render (hosting), Anthropic (opt-in Ask AI), Terra and Oura (connections the user chooses), browser push services (web reminders), and Apple, Google and Meta (sign-in). There are no email or analytics vendors. Fonts are bundled with the app, so no font service is contacted.  
    **Recommended:** Name each recipient, the data it gets and how long it keeps it.
11. **Policy says:** Research §1-§4: per-study consent, named studies, recognized de-identification, partners bound by contract, 'Turn participation on or off… in Settings', research summaries, contact placeholder  
    **The build does:** There is one opt-in, "Share anonymous weekly counts", on the consent step and in Settings. There are no studies, no research partners and no summaries. De-identification is aggregation: a weekly count shows only once it reaches 50 contributions. That is a display rule, not proof of 50 different people.  
    **Recommended:** Rewrite as "anonymous weekly counts". Describe what is sent and the threshold, keep per-study language for the future, and fill in the contact.
12. **Policy says:** §7/§8 rights request channel '[privacy request email/link]'; verification and timelines; directing processors to delete  
    **The build does:** No request channel exists. Cyra's server holds little: turning reminders off deletes the push record, and Delete everything ends the Oura and Terra connections or tells the user what didn't end. Questions already sent to Anthropic and counts already added can't be deleted for one person. The app says so on the consent step and before Delete everything.  
    **Recommended:** Add a real contact. Explain what can and can't be deleted and why: no account, aggregate counts, processor retention.
13. **Policy says:** §8 MHMDA 'collect… only with your consent'; §7 'Cyra already limits itself to this'  
    **The build does:** Every server flow that carries health information is now an explicit opt-in, explained where it is turned on. There is still no separate MHMDA consent screen, and no consumer health data policy is linked. The consent step says the documents aren't published yet.  
    **Recommended:** Counsel to confirm whether the per-feature opt-ins satisfy MHMDA, or add a standalone consent, and link the policy.
14. **Policy says:** §10 'encryption in transit and at rest, access controls and least-privilege access, and monitoring'  
    **The build does:** TLS ends at Render's edge. The server's files (weekly count totals and web push records) are plain JSON on Render's temporary disk, so a redeploy or restart erases them (web reminders come back when each user next opens Cyra; the weekly totals start over). Whether to pay for a persistent disk is an open owner decision. Sign-in hand-offs and wearable readings stay in memory. There is no monitoring and no audit log.  
    **Recommended:** Describe the real measures, or implement them before publishing.
15. **Policy says:** §12 children: 'not directed to children under 13… apply additional protections' for minors; Terms 13+  
    **The build does:** There is no age gate. The age bands start at "Under 25", so the app can't tell a minor from an adult. A 13+ gate was planned and is waiting for counsel's decision.  
    **Recommended:** Counsel to choose the minimum age and teen rules. Then build the gate and align the policy with it.
16. **Policy says:** About These Documents: 'HIPAA does not currently govern Cyra'; checklist 'If any clinical-provider… integration is added'  
    **The build does:** The FHIR push and telehealth conversion webhooks are still in the code and run in the development setup. Production doesn't load them.  
    **Recommended:** Keep the statement only while production keeps those modules off, and record the HIPAA assessment.
17. **Policy says:** §13 / Terms §12 notice of material changes  
    **The build does:** There is no in-app notice and no versioned acceptance.  
    **Recommended:** Store the accepted policy version on the device, show an in-app re-consent screen when it changes, and word the commitment to match.

## Store disclosures implied by the build

**iOS privacy manifest** (`ios/App/App/PrivacyInfo.xcprivacy`). Tracking is off (NSPrivacyTracking false, no tracking domains). That is literally true: the app has no analytics, advertising or crash SDK, and fonts are bundled. Every collected type is declared linked to the user, not used for tracking, and used for app functionality only. The plist's comments give the reasons:
- **Health:** weekly-count flags, Ask questions that describe health, Oura readings relayed in real time, and Fitbit/Garmin/Whoop readings held in memory for up to 7 days. Linked because the Terra mailbox is keyed by a reference id that Terra keeps with the connection, and Apple labels each data type as a whole.
- **Sensitive info:** pregnancy, through the pregnancy stage and flags in weekly counts and through Ask questions. The tally alone is unlinked, but Ask text can identify her, so the type is declared linked.
- **Other user content:** the Ask question (up to 500 characters), forwarded to Anthropic. Linked because free text can contain her name or contact details.
- **Email address and Name:** the social sign-in hand-off, held in memory for up to 5 minutes. Declared because the hold outlasts a single request.
- **User ID:** the Terra reference id, a one-way hash of a secret key kept on the device.
- **Other data types:** Oura access and refresh tokens, held in memory for up to 5 minutes while connecting.
- **Product interaction:** the host's log entry for each backend request. The comment says it includes the URL with any query string, the client IP and the user agent. Linked because Terra's return page adds the connection's reference id to a logged URL. The draft said to remove this type; it stays, for that reason.
- **Not collected,** with reasons given: Apple Health data, the encrypted backup, the doctor summary, loading the weekly counts, the welcome sentence, phone reminders, fonts, the sign-in and connect pages themselves, and rate-limit hashes. Also not collected: the POTS log, the POTS report and spreadsheet files, and the appointment PDF from the Report (`cyra-summary-{date}.pdf`, L9) — all built on the device and handed only to the share sheet or a download.
- **Required-reason API:** file timestamps (reason C617.1), used by the Capacitor Filesystem library built into the app.

**App Store Connect.** The App Privacy answers should mirror the manifest. Data Linked to You: Health, Sensitive Info, Other User Content, Name, Email Address, User ID, Product Interaction and Other Data. Data Used to Track You: none. A privacy policy URL (the attorney-reviewed policy) is required. The HealthKit usage text says Cyra never sends Health data to its servers or anyone else, and that the data leaves the device only inside an encrypted backup. That matches the code: the health plugin makes no network calls. Review notes should say the same (Guideline 5.1.3).

**Android.** The manifest requests exactly four Health Connect permissions, all read-only: READ_RESTING_HEART_RATE, READ_HEART_RATE_VARIABILITY, READ_SLEEP and READ_SKIN_TEMPERATURE. The Play Console Health apps declaration must list the same four. App backup is off, and the record is excluded from cloud backup and device transfer. `privacy_policy_url` in `android/app/src/main/res/values/strings.xml` is empty. While it is empty, the Health Connect rationale screen hides its policy button and release builds fail on purpose: `checkPrivacyPolicyUrl` in `android/app/build.gradle` runs before `preReleaseBuild`, `assembleRelease` and `bundleRelease`. Debug builds are not affected.

**Google Play Data safety.** Answers that match the build:
- **Health and fitness** (health info, fitness info): collected, optional, for app functionality, encrypted in transit. It comes from weekly counts, Ask questions, and Oura and Fitbit/Garmin/Whoop readings. Health Connect data is not collected; it stays on the phone.
- **Personal info, name and email:** collected during optional social sign-in and held for up to 5 minutes. The iOS manifest treats this as collection. Answer the same way, rather than "processed ephemerally", unless counsel decides otherwise.
- **Personal info, user IDs:** the Terra reference id.
- **App activity, other user-generated content:** the Ask question. It is optional and goes to Anthropic as a service provider.
- **App activity, app interactions:** consider declaring the host's request logs, to match the iOS Product interaction entry.
- **Oura tokens** have no exact Play category. Counsel to decide whether to list them under "Other info".
- **Device or other IDs:** none. **Location:** none (the ZIP is never sent).
- **Sharing:** nothing is shared for a third party's own use. Anthropic, Render, Terra and Oura act as service providers or at the user's direction. Counsel to confirm.
- **Deletion:** there is no account. Delete everything clears the device and ends server-side reminders and wearable connections. Add the privacy contact once it exists.

**Feature flags (local-first L4).** Everything above describes the `all` feature set (`VITE_FEATURES=all`). A phone release with the default flags (`ai,webReminders`) collects no Name, Email Address, User ID or Oura tokens, its Health, Sensitive info and Other user content types come only from Ask questions, and its HealthKit entitlement, Info.plist Health strings and Health Connect permissions would be unused. The owner must match `PrivacyInfo.xcprivacy`, the entitlements and permissions, and the App Store and Play answers to the release's `VITE_FEATURES` (or ship phones with `wearables` and its backend module). See "Local-first L4".

**Web.** California law (CCPA/CPRA) requires a notice at or before collection, and MHMDA requires a linked consumer health data policy. Today the consent step links the Terms and Privacy Policy only when VITE_TERMS_URL and VITE_PRIVACY_URL are both set. Otherwise it says they aren't published yet, and the checkbox covers only what the screen says. Settings → Privacy & your data has no policy link. Add one there.

## Data flows the app does not mention yet

These are real and not yet disclosed in the app. Most belong in the privacy policy; some may deserve a product change.

- **Host request logs.** Render keeps a log entry for every backend request. According to the iOS manifest, the entry records the full URL with any query string, the client IP and the user agent, and Terra's return page puts the connection's reference id into a logged URL. Step 1 says the server and its host "see" the device's internet address, but nothing says the host keeps logs or for how long. Confirm the contents and retention with Render.
- **Anthropic retention.** The app says Anthropic keeps Ask questions "for a limited time under its own terms". The exact period is unconfirmed, and no zero-data-retention agreement is in place.
- **Sign-in history on Android.** The app says Apple, Google or Facebook will know you're setting up Cyra. It doesn't say that on Android the sign-in and connect windows open in the default browser, so their addresses can land in that browser's history, which may sync to other devices.
- **Push services.** Settings says "Your browser's push service delivers the reminder." It doesn't say that the push service (Google, Mozilla or Apple) sees the push address and when each reminder arrives, which reveals the reminder schedule.
- **Screenshots and keyboards.** Android doesn't block screenshots of health screens (no FLAG_SECURE), and iOS shows health screens in the app switcher (no privacy cover). Predictive keyboards can learn journal and Ask text. Nothing in the app mentions this.
- **System backups of web storage.** Privacy & your data says the record is in the browser's on-device database and that a private window erases it, and (since L10) that the app lock doesn't encrypt it. It still doesn't say that system backups of the computer (such as Time Machine) can copy the browser's database, including the Oura sign-in and the Fitbit/Garmin/Whoop connection key.

- **Exported files (the appointment PDF and the POTS report and spreadsheet).** The Report tab's card and the POTS Report section say the file isn't locked and that it goes only where she takes it. They don't list where a copy can end up: the Downloads folder, the Files app, cloud drives, Mail drafts and sent mail, and AirDrop or messaging targets may keep or sync it, under their own terms.

**Now disclosed or resolved since the draft:**
- **Unencrypted web storage (the encryption half).** Settings → Privacy & your data → App lock says, in every state of the lock (L10): "The lock keeps Cyra closed on this device until your PIN is entered. It doesn't encrypt what's stored: anyone with full access to this browser, for example through its developer tools, could still read your record. Only an encrypted backup file is locked with a passphrase." (phone: "…your phone's own passcode is what protects its storage."). System backups remain undisclosed (above).
- **Doctor email drafts and clipboard sync.** The "Backups and files you make" row's Details (L10, every stage but pregnancy) say: "The doctor summary on the Report tab goes only where you take it: a draft in your email app, your clipboard, the share sheet or a printout. Those apps may keep a copy under their own terms."
- **The device's internet address.** The Device step (step 2 since L11) says Cyra's server and its host see it. The weekly-counts details, on the consent step and in Settings, say each request carries it. Cyra's rate limiters keep only a salted hash of it, for about a minute.
- **Terra and Oura.** Each is named before connecting, with what it keeps: Terra keeps data under its own policy, and Oura will know you connected Cyra.
- **Restoring a backup.** The restore screen (`src/components/DataControls.jsx`) and Your data now say that wearable connections in the backup come back unconfirmed until Cyra checks them through its server (Oura straight away; Fitbit/Garmin/Whoop when readings arrive), that one this device is still disconnecting isn't restored, and that connections only on this device stay connected.
- **Partner webhook secrets.** Production refuses to start if the webhook module is turned on without a real secret for each partner. The demo secrets in `backend/config/partners/` are used only in development.

## POTS add-on: statements checked

The POTS add-on (spec section A13) is built in slices on the `feature/pots-tracker` branch. Each slice adds only the statements for what it ships, and adds them here in the same commit. The POTS log is one persisted key, `pots`, inside the on-device record (`src/lib/pots.js`). It is never written into the check-in log, never part of weekly counts, and never sent to Cyra's server or Cyra's AI. Nothing in the add-on makes a network request, on the web included: since the whole-feature review the PDF writer is part of the main bundle, so making a report fetches no file from Cyra's own host either (see "Whole-feature review" below).

### Slice 2: the switch, the tab, persistence, backup, erase and cross-tab

Each statement below was traced to the code that makes it true.

- **Settings → Add-ons, POTS tools, off:** "For a racing heart, dizziness or feeling faint when you're upright, with or without a diagnosis. Adds a POTS tab. Works alongside {stage}. It doesn't change your life stage." True: "Turn on" (`turnOn` in `src/lib/pots.js`) sets only fields inside `pots`, and the tab is inserted after Today in the single tab set of whichever stage she has (`src/App.jsx`). Changing stage keeps `pots` as it is. The sentence names no feature this slice doesn't ship. Later slices add their features to it.
- **On:** "On. Find it in the POTS tab." True: the tab shows exactly while `pots.on` is true.
- **Toast on turning on:** "POTS tools on. Find them in the POTS tab".
- **"Exactly what's kept" under the row:**
  - "Everything you log in POTS tools is stored on this device with the rest of your record, and goes into an encrypted backup if you save one." True: `pots` is in `PERSISTED`, so autosave writes it into the same record document as the check-ins (on the web, since the whole-feature review, also as a second copy in the same IndexedDB store; see "Whole-feature review: integration fixes"), and `exportBackup` encrypts the whole snapshot. The `pots` key appears only inside the ciphertext (checked in the phone test). Since the whole-feature review, while the record isn't being saved (storage driver "memory", "unreadable" or "stale"), this line says so instead (see below).
  - "None of it is part of weekly counts, and none of it is sent to Cyra's server or Cyra's AI." True: `eventsForDay` reads only check-in fields, and no POTS id equals a weekly-count flag id (unit-tested). `runAsk` still sends only `{ question }`. No POTS source file calls `fetch`, `apiPost`, `apiGet`, `contribute(`, `sendBeacon`, a WebSocket or a browser storage API, or imports Cyra's api, pulse, storage, notifications or wearables modules. A source grep in the unit tests checks exactly these files: `src/lib/pots*.js`, `src/screens/PotsScreen.jsx` and everything under `src/components/pots/` (which holds the Settings switch, `PotsAddon.jsx`, and will hold each later slice's components). A POTS change reaches the record only through App's `setPots`, which the record autosave writes to this device.
  - "Turning POTS tools off hides the tab and keeps what you logged, unless you choose to erase it." True: `turnOff` changes only `on`. Erasing is a separate, confirmed choice.
- **Turn-off card:** "Turn off POTS tools?", "Hide the POTS tab (keep my POTS log)", "Hide it and erase my POTS log", "Cancel". The toasts are "POTS tab hidden. Your POTS log is kept" and "POTS log erased and the POTS tab hidden".
- **Erase confirm:** "Erase your POTS log from this device? Standing tests, drinks and salt, symptoms, triggers, episodes, medicines, movement, your goals, your plan and visit questions, the symptom and trigger names you added, your drink and salt buttons, and what you told Cyra for your report all go for good. Only display choices stay: units, paper size, Simple view, which cards show, the order of Cyra's own symptom chips, your stand-test setup, the teen threshold setting and whether notes and cycle details go in reports. Your check-ins aren't touched. Backups you saved earlier still have it." True: `eraseLog` resets every listed field and keeps only those display settings, plus the switch and setup state. It starts a new epoch, so another open tab can't merge the erased entries back (tested across two tabs). A unit test puts a marker string in every free-text field and finds none after erasing. The design's list omitted the symptom-chip order and the cycle-details choice, which `eraseLog` keeps, so they were added to make the list complete.
- **Read-only record:** "Update Cyra to see your POTS log. It was saved by a newer version of Cyra, so this version leaves it untouched." This appears in the POTS tab and in place of the switch. True: a `pots` whose `v` isn't 1 is kept by reference. No action writes it, the merge keeps the stored copy, and autosave and backup carry it as stored. The phone test checks that the disk copy is byte-identical after an autosave and after a relaunch.
- **POTS tab hint:** "Kept on this device. Never part of weekly counts. Cyra can't diagnose POTS; only a clinician can, and good notes make that visit faster." The design's "and ready for your clinician" waits for the report slice.
- **POTS tab contents at this slice:** the heading and the hint only. The first-run card "What would help?" offers only tools whose card or section exists in the build, so at this slice it doesn't appear at all; it arrives with the first tools in slice 3. No POTS section is listed before one exists.
- **Restore, "What a restore changes":** "A backup made before you turned on POTS tools has no POTS log, so restoring it clears the POTS log on this device." True: a restore applies the backup's `pots` literally (owner decision D4) and starts a new epoch. A backup made without the key, or before POTS was turned on, gives an empty, switched-off log. A record saved by a newer build is kept untouched. The existing "It replaces your record here" stays true for `pots`, including against another open tab holding an older log (tested).
- **Weekly counts, "Exactly what's sent":** "Nothing you log in POTS tools is ever part of weekly counts."

Still true and unchanged: "Your check-ins, notes and history are stored …", "Cyra's servers don't keep a copy", the restore footer "It replaces your record here", "Every check-in, note, appointment and setting goes for good" (Delete everything deletes the whole record document, `pots` with it, and on the web clears the whole store, so the second copy of the POTS log added in the whole-feature review goes too), and "One reminder at most" (the add-on adds no notification).

Verified at this slice:
- Unit tests 52/52, covering the turn-on, turn-off, setup, erase, merge and stage-change helpers.
- Build passes with the stamp BUILD 2026.10.07-D. ESLint: 0 errors.
- Phone bridge: the existing 240 checks, plus 81 POTS checks (switch, tab, backup, erase, literal restore with a new epoch, a backup without `pots`, a `v: 2` record, stage changes, the prenatal-team answer cleared on a change into Pregnancy also across a reload at the stage chooser and kept by a restore, keyboard focus through the turn-off and erase cards, Delete everything, and no network request).
- Live web: 164 passed. A new two-tab web test (24 checks) covers turning off, erasing and restoring in one tab while the other is stale, and an erase made while the tab's own save is waiting on storage.
- axe: 0 violations on the existing 28, 28 and 13 screens, and on 42 POTS screen states in three stages, with panels closed and then open. Every POTS target is at least 44 px tall, and POTS primary buttons at least 56 px.

### Slice 3: the daily loop (drinks and salt, symptoms, episodes, medicines, quick log)

Each statement below was traced to the code that makes it true. Every POTS write is a `src/lib/pots.js` action applied through App's `setPots`; the new components live in `src/components/pots/` and are covered by the unit-test source grep (no network, no browser storage, no networked module).

- **Settings → Add-ons, POTS tools, off (changed):** "For a racing heart, dizziness or feeling faint when you're upright, with or without a diagnosis. Adds a POTS tab: drinks and salt, symptoms and medicines. Works alongside {stage}. It doesn't change your life stage." True: those three are what the POTS tab has at this slice (the Today section in `PotsToday.jsx`). The design's clause reads "drinks and salt, symptoms, medicines"; "and" was added so the shorter list is a sentence. The standing test, the exercise plan and the report are still not named.
- **First-run card 1 hint (restored):** "You can change this anytime in POTS settings. Less on screen can help on foggy days." True: POTS settings → "Cards on Today" changes the same `settings.show` keys. The card offers only "Fluids & salt", "Symptoms" and "Meds & supports", the tools that exist.
- **Today footer:** "Saved on this device as you tap. Cyra's server never gets your POTS log, and it isn't part of weekly counts." True: each tap is one functional `setPots` update, which the record autosave writes to this device (IndexedDB or the app's NoCloud file). No POTS code sends anything; the phone test records zero requests to Cyra's server through every Today, Simple view, settings and Home step, and the two-tab web test records none at all. Since the whole-feature review a different footer shows while the record isn't being saved (see below).
- **Medicines footer:** "Cyra keeps only what you enter, such as names, times and your own note. It never suggests a medicine, an amount, or a change to when you take one. That's for you and your clinician." True: `upsertMed`, `logDose` and `setAid` store only her entries (name, kind, planned times, start and stop dates, her note, taken / skipped / worn). Nothing in the add-on proposes a medicine, a dose or a time. The design's "Cyra keeps names and times only" would be false, because her free-text note (owner decision D8) and the dates are kept too, so it was reworded.
- **Medicine list footer:** "Names, classes and a short plain description only. Cyra never suggests a medicine, a dose, or a change." True: `POTS_MED_LIB` holds names, classes and a plain line (e.g. "Helps the body hold on to salt and water"), never an amount (the unit tests' dose regex finds none), and the editor shows exactly those three. The design's "Names only." was widened because the editor also shows the class and plain line (S3 review: the earlier "Names and classes only." left out the plain line).
- **Planned times hint:** "These are for your own plan. Cyra doesn't send reminders." True: times are read only to show the plan, the due slot and the "Took my meds" tile. The add-on schedules no notification. (The design's "Only shown in your plan" was reworded, because the times also show on the medicine card and the Home card.)
- **Reminders line (POTS settings → My plan):** "Cyra doesn't send medicine or drink reminders. The only reminder Cyra can send is your check-in reminder, if you turned it on. If reminders help you, your phone's clock app can set them." True: the add-on has no notification code. The only scheduled notification in the app is the check-in reminder (`src/lib/notifications.js`), whatever its cadence. "One reminder at most" stays true.
- **Sodium hint:** "Cyra never guesses sodium. Copy it from the label or packet." True: a button's sodium is blank until she types it (the sodium question after the first tap, or POTS settings). The one figure that ships is "¼ tsp table salt · about 580 mg sodium", a USDA conversion of the amount the button names.
- **Goals:** "Set these with your clinician. Cyra tracks them; it doesn't choose them." True: goals start blank and are never pre-filled. The guideline Details uses the figure-free text while `GUIDE_VERIFIED` is false.
- **High blood pressure caution:** "You told Cyra you have high blood pressure. Extra salt can raise it further, so please set any salt goal with your clinician." It reads the registration answer on screen only. No POTS write or output uses `regAnswers`.
- **Erase confirm in POTS settings → Delete POTS log:** the same text as the Slice 2 entry, now one shared constant (`POTS_ERASE` in `src/lib/potsConstants.js`). It runs `eraseLog` and keeps the tab on. The phone test checks the text word for word and that the record is empty under a new epoch afterwards.
- **Registration, health step (since L11: Settings → About you → Health background):** the new condition "POTS or dysautonomia" is stored in the registration answers like the others, so "Your answers stay on this device (and in an encrypted backup, if you save one)" stays true. Ticking it never turns POTS on; it only raises the Home offer card once Settings is closed.
- **Home offer card (owner decision D2):** "You mentioned POTS. Cyra can add drinks and salt, symptoms and medicines, all kept on this device." True for the tools it names (as the Today footer). Either button sets `pots.offered`, and the card never returns. The design's version names "a guided standing test", which arrives in slice 4.
- **Home "POTS today" card and the Today link "Log POTS symptoms and drinks →":** display only. "Today's insight" is unchanged, and POTS writes nothing into the check-in record (the phone test checks that the day's check-in entry carries no POTS field).
- **Overlap line:** "Already in today's check-in: … No need to log it twice." It only reads the check-in. The design's clause "your POTS report shows both" waits for the report slice.
- **Safety cards** ("When to get help now", the faint, faint-with-injury, chest and breath cards, the near-faint advice, and the very-fast-heart-rate and very-high-blood-pressure lines on a single reading) use `SAFETY_COPY` word for word. They need clinician sign-off before release (Q1). The single-reading lines use the stand test's own rule (`interruptFor`), so a reading past the input-sanity range but within the plausibility caps (HR 230, 270/130) still shows and announces its card; in pregnancy they add the maternity-team line, as every card does. For Q1 the reviewer should also decide whether pregnancy needs its own severe-range blood-pressure line (160/110), since 180/120 is the non-pregnant AHA crisis threshold. (The whole-feature review added one, pending Q1; see below.)

Verified at this slice:
- Unit tests 56/56 (new: editing a logged item, removing a drink or salt button with a tombstone, raising a symptom, the Simple-view day flag, the exercise-faint pause, the offer flag, near-faint day counting, and the erase confirm against `eraseLog`).
- Build passes with the stamp BUILD 2026.10.07-D. ESLint: 0 errors.
- Phone bridge: the existing 240 checks; the Slice 2 POTS checks (81) with the Settings clause and setup card updated for this slice; and 87 new checks (setup cards, Simple view with the "Took my meds" repeat guard, drinks, undo and the sodium question, symptoms and the chest card, medicines and supports, an episode with a faint announced in the alert node, sleep taken from the check-in, Today's log, fixing up an earlier day, the disk shape of `days` and `meds`, the Home card and Quick log, POTS settings and Delete POTS log, the registration offer, the pregnancy lines, and no request to Cyra's server).
- Live web: 164 passed. Two-tab web: the Slice 2 checks (24) and 14 new ones (drinks logged in both tabs within 400 ms both survive, a removed drink stays removed against a stale tab, a cleared symptom stays cleared).
- axe: 0 violations on the existing 28, 28 and 13 screens, and on 188 POTS screen states in three stages with panels closed and then open. Every POTS target is at least 44 px tall, primary buttons at least 56 px and Simple-view tiles at least 72 px, with no sideways scroll at 390 px. Each of the 27 urgent-card and advice taps put its first sentence in the alert node.

Slice 3 review fixes (no new privacy statement; the medicine-list footer above was reworded so it is literally true):
- A removed plan item (and any item that leaves a settings list) is tombstoned, so the next save's merge and a stale tab can't bring it back. Undo after "I feel bad now" also restores the symptom severities it raised. A dose is never logged at a time that hasn't happened yet, and the medicine button is for the nearest unlogged slot. The Home card's "Took it" has an Undo row. Edits keep stored amounts exactly (oz shown rounded) and keep an intake kind a newer build wrote. An "Other salt" button shows on the Sodium card and asks its sodium once. A brand-new day can be backfilled only within the last 30 days. The goal meter names the day being fixed up.
- Safety: a faint while exercising announces the emergency sentence first (calls made together are joined, never dropped); an edit that makes the near-faint advice appear announces it; single readings past the input range but within the plausibility caps (HR 230, 270/130) show and announce their card, with the maternity-team line in pregnancy.
- Focus never drops to the page when a view swaps in place (IV fields, medicine editor and its confirms, dose time fix, button forms, Delete → Keep it, the Simple-view switches and offer, Undo, Today's log Remove).
- Verified: unit tests 59/59 (new: plan-item removal against its own save and a stale tab, doseTime never in the future, single readings past the input range); build with the stamp; ESLint 0 errors; phone bridge 240 + 81 (S2) + 87 (S3) + 68 new review-fix checks; live web 164; two-tab web 24 (S2) + 20 (S3, including a plan item removed in one tab while the other is stale); axe 0 violations on the existing 28, 28 and 13 screens, on 188 POTS S3 and 42 S2 screen states (44 px probe and all 27 announcements still pass), and on the new states (medicine remove confirm, reading card at HR 230, new-button form, fix-up hint, Home Undo row, pregnancy reading card).

### Slice 4: the guided standing test

Each statement below was traced to the code that makes it true. The test lives in `src/components/pots/` (`StandTest.jsx`, `StandSafety.jsx`, `StandResult.jsx`, `HrChart.jsx`, `TiltNotes.jsx`), so the unit-test source grep covers it: no network call, no browser storage, no networked module. Every test, reading, tilt note and answer is saved only inside `pots` (`pots.tests`, `pots.tilt`, and a faint answer as an episode in `pots.days`), through `src/lib/pots.js` actions and App's `setPots`, which the record autosave writes to this device.

- **Settings → Add-ons, POTS tools, off (changed):** "For a racing heart, dizziness or feeling faint when you're upright, with or without a diagnosis. Adds a POTS tab: a guided standing test, drinks and salt, symptoms and medicines. Works alongside {stage}. It doesn't change your life stage." True: the Stand test section and its runner ship in this slice. The exercise plan and the report are still not named.
- **Home offer card (changed):** "You mentioned POTS. Cyra can add a guided standing test, drinks and salt, symptoms and medicines, all kept on this device." True for the same reason; the test is kept in `pots` like the rest.
- **"Exactly what's kept" (unchanged, re-checked):** "Everything you log in POTS tools is stored on this device …" and "None of it is part of weekly counts, and none of it is sent to Cyra's server or Cyra's AI." Still true with stand tests: they are part of `pots`, never written into the check-in log, and no stand-test code sends anything. The phone test records no request to Cyra's server through four tests, a discard, two relaunches and the landing (the only requests are the app's usual stage-less read of last week's counts at each relaunch, which carries no health data); the two-tab web test records no request at all.
- **Today footer (unchanged, re-checked):** "Saved on this device as you tap. Cyra's server never gets your POTS log, and it isn't part of weekly counts." Still true: each reading is one functional `setPots` update.
- **On-device helpers during a test** (design 8.1): a short tone made on the device with WebAudio (an oscillator, no sound file and no download), a 200 ms vibration through `navigator.vibrate` where the phone supports it (Android; iPhones have no web vibration), and the screen wake lock (`navigator.wakeLock`), asked for while resting and standing and released afterwards. None of them makes a network request. If the wake lock isn't available, the test says "Keep your screen on during the test. Tap it now and then."
- **POTS settings → Stand test → Sound and vibration:** "A short tone, and a buzz on phones that support it, when a reading is due, when it's time to stand and when the test ends." True: the cue plays exactly at those three events, only while the setting is on (default on).
- **POTS settings → "Use the teen threshold (ages 12–19)":** "Results compare with a 40-beat rise instead of 30." True: `standResult` uses 40 with the setting on. Cyra never asks her age; the registration age band is not read.
- **Result ending:** "Cyra compares your numbers with published thresholds (Heart Rhythm Society 2015). It doesn't diagnose. One home test is one snapshot." True: the result is computed by `standResult` at render, compared with the published thresholds named in "How Cyra worked this out" (HRS 2015, Freeman 2011, Fanciulli 2018), and never stored. `POTS_BANNED` finds no diagnostic wording in any result line (unit tests over every result case and stage; the phone test over every runner, result and landing screen it shows).
- **"Some readings were corrected after the test."** True: shown exactly when `edited` is set, which only "Edit readings" sets.
- **Late reading:** "That's fine. Cyra notes the time you entered it." True: it appears only on upright reading cards, and each upright reading stores its real time after "I'm up" (`atSec`); "The numbers" shows it when it was entered more than 45 seconds after it came due. Lying readings store no entry time, so their cards never show the line (S4 review fix).
- **Tilt-table results:** "Cyra just keeps this with your other results so it's in one place for your clinician. It doesn't interpret it." True: `pots.tilt` is stored word for word and no calculation, result, pattern or threshold reads it. Remove asks first ("Remove the {date} tilt-table result? What you typed is removed from your POTS log.", with Keep it), then deletes the note and tombstones it, so another open tab can't merge it back. Like the test confirms, it doesn't claim that backups saved earlier lose it.
- **Running test in another window:** "A test is running in another window or was just interrupted. Check back after it ends." It has no buttons, so a second window can't save or discard a live test. A running test without activity for 30 minutes is marked interrupted (at launch, and by the landing when it looks again); the runner refreshes its test every 5 minutes while she waits, so a live test is never taken for a dead one (two-tab test: 35 minutes at the stand prompt).
- **Discard and Delete confirms:** "Discard this test? Its readings are removed from your POTS log." / "Delete the {date} test? Its readings are removed from your POTS log." True: `deleteTest` removes the test and tombstones it. A linked faint stays in the log unless she unticks "Keep the faint in my log". Neither claims that backups saved earlier lose it.
- **Safety copy** (the safety screen, the solo guidance, the stand-test urgent card, the live interrupt cards, the Stopped screen, the pregnancy lines) uses `SAFETY_COPY` and the design's text word for word. It needs clinician sign-off before release (Q1), as do the result wording and the interrupt thresholds. `GUIDE_VERIFIED` stays false.

Still true and unchanged: the POTS tab hint, "One reminder at most" (the cue plays only during a test she is running; the add-on schedules no notification), and every weekly-count disclosure (no stand-test field reaches `eventsForDay`).

Verified at this slice:
- Unit tests 67/67 (new: the rest and upright schedules, BP only at 1, 3, 5 and 10, `savedUpTo`, `testTrend`, `median`, `removeTilt` with a stale tab, the runner's writes, the 30-minute interrupted rule, and `POTS_BANNED` over every result line in three stages with and without the teen setting).
- Build passes with the stamp BUILD 2026.10.07-D. ESLint: 0 errors.
- Phone bridge: the existing 240 checks; the S2 (81), S3 (87) and S3 review (68) POTS checks, with the Settings clause, setup choices and offer copy updated for this slice; and 110 new checks (scenario 8 steps 3-5: takeover, gates, solo answer, setup, due-card focus never on an input, crisis and Recheck, stand prompt and nudge, upright readings, finish, the result "rise of 36 … at minutes 5 and 10", Vision dimming → Stopped → faint Yes announced → one linked episode, heart-rate fall, HR 175, Discard, Chest pain straight to Stopped, reload → running card with no actions → 31 minutes later interrupted with Keep it / Discard, Edit readings → "edited", disk shape, single readings, tilt notes, the Home route, the teen setting, the rhythm line, the pregnancy variant).
- Live web: 164 passed. Two-tab web: the S2 (24) and S3 (20) checks, and 17 new ones for a test running in one tab.
- axe: 0 violations on the existing 28, 28 and 13 screens, on 188 POTS S3 and 42 S2 states, and on 261 new S4 states in three stages (every runner state, every result kind, the landing with its confirms, settings, Home). Every target in the POTS tab and the runner is at least 44 px and Stop at least 56 px; the sticky Stop is inside the viewport in every running phase at 320×568 and 390×844 (72 checks), and the top Stop stays in view with the viewport 260 px shorter and a field focused; a reading that comes due focuses its card heading, never an input (42 checks); every interrupt and urgent card put its first sentence in an alert node (21 taps).

S4 review fixes (no new privacy statement; the two changed lines above were re-checked):
- A safety card raised by the last reading of a phase now stays until she answers it; the phase moves on only after "I feel okay, continue" (Recheck reopens the reading). Feel chips tapped on a reading card are saved in the test at once, so a skipped reading, a Stop or Chest pain keeps them. The test ends at 10:30 upright even with a reading card open. Confirms take focus once; dismissing a safety card moves focus to the open reading card or the heading. A result with fewer than two upright readings shows "—", not a rise. "Edit readings" has a visible label on every box.
- Verified: unit tests 67/67; build with the stamp BUILD 2026.10.07-D; ESLint 0 errors; phone bridge 240 + S2 81 + S3 87 + S3 review 68 + S4 112 (tilt Remove now confirms) + 57 new review-fix checks (interrupts at minute 10 in both schedules and at the last lying reading, Recheck, chips kept on skip, stop and chest pain, focus after continue and on every confirm across redraws, the 10:30 stop with a card open, "—" for one upright reading); live web 164; two-tab web 24 + 20 + 17; axe 0 violations on the existing 28, 28 and 13 screens, 42 S2 and 188 S3 states, and 285 S4 states (adds the tilt Remove confirm, an interrupt held at the last reading, the 10:30 stop with a card open), with 27 announcements, 102 Stop-visibility and 42 due-focus checks all passing.

### Slice 5: the clinician report (PDF, spreadsheet, summary) and the privacy wording for files

Each statement below was traced to the code that makes it true. The report is built on the device by `src/lib/potsReport.js` (the model, the spreadsheet, the summary and the PDF layout) and `src/lib/pdf.js` (a small PDF writer with no dependency and no font file; loaded in its own chunk at this slice, bundled with the app since the whole-feature review, so making a report fetches nothing). `src/lib/files.js` hands the file to a web download or the phone's share sheet. None of these files makes a network request or uses browser storage (unit-tested source grep). The report reads only the POTS log, the life stage, her choices on the Report section and, only while "Cycle or pregnancy details" is ticked, the related symptoms of her check-ins. It never receives registration answers or wearable readings (a unit test feeds both in and gets byte-identical files, and `potsReport.js` doesn't mention either).

- **Settings → Add-ons, POTS tools, off (changed):** "For a racing heart, dizziness or feeling faint when you're upright, with or without a diagnosis. Adds a POTS tab: a guided standing test, drinks and salt, symptoms, medicines and a report for your clinician. Works alongside {stage}. It doesn't change your life stage." True: the Report section ships in this slice. The exercise plan is still not named.
- **"Exactly what's kept" (new line):** "A report or spreadsheet you make is an ordinary file, not locked with a passphrase. It goes only where you save or send it." True: the PDF and CSV are plain files (no passphrase, decision D15). On the web they are a browser download; on a phone they are written to the app's cache, handed to the share sheet and deleted when the share ends (also on cancel and error), and any copy left by a killed share is removed at the next launch and by Delete everything and Start over (`sweepBackupCache` now matches `cyra-report-{date}.pdf` and `cyra-data-{date}.csv`; phone test: planted files removed, other files kept). Cyra sends nothing itself.
- **POTS tab hint (restored):** "Kept on this device and ready for your clinician. Never part of weekly counts. Cyra can't diagnose POTS; only a clinician can, and good notes make that visit faster." True now that the report exists.
- **Report section hint:** "Make a report to send or print. Cyra itself sends nothing; the file goes only where you take it." True: every output is started by her tap and leaves only through the download, the share sheet, the clipboard or a `mailto:` draft. The phone test records no request to Cyra's server through every report step, and the web test sees no request leave the page's origin.
- **Fixed line (changed in the whole-feature review):** "Readings Cyra gets from a connected watch, ring or health app aren't included in this report or spreadsheet. Heart rates and blood pressures you type in yourself are, even if you read them off a watch." (It read "Watch and ring readings aren't included in this report or spreadsheet.", which was false for a stand test measured with "Measuring with: Watch": the PDF test row prints "Watch" and the CSV `device=watch` next to the heart rates she typed.) True: no wearable reading is an input to the report (unit test with wearable rows passed in; phone and web tests with seeded readings of 58 and 47 find neither in the PDF or CSV). It has no "kept on this phone" clause, because on the web some readings pass through or wait on Cyra's server (Oura, Terra).
- **Warning card:** "This file isn't locked. Anyone who gets it can read it. Send it straight to your clinician or their patient portal, and avoid group chats or shared folders." Shown every time, with no way to dismiss it.
- **WinAnsi line:** "Some characters you typed, such as in your own symptom or medicine names, can't be shown in the PDF and will appear as '?' or be left out. The spreadsheet keeps them exactly." Shown only when some text in the report can't be drawn with the PDF's built-in fonts. True: the PDF uses Helvetica with WinAnsi; other characters become "?" and emoji are left out, while the CSV is UTF-8 (web test: "眩暈 spells" is "?? spells" in the PDF and exact in the CSV). The design's wording said only "will appear as '?'"; emoji are removed, so "or be left out" was added.
- **Include rows:** "Stand tests, single readings and tilt-table results", "Symptoms, ratings and episodes", "Fluids and sodium", "Medicines and supports", "Cycle or pregnancy details" (remembered, on by default) with "Untick to leave out your life stage, pregnancy and the symptoms your check-ins also logged.", "Notes I typed" (remembered, off by default) and "Put my first name on it" (off each time; shown only when she gave a first name and isn't in Anonymous Mode). True: unticked parts are not in the PDF, the CSV or the summary, and neither is a generated visit question drawn from one (the stand-test, lying-down blood pressure and heart rate, and blood-pressure-drop questions follow the first box, the fluid-goal question the fluids box, the pregnancy-medicines question the medicines box; unit test that no stand-test number is left in any output with the first box unticked). With cycle details unticked there is no life-stage line, no "Pregnant", no pregnancy note on the stand tests, no "pregnancy" as what came just before her symptoms (from For your report), no check-in overlap and no stage-based question, and the check-in isn't even read (unit test). With cycle details ticked in pregnancy, the Standing tests section carries the stand-test result's pregnancy note, the spreadsheet marks each test's threshold as from studies outside pregnancy, and the summary gives the rise with "outside pregnancy, clinicians use 30" instead of a yes or no. Typed notes (day, episode, test, IV and medicine notes, and what she typed about a tilt-table result) appear only with "Notes I typed", and never in the summary or email. The design's "tilt notes" label was changed to "tilt-table results", and the text she typed about one follows "Notes I typed" (the design's spreadsheet marked it as a note), so neither box says less than it does. The design's hint also named "cycle days"; the report has none until the Patterns slice, so the hint doesn't mention them yet.
- **File names, title and subject:** `cyra-report-{date}.pdf`, `cyra-data-{date}.csv`, the share-sheet titles "Cyra report" and "Cyra spreadsheet", the PDF's document title "Cyra report", and the email subject "My health log summary ahead of my appointment" (plus her first name only if ticked). None names a condition. The condition is named inside the files and in the email body and copied summary ("Here is a short summary of my POTS log…", design 6.4), which the screen shows in full in the Summary preview before she sends or pastes it; a mail app may show the first lines of the body in its lists and notifications. The screen shows the email's subject line.
- **PDF header:** "Made with the Cyra app on {date} from the patient's own entries, measured at home with her own devices. Not a medical-device record. Not a diagnosis. Thresholds quoted from HRS 2015 and Freeman 2011." Every page ends "Page n of m · Cyra · Observations, not a diagnosis." Every report string is checked against `POTS_BANNED` (unit tests in three stages).
- **PDF medicine footer (changed from the design):** "Medicine names and times are as she entered them. Cyra never suggests a medicine, a dose or a change." With notes included: "Medicine names, times and notes are as she entered them. …". The design's "Cyra records names and times only. It does not record or suggest doses." is false, because her own medicine note (D8) can hold a dose and is kept.
- **Questions for my next visit:** generated from POTS data and app state only (the onset month she typed in POTS settings, never the registration age band), plus her own (up to 10, removed ones tombstoned). Life-stage questions go into files only with cycle details ticked, and a question drawn from an unticked part (stand tests, fluids, medicines) stays out too; the screen says so in both cases.
- **POTS settings → For your report:** "Used only in the report you make on the Report section. All optional." True: status, onset month, what came before and other conditions are read only by `reportModel`. Paper size: "Not chosen: Letter if your device is set to US or Canadian English, A4 otherwise." (`paperFor`).
- **Toasts:** web "Report downloaded. It's in your browser's downloads" / "Spreadsheet downloaded. It's in your browser's downloads" (the design's "It's in your Downloads folder" assumed where the browser saves); phone "Report ready. Choose where to send it"; "Summary copied. Paste it into your message"; "Handing off to your email… If nothing opens, use Copy summary text instead."; "Copy blocked. Select the text in the preview below". Share errors: "Couldn't open the share sheet on this phone" / "Sharing didn't finish. Check whether the file arrived". Cancel shows no toast.
- **Today:** the overlap line again ends "…; your POTS report shows both." but only while "Cycle or pregnancy details" is ticked (otherwise the report doesn't show both). The note hint "Goes in your report only if you include notes." is back.
- **Report tab pointer:** "Your POTS report (standing tests, drinks, medicines) is on the POTS tab." Shown only while POTS tools are on. The doctor email (`buildEmail`) is unchanged.
- **Registration, consent step (changed):** "Doctor sharing happens only when you send it or save a file yourself." and "Taking it out yourself means a doctor summary you open in email or copy, a POTS report or spreadsheet you save or share, which isn't locked, or a backup file you save, which stays locked with your passphrase." "Your age band, plus an optional ZIP. Both stay on this device." stays true: no POTS output reads either.
- **Your data → What can leave this device (new; reworded in the whole-feature review):** "Files you make yourself, like a POTS report or spreadsheet, go only where you save or send them. They aren't locked with a passphrase and never include readings Cyra gets from a connected watch, ring or health app." (It read "…never include watch or ring readings.", false for a test measured with a watch, as for the fixed line.)
- **Delete everything (changed):** "Every check-in, POTS log, note, appointment and setting goes for good." and, under "More about deleting", "Report files you already saved or shared aren't on this device's record. Delete them wherever you put them."
- **Code comments:** the App.jsx egress header lists user-started file exports; the `finishOnboarding` comment and the registration comments say the stage leaves in a POTS file only with cycle details ticked, that no registration answer goes into one, and that the first name is added only if she ticks it. The legal draft (`docs/legal/*`) is not edited: counsel should describe user-made, unencrypted exports and the new stored categories (item 5 above; attorney review required).

Still true and unchanged: "Cyra's servers don't keep a copy", HomeScreen's wearable statements, `wearables.js`, the iOS HealthKit text and the Android Health Connect rationale (no wearable value reaches an export), the restore footer, the Today footer, "One reminder at most", and every weekly-count disclosure (nothing in the report reaches `eventsForDay`).

Verified at this slice:
- Unit tests 86/86 (19 new in `src/lib/potsReport.test.mjs`). Build passes with the stamp BUILD 2026.10.07-D, and the PDF writer is its own lazily loaded chunk (since the whole-feature review it is in the main bundle). ESLint: 0 errors. The built bundle has no dose figure near any medicine name.
- Phone bridge: the existing 240 checks; the S2 (81), S3 (87), S3 review (68), S4 (112) and S4 review (57) POTS checks, with the Settings clause, Details and tab hint updated for this slice; and 72 new checks (the consent-step, Settings, Your data and Delete everything wording; the disabled state; Share PDF and Share spreadsheet through the cache, the share sheet and deletion, also on cancel; pdftotext of the shared file; the CSV header, BOM and rows; no wearable value, note or name unless ticked; cycle details off; her own questions; For your report and Letter paper; the Report tab pointer; the launch sweep; pregnancy; no request to Cyra's server).
- Live web: 164 passed. POTS web: S2 (24), S3 (20), S4 (17) and 17 new checks (downloads named `cyra-report-2026-10-08.pdf` and `cyra-data-2026-10-08.csv`, pdftotext of the title and footer, the exact CSV header, the clipboard summary, the WinAnsi warning, the PDF writer loaded only on the first tap, no request leaving the page's origin).
- axe: 0 violations on the existing 28, 28 and 13 screens, on 42 S2, 188 S3 and 285 S4 POTS states (all their probes still pass), and on 58 new S5 states in three stages with panels closed and open (the Report section empty, seeded, with questions, notes, name, cycle details off and the WinAnsi warning, the PDF preview, POTS settings with For your report, Today with the overlap line and note hint, Settings, Delete everything, the Report tab pointer). Every POTS target is at least 44 px and the export buttons at least 56 px, with no sideways page scroll at 390 px.

Unit tests cover the CSV (BOM, CRLF, quoting, the formula guard on "=SUM(A1)" and "-5 note", bare numbers), notes and name only when ticked, cycle details off, registration isolation (byte-identical PDF, CSV and text across age bands, ZIP and conditions), wearable exclusion, edited tests, a linked faint listed once, `POTS_BANNED` over all report text, and the PDF writer (AFM widths within 0.5 pt, wrapping inside its box, valid xref offsets, deterministic bytes, page breaks with a repeated header, pdftotext of the title, a reading and the footer).

S5 review fixes (the Include-rows and visit-question statements above were widened to say exactly what they now do):
- Fixed: generated visit questions follow the Report parts they draw on. The stand-test questions (the rise, lying-down blood pressure and heart rate, the drop) stay out of every file while stand tests are unticked, and the screen says so. Before, a stand-test number could reach the PDF with that box unticked. "Pregnancy" as what came just before her symptoms now goes in only with cycle details, so that box's hint ("…your life stage, pregnancy…") is literally true. In pregnancy with cycle details ticked, the files carry the stand-test result's pregnancy note, and the summary no longer reports a pregnancy rise as "sustained: yes". A faint kept after its stand test was deleted reads "Stand test (deleted)", never "Exercise session". Medicine counts include doses logged before POTS was turned on and start at the Started date or the first logged day. The usual logged time can no longer read "7:60". The summary no longer turns a rise seen only at the last reading into "no". The onset month field works as a plain text box. A PDF writer that can't be loaded gives a plain toast with a next step, and the export buttons keep focus.
- Verified: unit tests 91/91 (5 new tests and new summary cases); build with the stamp BUILD 2026.10.07-D; ESLint 0 errors; phone bridge 240 + S2 81 + S3 87 + S3 review 68 + S4 112 + S4 review 57 + S5 72; live web 164; web 24 + 20 + 17 + 17, and 19 new review-fix checks (the blocked PDF chunk, focus after a keyboard export, the PDF with stand tests unticked, the onset month typed key by key into a text box); axe 0 violations on the existing 28, 28 and 13 screens, 42 S2, 188 S3, 285 S4 and 58 S5 states, and on 70 states that add the unticked-parts questions note and the onset-month hint in three stages (1,500 targets at 44 px or more).

### Slice 6: patterns (factors, good vs rough days, cycle groups, stand-test trend)

Each statement below was traced to the code that makes it true. Patterns are worked out on the device by `src/lib/potsPatterns.js` at render and never stored; the screen is `src/components/pots/PotsPatterns.jsx`. Neither makes a network request or uses browser storage (unit-tested source grep), and neither reads a registration answer. The engine reads the POTS log and, read-only, the check-in log (sleep answers, perimenopause hot flashes) and the period starts the check-ins logged (`insights().starts` in `engine.js`, unchanged). POTS still never enters `insights()`, `dayScore`, the recap or `eventsForDay`.

- **Patterns → "Why heat is a tag":** "Cyra doesn't look up the weather, because that would send your location to a weather service. Tag heat yourself when it bothers you." True: the heat factor uses only her own "Heat or hot weather" tag and episodes she placed in a hot shower or bath. No weather or location service is called anywhere in the add-on.
- **Watch and ring cards:** "From your {Apple Watch | watch | ring | wearable} · shown here only, never in your report." True: `wearData` reaches only `PotsPatterns.jsx`. `reportModel` runs the same engine in the third person with no watch or ring rows (it doesn't accept them; a unit test hands them in anyway and gets byte-identical files), and the third-person factor list never includes a watch or ring factor. The S5 fixed line (now "Readings Cyra gets from a connected watch, ring or health app aren't included in this report or spreadsheet. …") stays true. Illustrative demo rows are never compared.
- **Good vs rough table footnote:** "From your {source} · shown here only, not in reports." Same reason.
- **"What Cyra checked" provenance line:** "Watch and ring: HRV is compared only when exactly one watch or ring is connected, and only over its own readings, because devices measure it differently. Resting heart rate and sleep score use the device that sent most of the days." True: `factorList` and `goodVsRough` filter rows by source exactly so (unit-tested).
- **Chance caveat under the cards:** "Cyra checks about a dozen things, so some differences will be chance. Treat these as hunches to test with your clinician, not answers." With a symptom outcome it adds "You're looking at one symptom, so treat any difference here as a hunch too." A card shows only with 14 rated days, 5 days on each side, 4 rough days, a 20-point difference and a ratio of at least 1.3 (A13.5, `THRESH.pat`).
- **Cycle card:** "From {k} cycles, rough POTS days came on: …" Groups come only from the period starts she logged, never from a predicted ovulation or phase (the "Where this comes from" panel says so). Not shown in Menopause or Pregnancy.
- **Stand-test result:** "Cycle day 24 (week before your period)" in a cycle stage, from her logged starts, within 45 days of the last one. A label only.
- **Report → Include "Patterns from my log" (new, on):** adds "Patterns from her log" ("Observations, not causes.", the cards that stood out and the medicine before/after lines, footer "Several factors were checked; some differences may be chance.") and, with cycle details, the "Cycle pattern" section (in pregnancy, "POTS and pregnancy"). Unticked, neither section and no cycle-pattern visit question goes into a file. The patterns follow the other part boxes too, so the S5 statement "unticked parts are not in the PDF, the CSV or the summary" holds for them: every pattern counts rough days, so "Patterns from her log" and "Cycle pattern" go in only with "Symptoms, ratings and episodes" ticked; drink, salt and IV-fluid observations only with "Fluids and sodium"; medicine-timing and support observations and the medicine before/after lines only with "Medicines and supports" (a left-out factor isn't even compared, `factorPart` in `potsReport.js`; unit test: with each box unticked no medicine or support name, no drink or salt observation and no rough-day count is in the PDF model, the summary or the CSV). A medicine's before/after line in a file compares only days inside the report period its header states.
- **Report → hint under the Include rows (new):** "Patterns compare your rated days, so they go in only with "Symptoms, ratings and episodes" ticked too." Shown while "Patterns from my log" is ticked and that box isn't. True for the reason above.
- **Report → "Cycle or pregnancy details" hint (changed):** "Untick to leave out your life stage, cycle days, pregnancy and the symptoms your check-ins also logged." The design's "cycle days" is back now that the report has them: test rows and the CSV `stand_summary` (`cycle_day`, `week_before_period`) carry them only while this box is ticked. Since the whole-feature review the same goes for her "On my period" and "Week before my period" tags: with the box unticked they are left out of the "Most-tagged triggers" line, the spreadsheet's trigger rows and episode `triggers=`, and Patterns (`factorPart` puts those two factors under cycle details, so they aren't even compared); before, they reached all three (unit test over the PDF model, CSV, summary and email in four stages, and that they still go in with the box ticked). With it unticked, "Patterns from her log" also reads no check-in at all (no check-in sleep, no hot flashes) and no period start (unit test: the check-in reader isn't called).
- **New visit question (stage-based):** "My symptoms seem worse {the week before / during} my period. Is that worth planning around?" only when the cycle card shows and rough days lean clearly towards the period (that group's share of rough days at least 25 points above the lowest, the card's own visit rule); in files only with cycle details, "Patterns from my log" and "Symptoms, ratings and episodes" ticked (the screen's "stay out of the files" note says so when one is unticked).
- **Medicines section:** "Episodes by time since a {name} dose (…): before the first dose n · 0–2 h n · …" once there are 7 days with a dose logged and 10 episodes on them; descriptive only, and only with "Symptoms, ratings and episodes" ticked.
- **Patterns tab pointer:** "Your POTS patterns are in the POTS tab." Shown only while POTS tools are on. The Patterns tab's own content is unchanged.

Still true and unchanged: the Settings clause and "Exactly what's kept" (patterns are computed, not kept), the Today footer, the S5 fixed line and warning, "Cyra's servers don't keep a copy", HomeScreen's wearable statements, `wearables.js`, the iOS HealthKit text and the Android Health Connect rationale (no watch or ring value reaches an export), and every weekly-count disclosure (nothing in Patterns reaches `eventsForDay`; the live web test checks the tally body and the server store against a run without POTS).

Verified at this slice:
- Unit tests 123/123 (32 new in `src/lib/potsPatterns.test.mjs`: every A13.5 gate at its boundary — 4 vs 5 days a side, 13 vs 14 rated days, 3 vs 4 rough days, a difference of 0.19 vs 0.20, a ratio of 1.29 vs 1.3 — exercise the day before on a non-consecutive or never-exercised day, an unlogged dose, the median fallback at 9 vs 10 days, good vs rough with 3 vs 4 a side and a "—" row, cycle groups before the first start, after the last period, with 1 vs 2 recent starts, hidden in Menopause and Pregnancy, cycle day 45 vs 46, medicine before/after 4 vs 5, episodes by dose, today's pace 6 vs 7, the week comparison 3 vs 4, the "Seen last month too" badge, watch and ring provenance, check-in sleep and hot-flash rules, the per-symptom outcome, `POTS_BANNED` over every patterns string in four stages and every window; and in the report: third-person observations, cycle days and the cycle pattern only with cycle details, no check-in read without them, watch and ring rows handed in changing nothing). Build passes with the stamp BUILD 2026.10.07-D. ESLint: 0 errors.
- Phone bridge: the existing 240 checks; the S2 (81), S3 (87), S3 review (68), S4 (112), S4 review (57) and S5 (72, with the section list now including Patterns) POTS checks; and 43 new checks (Patterns in every window with the 60-day fixture, the cycle card in My Cycle, "Cycle day 24 (week before your period)" on a result, `cycle_day` in the shared CSV and the cycle pattern in the shared PDF only with cycle details, "Patterns from my log" off, no watch or ring value in either file, no cycle card or cycle day in Pregnancy or Menopause, the Patterns tab pointer, no request to Cyra's server).
- Live web: 164 passed, plus 24 new checks against the real backend: a tally carrying a POTS id is refused; a run with a POTS day and Patterns open queues and sends exactly the same weekly counts as a run without POTS, and changes the server store by exactly the same amount; a POTS day with an unflagged check-in queues and sends nothing; no request during any POTS step. POTS web: S2 24, S3 20, S4 17, S5 17 and S5 review 19.
- axe: 0 violations on the existing 28, 28 and 13 screens, on 42 S2, 188 S3, 285 S4 and 70 S5 states (all their probes still pass), and on 64 new S6 states in three stages with panels closed and open (Patterns empty and seeded at Today, 7 days, 30 days and Since you started, the symptom outcome, a result with its cycle day, the Report with Patterns and its preview, the Patterns tab pointer). Every target is at least 44 px, no sideways scroll at 390 px, and no rendered Patterns text matches `POTS_BANNED`.

Review fixes (slice 6):
- Fixed: "Patterns from her log" and "Cycle pattern" now follow the other Include boxes, so the S5 statement "unticked parts are not in the PDF, the CSV or the summary" is true again. Before, unticking "Medicines and supports", "Fluids and sodium" or "Symptoms, ratings and episodes" still put medicine and support names, the before/after lines, fluid and salt findings and rough-day counts into the PDF and the preview. Both sections now need "Symptoms, ratings and episodes" (ratings are the outcome), and a factor from an unticked part isn't compared at all, so a lower-ranked one takes its place honestly. The new hint under the Include rows says so. The cycle visit question needs that box too. A medicine's before/after line in a file now uses only days inside the report period. The cycle visit question appears only when the group around the period leads by at least 25 points (the card's own visit rule), not by a day or two. Today's still-running drinks and salt are no longer compared with a whole day's goal or usual amount. The two period tags read "days she was on her period" and "days in the week before her period" (not "tagged on my period"). On Patterns → Today, "Planned doses logged: X of Y" counts each planned slot once, so X can't pass Y; repeats and doses without a planned time are "other doses". The symptom-outcome wait line now says "days with symptoms logged", which is what it counts. Patterns and the report run about 7 times faster on a three-year log (one pass over the period starts; App reads check-ins through a lookup instead of a search per day).
- Verified: unit tests 129/129 (6 new: each part unticked leaves no medicine or support name, no drink or salt finding and no rough-day count in the PDF model, summary or CSV; a 30-day report has no before/after line for a medicine started 150 days ago; the cycle question at a 6, 16 and 30-point lead; today's partial row; the period-tag sentences; the fast cycle index matches `cycleGroupOn` and `cycleDayOn` over 180 days). Build with the stamp BUILD 2026.10.07-D; ESLint 0 errors. Phone bridge 240, S2 81, S3 87, S3 review 68, S4 112, S4 review 57, S5 72 and S6 43 (its cycle-question check now expects no question for the fixture's 19-point lead). Live web 164 and S6 live 24. POTS web S2 24, S3 20, S4 17, S5 17, S5 review 19, and 24 new review-fix checks (the dose line with a repeated slot; report Patterns compare only medicines started inside the 30 days; with symptoms, medicines or fluids unticked, nothing of that part in the preview or the downloaded PDF). axe 0 violations on the existing 28, 28 and 13 screens, the 70 S5-review, 58 S5 and 64 S6 states, and 12 new states (Patterns Today with a repeated slot, the Report with symptoms or medicines unticked), with every target at least 44 px.

### Slice 7: movement (graded recumbent-first plan, sessions, pacing)

Each statement below was traced to the code that makes it true. The plan, its options and the session rules are worked out on the device by `src/lib/potsMove.js`; the screens are `src/components/pots/MovePlan.jsx` (the Move section) and `MoveSession.jsx` (the guided session, which takes over the page like the stand test, and "Log a session I did"). None of them makes a network request or uses browser storage (unit-tested source grep). Sessions live in the `pots` record (`days[date].move`) and her answers in `pots.move.program`, so the S2 statements about where the POTS log is kept, backed up, restored, merged and erased cover them unchanged. Nothing in Move reaches `eventsForDay`, weekly counts or Cyra's AI.

- **Settings → Add-ons → POTS tools (changed):** "… Adds a POTS tab: a guided standing test, drinks and salt, symptoms, medicines, an exercise plan and a report for your clinician. …" The design's full sentence: every item now exists in this build. The "Exactly what's kept" lines are unchanged and still true (sessions and Move answers are part of the POTS log).
- **POTS settings → Sound and vibration (changed):** "… when a reading is due, when it's time to stand and when the test ends, and when the time for each part of an exercise session is up." True: the session runner plays the same on-device tone (WebAudio, no file, no network) and vibration when a part's time runs out (and when she ends a part early), only while this setting is on.
- **Move → "Heart-rate range from your clinician or physio (optional)" hint:** "In their words. Cyra never suggests a range." True: it is free text she types (120 characters), shown back to her on the session screens, never parsed, and no heart-rate figure is offered anywhere in Move. In a report it appears only with "Notes I typed".
- **Move → main part length:** blank until she enters 5 to 60 minutes (owner decision D9); a session's main part starts from her plan's length or her last session, never from a length Cyra picks ("Every number is yours to change.").
- **Report → Include "Movement" (new):** ticked when she has logged a session or answered the Move questions. It adds the "Movement" section to the PDF and preview (her crash-after-effort and clearance answers, labelled as her answers; her step and plan week; sessions per week; minutes; lying or seated versus upright; how she felt right after and the next day; symptoms that got worse; faints or near-faints during exercise), `session` rows to the CSV, and "Exercise sessions in the last 30 days" to the summary and email text. Unticked, none of these goes into a file, the exercise and crash-after-effort visit questions stay out (the screen's note says "Questions about exercise stay out of the files while "Movement" is unticked."), and the "Exercise the day before" pattern isn't compared for the file (`factorPart`). Unit-tested.
- **Movement section and the other boxes:** in pregnancy the prenatal team's answer and the step line go in only with "Cycle or pregnancy details" (they would show she is pregnant); exercise faints are counted from her episodes only with "Symptoms, ratings and episodes" ticked, and otherwise only from the sessions' own faint answers; the heart-rate range she typed only with "Notes I typed". The S5 fixed line (now "Readings Cyra gets from a connected watch, ring or health app aren't included…") stays true: no watch or ring value is an input to the Movement section.

Still true and unchanged: the Today footer ("Saved on this device as you tap. Cyra's server never gets your POTS log, and it isn't part of weekly counts."), the reminders line (Move sends no reminder; a planned weekday only shows a line in Today's plan), "Cyra's servers don't keep a copy", the restore and Delete POTS log statements (`eraseLog` resets `move`; the erase confirm already names "movement"), and every weekly-count disclosure.

Verified at this slice:
- Unit tests 141/141 (12 new in `src/lib/potsMove.test.mjs`: the gates — pacing mode for "yes" and "not sure" even with a clinician's yes, the plan only once the clearance question is answered, options only with a yes and no faint pause; pregnancy uses only the prenatal team's answer, so a pre-pregnancy yes unlocks no plan, option or plan line until it is re-answered, and a change of stage into Pregnancy asks again; ready at 6 okay sessions over 14 days and not at 5, at 13 days or at 67% okay, counting only sessions at the step since she chose it, and never at Step 4; hold and ease off with their order and copy; a session faint writes one linked exercise episode and the pause, counts towards the near-faint advice and is listed once in the report; the next-day answer, Skip and relaunch; `setProgram` ranges and dates; the plan line, progress, weekly counts and blank-by-default session lengths; a cross-tab merge keeps a next-day answer, a session and a step change; the report's Movement section, CSV session rows and summary line, all left out with "Movement" unticked, the typed heart-rate range only with notes, the prenatal answer only with cycle details, exercise faints from episodes only with symptoms; `POTS_BANNED` over every Move string and the report text; no network or storage call in the Move code). Build passes with the stamp BUILD 2026.10.07-D. ESLint: 0 errors.
- Phone bridge: the existing 240 checks; the S2 (81), S3 (87), S4 (112) and S5 (72) POTS checks through their S7 copies (only the Settings clause and the Movement setup choice changed), S3 review 68, S4 review 57, S6 43; and 82 new S7 checks (the clause; Movement at setup; the PEM gate, the check-first advice and the clearance yes; a guided session with the runner as the page's `<main>`, focus on headings and never on an input, both Stops visible at 390x844 and 320x568, the wall clock moving from warm-up to the main part, Stop with faint Yes announced and logged as one exercise episode with the step-up pause; "I've been checked"; "Log a session I did"; Today's log and plan line; the shared PDF and CSV with and without "Movement"; the next-day question, its answer and Skip; the ready option she taps herself; POTS settings → Movement; a change of stage into Pregnancy hiding the plan; the pregnancy prenatal-team flow with the floor-work line; no request to Cyra's server other than the app's own launch-time GET of the weekly counts on each relaunch).
- Live web: 164 passed (run on its own; run straight after the parallel phone suites, its three weekly-counts "tabs: day-1" timing checks failed once, as recorded at S4, with no weekly-count code touched), and the S6 live checks 24. POTS web: S2 24, S3 20, S4 17, S5 17, S5 review 19, S6 review 24.
- axe: 0 violations on the existing 28, 28 and 13 screens and on 144 new S7 states in Perimenopause, My Cycle and Pregnancy with panels closed and open (setup with Movement; the PEM question, pacing mode, the clearance question and its pregnancy variant; the plan with an invalid main part, with the check-first advice and cleared; POTS settings with Movement; the session setup with and without an error, warm-up, paused, main part, cool-down, the after-rating with worse chips and the faint card, Stopped with the faint card and the discard confirm; "Log a session I did" with a near-faint and with errors; the pause card; the ready and ease-off options; Today with the next-day question and the plan line; the Report with Movement and its preview). Every target at least 44 px (1,719 measured), no sideways scroll at 390 px, no rendered text matching `POTS_BANNED`, and each faint Yes announced in a `role="alert"` node.

Review fixes (slice 7):
- Fixed: the Movement report's pause line ("After an exercise faint on {date}, step-up options are paused until she reports being checked.") is true again. A session faint answer corrected to No or cleared, or a session discarded without its faint, now takes back the pause that session set (`move.faintPauseSrc`), unless another exercise faint is logged since that day. A pause that was already on stays as it was.
- Fixed: Today's plan no longer says "Movement: Step n session today" while an exercise faint pauses movement. It reads "Movement: on hold until you've been checked after fainting or nearly fainting during exercise.", and the session setup repeats the same-day-check line.
- Fixed: no step-up option straight after a crash, a forced stop or a much-worse session. Hold shows instead, and ready is never offered while a session in the last 7 days left her worse. At Step 1 the ease-off wording no longer offers a step back.
- Fixed: the report's "stopped early" count is now literal. A guided session that the app closed mid-way is marked stopped and interrupted at a later launch, shown as "ended early (the app closed)" in Today's log, and counted as "n because the app closed" in the PDF, with `app_closed=yes` in the CSV.
- Fixed: in pacing mode a session stores no step, so the CSV no longer writes `step=1` for a plan she isn't on.
- Fixed: guided session parts are chained on the wall clock. Every saved session can be edited from Today's log. A fifth session in a day is refused with a message, rather than silently dropping her first. The check-first advice now also shows before the clearance question is answered. The Pause button and the next-day answers no longer carry a misleading `aria-pressed`.
- No new privacy statement. Nothing new leaves the device.
- Verified: unit tests 145/145. Build passes with the stamp BUILD 2026.10.07-D. ESLint: 0 errors.
- Phone bridge: the existing 240 checks; S2 81, S3 87, S4 112 and S5 72 (through their S7 copies); S3 review 68; S4 review 57; S6 43; and 113 S7 checks, 31 of them new. The new checks cover the advice before the clearance answer; minute 12 after a locked screen showing the main part with 8:00 left; the end of every part saved with its planned minutes; a faint Yes corrected to No leaving no pause and no episode; next-day buttons without `aria-pressed`; Edit changing a next-day answer and an after-rating; a fifth session refused; a session closed mid-way marked at a later launch; a pacing session with no step; the paused plan line.
- Web: live 164, S6 live 24 and every POTS web suite passed.
- axe: 0 violations on the existing 28, 28 and 13 screens and on 168 S7 states, including the new paused setup, the edit sheet with the faint card and the 4-sessions message. Every target is at least 44 px.

### Slice 8: the Ask library entries

No new privacy statement. The four POTS answers are library text on the device (`src/lib/askLibrary.js`, mirrored in `backend/src/modules/ai/tasks.js` for the server's rules fallback). A question that matches one is answered on the device and the existing label "answered on this device; nothing was sent" stays true (web test: no request for any POTS probe, with and without a backend). `runAsk` still sends only `{ question }`, and only for a question that matches no library entry, as before.

### Slice 9: final verification

No new feature and no new privacy statement. The whole test set was run again on the final tree, and the probes the design asks for that no earlier slice ran were added.

**Statements re-checked against the build.** Each quoted statement in the slice 2 to 7 entries above was compared with the app's source text (231 quotes). 179 appear word for word. The other 52 are not user text or are accounted for above: wording a later slice changed (the Settings clause, the tab hint, the Home offer card, the sound and vibration line, the cycle-details hint and "Every check-in, note, appointment and setting goes for good", each recorded with its replacement); design wording recorded as not used because it would have been false ("Cyra keeps names and times only", "Only shown in your plan", "It's in your Downloads folder", "kept on this phone", "Cyra records names and times only. It does not record or suggest doses."); sentences built from parts ("Page {n} of {m} · Cyra · Observations, not a diagnosis.", "Planned doses logged: {x} of {y}", "Movement: Step {n} session today", the period-tag phrases, the "¼ tsp table salt" button with its sodium figure); and fragments of this document's own prose. Every statement on the current screens is literally true of this build. The other checks in design 11.6 also hold: no POTS file (`src/lib/pots*.js`, `pdf.js`, `files.js`, `PotsScreen.jsx`, `src/components/pots/`) calls `fetch`, `apiPost`, `apiGet`, `contribute(` or browser storage, or uses `structuredClone`; `potsReport.js` never mentions `regAnswers`; no dose figure (mg, g or mcg) sits within 40 characters of any of the 23 medicine library names in the built bundle; and the PDF writer is its own lazily loaded chunk (changed in the whole-feature review: it is now in the main bundle).

**What the new probes found, and the fixes** (neither changes what is kept or sent):
- The tab bar's focus ring was cut off. The tab bar scrolls sideways, so the browser clipped the 3 px ring drawn outside each tab: top and bottom on every tab, and a side too on the first tab and on tabs at the edge. Each tab's ring now sits just inside the tab (`src/styles.js`). This bar was like this before POTS; the probe found it because the POTS tab is in it.
- A tab partly off the edge of the tab bar wasn't scrolled into view when reached with the keyboard. With the POTS tab added, "Connect" sat 28 px past the edge at 390 px when focused. Reaching a tab with the keyboard now scrolls the tab bar sideways just enough to show it whole (`src/App.jsx`). Only the tab bar moves, never the page, and only for keyboard focus, so a tab that keeps focus after a tap doesn't pull the page back up when she returns to the app. Taps and the order of tabs are unchanged.

**Verified at this slice** (final tree, build stamp BUILD 2026.10.07-D):
- Build passes and carries the stamp. Unit tests 152/152. ESLint: 0 errors (the same 2 warnings for unused variables in `src/App.jsx`). `cd backend && npm run smoke:all`: all passed.
- Phone bridge: the existing 240 checks, and the POTS phone suites S2 81, S3 87, S3 review 68, S4 112, S4 review 57, S5 72, S6 43 and S7 113 (the S2-S5 suites through their latest copies).
- Live web: 164 passed, run on its own, and the S6 live checks 24. (Run straight after the parallel phone suites, the three weekly-counts "tabs: day-1" timing checks failed once more, as recorded at S4 and S7; no weekly-count code was touched. Run on its own, all 164 pass.)
- POTS web: S2 24, S3 20, S4 17, S5 17, S5 review 19, S6 review 24. Ask: client and backend parity and the probe set 46, the Ask tab on the device 22.
- axe-core (WCAG 2.0/2.1 A and AA plus best practice): 0 violations on the existing 28, 28 and 13 screens; on 42 S2, 188 S3, 285 S4, 70 S5, 64 S6 and 168 S7 POTS states in Perimenopause, My Cycle and Pregnancy with panels closed and then open; and on 144 new S9 states (288 runs). The slice probes still pass: every POTS target at least 44 px (more than 10,000 measured), primary buttons and Stop at least 56, Simple-view tiles at least 72, no sideways scroll at 390 px; Stop inside the viewport in every running phase at 320×568 and 390×844, and the top Stop in view with the viewport 260 px shorter and a field focused (102 checks); a due reading focuses its card heading, never an input (42); each urgent card, interrupt and near-faint advice puts its first sentence in an alert node (27 and 27 taps, plus the session faint answers); no rendered POTS text matches `POTS_BANNED`.
- New S9 probe, in all three stages and all 9 palettes a user can pick (the earlier audits used each stage's first palette), with the 60-day fixture and Move on: Home, Today in Full and Simple view, the episode sheet with the faint card, the Stand test landing, a result, the runner (safety, rest, a reading due, Stopped), the Move plan, the session runner (warm-up, Stopped), Patterns, the Report and POTS settings. axe: 0 violations. Focus ring: all 4,530 controls in the page's `<main>` and the tab bar reached with the Tab key show a ring at least 2 px wide with at least 3:1 contrast against what it is drawn on, and none is clipped (54 Stop buttons, 360 section-switch buttons, 1,542 chips). Contrast from the rendered colours (162 checks): the urgent card's "Now" chip text and border, Stop's white text on its red, and Stop against the page all pass.
- Demo walk (design 11.5), on a `VITE_DEMO_SEED=true` build at 390×844: the demo seed fills check-in days but no POTS data (the stored POTS log is empty before and right after turning POTS on, and there is no POTS tab until she does); ⚙ → POTS tools → Turn on → setup with Stand test, Fluids & salt, Symptoms and Meds & supports; two drinks and an "Okay" rating stored for today; a stand test with the clock fast-forwarded saves every reading and shows its result; then the 60-day fixture written into IndexedDB before the page loads again for Patterns at 30 days. Screenshots of Simple view, the Report preview and Patterns are taken from it; no request leaves the device, no page error, and no screen matches `POTS_BANNED` (14 checks).

**Not checked here** (before release, unchanged from the earlier slices): native compilation and the manual device checks in design 11.4b (a small iPhone with the soft keyboard open over a running test or session, VoiceOver and TalkBack, wake lock and the tone); clinician sign-off (Q1) on every safety, result, pattern, movement and Ask text, with `GUIDE_VERIFIED` still false; pharmacist review of the medicine library; counsel's view (Q2); attorney review of the legal draft for user-made, unlocked POTS files and the new stored categories.

### Whole-feature review: safety and privacy fixes

The whole-feature review on `feature/pots-tracker` found statements that were not literally true of the build and safety copy that needed changing. Each statement below was traced to the code that makes it true. Nothing new is kept or sent. All new and changed safety, result, pattern and movement copy needs clinician sign-off (Q1) with the rest.

- **Report fixed line (changed):** "Readings Cyra gets from a connected watch, ring or health app aren't included in this report or spreadsheet. Heart rates and blood pressures you type in yourself are, even if you read them off a watch." True: `wearData` is never an input to `reportModel`, `toCSV` or the PDF (unit-tested); a stand test's "Measuring with" choice is her own entry and goes in with the numbers she typed (PDF test row "Watch", CSV `device=watch`).
- **Your data → What can leave this device (changed):** "…They aren't locked with a passphrase and never include readings Cyra gets from a connected watch, ring or health app." True for the same reason.
- **Cycle or pregnancy details:** the hint "Untick to leave out your life stage, cycle days, pregnancy and the symptoms your check-ins also logged." is now true of her "On my period" and "Week before my period" tags too (`cycleTrig` in `src/lib/potsReport.js`; unit test in four stages). A trigger she names herself is free text and isn't treated as a cycle detail.
- **No request for a POTS-only file:** `src/lib/pdf.js` is imported statically by `PotsReport.jsx` and is in the main bundle (the build has no `pdf-*.js` chunk; the only lazy chunks are the Capacitor web plugins, which the web path doesn't load for a report). Making a PDF on the web fetches nothing, so the static host's log can't show who made a report, and it works offline. A unit test checks the static import and that nothing loads `pdf.js` lazily. The "Couldn't load the PDF maker" toast is gone with the lazy load.
- **While the record isn't being saved:** when `storage.driver()` is "memory" or "unreadable", the Today footer reads "Not being saved: Cyra couldn't open this browser's storage, so what you log here is lost when you close Cyra. Cyra's server never gets your POTS log, and it isn't part of weekly counts."; when it is "stale", "Cyra couldn't confirm your latest taps were saved on this device; they may be lost when you close Cyra. Cyra's server never gets your POTS log, and it isn't part of weekly counts." The POTS tab hint begins "Not being saved on this device right now (see Settings → Your data)." and "Exactly what's kept" starts "Everything you log in POTS tools is kept with the rest of your record, which right now is only in memory for this session (see Your data below): it's lost when you close Cyra unless you save an encrypted backup." (or, when stale, "…but Cyra couldn't confirm your latest changes were saved on this device (see Your data below). It goes into an encrypted backup if you save one."). With the driver "indexeddb" or "app-sandbox", or not yet probed, the earlier wording shows unchanged. The "never sent to Cyra's server" sentences stay in every variant and stay true. The save-failure toast is unchanged.
- **Email body:** the subject, file names and titles stay neutral; the summary and email body name POTS by design (6.4), and she sees the whole body in the Summary preview first (see the slice 5 entry, corrected).

Safety and clinician-facing fixes (Q1 copy):
- **Pregnancy blood pressure (A13.4):** in pregnancy a reading of 160/110 or higher (ACOG Practice Bulletin 222 severe range), lying or upright, raises a live card ("That's a very high blood pressure for pregnancy. Stop the test and rest sitting, or lying on your left side, and call your maternity unit now, even if you feel well. If you have a bad headache, vision changes, pain under your ribs, breathlessness or sudden swelling, or can't reach them, call your local emergency number (911 in the US).") before the crisis check; the result shows an urgent card and "One or more readings in this test were 160/110 or higher." from the first test; 140/90 or higher shows a "Today" line ("In pregnancy, call your maternity team today about a reading of 140/90 or higher, even if you feel well."), on the result and under a single reading. With such a reading the result says the blood pressure "didn't drop" (never "held steady") and the pregnancy note ends at "Share the numbers with your prenatal team." Outside pregnancy nothing changes (unit-tested).
- **Pregnancy lie-down copy:** the live cards that say "Lie down now and raise your legs", the Stopped heading and the faint card's "Otherwise:" line say left side, not flat on her back, in pregnancy, matching the test's own rest.
- **Upright high-BP card:** upright, the second button reads "I typed it wrong" (it reopens the reading) and the copy says to stop the test first, so the standing clock never runs while she sits to rest; lying, it still reads "Recheck".
- **Pattern advice:** "Worth testing on purpose for a week…" now shows only for things she can safely vary (sleep, heat, her own trigger tags, compression and other supports). IV fluids get "Bring this to your clinician. IV fluids are their decision, so don't change when you have them on your own."; fluids and salt say to change them only with her clinician's OK; exercise the day before says not to stop or step up her plan because of it alone; her period, the week before it, hot flashes and watch or ring cards get "Worth mentioning at your next visit." Screen only; the report never carried the advice.
- **Report's "sustained" words:** the summary names every minute that reached the threshold ("reached it at minutes 3 and 10, but not on two readings in a row that show it lasted…") and no longer says "only the last reading" or "one reading" when two or more did; the PDF cell and CSV use neutral codes ("no pair, last under", "no pair, last at or above") with the minutes (`over_threshold_min`).
- **Movement pace cue:** Step 1 and pacing mode show "An easy pace where you could talk in full sentences." in the main part, matching the Step 1 plan; Step 2 and up keep "short sentences". The "About this plan" paragraph says the same.

### Whole-feature review: integration fixes

The whole-feature review also found problems between slices. Each fix below was traced to the code. Nothing new is sent anywhere, and no new kind of data is kept; one existing value gets a second on-device copy on the web.

- **Second copy of the POTS log (web):** every save writes `pots` a second time, under its own key (`v1-pots`) in the same IndexedDB database and store as the record, in the same transaction (`src/lib/storage.js`). A tab still running a build from before POTS (left open across the deploy) saves the record without `pots` and never writes this key; at the next launch this build takes the log back from the copy (`hydrate` in `src/App.jsx`) and the following autosave puts it back in the record. Checked with two builds on one origin (`review/mid/skew2.mjs`): the old tab's save dropped `pots` from the record, and the new build's reload showed the POTS tab and the logged Glass. "Stored on this device", "Cyra's servers don't keep a copy" and "never sent to Cyra's server" stay true: the copy is on the device and no code sends it. Delete everything clears the whole store and then drops the database, in this build and in older ones, so it removes the copy too (`clearNow` now reads both keys back). Erasing the POTS log saves the erased log, which overwrites the copy. The phone app has one web view and one bundled build, so it keeps no copy. One consequence for the owner: a restore made in an old tab (a build from before POTS) writes a record without `pots`, so the next launch of this build brings back the POTS log that was on the device. This build's restore is unchanged and still literal (D4).
- **"Saved on this device as you tap" (Today footer), now also for typed text:** the day's "Note for your clinician", the IV fluids amount and note, and the exercise heart-rate range her clinician gave were saved only when the field lost focus, so text typed just before the app was closed or sent to the background was lost. Each is now saved as she types, through the same autosave that each tap uses, which also writes at once when the page is hidden or closed (checked: hidden with the note still focused, the note was on disk 150 ms later). As for a tap, a page closed in the same instant as the last keystroke may miss that one save.
- **The day an entry is filed under:** the app's "today" was worked out only when the screen redrew, so the first entry after midnight, or after the phone resumed the app next morning, went under the day before (and Home's "Took it" too). The day is now app state, moved on at local midnight and whenever the app comes back to the foreground, and a new timed entry takes the date at the moment of the tap. A check-in half filled in at midnight stays open as an edit of the day it was started on instead of being cleared. Nothing about what is stored or where changes.
- **Home "POTS today" Undo row:** it shows only while that dose is still in the log, so after "Hide it and erase my POTS log", a restore, or a removal in Today's log it no longer shows an erased dose or toasts "Removed:" for nothing.
- **Pregnancy caveat on a stand test:** the pregnancy wording and the pregnancy blood-pressure lines belong to the test (done lying on the left side, which only Pregnancy does), not to the current stage. A test done in pregnancy keeps the caveat after she changes stage, on screen and in files (PREG_NOTE, `threshold_note`, the summary's "outside pregnancy, clinicians use 30"); a test done before Pregnancy never gains it. In files every pregnancy word still needs "Cycle or pregnancy details" (unit-tested both ways); the rest position "Lying on left side" always shows, as before. When the shown tests mix both kinds the note starts "For the tests done in pregnancy (lying on left side):". The summary says "This test was done in pregnancy…" after the birth and "I'm pregnant now; this test was done before I set Cyra to Pregnancy." for an earlier test.
- **Typed amounts:** "2,500" ml or "1,000" mg (thousands grouping, also "1.000" and "1 000") was stored as 2.5 and 1; it is now the whole number, and a lone comma is still a decimal comma ("1,5"). Text that isn't a number now shows the field's error instead of being taken as empty (which cleared a goal). Unit-tested.

### Dashboard rework: POTS tools as a page, the patterns card on Home, milestone timeline

Owner feedback after the first deploy: keep the original look and enhance it. Three changes, none of which adds a data flow. Every statement below was traced to the source on 13 October 2026.

- **POTS tools are no longer a tab.** The tab bar never shows "POTS". While `pots.on` is true, Home shows the "POTS today" card with Quick log, Stand test and a new **"Open POTS tools"** button; the Today screen keeps its "Log POTS symptoms and drinks →" link. POTS tools open as a page under the current tab (`potsOpen`, UI state only, never saved) with a **"← Back"** button at the top; tapping any tab also closes the page. Turning the add-on off, in this tab, another tab or by a restore, closes the page. The read-only card for a newer build's record shows on the same page.
- **Wording changed with it** (each literally true of the build):
  - Settings → Add-ons, off: "For a racing heart, dizziness or feeling faint when you're upright, with or without a diagnosis. Adds POTS tools to Home: a guided standing test, drinks and salt, symptoms, medicines, an exercise plan and a report for your clinician. Works alongside {stage}. It doesn't change your life stage."
  - Settings → Add-ons, on: "On. Open it from the POTS today card on Home."
  - Toasts: "POTS tools on. Open them from the POTS today card on Home", "POTS tools hidden. Your POTS log is kept", "POTS log erased and POTS tools hidden".
  - Turn-off card: "Hide POTS tools (keep my POTS log)" (the other two buttons are unchanged).
  - Report pointer: "Your POTS report (standing tests, drinks, medicines) is in POTS tools (open it from Home)." Patterns pointer: "Your POTS patterns are in POTS tools (open it from Home)."
  - Spec A13.1 now describes the page instead of a tab.
- **The patterns card** (`src/components/PatternCharts.jsx`) is one card with two views behind a "Day by day / By cycle" switch (shown only with two logged period starts; never in menopause or pregnancy). Day by day: the day score for the last 60 days as dots coloured by the day's strongest symptom family (Heat, Sleep, Mind, Pain, Body: fixed data-viz colours in `FAMILIES`, separate from the UI palettes, checked all-pairs for colour-blind separation and contrast on white), the 7-day average as a line, period days shaded, the best and hardest 4-day stretches labelled, and under it, on the same columns, one row per most-logged symptom (plus rough nights) with a dot per day sized by severity. By cycle: one ring per logged cycle (last four), dot size = how hard the day was, period days ringed, and the cycle days that are usually hardest highlighted and named. Both views share one selection: tapping or arrowing through days opens a day card naming what was logged, so colour is never the only cue. Home shows the same card (up to four symptom rows) under Today's insight once 3 days are logged, with a "More in Patterns →" link; the Patterns tab shows it with up to six rows. Everything is computed on the device from the record; nothing is stored or sent (the chosen view and the picked day are React state only), and `days[]`, `dayScore`, `insights()` and the weekly counts are unchanged.
- **Milestones** on Home are now a progress timeline (an ordered list with a line through small nodes, reached ones filled with a tick) under the label "Milestones · n of m reached"; each item carries a visually hidden "Reached: " or "Not yet: " prefix for screen readers. No data change.

### Report tab: colour and copy buttons

Owner feedback: the Report read as bland. The four sections and the collapsed table are unchanged in content; what was added is visual and local. Traced to the source on 13 October 2026.

- **New visuals, no new data.** The cover's days-logged number and 30-cell strip, the per-finding meters, the cycle-length dots and the table's mini bars are all drawn from `ins.last30`, `ins.counts`, `ins.lens` and `ins.sorted`, which the screen already had. The month-over-month change in symptom days reads the 30 days before the window from the on-device record (`ins.sorted`), the same way the Home recap does. Nothing is stored and nothing leaves the device for any of it.
- **"Copy" on each question** writes that sentence to the clipboard with `navigator.clipboard.writeText`, exactly like the existing "Copy email" button, and toasts "Question copied — paste it anywhere" or "Copy blocked — select the text and copy it yourself". The clipboard is the phone's; Cyra reads nothing back from it.
- **Privacy statements on the screen are unchanged** and still literally true: "Cyra itself sends nothing; the text goes only where you take it." (section 4) and "Logged daily by you. Observations, not diagnoses." (the table).
- Colour is the symptom-family palette from the patterns card, separate from the UI palettes; every meter, dot, bar and strip is `aria-hidden` and sits beside the sentence or table cell that says the same thing in words.

### Home compaction

Owner feedback: Home was too long. Four changes, none of which adds a data flow. Traced to the source on 13 October 2026.

- **Patterns card** on Home is the compact variant: no hint line, up to three symptom rows, the day card once a day is tapped. Same data, same component.
- **Milestones** are a row of progress dots with the next milestone named; the full timeline is under "All milestones" (hidden until opened). No data change.
- **"You're not alone"**: the two statements that matter stay on screen under the counts — "Anonymous counts only: no names, dates or values." and, whenever counts can load, "Loading these numbers tells Cyra's server nothing about your health." — and how the counts are made ("The Cyra app adds to them only for people who turn on sharing, at most once a week from each phone or browser … treat these as rough numbers.") sits under "How these counts work", hidden until opened, never removed. In a build with no API base the three "not available" rows are now one: "Community counts aren't available in this version of the app" (the native harness check CH24 was updated to expect one row). Nothing about how counts are read or sent changed.
- **The five collapsible sections** are buttons in a two-column grid; each opens a titled panel under the grid. All wearable disclosures, the trial text and the appointment and journal flows are unchanged; the "first monthly recap" message now shows inside the Month vs last month panel instead of as a standing card.

### UI H1: Home states

Layout only; no data flow was added or changed. Traced to the source on 16 October 2026.

- **"You're not alone"**: both on-screen sentences are unchanged and still literally true — "Anonymous counts only: no names, dates or values." and, whenever counts can load, "Loading these numbers tells Cyra's server nothing about your health." The section label's textContent is byte-identical ("You're not alone · last week, from people who share counts"; the tail now sits in a `.seclite` span for sentence case). When counts are unavailable in the build the card is drawn quiet (`.pulse.quiet`: white, hairline border) — the same one row "Community counts aren't available in this version of the app", the same disclosure, nothing removed.
- **Today line, insight dot, door statuses, week bar, first-run placeholder**: all computed from the on-device record (`entryOn(todayIso)`, `ins`, `meds`, `appts`, `journal`, `pregWeek`) on render; nothing is stored and nothing leaves the device.
- **Milestone moment**: `justReached` is React state cleared after 2 seconds, never written to the record or any storage, never set on hydration or restore (`grep -c milestonesSeen src` = 0). The toast "Milestone reached: {label}" is on-device feedback only.


### UI T1: Today — quick questions, the empty meter, sleep asked once

Presentation only; no data flow was added. Traced to the source on 16 October 2026.

- **Peri / Meno quick mode hides the sleep pill row.** The quick card's second question is "How did you sleep?" (Slept well · So-so · Rough night · Barely slept, saved as `slp` 0–3 through `foldQuick`), so `TodayScreen` no longer draws the "Last night" pills while that card is on screen (`stage === "peri" && quickMode && !editDate`). The save handler and `contribute()` are unchanged: `entry.sleepQ` and the weekly-counts flag still read `sleepQ || "fair"` from the pill row, and nothing is derived from q2. A peri quick-mode day therefore records `sleepQ: "fair"` unless she opens "more detail" or edits the day — sharing can only narrow. The Details sentence **"A quick check-in shares only whether you had a poor night's sleep."** was re-verified: `eventsForDay` still turns `sleepQ === "poor"` into the one flag a quick check-in can add, quick answers add no symptom flag (`__q`), and in quick mode without the pill row that flag is never set, so the sentence remains literally true (it bounds what is shared; it does not promise the flag is set). Deriving the flag from q2 ("Rough night" / "Barely slept") is deferred to a follow-up that re-runs the live pulse suite, because it would widen what a quick check-in can share.
- **Empty meter and welcome line:** `touched` is computed from the form state at render and never stored; the welcome sentence (already on the device, `welcome`) is now shown only while `days.length === 0` and is cleared by the first save (`setWelcome("")` in `onSaved`), which removes it from the record one save earlier than before. Nothing new is written or sent.
- **Family colour on the severity dots:** CSS custom property on the chip from `FAMILIES` / `SYM_FAMILY`, nothing stored.
- Harness: `scratchpad/walk.mjs` line 109 is stage-branched (for Peri / Menopause "Rough night" is now the q2 answer); `native-e2e.mjs:377` still clicks "Yes" on the first peri question, whose answers are unchanged.


### UI T2: Today — saved line, yesterday shortcut, per-visit "more detail", sticky save, meter motion

Presentation and UI state only; no new key in the record, nothing new sent. Traced to the source on 16 October 2026.

- **"more detail" is per visit.** It no longer writes `quickMode` (the persisted Settings preference). App.jsx keeps `expanded` in React state: never in `PERSISTED`, never in a backup, cleared on a new day, a stage change, a restored record, a Settings mode choice or "Back to quick check-in". Sharing keys on the form on screen (`quickCard = quickMode && !editDate && !expanded` in `TodayScreen`): while the quick card is shown `contribute()` gets `sym: {}` exactly as before, so a quick check-in still adds no symptom flag; the expanded form is the full check-in's chips, so a save from it names its symptoms the way the full check-in always has — this is what the previous build did too (the old link switched to full mode), only narrower, because the next visit is quick again instead of staying full until she changed Settings. A symptom still at the value a quick answer carried onto it adds no flag (`__q`, unchanged). The Details sentence **"A quick check-in shares only whether you had a poor night's sleep." / "…whether you logged a heavy-flow day."** is now shown while the quick card is the form (`quickCard`), which is where it is literally true, and is not shown on the expanded form (where the sentence above it, "which of {flag words} this check-in logged…", describes what is sent). The slice text asked for `contribute()` to keep using the persisted `quickMode` even when expanded; the shipped behaviour follows the form on screen because the native suite asserts that a save from the expanded form queues the named symptom (`native-e2e.mjs` 385–398, 740–742), and because a named chip she set by hand is what the on-screen sharing sentence says is counted.
- **Body signals in quick mode.** The panel is now rendered (collapsed) in quick mode. Flow was always passed to `contribute()` regardless of mode (`flow` in the save handler, `heavy_day` in `eventsForDay`), so a heavy-flow day logged from quick mode shares exactly what it shared from full mode, and the quick-mode Details sentence already names it. Discharge and odor never reach `eventsForDay`.
- **Saved line, yesterday shortcut, `justSaved`.** `savedToday`, `yesterdayIso` and `yesterdayLogged` are computed from the on-device record on render and never stored. The shortcut opens the existing edit flow (`startEdit`), which contributes with the day's own date as before (an earlier day can only take flags back). `justSaved` is React state set only by the save handler, cleared after 1.2 s, never written to the record or any storage, never set on hydration or restore (`grep -c justSaved src` lists App.jsx state and the `popIso` prop only); the dot pop is on-device feedback.
- **Meter motion.** `--v` and the counted number are derived from the live score in the component; nothing is stored.
- Harness: no asserted string changed. `native-e2e.mjs` ("more detail" → Hot flashes chip → save → flag queued; the chips still present after returning to Today) passes unchanged: "NATIVE E2E: all passed".


### UI C1: Calendar — month navigation, log any past day, fill = score / border = cycle state

Presentation and screen state only; no new key in the record, nothing new sent. Traced to the source on 16 October 2026.

- **"Estimates — not contraception."** stays on screen verbatim in the confidence card whenever a prediction is shown (every branch of the sentence ends with it; `grep -c "Estimates — not contraception." src/screens/CalendarScreen.jsx` = 3). The sentence around it was reworded so it names one basis only: "Based on the {n}-day cycle you gave at sign-up{ (one logged so far: {len}d)}. After two logged cycles this becomes your own number." when `pred.basis === "told"`, "Based on your last {k} cycles ({lens}d)." when the average comes from logged cycles, and "Based on a typical 28-day cycle until two of yours are logged." with no sign-up answer and nothing logged. Each is literally true of `predict()` (lib/engine.js: `avgLen` is the sign-up length until `lens.length >= 2`, then the logged mean, else 28). The old sentence listed the logged lengths and the sign-up cycle together.
- **Month navigation** is React state in the screen (`mo`), never stored; it reads the same on-device `days` / `pregLog` record for any month.
- **"Log this day"** on an unlogged past day opens the existing edit flow (`startEdit(iso)`), which saves to that date and contributes with that day's own date exactly as "Edit this day" always has; nothing new is shared.
- **Cell names and `scoreInk`** are computed on render from the entry; nothing is stored.
- Harness: the pregnancy day card's "Edit" button is now "Edit this day" (the cycle screen already used it); `scratchpad/walk.mjs:99`, `scratchpad/uiux/t1/walk-t1.mjs:98` and `scratchpad/final-review/axe-edit.mjs:59` click the new name. `scratchpad/uiux/allshots.mjs` prefers a `.calcell` over any `[class*=cal] button` so the "calendar-day" shot still taps a day (the new `.calnav` buttons matched first). No asserted suite string changed; `native-e2e.mjs` passes unchanged ("NATIVE E2E: all passed").

## UI P1 (Patterns) — no privacy sentence moved or reworded

- "Ask about this →" on a Patterns insight card and the starter lists in src/lib/askStarters.js hand a fixed question to the same `runAsk` the Ask button uses. Every one of those questions is answered by the written library on the device (asserted in src/lib/askLibrary.test.mjs), so the path never sends anything: the AI fallback only runs for a question the library cannot match, and only when "Also ask Cyra's AI" is on. The Ask screen's source line and the registration and Settings statements about Ask are unchanged and remain literally true.
- The trend-drop insight, the day pre-selection, the live-region text and "The numbers behind this chart" are computed from the on-device record on each render and are never stored or sent.

## UI R1 (Report) — two new OS hand-offs, one cover line, no sentence weakened

Traced to `src/screens/ReportScreen.jsx`, `src/lib/clipboard.js` and `buildEmail` in `src/App.jsx` on 16 October 2026.

- **"Cyra itself sends nothing; the text goes only where you take it."** (section 4) is unchanged and still literally true. The Report now has four ways out instead of two, and each is started by her tap and leaves through the OS, never through Cyra's server:
  - **Open in email** — the same `mailto:` draft as before (toast unchanged). With more than 1,900 encoded characters the page adds "Long for an email link — use Copy email or Share…" because mail clients drop long links silently; the button is still offered.
  - **Copy email / Copy** — `navigator.clipboard.writeText` through `copyText` in `src/lib/clipboard.js` (toasts unchanged: "Email copied — paste anywhere", "Question copied — paste it anywhere", "Copy blocked — select the text and copy it yourself"). Cyra never reads the clipboard.
  - **Print or save PDF** (new) — `window.print()`. The browser or OS print dialog receives the rendered page (the findings, meanings, scripts, the email preview and the numbers table, which the page opens on `beforeprint`). Where that PDF or print job goes — a printer, Files, iCloud Drive, a print spooler — is the OS's, under its terms; nothing is sent by Cyra and nothing is stored.
  - **Share…** (new, only when `navigator.canShare({ text })`) — `navigator.share({ title: subject, text: emailText })` hands the same email text to the OS share sheet; the target she picks (Messages, Files, a patient portal, AirDrop) keeps it under its own terms. A cancelled share is ignored (`catch(() => {})`), nothing is retried or logged.
  The "Doctor email" entry under "Data flows the app does not mention yet" applies to print and share too: the receiving app may keep a copy before she sends it.
- **"Add to email"** puts up to three of the on-screen scripts into the draft under "Questions I'd like to cover:". The picks are screen state (`useState`), never persisted; they are built into the email text on the device only.
- **Cover line "logged by you · prepared {date}"** (new) is literally true: every figure on the page comes from check-ins she entered, and the date is the device's today. "Logged daily by you. Observations, not diagnoses." under the table is unchanged.
- **Appointment line** reads the next upcoming appointment from the on-device `appts` record Home already shows; "Change" / "Add your appointment date" only open Home's Appointments panel. Nothing new is stored, and the Report still makes no network request (the native suite's "opening the Report sends nothing" check still passes).
- Cover tints read the day scores already on the device; the `.rcov-cells` strip is `aria-hidden` and the number beside it carries the count.

## UI CC1 (Care and Connect) — one hint reworded, one card claim corrected, nothing new leaves the device

Traced to `src/screens/CareScreen.jsx`, `src/screens/ConnectScreen.jsx` and `src/App.jsx` on 16 October 2026.

- **Care disclosure** — unchanged, word for word, and still above the list: "Options for your stage, with the ones that fit what you've logged first. That matching runs on your device, and partners never see your data. Every label below is the honest state of the evidence, including when something is comfort rather than treatment." Still literally true: `shelfItems` is computed in `App.jsx` from the on-device record and nothing on the page makes a request. The new legend under it repeats the four label texts only.
- **"Add to what I'm trying"** (new, every Care card) — appends `{ id, name: "<brand> <offer>", kind, started }` to the on-device `meds` record that Home's "What I'm trying" form already writes, and toasts the form's existing sentence. No partner, no server and no third party is told; the brand name stored is the one already in the app's bundled catalogue, so nothing about her is sent or derived from the tap. `meds` was already in the persisted record and in encrypted backups; no new key.
- **"Partner link coming soon"** — kept on every card, still disabled (`disabled` + `aria-disabled`), still no tap-through, so decision 9 above and mismatch 9 ("No partner tap-through exists") remain true.
- **Connect hint** — reworded from "Optional, private, and judgment-free. This tracks how connected you feel — not just sex — because the research is clear that closeness, fairness, and tension predict desire more than hormones do. Nothing here assumes who your partner is, or that there's only one." to "Optional, private, and judgment-free. It tracks how connected you feel, not just sex, and never assumes who your partner is or that there is only one." The three claims that matter are kept and are true: the screen is optional (nothing requires it), private (`connLog` is DEVICE_ONLY: it is in the persisted record and encrypted backups and in no network payload; `eventsForDay` never reads it) and it asks nothing about a partner's gender or number. The dropped clause was a research framing, not a privacy statement; it survives in the self-care advice card.
- **Connect score card** — the former sentence "Over weeks, Cyra lines this up against your cycle phase and symptoms — so you can see whether low-desire days are really hormonal, or something else entirely." promised a cross-reference the build does not perform (no code reads `connLog` next to `days` or `pred`). It now reads "<Band> connection today. Over weeks this builds a picture next to your symptoms." (pregnancy: "…next to your week of pregnancy and how you felt."), which is true of what the record holds: dated entries she can read back beside her check-ins. The idle sentence "Move the sliders and Cyra scores how connected today felt." is true: the score is computed from the sliders on the device.
- **Hydration, saved line, 7-day strip** — `ConnectScreen` now reads `connLog` (on-device state) for today's entry and the last seven days; the saved score, band word, meter and strip are computed on each render and never stored or sent. "Logged today at NN — saving again replaces it." describes the existing overwrite-by-date behaviour of Save. The toast "Saved — private to your device" is unchanged and still true.

## UI A1 (Ask) — one hint made conditional, one new tap onto the same opt-in, nothing new leaves the device

Traced to `src/screens/AskScreen.jsx` and `runAsk` in `src/App.jsx` on 16 October 2026.

- **Ask hint** — reworded from "Answers come first from Cyra's written evidence library, built from the guidelines your doctor reads and put into plain language. If you turn on Cyra's AI, any answer it writes is labelled. Each answer says where it came from and, when it can, suggests a question for your next visit." to "Plain-language answers from Cyra's written evidence library, built from the guidelines your doctor reads." plus, only in a build with a backend, " If you turn on Cyra's AI below, any answer it writes is labelled." Both sentences are true: the library (`answerLocally`) is tried first on every question with no request, and an AI answer carries the "Cyra's AI" badge and the unchanged footer sentence "Written by Cyra's AI (Claude, made by Anthropic) — not from the written library." A build with no backend has no AI switch and no AI answers, so the AI sentence is not shown there (it would describe a control that does not exist). The dropped third sentence was a description of the card, not a privacy statement; the card's badge, evidence base and visit question now show it. The footer under the screen is unchanged: "Questions are answered on this device from Cyra's written library and aren't sent anywhere." (no backend) and "Questions the library answers stay on this device. If you turn on Cyra's AI, only questions the library can't answer are sent, and never with your name or account." (backend), both still literally true of `runAsk`.
- **"Try asking" starters and "The library can answer"** — every pill hands one of the `src/lib/askStarters.js` strings to `runAsk`; each is matched by the written library (asserted in `src/lib/askLibrary.test.mjs`), so a tap never sends anything, whatever the AI switch says.
- **"Ask Cyra's AI about this"** (new, only on an unmatched answer, only when the build has a backend and the switch is off) — it is a second way to turn on the same opt-in, not a second channel. The tap calls `setAskAI(true)`, which ticks the visible "Also ask Cyra's AI when the library has no answer" checkbox (the same `askAI` key: DEVICE_ONLY, persisted, never restored from a backup), then sends this one question through the existing `runAsk` with the override `{ ai: true }`, which sends exactly what the checkbox path sends: `POST /api/ai/ask` with `{ question }` and nothing else. The button sits directly above the same disclosure sentence the checkbox carries ("When this is on and the library can't answer, your typed words go through Cyra's server to Anthropic, maker of the Claude AI, which keeps them for a limited time. Leave out identifying details."), so the words are read before the tap. After it the switch stays on, as the checkbox would, until she turns it off.
- **Source badge** — "Written library" or "Cyra's AI" is derived only from `askOut.source` and can never claim less than the footer sentence: every server route that returned library text (`server-library`, `server-library-attempted`) still shows the footer sentence saying the question was sent, with the "Written library" badge describing where the words came from.
- **"Copy question"** — hands the visit question to the device clipboard through `copyText` (`navigator.clipboard.writeText`); Cyra never reads the clipboard back. An OS hand-off like R1's, registered here.
- **Memory only** — the question shown at the top of the card is `askOut.question`, React state that is not in `PERSISTED`, not in backups and cleared on reload. No Ask history key was added.

## UI O1 (Onboarding) — two sentences moved, none reworded, nothing new leaves the device

Traced to `src/screens/SplashScreen.jsx`, `src/screens/RegisterScreen.jsx`, `src/screens/IntakeScreen.jsx` and `REG_STAGE` / `regPal` in `src/App.jsx` on 16 October 2026.

- **Splash promise** — "Your health log lives on your device. Nothing about your health leaves it unless you turn on a feature that tells you exactly what it sends." moved, unchanged, out of the five-sentence hint into its own paragraph (`p.splashpriv`, with a decorative lock) directly above "Get started". The other three sentences became the three icon rows above it, also unchanged. Still literally true: every server path for health data (weekly counts, Cyra's AI, Oura, Fitbit/Garmin/Whoop) is an opt-in that states what it sends before it is turned on (decision 1 above).
- **Email clause** — the placeholder "Email (optional, kept only on this device and in backups you save)" was being cut off inside the field at phone width. The placeholder now reads "Email (optional)"; the clause is on screen in full as the helper line "Kept only on this device and in backups you save." directly under the field, and the input's `aria-label` keeps the whole original sentence, so screen readers and the test suites hear and find the same name. Still true: `finishReg` keeps the email in `acct` on this device only; it is in an encrypted backup she saves and nowhere else; Anonymous Mode drops it (decision 7 above).
- **Step 1 reordered, nothing removed** — the inputs come first, then Anonymous Mode, then the providers, the provider footnote ("Apple, Google or Facebook will know you're setting up Cyra. None of your health data goes to them, and Cyra's server erases what they send within 5 minutes.") and both detail panels ("What Cyra's server sees", "Exactly what's shared"), every sentence word for word. Apple stays first.
- **Stage palette preview** — picking a stage card recolours the registration chrome from `PALETTES` on this device. `reg.stage` was already held in memory until finishReg; nothing new is stored, sent or persisted by the preview.
- **Consent step** — the six data facts gained a decorative icon each; their text is byte-identical. The cadence grid, the consent rows, their descriptions and the Terms line are unchanged, and nothing is pre-ticked.
- **Intake** — "Question n of 4", a Back link and a live region were added; the hint and its weekly-counts parenthesis are unchanged.

## UI S1 (Settings and palette) — one new device-only key, two sentences moved, none weakened, nothing new leaves the device

Traced to `src/components/SettingsSheet.jsx`, `src/components/DataControls.jsx`, `src/components/PaletteSheet.jsx`, `src/components/pots/PotsAddon.jsx` and `exportBackup` / `importBackup` / `PERSISTED` / `DEVICE_ONLY` in `src/App.jsx` on 16 October 2026.

- **New on-device key `lastBackupAt`** (DEVICE_ONLY) — the local calendar day (`YYYY-MM-DD`) this device last made an encrypted backup; nothing else, nothing about her health. It is written only when `exportBackup` succeeds (after the share sheet returns on the phone, after the download is triggered on the web; a cancelled share writes nothing). It is shown as "last backup today / yesterday / N days ago / Mon D" in Settings → Your data. It is saved with the record on this device like the other per-device keys, is `delete`d from the snapshot before encryption so it is never in a backup file (verified by decrypting an export in the S1 acceptance run), is left out of what other tabs adopt (RECORD excludes DEVICE_ONLY), is kept as this device's own value on restore (`keep`), and goes with everything else on Delete everything (the page reloads from an empty store). It is in no network payload: `grep lastBackupAt src/lib/api.js src/lib/pulse.js src/lib/notifications.js src/lib/wearables.js` finds nothing.
- **"N days logged"** — a count of days with a check-in on this device (`days.length`, or the pregnancy log's days), computed on screen, never stored or sent.
- **Settings → Add-ons, POTS tools, off (changed):** "For a racing heart, dizziness or feeling faint when you're upright, with or without a diagnosis: a standing test, drinks and salt, symptoms, medicines, an exercise plan and a clinician report, on Home." The two sentences it no longer carries, "Works alongside {stage}. It doesn't change your life stage.", moved verbatim to the first line of the row's "Exactly what's kept" panel, which is part of the same screen (hidden until opened, as every Details panel). Still true: the add-on never writes `stage` or `stageName` (A13.1), and the feature list names only what the build ships.
- **Reminders row, static web build** — when reminders cannot work at all (this browser can't show them, or a web build with no server) the Turn on switch is replaced by an "Unavailable" chip; the sentence "Reminders aren't available in this version of Cyra." and the "Off" title are unchanged. A configured server that is merely unreachable keeps the switch, because reminders can work there once it answers. No privacy sentence was moved: the "A plain reminder, nothing about your health in it…" paragraph and the "Exactly what's kept" facts still show whenever a web build has a server.
- **Nudge hint** (new, three variants: "You chose no reminders, so there's nothing to time." / "Reminders are off — this time is used once you turn them on." / "Reminders aren't available here, so this time isn't used.") — each describes what `applyReminders` does with `quietHours` in that state: nothing is scheduled under rhythm "When I feel like it", nothing while `reminders.enabled` is false, nothing in a build without reminders. `quietHours` is still stored on the device and in backups as before.
- **Palette sheet** — each option now sets CSS custom properties on its own button to preview its colours; `palIdx` is stored and restored exactly as before. Nothing else changed.
- **Backup and restore fields** — visible labels ("Passphrase", "Repeat it", "Backup file") were added around the inputs; their aria-labels, placeholders and the no-save attributes (`autocomplete="off"`, `data-1p-ignore`, `data-lpignore`) are unchanged, and the passphrase still lives only in the form's state.
- **Every other Settings sentence** (the "Your check-ins, notes and history are stored…" line and its drivers, "What can leave this device", the weekly-counts row and "Exactly what's sent", the backup and delete panels and their Details) is byte-identical; the rows were only grouped and given icons.

## UI PT1 (POTS) — two sentences moved, none reworded, nothing new leaves the device

Traced to `src/screens/PotsScreen.jsx`, `src/components/pots/PotsToday.jsx`, `src/components/pots/PotsHome.jsx`, `src/components/pots/QuickLog.jsx`, `src/components/pots/FluidSalt.jsx`, `src/lib/pots.js` and the `onDrink` handler in `src/App.jsx` on 16 October 2026. The POTS source grep in `src/lib/pots.test.mjs` still covers every changed POTS file: no network, storage or networked-module call.

- **POTS page hint after setup:** on screen it now reads "Kept on this device and ready for your clinician." The rest of the hint, "Never part of weekly counts. Cyra can't diagnose POTS; only a clinician can, and good notes make that visit faster.", is still in the same paragraph in a visually hidden span, so the paragraph's text is the unchanged HINT for assistive tech. The two claims it makes are shown again, verbatim, under the Today section as "Never part of weekly counts. Cyra can't diagnose POTS; only a clinician can." (`TODAY_FOOT_2`), directly after the unchanged Today footer "Saved on this device as you tap. Cyra's server never gets your POTS log, and it isn't part of weekly counts." Both are true as before: `eventsForDay` reads no POTS field (unit test e), and no POTS output states or denies a diagnosis (`POTS_BANNED`). The first-run cards keep the whole hint on screen. "Not being saved on this device right now (see Settings → Your data). …" (HINT_UNSAVED) is unchanged and shown whole on top whenever the record isn't being saved; the footer variants for that state are unchanged too.
- **Home "POTS today" card, one-tap drink:** "+ Add" logs her usual drink button through the same `addIntake` as the page (a POTS write into `pots` on this device, nothing else), shows the same toast ("Added 250 ml. 0.5 L today", `intakeToast` in `src/lib/pots.js`) and the same "Last … Undo" row. A drink button whose sodium is still unknown opens the page instead of logging. No new key, no new payload: `pots` is still the only POTS key, still in `PERSISTED`, still outside weekly counts and Ask (`runAsk` sends `{ question }` only).
- **Home meters:** "Fluids 0.5 L of your 2.5 L · Sodium 480 mg" is now read rather than seen while two meters show the same two numbers against her own goals; both are computed on screen from `dayTotals`, never stored or sent.
- **"N days logged · Make a report for your clinician"** (Today footer, from three logged days): a count of days with POTS entries on this device, computed on screen (`daysLogged`), never stored or sent; the link opens the Report section, whose file statements are unchanged.
- **Simple view tiles without a button:** "Tap to add your first drink" / "Tap to add your first salt" replace "Add a drink button in POTS settings" / "Add a salt button in POTS settings"; they name what the tap does (the amount sheet, which can save the amount as a button). No privacy claim is involved.
- **Every other POTS sentence** (the Settings switch and its "Exactly what's kept" panel, the turn-off and erase cards, the sodium hint, the medicine footer, the report and spreadsheet statements, the safety cards) is byte-identical.


## Local-first L1 (installable, opens offline) — one new device-only key, six new statements, nothing new leaves the device

Traced to `public/sw.js`, `vite.config.js` (`cyraServiceWorker`), `src/lib/pwa.js`, `src/lib/swBuild.js`, `src/lib/notifications.js`, `src/components/Pwa.jsx`, `src/components/SettingsSheet.jsx`, `src/components/DataControls.jsx`, `src/screens/HomeScreen.jsx`, `src/screens/RegisterScreen.jsx`, `public/manifest.webmanifest`, `index.html` and `App.jsx` (`PERSISTED` / `DEVICE_ONLY`, the autosave merge, `exportBackup` / `importBackup`, `cleanUpHere`) on 22 October 2026.

**What the service worker stores.** Only Cyra's own build files: the exact `BUILD.files` list that `vite.config.js` writes into the built `sw.js` (`/index.html`, every file under `/assets/` — the script, the stylesheet and the bundled font files — `/manifest.webmanifest` and the five `/icons/*.png`), in one cache named `cyra-shell-<version>`. It is filled once, at install, by `cache.addAll(BUILD.files)`. It never stores health data (the record stays in IndexedDB, which the worker never opens: the source has no `indexedDB`), never an answer from Cyra's server or any other site, and never anything under `/api/`: its fetch handler returns without answering for every non-GET request, every cross-origin request and every `/api/` path, and the source has no `cache.put`, so there is no runtime caching at all. A network answer to a navigation is passed to the page and never written. The unit tests (`src/lib/sw.test.mjs`) run the worker with a fake global and assert each of these; the L1 acceptance run checked, after an online session on a build with an API base whose requests were answered, that every cached URL is in `BUILD.files` and none is under `/api/` or on another origin.

**What the service worker requests.** Same-origin GETs for the files above (at install, and as a fallback when a cached file is missing), the network-first navigation the page would have made anyway, and the browser's own update checks for `/sw.js` (on navigation, and from the page at most once an hour when Cyra comes back on screen, `checkForUpdate`). Each carries only what any page load carries (IP address, user agent, the usual request headers) and nothing from the record. It never contacts Cyra's API origin, Oura, Terra or any other site.

**When it exists.** The app registers it only on the web (`isNative()` gates `registerWorker`, the install listeners and every install UI), only in a production build, and only while this device holds a record (`phase === "app"`; never on the splash or during registration). The phone app never registers it; `sw.js`, the manifest and the icons ship in its web assets unused. Delete everything unregisters every service worker and then deletes every `cyra-shell-*` cache before the record is cleared, and the splash it lands on never registers again (acceptance: 0 registrations and no `cyra-shell-*` cache right after, and 2 s later).

**New on-device key `installHint`** (DEVICE_ONLY) — `null`, `"dismissed"` (she hid the Home install tip, or dismissed the browser's install dialog the tip opened) or `"installed"` (the browser reported the install, she accepted the dialog, or Cyra was opened standalone). Nothing about her health. It is saved with the record on this device, is left out of what other tabs adopt (RECORD excludes DEVICE_ONLY), is `delete`d from the snapshot before encryption so it is never in a backup file (acceptance: a decrypted backup has no `installHint`), is kept as this device's own value on restore (`keep`; acceptance: a crafted backup carrying `"installed"` left this device's `"dismissed"` in place), only ever gets stronger when saved (`mergeInstallHint`, so a stale tab can't bring the tip back), and goes with everything else on Delete everything. It is in no network payload: `grep installHint src/lib/api.js src/lib/pulse.js src/lib/notifications.js src/lib/wearables.js` finds nothing.

**New statements, each true of the build:**
- **Manifest description** — "Track periods, pregnancy and the transition in 30 seconds a day. Your health log lives on your device." (shown in browser install dialogs and app info). The second sentence is the first sentence of the splash promise, unchanged in meaning; true in every build (the record is in IndexedDB or the app sandbox).
- **Home tip, prompt mode** — "Install Cyra to open it like an app, even without a connection." True: the worker serves the precached shell and the record is local. It says "opens", not "works", so server features (weekly counts, Cyra's AI, wearables, web reminders) aren't implied to work offline. Shown only with a captured Chromium install prompt, from 3 logged days, with the record in IndexedDB.
- **Home tip, iOS** — "Add Cyra to your Home Screen to open it like an app." No privacy claim.
- **Settings → Install, prompt mode** — "Install Cyra on this device" / "Opens in its own window from your home screen or app list, even without a connection, with the same record you have here." "The same record" is true on Chromium, where the installed app shares this origin's IndexedDB; the row shows only when `storageDriver` is `indexeddb`, so it is never shown for a record held in memory.
- **Settings → Install, iOS** — "Tap Share, then Add to Home Screen." and "Cyra on your Home Screen starts with its own record, separate from this one in your browser. To bring your check-ins along, make an encrypted backup below, then restore it there from Cyra's first screen." This matches WebKit's documented behaviour (Home Screen web apps get their own storage, separate from Safari). **Release check:** confirm it on a real iPhone and iPad (iOS 17, 18 and 26) before release; if a version shares storage, change the sentence before shipping.
- **Settings → Your data** — "This browser also keeps a copy of Cyra's own app files, so Cyra opens without a connection. That copy holds none of your check-ins, notes or settings." directly under the unchanged storage line, on the web only, once the worker is active and a `cyra-shell-*` cache exists (`offlineReady`). True: the cache holds exactly `BUILD.files`. It is plain JSX gated only by the `offlineCopy` prop.
- **Delete everything → More about deleting** — "Cyra's offline copy of its own app files is removed from this browser too." (same condition). True: `cleanUpHere` unregisters every worker and deletes every `cyra-shell-*` cache before the record is cleared.
- **Toasts and the update row** — "Cyra is installed. Open it from your home screen or app list." (after an accepted dialog), "Tip hidden. Install stays in Settings." (true: the tip shows only in the modes where Settings shows the Install group, and hiding it changes only `installHint`) and "A new version of Cyra is ready · Reload". No privacy content; none is shown on its own.
- **Reminders, worker not active** — when the service worker never becomes active, `notifications.js` now stops before asking Cyra's server or the push service anything and the toast reuses the existing sentence "Couldn't set up reminders in this browser — try turning them on again" (not "Cyra's server couldn't set up reminders", which would blame the server for something it was never asked); Settings shows the existing "Couldn't set up reminders just now — tap Turn on to try again".

**Changed (tech-lead amendment):** Registration step 1, "What Cyra's server sees", first bullet.
- Old: "An encrypted backup keeps everything except your ZIP and age band."
- New: "An encrypted backup keeps your name, email and other sign-up answers, except your ZIP and age band."
- Why: `installHint` (like `lastBackupAt` before it) is left out of backups, so "everything" was no longer literally true. The new sentence names what the bullet is about (step 1's name and email and the other registration answers) and is true: `exportBackup` keeps `acct` and `regAnswers` minus `zip` and `age`; Anonymous Mode keeps no name or email anywhere (the next bullet).

**Unchanged and re-verified:**
- **Splash** — "Your health log lives on your device. Nothing about your health leaves it unless you turn on a feature that tells you exactly what it sends." Still true: the worker's only requests are GETs for Cyra's own static files and `/sw.js` update checks to the site that already serves Cyra, carrying nothing but what any page load carries; it never contacts Cyra's API origin or `/api/`.
- **Settings → Your data** — "Your check-ins, notes and history are stored … Cyra's servers don't keep a copy." and "What can leave this device": the offline copy stays on the device, holds no record data and isn't a server copy.
- **Code and docs** — the `App.jsx` header comment, the `public/sw.js` header, README's Privacy bullet and spec A14.1 say the same thing: the web build's worker shows reminders and keeps Cyra's own app files for offline use, fetches only those files from the site that serves Cyra, and never stores health data or any server answer.

**Data-flow note.** No new destination: the manifest, the icons and the worker's files come from the site that already serves Cyra. Browsers fetch the manifest and the 192px icon at page load like any other same-origin file. The harness checks that count requests (native and web-live "no request at all" / "no /api request") are unchanged, because they count `/api/` and the API origin only, and the worker never touches either.

## Local-first L2 (Light and dark mode) — one new device preference, one sentence added, one extended, nothing new leaves the device

Traced to `src/lib/appearance.js`, `src/lib/constants.js` (`PALETTES` / `ORGS` dark sets, `SCHEME_TOKENS`, `FAMILIES` dark, `RAMPS_DARK`, `vizVars`), `src/lib/engine.js` (`scoreRgb` / `scoreColorOf` / `inkOn`), `src/styles.js`, `src/components/Shell.jsx`, `src/components/SettingsSheet.jsx`, `src/components/PaletteSheet.jsx`, `src/components/DataControls.jsx`, `src/screens/RegisterScreen.jsx`, `src/lib/potsReport.js`, `index.html` and `App.jsx` (`PERSISTED` / `DEVICE_PREFS`, `exportBackup` / `importBackup`, the print listeners, `applyDocumentScheme`) on 22 October 2026.

**New on-device key `appearance`** (a `DEVICE_PREFS` key, not DEVICE_ONLY) — `"system"` (the default), `"light"` or `"dark"`; anything else or missing reads as `"system"` (`cleanAppearance`). It describes this device's display, nothing about her health.
- **Where it lives:** in the on-device record only, like every other persisted key: IndexedDB `cyra` / `state` on the web, the app's own `NoCloud/cyra-state.json` on the phone. Never in cookies or localStorage: `src/lib/appearance.js` contains no `localStorage`, `sessionStorage`, `document.cookie` or `fetch(` (a unit test scans for each), so the Your data sentence "(not cookies, not localStorage)" and the web-live wipe check `localStorage.length === 0` still hold. (`grep -rn localStorage src` finds only that sentence, the long-standing "NOT localStorage" comment at the top of `src/lib/storage.js`, and the test files.) The cost is deliberate: with an explicit choice that differs from the device setting, the page wears the device's scheme until IndexedDB answers, while it is still empty (index.html's loading background, then an empty `<main aria-busy>`). The first frame with any content already wears the chosen scheme, and nothing fades across: the `.cy` background transitions only inside the `.repaint` window of a tap, and hydrate never sets it (acceptance, Dark on a light device and Light on a dark one, three runs each: content first appeared 90–161 ms after navigation, with the final background and button colours in that first frame and no `.repaint`; the empty `<main aria-busy>` before it lasted 30–73 ms).
- **Tabs:** it stays in RECORD, so every open tab of this browser follows a change (they are one device). The adopting tab writes nothing back (acceptance: after Dark in tab A, tab B turned dark in about 0.5 s, its page background and cards in one frame with no crossfade, and the stored record still said `"dark"` once both settled).
- **Backups:** `exportBackup` deletes every DEVICE_PREFS key from the snapshot before encryption, so it is never in a backup file (acceptance: a backup exported while Dark, decrypted with `lib/backup.js` `decryptBackup` and its passphrase, has no `appearance` and still no `lastBackupAt`). `importBackup` skips it (`skip: [...DEVICE_ONLY, ...DEVICE_PREFS, "reminders"]`) and keeps this device's value (`keep`; acceptance: restoring that backup into a device set to Light left it Light, and the record still held `"light"`).
- **Erase:** Delete everything and Start over remove it with the rest of the record; the next launch is System (acceptance: after Delete everything in a dark browser the splash was dark, through System, and the record was gone).
- **Network:** in no payload. `grep -n appearance src/lib/api.js src/lib/pulse.js src/lib/notifications.js src/lib/wearables.js` finds nothing. System is read with `matchMedia("(prefers-color-scheme: dark)")`, which makes no request, in every build configuration (with or without `VITE_API_BASE` or `VITE_FEATURES`). Acceptance: the set of request paths during a dark walk of every tab, Settings and the palette sheet equals the light walk's, with no `/api` request.

**New sentence, Settings → Appearance** (`p.rfoot` under the System / Light / Dark control, between Add-ons & sharing and Your data): "System follows this device's light or dark setting. Your choice stays on this device and isn't part of a backup." True: System resolves through `matchMedia` and follows a change live (`resolveScheme`); the choice is saved only in this device's record and every tab here shares it, which is still "this device"; `exportBackup` deletes it before encryption and a restore never takes one from a file.

**Extended sentence, Settings → Your data → Restore → "What a restore changes", first item.**
- Old: "Your settings are replaced too, except this device's choices about weekly counts, Cyra's AI and browser reminders."
- New: "Your settings are replaced too, except this device's choices about weekly counts, Cyra's AI, browser reminders and appearance (light or dark)."
- Why: once `appearance` is left out of backups and kept on restore, the old list was incomplete. No other sentence in that list changed.

**New line, palette sheet** (`p.rfoot` above Done): "Showing the light versions. Settings → Appearance switches between light and dark." ("dark versions" in dark mode). It makes no privacy claim; it is recorded because the sheet sits beside privacy copy. The rows preview `paletteFor(p, scheme)`, the light values or the palette's `dark` object; `palIdx` is stored exactly as before.

**index.html.** `<meta name="color-scheme" content="light dark">`, two theme-color metas with `media` (`#EDE4DC` light, `#1B150E` dark) and `--doc-bg` (the same two values) in the inline style: no new request, asset or font. `applyDocumentScheme` writes only `documentElement.style.colorScheme`, `--doc-bg` and the metas' `content`.

**Print and the POTS files.** Printing renders the light palette: `beforeprint` and `matchMedia("print")` flip the scheme to light with `flushSync` before the browser takes its snapshot (acceptance: the Report's "Print or save PDF" in dark printed `data-scheme="light"`), and a print neither event reaches falls back to a monochrome black-on-white rule in the print stylesheet. The POTS PDF and CSV are unchanged: `lib/potsReport.js` still draws with the light `RAMPS.peri` and never reads the scheme or the appearance (a unit test scans its code; acceptance: the POTS PDF downloaded in light and in dark is byte-identical).

**One legend word per scheme, Report → What stands out** (the first finding's meter legend). In light, and in print, which always resolves to light, it is byte-identical: "Darker = moderate or strong". In dark it reads "Full colour = moderate or strong". It makes no privacy claim; it is recorded because the dark colours alone would have made the light wording false on the screen she shows her clinician. The moderate-or-strong segment is the family colour itself and the other symptom days a 34% tint of it into the card (`.fm-strong` / `.fm-any`). On a light card the tint is paler, so that segment is the darker one. On a dark card the tint is darker, so "Darker" pointed at the mild days (relative luminance, strong vs tint, on the teal dark card: Heat 0.206 vs 0.046, Pain 0.287 vs 0.061). "Full colour" holds on every dark card and in the monochrome print fallback alike. `strongMeterWord(scheme)` in `lib/appearance.js` picks the word, and a unit test checks it against the luminance order of the two segments for every family on every light and dark card.

**Every other sentence** in the app, the registration flow, Settings, the backup and delete panels and the POTS screens is byte-identical. Apart from that legend word, the dark palettes, the status tokens and the data-viz steps change colour only.

## Local-first L3 (data model and plan hooks) — no screen sentence added, moved or reworded; nothing new stored or sent

Traced to `src/lib/record.js`, `src/lib/plan.js`, `src/lib/storage.js` (load), `exportBackup` / `importBackup` / `entryOn` in `src/App.jsx` and the save handler in `src/screens/TodayScreen.jsx` on 22 October 2026.

**No new key, no new payload.** `PERSISTED`, `DEVICE_ONLY`, `DEVICE_PREFS` and `RECORD` moved from `src/App.jsx` to `src/lib/record.js` with the same keys in the same order (pinned by `record.test.mjs`), their code comments moved word for word. So what is saved on the device, what another tab takes over and what a restore applies are unchanged (acceptance: on the demo build, the record saved after registering and a check-in has `Object.keys` equal to `["v", "savedAt", "phase", ...PERSISTED]`, identical to the same run on the build before L3). `plan.js` imports nothing, stores nothing and sends nothing; `noteExport` returns `null` while exports are unlimited, so no count of exports is kept. No `.jsx` file imports `plan.js`, and the built bundle contains no "paywall" or "premium".

**Backup file contents unchanged.** The transform `exportBackup` applied inline is now `backupCopy()`: drop `regAnswers.zip` and `.age`, keep only `reminders.enabled`, and delete every `NOT_IN_BACKUP` key — `lastBackupAt`, `installHint` and `appearance` (the DEVICE_PREFS key), the same three the inline code deleted. A unit test proves its JSON is byte-identical to the old inline code; a decrypted web export from this build has the same top-level keys, in the same order, as one from the build before L3, and the native suite decrypts a phone backup as before. These on-screen sentences stay literally true:
- "Your age band, plus an optional ZIP. Both stay on this device."
- "Kept only on this device and in backups you save."
- "These answers stay on this device, and go into an encrypted backup only if you save one."
- The "last backup" line's date is still never in the file.

The new code comment above `NOT_IN_BACKUP` names the three keys it leaves out of the file, and the JSDoc of `backupCopy()` says the other DEVICE_ONLY consents and bookkeeping are still in the file and that a restore never applies them (`importBackup`'s `skip` and `keep`, unchanged).

**Loads pass through `migrate()`**, which returns every version-1 record as the same object (unit-tested, including that it never throws, so a damaged or unexpected record can't turn the web store `unreadable` or show the phone's record-unavailable screen because of it). Nothing is rewritten, dropped or re-saved because of it, and `validateRecord()` is not called at runtime. A backup made by the build before L3 restores on this one ("Backup restored", the same "{N} days logged" in Settings).

**`entryOn` and the check-in save.** `entryOn` now reads through `entryFor` (the first entry for a date, as `days.find` did; `null` instead of `undefined` when there is none, and every caller only tests truthiness), and Today's save through `upsertDay` (the same replace-and-sort, unit-tested against the old expression). What is saved for a day is unchanged.

**Docs.**
- `docs/ARCHITECTURE.md`'s storage sentences are taken from `src/lib/storage.js`'s header and `docs/NATIVE.md`. Its §1 Principles sums up the network flows in two sentences and points to the README's Privacy section and the `App.jsx` header for the full list:
  - "The health record lives on the device that made it and is never sent to a server (CLAUDE.md, hard rules). The optional server features she turns on send only what their in-app disclosure says, never the record". It does not say "health data never goes to a server": the weekly-count flags, the typed question for Cyra's AI and readings from an Oura, Fitbit, Garmin or Whoop connection, once she turns each on, do reach Cyra's server as disclosed; no request carries the record.
  - "A build without `VITE_API_BASE` makes no request to Cyra's server at all (on the web it fetches only Cyra's own app files from the site that serves it). With one, the server answers one request per launch, once a life stage is set, for last week's anonymous counts (no health data, no life stage and no identifier, only what any request carries: IP address and user agent), and otherwise handles only the features she turns on or starts (sign-in, web reminders, sharing weekly counts, Cyra's AI, wearable connections), each as its disclosure says … It never receives the record." Checked against `src/App.jsx` (the `fetchPulse()` effect runs once per launch as soon as `stage` is set and `API_BASE` is not empty, with no opt-in; `startSocial` asks the server only when she taps a sign-in button; the header's "A build without VITE_API_BASE makes neither kind"), `src/lib/pulse.js` ("one GET /api/pulse with no query", "every launch, no opt-in needed") and the README ("Each launch, no health data: once a life stage is set, one request for last week's anonymous counts"). True with and without `VITE_API_BASE`, on the web and on the phone.
- Its key table was checked against `backupCopy`, `importBackup` (`skip`, `keep`, `restoreRem`, the wearable merge) and `adoptRecord`, including that the per-device consents (weekly counts, Cyra's AI, unfinished Terra disconnects) are inside a backup file but never applied by a restore, and that `installHint` and `appearance` are never in the file. Its derived-data paragraph names the one derived value sent with weekly counts (mood swings before a predicted period, worked out from the prediction in `eventsForDay`), adds that this flag waits in the on-device queue until it is sent, and adds that the Report's "Print or save PDF" button hands the page on screen to the browser's print dialog and its "Share…" button (Web Share, shown wherever the browser offers it, on a phone or a computer) hands the email-draft text to the app she picks, each only when she taps it (`window.print()`; `navigator.share({ title, text: emailText })` behind `canShare` in `src/screens/ReportScreen.jsx`, whose header says the text leaves by email, clipboard, print dialog or share sheet).
- `docs/MONETIZATION.md`'s rules are commitments for future paid features. Its statements about this build were checked against `plan.js`, the README ("there is no analytics, advertising or tracking code"), `grep -rn "/api/" src` (only ai, integrations, oauth, pulse and push) and `backend/config/app.json` (modules oauth, integrations, pulse, push, ai): one free plan, no paywall or purchase code, no analytics, advertising or tracking code, and no call to the partner, referral, affiliate or payout endpoints, which production does not mount. Its Care-shelf line quotes the Care screen ("partners never see your data") and spec §1.

## Local-first L4 — feature flags, the two-module server and the cloud backup scaffold (both configurations)

Traced to `src/lib/features.js`, `src/lib/disclosures.js`, `src/lib/backup.js`, `src/lib/cloudBackup.js`, `src/App.jsx`, the screens and components that read them, `backend/config/app.json`, `backend/src/core/registry.js`, `backend/server.js` and `backend/src/modules/backup/index.js` on 22 October 2026. Owner decisions D2 (server surface by configuration) and D3 (encrypted cloud backup scaffold).

**The flags.** `VITE_FEATURES` (build time; unset or empty = the defaults; a list replaces them; `all`; `none`):

| Flag | Offers | Backend module | Default |
|---|---|---|---|
| `wearables` | Oura, Fitbit/Garmin/Whoop (Terra), on the phone Apple Health / Health Connect; Home's Wearables door, panel and cards; wearable milestones; POTS watch/ring rows | `integrations` | off |
| `counts` | "You're not alone" (one read per launch) and "Share anonymous weekly counts" | `pulse` | off |
| `ai` | "Also ask Cyra's AI when the library has no answer" | `ai` | on |
| `webReminders` | check-in reminders in a browser (phones always have local reminders) | `push` | on |
| `cloudBackup` | nothing yet (scaffold) | `backup` | off |
| `signin` | Apple / Google / Facebook name-and-email prefill on step 1 | `oauth` | off |

`signin` is a sixth flag beside D2's five: production no longer mounts `oauth` (D2: push + ai), so without a flag the default build would show provider buttons that end in "Couldn't reach the sign-in service". A flag decides only what the build offers; each opt-in still starts off for her.

**What the default build sends** (flags `ai,webReminders`, with `VITE_API_BASE` set): nothing at launch and nothing during registration, Home, a check-in save, Settings or Ask, until she opts in. Then only (1) the typed question, `POST /api/ai/ask` with the JSON body `{question}` alone, after she ticks "Also ask Cyra's AI" and the library has no answer; and (2) on the web, after she turns reminders on, the browser's push address and keys, reminder days, time and time zone (`/api/push/*`), which turning them off erases. No weekly counts (no read, no tally), no wearable request, no sign-in request, nothing to `/api/backup`. Measured by `lf/l4/flags-e2e.mjs` (fake backend, every request logged): zero requests from the splash through registration, Home with every door and Details opened, a Today save, Settings and Ask with the box unticked; then exactly one `POST /api/ai/ask` whose body has only `question`. A `none` build made zero requests for the whole walk. Without `VITE_API_BASE` nothing is sent in any configuration, as before.

**Production backend.** `backend/config/app.json` modules = `["push", "ai"]` (`registry.js` `PRODUCTION_MODULES`). `oauth`, `integrations`, `pulse` and `backup` stay in the code and in `config/app-dev.json`; listing one in `app.json` mounts it again (`prod-smoke.js`: production with the extra four listed mounts six modules and `/api/pulse`, `/api/oauth/providers`, `/api/integrations/sources` answer, `POST /api/backup` stores a blob). Production answers 404 for `/api/pulse`, `/api/pulse/tally`, `/api/oauth/*`, `/api/integrations/*` and `/api/backup*`. CORS now also allows `PUT` (for the backup module's replace), for every module; no module other than backup has a PUT route.

**Earlier records** (made by a build with more features, or restored from a backup of one). A flag never deletes or changes recorded data, and backups still carry it:
- A queued weekly-counts tally is never sent (`flushPulse` and `contribute` return at once without `counts`), and the stored `research` choice is kept but not shown (Today's sharing note also needs `counts`; the header's "· sharing counts ✓" is gone since 2026-11-25: the switch's own "✓ On" on You → Privacy & your data says it).
- Wearable rows (`wearData`), connections (`wearSources`) and unconfirmed Terra disconnects (`terraOff`) are kept but not shown, synced, collected, checked or disconnected: no request to `/api/integrations` (connect, sync, the Terra collect on launch and return, the disconnect retries, the Oura check after a restore, Delete everything's Oura and Terra steps). So Delete everything shows one new line when the record still holds a real (non-demo) connection or an unconfirmed Terra disconnect (below).
- A web push subscription left on by an earlier build, in a web build without `webReminders`: at launch the switch is turned off, the browser subscription is cancelled and its address is asked to be forgotten (clean-up: `DELETE /api/push/subscribe {endpoint}`), and no subscribe ever happens; with no known address no request is made (`flags-e2e`, VITE_FEATURES=ai). Forgetting addresses still held (`retryPushForget`, Delete everything's push step) stays as it was in every configuration, because the server may still hold them; these fire only when such an address exists.
- Restoring a backup made with reminders on: in a browser the switch stays off as before, and the toast "Backup restored. Reminders stay off in this browser — turn them on in Settings if you want them here." shows only where this build has a reminders row (`remindersInBuild`: web with `webReminders`). In a web build without `webReminders` the toast is exactly "Backup restored", since Settings there has no reminders to turn on (`flags-e2e`: the `none` build restores a backup holding `reminders.enabled: true` and gets "Backup restored"; the default build gets the full sentence, unchanged).
- A stored "Also ask Cyra's AI" choice in a build without `ai` (or without a server) does nothing: Ask shows its existing library-only hint and footer "Questions are answered on this device from Cyra's written library and aren't sent anywhere."

**New sentence.** "Cyra can't end a wearable connection from this version. If you connected Oura, Fitbit, Garmin or Whoop to Cyra before, remove Cyra in that account's connected apps (Fitbit, Garmin and Whoop may list it as Terra)." (`LEGACY_WEAR_LINE`, a `.rfoot` directly under the Delete everything confirm). Shown only when `wearables` is off AND the record holds a real Oura/Terra connection or an unconfirmed Terra disconnect, because this build doesn't ask the server to end it. True: the wipe's Oura and Terra steps run only with `wearables`, and every connection named can be removed in the provider's connected-apps list (the Terra naming matches the existing STAYS text). `flags-e2e` restores a backup holding an Oura connection into the default build: the line shows, Home shows no wearable, Delete everything makes no `/api/integrations` request, and the restored record still holds `wearSources.oura`.

**Statements rebuilt from the flags** (`src/lib/disclosures.js`; text generated from the builders, so it is exactly what each build shows; `disclosures.test.mjs` pins every `all` output byte for byte to the pre-L4 literals and checks every one of the 64 flag combinations, web and phone, with and without a server, for clean sentences):

| Statement (builder) | `all` (= before L4, except where the row says) | default (`ai,webReminders`) | `none` |
|---|---|---|---|
| Step 1 “What Cyra's server sees” (serverSees; with a server) | “An encrypted backup keeps your name, email and other sign-up answers, except your ZIP and age band.” / “Anonymous Mode skips your name and email entirely.” / “Cyra's servers keep no account and no profile of you in either mode: no age, health history or check-ins.” / “A few optional choices send a little to Cyra's server, and each one says exactly what before you turn it on.” / “Two of them keep a little there while they're on. Browser reminders: this browser's push address and its encryption keys, your reminder days, time and time zone, and the last day a reminder went out. Fitbit/Garmin/Whoop sync: new readings, held up to 7 days until this device collects them.” / “Turning one off erases it from Cyra's server. If the server can't be reached then, Cyra keeps asking until it confirms, and Delete everything tells you if anything stays connected.” / “If you choose to share weekly counts, they're added to anonymous weekly totals that stay on the server.” / “Sign-in prefill and Oura connect leave your name and email, or your Oura access, there for 5 minutes at most.” / “Like any app that goes online, our server and its host see your device's internet address and app or browser type when the app connects. Cyra's own code doesn't keep the address.” | “An encrypted backup keeps your name, email and other sign-up answers, except your ZIP and age band.” / “Anonymous Mode skips your name and email entirely.” / “Cyra's servers keep no account and no profile of you in either mode: no age, health history or check-ins.” / “A few optional choices send a little to Cyra's server, and each one says exactly what before you turn it on.” / “One of them keeps a little there while it's on. Browser reminders: this browser's push address and its encryption keys, your reminder days, time and time zone, and the last day a reminder went out.” / “Turning it off erases it from Cyra's server. If the server can't be reached then, Cyra keeps asking until it confirms.” / “Like any app that goes online, our server and its host see your device's internet address and app or browser type when the app connects. Cyra's own code doesn't keep the address.” | “An encrypted backup keeps your name, email and other sign-up answers, except your ZIP and age band.” / “Anonymous Mode skips your name and email entirely.” / “Cyra's servers keep no account and no profile of you in either mode: no age, health history or check-ins.” |
| The same, in a build without VITE_API_BASE (new in every configuration: before L4 a build with no server showed all nine bullets, although no choice could reach a server) | “An encrypted backup keeps your name, email and other sign-up answers, except your ZIP and age band.” / “Anonymous Mode skips your name and email entirely.” / “Cyra's servers keep no account and no profile of you in either mode: no age, health history or check-ins.” | “An encrypted backup keeps your name, email and other sign-up answers, except your ZIP and age band.” / “Anonymous Mode skips your name and email entirely.” / “Cyra's servers keep no account and no profile of you in either mode: no age, health history or check-ins.” | “An encrypted backup keeps your name, email and other sign-up answers, except your ZIP and age band.” / “Anonymous Mode skips your name and email entirely.” / “Cyra's servers keep no account and no profile of you in either mode: no age, health history or check-ins.” |
| Consent fact 5 (consentDeleteFact) | “Delete everything from Settings, anytime. It also turns off reminders and disconnects Oura and Fitbit/Garmin/Whoop.” | “Delete everything from Settings, anytime. It also turns off reminders.” | web: “Delete everything from Settings, anytime.”<br>phone: “Delete everything from Settings, anytime. It also turns off reminders.” |
| Consent “The details” (consentDetails) | “Features that send something: weekly counts, Cyra's AI and wearable syncs. Each one tells you what it sends before you turn it on.” / “Taking it out yourself means a doctor summary you open in email or copy, a POTS report or spreadsheet you save or share, which isn't locked, or a backup file you save, which stays locked with your passphrase.” / “If Delete everything can't confirm that reminders are off and Oura and Fitbit/Garmin/Whoop are disconnected, Cyra tells you what did and didn't happen, and keeps your record on this device until you choose.” / “Deleting can't pull back what already left: anonymous counts you shared stay counted, questions already sent to Cyra's AI stay with Anthropic for a limited time under its own terms, and readings Terra already collected stay under Terra's policy.” | web: “A feature that sends something: Cyra's AI. It tells you what it sends before you turn it on.” / “Taking it out yourself means a doctor summary you open in email or copy, a POTS report or spreadsheet you save or share, which isn't locked, or a backup file you save, which stays locked with your passphrase.” / “If Delete everything can't confirm that reminders are off, Cyra tells you what did and didn't happen, and keeps your record on this device until you choose.” / “Deleting can't pull back what already left: questions already sent to Cyra's AI stay with Anthropic for a limited time under its own terms.”<br>phone: “A feature that sends something: Cyra's AI. It tells you what it sends before you turn it on.” / “Taking it out yourself means a doctor summary you open in email or copy, a POTS report or spreadsheet you save or share, which isn't locked, or a backup file you save, which stays locked with your passphrase.” / “Deleting can't pull back what already left: questions already sent to Cyra's AI stay with Anthropic for a limited time under its own terms.” | “Taking it out yourself means a doctor summary you open in email or copy, a POTS report or spreadsheet you save or share, which isn't locked, or a backup file you save, which stays locked with your passphrase.” |
| Your data “What can leave this device” (leaveDevice) | “Features you turn on (reminders in a browser, weekly counts, Cyra's AI, Oura, Fitbit/Garmin/Whoop) each say, before you turn them on, what they send and where.” / “Restoring a backup brings back its wearable connections on this device.” / “Files you make yourself, like a POTS report or spreadsheet, go only where you save or send them. They aren't locked with a passphrase and never include readings Cyra gets from a connected watch, ring or health app.” | “Features you turn on (reminders in a browser, Cyra's AI) each say, before you turn them on, what they send and where.” / “Files you make yourself, like a POTS report or spreadsheet, go only where you save or send them. They aren't locked with a passphrase.” | “Files you make yourself, like a POTS report or spreadsheet, go only where you save or send them. They aren't locked with a passphrase.” |
| Restore form footer (restoreFoot; Settings and the splash) | “Unlocked on this device with your passphrase. It replaces your record here. Oura and Fitbit/Garmin/Whoop connections in the backup come back unconfirmed until Cyra checks them through its server; ones only on this device stay connected.” | “Unlocked on this device with your passphrase. It replaces your record here.” | “Unlocked on this device with your passphrase. It replaces your record here.” |
| “What a restore changes” (restoreChanges) | “Your settings are replaced too, except this device's choices about weekly counts, Cyra's AI, browser reminders and appearance (light or dark).” / “If the backup has Oura or Fitbit/Garmin/Whoop connected, that connection comes back on this device marked not confirmed, because it may have been ended since the backup was made. It counts as connected again once Cyra confirms it through its server: Oura on a Sync that works (checked straight away, and removed from this device if it no longer works), Fitbit/Garmin/Whoop when readings arrive. A Fitbit/Garmin/Whoop connection you ended after the backup can't send readings, so tap Disconnect to remove it. One this device is still waiting to see disconnected isn't restored. A connection this device has now for the same service is replaced, so remove Cyra in that account if you want it ended.” / “A connection this device has that the backup doesn't (Oura or Fitbit/Garmin/Whoop) stays connected here and keeps fetching readings through Cyra's server as before. Tap Disconnect under Wearables on Home if you don't want it.” / “A backup made before you turned on POTS tools has no POTS log, so restoring it clears the POTS log on this device.” | “Your settings are replaced too, except this device's choices about Cyra's AI, browser reminders and appearance (light or dark).” / “A backup made before you turned on POTS tools has no POTS log, so restoring it clears the POTS log on this device.” | “Your settings are replaced too, except this device's choices about appearance (light or dark).” / “A backup made before you turned on POTS tools has no POTS log, so restoring it clears the POTS log on this device.” |
| Delete everything confirm, after “Delete everything on this device?” (wipeConfirm) | “Every check-in, POTS log, note, appointment and setting goes for good. This also turns off reminders and disconnects Oura and Fitbit/Garmin/Whoop. Cyra's servers keep no copy of your log, so it can't be recovered unless you saved a backup.” | “Every check-in, POTS log, note, appointment and setting goes for good. This also turns off reminders. Cyra's servers keep no copy of your log, so it can't be recovered unless you saved a backup.” | web: “Every check-in, POTS log, note, appointment and setting goes for good. Cyra's servers keep no copy of your log, so it can't be recovered unless you saved a backup.”<br>phone: “Every check-in, POTS log, note, appointment and setting goes for good. This also turns off reminders. Cyra's servers keep no copy of your log, so it can't be recovered unless you saved a backup.” |
| “More about deleting” (wipeMore; DataControls then adds the offline-copy and this-week items, unchanged) | web: “If Cyra's server, Oura or Fitbit/Garmin/Whoop can't confirm that, Cyra tells you what did and didn't end and keeps your record on this device until you choose.” / “Anonymous counts you already shared stay counted. Questions already sent to Cyra's AI stay with Anthropic for a limited time under its own terms, and readings Terra already collected stay under Terra's policy.” / “Report files you already saved or shared aren't on this device's record. Delete them wherever you put them.”<br>phone: “If Cyra's server, Oura or Fitbit/Garmin/Whoop can't confirm that, Cyra tells you what did and didn't end and keeps your record on this device until you choose.” / “Anonymous counts you already shared stay counted. Questions already sent to Cyra's AI stay with Anthropic for a limited time under its own terms, and readings Terra already collected stay under Terra's policy.” / “Apple Health or Health Connect access stays on until you turn it off in your phone's settings.” / “Report files you already saved or shared aren't on this device's record. Delete them wherever you put them.” | web: “If Cyra's server can't confirm that, Cyra tells you what did and didn't end and keeps your record on this device until you choose.” / “Questions already sent to Cyra's AI stay with Anthropic for a limited time under its own terms.” / “Report files you already saved or shared aren't on this device's record. Delete them wherever you put them.”<br>phone: “Questions already sent to Cyra's AI stay with Anthropic for a limited time under its own terms.” / “Report files you already saved or shared aren't on this device's record. Delete them wherever you put them.” | “Report files you already saved or shared aren't on this device's record. Delete them wherever you put them.” |
| Stage intake hint (intakeHint) | “Four quick taps. Your answers shape the whole app — one experience, built for where you are. Your answers stay on this device. (If you share weekly counts, your life stage is part of what's shared.)” | “Four quick taps. Your answers shape the whole app — one experience, built for where you are. Your answers stay on this device.” | “Four quick taps. Your answers shape the whole app — one experience, built for where you are. Your answers stay on this device.” |
| Start over, after “Start over on this phone?” (startOverText; phone only) | “This deletes this phone's record for good and turns off reminders, but doesn't disconnect wearables. Cyra keeps no copy of your record on its servers, so the only way back is an encrypted backup you saved — you can restore one on the next screen.” | “This deletes this phone's record for good and turns off reminders. Cyra keeps no copy of your record on its servers, so the only way back is an encrypted backup you saved — you can restore one on the next screen.” | “This deletes this phone's record for good and turns off reminders. Cyra keeps no copy of your record on its servers, so the only way back is an encrypted backup you saved — you can restore one on the next screen.” |
| POTS Today footer TODAY_FOOT (potsTodayFoot) | “Saved on this device as you tap. Cyra's server never gets your POTS log, and it isn't part of weekly counts.” | “Saved on this device as you tap. Cyra's server never gets your POTS log.” | “Saved on this device as you tap. Cyra's server never gets your POTS log.” |
| POTS Today unsaved footers TODAY_FOOT_UNSAVED | memory: “Not being saved: Cyra couldn't open this browser's storage, so what you log here is lost when you close Cyra. Cyra's server never gets your POTS log, and it isn't part of weekly counts.” / stale: “Cyra couldn't confirm your latest taps were saved on this device; they may be lost when you close Cyra. Cyra's server never gets your POTS log, and it isn't part of weekly counts.” | memory: “Not being saved: Cyra couldn't open this browser's storage, so what you log here is lost when you close Cyra. Cyra's server never gets your POTS log.” / stale: “Cyra couldn't confirm your latest taps were saved on this device; they may be lost when you close Cyra. Cyra's server never gets your POTS log.” | memory: “Not being saved: Cyra couldn't open this browser's storage, so what you log here is lost when you close Cyra. Cyra's server never gets your POTS log.” / stale: “Cyra couldn't confirm your latest taps were saved on this device; they may be lost when you close Cyra. Cyra's server never gets your POTS log.” |
| POTS Today second footer TODAY_FOOT_2 | “Never part of weekly counts. Cyra can't diagnose POTS; only a clinician can.” | “Cyra can't diagnose POTS; only a clinician can.” | “Cyra can't diagnose POTS; only a clinician can.” |
| POTS page hint tail HINT_TAIL (potsHintTail) | “Never part of weekly counts. Cyra can't diagnose POTS; only a clinician can, and good notes make that visit faster.” | “Cyra can't diagnose POTS; only a clinician can, and good notes make that visit faster.” | “Cyra can't diagnose POTS; only a clinician can, and good notes make that visit faster.” |
| POTS add-on “Exactly what's kept”, third item (potsNeverSent) | “None of it is part of weekly counts, and none of it is sent to Cyra's server or Cyra's AI.” | “None of it is sent to Cyra's server or Cyra's AI.” | “None of it is sent to Cyra's server.” |
| POTS report FIXED_LINE (potsFixedLine) | “Readings Cyra gets from a connected watch, ring or health app aren't included in this report or spreadsheet. Heart rates and blood pressures you type in yourself are, even if you read them off a watch.” | (not shown) | (not shown) |
| POTS settings REMINDERS_LINE (potsRemindersLine) | “Cyra doesn't send medicine or drink reminders. The only reminder Cyra can send is your check-in reminder, if you turned it on. If reminders help you, your phone's clock app can set them.” | “Cyra doesn't send medicine or drink reminders. The only reminder Cyra can send is your check-in reminder, if you turned it on. If reminders help you, your phone's clock app can set them.” | web: “Cyra doesn't send medicine or drink reminders. If reminders help you, your phone's clock app can set them.”<br>phone: “Cyra doesn't send medicine or drink reminders. The only reminder Cyra can send is your check-in reminder, if you turned it on. If reminders help you, your phone's clock app can set them.” |

**Statements shown or hidden whole by a flag (text unchanged wherever shown):**

| Statement | Where | Shown with |
|---|---|---|
| "or fill in your name and email from" + Apple / Google / Facebook (Apple first) + "Apple, Google or Facebook will know you're setting up Cyra. None of your health data goes to them, and Cyra's server erases what they send within 5 minutes." + "Exactly what's shared" (3 paragraphs) | Register step 1 | `signin` (and not Anonymous Mode). Off: none of it renders; `startSocial` and a returning `#oauth=` make no request. |
| "Share anonymous weekly counts" + "Cyra's server gets your life stage group …" + its "Exactly what's sent" | Register consent | `counts` and a server |
| "Remind me on this device" + its sentence + "Exactly what's kept" (WebReminderFacts) | Register consent | a phone, or a push-capable browser with `webReminders` and a server |
| "How often should Cyra check in?" + the cadence cards + "You can change this anytime in Settings. Cyra sends one reminder at most, never a second nudge, and never guilts you for a missed day — gaps are fine, your patterns still work." | Register consent | reminders in the build (a phone, or `webReminders`) |
| "You're not alone · last week, from people who share counts", the pulse rows, "Anonymous counts only: no names, dates or values. Loading these numbers tells Cyra's server nothing about your health.", "Community counts aren't available in this version of the app", "How these counts work" | Home | `counts` (off: the section is gone and so is the launch `GET /api/pulse`) |
| The Wearables door and panel ("Entirely optional. Cyra works fully without a device…", the Oura/Terra summaries and "Exactly what happens", "Wearable signals confirm patterns after the fact — they don't replace a clinician and aren't contraception.", "How each connection works"), "From your wearable" cards, the milestones "Wearable connected" and "Ovulation confirmed by temperature" | Home, App.jsx | `wearables` (off: 4 doors, 2 × 2) |
| ~~" · sharing counts ✓"~~ (removed 2026-11-25 with the header's name chip; the "Anonymous weekly counts" switch on You → Privacy & your data shows "✓ On") | — | — |
| "Sharing weekly counts is on: …" + its "Exactly what's sent" | Today, pregnancy Today | `counts` (App passes `research=false` otherwise) |
| The "Anonymous weekly counts" group (`#set-counts`): the row and its 5-item "Exactly what's sent" (including "Nothing you log in POTS tools is ever part of weekly counts."), or "Weekly counts aren't available in this version of Cyra, so nothing is shared." | Settings | `counts` |
| Rhythm (`#set-rhythm`), nudge (`#set-nudge`) and Reminders (`#set-reminders`): `remindersText` / `remindersSub` (including "A plain reminder, nothing about your health in it. Cyra's server keeps this browser's push address and your reminder schedule…"), WebReminderFacts, "One reminder at most. Missed days are never scolded — your patterns work fine with gaps.", the nudge hints | Settings | a phone always; the web with `webReminders` (default on). Off on the web: none of these rows, and a switch left on is cancelled and forgotten at launch. |
| "If you connected a wearable" Details | Start over (phone) | `wearables` |
| Ask: the AI checkbox, AI_DISCLOSURE, "Exactly what's sent", the offer to ask Cyra's AI, source lines and footers | Ask | `aiAvailable = ai && server` (no code change in AskScreen); otherwise the existing library-only hint and footer |
| "Readings Cyra gets from a connected watch, ring or health app aren't included in this report or spreadsheet. …" (FIXED_LINE) | POTS report | `wearables`; no replacement sentence (nothing can be connected) |

**Unchanged and still literally true in every build** (checked): the splash "Your health log lives on your device. Nothing about your health leaves it unless you turn on a feature that tells you exactly what it sends." (default: only an Ask question and a browser push address, each after she turns it on; none: nothing can leave; all: as before); ReportScreen "Cyra itself sends nothing; the text goes only where you take it."; the Your data hint "… Cyra's servers don't keep a copy."; Today, Calendar, Patterns, Milestones and Report have no flagged mention.

**The cloud backup scaffold (not reachable).** Backend module `backup` (`backend/src/modules/backup/index.js`), listed in `config/app-dev.json` only, so production doesn't mount it (404). It would store opaque client-encrypted blobs: rows `{id, tokenHash, size, createdAt, updatedAt, expiresAt}` and the bytes in `<dir>/<id>.bin`; a random 128-bit id, a 256-bit write token returned once (only its SHA-256 is kept and the token is in no file: `smoke:backup`); `application/octet-stream` only; 4 MiB per blob, 10,000 blobs, 1 GiB in all; deleted 90 days after the last write by a sweep; rate-limited with the usual daily-salted address hash held about a minute. It never parses, inspects or decrypts a body, and logs only its mount line, "body refused (<type>)" and "storage error (<code>)", never a body, token, id or address (`smoke:backup` greps the captured logs for the body marker, every token and every id). On the client, `cloudTransport` in `src/lib/backup.js` moves only an already-encrypted envelope (never the passphrase or plaintext), refuses anything that isn't one before any request, and is fail-closed; its configured instance `src/lib/cloudBackup.js` is gated by `plan.can("cloudBackup")` (false on the only plan, even with `VITE_FEATURES=all`) AND the `cloudBackup` flag, and nothing imports it, so no bundle contains it. These four sentences therefore stay literally true in every build, and **must be rewritten in the same commit that makes cloud backup reachable** (with the recovery-code screen, the device-only `cloudBackupRef` key and persistent server storage, docs/ARCHITECTURE.md §10.5):
1. "Encrypted on this device with your passphrase before it becomes a file. Cyra's servers never receive the file or the passphrase. …" (Your data, Encrypted backup)
2. "A backup is a file you keep, locked with a passphrase only you know. Cyra never receives the file or the passphrase, so we can't read it or recover a lost passphrase." (consent fact 6)
3. "… Cyra's servers don't keep a copy." (Your data hint)
4. "… Cyra's servers keep no copy of your log, so it can't be recovered unless you saved a backup." (Delete everything confirm)

**Docs claims rewritten:** README Privacy ("What can leave it, when a backend is configured (`VITE_API_BASE`) and the build offers the feature (`VITE_FEATURES`; the default build offers only Ask Cyra's AI and web reminders, so it makes no request at launch)", each bullet tagged with its flag; Run; Status), backend/README (two-modes table: production push and ai; endpoints split into production today / by configuration / development only; the backup module section; Status "only the modules the default app calls (push and ai) are mounted"), `.env.example` (VITE_FEATURES; NODE_ENV "(config/app.json: push and ai, matching the app's default VITE_FEATURES)"; VITE_DEMO_WEARABLES "(needs wearables in VITE_FEATURES)"), docs/NATIVE.md §2 (the flags, the no-server paragraph now quoting today's copy), docs/ARCHITECTURE.md §1 and §10, docs/MONETIZATION.md §3 and §7, render.yaml comments, the App.jsx header (each flow tagged with its flag), decision 10 and 13 and "Store disclosures" below.

**Pre-existing nuance kept for `all` fidelity:** step 1's server panel lists "Browser reminders" on the phone too, and in the default phone build it still says "A few optional choices …" and "One of them keeps … Browser reminders: …", although a phone schedules reminders locally. True as a description of what the choice would keep on the web, and unchanged from before L4; left for L10/L11 to make platform-aware with the builders. Likewise, in a build without `VITE_API_BASE` the consent card's "The details" still names the flagged features that send something (default: "A feature that sends something: Cyra's AI. …"), as the no-server build did before L4 for all three, although no request can be made there; only `serverSees` takes the server (tech-lead amendment). Also left for L10/L11.

**Store disclosures for a phone release with the default flags.** The iOS privacy manifest, the App Store answers and the Play Data safety answers above describe the `all` feature set. A phone build with the default flags collects no Name, Email Address, User ID or Oura tokens, and its Health / Sensitive info / Other user content types come only from Ask questions; its HealthKit entitlement, Info.plist Health strings and Android Health Connect permissions would be unused. The owner must match the manifest, entitlements, permissions and store answers to the release's `VITE_FEATURES` (or ship phones with `wearables` and the matching backend modules). This slice changes no native metadata.

**Harness.** `a12-8-loop/build-dists.sh` and both live suites build with `VITE_FEATURES=all` (the live suites also write a production config listing oauth, integrations, pulse, push and ai), so every existing suite still tests the full feature set with the pre-L4 text. The uiux snap/axe demo builds pin the shipping defaults (`VITE_FEATURES=` empty). `lf/l4/flags-e2e.mjs` joins `pots/s9/run-all.sh`. `walk.mjs`, `axe.mjs`, `a12-8-plain/axe-expanded.mjs` and `final-review/axe-edit.mjs` click "Apple" and "Wearables", so they need an `all` build (they run on dist-plain).

**Verification (22 October 2026, working tree).**
- Build: `npm run build` logs "[cyra] features: ai, webReminders (VITE_FEATURES unset: the shipping defaults)"; `VITE_FEATURES=all` logs all six; `VITE_FEATURES=ai,bogus` logs "ai" and warns about "bogus". `BUILD 2026.10.07-D` appears once in the bundle of every variant (default, all, none, ai, ai+bogus).
- ESLint: 0 errors (the 2 pre-existing warnings). Unit tests: 252 pass, 0 fail (new: features.test.mjs, disclosures.test.mjs, backup.test.mjs). `node -e "import('…/src/lib/backup.js')…"` prints "function function function"; backup.js has no import, and nothing in `src` imports cloudBackup.js.
- Backend `npm run smoke:all`: AI, OAUTH, INTEGRATIONS, PULSE, PUSH, BACKUP and PROD SMOKE all passed. Production mounts exactly push and ai; the eight unmounted routes answer 404; the same production server with oauth, integrations, pulse and backup listed mounts six and answers 200/200/200/201.
- `flags-e2e.mjs`: 55 passed, 0 failed (the default, none, all and ai builds, as described above, plus the restore toast for a backup made with reminders on: the full sentence in the default build, exactly "Backup restored" in the none build, which also still shows no reminder controls and makes no request).
- Harness dists rebuilt with `VITE_FEATURES=all`: NATIVE E2E all passed; `pots/s9/run-all.sh`: every one of its 20 logs ends "exit 0", including live (164 passed, 0 failed), s6live and the new flags suite.
- axe on the default demo build, `SCHEMES=light,dark`: "AXE SUMMARY: 84 screens, 0 with problems", no page errors.
- Screenshots (default demo build, light and dark): Home is 220 px shorter for My Cycle and Perimenopause and 237 px for Pregnancy (no pulse block, the 2 × 2 door grid), Settings 302–326 px shorter (no weekly-counts group), the consent step 19 px shorter; no screen grew. Step 1 has no provider row.
- The hard-click axe walks on dist-plain (now an `all` build) through `rework/axe-run.sh` → `pots/s9/axe-all.sh`: axe.mjs, a12-8-plain/axe-expanded.mjs, final-review/axe-edit.mjs, every POTS axe harness and the S9 probe end "exit 0" with 0 violations.
- Selective commit: the uncommitted L2 review fixes in the working tree (`src/lib/appearance.js`, `appearance.test.mjs`, `src/screens/ReportScreen.jsx`, `src/styles.js` and their hunks in `src/App.jsx`, the spec and this file) are left out of this commit, as in L3; every run above used the working tree, which contains them.
- After the review fix (the restore toast's reminders clause now needs `remindersInBuild`): the committed tree builds with the stamp once, ESLint 0 errors (the 2 pre-existing warnings), unit 251 pass, 0 fail; `flags-e2e.mjs` 55 passed, 0 failed; harness dists rebuilt, NATIVE E2E all passed; `pots/s9/run-all.sh`: all 20 logs end "exit 0" (live 164 passed, 0 failed; flags 55 passed).

## Local-first L5 (irregular cycles) — one new key in the record and in backups, one restore line, nothing new leaves the device

Traced on 22 October 2026 to `src/lib/engine.js` (`predict`, `whyNoPrediction`, `cycleSummary`, `cleanCycleFlags`, `toggleExclude`), `src/components/CycleList.jsx`, `src/screens/CalendarScreen.jsx`, `src/lib/disclosures.js` `restoreChanges` (rendered by `src/components/DataControls.jsx`), and `PERSISTED` / `DEVICE_ONLY` (`src/lib/record.js`) with `exportBackup` / `importBackup` in `src/App.jsx`.

**The new key, `cycleFlags` — health data held like `days`.** Her own per-cycle choice to leave a cycle out of predictions, `{ [cycleStartIso]: { exclude: true } }`. Only her tap on "Don't use" (Calendar → Your cycles) writes it (`toggleExclude`); Cyra's "Unusual" chip is a suggestion and changes nothing (acceptance: with a 61-day cycle among 27–30-day ones, the chip and suggestion show, the switch stays `aria-pressed="false"` and the stored record's `cycleFlags` is `{}`). It is in `PERSISTED` and not `DEVICE_ONLY`, so it is:
- saved with the record on this device (IndexedDB on the web, the app sandbox on the phone), sanitised by `cleanCycleFlags` on load, adopt and restore (at most 400 entries);
- adopted by her other open tabs (it is in `RECORD`);
- encrypted inside a backup she saves (`backupCopy(snapshot())` carries it; acceptance: a decrypted export holds the flag, and the start date is not readable in the file);
- restored literally: `importBackup` applies `cleanCycleFlags(saved.cycleFlags)` and writes it into the stored record, so a backup without the key gives `{}` (acceptance: restore of a backup made before any flag → stored `cycleFlags` `{}`, every switch `aria-pressed="false"`; restore after Delete everything → the flag is back);
- deleted by Delete everything (the wipe clears the whole store, unchanged).

**In no network payload.** `grep -n cycleFlags src/lib/api.js src/lib/pulse.js src/lib/notifications.js src/lib/wearables.js` finds nothing; `cycleFlags` appears only in `App.jsx`, `lib/engine.js` and `lib/record.js`. `eventsForDay` (weekly counts) reads only the day entry plus `pred.phase` and `pred.late`; Ask sends `{ question }` only. The Fixture A acceptance run (Home, Today, Calendar with the switch toggled on and off, the Report, a reload) logs no request off the preview origin.

**Computed, never stored.** Predictions (the kept-cycle median, the likely-start range, the fertile window, the states), the unusual check and every label ("(left out of predictions)", "Based on your last 5 cycles · 1 left out") are computed on the device each time they are shown; only her choices are stored.

**The weekly-counts flag can move by several days.** `pred.late` still means days past the central estimate and `pred.phase` still names the phase, but both now come from the kept-cycle prediction: the centre is the median of her last up-to-6 kept cycles rather than the mean of the last 6 counted ones, and the fertile window widens by up to 3 days on each side as her range widens, which moves the day "luteal" starts. So the opt-in "mood swings before a predicted period" flag can fall on different days than before L5, by several days for some people. Comparing the pre-L5 engine with this one under pulse.js's `mood_dip` rule, cycle day by cycle day: with one long outlier among six cycles (28, 29, 27, 30, 61 and 28 days, nothing left out) the flag was on for cycle days 23–35 and is now on for days 21–30, so its last day moves by 5 (the centre went from a mean of 34 days to a median of 29); cycles of 26, 28 and 33 days move it by up to 2 days and 21, 28 and 45 days by 3; steady cycles (28, 28, 28 or 28, 29, 30) do not move it. Leaving a cycle out moves it the same way, since the prediction then uses only the cycles she keeps; her choice itself is never sent. It is still only a yes/no worked out on the device (`eventsForDay`, untouched, reads the day entry plus `pred.phase` and `pred.late`), and the consent and Settings wording ("… mood swings in the days before a predicted period …", "No dates, values, name or account.") stays literally true: the flag still marks a day before the predicted period, which is the same kept-cycle prediction Cyra shows her.

**One new sentence (Settings → Your data → Restore → "What a restore changes"),** from `restoreChanges(f)`, directly before the POTS line, which stays last, in every flag configuration (unit-tested over all 64 flag sets):
- "Cycles you left out of predictions are restored as the backup has them; a backup made before you left any out uses every cycle again." True because of the literal restore above.

**Re-verified, unchanged:**
- "Your check-ins, notes and history are stored {where}. Cyra's servers don't keep a copy." — `cycleFlags` lives inside the same on-device record and goes to no server.
- "Delete everything on this device? Every check-in, POTS log, note, appointment and setting goes for good. …" — the wipe deletes the whole record, `cycleFlags` included.
- "Unlocked on this device with your passphrase. It replaces your record here. …" — the literal restore keeps it true: an older backup without the key does not leave this device's flags behind.
- "Encrypted on this device with your passphrase before it becomes a file. Cyra's servers never receive the file or the passphrase. …" — the encrypted snapshot now also carries `cycleFlags`; nothing else about the file changes.
- The weekly-counts consent (RegisterScreen) and Settings wording — `eventsForDay` is untouched and never reads `cycleFlags`; "predicted period" now comes from the kept-cycle prediction, still computed on the device.

**Clinical markers keep every cycle (D5).** `insights()` takes no flags: the perimenopause variability card (Home and Patterns), the Report's spread, chip, "My cycles have ranged from…" script and the doctor email count every cycle; the Patterns card, the Report finding and the table footer label a left-out one "(left out of predictions)". The doctor email body is identical with and without a flag (acceptance).

**No new request, dependency, font or asset.** `package.json` is unchanged; the new component and styles use tokens only. Nothing in this slice is feature-flagged, so every statement above holds with the default `VITE_FEATURES` and with `VITE_FEATURES=all` (acceptance run on both builds).

**Verification (22 October 2026).**
- Committed tree (L5 only, without the uncommitted L2/L4 review fixes): build with `BUILD 2026.10.07-D` once, ESLint 0 errors (the 2 pre-existing warnings), unit 271 pass, 0 fail (new: `src/lib/predict.test.mjs`; `engine.test.mjs`'s Calendar (UI C1) test unchanged and passing). Working tree (with those fixes): unit 272 pass, 0 fail.
- `lf/l5/a-l5.mjs` (fixtures written into IndexedDB) on a default build (light) and a `VITE_FEATURES=all` build (dark): all passed — Fixture A before and after leaving the 61-day cycle out (Home, Today, the Calendar range, card and cells, the switch by keyboard with its toast and focus, the stored record, a reload, the Report's labels and hollow dot, the unchanged email), Perimenopause, later, long (130 days) and 120 days, menopause, pregnancy, every cycle left out, export → Delete everything → restore, a restore of a backup without `cycleFlags`, the restore list order, the flow overlay, and 320px.
- `lf/l5/demo-axe-l5.mjs`: the demo build (registration "24–31 days") shows "Based on your sign-up answer · Calendar →" and "(one logged so far: 37d)", and "Your cycles" lists the running cycle and one 37-day row with no Unusual chip; axe clean with "Your cycles" open on the demo build and on Fixture A, light and dark, both stages, every switch 44px with the 3px focus ring.
- `SCHEMES=light,dark uiux/axe.sh`: "AXE SUMMARY: 84 screens, 0 with problems", no page errors. Demo screenshots: Home heights unchanged in every stage and scheme; only the Calendar grows (the closed "Your cycles", 5–95px).
- Harness dists rebuilt: NATIVE E2E all passed; `pots/s9/run-all.sh`: all 20 logs end "exit 0" (live 164 passed, 0 failed; flags 55 passed). `rework/axe-run.sh`: axe.mjs, axe-expanded.mjs, axe-edit.mjs, every POTS axe harness and the S9 probe report 0 violations; `axe-pots-s4.mjs` once reported one stand-test focus timing check ("peri lean minute 1") under the parallel load and passed on its own re-run (0 wrong); this slice does not touch the POTS runner.
- After the review fix: an Irregular / Not sure sign-up with one cycle still in use and the rest left out now gets its own Calendar card sentence ("… so Cyra waits until two cycles are in use. Only one of yours is in use now — turn another back on under “Your cycles” below, or keep logging.") instead of "Every cycle you've logged is left out of predictions…" (`whyNoPrediction` returns `{ kind: "excluded", kept }`); the weekly-counts paragraph above was corrected from "a day" to several days after measuring both engines; the wearables Trying-to-conceive advice keeps the pre-L5 floor of day 1 (`Math.max(1, pred.fertileDay)`). The committed tree builds with `BUILD 2026.10.07-D` once (default and `VITE_FEATURES=all`), ESLint 0 errors (the 2 pre-existing warnings), unit 271 pass, 0 fail; the L5 acceptance script (118 checks, including the new sentence and the every-cycle-left-out sentence) passed on the default build in light and the `all` build in dark; axe on the demo build, `SCHEMES=light,dark`: "AXE SUMMARY: 84 screens, 0 with problems"; harness dists rebuilt, NATIVE E2E all passed.

## L6 (daily log) — a day note and her symptom list, both kept on the device; nothing new leaves it

Traced on 22 October 2026 to `src/lib/daylog.js` (`cleanNote`, `cleanSymPrefs`, `trackedIds`, the editors), `src/components/DayNote.jsx`, `src/components/SymptomSheet.jsx`, `src/screens/TodayScreen.jsx`, `src/screens/PregTodayScreen.jsx`, both Calendar screens, `src/lib/record.js` (`PERSISTED`, `RULES`), `src/lib/pulse.js` `eventsForDay`, `src/lib/potsReport.js` / `src/lib/potsPatterns.js`, and `exportBackup` / `importBackup` / `runAsk` / `buildEmail` / `contribute` in `src/App.jsx`. No request-making module (`lib/api.js`, `lib/pulse.js`, `lib/notifications.js`, `lib/wearables.js`, the cloud transport) imports `daylog.js`.

**New sentence: "Kept with this day on this device and in backups you save. Cyra never sends it anywhere."** (reworded in L9, below, once the appointment PDF could carry the note: "Kept with this day on this device and in backups you save. It goes into an appointment PDF only if you tick Include my notes; Cyra never sends it anywhere.") (`p.rfoot#day-note-hint` under the day-note field, `DayNote.jsx`; Today in My Cycle, Trying to conceive, Perimenopause and Menopause — quick, full, "more detail" and "Fixing up {date}" — and Pregnancy Today.) The trace:
- The note lives on that day's entry: `days[i].note` (TodayScreen's save, `cleanNote(dayNote)`, no key when empty) and `pregLog[iso].note` (PregTodayScreen). `days` and `pregLog` are already in `PERSISTED`, so the note is saved with the record on this device and is inside the encrypted backup she makes (`exportBackup` → `backupCopy(snapshot())`; acceptance: a decrypted export holds `days[i].note`). A restore brings it back with `days` / `pregLog`; Delete everything deletes it with the record.
- Weekly counts: `contribute()` receives `{ sym: quickCard ? {} : flagged, sleepQ, flow }` on Today and `{ sym: draft, kicks }` on Pregnancy Today — both unchanged, neither names the note (a unit test reads both screens and checks that no `contribute(` call mentions `note` or `dayNote`), and `eventsForDay` reads no note (unit test: the same events with and without `note: "secret"`, all three stages).
- Ask: `runAsk` posts `{ question }` only (unchanged; acceptance: with Cyra's AI on, the request body's only key is `question`).
- The doctor email: `buildEmail` reads `ins.counts`, the 30-day cycle lengths and `hfMult30` only (unchanged; acceptance: the Report email preview does not contain the canary note).
- The POTS report and patterns read a check-in's `sym`, `sleepQ` and `__q` only (`potsReport.js` overlap, `potsPatterns.js` rows); unit test: a check-in lookup whose entries carry `note: "CHECKIN-NOTE-CANARY"` with `include { cycle: true, notes: true }` leaves the canary out of `JSON.stringify(reportModel(...))`, the CSV, the summary and the email parts.
- Live check (`lf/l6/accept.mjs`, the `VITE_FEATURES=all` native-shaped build with a server, sharing on, every request recorded): My Cycle logged an added Hot flashes, Low energy, Cramps and the note "Today L6-NOTE-CANARY stays here"; across the session (registration, the check-in, Ask with Cyra's AI on, the Report, the next-day tally) no request URL or body contained the canary.
- True in both flag configurations: in the default build nothing about the note reaches any request either (no counts module, Ask sends only the question). L4's cloud-backup transport is unreachable while `plan.cloudBackup` is false, which it is in every build.
- **Two dependencies, written down:** (1) if cloud backup is ever enabled, this sentence must change ("backups you save" would then include a copy on Cyra's server, encrypted); (2) when L9 adds "Include my notes" to the PDF export, append that clause here and to the hint in `DayNote.jsx`.

**New key, `symPrefs` — record, in backups.** Her symptom list per stage id, `{ periods?, peri?, preg? }` × `{ order, hidden, added }` (which chips show first and in what order, which sit under "More symptoms", which she added from the other stage's library). It is a setting and part of the record, not a per-device consent, so it is in `PERSISTED` and not `DEVICE_ONLY`: saved with the record on this device (sanitised by `cleanSymPrefs` on load, adopt and restore), adopted by her other open tabs (`RECORD`; acceptance: tab B's grid follows tab A's change with no write-back loop), encrypted into a backup she saves (acceptance: a decrypted export holds it), restored literally (`importBackup` applies `cleanSymPrefs(saved.symPrefs)` and writes it into the stored record, so a backup without it brings back Cyra's order; acceptance both ways), and deleted by Delete everything. It is in no network payload: `grep -n symPrefs src/lib/api.js src/lib/pulse.js src/lib/notifications.js src/lib/wearables.js` finds nothing. UI state is not persisted: the sheet being open, More symptoms being open and the note field being open are component state only.

**Two new sentences that say what happens to logged data** (not privacy claims, recorded because they describe her data):
- "Pick what shows first and in what order. Hide moves a symptom under More symptoms. Everything you log stays in your patterns, calendar and report, wherever it sits. Changes save as you go." (hint at the top of "Your symptoms", cycle and perimenopause stages). True because the tracked list (`trackedIds`: library + added, hidden included) drives `insights()` (so the patterns card, its "The numbers behind this chart", the Report's "The numbers behind this" table and the doctor email), the Calendar day card's symptom list, Home's today line and the day score; acceptance: with Hot flashes added and Skin breakouts hidden, both logged on four days, every one of those places lists both. Each action writes `symPrefs` into the record on the 400 ms autosave. Pregnancy's sheet says "…stays in your calendar, wherever it sits…" because pregnancy has no Patterns or Report tab; the Pregnancy Calendar day card lists every GSYM symptom whatever her list says.
- "These show up in your patterns, calendar and report like the rest. Once you've logged one, you can hide it but not remove it, so your history stays whole." (inside "Add from the perimenopause list" / "Add from the cycle list"). True because added ids join `trackedIds`, and `canRemove()` is false once `loggedEver()` is (the sheet also counts a value in the unsaved form, so a chip she just tapped can't be removed and then saved untracked); acceptance: once a saved day has hf > 0 the sheet offers only Show, never Remove.

**Re-verified, unchanged:**
- The weekly-counts footer on Today and Pregnancy Today ("Sharing weekly counts is on: which of {flagWords(stage)} this check-in logged, plus your life stage group, go to Cyra's server on a later day, with no dates or values." and the Details lines "A quick check-in shares only whether you had a poor night's sleep." / "…whether you logged a heavy-flow day."). `eventsForDay` is a per-stage allowlist, so Low energy (`eng`) is never a flag, and a symptom added from the other stage's list is never a flag in this stage: My Cycle never flags hf / ns and Perimenopause never flags crm (unit test; acceptance: My Cycle with Hot flashes, Low energy and Cramps queued exactly `["crm"]`, and the next-day tally body was exactly `{ "stage": "periods", "events": ["crm"] }`). Hiding a symptom does not stop its flag when it is logged, which the footer already says ("which of … this check-in logged"). The note is never in the queue.
- "Your check-ins, notes and history are stored {where}. Cyra's servers don't keep a copy." (Settings → Your data) — "notes" now also literally covers day notes, and `symPrefs` is part of the same stored record.
- "Unlocked on this device with your passphrase. It replaces your record here. …" and "Your settings are replaced too, except this device's choices about weekly counts, Cyra's AI, browser reminders and appearance (light or dark)." (Restore form and "What a restore changes") — they stay true because `importBackup` sets `symPrefs` from the backup even when the backup has none (a literal restore); otherwise a pre-L6 backup would leave this device's list in place.
- "Delete everything on this device? Every check-in, POTS log, note, appointment and setting goes for good. …" — the wipe deletes the whole record, day notes and `symPrefs` included.
- "Encrypted on this device with your passphrase before it becomes a file. Cyra's servers never receive the file or the passphrase. …" — the encrypted snapshot now also carries notes and `symPrefs`; nothing else about the file changes (`lastBackupAt`, `installHint` and `appearance` are still left out; acceptance).

**The Ask path for Low energy.** "Ask about this →" on a Low energy insight (Patterns, when Low energy is her most-logged symptom) hands "Why am I so tired?" (`INSIGHT_STARTERS[ENERGY_ID]`) to Ask. It was already a STARTERS string, and `askLibrary.test.mjs` asserts every INSIGHT_STARTERS value is answered by the written library on the device, so the tap sends nothing whatever the AI switch says.

**App.jsx header comment (comment only).** "The health record (daily logs with their optional notes, her symptom list per stage, journal, intimacy log, trials, appointments, wearable rows once collected) lives in this component's state and is saved only on this device …" names the two new parts of the record; the list of what can leave the device is unchanged.

**Low energy and scores.** `eng` ("Low energy") is the last key of SYM and PSYM, in the Sleep family. The day score's divisor is fixed per stage (`SCORE_SCALE`: 12 / 10 / 8, the library sizes when the score was defined), so neither Low energy nor her list rescales a past day: acceptance on the same record in the pre-L6 build and this one gives identical Calendar tints, digits and labels and the same Home and day-card scores, and changing her list changes none of them. The demo seed already wrote `eng`, so demo builds now show Low energy in counts, Patterns rows and the Report, and demo day scores move slightly (a demo-only effect; no screen sentence changes).

**No new request, dependency, font or asset; no plan gate.** `package.json` is unchanged; the diff adds no `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource`, `new Image` or `serviceWorker` call; favourites and notes are free core (brief must-have 1) and never call `plan.can()`. Every statement above holds with the default `VITE_FEATURES` and with `VITE_FEATURES=all`.

**Verification (22–23 October 2026).**
- Build with `BUILD 2026.10.07-D` once; ESLint 0 errors (the 2 pre-existing warnings); unit 289 pass, 0 fail (new: `src/lib/daylog.test.mjs`, the symPrefs / note test in `record.test.mjs`, the check-in note canary in `potsReport.test.mjs`).
- `lf/l6/taps.mjs` (Playwright, 390 × 844, My Cycle and Perimenopause): quick log 4 taps; full log (flow, three symptoms, sleep, Save) 8 from quick mode and 7 in Full detail; every saved entry checked in IndexedDB (flow light, period, the three symptoms at 1, sleep good, no note key). "L6 TAPS: all passed".
- `lf/l6/accept.mjs`: 126 checks, "L6 ACCEPT: all passed" — default layouts in every stage, the quick card, the sheet (focus, Done / close / Escape, the live sentences, Move by keyboard ×10, Hide, Show, Add, Remove, reset), More symptoms and the lifted chip, everything-logged-counts (Home, Patterns, Report table and email, Calendar), scores identical to the pre-L6 build, the note round trip (cycle and pregnancy, reload, Calendar card, edit, clear, spaces only, HTML as text), form continuity and cross-tab, backup decrypt and both restores, the weekly-counts canary (no request URL or body with the note; queue `["crm"]`; tally `{ stage, events }`; Ask `{ question }` only), and the source checks (no new request call, `package.json` unchanged, no plan gate, every pre-L6 Today string still there).
- axe: `lf/l6/axe-l6.mjs` (the sheet open with its Add Details, More symptoms open, the note open and near full, a fixing-up day, Calendar and Pregnancy Calendar day cards with a note; light and dark; plus the 44 px / 24 px target check): "AXE L6: 36 screens, 0 with problems". `SCHEMES=light,dark uiux/axe.sh`: "AXE SUMMARY: 84 screens, 0 with problems". `rework/axe-run.sh` (axe.mjs, axe-expanded, axe-edit, every POTS axe harness, the S9 probe): 0 violations, 0 undersized targets.
- Demo screenshots (light and dark): Home heights unchanged in every stage; Today +54 px (the "Add a note" row, quick mode as it opens), Pregnancy Today +102 px ("Symptoms · Edit" and "Add a note"), the peri Calendar day card +43 px and My Cycle Patterns +28 px (the demo's Low energy rows).
- Harness dists rebuilt: NATIVE E2E all passed; `pots/s9/run-all.sh`: all 20 logs end "exit 0" (live 164 passed, 0 failed; flags 55 passed). `uiux/g1-accept.mjs`: all passed. `walk.mjs` stops at the same registration click with and without L6 (pre-existing; it reports 5 harness timeouts on the pre-L6 build too).

## L7 Fertility signs — three optional day-entry fields, one record key, nothing new leaves the device

Traced on 23 October 2026 to `src/lib/fertility.js` (`fertShown`, `cleanFert`, `fertEntryFields`, the summaries and `FERT_COPY`), `src/lib/disclosures.js` `fertPrivacyLine`, `src/components/FertilitySigns.jsx`, `src/components/FertilitySummary.jsx`, `src/components/BodySignals.jsx`, `src/components/SettingsSheet.jsx`, `src/screens/TodayScreen.jsx`, `CalendarScreen.jsx`, `HomeScreen.jsx`, `PatternsScreen.jsx`, `ReportScreen.jsx`, `src/lib/record.js` (`PERSISTED`, `RULES`), `src/lib/engine.js` `routeIntake`, `src/lib/pulse.js` `eventsForDay`, `src/lib/potsReport.js` / `src/lib/potsPatterns.js`, and `exportBackup` / `importBackup` / `runAsk` / `buildEmail` / `contribute` / `finishOnboarding` / `finishReg` in `src/App.jsx`. Decision D6: on by default for Trying to conceive, an opt-in for My Cycle (Settings), hidden in Pregnancy, Perimenopause and Menopause; never sent anywhere; guidance only.

**What is stored.**
- `days[].cm` ("dry" | "sticky" | "creamy" | "watery" | "eggwhite"), `days[].opk` ("neg" | "pos"; absent = not tested) and `days[].bbt` (°C, 34–40, 3 decimals) — optional fields on the existing day entries, written only when set (`fertEntryFields`). They live inside `days`, so they are saved with the record on this device, in the encrypted backup she saves (acceptance: a decrypted export holds today's `cm`, `opk` and `bbt`), restored with `days`, adopted by her other tabs with `days`, and deleted by Delete everything with the record.
- New key `fertSigns` = `{ on: true|false|null, unit: "C"|"F"|null }` — **record, in backups** (not DEVICE_ONLY): it is a setting, not a consent, and holds no health data. Sanitised by `cleanFertPrefs` on load, adopt and restore; adopted by other open tabs (`RECORD`; acceptance: switching it off in tab A removes the group in tab B); in the encrypted backup (acceptance: a decrypted export holds `{ on: true, unit: "F" }`); restored literally (`restoredFertPrefs`: a backup without it resets `on` to null and keeps this device's unit; acceptance both ways); deleted by Delete everything. `on` goes back to null when the intake changes the stage label or at registration.
- Gate: `fertShown(stage, stageName, on)` is false for every stage but `periods`, so a Perimenopause or Pregnancy record restored with signs in it shows no fertility element anywhere (acceptance: restores into both, every tab and Settings checked).

**Added statements (exact text).**
1. Today → Fertility signs footer (`p.rfoot.fertfoot`) = `fertPrivacyLine(FEATURES)` + " A guide to timing, not a confirmation of ovulation — and not contraception." The four build variants, keyed on the `counts` and `ai` flags only (`disclosures.test.mjs` pins all four):
   - counts and ai (`VITE_FEATURES=all`, the harness dist-native and dist-plain): "Kept on this device. Never part of weekly counts or sent to Cyra's AI."
   - counts only: "Kept on this device. Never part of weekly counts."
   - ai only (the shipping default): "Kept on this device. Never sent to Cyra's AI."
   - neither (`VITE_FEATURES=none`): "Kept on this device."
   Each is literally true in every build, with or without a server: the fields are only in `days`; `contribute()` gets `{ sym, sleepQ, flow }` on Today (a unit test reads TodayScreen's one `contribute(` call and finds no `cm`, `opk`, `bbt` or `fert`); `eventsForDay('periods', { …, cm: 'eggwhite', opk: 'pos', bbt: 36.7 })` is `[]` and `FLAG_WORDS` names no sign; `runAsk` posts `apiPost("/api/ai/ask", { question })` (unit test: exactly once in App.jsx).
2. Settings → Add-ons → "Track fertility signs" (stage periods only): "Cervical mucus, ovulation tests and basal temperature on Today, marked on your Calendar." — for Trying to conceive "…on your Calendar, with your fertile-window read on Home." — followed by the same `fertPrivacyLine` variant.
3. Settings → Anonymous weekly counts → "Exactly what's sent" (stage periods; only where the counts row renders): "Fertility signs (mucus, ovulation tests and temperature) are never part of weekly counts." — directly before "Nothing you log in POTS tools is ever part of weekly counts.", which stays last.
4. Today → the research Details "Exactly what's sent" (only while sharing is on and the group is shown): "Fertility signs are never part of weekly counts."
5. Home → Coming up (Trying to conceive with signs shown, while the window is ahead or under way): "Fertile window likely {Oct 27 – Nov 4}" / "In your estimated fertile window, until {Nov 4}", sub "An estimate, not contraception · Calendar →". No row otherwise (her period row says what is next).
6. Home → the today line, when today has a sign: "Today: {parts} — {clause}." (e.g. "Today: egg-white mucus · positive ovulation test · 97.7 °F — your most fertile signs."). Guidance only.
7. Patterns → "Mucus and test results point to your most fertile days; on their own they can't show that ovulation happened. Not contraception." and, with a 3-over-6 rise, "From {date}, your temperature stayed above the six readings before it (highest {temp}) for three days in a row. A rise like this is often seen after ovulation: an observation from your own readings, not a confirmation." (also in the Report finding).
8. Today → Body signals → Discharge, while the group is shown: "Mucus changes through your cycle go under Fertility signs above. Use this if something seems unusual." (where to log; not a privacy claim).
`FERT_BANNED` (no "ovulation confirmed", "you ovulated", "safe days", "birth control", guarantees…) and `contraOk` hold over every `FERT_COPY` string and every builder output over a grid of fixtures (unit test) and over every fertility element on screen (`lf/l7/fert-e2e.mjs`).

**Re-verified, unchanged.**
- Report → "Cyra itself sends nothing; the text goes only where you take it." — for Trying to conceive with signs shown, the email draft (and so Copy email, Print or save PDF and Share) now carries one line "• Fertility signs in these 30 days: egg-white mucus on 1 day, positive ovulation test on 1 day, temperature on 1 day." (plus "My temperature stayed higher from {date} (three days above the six readings before)." when there is a rise), and the page shows a Fertility signs finding. These are the same user-started OS hand-offs recorded under UI R1; Cyra makes no request. The "Doctor email" note under "Data flows the app does not mention yet" applies to this line too. My Cycle, Perimenopause, Menopause and Pregnancy get no such line.
- Settings → Your data: "Your check-ins, notes and history are stored {where}. Cyra's servers don't keep a copy." and the encrypted-backup statements — the signs are part of the `days` check-ins and travel only inside the encrypted backup she saves.
- The weekly-counts consent and Settings copy listing the flags ("cycle tracking or trying to conceive: cramps, a heavy-flow day, mood swings in the days before a predicted period…") — `FLAG_WORDS`, `PULSE_EVENTS` and `eventsForDay` gain nothing; the backend allowlist is untouched. Acceptance: with sharing on, a save with Egg-white + Positive + 97.7 °F queues exactly `["crm"]`, the same as the same save without them.
- Ask: the AI disclosure and footer sentences — the request body is `{ question }` only (acceptance: the one `/api/ai/ask` body has keys `["question"]`).
- Calendar: "Estimates — not contraception." — fertility signs never change `pred` (predict() reads no `cm`, `opk` or `bbt`).

**Greps (no network or contribute path reads the fields).** `src/lib/fertility.js` and `src/components/Fertility*.jsx` contain none of `fetch(`, `apiPost`, `apiFetch`, `contribute(`, `localStorage`, `sessionStorage`, `indexedDB` (unit test); `src/lib/potsReport.js` and `src/lib/potsPatterns.js` never read `.cm`, `.opk` or `.bbt` (unit test); no request-making module (`lib/api.js`, `lib/pulse.js`, `lib/notifications.js`, `lib/wearables.js`, the cloud transport) imports `fertility.js`. `dayScore`, `insights()` and `predict()` read no fertility field. No new dependency, font, asset or request call; never behind `plan.can()`.

**The intake.** "Trying to be" now routes to Trying to Conceive (stage `periods`) instead of My Cycle (`routeIntake`, lib/engine.js). Routing still runs on the device and the answers are still never stored or sent; the "Your answers stay on this device." hint is unchanged and true.

**Known wording outside this slice, left for the owner.** The wearables insight ("This confirms it after the fact…"), the milestone "Ovulation confirmed by temperature" (both only in builds with wearables, off by default) and the Ask library sentence "basal body temperature confirms it happened, but only after the fact" (needs clinician review) still use confirmation wording. They are not fertility-signs elements and the e2e scan is scoped to fertility elements; raise them as a follow-up.

**Harness.** No asserted string, class, role or label changed. `uiux/axe-all.mjs` and `uiux/allshots.mjs` gained a Trying to conceive pass (the group filled, saved, Calendar day card, Home after the save); `lf/l7/fert-e2e.mjs` is new and runs in `pots/s9/run-all.sh`.

**Verification (23 October 2026).**
- Build with `BUILD 2026.10.07-D` once; ESLint 0 errors (the 2 pre-existing warnings); unit 304 pass, 0 fail on the committed tree (new: `src/lib/fertility.test.mjs`; the fertility test in `record.test.mjs`, `fertPrivacyLine` in `disclosures.test.mjs`, `routeIntake` in `engine.test.mjs`).
- `lf/l7/fert-e2e.mjs` on the `VITE_FEATURES=all` server build (sharing on, Cyra's AI on, every request logged), plus the no-server, default and `none` builds: "L7 E2E: all passed (81 checks)" — the Today group and its controls, tap-to-clear, the 98.6 °C save block, the saved entry (cm eggwhite, opk pos, bbt 36.5, fertSigns.unit F), the same weekly-counts queue with and without the signs (`["crm"]`), no request body with a fertility field and the AI body `{ question }` only, Calendar names / marks / legend / day card, Home's fertile-window row and today line (Home +57 px, limit 60), Patterns, Report finding and email line, Settings (row, default, labels unchanged, counts list order), cross-tab adopt, switch off / on, the backup round trip, restores into Perimenopause and Pregnancy (no fertility UI), a backup without fertSigns, My Cycle default and opt-in, the intake ("Trying to be", re-running into My Cycle, TTC off → My Cycle), and the footer in each build.
- axe: `SCHEMES=light,dark uiux/axe.sh` with the new Trying to conceive pass: "AXE SUMMARY: 114 screens, 0 with problems". Screenshots (`uiux/snap.sh`, light and dark) looked at for Trying to conceive Today, Calendar, Home, Patterns, Report and Settings; at 320 px no horizontal scroll and "Egg-white" wraps inside its 44 px segment.
- Harness dists rebuilt: `pots/s9/run-all.sh` (now with `l7`): all 21 logs end "exit 0" (NATIVE E2E all passed; live 164 passed, 0 failed; flags 55 passed).

## Local-first L8: summaries and links — one new sentence, nothing new leaves the device

Traced on 23 October 2026 to `src/lib/insights.js` (new), `src/lib/engine.js` (`nightOf`, `isRoughNight`, `SLEEP_LINK`, `sleepLink`, `insights()`, `seed()`), `src/components/SummaryCard.jsx` (new), `src/screens/PatternsScreen.jsx`, `src/screens/ReportScreen.jsx`, `src/components/PatternCharts.jsx` (`symptomRows`), `src/lib/pulse.js` `eventsForDay` (unchanged), `src/lib/plan.js` (unchanged) and `buildEmail` / `homeInsight` / `recap` / the `week`, `month`, `found`, `keysBefore` memos in `src/App.jsx`. Checked in both flag configurations: the shipping default (`VITE_FEATURES` empty) and `VITE_FEATURES=all`.

**Added statement (exact text).** Patterns → "How Cyra finds these" Details, last paragraph: "Worked out on this device whenever Cyra shows them. Cyra doesn't save them or send them anywhere; they leave this device only in a report you choose to share." True in both configurations:
- `src/lib/insights.js` is pure: it imports only `./engine.js` and `./constants.js`, and `insights.test.mjs` greps its source for `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource`, `localStorage`, `indexedDB`, `import(` and any import of `./api`, `./storage`, `./plan` or `./notifications` (none). App.jsx calls it in `useMemo` on render.
- No persisted key is added (`PERSISTED` unchanged; the This week / This month choice is React state in `SummaryCard`). The results are never in the record, so never in a backup (a backup carries the record, never these results; cloud backup stays off and unreachable).
- The only routes out are her own hand-offs from the Report: the email draft and Copy / Print or save PDF / Share text (L9's PDF later). Patterns' findings themselves are not in the email; the Report carries the hot-flash finding and the email its one line (below).
- The AI path still sends only a typed question the on-device library can't answer (`apiPost("/api/ai/ask", { question })`, unchanged).
- Weekly counts send only `eventsForDay` flags, and `eventsForDay` is untouched: `rough_night` still comes from sleepQ "poor" only (unit test: `eventsForDay("peri", { sym: { slp: 2 }, sleepQ: "fair" })` has no `rough_night`).
- Acceptance: from opening Patterns through toggling This week / This month and opening the Details, Playwright recorded zero requests on the no-server default build and on the `VITE_FEATURES=all` demo build.
- Day notes (L6) and fertility signs (L7) are never read by insights.js: unit test (entries carrying `note`, `mucus`, `cm`, `opk`, `bbt`; no output contains them) and acceptance (a TTC day with a note, egg-white mucus, a positive test and a temperature: no summary sentence, finding or checked line holds the note or a mucus / ovulation-test / temperature word).

**Changed wording.**
- Doctor email (`buildEmail`, perimenopause): "• Hot flashes were {x}x more likely after poorly-rated nights" → "• In my log, hot flashes were moderate or strong {x}x as often after a rough night". Same data category: one ratio computed on the device, still only inside the email she opens in her own mail app. It is now the 30-day same-day `sleepLink("hf")` with the SLEEP_LINK thresholds, so it is absent more often.
- Report → What stands out (perimenopause): "Bad nights made the next day worse. After a rough night's sleep, hot flashes were about {x} times more likely." → "Rough nights and hot flashes went together. In your log, hot flashes were moderate or strong about {x} times as often after a rough night." An accuracy correction, not a data-flow change: the old headline claimed a cause and a next-day pairing the data doesn't support. Listed here so the Report text L9 puts into its PDF is traceable.
- Home → Today's insight: "Hot flashes were {x}× more likely after a rough night. Sleep is your biggest lever." is gone; the card now shows `homePick` texts ("In your log, {symptom} flared up {R}× as often after a rough night.", "… flared up after {a} of {n} rough nights.", "In your log, {symptom} cluster(s) on cycle days {a}–{b}."). Observations from her own log, not data-flow claims.

**Re-verified, unchanged and still true.**
- Registration consent: "Your health log is stored on this device, and your patterns are worked out here." — summaries, links and clusters are computed on the device.
- Today footer "A quick check-in shares only whether you had a poor night's sleep." and its "Exactly what's sent" Details ("Sharing weekly counts is on: which of {flags} this check-in logged…") — `eventsForDay` still flags `rough_night` only from sleepQ "poor". The new rough-night reading (Sleep disruption ≥ 2) is used only on the device: summaries, the chart's Rough nights row, the links, the recap and Care matching (`ins.roughNights`). The weekly-count body is byte-identical (the live suites' tally checks pass unchanged).
- `PatternCharts.jsx` header "Everything is computed from the on-device record; nothing here is stored or sent." and the UI P1 bullet "computed from the on-device record on each render and are never stored or sent" — still true after the Rough nights row moved to `isRoughNight`.
- `plan.aiPatternReports` stays `false`; no UI mentions AI pattern reports or an upgrade (unit test).

**Verification (23 October 2026).**
- Build with `BUILD 2026.10.07-D` once; ESLint 0 errors (the 2 pre-existing warnings); unit 326 pass, 0 fail on the committed tree (new: `src/lib/insights.test.mjs`; the L8 tests in `engine.test.mjs`). The built JS holds neither "Bad nights made the next day worse." nor "Sleep is your biggest lever." nor "more likely after a rough night".
- `lf/l8/accept.mjs` on the default demo build, the pre-L8 demo build, the `VITE_FEATURES=all` demo build and the no-server default build: all passed (the summary card, its two 44px buttons and focus ring, week / month text, 7 / 30 cells in the score colour, the cards, the Details collapsed then opened with the privacy sentence, Report and email wording, Home height equal to the pre-L8 build for Perimenopause and My Cycle and every finding kind at 73.5px, the door matching "This month", the three-cycle headache fixture showing "Days 25–28", Menopause without cycle lines, Pregnancy unchanged, 1 logged day and none in 60 days, the rotation over two dates and a new finding on both, zero requests on Patterns in both flag configurations, no note or fertility word on Patterns for Trying to conceive).
- axe: `SCHEMES=light,dark uiux/axe.sh`: "AXE SUMMARY: 114 screens, 0 with problems"; `lf/l8/axe-l8.mjs` (Patterns, Perimenopause and My Cycle, week and month, every Details open, light and dark): clean. `uiux/g1-accept.mjs`: all passed. Screenshots looked at for Home and Patterns in both schemes; Home heights are unchanged from the pre-L8 build for every stage.
- `a12-8-loop/build-dists.sh`, "NATIVE E2E: all passed", and `pots/s9/run-all.sh`: all 21 logs end "exit 0" (live 164 passed, 0 failed, the weekly-count tallies unchanged).

## Local-first L9 (appointment PDF) — one new file she makes, two sentences widened, one device-only key that stays empty

**What changed.** The Report tab's section 4 opens with an "Appointment PDF" card. "Download PDF" (web) / "Share PDF…" (phone) builds `cyra-summary-{date}.pdf` (PDF title "Cyra report") on the device with `src/lib/visitReport.js` (`visitModel` → `visitPdf`, drawn with the statically bundled `lib/pdf.js` writer) and hands it over through the same `lib/files.js` `saveFile` the POTS report uses: a browser download, or the phone's cache → share sheet → delete. No request is made at any step (acceptance: `page.route('**/*')` aborting everything plus `context.setOffline(true)`: the download still happens and the request log stays at 0). The file is plain (no passphrase) and the card says so every time.

**What is in the file, and what never is.** `visitModel` takes her day entries, App's own `insights(days, ids)`, the tracked symptom ids and `SCORE_SCALE[stage]` (so every number equals the screen's), the life stage and label, today's date, her first name only when she gave one and is not in Anonymous Mode (`acct.anon ? "" : acct.name`), the Report's picked questions, her cycle flags (L5) and, only for Trying to conceive with fertility signs on (the same `ttc && fertOn` rule as the Report's finding and the email line), L7's fertility sentences with L7's Patterns footer as the caveat. Day notes (L6, `cleanNote(entry.note)`) go in only while "Include my notes" is ticked; the tick is React state, off on every visit and never saved. Never an input: registration answers, wearable rows, the journal, the Connect log, appointments, POTS data (unit test "no other inputs": passing wearData with resting heart rates, journal text, a ZIP and appointments gives byte-identical bytes and none of those strings). The header reads "Prepared by the user in Cyra · observations, not a diagnosis", the day-score caption names exactly dayScore's inputs ("Cyra's 0–100 day score from her symptom severities and her fatigue, pain and mood ratings"), and every page ends "Page n of m · Cyra · Observations, not a diagnosis." Every string the PDF can print is checked against a banned-wording regex (diagnosis only inside "not a diagnosis", no ovulation confirmation, no contraception claim except "Not contraception", and L7's FERT_BANNED over every fertility line).

**Statements added (all in `src/screens/ReportScreen.jsx` unless noted; wording in `src/lib/visitReport.js`):**
- "Download PDF" / "Share PDF…" sub-label **"made on this device"** — true: `visitModel` and `visitPdf` run in the page with the bundled writer, `saveFile` makes no request (verified with every request aborted and offline).
- **"In it: {your recent cycles, your top symptoms[ against the month before], a 30-day day-score chart[, your fertility signs][, the N questions you added][, N day notes]}. At the top: [your name, ]your life stage and the dates it covers."** (`.pdfin`) — generated from the same model the PDF is drawn from, so it lists exactly what the file holds, including when her name is on it. The name goes on automatically when she gave one (the brief's "name if given"); this line discloses it, and Anonymous Mode removes it (acceptance: "At the top: your life stage and the dates it covers." and a title without " · ").
- **FILE_WARNING** "This file isn't locked. Anyone who gets it can read it. Send it straight to your clinician or their patient portal, and avoid group chats or shared folders." — the POTS Report's words, shown every time, not dismissible; true: a plain PDF.
- **"{k} day note(s) in these 30 days. They go in only while this is ticked." / "{k} day note(s) in these 30 days will be in the PDF."** under the `role=checkbox` "Include my notes" — true: `model.notes` is `[]` unless `includeNotes === true` (unit-tested on the bytes: the sentinel note and the "My day notes" title are absent until ticked; a note dated before the window never appears; acceptance repeats it through L6's Today note).
- **LOSSY_LINE** "Some characters in your notes or name can't be shown in the PDF and will appear as '?' or be left out. This page shows them exactly." — only when `visitTexts(model).some(pdfLossy)`; the same WinAnsi mechanism as the POTS line.
- **SAME_NUMBERS** 'The same numbers are on this page; the tables are under "The numbers behind this".' — an accessibility claim, true because the bodypanel gains the identical cycle table (`row.cells`), the identical day-score sentence and, when ticked, the notes list, and the symptom deltas now read `visit.symptoms.prevDays` (the same rule as before: a comparison only with 10 or more days logged in the 30 days before; acceptance checks the on-screen `.rtab` day counts against pdftotext and the delta sentences are unchanged against main on the same seeded record).
- **GATE_EMPTY** "Log a day first. The PDF is made from your check-ins." (`#pdf-gate`, the button `aria-disabled`, never `disabled`; no download and no toast on a tap).
- Toasts: "PDF downloaded. It's in your browser's downloads" (web) and "PDF ready. Choose where to send it" (phone, before the share sheet). Cancel shows no toast; saveFile's existing errors are unchanged.
- Inside the PDF: the header's made line, the caption and the footer quoted above.

**Statements changed:**
- Registration consent step → "The details" (`src/lib/disclosures.js` `consentDetails`, rendered by `RegisterScreen.jsx`): "Taking it out yourself means a doctor summary you open in email or copy, **an appointment PDF, POTS report or spreadsheet** you save or share, which isn't locked, or a backup file you save, which stays locked with your passphrase." (was "a POTS report or spreadsheet"). The old list became incomplete once the appointment PDF exists. `disclosures.test.mjs`'s pinned text and `pots/s7/native-pots-s5-on-s7.mjs` (run-all `s5n`) updated in the same commit. True in both flag configurations: the file needs no flag.
- Settings → Your data → "What can leave this device" (`filesSentence`, rendered by `DataControls.jsx`): "Files you make yourself, **like your appointment PDF or a POTS report or spreadsheet**, go only where you save or send them. They aren't locked with a passphrase[ and never include readings Cyra gets from a connected watch, ring or health app]." The wearable clause stays true because `visitModel` takes no wearable input (unit-tested). Pinned test strings (all / default / none) and the s7 harness updated.
- Today → day-note hint (`DayNote.jsx` `#day-note-hint`): was "Kept with this day on this device and in backups you save. Cyra never sends it anywhere."; now "Kept with this day on this device and in backups you save. It goes into an appointment PDF only if you tick Include my notes; Cyra never sends it anywhere." The old sentence would have stayed literally true (Cyra sends nothing) but silent about the one file the note can now reach, which she makes herself. L7's fertility line ("Kept on this device…") is unchanged because it is still true: signs leave only in a file she makes and shares herself, which that copy already allows.
- Report → section 3 hint: "Up to three can ride along in the email **and the PDF**."; the button "Add to email" → "Add to email and PDF" — the picks now also go into the PDF ("Added ✓" and aria-pressed unchanged).
- Report → "Print or save PDF" (sub "pinch the preview to save" on iOS / "from your browser") → "Print this page" (sub "from your browser"): the same `window.print()` hand-off already recorded under UI R1, renamed so the print dialog is not confused with the real PDF route. "Open in email" loses `.primary`; `uiux/verify/r1-accept.mjs` updated for the new route order.
- Code comments: the App.jsx egress header lists the appointment PDF among user-started file exports; `files.js` and `ReportScreen.jsx` headers describe it; `sweepBackupCache`'s regex and comment name `cyra-summary-*.pdf`.

**Unchanged and re-checked, still true:** "Cyra itself sends nothing; the text goes only where you take it." (the email hint), "Doctor sharing happens only when you send it or save a file yourself.", "Report files you already saved or shared aren't on this device's record. Delete them wherever you put them.", and the POTS pointer line at the end of section 4.

**New persisted key `exportLog`** (`src/lib/record.js`: PERSISTED, DEVICE_ONLY, NOT_IN_BACKUP; `RULES.exportLog`: null or `{ month: YYYY-MM, n ≥ 0 }`): this month's count of appointment PDFs, so plan.js could enforce a monthly limit if one were ever configured (D1). App.jsx writes it only when `noteExport()` returns a tally, which it never does while `PLAN.pdfExportsPerMonth` is null — so in the shipping plan Cyra keeps no count or list of the PDFs she makes (acceptance: after three downloads the stored record's `exportLog` is null). It is deleted from the backup snapshot by `backupCopy`, kept by a restore (`importBackup`'s `keep`), never handed to another tab (not in RECORD), never sent, and cleared by Delete everything. The POTS report is not gated or counted (docs/MONETIZATION.md §5). If a limit were set, the button would read `limitLine` ("You've made this month's N PDFs. You can make another from {date}. Print this page works any time.") as `aria-disabled`, never an upgrade prompt.

**Phone (dist-native, fake iOS, the POTS suites' `window.__native` recorder).** A tap writes `cyra-summary-<date>.pdf` to `Directory.Cache` as base64, calls `Share.share` with title "Cyra report" and that uri, then `deleteFile`; cancel also deletes and shows no toast; a planted `CACHE/cyra-summary-2026-10-01.pdf` is gone after relaunch while `cyra-notes.txt` and `cyra-report-final.pdf` remain (the sweep regex adds only `summary` between the same anchors).

**Both feature-flag configurations.** The PDF is not flagged and reads no flagged data (no wearable rows, no counts, no AI): the card, its sentences and the file are identical in the default and `all` builds.

**Store disclosures / data flows above:** "Not collected" now names the appointment PDF; the "Exported files" entry under "Data flows the app does not mention yet" is widened to cover it.

**Verification (23 October 2026).**
- Build with `BUILD 2026.10.07-D` once; ESLint 0 errors (the 2 pre-existing warnings); unit 345 pass, 0 fail (new: `src/lib/visitReport.test.mjs`, 16 tests; `record.test.mjs` exportLog test; `appearance.test.mjs` scans visitReport.js for RAMPS_DARK / scheme / appearance; `disclosures.test.mjs` pinned strings updated).
- `lf/l9/accept.mjs` (demo build light and dark, the `VITE_FEATURES=all` non-demo build): 80 checks, 0 failures — the card and route order, Download PDF with every request aborted and offline, pdftotext content and the on-screen symptom rows, Enter key, picks in the PDF and the email, exportLog null after three downloads, the day-note opt-in end to end (Today → Report, bytes with and without the tick, the numbers panel, the tick resetting), print media, Anonymous Mode, the empty gate, Trying to conceive fertility section and caveat, My Cycle "Symptom summary" with no period, and a cycle left out of predictions on screen and in the PDF.
- VERIFY_PLACEHOLDER

## L10 (Privacy dashboard and app lock) — one device-only slot outside the record, three sentences moved, one removed, nothing new leaves the device

**What changed (23 October 2026).** Settings' last group is "Privacy & your data" (`src/components/DataControls.jsx`, `p.section-lab#set-privacy`). It opens with the unchanged status strip and the unchanged "where it lives" sentence, then a live "What can leave this device" list (`src/components/PrivacyFlows.jsx`, states from the pure `src/lib/privacyFlows.js` `flowRows`, computed in `src/App.jsx` from `lib/features.js`, `plan.can("cloudBackup")`, `hasServer()`, the platform and her settings), then the unchanged Encrypted backup / Restore / Delete everything pills under a new label "Backup, restore or delete", then the App lock block (`src/components/LockSettings.jsx`). The lock itself is `src/lib/lock.js` (PIN hashing, back-off, WebAuthn checks, the forgotten-PIN record), its slot is in `src/lib/storage.js` (`loadLock` / `saveLock` / `clearLock`), the lock screen is `src/screens/LockScreen.jsx`, and App.jsx reads the slot in `hydrate`, checks PINs in `verifyPin`, locks on hide / show, and runs the forgotten-PIN restore through `wipe()`. Settings' "Exactly what's sent" list, Ask's "Exactly what's sent" list and Home's "How each connection works" list are now the shared `CountsFacts`, `AiFacts` and `WearableFacts` (`src/components/Details.jsx`), byte-identical to before, so the dashboard's Details show the same words as the screens where each feature is turned on.

**The lock slot (new on-device storage, never in a backup).** Web: IndexedDB `cyra` / `state`, key `v1-lock`; phone: `Library/NoCloud/cyra-lock.json` (the same iCloud / device-backup exclusion and Complete protection as the record, `docs/NATIVE.md`). It holds a `LockCfg` (`lib/lock.js` typedef): `pin = { salt, hash, iter, len }` (a 16-byte random salt, the 32-byte PBKDF2-SHA-256 hash with 600,000 rounds, the round count, the PIN's length), `after` (0 | 60 | 300 seconds), `cred = { id } | null` (the base64url WebAuthn credential id of the passkey, web only; the private key never reaches Cyra), `fails` and `waitUntil` (the back-off, so a reload or a second tab can't reset it; capped at 15 minutes when read). It is not in PERSISTED, RECORD, DEVICE_ONLY or `snapshot()`, so it is never in `backupCopy()`, never in an encrypted backup file (verified in `lf/l10/lock-check.mjs` by decrypting an export made with a lock and a passkey set and scanning for the lock's field names `pin`, `salt`, `hash`, `cred`, `fails`, `waitUntil`, `after` and `v1-lock` outside `pots.*` (the POTS settings have their own `units.salt`, a sodium unit, and `context.onset.after`, a symptom-onset answer), for any `{ salt, hash }` object anywhere, and for the stored hash, salt and credential id strings: none found), never adopted by or written from another tab's autosave (verified: an autosave in tab A leaves `v1-lock` byte-identical). Only explicit lock actions write it (set / change / off, lock-after, passkey on / off, a failed or successful PIN check). It is removed by Delete everything (web: `clear()` in the same transaction as the record; phone: `clearLock()` after the record is confirmed deleted), Start over, a forgotten-PIN restore (which runs the full wipe) and, on the phone, a stale copy found when a new record starts (`finishReg`, the splash restore). The PIN itself is never stored (unit-tested: the JSON of `hashPin()` never contains the digits). Nothing about it is sent anywhere: `lib/lock.js` has no network, storage or `features.js` import (unit-tested by source scan), and `navigator.credentials` appears only there.

**WebAuthn.** The passkey is created and checked between the page and the device's own platform authenticator (`createPasskey` / `verifyPasskey`): `rp: { name: "Cyra" }`, `user.name` "Cyra lock", `attestation: "none"`, `userVerification: "required"`, `authenticatorAttachment: "platform"`. No request leaves the device: Cyra's server never sees a challenge, an id or an assertion, and no signature is sent anywhere (Cyra checks the credential id, the challenge, the origin, the type and the UP + UV flags itself; it is a device gate, not a cryptographic login). iCloud Keychain or Google Password Manager may sync the "Cyra lock" passkey to her other devices; it holds nothing about her health, and only this device's slot accepts its id. Both are disclosed in the passkey row's Details. The phone build never offers it (WKWebView needs associated domains; Android WebView an opt-in): "The phone app unlocks with your PIN only."

**Why the forgotten-PIN restore wipes first.** A merge restore (as Settings → Restore does, keeping this device's consents and merging wearable connections) would have let anyone holding the device unlock her existing record with a backup of their own: a crafted backup whose plaintext is only `{ v: 1, stage: "peri" }` would clear the lock and leave her days, journal, appointments, medicines and Oura token in place. So "Yes, restore my backup" runs `wipe()` (every server step Delete everything makes, then this device's clean-up, the record, the lock) and only then writes `forgotPinRecord(backup)` (`lib/lock.js`: persisted keys from the backup only, minus DEVICE_ONLY / DEVICE_PREFS / NOT_IN_BACKUP and `reminders`; wearable connections from the backup only, marked unconfirmed; reminders off on the web) into the fresh store before the reload. Verified with exactly that crafted backup (`lock-check.mjs`): after the restore the record has no days, journal, appointments, medicines, Oura token or name from before, no `v1-lock` remains, and the screen shows none of the old data; a wrong passphrase changes nothing (still locked, record intact). Her backup opened on this device with the passphrase stays in memory only between "Open my backup" and the confirm (`forgotBackup` ref), and is dropped on every way out.

**Statements added, moved or removed, and what makes each one true (default flags; `VITE_FEATURES=all` with a server; the phone build):**
- "Privacy & your data" (label, was "Your data"): changed. The POTS add-on's memory / stale pointer "(see Your data below)" becomes "(see Privacy & your data below)" (`PotsAddon.jsx`; no suite asserts it).
- "Your check-ins, notes and history are stored {where}. Cyra's servers don't keep a copy." — unchanged, byte-identical, rendered exactly once (the dashboard never repeats it). L1's offline-copy line stays directly under it.
- "What can leave this device" — moved from a Details label to `p.section-lab#set-flows` heading the live list.
- "Features you turn on (…) each say, before you turn them on, what they send and where." — **removed** (`leaveDevice` retired from `lib/disclosures.js`). The live list replaces it with each flow's current state and exact payload, which is stronger, and it no longer names features a build lacks.
- "Restoring a backup brings back its wearable connections on this device." — moved verbatim (`WEAR_RESTORE_LINE`) into the "Wearable connections" row's Details, which exists only with the wearables flag and a server: the only configuration with wearable connections.
- "Files you make yourself, like your appointment PDF or a POTS report or spreadsheet, go only where you save or send them. They aren't locked with a passphrase[ and never include readings Cyra gets from a connected watch, ring or health app]." — moved verbatim (`filesSentence(FEATURES)`, unchanged builder) into the always-rendered "Backups and files you make" row's Details; `pots/s7/native-pots-s5-on-s7.mjs:125` still finds it in the Settings text (hidden Details count toward `textContent`).
- "What this version of Cyra can send, and when. Nothing about your health leaves this device unless a row below says On, or you take it out yourself as a backup, file or summary." — new (`p.flowintro`). True in every configuration: the only flows that carry health data are weekly counts and Cyra's AI, which appear as On rows when on, and her own exports; wearable connections send tokens, and reminders, sign-in, app files and the counts read carry no health data (each verified against the code paths in the A12 audit above).
- Rows, each `On` / `Off` / `When you make one` with one line and a Details (a flow this build cannot use is not rendered at all, D2 / D3; there is no cloud row while `plan.cloudBackup` is false):
  - **Browser reminders** (web, webReminders flag and a server; "Reminders" on the phone): "This browser's push address, and the days, time and time zone you chose, go to Cyra's server. Nothing about your health." (Details: the existing `WebReminderFacts`, verbatim) — `lib/notifications.js` sends `{ subscription, cadence, nudge, tz }` only. Notes: "Cyra's server hasn't confirmed it erased this browser's reminder address yet. Cyra keeps asking while it's open and each time you open it." (pending addresses, mirrors the Settings reminders text and `retryPushForget`) and "This browser can't show reminders, so nothing is sent." (unsupported browser). Phone: "Your phone shows them itself. Nothing is sent." with Details "Cyra asks this phone to show one reminder on the days and at the time you chose. No server is involved." / "The reminder only says "Time for your 30-second check-in."" — `LocalNotifications` scheduled on the device, body string in `lib/notifications.js`; the harness-counted "Scheduled on this phone — no server involved." still occurs exactly once.
  - **Weekly counts** (counts flag and a server): "Your life-stage group and yes/no flags for a few symptoms, each at most once a week. No dates, values or name." (Details: `CountsFacts`, verbatim, then "Whether or not you share, Cyra loads last week's totals once each time it opens. That request carries nothing about you except, like any request, your device's internet address and app or browser type." — the `fetchPulse` read, once per launch with no stage, now disclosed where it runs regardless of her switch). The chip follows `research` live.
  - **Ask Cyra's AI** (ai flag and a server): "Only a question you type, and only when Cyra's written library can't answer it. It goes through Cyra's server to Anthropic, which keeps it for a limited time." (Details: `AiFacts`, verbatim, then "Turn it on or off on the Ask tab.") — `runAsk` posts `{ question }` only when `askAI` and the library has no match. The chip follows `askAI`.
  - **Wearable connections** (wearables flag and a server): "This device sends its Oura sign-in, or its Fitbit, Garmin or Whoop connection key, to Cyra's server, which brings your readings back without saving them to disk. Terra, which connects Fitbit, Garmin and Whoop, keeps its own copy." (Details: `WearableFacts`, verbatim, then the moved restore line and "Connect or disconnect under Wearables on Home.") — `lib/wearables.js`; On while any Oura / Terra entry or an unconfirmed Terra disconnect exists; notes "A Fitbit, Garmin or Whoop disconnect isn't confirmed yet. Cyra keeps asking until Cyra's server confirms it." (terraOff) and, in `VITE_DEMO_WEARABLES` builds, "This demo build shows illustrative readings. Nothing is sent." (Off).
  - **Backups and files you make** (always): "They go only where you save or send them. Cyra's servers don't receive them." Details: "An encrypted backup is locked with your passphrase on this device before it becomes a file. Without the passphrase it can't be opened." (`lib/backup.js` encrypts in the page; `fileTransport` downloads or shares), the moved files sentence, and, when a stage is set and not pregnancy, the doctor-summary sentence quoted under "Now disclosed" above (the Report's mailto, clipboard, Web Share and print hand-offs, UI R1).
- "Other connections Cyra makes" (Details under the list; omitted when empty): "Cyra's app files come from Cyra's website when you open or update it online. Like any request, that shows your device's internet address and browser type, and nothing about your health." (web only; the static site and `public/sw.js` fetch only Cyra's own files); "Any request to Cyra's server shows your device's internet address and app or browser type. Cyra's own code doesn't keep the address." (only when the build has at least one server flow: web reminders, counts, AI, wearables or sign-in, with a server; the rate limiters keep a salted hash for about a minute, as audited above); "If you used Apple, Google or Facebook to fill in your name at setup, your name and email passed through Cyra's server, which erases them within 5 minutes." (only with the signin flag and a server; matches step 1's wording).
- "Backup, restore or delete" — new label over the unchanged three pills (`#set-data` still labels the group).
- App lock row: "Off — Ask for a PIN each time Cyra opens on this device." / "On — {PIN | PIN, or fingerprint, face or screen lock}. Cyra locks when it opens and {as soon as you leave it | after a minute away | after 5 minutes away}." — from the slot's `after` and `cred` (and whether a platform authenticator exists).
- The honest note (always visible, web and phone wording quoted under "Now disclosed").
- Lock Details: "Cyra never stores your PIN, only a one-way hash of it made with a random salt. It stays on this device, isn't in your backups and is never sent anywhere. A 4 to 6 digit PIN could still be worked out from that hash by someone who copies it off the device, which is one reason the lock isn't encryption." / "After 5 wrong tries Cyra makes you wait before the next one: 30 seconds at first, longer each time, up to 15 minutes." (`BACKOFF_SEC` 30, 60, 120, 300, 900) / "If you forget your PIN there's no reset. On the lock screen you can restore an encrypted backup, which replaces everything on this device, or erase Cyra's record here. Anyone holding the device can do either, as they could by deleting the app, but neither shows them your record." / "Delete everything, or restoring a backup from the lock screen, also removes the lock. Restoring a backup from Settings keeps it." (verified both ways) / "Anything you turned on keeps working while Cyra is locked." (the record, its autosave, reminders, the counts queue and wearable retries are untouched by `locked`) / with POTS on: "Cyra waits to lock while a stand test or movement session is running, and locks the next time you leave it." (`shouldLock` running → false; verified) / phone: "The phone app unlocks with your PIN only."
- Passkey row (web, lock on, platform authenticator available): "Fingerprint, face or screen lock — Unlock with a passkey this device keeps. Your PIN always works too." and its Details: "The passkey is made and checked on this device. Cyra's servers aren't involved." / "Anyone whose fingerprint or face this device accepts, or who knows its screen lock, can open Cyra with it." / "Your password manager lists it as "Cyra lock" for this website and may sync it to your other devices. It holds nothing about your health, and only this device's lock accepts it." / "Turning it off here doesn't delete it from your password manager; you can delete it there." (`cred` is only the id; nothing else is touched).
- Panels: "If you forget it, Cyra can't reset it: you'd restore an encrypted backup or erase Cyra's record on this device.[ You haven't made a backup on this device yet.]" (from `lastBackupAt`), "Turn off the app lock? Cyra will open without a PIN on this device."
- Lock screen: "Cyra is locked" / "Enter your PIN to open it." / "Cyra can't reset your PIN. There's no account and no back door. You can restore an encrypted backup, which replaces everything on this device and turns the lock off, or erase Cyra's record on this device." / "Opened on this device with your passphrase. Nothing changes until you confirm on the next step." / "Cyra couldn't read its lock settings on this device." — the restore confirm's intro "Your backup opened. Restore it on this device? Cyra first deletes everything on this device, the same as Delete everything: every check-in, POTS log, note, appointment and setting here, and the app lock.[ This also {deleteAlso}.] Then it puts your backup in their place and opens without a PIN." is true because the restore runs `wipe()` and writes `forgotPinRecord` into the empty store before reloading; "Erase this device's record" shows the existing "Delete everything on this device?" card (same `WipeConfirm`, same Details and blocked card).
- Toasts: "App lock on. Cyra asks for your PIN when it opens and when you come back to it." / "PIN changed." / "App lock off. Cyra opens without a PIN on this device.[ You can delete the "Cyra lock" passkey from your password manager.]" / "Fingerprint, face or screen lock can now unlock Cyra on this device." / "Fingerprint, face or screen lock is off. Your PIN still unlocks Cyra. You can delete the "Cyra lock" passkey from your password manager." / "Backup restored. The app lock is off — set a new PIN in Settings if you want one." / "Backup restored. Reminders stay off in this browser — turn them on in Settings if you want them here. The app lock is off — set a new PIN in Settings if you want one." (the reminders clause only where `remindersInBuild(false)`, as L4's fix) / "Cyra deleted this device's record but couldn't put your backup in its place. Choose the backup file again to restore it." No app toast shows while locked (the lock Shell takes no toast).
- Code comments: the App.jsx egress header gains the app-lock line; `storage.js` documents the slot.

**Harness.** No suite sets a lock, and no suite file was edited except one check in `lf/l7/fert-e2e.mjs`: it assumed the weekly-counts POTS line was the last `li` in the whole Settings sheet, which the dashboard and lock Details lists now follow, so it checks per list that every fertility line is directly followed by the POTS line (the asserted behaviour is unchanged). Every asserted class, label, button name and sentence is kept: dashboard rows are `li.flowrow` (never `.medrow`, no `.takebtn`), their Details read "Details" / "Other connections Cyra makes" (never "Exactly what's sent" / "Exactly what's kept"), the lock rows contain none of the strings the suites locate rows by (unit-tested in `privacyFlows.test.mjs`), and the lock screen never appears in a harness run.

**Risks accepted (D4).** The lock is not encryption and the back-off is client-side; both are said in the UI. A damaged slot fails open (the record is never stranded); an unreadable slot fails closed with Try again / Forgot PIN. Hand-offs Cyra doesn't grace (Open in email and Share… do; the app switcher's own snapshot may still show content before React re-renders) lock on return under "Immediately". A tab still running a pre-L10 build ignores the lock until reloaded.

**Verification (23 October 2026).** Build with `BUILD 2026.10.07-D` once; ESLint 0 errors (the 2 pre-existing warnings); unit 364 pass, 0 fail (new `src/lib/lock.test.mjs` and `src/lib/privacyFlows.test.mjs`; `disclosures.test.mjs` pins `filesSentence` and `WEAR_RESTORE_LINE`). `SCHEMES=light,dark uiux/axe.sh`: 114 screens, 0 with problems, no page errors; `snap.sh` light and dark, Settings read for peri, cycle and pregnancy. `lf/l10/lock-check.mjs` (scratch, Chromium CDP virtual authenticator, simulated visibility and `page.clock`): the default build light and dark (dashboard order and rows, lock set / validation / slot shape, lock on launch with nothing behind it, keypad, back-off and its persistence, lock-after timing, grace, POTS runs, change / turn off), cross-tab, the server build with mocked `/api` (reminders, counts, AI and wearable chips live, terraOff note, Other connections, no request from the lock screen itself), the native fake bridge (Reminders row, phone wording, no passkey row, `cyra-lock.json`), the backup / passkey / forgot-PIN section (a decrypted export holds no lock field, hash, salt or credential id; passkey set / unlock / refused without user verification; the crafted-backup restore replaces everything and leaves no `v1-lock`; a genuine restore and the reminders variant; a Settings restore keeps the lock; erase from the lock screen), and axe on Settings with the lock on and every lock-screen view in both schemes (25 screens, 0 problems): 0 failures. `a12-8-loop/build-dists.sh` then the native suite: "NATIVE E2E: all passed". `pots/s9/run-all.sh`: every log ends "exit 0" (l7 after the check above; `lf/l4/flags-e2e.mjs` default, none and all pass with the dashboard). Backend untouched (`package.json` and `backend/` unchanged).

## L11 (Onboarding) — the promise in one place, four steps, answers moved to Settings, nothing new leaves the device

Registration went from 8 steps to 4 (3 for Menopause & beyond): Stage → Device → Cycle (cycle stages) | Pregnancy (Pregnant) → Consent. The splash states the privacy promise once, before any personal question. The optional answers that used to be steps live in Settings → About you. Measured with Playwright (no-server build, 390×844): the splash-to-first-check-in path is 13 taps / 7 screens for My Cycle, Trying to conceive and Perimenopause (was 20 / 11), 11 / 6 for Menopause & beyond (was 20 / 11) and 9 / 7 for Pregnant (was 17 / 11). No request is added; no new dependency; no new persisted key. Every sentence below is true in both VITE_FEATURES configurations (the flag-dependent sentences still come only from lib/disclosures.js and are untouched).

**Facts that make the sentences true.**
- `regAnswers.dueDate` ("" or YYYY-MM-DD) is a field inside the existing `regAnswers` record key: on this device, in encrypted backups like the other answers (only `zip` and `age` are stripped by `backupCopy`), adopted by other tabs, erased by Delete everything, and read by no network path (weekly counts send the stage group only; Ask sends the question; push rows hold no answers; the POTS report and the appointment PDF never read `regAnswers`, both unit-tested). It drives `pregWeek`, the trimester, the due-date line, milestones and the care roadmap; older records without it keep the fixed week 22.
- Settings → About you writes only `regAnswers` (App.jsx `setAnswer`, spread over `ANSWER_BLANK`, which carries no name, email or anon key, so an edit can never put identity back into an Anonymous Mode record). The native suite checks that an About you edit makes no request and that the answer is on the device within a second.
- A web sign-in redirect carries nothing across: the page restarts and she re-picks the stage, with her name and email waiting on the Device step. No session storage, local storage or IndexedDB key is written before `finishReg` (the only browser storage write before the app phase is the record itself, after Enter Cyra). A native return lands on the step after Device.
- Answers typed on a step that left her flow when she changed stage are not saved (`pruneForStage`: a Pregnant or Menopause & beyond record has `cycleLen` null and `lastPeriod` ""; `dueDate` is "" for every stage but Pregnant).

**Statements, by action.**
- **Moved (text unchanged):** "Your health log lives on your device. Nothing about your health leaves it unless you turn on a feature that tells you exactly what it sends." — Splash, first item of `ul.splashpromise` under the `h2` "Your privacy, plainly" (was `p.splashpriv`), before "Get started"; it appears exactly once from the splash to the consent step. Still true: every server path for health data is an opt-in that states what it sends (decision 1).
- **Added:** "No account needed. There's no Cyra account to make, and your name and email are optional." — Splash item 2. True: there is no Cyra account at all (no password, no server profile), and the Device step's name and email are optional, with Anonymous Mode.
- **Added:** "Guidance, never a diagnosis. For anything medical, talk with your clinician." — Splash item 3. It replaces the footer clause "guidance, never diagnosis"; Cyra states or denies no diagnosis anywhere (A13.3 and the PDF's banned-wording checks).
- **Changed:** "Free to use · guidance, never diagnosis" → "Free to use" — Splash footer above the build stamp (the clause moved into the list).
- **Moved to step 2 (text unchanged):** "There's no Cyra account. Your name, email and answers are saved on this device. Lose the device or clear the browser and you lose them, unless you saved an encrypted backup, which keeps most of them." — the Device step. The provider footnote, the email helper, "What Cyra's server sees" and "Exactly what's shared" are byte-identical and Apple stays first.
- **Unchanged (now step 3, cycle stages only):** "So predictions can start from day one. These answers stay on this device, and go into an encrypted backup only if you save one." The regularity row it covered moved to Settings → About you → Your cycle.
- **Added:** "So your week and your care roadmap start in the right place. Your due date stays on this device, and goes into an encrypted backup only if you save one." — step 3 "Your pregnancy" (Pregnant only). True: see the facts above.
- **Added:** "Not sure yet? Leave it blank — you can add it anytime in Settings → About you." — the same step's footer.
- **Removed with their steps:** "Your age band, plus an optional ZIP. Both stay on this device." (old step 2 hint; carried by the About you note "your age band and ZIP never go into one" and the verbatim ZIP footnote), "Optional, and kept on this device (and in an encrypted backup, if you save one). Skip anything you like." (old step 5) and "Pick as many as you like. These stay on this device and leave it only inside an encrypted backup you choose to save." (old step 7), both covered by the About you note.
- **Split:** the old step 6 hint "Diagnoses and family history that can affect hormonal health. All optional. They stay on this device and leave it only inside an encrypted backup you choose to save. We never import medical records." → "Diagnoses and family history that can affect hormonal health. We never import medical records." under Settings → About you → Health background; the storage clause is carried, as strong or stronger, by the About you note.
- **Added:** "All optional, and you can change them anytime. They stay on this device and leave it only inside an encrypted backup you choose to save — and your age band and ZIP never go into one." — Settings → About you (`p.hint` under `#set-about`). True: `regAnswers` is in RECORD and backups; `backupCopy` deletes `zip` and `age`; weekly counts send only the stage group; Ask sends only the question; the POTS report and the appointment PDF never read `regAnswers`; push rows hold no answers.
- **Moved verbatim to Settings → About you:** "ZIP is optional and stays on this device. Cyra doesn't use it yet and never sends it anywhere. Cyra never asks for your street address." (Age and ZIP; was step 2), "Every question can be skipped. Your answers stay on this device (and in an encrypted backup, if you save one) and are never sold." (Reproductive history; was step 5), "General categories only. We never ask for medical records, insurance or policy numbers, government ID, or an SSN." (Health background; was step 6).
- **Added:** "Cyra uses your typical cycle length and last period for predictions until your own logged cycles take over." (About you → Your cycle) — true of L5's rule: `predict` uses the told length and last period as the prior only while fewer logged cycles exist, and never reads `cycleReg`. "Cyra uses this for your week and your care roadmap." (About you → Your pregnancy) — true: `pregWeek` feeds the greeting, week bar, milestones, "Due in about N weeks" and the prenatal roadmap.
- **Moved verbatim:** "You can change this anytime in Settings. Cyra sends one reminder at most, never a second nudge, and never guilts you for a missed day — gaps are fine, your patterns still work." — consent step, inside `.cadwrap` directly under "Remind me on this device", shown while it is ticked (was under the consent card for everyone). In builds where reminders cannot work there is no Remind me row, so no rhythm grid or note dangles.
- **Unchanged (now step 4):** the six consent-card facts, "The details", the weekly-counts row and its Details, the terms box and the policy lines, byte-identical, including whatever L4 made conditional.
- **Code comments changed:** the RegisterScreen header ("Required: a stage, a typical cycle length (cycle stages only) and the consent box"; the remaining answers live in Settings → About you; a web sign-in redirect keeps nothing across it), the App.jsx registration, finishReg and finishSocial comments (the due date is in regAnswers on this device and in backups, sent nowhere).
- **This file:** decisions 2, 7, 8 and 11, the "Data flows" internet-address line and the POTS Slice 3 "Registration, health step" line now name the Device step / About you; the claims are unchanged.

**Install hint (L1).** `INSTALL_HINT_AFTER` is 1: Home's install tip shows after the first saved check-in instead of the third, and never on the splash, a register step or the stage-change intake (it renders only in the app phase on Home). Its sentences are unchanged.

**Harness.** Every registration walk in the suite set, the whole-app axe set, the uiux snap/axe walks, walk.mjs, flags-e2e, fert-e2e and the L1/L6 helper libs go through one shared walker (`lf/onboard.mjs`); `pots/e2e/nlib.mjs`'s `finishRegistrationFromStep2` now throws so a missed call site fails loudly. Historical scripts not run by any suite were left as they are.

## Calm R1 (design system v2 and the condition-module registry) — one new record key, one gallery sentence in a dev-only build, nothing new leaves the device

R1 changes how every screen looks (tokens, palettes, surfaces) and adds a module registry. No privacy sentence in the
app was added, moved or reworded; no request, dependency, font or external asset was added (icons are inline SVG paths
in `Icon.jsx`; the blobs are inline SVG).

**New persisted key `modules`** (`{ pcos?: { on: true|false, since: "YYYY-MM-DD" | null } }`, src/lib/modules.js
`cleanModules`). Class: record (a setting; it says whether a condition module is switched on, which is itself health
information, so it is treated like the rest of the record). Where it goes: the on-device record (IndexedDB on the web,
the app's own file on the phone); **in encrypted backups** (it is in RECORD and not in NOT_IN_BACKUP or DEVICE_ONLY);
applied literally by a restore (a backup without it turns PCOS off); taken over by another open tab of this browser;
erased by Delete everything with the rest of the record. It is never sent anywhere: no network path reads it (weekly
counts send the stage group and symptom flags only, Ask sends the question only, push rows hold no record data, the AI
proxy receives only the question). No screen reads or writes it yet (R2/R7 add the switch); App.jsx holds it in state
and saves it.
POTS is registered as a module but keeps its own `pots` key and switch (`isModuleOn` reads `pots.on`); its handling in
this file is unchanged.

**PCOS data (no UI yet).** The PCOS lab values (fasting glucose, HbA1c), waist measure and weight that later slices
will log are specified in `MODULES.pcos` as on-device values she types from her own results; R4 records their storage
here when it adds them. Nothing in R1 stores any of them.

**Dev gallery (`#/dev/ui`).** Present only in a build whose VITE_FEATURES names `devGallery` (or `all`, the harness
builds); the shipping build and the default Render build do not contain the route or its code (`__CYRA_DEV_GALLERY__`
is false, so the import is dropped). Added sentence, gallery only: "Illustrative data. Nothing on this page is saved or
sent." True: the gallery renders instead of the app (main.jsx), so the record is never loaded or saved, App.jsx's
service-worker registration and reminder code never run, and the page makes no request beyond loading its own bundle; its stage and scheme
switches live in the URL hash only.

**Colour-only changes with a privacy surface.** None. The theme-color metas, `--doc-bg` and the web manifest colours
changed to the v2 paper (#FAF7F4 / #131520); they carry no data.

## Calm R2 (five tabs, the log sheet, PCOS in onboarding) — one new answer inside `regAnswers`, three new privacy sentences, nothing new leaves the device

No request, dependency, font or external asset was added. Navigation state (the selected tab and view, the last view per
tab, the open log sheet) is UI state only: never persisted, never sent. Deep links (`#/body/calendar`, `#/report`, …) are
read from the location hash on this device and the hash is cleared after use; a fragment never reaches a server.

**New answer `regAnswers.pcos`** ("yes" | "suspect" | "no" | "unsaid" | null, registration's optional "Living with
PCOS?" step; lib/onboarding.js). Not a new record key: it lives inside `regAnswers` (class: health log), so it goes where
the other answers go — the on-device record, **encrypted backups** (regAnswers is backed up without `zip` and `age`;
`pcos` is kept), restored with the rest of regAnswers, erased by Delete everything. Kept only for My Cycle, Trying to
conceive and Perimenopause (`pruneForStage` empties it for the other stages). No network path reads regAnswers: weekly
counts send the life-stage group and symptom flags, web reminders send the rhythm, time and time zone, Ask sends the
question only, the POTS report uses no registration answer. "Yes, diagnosed" or "I suspect it" turns the PCOS module on
(the R1 `modules` key, unchanged handling: on the device and in backups, never sent).

**Sentences added (all true in the shipping and the all-flags builds):**
- Registration, PCOS step hint (`STEP_COPY.pcos.sub`): "Optional. A yes adds PCOS symptoms, signals and cycle wording to
  your log; you can change it anytime in You. Your answer stays on this device, and goes into an encrypted backup only if
  you save one." — true as above (same wording pattern as the Cycle and Pregnancy steps).
- You → Modules footer: "Associations to raise with your clinician, not a diagnosis or medical advice. Your module
  switches stay on this device, and go into an encrypted backup only if you save one." — the `modules` key and `pots.on`
  are record keys in backups and are read by no network path.
- You → Settings card: "Privacy & your data: what leaves this device, encrypted backup, app lock, delete everything" — a
  list of what the Settings sheet's Privacy & your data group (L10) holds, present in every build.
- You → stage card: "Cyra is shaped around one stage at a time. Changing it keeps everything you've logged." — the stage
  change (intake) keeps the record (spec §6 "continuous data").
- "+" log sheet hint: "One tap opens the right place. Nothing is saved until you save it there." — the sheet only routes;
  every item opens an existing logger whose own Save / Add writes the record.

**Sentences moved, wording unchanged:** the Care shelf ("That matching runs on your device, and partners never see your
data. …") is now the "Care & support" section of the You page (CareScreen `embedded`); the "<stage> · change" button
moved from the header to You. Toasts added: "PCOS module on", "PCOS module off. What you logged is kept" (the switch
never deletes a log).

## Calm R3 (Home v2) — two new record keys (one in backups, one device-only), no new privacy sentence, nothing new leaves the device

No request, dependency, font or external asset was added. Everything Home v2 computes (the hero ring, the Logged chips,
the step rails, Today's small step, the week trend and the by-cycle phases, the PCOS cycle-length insight) is worked out
on this device from the record by pure functions in `src/lib/home.js` (its unit test checks it imports no storage,
network, plan or React module).

**New record key `homeTiles`** (null | 2–4 tile ids from `TILE_CATALOG`, e.g. ["symptoms","sleep","mood","period"]):
her Quick log choice. Class: record (settings, no health data). In RECORD (shared with other open tabs), **in encrypted
backups**, restored literally (a backup without it brings back Cyra's default tiles), erased by Delete everything. Read by
no network path. RULES.homeTiles flags anything cleanHomeTiles would change.

**New key `homeStepSkip`** (null | { day: YYYY-MM-DD, id }): the day she tapped "Not today" on Today's small step.
DEVICE_ONLY and in NOT_IN_BACKUP: never in a backup file, never handed to another tab, kept across a restore. Read by
no network path.

**Sentences:** no privacy sentence was added, moved or reworded. New non-privacy copy: the small steps (lib/home.js
STEPS; the breathing and PCOS "Why" lines are in docs/CLINICIAN-REVIEW.md and the breathing source in docs/EVIDENCE.md),
"Associations to raise with your clinician, not a diagnosis or medical advice." under Today's insight (MODULE_FRAMING,
already registered in R1), the Quick log picker hint "Pick 2 to 4. They show on Home in the order you pick them.", and
the toast "Okay, not today". The question step says appointments are kept "with your appointments" — the existing
on-device `appts` key. Removed from Home: the "N of 14 days" badge and its streak line, the "N of 3" first-insight
countdown, the day score in today's line, the 0–100 patterns chart (still in Patterns until R6), "Average day score" in
Month vs last month (now a sentence in words) and "Day score a → b" in What I'm trying (now words).

## Calm R4 (Body: the fast log, calendar, cycles, PCOS signals) — three new record keys (all in backups), four new sentences, nothing new leaves the device

No request, dependency, font or external asset was added. The new loggers write only to the on-device record; nothing
they hold is read by weekly counts (`contribute()` still gets `{ sym, sleepQ, flow }` from the check-in only), Ask, the
AI, the doctor email, the PDF or any network path. `src/lib/bodylog.js` is pure (no storage, network or React import).

**New record key `bodyLog`** ({ [YYYY-MM-DD]: { sleepH?, move?, pcos?, weight? } }): hours slept, movement sessions,
the PCOS module's day chips and an optional weight. Class: health log. In RECORD (shared with other open tabs), **in
encrypted backups**, restored literally (a backup without it clears it here, so "It replaces your record here." stays
true), erased by Delete everything. RULES.bodyLog flags anything cleanBodyLog would change.

**New record key `labs`** ([{ id, kind, value, unit, date }]): fasting glucose, HbA1c and waist measures she types from
her own results, each with its unit and date. Class: health log. In RECORD, **in encrypted backups**, restored literally,
erased by Delete everything. Never interpreted, never sent.

**New record key `bodyPrefs`** ({ weightOn, weightUnit, glucoseUnit, hba1cUnit, waistUnit }): her units and whether
weight is in her log. Class: record (a setting, no health data). In RECORD, **in encrypted backups**, restored
literally. The default units come from the device's language setting (`navigator.language`), read on the device only.

The existing `meds` / `medLog` keys (her list, taken by day) now also have a one-tap Meds sheet and the Meds row on Body;
their class and backup handling are unchanged.

**Sentences (new, each literally true in every build configuration):**
- PCOS signals sheet: "Cyra keeps these on this device and does not interpret them." — the values live only in `labs`
  on the device (and in a backup file she makes, which is encrypted with her passphrase); no code path sends or
  evaluates them.
- Weight sheet (the R1 module copy, first shown now): "Optional. Only you see it; it is never on Home and never charted
  unless you choose." — weight is drawn only in the Weight row and sheet on Body; no chart, Home tile, PDF or report reads
  it; it leaves the device only inside her own encrypted backup file.
- Toasts: "Weight saved on this device", "Added on this device" (a lab value) — both writes go to the on-device record.
- Meds sheet: "Cyra never recommends doses or changes; those stay with you and your clinician." (the sentence already in
  What I'm trying, shortened; not a privacy claim.)
No privacy sentence was moved or removed. The Calendar's "Your cycles" disclosure became a link to Body → Cycles; its
"no prediction" lines now say "in Body → Cycles" instead of "under “Your cycles” below".
- Reworded: the "+" log sheet hint "One tap opens the right place. Nothing is saved until you save it there." (Calm R2)
  is now "One tap opens the right place. Movement, meds and the other quick loggers save as you tap; the check-in saves
  with its button." — the new sheets write on tap (to this device only), so the old sentence would no longer be true.

## Calm R5 (Mind: check-in, practices with their evidence, journey) — three new record keys (in backups), one device-only key, new sentences, nothing new leaves the device

No request, dependency, font or external asset was added. `src/lib/mind.js` is pure (no storage, network or React
import). The mood check-in, the practice log and favourites are read only by the Mind screens, Home's Mood tile / Mind
rail and Body's Mood row; nothing reads them for weekly counts (`contribute()` is unchanged), Ask, the AI, the doctor
email, the PDF or any network path. Ask moved inside Mind → Journey as an embedded section with every control and
sentence unchanged ("Questions are answered on this device from Cyra's written library and aren't sent anywhere." /
the AI disclosure and "Exactly what's sent" are the same components, shown in the same conditions).

**New record key `moodLog`** ({ [YYYY-MM-DD]: { mood?: 1–5, tags?, energy?: 1–3, fog?: 1–3 } }): the Mind check-in.
Class: health log. In RECORD, **in encrypted backups**, restored literally (a backup without it clears it here), erased by
Delete everything. RULES.moodLog flags anything cleanMoodLog would change.

**New record key `practiceLog`** ([{ id, p, day, sec, done, helped? }], at most 400): practices she ran and her "Which one
helped?" answer. Class: health log. In RECORD, **in encrypted backups**, restored literally, erased by Delete everything.

**New record key `practiceFavs`** (practice ids): her favourite practices. Class: record (a setting). In RECORD, **in
encrypted backups**, restored literally.

**New device-only key `practiceHaptics`** (boolean): whether this phone vibrates gently at each change of a practice.
DEVICE_ONLY and NOT_IN_BACKUP (deleted before encryption; a restore keeps this device's value). The switch is shown only
in a phone build that can vibrate (Capacitor's Haptics plugin if a native build bundles it, else the web view's
`navigator.vibrate`); the call goes to the phone's own vibration motor, never to a network.

**Dev flag `proDev`** (VITE_FEATURES, calm R5): a build-time QA unlock; `lib/plan.js planFor()` returns DEV_PRO_PLAN so
the Pro practices open. Default off; harness builds ("all") have it on. It buys nothing, stores nothing and sends
nothing; the Pro sheet then says "This is a test build: Pro's parts are unlocked here for checking. Nothing is bought."

**Sentences (new, each literally true in every build configuration):**
- Mind → Today hint: "One tap is enough. It saves as you go and stays on this device." — every tap writes `moodLog` in the
  on-device record only.
- Toast: "Check-in saved on this device" (first tap of a day).
- "Which one helped?" card and the practice sheet: "Cyra suggests what helps you more often. Your answers stay on this
  device." / "Your answer stays on this device. Cyra suggests what helps you more often." — `helped` is stored in
  `practiceLog` and read only by `nextPractice()` on the device.
- Journey → Journal: "Nothing written yet. Your journal stays on this device." — the same `journal` key as Home's Journal
  (record, in encrypted backups, never sent).
- Journey → Connection card: "How connected you feel, not just sex. Private, on this device." / "Last logged <date>.
  Private, on this device." — `connLog` is unchanged and never sent.
- Pro sheet: "Pro is coming to the app stores. There's nothing to buy in this version." (no purchase code exists) and,
  under proDev only, the test-build sentence above. Its line "A weekly write-up and chat, only if you turn them on: each
  shows exactly what it would send before anything is sent." describes R8 features that are not in this build (no code
  path sends a summary yet); it is a description of Pro, not a claim about this build, and R8 must make it literally
  true before Pro is sold.
- Toasts: "Added to your favourites", "Removed from your favourites", "Saved to your journal" / "Added to today's
  journal" (the existing Home journal toasts).
No privacy sentence was moved or removed except Ask, which moved as a whole (above).

## Calm R6 (Patterns: timeline, rings, pattern cards, weekly review, Share) — one new record key (in backups), new sentences, nothing new leaves the device

No request, dependency, font or external asset was added. `src/lib/patterns.js` and `src/lib/experiments.js` are pure (no
storage, network or React import). Everything on Patterns is worked out on render from the on-device record and is not
saved, except her experiment choices (below). `insights.js patternFindings()` gained a `links` field (every candidate it
checked) read only by the Patterns cards. Nothing here is read by weekly counts (`contribute()` is unchanged), Ask, the
AI, the doctor email or the PDF; the L9 PDF content is unchanged.

**New record key `experiments`** ({ active: { id, start, done: [days] } | null, skip: Sunday | null, past: [{ id, start,
days, target }] ≤ 26 }): the weekly review's optional experiment. Class: health log (which days she did a small habit). In
RECORD, **in encrypted backups**, restored literally (a backup without it clears it here), erased by Delete everything.
RULES.experiments flags anything cleanExperiments would change.

**Sentences (new, each literally true in every build configuration):**
- Share sheet: "Made on this device. Nothing is sent until you choose where it goes." — the PDF is built on the device
  (lib/visitReport.js) and leaves it only through her own download / share sheet; the Report's email and print buttons
  open her own mail app or print dialog. No Patterns code path sends anything.
- "How Cyra finds these" keeps its L8 sentence unchanged: "Worked out on this device whenever Cyra shows them. Cyra
  doesn't save them or send them anywhere; they leave this device only in a report you choose to share." (moved from a
  plain card into the same Details at the end of the page).
- Pattern cards and sheet: "Associations to raise with your clinician, not a diagnosis or medical advice." (the module
  framing line, not a privacy sentence) and "A link in your log is not proof that one thing causes the other."
- Toasts: "Experiment started. Tick the days you do it on Home.", "Skipped for this week", "Ticked for today",
  "Unticked for today".
No privacy sentence was removed. The L8 summary card ("This week / This month") is no longer on Patterns (its numbers
were day scores); `periodSummary` still feeds Home's monthly recap and the PDF unchanged.

## Calm R7 (You: privacy dashboard, modules, plan, settings on one page) — no new record key, no new request, nothing new leaves the device

No request, dependency, font or external asset was added, and no persisted key (`modules`, `askAI`, `appearance`, the lock
and every other key keep their class: record and in backups, or DEVICE_ONLY, exactly as before). The You tab now shows the
controls the Settings sheet always had (`components/settingsParts.jsx`), so the sheet's markup is byte-identical (checked
against the R6 build) and is simply not drawn while the You tab is open.

**Moved, unchanged word for word (now inline on You, still in the sheet on the other tabs):** every sentence of Privacy &
your data (where the record lives, "What can leave this device" and each flow row and Details, Encrypted backup, Restore,
Delete everything and its confirms, the app lock), Check-in rhythm / nudge / style, Reminders and "Exactly what's kept",
Anonymous weekly counts and "Exactly what's sent", Appearance, About you, Install. The section label "Privacy & your data" is
visually hidden on You (the card's own title says what it is); it keeps its id. The Ask AI consent checkbox and its
disclosure ("When this is on and the library can't answer, your typed words go through Cyra's server to Anthropic…") now
also appear on You → Cyra's AI, the same `askAI` choice (device-only, never in a backup), only in a build whose AI is
available; a build without it says "Questions are answered on this device from Cyra's written library and aren't sent
anywhere." (Ask's existing sentence).

**New sentences, each literally true in every build configuration:**
- Privacy card: title "You decide what leaves this device"; "Your log is yours. Below is everything Cyra can send, and the
  tools to back it up, lock it and delete it." Every send is a row below it that is Off until she turns it on, or a file she
  makes herself.
- Modules, "What it adds": PCOS "Adds a PCOS signals log, a count of cycles longer than 35 days and pattern questions about
  sleep, cravings, movement and cycle length. It does not diagnose PCOS." / POTS "Adds a guided standing test, drinks and
  salt, symptoms, medicines, an exercise plan and a clinician report, opened from Home." / Fertility signs "Adds cervical
  mucus, ovulation tests and basal temperature to your log, marked on your Calendar." All three describe features that exist
  in this build; the fertility row keeps its privacy line ("Kept on this device. Never part of weekly counts or sent to
  Cyra's AI." from `fertPrivacyLine`, which follows the build's flags). The card footer is R2's: "Associations to raise with
  your clinician, not a diagnosis or medical advice. Your module switches stay on this device, and go into an encrypted
  backup only if you save one." (`modules` is a record key, in backups.)
- Plan: "Cyra Free" / "Everything you need to log, follow your cycle and bring a clear summary to an appointment is free. Pro
  adds more depth for anyone who wants it." / "Free stays free: logging, the calendar, cycles, your weekly review, a core set
  of practices and the basic doctor-ready PDF." (R5's line) / "There's nothing to buy in this version." (no purchase code
  exists) / under proDev "This is a test build: Pro's parts are unlocked here for checking. Nothing is bought." The Pro sheet
  is unchanged and opens only when she taps "See what Pro adds".
- Account: "No account. Your log lives on this device." (with a name: "…, and your name stays with it.") and "Cyra keeps no
  account or profile of you. Your name and email, if you gave them, stay on this device and go into an encrypted backup only if
  you save one." Consistent with the Device step's existing "Cyra keeps no account or profile of you" panel and with this audit's
  account-information entry (no server account; email stays on the device and in backups she saves).
- AI card: "Off until you turn it on. It is the same choice as on Ask Cyra in Mind → Journey." (askAI defaults to false and is
  one state.)
- About & legal: "Cyra is not a medical device. It shows patterns from what you log and plain-language information. It does
  not diagnose, treat or replace your clinician." / where the build has no Terms or Privacy Policy address: "Cyra's Terms and
  Privacy Policy aren't published yet; a later version will link them here." / "Free to use" and the build stamp (the splash
  now reads the same `BUILD_STAMP` constant). The legal drafts in docs/legal still need attorney review before publishing.
- "N days logged" on the stage card: counted on the device from the record, shown only on the screen.
- Toasts: "PCOS module on", "PCOS module off. What you logged is kept" (R2's, unchanged), and POTS's existing "POTS tools on…"
  and "POTS tools hidden…" family.
No privacy sentence was removed or weakened. The Settings sheet's POTS row still exists (one switch per screen); the You page
renders the same component as a module row.


## Calm R8 (Pro, Cyra's weekly write-up and chat) — the one opt-in, previewed AI summary; three device-only keys

**The rule change, owner-approved (plan §7).** CLAUDE.md hard rule 1 now reads "Health data never goes to a server, except
the opt-in, previewed AI summary." Nothing else was relaxed: the record, notes, journal, fertility signs, POTS log, weight,
wearable readings and registration answers still never leave the device except as files she makes herself. The splash
sentence "Your health log lives on your device. Nothing about your health leaves it unless you turn on a feature that tells
you exactly what it sends." stays literally true: both features are off until she turns them on, and each shows exactly what
it sends before every send.

**When anything is sent.** Only when all of these hold: the build has the `ai` flag and a server (`VITE_API_BASE`); the plan
includes the feature (`can("aiPatternReports")` for the write-up, `can("aiChat")` for the chat; Pro only from a store
purchase, which this version cannot make, or the `proDev` QA flag, off in shipping builds); her switch in You → Cyra's AI is
on (both off by default, `aiPrefs`); and she tapped **Send** in "What Cyra will send", which opens before every send and
shows the request body in plain words and exactly as sent. Cancel sends nothing. Turning a switch on sends nothing. Before
the first send of a session, the open card asks `GET /api/ai/status` (no body, nothing about her; like any request it carries
the device's internet address and app or browser type) so it can say "AI isn't set up on this server yet". A red-flag chat
question is answered on the device with the emergency line and never sent.

**Measured** (calm/r8/ai-e2e.mjs and lf/l4/flags-e2e.mjs, fake backend logging every request): a Pro build with both switches
off made zero requests from the splash through every tab; turning a switch on made none; the write-up card made one GET
/api/ai/status; Send made exactly one POST whose raw body equals the previewed JSON byte for byte (compacted); Cancel made
none; a second chat message opened the sheet again; a red-flag question, the offline state and a server without a key made
no POST. The default build (no Pro) and a no-server build made zero requests and show no switch.

**The payload, field by field** (`src/lib/aiSummary.js` `buildSummary`; `checkSummary` must pass before it is shown or sent:
every key on an allowlist, every text value from Cyra's fixed lists, every number finite and 0–1000, nothing date-, email-
or ZIP-shaped).
- `POST /api/ai/weekly` body: `{ summary }`.
- `POST /api/ai/chat` body: `{ summary, question, history }` — `question`: what she typed, trimmed, at most 500 characters
  (free text: it carries whatever she types, as Ask's does); `history`: her last at most 6 chat messages from this device as
  `{ role: "user" | "assistant", text }` (at most 1200 characters each; no time stamps; a question answered on the device and
  emergency replies are left out).
- `summary.kind` "cyra-summary", `summary.version` 1 — fixed.
- `summary.lifeStage` — one of My Cycle, Trying to conceive, Pregnancy, Perimenopause, Menopause.
- `summary.weeks` — 8 (the window, in weeks; no date).
- `summary.daysLogged` — how many days in those 8 weeks have a check-in.
- `summary.cycles.lengthsInDays` — up to 6 recent finished cycle lengths, whole days (every counted cycle, D5); `cycles.currentCycleDay`
  — today's cycle day or null; `cycles.longerThan35Days` — a count, only with the PCOS module on. Not in pregnancy or menopause.
- `summary.daysLoggedByCycleDay.{cd1to5, cd6to12, cd13to19, cd20to28, cd29plus}` — check-in days per cycle-day bucket.
- `summary.symptoms[]` — at most 8: `name` (the library label, e.g. "Cramps"; an id no library names is dropped), `days`,
  `moderateOrStrongDays`, `byCycleDay.{bucket}` (days per bucket, when there are cycles).
- `summary.sleep.{nightsWithHours, averageHours, roughNights}` — from the hours she logged and the check-in's "Last night".
- `summary.movement.{sessionsPerWeek, minutesPerWeek}` — averages over the 8 weeks (no activity names).
- `summary.mood.{checkIns, days.{veryLow, low, okay, good, veryGood}, lowEnergyDays, foggyDays, feelings[] {name, days}}` —
  counts; feelings are the fixed tags (top 5).
- `summary.pcosSignals[] {name, days}` — PCOS chips by label, only with the PCOS module on.
- `summary.labs[] {name, value, unit}` — only when she ticks "Include lab values": the latest fasting glucose, HbA1c and waist
  values, rounded (mg/dL, mmol/mol, cm, in to whole numbers; mmol/L and % to one decimal), never their dates.
- `summary.experiment {name, daysDone, target, status}` — the running or last finished starter experiment (fixed title).
- `summary.meals.{daysWithNotes, daysWith.{balanced, mostlyCarbsOrSweet, proteinForward, skipped, ateLate}, energyAfter.{steady,
  dipped, crashed}}` — added with Meal notes (2026-10-30): numbers only, only while Meal notes is on, never in pregnancy; never a
  meal (breakfast, lunch…), a food, a time or a date. See "Meal notes" below. **Removed 2026-12-23: the summary has no
  `meals` field and the server refuses one (`SUMMARY_TOP`).**
**Never in it** (adversarial unit tests in src/lib/aiSummary.test.mjs and the e2e put each of these into the record): any
date or weekday, the day note, the journal, Connect, appointments, medicine names, any other text she typed, her name,
email, ZIP, age band, due date or any registration answer, lab dates, weight, cervical mucus / ovulation tests / basal
temperature (D6), the POTS log, wearable readings, the account. The builder is never given `acct` or `regAnswers`.

**Cyra's server** (`backend/src/modules/ai`): forwards the body to Anthropic with the key from its own environment
(`ANTHROPIC_API_KEY`; the app holds no key), keeps nothing, and logs only an error's kind (smoke-tested: none of a summary,
question or malformed body appears in its output). It re-checks the summary and refuses anything else (400), caps bodies
(413), rate-limits per address (in memory, salted hash), and answers a red-flag question itself without forwarding it.
Without a key it answers 503 and the app says "AI isn't set up on this server yet, so nothing was sent to Anthropic."
Anthropic keeps requests for a limited time under its own terms (the same sentence as Ask's).

**New record keys.** `aiPrefs` `{ weekly, chat, labs }` — DEVICE_ONLY (a consent given on this device, like `askAI`: in the
backup file, never applied by a restore). `aiChat` and `aiWeekly` — DEVICE_ONLY and NOT_IN_BACKUP: the chat and the last
write-up stay on this device, are cleared by turning the feature off or by "Clear chat", and go with Delete everything.

**Privacy dashboard.** Two new rows, shown only where the build, server and plan offer them (state "na" otherwise, so the
intro "Nothing about your health leaves this device unless a row below says On…" stays true in every configuration):
"Cyra's weekly write-up" — "When you ask for one: a summary of your last 8 weeks (counts, averages and cycle lengths; no
dates, notes or anything that names you). You see exactly what will be sent first. It goes through Cyra's server to
Anthropic, which keeps it for a limited time." and "Chat about your log" — "Each message you send: your question, your last
few chat messages and the same summary. You see exactly what will be sent first. It goes through Cyra's server to
Anthropic, which keeps it for a limited time." Details: the summary-fields sentence, "It never holds a date, a note, your
journal, anything you typed elsewhere, your name, email, ZIP or age band, fertility signs, weight, your POTS log or wearable
readings. Cyra's server keeps none of it." and "Turn it on or off in You → Cyra's AI. Turning it off clears what it kept on
this device." The "Ask Cyra's AI" row ("Only a question you type…") still describes Ask alone, which still sends only `{question}`.

**New sentences (lib/aiFeatures.js AI_COPY, ProSheet, about.js, purchase.js), each true in every configuration:**
- You → Cyra's AI (Pro, ai flag, server): "Weekly write-up" / "A short write-up of your last 8 weeks, on Patterns" / "When you
  ask for one, Cyra sends a summary of your last 8 weeks: counts, averages and cycle lengths, with no dates, notes or anything
  that names you. It goes through Cyra's server to Anthropic, maker of the Claude AI, which keeps it for a limited time. You
  see exactly what will be sent first, every time." · "Chat about your log" / "Questions about your own patterns, in Mind →
  Journey" / "Each message sends your question, your last few chat messages and the same summary, the same way. You see
  exactly what will be sent first, every time. Your chat history stays on this device." · "Include lab values" / "Adds the
  latest fasting glucose, HbA1c and waist values you typed, rounded and without their dates." · "Both are off until you turn
  them on. Cyra's server passes a request on and keeps nothing. Turning one off clears what it kept on this device." ·
  Details "Exactly what the summary holds" (the two dashboard sentences). Without Pro: "Pro adds a weekly write-up and a
  chat about your own log, written by Cyra's AI from a summary you see before it's sent. Both stay off until you turn them
  on." Without the ai flag or a server none of this renders (the card keeps "Questions are answered on this device…").
- "What Cyra will send": "Exactly the text below goes through Cyra's server to Anthropic, maker of the Claude AI, which keeps
  it for a limited time. Cyra's server keeps nothing. Nothing else from your log is sent." (the sheet is the body: the JSON
  shown is `JSON.stringify(body, null, 2)` of the object posted; the request carries, like any request, the device's
  internet address and app or browser type, already stated under "Other connections Cyra makes").
- Cards: "A short write-up of what stands out in your last 8 weeks, from a summary you see before it's sent." · "Ask about
  your own patterns. Each message shows you exactly what it sends first." · "Sent: your summary" · "Sent: your question +
  your summary" · "Written by Cyra's AI (Claude, made by Anthropic) from your summary." · "Associations to raise with your
  clinician, not a diagnosis or medical advice." · "Kept on this device only." · "AI isn't set up on this server yet, so
  nothing was sent to Anthropic." · "You're offline. This needs a connection; nothing was sent." · "Too many requests in a
  minute. Nothing went to Anthropic; try again shortly." (429 is answered before forwarding) · "No answer came back from
  Cyra's AI. Nothing is kept on Cyra's server; try again later." · the on-device emergency answer ending "Nothing was sent."
- Toasts: "Weekly write-up on. Nothing is sent until you tap Send." / "Chat on. Nothing is sent until you tap Send." /
  "Weekly write-up off. The write-up on this device was cleared." / "Chat off. Its messages on this device were cleared." /
  "Chat cleared from this device" / "Lab values will be included in what you preview" / "Lab values left out".
- Plan and purchases: "Restore purchases" → "There's nothing to restore: Pro isn't sold in this version. Nothing was checked
  or sent." (web) / "Restoring purchases needs the app store, which isn't connected in this build. Nothing was checked or
  sent." (phone); under the card "Pro will be sold in the iPhone and Android apps. There's nothing to buy on the web." / "The
  app store isn't connected in this build, so Pro can't be bought or restored here yet." "There's nothing to buy in this
  version." stays (still true). No price anywhere.
- Pro sheet: "What Pro adds" now lists only the full practices library and, where the build has Cyra's AI and a server, "A
  weekly write-up and chat about your log, only if you turn them on" / "Written by Cyra's AI from a summary of your log with
  no dates, notes or anything that names you. Each shows exactly what it would send before anything is sent." Removed
  because they were not true of the build: "Every pattern" (patterns stay free), "Your own experiments" and "Medicine and
  supplement reminders"; the latter two and "A richer PDF with trends and the write-up" are listed under "Planned for Pro,
  not in this version yet". The free line became "Free stays free: logging, the calendar, cycles, every pattern Cyra finds,
  your weekly review, a core set of practices and the basic doctor-ready PDF."

**Re-checked, unchanged and still literally true in both flag configurations** (default `ai,webReminders` without Pro, and
`all` with proDev): the splash promise; the registration "What Cyra's server sees" bullets ("Cyra's servers keep no account
and no profile of you… no age, health history or check-ins" — the server keeps nothing); the consent card details ("A feature
that sends something: Cyra's AI. It tells you what it sends before you turn it on."; in `all`, the list); the Delete
everything lines ("Questions already sent to Cyra's AI stay with Anthropic for a limited time under its own terms" — true, and
a summary sent stays the same way, which the AI rows and sheet say); `fertPrivacyLine` ("Never sent to Cyra's AI": fertility
signs are not in the summary); `potsNeverSent` ("none of it is sent to Cyra's server or Cyra's AI": the POTS log is not in the
summary); the journal's "Your journal stays on this device."; Connection's "Private, on this device."; Ask's sentences
(Ask still sends only `{question}`). The PCOS lab sentence "Cyra keeps them on this device and does not interpret them." stays
true: lab values leave only when she ticks "Include lab values", and the system prompt forbids interpreting a lab value.


## Calm R9 (guest → optional account: an encrypted backup on Cyra's server) — one device-only key, no change in the default build

**Default production build: nothing changes.** The account exists only where the build has the `cloudBackup` flag AND a
server (`ACCOUNTS_HERE`, `src/lib/cloudBackup.js`). The shipping build (`VITE_FEATURES` unset, no `VITE_API_BASE` on Render)
has neither: You keeps R7's "No account needed" card word for word, the splash keeps "No account needed. There's no Cyra
account to make, and your name and email are optional.", every sentence below keeps its pre-R9 text, and no account
request can be made (`lf/l4/flags-e2e.mjs`: no account UI, zero requests). Production backend config
(`backend/config/app.json`) still does not list `backup` (`smoke:account` asserts it). Every builder that changed takes an
explicit `accounts` argument defaulting to false, so every pre-R9 pin (disclosures.test.mjs PRE) is unchanged.

**What Cyra's server stores per account (and nothing else):** a row `{ id, kind: "account", emailHash, tokenHash, version,
size, createdAt, updatedAt, expiresAt }` and the file `<dir>/<id>.bin`.
- `id`: 128 random bits made by the server, never sent to the app.
- `emailHash`: the app's SHA-256 of `"cyra-account-lookup/v1\n"` + her normalised email (`lib/account.js lookupFor`). The
  email itself never leaves the device. Like any unsalted hash of an email, someone who already knows her email could
  check whether it has an account by hashing it; the API itself never says (below).
- `tokenHash`: SHA-256 of the write token. The token is made on the device: PBKDF2-SHA256 (600,000 rounds, salted with a
  hash of the email) of the passphrase, then HMAC-SHA256 of a fixed label. It is not the backup key and can't open the
  backup; guessing the passphrase from it costs the same 600,000 rounds per guess as attacking the backup itself.
- the bytes: the `cyra-backup` envelope, AES-256-GCM under a key PBKDF2 derives from her passphrase and the envelope's own
  random salt (`lib/backup.js backupKey / encryptWithKey`), exactly the format of a backup file. The plaintext is
  `backupCopy(snapshot())`, the same as a backup file: no ZIP, no age band, no push addresses, no device preferences, no AI
  chat or write-up, and no `cloudAccount` (record.test.mjs, account-e2e).
- `version`, `size` and three times (created, last written, expiry = 365 days after the last write, `accountTtlDays`).
Never the email, the passphrase, the plaintext or the key (`smoke:account` greps the disk and the logs for the email, the
passphrase, the token, the lookup, a note marker and the ciphertext; calm/r9/account-e2e does the same against the real
development server). The module logs nothing about a request beyond what L4 recorded. Wrong-passphrase back-off: at most
10 refused tries per email hash in 15 minutes, held **in memory only**, keyed by the email hash (never an address).
**No enumeration:** one email with another passphrase is another account, so a wrong passphrase and an unknown email
answer the same 404. **No mail provider, no magic link, no new secret:** the account is email + passphrase only, and the
app never sends the email anywhere, so Cyra cannot email her.

**What this device keeps:** new record key `cloudAccount` `{ rev, acct }` — DEVICE_ONLY and NOT_IN_BACKUP (never in a
backup file and never in the account backup; a restore keeps this device's value; other tabs take the highest `rev`). `acct`
is null for a guest, otherwise her email (shown as "Signed in as …"), the email hash and write token, the backup key and its
salt (so this device can back up after each change without asking for the passphrase), the server version it last wrote or
restored, when, and an 8-digit checksum of that content. **Never the passphrase.** Sign out sets `acct` to null; Delete
everything removes the record with it. The lock (L10) still doesn't encrypt what's stored, so anyone who can open this
device's record can also use this key; they could already read the record itself.

**When anything is sent:** only after she submits Create (one `PUT`), Sign in (one `GET`), taps Back up now, a choice,
or Delete account (`DELETE`); and while she is signed in, an automatic `PUT` 8 seconds after a saved change to what a
backup holds (none for a device-only change) and once at launch (only `GET …/meta` when nothing changed since the last
back-up). Sign out sends nothing. Every request carries only `x-cyra-account` (the email hash), `authorization: Bearer
<write token>`, `x-cyra-base` (on a PUT) and the encrypted bytes, plus what any request shows (address, app or browser type).

**Sentences that changed, only in a build that offers the account (each literally true there):**
1. Splash, promise 2 (`splashAccountLine`): "No account needed. An account is optional and only keeps an encrypted backup,
   and your name and email are optional too." (Guest is the default; nothing asks her to sign in.)
2. Registration "What Cyra's server sees", third bullet (`serverSees(f, server, accounts)`): "Cyra's servers keep no
   profile of you in either mode: no age, health history or check-ins. If you later make the optional account, they keep
   only your encrypted backup, which they can't read, and a one-way hash of your email." (replaces "keep no account and no
   profile").
3. Consent card, backup fact (`consentBackupFact`): the L4 sentence about the file, unchanged, plus "The optional account
   keeps the same kind of encrypted backup on Cyra's server; Cyra can't read it or recover that passphrase either."
4. Privacy & your data, storage line (`storeCopyLine`): "Cyra's servers keep no readable copy: only your encrypted account
   backup, if you make one." (replaces "Cyra's servers don't keep a copy.").
5. Delete everything (`wipeConfirm(f, native, accounts)`): "… Cyra's servers keep no readable copy of your log. An
   encrypted account backup, if you made one, stays on Cyra's server until you delete the account or it expires; otherwise
   your log can't be recovered unless you saved a backup." (Delete everything does not delete the account's backup: that
   is You → Account → Delete account. It is said here so "goes for good" isn't read as covering it.)
6. Start over on the phone (`startOverText(f, accounts)`): "Cyra keeps no readable copy of your record on its servers, so
   the only way back is an encrypted backup you saved or your account's encrypted backup — you can restore a saved one on
   the next screen."
7. POTS Today footers (`potsTodayFoot`, `potsTodayFootUnsaved` ×2) and "Exactly what's kept" (`potsNeverSent`): the
   existing sentence plus ", except locked inside your encrypted account backup, if you make one". The POTS log is part of
   the record, so it is inside the account backup, encrypted.
8. Lock screen, Forgot PIN (`LOCK_COPY.forgotBodyAccount`): "There's no back door, and your account can't reset it either.
   …" (replaces "There's no account and no back door.").
9. Privacy dashboard: the "Cloud backup" row now appears (flag + server + Pro), Off for a guest, On while signed in, line
   "While you're signed in to your account: your log, encrypted on this device first, after each change. Cyra's server
   can't read it and never gets your email or passphrase."; Details: what the server keeps (as above), "A lost passphrase
   can't be recovered, and nobody can open the backup without it.", where to manage it. "Other connections" now counts
   cloudBackup as a server flow (the "Any request to Cyra's server shows your device's internet address…" line).
10. You → Account footer (`ACCOUNT_LINES.moreAccount`): "Cyra keeps no profile of you. Your name and email, if you gave
    them, stay on this device and go into an encrypted backup only if you save one or make an account; your account itself
    never holds your email, only a one-way hash of it."

**New sentences (lib/account.js ACCOUNT_COPY, ProSheet PRO_CLOUD), all true in the builds that show them:** the guest
lines ("You're using Cyra as a guest. Your log lives on this device.", "An account is optional. It keeps an encrypted copy of
your log on Cyra's server, so you can bring it back on a new phone or browser. Cyra can't read it.", "An encrypted backup to
Cyra's server comes with Pro."); the create sheet ("Your account is your email and a passphrase only you know. Both are
turned into keys on this device; Cyra's server never sees either." — the server sees only derived keys; the four "What
Cyra's server keeps" items above; "If you lose your passphrase, nobody can recover it or your backup — not Cyra, and not
you. Write it down somewhere safe."; "While you're signed in, this device keeps a key made from your passphrase (not the
passphrase) so it can back up after each change. Signing out removes it."); the signed-in card ("Cyra backs up a few
seconds after each change while you're signed in, encrypted on this device first.", statuses, the delete confirm "Your
encrypted backup is deleted from Cyra's server now. Your log stays on this device."); the choices ("The backup is newer",
"This device already has a log", "Replaces this device's log with the backup." / "Replaces the backup with this device's
log."); errors ("No backup matches that email and passphrase. Check both — a lost passphrase can't be recovered.", offline /
busy / full / gone); toasts (created, backed up, restored, signed in, "Signed out. Your log stays on this device, and your
encrypted backup stays on Cyra's server.", "Account deleted. Your log is still on this device."); the Pro sheet line "An
encrypted backup to Cyra's server, if you make an account — Bring your log back on a new phone or browser with your email
and passphrase. It's encrypted on your device first; Cyra can't read it."

**L4's four sentences (the ones to rewrite when cloud backup became reachable):** (1) "Encrypted on this device with your
passphrase before it becomes a file. Cyra's servers never receive the file or the passphrase. …" — kept: it describes the
file backup, which still never reaches a server, and the account uses a different upload. (2) the consent fact — kept and
extended (item 3). (3) "Cyra's servers don't keep a copy." — rewritten (item 4). (4) the Delete everything confirm —
rewritten (item 5). L4's proposed `cloudBackupRef` recovery code is replaced by email + passphrase, so no code is shown and
the device key is `cloudAccount`.

**Sentences reviewed and left as they are in accounts builds:** "… stays on this device" / "Your journal stays on this
device" / "Kept on this device" and the like say where the data lives and remains; since L3 they have coexisted with
encrypted backups she chooses to make (a file that may go to Drive or iCloud), and the account is one more encrypted backup
she chooses to make, so they stay true in the same sense. Sentences that say something goes into an encrypted backup "only
if you save one" (modules, About you, onboarding answers) stay true: making an account is saving an encrypted backup.
"Cyra never saves this passphrase, on this device or on its servers" (backup file details) stays true: the account keeps a
derived key, never a passphrase. The splash's first promise ("Nothing about your health leaves it unless you turn on a
feature that tells you exactly what it sends") stays true: the create sheet lists what the server keeps before anything is
sent. Files ("Cyra's servers don't receive them") and the AI summary's "never holds … your POTS log" stay true.

**Store disclosures (owner action before an accounts build ships):** the App Store / Play data-safety answers must add the
end-to-end-encrypted backup and the email hash (an identifier) for builds with `cloudBackup`; the default build's answers
are unchanged. **Before production:** a persistent disk for `DATA_DIR`, and a server-side check of the Pro purchase (today
the entitlement is checked only in the app; no store is connected).

## Calm R10 (language support, the You page compacted, a last calm pass) — one device preference, no new request, nothing new leaves the device

No request, dependency, font or external asset was added. New persisted key `uiLocale` (null = follow this device's
language, or a catalogue code): a device preference like `appearance` (DEVICE_PREFS: in RECORD for this browser's tabs,
NOT_IN_BACKUP, a restore keeps this device's value). It is never sent anywhere. Only English ships, so the You → Language
card that would set it is not shown (lib/i18n.js `pickerShown()` is false with one catalogue).

**Where the words live now.** Every user-visible string of the five tabs, the log sheet, onboarding, the practices and
the AI sheets moved behind `t()` (src/lib/i18n.js) with its exact English text in src/locales/en-ui.js (screen strings)
or flattened from its data module in src/locales/en.js (tab and log names, onboarding steps, practices, mood words,
`AI_COPY`). The text on screen is byte-for-byte what it was; the disclosure builders (lib/disclosures.js,
privacyFlows.js, account.js, lock.js, about.js) are unchanged and still called directly. The automated suites read the
rendered text, so they check the same sentences as before.

**Moved on the You page only (word for word; the Settings sheet keeps its full layout and is unchanged).** Each moved
sentence sits behind a Details that stays in the page while closed (Details.jsx renders the panel `hidden`):
- Privacy card → "How this works": "Your log is yours. Below is everything Cyra can send, and the tools to back it up,
  lock it and delete it."; the storage sentence ("Your check-ins, notes and history are stored …") with the store copy
  line (including the account exception where the build has accounts); the offline-copy sentence; the whole "What can
  leave this device" list with every row, state, note and Details. The backup / restore / delete buttons and their
  panels stay visible, unchanged.
- App lock: the honest note (`LOCK_COPY.noteWeb` / `notePhone`: what the lock does and that it is not encryption)
  moved into the lock's own "Details", first.
- Modules → "What each one adds": each module's "what it adds" line (p#mod-<id>-adds, still the switch's
  description), the fertility-signs privacy line, and "{MODULE_FRAMING} Your module switches stay on this device, and go
  into an encrypted backup only if you save one." The switches stay visible.
- Plan → "How this works": the free-keeps line, "There's nothing to buy in this version." (or the test-build note) and
  the store line.
- Check-ins → "Rhythm, time and style": the rhythm, nudge and style controls; and, only where reminders can't work in
  this build, the Reminders row ("Reminders aren't available in this version of Cyra." / "This browser can't show
  reminders.") with "One reminder at most. Missed days are never scolded — your patterns work fine with gaps." Where
  reminders can work, the Reminders row, its "Exactly what's kept" and that sentence stay visible.
- Cyra's AI: "Off until you turn it on. It is the same choice as on Ask Cyra in Mind → Journey." moved into "Exactly
  what's sent"; `AI_COPY.offLine` moved into "Exactly what the summary holds". The consent checkbox, its disclosure
  (`AI_DISCLOSURE`, its aria-describedby) and the Pro switches with their lines stay visible.
- About you: "All optional, and you can change them anytime." stays visible; "They stay on this device and leave it
  only inside an encrypted backup you choose to save — and your age band and ZIP never go into one." moved into "Your
  answers", above the answers.
- Account (build without accounts): unchanged (both lines stay visible; the card is already short).
- Support & care: "Options for your stage, with the ones that fit what you've logged first. That matching runs on your
  device, and partners never see your data." stays visible; "Every label below is the honest state of the evidence,
  including when something is comfort rather than treatment.", the legend and every option moved into "See N options
  for your stage" (the best-fitting option first). The standalone Care page is unchanged.

**New sentences, each literally true in every build configuration:**
- Privacy facts (You only): "N days logged · last backup …" (the existing line); "Every feature that can send something
  is off right now." when no row of "What can leave this device" is On, else "Turned on now: <row names>. Each one says
  exactly what it sends." (computed from the same rows, settingsParts.jsx `privacyFacts`); "App lock is on." / "App lock
  is off. You can set a PIN below." (only where the lock exists, from the same lock state the lock row shows).
- Check-ins summary: "Rhythm: <rhythm> · nudge <time> · quick check-in, 3 taps." (the nudge part only where reminders
  can work and a rhythm schedules something). Words only, no claim about data.
- Language card (not shown in this build): "Cyra follows this device's language when it has it. Your choice stays on
  this device and isn't part of a backup." True: `uiLocale` is a device preference left out of backups.
- Tone, not privacy: the check-in meter says "Tap below — this fills in as you go" and "heavier / lighter" instead of a
  number out of 100; the calendar day pill shows the day's words without "· 73"; the connection card shows its word
  ("Steady connection today") instead of a 0–100 number and says "Cyra puts into words how connected today felt".

**Toasts.** While a bottom sheet is open the confirmation toast shows at the top of the screen, above the sheet, so it
never covers what it confirms (e.g. "Added on this device" after a PCOS lab value). Same sentences.


## Rebrand (Heard Health, 2026-10-30) — no new request, no new record key, nothing new leaves the device

The product is renamed from Cyra to **Heard Health** (home-screen label "Heard", slogan "I am Heard"). Every privacy
sentence in the app, the backend's user-visible text, the iOS Health usage description and the Android Health Connect
rationale changed by **name substitution only** ("Cyra" → "Heard Health", "Cyra's" → "Heard Health's"), with the
exceptions listed below. No sentence was dropped, merged or moved; no claim was weakened. The default build's requests
are unchanged (the favicon is a same-origin file in the offline shell; no font, image or script from anywhere else).

**Unchanged on purpose (existing logs keep working after the update):** the IndexedDB names ("cyra", "cyra-hold"), the
phone record files (NoCloud/cyra-state.json, cyra-hold.json, cyra-lock.json), every record and preference key, the
backup envelope's `format: "cyra-backup"` and the account key-derivation tags (`cyra-account-lookup/v1` and the
others: changing them would orphan every existing account backup), the `cyra-shell-*` cache prefix, the BroadcastChannel
and Web Lock names, feature-flag names, class names, routes, ids and `data-*` hooks, the app id / bundle id / package
`com.cyrahealth.app` and the `cyrahealth://` return scheme.

**Files she makes** are now named `heard-health-backup-<day>.json`, `heard-health-summary-<day>.pdf`,
`heard-health-report-<day>.pdf` and `heard-health-data-<day>.csv`. Restore reads the envelope, never the file name,
so a `cyra-backup-<day>.cyra.json` from a Cyra build restores as before (checked in the rebrand's restore test). The
phone's cache sweep removes leftovers with either prefix, so "deleted the next time the app opens" stays true for a
file an interrupted Cyra-build share left behind. Share-sheet titles and the PDF's metadata say "Heard Health".

**Sentences reworded beyond the name, and why:**
- The app lock's passkey is now created as "Heard Health lock" (relying-party name "Heard Health"). A passkey set up
  before the update keeps the name "Cyra lock" in her password manager, so the three sentences that name it say both.
- Removing the app in an Oura, Fitbit, Garmin or Whoop account: those services list the app under the name registered
  with them (the Oura OAuth client and the Terra developer account), which the build doesn't control. Until the owner
  renames those registrations, and for connections made before, the list may still say "Cyra", so each removal
  instruction now says "(it may be listed as Cyra)" (or "Cyra or Terra" where it already named Terra). The same
  applies to the two backend error messages.
- iPhone Health settings list the app by its home-screen label, so "Settings → Health → Data Access & Devices → Cyra"
  became "… → Heard", not "… → Heard Health". (Health Connect lists the Android app label, "Heard Health".)

- `backend/src/modules/integrations/index.js`
  - Before: Oura didn't confirm — remove Cyra under Oura's account settings, then try again
  - After: Oura didn't confirm — remove Heard Health (it may be listed as Cyra) under Oura's account settings, then try again
- `backend/src/modules/integrations/index.js`
  - Before: Terra didn't confirm the disconnect — try again, or remove Cyra (it may be listed as Terra) under connected apps in your device account
  - After: Terra didn't confirm the disconnect — try again, or remove Heard Health (it may be listed as Cyra or Terra) under connected apps in your device account
- `src/App.jsx`
  - Before: The Oura connection in the backup no longer works, so it was removed from this device. Tap Connect to reconnect; if Cyra still shows in your Oura account's connected apps, you can remove it there.
  - After: The Oura connection in the backup no longer works, so it was removed from this device. Tap Connect to reconnect; if Heard Health (or Cyra) still shows in your Oura account's connected apps, you can remove it there.
- `src/components/DataControls.jsx`
  - Before: This device doesn't hold what Cyra needs to ${names} itself — ${steps.map((k) => (k === "terra" ? "remove Cyra (it may be listed as Terra) under connected apps in that account" : "remove Cyra in your Oura account's connected apps")).join("; ")}.
  - After: This device doesn't hold what Heard Health needs to ${names} itself — ${steps.map((k) => (k === "terra" ? "remove Heard Health (it may be listed as Cyra or Terra) under connected apps in that account" : "remove Heard Health (it may be listed as Cyra) in your Oura account's connected apps")).join("; ")}.
- `src/components/DataControls.jsx`
  - Before: Cyra's server asked ${andList(wear.map((k) => WHO[k]))} to end the connection, but it didn't confirm. Try again, or remove Cyra in that account's connected apps.
  - After: Heard Health's server asked ${andList(wear.map((k) => WHO[k]))} to end the connection, but it didn't confirm. Try again, or remove Heard Health (it may be listed as Cyra) in that account's connected apps.
- `src/components/DataControls.jsx`
  - Before: Oura stays connected to Cyra until you remove Cyra in your Oura account's connected apps
  - After: Oura stays connected to Heard Health until you remove Heard Health (it may be listed as Cyra) in your Oura account's connected apps
- `src/components/DataControls.jsx`
  - Before: your Fitbit, Garmin or Whoop account stays connected until you remove Cyra (it may be listed as Terra) in that account's connected apps; until then Terra keeps sending that account's new readings to Cyra's server, where each day waits up to 7 days for a device that will never collect it and is then deleted
  - After: your Fitbit, Garmin or Whoop account stays connected until you remove Heard Health (it may be listed as Cyra or Terra) in that account's connected apps; until then Terra keeps sending that account's new readings to Heard Health's server, where each day waits up to 7 days for a device that will never collect it and is then deleted
- `src/lib/disclosures.js`
  - Before: Cyra can't end a wearable connection from this version. If you connected Oura, Fitbit, Garmin or Whoop to Cyra before, remove Cyra in that account's connected apps (Fitbit, Garmin and Whoop may list it as Terra).
  - After: Heard Health can't end a wearable connection from this version. If you connected Oura, Fitbit, Garmin or Whoop to Heard Health before, remove Heard Health in that account's connected apps (it may be listed as Cyra, and Fitbit, Garmin and Whoop may list it as Terra).
- `src/lib/lock.js`
  - Before: Your password manager lists it as "Cyra lock" for this website and may sync it to your other devices. It holds nothing about your health, and only this device's lock accepts it.
  - After: Your password manager lists it as "Heard Health lock" ("Cyra lock" if you set it up before the app was renamed) for this website and may sync it to your other devices. It holds nothing about your health, and only this device's lock accepts it.
- `src/lib/lock.js`
  - Before:  You can delete the "Cyra lock" passkey from your password manager.
  - After:  You can delete the "Heard Health lock" passkey ("Cyra lock" if you set it up before the app was renamed) from your password manager.
- `src/lib/lock.js`
  - Before: Fingerprint, face or screen lock is off. Your PIN still unlocks Cyra. You can delete the "Cyra lock" passkey from your password manager.
  - After: Fingerprint, face or screen lock is off. Your PIN still unlocks Heard Health. You can delete the "Heard Health lock" passkey ("Cyra lock" if you set it up before the app was renamed) from your password manager.
- `src/lib/wearables.js`
  - Before: The connection window was closed before Cyra finished connecting to Oura. If you already approved Cyra there, remove Cyra in your Oura account's connected apps, then tap Connect to try again.
  - After: The connection window was closed before Heard Health finished connecting to Oura. If you already approved Heard Health there, remove Heard Health (it may be listed as Cyra) in your Oura account's connected apps, then tap Connect to try again.
- `src/lib/wearables.js`
  - Before: No Health data shared yet — check Settings → Health → Data Access & Devices → Cyra.
  - After: No Health data shared yet — check Settings → Health → Data Access & Devices → Heard.
- `src/lib/wearables.js`
  - Before: ${SERVER_SILENT}. If Cyra now shows up in your Oura account's connected apps, you can remove it there.
  - After: ${SERVER_SILENT}. If Heard Health (or Cyra) now shows up in your Oura account's connected apps, you can remove it there.
- `src/lib/wearables.js`
  - Before: This Fitbit, Garmin or Whoop connection was set up by an older version of Cyra — tap Disconnect, then Connect again. If Disconnect can't end it, remove Cyra (it may be listed as Terra) under connected apps in that account.
  - After: This Fitbit, Garmin or Whoop connection was set up by an older version of Heard Health — tap Disconnect, then Connect again. If Disconnect can't end it, remove Heard Health (it may be listed as Cyra or Terra) under connected apps in that account.
- `src/lib/wearables.js`
  - Before: remove Cyra (it may be listed as Terra) under connected apps in that account
  - After: remove Heard Health (it may be listed as Cyra or Terra) under connected apps in that account
- `src/lib/wearables.js`
  - Before: remove Cyra in your Oura account's connected apps
  - After: remove Heard Health (it may be listed as Cyra) in your Oura account's connected apps
- `src/lib/wearables.js`
  - Before: Cyra can't end this Fitbit, Garmin or Whoop connection itself — remove Cyra (it may be listed as Terra) under connected apps in that account
  - After: Heard Health can't end this Fitbit, Garmin or Whoop connection itself — remove Heard Health (it may be listed as Cyra or Terra) under connected apps in that account
- `src/lib/wearables.js`
  - Before: Cyra can't end this Oura connection itself — remove Cyra in your Oura account's connected apps
  - After: Heard Health can't end this Oura connection itself — remove Heard Health (it may be listed as Cyra) in your Oura account's connected apps

**Owner actions so every sentence stays exact:** rename the app to "Heard Health" in the Oura developer portal, the
Terra dashboard, the Apple Services ID / Sign in with Apple configuration, Google's OAuth consent screen and the
Facebook app (the qualifiers above stay true either way). The legal drafts in docs/ still say Cyra and need the
attorney's pass before publishing.

## Meal notes (2026-10-30) — optional, off by default; no new record key, no new request, nothing new leaves the device

> **WITHDRAWN 2026-12-23.** Kept as a record; none of it describes the current build. See "2026-12-23: Meals withdrawn" at the end of this file.

**What it is.** A switch "Meal notes" in You → Modules, under the PCOS module row (offered in My Cycle, Trying to conceive
and Perimenopause, whether or not PCOS is on; never in Pregnancy or Menopause). Off by default. While on she can note, for a
day, which meal (Breakfast · Lunch · Dinner · Snack), what it was mostly (Balanced · Mostly carbs or sweet · Protein-forward ·
Skipped, plus Ate late) and her energy after (Steady · Dipped · Crashed). No foods, amounts, calories, macros, photos,
barcodes, scanners or free text exist anywhere in it.

**Storage (no new key, no id changed).**
- `bodyLog[day].meals` — `[{ id, meal, kind?, late?, energy? }]`, at most 6 a day (lib/bodylog.js cleanMeal / cleanBodyDay).
  A new optional field of an existing record key: record class, **in backups** (local file and the optional encrypted
  account backup), restored literally, like the rest of `bodyLog`. The cleaner drops any other field (unit-tested: a
  `food`, `kcal` or `photo` field never survives).
- `bodyPrefs.mealsOn` — the switch, **present only when true** (cleanBodyPrefs), so a record with the switch off has the
  same `bodyPrefs` shape and bytes as before. In backups, like the rest of `bodyPrefs`.
- Turning the switch off keeps what she noted (toast "Meal notes off. What you noted is kept") and hides it everywhere:
  the Logs row, the "+" sheet item, Home's tile catalogue, the calendar line, the pattern card, the Report tick and the AI
  summary field are all gated on the switch, and a day that holds only meal notes no longer shows a logged dot on the
  Body day strip. Delete everything removes it with the record.

**Where it can leave the device — only the two existing, opt-in routes:**
1. The appointment PDF (a file she makes): a "Meal notes" section only while the switch is on **and** she ticks
   "Include meal notes" on the Report (UI state, unticked on every visit, never saved, like "Include my notes"). It prints
   counts in words (lib/bodylog.js mealReportLines: how many notes on how many days, days with each kind, energy-after
   counts), never a meal, food or date.
2. The AI summary (Pro, ai flag, server, her switch, previewed, sent only on Send): `summary.meals` (field list above) as
   numbers under fixed keys, only while Meal notes is on. Shown in "What Heard Health will send" as the line "Meal notes
   (counts only, no foods)". The backend accepts the new top-level key (`SUMMARY_TOP` + "meals"); `SAFE_TEXT` is unchanged
   because the field holds no text. AI_FRAME gains a rule: no diet or food advice, no good/bad food, no calories or weight.
The default build (no ai flag) makes **zero new requests** with the switch off or on (flags-e2e and the meal acceptance
script check the request list).

**New or changed sentences (all literally true of this build):**
- You → Modules, Meal notes row: "Note what kind of meal it was and how your energy felt after. No calories, no photos, no scores."
- You → "What each one adds": "A Meals row in Body, a Meals logger in the + sheet and on Home, an "Energy after meals"
  pattern once there are enough notes, and an optional line in your appointment PDF. Kept on this device and in your
  backups, like the rest of your log. An AI summary, if you use one, holds counts only."
- Meals sheet footer: "No calories, no photos, no scores. Kept on this device and in your backups, like the rest of your log."
- Report: "Include meal notes"; "N meal notes in these 30 days will be in the PDF as counts, with no foods." / "N meal notes
  in these 30 days. They go in, as counts only, only while this is ticked."
- FLOW_COPY.details.summaryFields (You → Heard Health's AI "Exactly what the summary holds", privacy dashboard rows) gains:
  "if Meal notes is on, how many days had each kind of meal and how often your energy was steady, dipped or crashed after a
  meal (counts only, never a meal or a food)". summaryNever is unchanged.


## Rename to Solia (Solia Health, 2026-11-01) — no new request, no new record key, nothing new leaves the device

The product is renamed from Heard Health to **Solia Health** (wordmark "Solia", home-screen label "Solia"); the slogan
stays "I am Heard". Every privacy sentence in the app, the backend's user-visible text, the iOS Health usage text and
plugin errors and the Android Health Connect rationale changed by **name substitution only** ("Heard Health" →
"Solia Health", "Heard Health's" → "Solia Health's", a bare "Heard" → "Solia" only where the old copy used a bare
"Heard": the wordmark, the home-screen label and the iPhone Health settings path), with the exceptions listed below.
No sentence was dropped, merged or moved in this step; no claim was weakened. The default build's requests are
unchanged (the new favicon and icons are same-origin files).

**Unchanged on purpose:** everything listed under "Rebrand" above (IndexedDB and phone file names, record and
preference keys, the backup envelope's `format: "cyra-backup"`, the account key-derivation tags, the `cyra-shell-*`
cache prefix, BroadcastChannel and Web Lock names, flag names, class names, routes, ids, `data-*` hooks, i18n keys, the
CyraHealth/CyraAuth plugin names, the app id / bundle id / package `com.cyrahealth.app`, the `cyrahealth://` scheme
and the build stamp).

**Files she makes** are now named `solia-health-backup-<day>.json`, `solia-health-summary-<day>.pdf`,
`solia-health-report-<day>.pdf` and `solia-health-data-<day>.csv`. Restore reads the envelope, never the file name, so
backups made by the Cyra builds (`cyra-backup-<day>.cyra.json`) and the Heard Health builds
(`heard-health-backup-<day>.json`) restore as before (checked by the rename's restore test with one of each). The
phone's cache sweep removes leftovers with any of the three prefixes, so "deleted the next time the app opens" stays
true for a file an interrupted share from an older build left behind.

**Sentences reworded beyond the name, and why:**
- The app lock's passkey is now created as "Solia Health lock" (relying-party name "Solia Health"). A passkey set up
  before the update keeps its old name in her password manager, so the three sentences that name it now say
  ("Cyra lock" or "Heard Health lock" if you set it up before the app was renamed).
- Removing the app in an Oura, Fitbit, Garmin or Whoop account: those services list the app under the name
  registered with them, which the build doesn't control. Each removal instruction now says "(it may be listed as Cyra
  or Heard Health)", "(it may be listed as Cyra, Heard Health or Terra)" where it already named Terra, and "(or Cyra or
  Heard Health)" in the two "if it still shows" lines (src/App.jsx restoredOuraGone, src/lib/wearables.js
  SERVER_SILENT follow-up). Same in the two backend error messages (backend/src/modules/integrations/index.js), the
  LEGACY_WEAR_LINE (src/lib/disclosures.js), DataControls' removal lines and the record-unavailable screen.
  - Example, before: remove Heard Health (it may be listed as Cyra) in your Oura account's connected apps
  - After: remove Solia Health (it may be listed as Cyra or Heard Health) in your Oura account's connected apps

## Mono style (Solia, 2026-11-01) — one device preference, no new request, nothing new leaves the device

You → Appearance gains **Style: Soft · Mono**. The choice is a new record key, `uiStyle` ("soft" | "mono", default
"soft"), and it is a **device preference** exactly like `appearance` and `uiLocale` (record.js DEVICE_PREFS): saved with
the on-device record (IndexedDB on the web, the app's own file on the phone), followed by every open tab of this
browser, **never in a backup file** (NOT_IN_BACKUP; exportBackup drops it) and **never taken from one** (importBackup
keeps this device's value; applySaved skips DEVICE_PREFS). It is never sent anywhere: lib/appearance.js stays pure, and
the only consumer is Shell's `data-style` attribute, which styles.js reads. No request, font or asset was added.

**Sentences reworded, and why:**
- Appearance card / Settings sheet footnote (src/components/settingsParts.jsx AppearanceBody), because the card now
  holds two choices and both stay on this device:
  - Before: System follows this device's light or dark setting. Your choice stays on this device and isn't part of a backup.
  - After: System follows this device's light or dark setting. Mono is a quieter, single-colour look. Your choices stay on this device and aren't part of a backup.
- "What a restore changes" (src/lib/disclosures.js restoreChanges), because a restore keeps this device's style too:
  - Before: Your settings are replaced too, except this device's choices about …, and appearance (light or dark).
  - After: Your settings are replaced too, except this device's choices about …, and appearance (light or dark, and the style).

## Three more styles: Bloom, Clear and Journal (2026-11-02) — no new data, no new key, nothing new leaves the device

You → Appearance → Style now offers five looks (Soft, Mono, Bloom, Clear, Journal) as a small radio picker with live
preview cards. **No new data is collected and no new record key exists:** the choice is the existing device preference
`uiStyle`, which gains the values "bloom", "clear" and "journal" (record.js RULES; anything else reads as Soft). It is
handled exactly as before: saved with the on-device record, followed by every open tab, **never in a backup file**
(NOT_IN_BACKUP) and **never taken from one** (importBackup keeps this device's value). It is never sent anywhere; the
only consumers are Shell's `data-style` attribute and the picker's preview cards, which styles.js reads.

**Fonts: served from the app itself, no request elsewhere.** Clear uses Atkinson Hyperlegible (SIL OFL 1.1; licence in
public/fonts/OFL-AtkinsonHyperlegible.txt). Its four woff2 files are part of the build (public/fonts), so they come
from the same place as the app (the static site, or the app's own bundle on the phone); no font service or other host
is contacted. The browser asks for them only when Clear text is on screen (the Clear style, or its preview card in the
picker). Journal's italic headings use the Fraunces italic face from the already-bundled `@fontsource-variable/fraunces`
package. "Fonts are bundled with the app, so no font service is contacted" (README, store answers) stays literally
true. flags-e2e and the style walk check that no request leaves the app's own origin, fonts included.

**No privacy sentence was added, removed or reworded.** The Appearance footnote ("System follows this device's setting.
Your choices stay on this device and aren't part of a backup.") is unchanged and still true for the five styles.

## Readability pass (Solia C, 2026-11-01) — no new record key, no new request, nothing new leaves the device

Screens show one or two short lines per card; explanations sit behind "How this works"-style disclosures (the Details
component keeps a closed panel in the page, `hidden`, so every sentence is still part of the screen and still read by
the suites). **No privacy sentence was dropped or weakened.** Each one below is either unchanged and moved behind a
tap, or reworded only around an unchanged privacy clause.

**Moved behind a disclosure (text unchanged):**
- Report → Appointment PDF: "In it: … " (what the PDF holds) → "What's in it"; "The same numbers are on this page; the
  tables are under "The numbers behind this"." → "Where the numbers come from". The file warning ("This file isn't
  locked. …") and "At the top: your name, your life stage and the dates it covers." stay on the card.
- Patterns → day-by-day chart: how to read the chart → "How to read this chart" (not a privacy sentence).
- Body → Calendar: what the estimate rests on → "How this is worked out"; "Estimates — not contraception." stays.
- Body → Cycles: the "Don't use" explanation → "When to leave one out" (not a privacy sentence).

**Reworded around an unchanged privacy clause:**
- You → Appearance footnote: "System follows this device's light or dark setting. Mono is a quieter, single-colour
  look. Your choices stay on this device and aren't part of a backup." → "System follows this device's setting. Your
  choices stay on this device and aren't part of a backup."
- Report → email: "A short email your doctor can read in twenty seconds — nothing to log into on their end. Below is
  exactly what it says. Solia Health itself sends nothing; the text goes only where you take it." → "A short email your
  doctor can read in twenty seconds. Solia Health itself sends nothing; the text goes only where you take it."
- Registration → Living with PCOS?: "Optional. A yes adds PCOS symptoms, signals and cycle wording to your log; you can
  change it anytime in You. Your answer stays on this device, and goes into an encrypted backup only if you save
  one." → "Optional. A yes adds PCOS tracking, and you can change it in You. Your answer stays on this device, and goes
  into an encrypted backup only if you save one."
- Practice sheet: "Your answer stays on this device. Solia Health suggests what helps you more often." → "Your answer
  stays on this device. What helps you comes up more often." Mind → Today: "Solia Health suggests what helps you more
  often. Your answers stay on this device." → "What helps you comes up more often. Your answers stay on this device."
- You → About you (Your answers): "Solia Health uses your typical cycle length and last period for predictions until
  your own logged cycles take over." → "Used for predictions until your own logged cycles take over." and "Solia
  Health uses this for your week and your care roadmap." → "Used for your week and your care roadmap." (Both sit
  under the answers they describe; the ZIP line is unchanged.)

**What I'm trying:** items added from the Care shelf now get a fitting kind (`program`, `care`, `aid`, `supp`; lib/
trying.js) instead of "supp"/"habit". `meds[].kind` was already free text in the record (record.js RULES), so no
record key, migration or backup change; old items keep their kind.


## Clinician summary (doctor report v2, 2026-11-02) — one new record key (in backups), no new request, nothing new leaves the device

**What it is.** The Report's Appointment PDF now opens with a one-page clinician summary drawn on this device
(lib/clinicianSummary.js with the bundled PdfDoc; no font, script or file is fetched to make it), with optional detailed
pages. The file only leaves the device the way it did before: her own tap on Download PDF (a browser download), Share PDF…
on the phone (the share sheet, cached file deleted in `finally`, lib/files.js unchanged) or the new web "Share…" button,
which hands the same in-memory file to the browser's own share sheet (`navigator.share({ files })`, only where the browser
says it can share files). Solia Health sends nothing; the default build makes zero new requests (flags-e2e).

**What page 1 reads (all already on the device):** day entries (cycles, symptoms, rough nights), `meds` (What I'm trying:
name, kind, start date), `labs` (values as typed, with dates), `bodyLog` sleep hours and movement, `moodLog` mood words,
`cycleFlags`, the PCOS module switch, and her questions. Never: registration answers, the journal, Connect, appointments,
wearable rows, POTS data, weight, meal notes (those only in the detailed pages, ticked), day notes (detailed pages, ticked).

**New persisted key `visitQuestions`** — her own typed "Questions for my visit": `string[]`, at most 8 × 200 characters
(lib/visitQuestions.js `cleanQuestions`). Record class, **in backups** (the local file and the optional encrypted account
backup), restored literally (a backup without it clears it), removed by Delete everything. Never sent anywhere.

**Defaults.** Her name is no longer printed unless she ticks "Include my name" (before this change the PDF header carried
her first name whenever she had given one). "Add the detailed pages", "Include my notes", "Include meal notes" and "Include
the AI write-up" are off on every visit and never saved. The AI write-up tick only reprints the write-up already stored on
this device (`aiWeekly`); making the PDF sends nothing.

**New or moved sentences (all literally true of this build):**
- Card lead: "A one-page clinician summary, made on this device. Free, always."
- "Off: the PDF is page 1 only." / "Page 2 on: every symptom and lab value, the 30-day tables and day ratings."
- Notes hint (moved into the detailed pages): "N day notes in these 30 days will be in the PDF, in the detailed pages."
  (unticked wording unchanged).
- AI tick: "Your saved write-up goes on its own page, marked as written by the AI. Nothing is sent to make the PDF." /
  "Your saved AI write-up stays out of the PDF unless this is ticked."
- Share button sub-line: "the PDF, to Messages, Mail or a portal".
- Questions card: "Type what you want to ask. They print on page 1 and stay on this device (and in your backups)."; toast
  "Question saved on this device".
- "What's in it": "Page 1: your cycles, top symptoms, What I'm trying with before and since counts, lab values you typed,
  sleep, movement and mood, and your questions. No name unless you tick Include my name." (+ the detailed pages' contents).
- In the PDF: "Prepared by the patient from her own log. Not a diagnosis.", "Patient-reported data", "Generated <date>".
- Unchanged: the file warning (FILE_WARNING), the "?" warning, "made on this device".



## Auto-tracked S1 (passive tracking, 2026-11-04) — two new record keys (in backups), one device-only key never in a backup, no new request, nothing new leaves the device

**What it is.** The pure signals library (`src/lib/signals.js`, tested on synthetic cycles from `src/lib/signalsFixtures.js`)
and the one adapter seam for sources (`src/lib/sources.js`). Nothing in S1 shows a new screen; it is the foundation
for S2 (the Home card, the cycle markers, the PDF table) and S3 (the notification confirm, the Data sources screen).
Every function is a function of the rows already in `wearData`, the day entries and her choices; nothing is fetched
to compute them and nothing is sent.

**New persisted keys (`src/lib/record.js`):**
- `nightSkips` — `{ [wakeDay]: "fever" | "alcohol" | "travel" | "other" }`, her "Skip this night" reasons. Record class,
  **in backups** (the local file and the optional encrypted account backup), restored literally (a backup without it
  clears it), removed by Delete everything. The reading itself stays in `wearData`; the library leaves it out. Never sent.
- `confirmations` — `{ [wakeDay]: { at, took?: ms, via: "app" | "notification" } }`, her "Looks right" taps. Record
  class, **in backups**, restored literally. Never sent; never part of weekly counts, Ask, the AI summary (its allowlist
  `SUMMARY_PATHS` is unchanged) or the doctor email.
- `trackStats` — `{ confirmed, fast, tooks: [ms…], sourceSince, firstConfirm }`, the spike's success numbers (plan §8).
  **Device-only and never in any backup** (DEVICE_ONLY + NOT_IN_BACKUP: `backupCopy` deletes it; a restore keeps this
  device's value; another tab never takes it over); Delete everything removes it with the record. Never sent. S3 shows
  it in You → Data sources → "How this is going" with "Kept on this device, never sent." (literally true: the only reader
  is that screen and the dev gallery).
- `wearSources[id]` may now carry `prefer` (the metric ids this source is the preferred one for), `paused` (true) and
  `lastSync` (ms): the same key, so the same class (in backups, a restore brings connections back unconfirmed as before).

**No intraday series in backups (plan §1.2).** A wearable row is one wake day. `backupCopy` strips any `series` or
`samples` field a future source might attach, and `validateRecord` reports one (unit-tested). None exists in this build.

**Demo readings.** In a `VITE_DEMO_WEARABLES` build, connecting a source now adds 90 days (was 30) of deterministic
illustrative rows from the fixtures, every row marked `demo`, shaped to her stage; the toast says "Demo mode — … showing
90 days of illustrative data". Nothing is sent; the privacy row still reads Off with the note `demo`.

**No sentence on screen changed in S1.**

## Auto-tracked S2 (passive tracking, 2026-11-09) — the Home card, cycle markers, the PDF table; no new request, one reminder sentence changed

**What it is.** The screens on top of S1's library: "Today's auto-tracked" on Home (`src/components/AutoTrackedCard.jsx`,
model in `src/lib/autoTracked.js`), the per-cycle temperature-rise marker in Body → Cycles, two pattern cards and the weekly
review's sentence, and the cycle table on page 1 of the clinician PDF. Everything is computed on render from `wearData`, the
day entries and her choices (`signalsFor`); nothing is fetched and nothing is sent.

**What her taps write (record keys from S1, no new key).**
- "Looks right" → `confirmations[day] = { at, took, via: "app" }` (record, in backups) and `trackStats` (device-only, never in a
  backup; `noteConfirmation`). It never writes a day entry: the day reading, the patterns and the counts see nothing new
  (e2e: "75 days logged" before and after). Toast: "Looks right — noted for <day>. Nothing was added to your log."
- "Skip this night" → `nightSkips[day]` (record, in backups); the reading stays in `wearData` and leaves every baseline and the
  rise test. "Undo" removes the key.
- "Add anything else?" opens the existing symptom logger; nothing is written until she saves as before.

**Demo build.** The card, the markers and the table read demo rows only when `VITE_DEMO_WEARABLES=true` (`signalsFor({ demo })`);
a production build ignores rows marked `demo`. The demo adapter now shapes its rows to her own logged period starts (so the
markers match her cycles) and the card says "Illustrative readings from this demo build. Nothing is sent." Nothing is sent.

**The clinician PDF (user-started file, no network).** Page 1's Cycles section becomes a table when temperature nights exist;
the appendix adds the skipped-nights count. The file still goes only where she saves or sends it (lib/files.js).

**Sentences changed or added (every one literally true of the build):**
- Phone reminders, You → Privacy → Reminders → Details: "The reminder only says "Time for your 30-second check-in."" →
  "The reminder only says "Time for your 30-second check-in." or, while a wearable has synced in the last 36 hours,
  "Confirm today (10 s)"." (`lib/privacyFlows.js` `FLOW_COPY.details.phoneReminders2`; the body comes from
  `lib/notifications.js` `REMINDER_BODY` / `lib/autoTracked.js` `CONFIRM_BODY`, scheduled on the phone, no server). The web push
  payload is unchanged (the server sends the plain reminder it always did).
- Home card: "Illustrative readings from this demo build. Nothing is sent." (demo builds only); "Looks right only notes that you
  saw this; it never adds a symptom or a day to your log."; `SIGNAL_COPY.guidance` "From your own nightly temperatures, read on
  this device. Guidance for a conversation with your clinician, not a diagnosis."
- Body → Cycles: "From your wearable's nightly temperatures, read on this device."; the PDF note "… from her wearable's nightly
  readings, read on her device."
- Home "From your wearable" (builds with wearables): reworded to guidance (CLINICIAN-REVIEW auto.rise); no privacy claim in it.

**Verification.** `npm run e2e` (privacy.spec.mjs: no request leaves the app's origin in this build, zero /api calls; auto.spec.mjs:
the card, Looks right without a day entry, the markers, the table) and `npm run e2e:axe` (0 violations, the card and the skip
picker included) on the demo-wearables build.

## Auto-tracked S3 (passive tracking, 2026-11-09) — confirm from the notification, Data sources, the deviceSync flag; one new field in the push row, no new data leaves the device

**The seventh flag, `deviceSync` (on by default).** The on-phone sources (Apple Health / Health Connect, read by the app on
the phone through its own plugin) and everything built on their rows (the Home card, the cycle markers, the PDF table,
You → Data sources) now follow `deviceSync` (`src/lib/features.js`, `FEATURE_MODULE.deviceSync = null`: no backend module,
nothing sent). Oura and Fitbit/Garmin/Whoop stay behind `wearables`, off in production. In a browser `deviceSync` offers
nothing (`lib/wearables.js` SOURCES is empty there without `wearables`), so the default web build is unchanged. The
production backend still mounts push and ai only (`features.test.mjs` pins it).

**Confirm from the notification (plan §2.6).**
- Phone: one local notification, id 1100, action type `confirm-night`, "Last night synced. Looks right?" with Looks right
  and Open, scheduled for 07:00 local only when a sync landed overnight before 07:00 and the night is not confirmed
  (`lib/confirmNight.js` `confirmDueAt`, unit-tested), cancelled otherwise; never before 07:00. Looks right writes
  `confirmations[day]` with `via: "notification"` (and `took` from the scheduled time) without opening a screen; Open opens
  Home. No server is involved; the text carries nothing about the readings. Reminder changes leave it alone; Delete
  everything cancels it (`cancelAll({ all: true })`).
- Web: the push subscription gains `confirm: true` while a wearable synced in the last 36 h (`lib/notifications.js` sends
  `{ subscription, cadence, nudge, tz, confirm }`); the server keeps the boolean beside the cadence (`backend/src/modules/push`
  row: `cadence, confirm, endpoint, id, keys, lastSentDay, nudge, tz`, pinned by `push-smoke.js`) and sends
  `{ type: "confirm-night", title, body: "Last night synced. Looks right?", tag, actions }` instead of the plain reminder —
  still nothing about her health, and the server still learns nothing about the readings (the flag says only that the app
  has a source). The service worker (`public/sw.js`, tested in `sw.test.mjs`) shows the two buttons; Looks right posts
  `{ type: "confirm-night", day }` to an open Solia Health page, which writes the confirmation, or opens the page at
  `#/confirm/<day>`, which writes it on load and clears the hash; Open focuses or opens Home. Users without a source get
  the plain reminder exactly as before (`confirm` false; the phone schedule needs a synced source).

**You → Data sources (`src/components/DataSourcesCard.jsx`, model `lib/autoTracked.js` sourceRows / preferRows / howGoing).**
Per source: status, what it reads, **"Where it goes"** (`sourceMeta().where`: "This phone only. Read by the Solia Health app
from the Health app; never sent anywhere." / "Through Solia Health's server: each sync it fetches your readings from Oura and
passes them to this device without keeping them." / "Through Solia Health's server: Terra sends your daily readings there,
where they wait in memory (at most 7 days) until this device collects them." / demo: "Nowhere: made up on this device for the
demo build."), last sync, nights on this device, Connect / Sync, Pause (the connection stays, nothing is read or synced;
`wearSources[id].paused`), Disconnect with "Delete its readings from this device too" on by default (`dropSourceRows`; the
server sources are ended through the same `disconnectWear` flow the Home door uses), a preferred-source picker only when
two sources cover the same nights (`wearSources[id].prefer`), and a "Demo readings" switch in demo builds only. **"How this
is going"** shows `trackStats` as sentences with "Kept on this device, never sent." — literally true: the only readers are
this card and the dev gallery; the key is DEVICE_ONLY and NOT_IN_BACKUP (S1). Every sentence above names only what this
build does.

**Sentences changed.** `wipeMore` (More about deleting, phone): "Apple Health or Health Connect access stays on until you turn
it off in your phone's settings." now follows `deviceSync` (the flag that offers those sources) instead of `wearables`; with
the default build it is shown on the phone, as it must be. `.env.example` and `render.yaml` describe the flag.

**Verification.** `npm run e2e` (auto.spec.mjs S3: the card, the demo switch, "How this is going" before and after a Looks
right, Pause / Resume, Disconnect with delete, `#/confirm/<day>`; the gallery) and `npm run e2e:axe` (Data sources with the
disconnect confirm open, the gallery in light and dark: 0 violations); `cd backend && npm run smoke:all` (push: the confirm
flag and payload); `sw.test.mjs`, `notifications.test.mjs`, `autoTracked.test.mjs`, `features.test.mjs`, `disclosures.test.mjs`.

## Pro subscriptions and tips (owner decision D4, 2026-11-12) — no health data leaves the device; the app store and RevenueCat learn only of a purchase

- **What is new:** on a phone build with RevenueCat's plugin and a public SDK key, the Pro sheet loads the store's
  offerings and can buy Pro ($9.95/month, $100/year with a 7-day trial; prices changed 2026-11-12; 2026-12-20: the yearly price is now $45.95) or a one-time tip; "Restore purchases" asks
  the store. At launch the app asks the store whether the "pro" entitlement is active. The web sells nothing.
- **What leaves the device, and to whom:** to Apple or Google, the purchase itself (as for any app). To RevenueCat, the
  store receipt and an anonymous app user id that RevenueCat generates. `configure()` receives only the public key;
  no name, email, attributes, device identifiers for attribution, or health data are ever passed
  (`src/lib/purchase.test.mjs` checks the source for every such call). No request carries anything from her log.
- **What is stored:** no new record key and nothing in a backup. Whether Pro is active is UI state, re-asked from the
  store at every launch (`proOwnedNow` in App.jsx); RevenueCat's SDK keeps its own cache on the device.
- **Statements checked true in every configuration:** "Pro is sold in the iPhone and Android apps"; "If Pro ends,
  nothing you logged is locked, changed or deleted, and everything free stays free" (`plan.js` only opens features;
  nothing deletes or hides data when Pro ends); "A one-time tip … doesn't change your plan" (`sendTip` returns no
  entitlement; tested). On a phone, every price shown is the store's own string; the web names the US price as
  "in the iPhone and Android apps".
- **For counsel:** add RevenueCat (and Apple / Google as payment processors) to the Privacy Policy's list of
  processors; add the subscription terms (auto-renewal, trial, cancellation) to the Terms; the App Store privacy
  label gains "Purchases — not linked to you, not used for tracking".
- **Verified:** ESLint 0 errors; unit tests 568 pass (7 new in `purchase.test.mjs`); e2e 8/8; e2e:axe 7/7 with
  0 violations, including two new runs of the Pro sheet (pretend store, light and dark, both plans; and the web, which
  sells nothing); `privacy.spec.mjs` still finds no request leaving the app's own origin on the web.

## Sign-in required (owner request 2026-11-12, Task 1) — a new server-side account record; no health data leaves the device

- **What is new:** registration starts with "Create your account" (Apple, Google, Facebook, email code; Apple first).
  The production backend now mounts `oauth` and `accounts`. Existing users are asked to sign in once.
- **What leaves the device, and to whom:** to Solia Health's server: an email address and a 6-digit code (email
  sign-in), or a provider's one-time code; afterwards a session token on sign-out, delete and Delete everything. To
  Resend (email provider): the address and the code, in the email. To Apple, Google or Facebook: that she signs in to
  Solia Health (the usual OAuth exchange). Never anything from her log (`e2e/account.spec.mjs` checks every request body
  holds only email, code or verifier).
- **What the server keeps:** the account record (id, provider, keyed hash of the provider account id or email, sign-in
  email, display name, created date) and one session row per device, in the JSON store under `DATA_DIR`, until she deletes
  the account. Codes live only in memory as a salted hash. Logs hold fixed categories, never an email, code, token or name
  (`accounts-smoke.js` checks the log). A raw provider account id is never stored (checked on disk).
- **What the device keeps:** the record key `signin` ({ token, id, provider, email, name, createdAt }), device-only and
  never in any backup file (`record.test.mjs` pins the lists).
- **Sentences changed so they stay literally true** (each was true only while no account existed): the splash's "No account
  needed. There's no Solia Health account to make" (sign-in builds now say what the account holds); "What Solia Health's
  server sees" ("keep no account" → what the account keeps; "Anonymous Mode skips your name and email entirely" → it keeps
  them off this device's record, the account still has the sign-in email; "Sign-in prefill …" → what a provider's answer
  waits in memory for); the Device step's "There's no Solia Health account"; the lock screen's "There's no account and no
  back door" (signed-in devices use "your account can't reset it either"); the "Other connections" sign-in line; Delete
  everything ("It deletes your Solia Health account too, if you made one"). Builds without a server keep the old sentences,
  which stay true there. The "No account needed" card on You shows only while this device is not signed in.
- **App Review 5.1.1:** in-app account deletion is in You → Account and in Delete everything. Forcing sign-in before
  non-account features is an App Review risk; `VITE_REQUIRE_SIGNIN=false` is the one-line fallback (sign-in stays offered,
  with "Continue without an account").
- **For counsel:** the privacy policy draft's account row, processors (Resend) and CCPA table are updated (still Draft,
  noindex); the terms draft's "Accounts and sign-in" now says the app asks for an account.

## Connect your devices (owner decision 2026-11-12, Task 2) — the Oura / Terra pass-through is now ON by default

- **What is new:** one "Connect your devices" list (registration step, a dismissible Home card, You → Data sources).
  The `wearables` flag is on by default and the production backend mounts `integrations`.
- **Owner decision, recorded:** the server-mediated sources (Oura, Fitbit/Garmin/Whoop through Terra) were off by default
  pending a privacy review of the pass-through. The owner turned them on (2026-11-12). **The earlier privacy-review
  recommendation still stands** and should be done before a public launch: Terra keeps its own copy under its policy,
  and the server holds Terra's daily readings in memory for up to 7 days.
- **What leaves the device:** unchanged from the existing flows, and only after her tap on Connect: Oura's sign-in and
  each sync's token (readings pass through, not stored); Terra's mailbox key (readings wait in server memory up to 7 days).
  Opening the list asks the server `GET /api/integrations/sources` (which sources it can serve; nothing about her).
  Apple Health / Health Connect are read on the phone and never sent.
- **Sentences checked against the code:** the brief's shorthand "pass through Solia Health's server, not kept" is true
  for Oura only. The Terra row says the server holds the daily readings until this device collects them, 7 days at most,
  and that Terra keeps its own copy (`devices.test.mjs` pins both). Every flag-dependent sentence in
  `lib/disclosures.js` already had its wearables wording (it now shows in the default build).
- **New device-only key:** `devicesHint` ("hidden" after Not now), never in a backup.

## Pro = evidence-based AI; practices free with voice (owner request 2026-11-12, Task 3)

- **Voice guide (free):** the device's own speech (speechSynthesis) reads practice steps and breathing cues. Nothing is
  recorded or sent; the on/off is the device-only key `practiceVoice`, never in a backup. The switch shows only where the
  device can speak; the copy claims no recorded or human voice ("your device's built-in voice").
- **Ask with evidence (Pro):** `POST /api/ai/evidence`. What leaves the device, only after she taps Send in "What Solia
  Health will send" (the exact JSON): her typed question, and the pseudonymized summary (`lib/aiSummary.js`, re-checked
  by the server's `checkSummary`) only if she ticked "Include a summary of my log". It goes through Solia Health's server
  to Anthropic; Anthropic's search provider runs the web search, limited to the evidence domains. The sheet discloses
  both. Solia Health's server stores and logs nothing from it (`evidence-smoke.js` checks the log). A red-flag question
  is answered on the device and never sent (and the server answers it without forwarding, as a second check).
- **What the app keeps:** nothing new. The answer lives only in the screen's state and is gone when she leaves.
- **Sentences changed:** the ProSheet no longer offers "The full practices library"; "Free stays free" now names every
  guided practice with its voice guide; the Practices page no longer says "Tap a Pro practice to see what Pro adds".


## Voice guide: recorded calm voice (2026-11-12)

- **What changed:** the practice voice guide plays recorded clips of a calm, natural female voice when the build ships
  them in `public/voice/` (made once by `scripts/make-voice.mjs` with ElevenLabs, a developer step). Lines without a
  clip, and builds without clips, use the device's own voice, now the most natural female English voice it has, slower
  and lower.
- **Statements checked:** "A calm recorded voice guides each step. It plays from the app, and nothing you do is recorded
  or sent." True: the clips are static files fetched from the app's own site like its fonts; the request carries no
  user data, and the microphone is never used. The app never calls ElevenLabs; only the developer's one-time script
  does, and it sends only the practice wording. Shown only when the manifest loaded. Otherwise the earlier device-voice
  sentence stays, and stays true.
- **The shipped clips:** made with Kokoro v1.0 (open-source, Apache-2.0, commercial use allowed), voice af_heart, on a
  developer machine by `scripts/make-voice-kokoro.py`, with no account and no network call at run time. 48 clips,
  1.6 MB; a unit test checks every line has one. `scripts/make-voice.mjs` (ElevenLabs, paid plan for commercial use)
  stays as an alternative.

## Share with a partner, more feelings, Learn (2026-11-14, Task A) — one new record key (in backups), no new request, nothing new leaves the device by itself

- **Share with a partner** (You → "Share with a partner", `src/lib/partner.js`, `components/PartnerShare.jsx`): she ticks what
  to include (next period window, fertile window for Trying to conceive only, today's cycle day and phase) and may type a
  short note. "Share" hands that text to the phone's share sheet (Capacitor Share), or in a browser to `navigator.share`
  where it exists, else to the clipboard (`lib/files.js shareText`). Solia Health sends nothing: there is no partner
  account and no server call; the text goes wherever she sends it. The message never holds symptoms, log notes, moods,
  ids, her stage name or anything she didn't tick (`partner.test.mjs`, `e2e/partner-learn.spec.mjs` reads the clipboard).
- **Record key `partnerShare`** `{ pick, remind }`: her ticks and the reminder switch; record, in backups, restored
  literally. The note is never saved.
- **Reminder "Send an update before my period"** (phone only, off by default): one local notification (id 2100) at 18:00
  two days before the likely start, scheduled on the device with Capacitor Local Notifications; no server. Its words are
  "Solia Health" / "A reminder you set: send your partner an update." — nothing about her body. Changing check-in
  reminders leaves it alone; Delete everything cancels it. In a browser the switch is not offered and the sheet says so.
- **Sentences added, each literally true:** "Nothing is stored on a server and there is no partner account. Only what you
  tick is in the message; never your symptoms, notes or moods." / "You send it yourself, from your phone's share sheet or
  as copied text." / "A notification on this phone 2 days before your next period is likely. It only says …".
- **More feelings** (24, `lib/mind.js FEELINGS`): same `moodLog.tags` field, old ids unchanged; nothing new leaves the device.
  The optional AI summary already lists feeling names by label, so a new feeling appears there only if she opts in and
  previews it, exactly as before.
- **Learn** (`src/lib/learn.js`): text bundled with the app. "They're read on this device; opening one sends nothing." is
  true: the explainer sheet makes no request and has no links out.

## Devices any time, and blood glucose from Dexcom and Libre through the phone (2026-11-14, Task B) — one new record key (in backups), no new request, nothing new leaves the device

- **Devices any time:** the one device list (`components/Devices.jsx`, `lib/devices.js`) now also opens from Body ("Devices"),
  the "+" log sheet ("Connect a device") and Settings ("Connect a device"), besides You → Data sources and Home's card. Every
  row connects or disconnects at any time and says "Connected · synced <when>". No new flow: the same connect paths as before.
- **Blood glucose** (`lib/glucose.js`, `lib/wearables.js connectGlucose`, the CyraHealth plugin's new `readGlucose`): rows
  "Dexcom (through Apple Health / Health Connect)" and "FreeStyle Libre (…)". Connect asks the phone for read access to blood
  glucose only (iOS `HKQuantityTypeIdentifierBloodGlucose`; Android `READ_BLOOD_GLUCOSE`, requested only on that tap) and reads
  14 days ON THE PHONE. The plugin makes no network call; the web view keeps one summary per day (count, min, max, mean, latest
  and its time) in `glucoseLog`, never the raw series. Record key, in backups, restored literally; Delete everything removes it
  with the record. Not in the AI summary, not in weekly counts, not in the clinician PDF (see the final report: left out
  because page 1 is full under the page rules). Dexcom's own cloud API is not used (docs/PASSIVE-TRACKING-PLAN.md, later).
- **Sentences, each literally true:** row "Where it goes": "Read on your phone by the Solia Health app from Apple Health /
  Health Connect. Never sent to a server."; card footnote "Read on your phone, kept on this device." (demo build: "Illustrative
  readings in this demo build: nothing was read from a sensor or sent."); device list lead now names the glucose sensor.
- **Store disclosures (owner action before a phone release with glucose):**
  - iOS: `NSHealthShareUsageDescription` (Info.plist) now names blood glucose; the HealthKit entitlement is unchanged (read
    only, no clinical records). PrivacyInfo.xcprivacy: Health data read on the device is still "not collected" (never leaves the
    device by itself); its comment now names glucose. App Store privacy answers: no change needed for collection, but the
    review notes should say blood glucose is read from HealthKit on the device for display only.
  - Android: `android.permission.health.READ_BLOOD_GLUCOSE` added to AndroidManifest.xml. The Play Console "Health apps"
    declaration and the Health Connect permissions declaration form must add Blood glucose (read) with the use case
    "show the user her own readings on the device"; Data safety: still "not collected / not shared" for health data (it never
    leaves the phone except in her own encrypted backup file). The rationale screen (strings.xml) now names blood glucose.

## Shop by need: affiliate products matched on the device (2026-11-14, Task C) — no new record key, no request; a link opens only on her tap

- **Replaces the care shelf** and its placeholder brands (`SHELF` removed from `src/lib/constants.js`; `src/screens/CareScreen.jsx`
  removed). One place: You → Shop by need (card id `care`, so `#/care`, `#/shelf` and the new `#/shop` land on it). Quiet
  contextual links only in the device sheet ("Don't have a device? See options", "Glucose sensors: see options"), Trying to
  conceive fertility signs ("Ovulation & fertility options") and the glucose card ("Blood sugar options").
- **Matching on the device** (`lib/shop.js shopCategories`): stage, Trying to conceive, the PCOS module and a connected glucose
  sensor order the categories. Nothing about her is sent; no request is made to show the shop.
- **What the merchant learns:** a link opens in the system browser (phone: Capacitor Browser; web: a new tab with
  `rel="noopener noreferrer"`, plus `sponsored` on an affiliate link). A plain brand link sends no referrer, so the shop
  learns nothing about where she came from. An affiliate link (only where the owner pasted one into
  `src/config/affiliates.json`) carries the program's tag, so the shop learns the visit came from Solia Health and may pay a
  commission. Neither link carries her stage, log, ids or UTM data (`shop.test.mjs`, `e2e/shop.spec.mjs`). After that, the
  shop's own privacy policy applies.
- **Sentences, each literally true in the shipped build (affiliates.json committed empty):** "Matched on this device; nothing
  about you is sent." / "An affiliate link tells that shop you came from Solia Health; a plain brand link doesn't. Neither
  carries anything about you: no stage, no log, no id. Links open in your browser." The commission sentence and the
  "Affiliate link" label show only on items that have an affiliate URL.
- **Flag:** `shop` (default on, no backend module). Off: no card, no sheet, no contextual link.
- **Legal drafts:** privacy.html section 5 gains "Shops you choose to visit (affiliate links)" (still Draft, attorney note);
  terms.html's affiliate disclosure now says it may apply ("Affiliate link"). health-data.html's "no affiliates that receive
  consumer health data" (corporate affiliates) stays true: no health data goes to any merchant.

## Accounts are coming: never "No account needed" (owner request 2026-11-15, plans-shop-page Task 1) — copy only, no new request

The owner requires accounts, so no screen says "No account needed" or "There's no Solia Health account to make". Each
replacement is literally true of the build it shows in; sign-in itself is unchanged (lib/signin.js signinMode).
- **Splash, promise 2** (`splashAccountLine`), a build without sign-in (no server, e.g. the live web demo): "Accounts are on
  the way: sign-in isn't switched on in this version yet. Your name and email are optional." (was "No account needed. There's
  no Solia Health account to make, …"). A build with the optional backup account: "An account is optional and only keeps an
  encrypted backup, and your name and email are optional too." (the "No account needed." lead dropped). Sign-in builds: unchanged.
- **Sign-up step** while sign-in is off (`none`: no server or no signin flag; `unset`: the server has no sign-in set up):
  title "Your account", sub "Solia Health accounts are on the way. Sign-in isn't switched on in this version yet, so for now you
  can continue without one. Your health log stays on this device."; reason "Sign-in isn't switched on in this version yet.
  Until it is, your log lives on this device." (`unset`: "… for this server yet. …"); the skip is "Continue for now". With
  `VITE_REQUIRE_SIGNIN=false` (optional) the skip stays "Continue without an account".
- **Device step** (builds without sign-in): "Sign-in isn't switched on in this version yet. Your name, email and answers are
  saved on this device. …" (was "There's no Solia Health account. …").
- **You → Account**, not signed in: title "Your account" (was "No account needed"); line "Sign-in isn't switched on in this
  version yet. Until it is, your log lives on this device." (with a name: "…, and your name stays with it."); `unset`: "… for
  this server yet. …"; otherwise "You haven't signed in on this device. Your log lives on this device." Footer: "Solia Health
  keeps no profile of you. …" (was "keeps no account or profile of you"). The optional-backup AccountCard's guest title is
  "Your account" too.
- "your log lives on this device" (not "only on this device"): an encrypted backup file she saves is a copy elsewhere.
- Unchanged because still true: the lock screen's "There's no account and no back door" in a build without accounts, and
  "What Solia Health's server sees" in a no-server build. Tests: account/signin/onboarding/about unit tests reject the old
  sentences; e2e/account.spec.mjs checks the splash, the step and You in the no-server build.

## Plans and the 7-day trial, clearly visible (2026-11-15, plans-shop-page Task 2) — one device-only key, no new request

- **Sentences** (each literally true): web tiles "Yearly · $100 a year · About $8.33 a month · 7-day free trial" (with "Best
  value") and "Monthly · $9.95 a month"; "Try Pro free for 7 days on the yearly plan, then $100 a year in the iPhone and Android
  apps. Cancel any time."; "Get Solia Health Pro in the app"; "Coming soon to the App Store and Google Play" while the store URLs
  are unset; "Pro is sold only in the iPhone and Android apps. Nothing is sold on the web." On a phone only the store's own
  prices, and the trial words only when the store's offer has a free trial.
- **Requests:** none new. A phone's You → Plan asks the store for its offerings (lib/purchase.js loadOffer, as the Pro sheet
  already did; RevenueCat learns nothing about her). The store buttons open the store page only on her tap, with nothing added
  to the URL (lib/links.js openExternal).
- **Record key `proChip`** (null or the local day Home last showed "Pro · 7-day free trial"): device-only, never in a backup
  file (record.js DEVICE_ONLY + NOT_IN_BACKUP), removed by Delete everything with the record. Never sent.

## Shop by need: its own page (2026-11-15, plans-shop-page Task 3 and the owner's design update) — no new record key, no new request

- **Where:** a full-screen page under the current tab (#/shop, #/shop/<need>; the old #/care and #/shelf redirect to it),
  opened from the header's bag button ("Shop") on the five main tabs, one entry card on You, and the same quiet links as
  before (device sheet, fertility signs, glucose card), now opening the page on their need. Never on Home, insights,
  Patterns findings, urgent guidance, notifications or onboarding.
- **Matching** is unchanged and on the device; "By need / By brand" and the brand filter are UI state only (not saved).
- **What a shop learns:** unchanged: a link opens only on her tap, with nothing about her added; an affiliate link (only where
  the owner set one) tells the shop she came from Solia Health. The footer keeps the two sentences ("An affiliate link tells
  that shop … Neither carries anything about you …" and "Not medical advice …").
- **Images:** only files the owner places in `public/shop/` (from an affiliate program's creative kit), served with the app;
  the manifest is committed empty, so every card shows an illustrated placeholder. No image is loaded from a brand's server.
- **Prices:** only an owner-set price from `src/config/affiliates.json` (none committed); otherwise none is shown and "Learn
  more" says "No price is shown here: check the brand's site."
- **New items (lab tests):** Quest Diagnostics, Labcorp OnDemand, Everlywell. Ordering a test happens on their sites under
  their privacy policies; Solia Health sends them nothing. No contraception service is listed.
- **Badges:** no "Physician pick"/"Best seller"; "Clinician reviewed" only for an item signed in CLINICIAN-REVIEW and listed
  in `src/config/shop-reviewed.json` (none yet).
- **Polish (same day):** the page's intro is one sentence; "Matched on this device; nothing about you is sent." moved, word for
  word, to the footer "About this shop" beside the two link sentences. Brand colours are the shop's own hues (lib/constants.js
  SHOP_HUES), each tested for AA. No claim changed.

## Partner portal and the live Shop catalog (2026-11-15, docs/plans/partner-portal.md) — one new request with nothing about her, one device-only key

- **What the app sends:** in a build with a server (`VITE_API_BASE`) and the `shop` flag, `GET /api/shop/catalog` when the Shop
  page opens and at most once a day otherwise (only once she is in the app). The request has no query string, no
  Authorization header, no cookie (`credentials: "omit"`) and no referrer (`lib/shopLive.js`); the server ignores any query
  and answers everyone the same catalog (backend `test/shop.test.mjs`, `e2e/shop-live.spec.mjs` checks method, query,
  token and cookie). Like loading a web page, the server sees the device's IP address; the rate limiter keeps only a salted
  hash that rotates daily (core/memory.js) and nothing is logged per request. Images come from `/api/shop/images/:id`,
  loaded with `referrerpolicy="no-referrer"`.
- **What the device keeps:** `shopCatalog` (record key, device-only, NOT in any backup): the cleaned catalog and when it
  was downloaded. Business data only. Matching to her stage and modules stays on the device (`lib/shop.js shopCategories`).
- **Cleaning:** `lib/shopCatalog.js cleanCatalog` keeps only https URLs with a real host, capped text with control and
  bidi characters removed, known categories, availabilities, tones, hues, kinds, stages and modules, plain prices and
  24-hex image ids; at most 300 products and 120 brands. A product that fails is dropped; a catalog with none left is
  refused and the bundled one is shown. "Clinician reviewed" only when the server says exactly "signed"; "Affiliate link"
  and the commission line only with an https affiliate URL.
- **Sentences (each literally true):** the footer adds, only while the live catalog is shown, "The product list comes from
  Solia Health's server, like loading a web page: the request carries nothing about you." "Matched on this device; nothing
  about you is sent." stays true (the request sends nothing about her). privacy.html section 5 (still Draft) says the
  list is downloaded with a plain request carrying nothing about her.
- **Server side (business data only, never health data):** the `shop` module stores brands, products, partner email
  addresses with their brand scope, invitations, applications (company, contact email, website, note), an audit log
  (email of who changed what, when) and uploaded images, under `DATA_DIR`. Owners come from `ADMIN_EMAILS`. Sign-in codes
  are kept in memory as salted hashes; portal tokens use their own HKDF label (an app token never opens the portal);
  production logs never contain an email address or a code. The partner portal page (`/portal/`) has a strict CSP and no
  third-party request. **Attorney:** partner contacts are business personal data; the privacy policy for partners (not
  app users) is still to be written.


## Promotions, Pro grants and codes (portal subscriptions, 2026-11-15, docs/plans/portal-subscriptions.md) — RevenueCat now gets her account number while she is signed in; no health data leaves the device

- **What is new in the app:** (1) a promotion banner on You → Plan and the Pro sheet only (never in notifications,
  onboarding, urgent screens or insights; one at a time; "Not now" hides it); (2) while she is signed in, RevenueCat's
  `logIn` with her opaque Solia Health account id, and `logOut` when she signs out, deletes the account or erases
  everything (`lib/purchase.js linkAccount / unlinkAccount`; App.jsx follows `signin.id`); (3) "Pro until <date>" for a
  free grant; (4) "Have a code?" on the Pro sheet.
- **What leaves the device, and to whom:**
  - Solia Health's server: one plain `GET /api/promotions/active` when the Pro sheet or You opens, at most once a day
    (`lib/promoLive.js`): no query, no Authorization header, no cookie, no referrer (`e2e/promos.spec.mjs` checks method,
    query, token and cookie). The server answers everyone the same list and ignores any query (backend test). Like any
    request, it shows the device's IP address (salted, daily-rotated hash in the rate limiter, nothing logged per request).
  - RevenueCat: while signed in, the account id (22 random characters made by the accounts module; it names nothing).
    `purchase.test.mjs` checks the source has exactly one `logIn(` with `{ appUserID: accountId }`, that an email or a name
    is refused before any call, and still no `setEmail` / `setAttributes` / `setDisplayName` / attribution id. Signed out,
    RevenueCat keeps (or makes a new) anonymous id as before.
  - Apple / Google: a code is redeemed in Apple's code sheet (RevenueCat plugin) or Apple's redeem page
    (`VITE_APP_STORE_ID`), or Google Play's redeem page with the code she typed. The code never goes to Solia Health or
    RevenueCat.
- **Decided on the device, never sent:** whether a promotion is for her (`lib/promos.js promoFor`): platform, her stage
  (`promoStageOf`: periods / ttc / preg / peri / meno from her own record), "new" = her record's first date (the free week's
  start or an earlier logged day) within 14 days. The server never learns her stage or newness.
- **What the device keeps:** `promos` (the cleaned list and when it came) and `promoHidden` (ids she hid): both record keys
  are device-only and NOT in any backup (`record.test.mjs`). The cleaner (`cleanPromo`) keeps only known fields with caps;
  anything odd drops that promotion.
- **Prices:** a phone shows a promotion ONLY with the store's own price strings for its RevenueCat offering; if the
  offering or its prices don't load, no banner at all (`promoBanner`, tested). The tiles and the purchase then use that
  offering, and the buy button and terms name the trial the store's product carries (`planLines(…, { trialDays })`). The
  web never shows a price for a promotion ("This offer is in the iPhone and Android apps"). The portal refuses a banner
  that names a price or a percentage.
- **Server side (owner-only, never health data):** `subs_promotions` (rules and banner text; a promotion's internal name is
  never public), `subs_grants` (the email an owner typed, the matching account ids, duration, note, who and when; an
  account deletion removes its id from the grant), `subs_batches` / `subs_codes` (store codes and the partner brand). Every
  grant, revoke, code upload, assignment and export is in the portal's audit log. RevenueCat gets the account id and a
  duration for a grant, never the email (`subscriptions-smoke.js`). `REVENUECAT_SECRET_KEY` is server-only, never logged
  (unit test and smoke check the log), never sent to the portal page.
- **Sentences changed so each stays literally true:** the Pro sheet (store section) adds "RevenueCat, which handles Pro for
  the stores, gets an anonymous id, or your account number if you're signed in; never your email or anything you log.";
  the sign-in step's "What signing in shares" adds the RevenueCat and free-Pro sentence; privacy.html (Draft) "Pro and
  tips" row, a new "Offers in the app" row, and the CCPA identifiers row; health-data.html's RevenueCat line;
  MONETIZATION.md §1a; the portal's footer (it now also holds subscription numbers, promotions, grants by account email
  and partner codes); native.js and purchase.js comments.
- **Store disclosures:** App Store Connect → App Privacy: **Purchases** and **User ID**, "Linked to the user", not used for
  tracking; Google Play Data safety: purchase history and **User IDs** for app functionality / account management, not
  shared (`docs/STORE-SETUP.md` §1, §2 and §6).
- **For counsel:** the grant list holds third-party-supplied emails (e.g. a clinic's patient list): a partner handing
  Solia Health a list of its patients' emails discloses that they are patients. Before the first clinic grant, counsel
  should decide the basis (the partner's own consent from each person, a data processing agreement) and whether "free Pro
  through your clinic" needs its own notice. The portal tells owners never to write anything about health in the note.
## Monthly AI allowance (2026-11-15, owner decision)

- **What changed:** Pro's AI is capped per person per calendar month (UTC): 30 "Ask with evidence" questions, 100 chat
  messages and 6 weekly write-ups (backend `config.ai.monthly` overrides). Only a delivered answer counts.
- **What the server keeps:** one row per signed-in account per month in `ai_usage` (`<account id>:<YYYY-MM>` and three
  counts). No question, answer, summary or anything she logged. The rows are deleted with the account
  (DELETE /api/accounts/me). With sign-in set up on the server, a signed-out AI request is refused (401
  sign-in-required) and nothing is forwarded. On a server with no sign-in at all, requests are counted in memory by the
  address hashed with a monthly salt and never written.
- **What the app sends:** its existing request body, plus her session token in the Authorization header when signed in.
  GET /api/ai/usage (token, no body) reads the month's counts after sign-in.
- **Statements updated to stay true:** You → AI switches ("keeps only a count of how many you've used this month, never
  what you sent"), "What Solia Health will send" (both AI sheets), the evidence "Kept" line, the sign-in disclosure
  ("If you use Pro's AI, it also counts how many questions you sent this month, never what they said."), the "no
  answer" note, and the privacy policy draft's AI row.

## The guest window (2026-11-16, owner request)

- **What changed:** where sign-in is required (the build requires it and the server has a sign-in), "Create your
  account" also offers "Try it first". She then uses the whole app, with saving, as a guest for 48 hours
  (`VITE_GUEST_HOURS`; 0 turns the window off). After that the sign-in screen appears the next time the app opens. The
  free week is unchanged (7 days from registration, guest days included). `src/lib/guest.js`, spec A11.2.
- **What the server knows about a guest:** no account, no email, no name, no session, no identifier. The app's only
  accounts request while she is a guest is `GET /api/accounts/config` ("which sign-ins do you have?"), with no body and
  no token; like any request it carries her address and app or browser type. Nothing new is sent anywhere: the window is
  kept and counted entirely on the device. e2e/guest.spec.mjs asserts that no request carried a body or a token while
  she was a guest.
- **What the device keeps:** `guestStart` (when she first tapped "Try it first"), in her record and in encrypted backups
  so a restore doesn't restart the window; `guestSeen` (the latest time this device saw while she was a guest, so a clock
  moved back doesn't extend the window) and `guestNote` (the day Home last showed the guest line), both device-only and
  never in a backup. None of it is about her health. Delete everything removes all three. Signing in clears `guestStart`.
- **Never locked out of her own data:** the screen after the window ("Your 2 guest days are up") carries the encrypted
  backup, restore and Delete everything, all usable without signing in. If the server can't be reached the app opens as
  before instead of showing that screen. Tested end to end (backup downloads, delete really deletes, both without an
  account).
- **Sentences added or changed so each stays literally true in every build mode:**
  - sign-in step (required mode only): "Or try Solia Health as a guest for 2 days before you make an account. What you
    log is saved on this device, and Solia Health's server holds no account for you." and the story line. The story
    names the free week and Pro only where the free-week gate is on ("2 days as a guest, 7 days free in all, then Pro if
    you want to keep logging."); where the gate is off nothing ends after 7 days, so it says "2 days as a guest, then a
    free account to keep going." The span ("2 days") is computed from the build's hours.
  - Home: "You're trying Solia Health as a guest. Create an account by <weekday, time> to keep going." You → Account:
    "You're trying Solia Health as a guest until <weekday, time>. Solia Health's server holds no account for you, and your
    log lives on this device."
  - the screen after the window: "Your 2 guest days are up" / "Sign in to keep going. Everything you logged is still on
    this device." / "Your log is yours with or without an account. You can save an encrypted backup of it, or delete
    everything, right here."
  - Pro's AI as a guest: "Create an account to use this. Nothing was sent." (checked before any request, so nothing is).
  - "Delete account" still says she'll "be asked to sign in again": true, because signing in ends the guest window for
    good (a later sign-out or account deletion doesn't make her a guest again).
  - terms draft §6 no longer says an account is needed "before you use it"; it describes the guest time. Privacy policy
    draft: a new "Trying the app as a guest" row. .env.example and render.yaml no longer say registration has no skip.
  - Unchanged and still true: the splash's "You sign in with Apple, Google, Facebook or email. Your account holds how you
    sign in, never your health log."; "What signing in shares"; the no-server build's sentences (no guest window there).
- **Known limit, accepted:** the window lives only on the device, so deleting everything or reinstalling lets someone
  start a new guest window. Preventing that would need a device identifier on the server, which would contradict "the
  server holds no account for you".
- **App Review 5.1.1:** requiring sign-in before features that don't need an account is a rejection risk. The guest
  window softens it: the whole app can be used first, account deletion stays in the app, and the data controls stay
  reachable without an account. `VITE_REQUIRE_SIGNIN=false` remains the one-line fallback (sign-in offered, "Continue
  without an account"), and `VITE_GUEST_HOURS` can lengthen the window up to 168 hours.
- **For counsel:** the terms and privacy drafts mention the guest time ("48 hours as of this draft"); keep that number in
  step with `VITE_GUEST_HOURS` before publishing.

## Anonymous shop tap counts (2026-11-19, docs/plans/tracking-reports.md Task 1) — one new request, ON by default, one device-only key

- **What changed:** in a build with a server and the shop flag, opening a product from the Shop page ("Visit <brand>" or
  its picture) sends `POST /api/shop/tap` with the body `{"productId":"<id>"}`. This is the first request the app makes
  **by default** that reflects something she did, so it is disclosed where she meets it (the Shop footer), in the
  privacy dashboard (a row with its own switch) and in the privacy draft. Owner decision: on by default.
- **What is sent:** the product id and nothing else. `src/lib/shopTaps.js` builds the request: no cookie
  (`credentials: "omit"`), no `Authorization` header even when she is signed in, `referrerPolicy: "no-referrer"`,
  `keepalive`, never awaited (a failure or a slow server never delays the link). e2e/shop-taps.spec.mjs asserts the
  whole body is `{ productId }` and that no token, cookie or referrer goes with it.
- **What a product id can imply:** a product belongs to a need (an ovulation test, a glucose sensor), so a single tap,
  if it were tied to a person, would hint at her situation. That is why nothing that could tie it to a person is sent
  or kept, and why the server refuses a body with any other field (400) instead of ignoring it.
- **What the server keeps:** `shop_taps` rows `{ day (UTC date), productId, brandId, taps }`: one row per product per
  day, a total. No row per request, no time of day, no address, no user agent, no account, no device id. Taps wait in
  memory **as totals** for up to 10 seconds before being written. Rows older than 400 days are dropped at the next
  write. Nothing about a tap is logged or audited. The request address is used only by the existing in-memory rate
  limiter (salted daily hash, dropped about a minute after the last request; `core/memory.js`): 30 taps a minute per
  client, 3000 overall. As with every request, the host (Render) may log the address in its own request log; the
  app's sentence says "Solia Health's own code ... doesn't keep it", which is what is true.
- **Who sees the totals:** the portal's Clicks page (`GET /api/shop/taps`, `/taps.csv`): owners see every brand; a
  partner sees only rows whose brand is one of its own (checked on the server on every read; tested in
  backend/test/shop-taps.test.mjs and e2e/portal-clicks.spec.mjs). No threshold is applied to small totals: a total of
  1 says one tap happened that day, not who tapped. **Residual risk:** an owner or partner who knows that exactly one
  named person uses the app on a given day could infer her tap from a daily total; with real traffic this is not
  possible. If the app launches to a very small group, consider showing a brand only totals of 5 or more.
- **Her control:** "Count my shop taps anonymously" (You → Privacy & your data → How this works → What can leave this
  device), on by default, a device-only key (`shopTapsOff`, never in a backup, kept across a restore). Off: no tap
  request is made at all (unit and e2e tested). Delete everything resets it to on, like every other device setting.
  **Superseded 2026-11-25 (critique-fixes Task 3): the count is now OFF by default for everyone, existing users included;
  see "Critique fixes" at the end of this file.**
  A total already added can't be removed for one person, because nothing links it to her.
- **Builds where nothing is sent:** no `VITE_API_BASE`, or the shop flag off: no request, no row, no switch.
- **Sentences added or changed so each stays literally true:**
  - Shop footer and You's Shop card, where a tap can be sent: "Matched on this device: your stage and what you log are
    never sent." (was "Matched on this device; nothing about you is sent.", which is still shown where no tap can be
    sent: no server, or her switch off), plus "When you open a product, Solia Health counts one anonymous tap for that
    product. It isn't linked to you or to anything you log. You can turn this off in You → Privacy & your data."
  - Privacy dashboard row: "When you open a product in the Shop, Solia Health's server gets that product's id and
    nothing else, and adds one to that product's total for the day. No account, no device id, no stage and nothing you
    logged goes with it." and three Details sentences (no cookie/token/referrer and 400-day totals; the address used
    only in memory; who sees the totals and how to turn it off).
  - "Every feature that can send something is off right now." is no longer shown in a server build while the tap count
    is on: the same line now reads "Turned on now: Count my shop taps anonymously."
  - Privacy draft (public/legal/privacy.html): section 3 gains a row for the tap counts; section 5's Shop paragraph no
    longer says "nothing about you is sent to us" and describes the tap total and its switch. Attorney review as before.
  - Portal footer: lists "anonymous daily totals of Shop taps per product".
  - Privacy draft, "The short version" and Section 6: "no advertising, analytics or tracking code" became "no
    advertising and no third-party analytics or tracking code", followed by a sentence naming the one count kept (the
    Shop tap totals). README.md says the same. docs/…/health-data.html gains a counsel note: confirm the anonymous
    totals are not consumer health data under the Washington / Nevada Acts, or make the count opt-in.
- **Store declarations:** `ios/App/App/PrivacyInfo.xcprivacy` already declares Product Interaction (for the host's
  request log); its purposes now include Analytics and its comment describes the tap count. App Store Connect → App
  Privacy → Product Interaction must list Analytics as a purpose too, and Google Play's Data safety form should list
  "App interactions" (collected, not shared, optional, for analytics). Data Used to Track You stays: none.

## Account and sign-in totals (2026-11-19, docs/plans/tracking-reports.md Task 2) — one new account field, one new request while signed in

- **What changed:** the account record gains `lastSeenDay`, the last UTC day the account was used, and the portal gains
  an owner-only People page (and a card on Overview) of counts built from the account records.
- **What the server keeps, exactly:** `lastSeenDay` is a date (`YYYY-MM-DD`, UTC): no time of day, no address, no
  device, no count of uses, no history (one value, overwritten). It is written on sign-in and on
  `GET /api/accounts/me`, at most once a day per account (`accounts/index.js` touchSeen). The app is never sent it
  (`publicAccount`). It is deleted with the account. Tested in backend/test/insights-people.test.mjs.
- **The new request:** before this change the app never called `GET /api/accounts/me`, so "in use" could not be known
  after sign-in. Now, while she is signed in, the app calls it once per launch (`src/lib/signinClient.js` accountSeen,
  App.jsx): the session token in `Authorization`, no body, no query, and the answer is not used. A guest, a build
  without sign-in and a build without a server send nothing (e2e/account-seen.spec.mjs). This is a presence signal tied
  to an account, which is why it is disclosed in three places (below) rather than left implicit.
- **What an owner sees (`GET /api/insights/people`, owner only; a partner gets 403):** total accounts, new accounts per
  day for 30 days, new in 7 / 30 days, used today / in 7 / in 30 days, and accounts by sign-in method. Numbers and
  dates only: no email, name, account id or list of people (the test checks every value in the answer is a number or
  a date). **Residual risk:** with very few accounts a count can describe one person (for example "1 account, used
  today"). Owners already hold the account records on the server, so this page gives them nothing they could not
  already read; partners never see it.
- **Sentences added or changed:**
  - sign-in step, "What signing in shares": "Solia Health's server keeps your account: how you signed in, your email,
    your name if the service shares it, when you made the account and the last day you used your account (a date, not
    a time). Never your health log." and the new item "While you're signed in, Solia Health tells its server the
    account is in use when the app opens. That request carries your sign-in and nothing from your log."
  - You → Privacy & your data → Other connections: "...when you made the account and the last day you used your
    account (a date, not a time; the app tells the server the account is in use when it opens). Never your health log."
  - Consent step (`serverSees`): "...your email and your name if the service shares it, and the last day you used your
    account. It keeps no profile of you..."
  - Privacy draft, Section 3 "Your account (sign-in)": names the last day used and what the dates are used for.
  - Portal footer: adds "counts of accounts and sign-ins".
- **Store declarations:** no new data type: the account identifier (User ID), email and name are already declared as
  linked. The last-day-used date is part of that account record.

## Affiliate results in the portal (2026-11-19, docs/plans/tracking-reports.md Task 3) — business totals only; nothing about any user

- **What changed:** an owner-only Affiliates page: Solia's own tap totals (above) beside what Impact reports per
  campaign (clicks, actions, sale amount, commission), and the totals of an Amazon Associates earnings report the owner
  uploads. `backend/src/modules/insights/{impact,amazon,affiliates}.js`.
- **Whose data:** none of it is a user's. Impact's and Amazon's reports describe links and sales in aggregate; they hold
  no Solia Health account, device or health field, and nothing from the app is sent to either network by this feature
  (the server only reads). The app's links are unchanged: an affiliate link still carries nothing about her.
- **What is sent out:** `GET` requests from the server to Impact's API with the owner's Account SID and Auth Token
  (HTTP Basic) and a date range. Nothing else.
- **Secrets:** `IMPACT_AUTH_TOKEN` is read from the environment, used only in the `Authorization` header to Impact's
  host, never logged (errors are fixed categories), never returned to the portal (tested), never on disk.
- **What is kept:** `insights_amazon` = one row per day `{ day, items, revenue, earnings }` from the uploaded report
  (product names, ASINs and tracking ids are read past and dropped; tested), and when it was uploaded and by which owner.
  Impact's numbers are held in memory for 15 minutes and never written. A brand's `impactCampaignId` is an owner-only
  field that is never part of the published catalog (tested).
- **Access:** every route is owner-only on the server; a partner gets 403 (unit, smoke and e2e tested).
- **No user-facing sentence changes.** Portal footer adds "affiliate network totals".

## Weekly owner report; Fitbit, Garmin and Whoop how-to (2026-11-19, docs/plans/tracking-reports.md Task 4)

### The weekly report — business totals to the owners; nothing about any user

- **What it is:** an email every Monday 14:00 UTC (and on demand from the portal) to the owners (`ADMIN_EMAILS`, or
  up to 10 addresses an owner sets). `backend/src/modules/insights/{weekly,report}.js`.
- **What it is built from:** one JSON of totals (`buildTotals`): account counts (total, new, used, by sign-in method),
  RevenueCat's overview numbers if configured, shop tap totals and the five most-opened products (names of products and
  brands), Impact and Amazon totals if present, counts of partner applications and products waiting, and the month's AI
  use summed over all accounts. Rows are reduced to counts before they reach the builder: accounts are passed as
  `{ provider, createdAt, lastSeenDay }` only, AI usage rows lose their account id, applications as `{ status, at }`.
  The unit test checks every key of the JSON against an allowlist and that it contains no "@" and no account id, and
  that an email address typed into a product name is neutralised.
- **Who receives it:** (1) **Anthropic**, when `ANTHROPIC_API_KEY` is set: the totals JSON and a fixed system prompt,
  through the ai module's existing client (model from config, effort low, the server-side refusal fallback), to write
  a summary of at most about 160 words. No personal data and no health data is in it. Anthropic's retention applies to
  it as to any API request. A refusal, an error, a truncated or unusable answer (too short or long, or containing a
  link or an address) falls back to the plain template. (2) **Resend**, to deliver the email to each recipient.
  (3) The recipients. The email always carries the numbers themselves under the summary, and the line "Totals only; no
  personal or health data."
- **Never twice:** the week's slot is written to `insights_weekly` in `DATA_DIR` before the emails go out; a restart
  or a second look that hour sends nothing (tested, including a second server on the same directory). Without a
  persistent disk the stamp is lost on a redeploy, and a redeploy between Monday and Thursday sends the week again.
- **Logs:** never an address or the report's text; a failed send logs a count and a category. A development server
  without `RESEND_API_KEY` logs only the subject.
- **Access:** settings, preview and send are owner-only on the server; a partner gets 403 (tested).
- **Portal sentences:** "Totals only; no personal or health data. The report is built from counts: nothing in it is
  about one person, and the server holds no health data. To write the summary the totals are sent to Anthropic, and
  the email is delivered by Resend." Footer adds "a weekly report of those totals".
- **Privacy draft:** no change needed for users: nothing about a user is sent. Anthropic and Resend are already listed
  as service providers; their new use here involves business totals only.

### The devices list — one row hidden, one how-to added; no new request, nothing new leaves the device

- **What changed:** the "Fitbit · Garmin · Whoop" (Terra) row is shown only where it can do something: the server
  reports Terra configured, a Terra connection already exists on the device (so it can still be synced or
  disconnected), an unconfirmed disconnect is waiting, or the demo build. Elsewhere it is hidden instead of showing
  "Not set up yet". Home's older Wearables panel follows the same rule.
- **Added:** a "Fitbit, Garmin or Whoop?" disclosure under the device list: three steps per brand to turn on sharing
  with Apple Health (iPhone) or Health Connect (Android) in the brand's own app and then connect that source in Solia
  Health. That path is read on the phone by the app and never involves Solia Health's server or Terra, which is why it
  is the privacy-preferred one.
- **Sentences shown (iPhone wording; Android says Health Connect, a browser names both):**
  - "Their own apps can share your readings with Apple Health, and Solia Health reads them from there, on your
    iPhone. Solia Health's server is never involved this way."
  - per brand: "Open the Fitbit app / the Garmin Connect app / the WHOOP app and go to its settings." "Look for Apple
    Health there and turn on sharing for sleep and heart rate." "Come back here and connect Apple Health in the list
    above."
  - "On an iPhone, the Fitbit app may not offer Apple Health. If it isn't in the settings, Fitbit can't share this way
    on an iPhone." (iPhone and browser only)
  - "What doesn't come through: Garmin and Whoop don't share HRV this way, so HRV stays empty for them. Sleep and
    heart rate come through when the brand's app shares them."
  - "Menu names change from time to time. In the brand app's settings, look for Apple Health. If it isn't there, that
    app can't share this way on your phone."
- **Vendor facts these sentences rest on (re-check before each release; none could be checked from this container):**
  the Fitbit app shares with Health Connect on Android and has not offered Apple Health sharing on iPhone; Garmin
  Connect and WHOOP can share sleep and heart rate with Apple Health and with Health Connect; neither shares HRV that
  way. The wording is hedged ("may not", "when the brand's app shares them", "if it isn't there") so that a vendor
  change makes it less specific rather than false, except the HRV sentence, which states a fact and must be re-checked.
- **Catalog text:** the bundled Garmin product line no longer says it "connects through the Fitbit · Garmin · Whoop
  row" (false where the row is hidden); it now says its app can share sleep and heart rate with Apple Health or Health
  Connect. The seed was regenerated; a portal catalog already imported keeps its own copy until an owner edits it.

## Launch tools (2026-11-19, docs/plans/launch-tools.md)

### Task 1: the portal's Readiness page — settings by name only; one time in memory; nothing about any user

- **What it shows (owners only):** one row per thing the server depends on (AUTH_SECRET, ADMIN_KEY, ADMIN_EMAILS,
  email, each sign-in provider, AI, RevenueCat, Impact, Oura, storage, the mounted modules) as Ready / Not set up /
  Problem, with the NAMES of the variables to set. `backend/src/modules/insights/readiness.js`.
- **Secrets:** the page and `GET /api/insights/readiness` carry variable names and fixed sentences only. No value, not
  even part of one, is returned, logged or shown (`backend/test/insights-readiness.test.mjs` and
  `e2e/portal-readiness.spec.mjs` search the answers and the log for the values they set).
- **No outbound calls on load:** presence and shape checks only. Two owner buttons make the only live checks: "Send me
  a test email" (one email to the signed-in owner through Resend) and "Check storage" (a temp file written, read back
  and deleted in the data directory). Nothing calls Anthropic, RevenueCat, Impact, Oura or a sign-in provider.
- **"Last request from an app origin":** `backend/src/core/appSeen.js` keeps ONE timestamp in memory: the time of the
  last request whose Origin is one CORS allows and is not the server's own. Not the address, the origin, the path or
  anything else; nothing on disk; cleared by a restart. It is not about any one person.
- **New stored row:** `server_starts` (`{ key, firstAt, lastAt, count }`), so the page can tell whether data written
  before this server start is still there (a persistent disk). No personal data.
- **Portal sentences:** "Only variable names are shown: a secret's value never leaves the server." · "These are
  presence and shape checks: opening this page calls no other service. The two buttons below are the only live
  checks." · "Only the time is kept, in memory: no address, and it is forgotten on a restart."

### Task 2: AI spend estimate, budget and alert — daily totals only; nothing about any user or request

- **What the server now keeps:** `ai_spend`, one row per UTC day per kind (ask, evidence, chat, weekly, report):
  `{ day, kind, requests, input, output, cacheWrite, cacheRead, searches }`, summed from each API response's `usage`
  (`input_tokens`, `output_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens`,
  `server_tool_use.web_search_requests`). No account id, address, time of day, question, answer or summary
  (`backend/src/modules/ai/spend.js`; `backend/test/ai-spend.test.mjs` reads the file back). Deleted after 400 days.
  Also `ai_spend_settings`: the owner's prices, the budget and the month's two "alert sent" markers.
- **Nothing new leaves the device and nothing new goes to Anthropic.** The budget alert goes to the weekly report's
  recipients through Resend and holds the month's estimate, the budget and the projection only.
- **Every amount is labelled an estimate**, the prices and their last edit are shown, and the page says "Estimate
  only: token totals multiplied by the prices shown. Anthropic's console is the bill of record." No automatic
  shut-off: "Nothing is switched off when the budget is passed. The per-person monthly caps remain the hard limit."
- **"Per person"** is the month's estimate divided by the number of `ai_usage` rows for the month: a count of accounts,
  never a list.
- **Statements updated to stay true** (each used to say the server "keeps only" the monthly count):
  - You → Solia Health's AI: "Both are off until you turn them on. Solia Health's server passes a request on and never
    keeps what you sent. It keeps two counts: how many you've used this month, and a daily total of how much AI
    processing everyone's requests used together, which isn't linked to you. Turning one off clears what it kept on
    this device."
  - "What Solia Health will send" (both AI sheets): "… Solia Health's server never keeps the text. It keeps two counts:
    how many you've sent this month, and a daily total of how much AI processing everyone's requests used together,
    which isn't linked to you. Nothing else from your log is sent."
  - Ask with evidence, "Kept": "Solia Health's server never keeps the question. It keeps how many questions you asked
    this month, and a daily total of how much AI processing everyone's requests used together, which isn't linked to
    you. Anthropic keeps the request for a limited time under its own terms."
  - `public/legal/privacy.html`, AI row: "… It keeps two kinds of count: how many questions, chat messages and
    write-ups each signed-in account used this month, to apply the monthly allowance (deleted with the account); and,
    to estimate what the AI costs us, a total per day and per kind of request of how many requests, tokens and web
    searches were used by everyone together. Those daily totals are not linked to any account or request and are
    deleted after 400 days."
  - Portal footer adds "which settings are in place on the server, an estimate of what the AI costs from daily token
    totals".
- **The weekly owner report** adds one line under AI USE: the estimate for the week and the month so far, and the
  share of the budget (totals; the allowlist test covers the four new keys).

### Task 3: feedback — the first free text she can send to the server; one new request, only on her Send

- **What changed:** You → Help (a new card: four short answers, each true of the build; `helpItems` in
  `src/lib/feedback.js`) and, in a build with a server, "Send feedback" / "Report a problem" (one sheet, two kinds;
  `src/components/Feedback.jsx`). A build without a server shows the answers and, if `VITE_SUPPORT_EMAIL` is set, a mail
  link only, and makes no request.
- **What is sent, and when:** only when she presses Send: `POST /api/feedback` with exactly
  `{ kind, message, build, platform, language }`, plus `{ reply: true, email }` only with "It's OK to reply to me" on
  (shown only while signed in with an email; off by default). The sheet's "What will be sent" list is built from that
  same object (`previewRows(payload)`), and `e2e/feedback.spec.mjs` compares the request body with the preview and
  checks nothing is sent before Send. Without reply the request carries no sign-in token (even when she is signed
  in), no cookie and no referrer. With reply her token goes in the Authorization header.
- **Nothing from her log**: no stage, module, device id or account id is in the payload; the server's whitelist
  (`validateFeedback`) drops every other field before anything is stored (`backend/test/feedback.test.mjs`).
- **What the server keeps** (`feedback` collection): `{ id, day, kind, message, build, platform, language, status,
  handledDay }` — `day` is the UTC date it arrived, no time of day — and only with reply `{ reply, email, accountId }`,
  where the email is her ACCOUNT's (the body's must match it). Kept 365 days, then deleted (on every write and read,
  and hourly). A message linked to an account is deleted with the account. The address is used in memory for the rate
  limit only (salted hash, about a minute). Never logged: `/api/feedback` has its own JSON parser so an unreadable
  body is not logged by Express; failures log a fixed category.
- **Who sees it:** the portal's owners only (Feedback page: newest first, filters, mark handled, delete, a mailto
  link only where she allowed a reply; the account id is never shown). The Overview and the weekly report carry the
  COUNT of open messages; the text is never given to Anthropic or put in an email.
- **The risk this adds:** it is free text. She is told "Please don't include health details. Nothing from your log is
  attached." above the box, but whatever she types is stored as written, so the `feedback` collection may hold health
  details. The portal says to treat messages as private; `public/legal/health-data.html` has a counsel note; the iOS
  privacy manifest declares Customer support (linked).
- **New and changed sentences (verbatim):**
  - Sheet: "Please don't include health details. Nothing from your log is attached." · "It's OK to reply to me" ·
    "Off: we can't tell who sent it. On: your account email (…) is sent with it so we can answer, and it's kept with
    your account." · "What will be sent" · "Exactly this, and only when you press Send:" · "Solia Health's team reads
    it. It's kept for 365 days, then deleted."
  - Preview foot, reply off: "Nothing else: nothing from your log, no life stage, no device id, and no sign-in, so
    Solia Health can't tell who sent it. Like any request, it shows your device's internet address and app or browser
    type; Solia Health's code uses the address only in memory, to limit repeated requests, and doesn't keep it."
  - Preview foot, reply on: "Nothing else: nothing from your log, no life stage and no device id. It's sent with your
    sign-in, so Solia Health's server links it to your account and deletes it if you delete your account. Like any
    request, it shows your device's internet address and app or browser type; Solia Health's code uses the address
    only in memory, to limit repeated requests, and doesn't keep it."
  - You → Privacy & your data → What can leave this device, new row "Feedback you send" (state "When you send one"):
    "Only when you press Send in You → Help: your message, whether it's feedback or a problem, the app version, web,
    iOS or Android, and the app's language. Nothing from your log is attached. Your account email goes with it only
    if you turn on "It's OK to reply to me"." Details: "It's the one place you can type free text that goes to Solia
    Health's server. Whatever you type is sent as you wrote it, so please don't include health details: if you do,
    they are stored with your message." · "Solia Health's team reads it in a private page. It's kept for 365 days,
    then deleted. Without "It's OK to reply to me" it's sent with no sign-in and isn't linked to your account. With
    it on, it's linked to your account and deleted when you delete your account." · "Like any request, it shows your
    device's internet address and app or browser type. Solia Health's own code uses the address only in memory, to
    limit repeated requests, and doesn't keep it. Feedback is never sent to the AI."
  - The list's intro now ends "…or you take it out yourself as a backup, file or summary, or type it into feedback
    you send." The "server" line under "Other connections Solia Health makes" now shows in every build with a server.
  - Splash promise: "Your health log lives on your device. Nothing about your health leaves it unless you turn on a
    feature that tells you exactly what it sends, or you write it in a message you send us." (the last clause is new)
  - Sign-in disclosure (`serverSees`) adds: "If you send feedback from You → Help with "It's OK to reply to me" on,
    it keeps that message with your account."
  - You → Account: "Your account holds how you sign in, your email and your name if the service shared it, and any
    feedback you sent with "It's OK to reply to me" on. Your health log stays on this device."
  - Delete account confirmation: "This deletes your account from Solia Health's server: your sign-in email, name and
    how you signed in, your monthly AI use counts, and any feedback you sent with "It's OK to reply to me" on. …"
  - `public/legal/privacy.html`: the short version gains "…, or you write it in a message you send us (Section 3,
    "Feedback you send")", and Section 3 gains the row "Feedback you send (only when you press Send in You → Help)".
  - Portal footer: "…and the feedback people send from the app. Nobody's health log is ever shown or stored here.
    Feedback is free text: people are asked not to include health details, but a message may hold what its writer
    chose to type, so treat it as private." (it used to say the portal never shows or stores anyone's health data)
- **Help answers** rest on these build facts: the free-week gate is on only where a store is connected; Pro is sold
  only through the App Store / Google Play; deleting the account does not call the store; the log is on the device;
  Apple Health / Health Connect are read on the phone; Oura goes through the server. The store's menu names are not
  given (they change).

### Task 4: store-submission checks — copy and layout only; no new request, nothing new leaves the device

- "Restore purchases" moved up in the Pro sheet (directly under the plan tiles). No behaviour change.
- The delete-account confirmation gained two sentences, both true of the build: "It can't be undone. It doesn't
  cancel a Pro subscription: cancel that in the App Store or Google Play." (`DELETE /api/accounts/me` removes the
  account, its sessions, its AI counts and its linked feedback, and never calls a store or RevenueCat.)
- Not changed, and worth an owner's look: a free Pro grant an owner made BY EMAIL in the portal keeps that email in
  the grant list after the account is deleted (the grant row only drops the account id). The confirmation's "your
  sign-in email" is true of the account record; the grant list is the owner's own record.

## Meal photos (2026-11-19, docs/plans/meal-photos.md) — the second thing that can leave the device by her own Send

> **WITHDRAWN 2026-12-23.** Kept as a record; none of it describes the current build. See "2026-12-23: Meals withdrawn" at the end of this file.

Owner-approved widening of CLAUDE.md's first hard rule, which now reads: "Health data never goes to a server, except
the opt-in, previewed AI summary and the opt-in, previewed meal photo she chooses to send". Nothing else widened.

### What is new
- **A switch**, You → Solia Health's AI → "Meal photos": Pro (`plan.js aiMealPhotos`), the ai flag, a server, and a
  life stage that offers Meal notes. Off by default (`aiPrefs.meals`, device-only, present only when true).
- **One new request**, `POST /api/ai/meal`, made only when she presses Send in "What Solia Health will send".
  Body: `{ image: { media_type: "image/jpeg", data: <base64> } }` and nothing else. Her session token rides in the
  Authorization header, as for every Pro AI request. No log, stage, note, meal chip, name or date is in it
  (`src/lib/mealPhoto.js photoBody`, `src/lib/aiClient.js mealSend`; e2e/meal-photos.spec.mjs compares the posted
  bytes with the previewed picture).
- **On the device before anything is sent**: the picked file is redrawn on a canvas, at most 1024 px on the long side,
  and saved again as a JPEG at quality 0.8 (`components/ai/MealPhoto.jsx downsizePhoto`). A redrawn picture carries no
  EXIF block, so no location, time or device model is in what is sent (the e2e spec checks there is no "Exif" marker).
  What IS sent is everything visible in the picture, which is why the sheet says "Photograph only the food."
- **The server** (`backend/src/modules/ai/meal.js`): checks it is a JPEG, PNG or WebP by its first bytes and at most
  1 MB, forwards it to Anthropic, cleans the answer, returns it. It writes nothing to disk about the photo or the
  answer and logs only a failure's kind. Kept: `ai_usage.<account>:<month>.meal` (a count, default cap 60 a month,
  deleted with the account) and the day's `ai_spend` row for kind `meal` (token totals, not linked to anyone).
  `backend/test/ai-meal.test.mjs` reads the data directory after a request and finds only those two files.
- **Anthropic** receives the photo and keeps it for a limited time under its own terms, as it does the other AI
  requests. [Counsel / owner: confirm the agreement's retention and no-training terms cover images.]
- **On the device afterwards**: only what she saves: `bodyLog[day].meals[i].est = { items: [{ name, portion, low,
  high }], sure }`, in the record and in backups (encrypted backups included) like the rest of the meal note. The
  picture exists only in the Meals sheet's memory between choosing it and Send / Cancel; Solia Health keeps no copy.
  The camera app or photo library may keep its own copy; the app says so.
- **Who else reads `est`**: nobody. `mealCounts`, the "Energy after meals" pattern, the AI summary (`meals` counts) and
  the appointment PDF use the fixed chips only (`src/lib/mealPhoto.test.mjs` "nothing else reads an estimate").
- **Native**: iOS `Info.plist` gains `NSCameraUsageDescription`; `PrivacyInfo.xcprivacy` declares Photos or Videos
  (linked, not tracking, app functionality). Android needs no new permission for a file input's camera capture
  [unverified on a device].

### Sentences made true (each was false or incomplete once a photo can be sent)
| Where | Before | Now |
|---|---|---|
| Meals sheet footer | "No calories, no photos, no scores. Kept on this device and in your backups, like the rest of your log." | Unchanged in a build that cannot offer Meal photos (no ai flag or no server). Otherwise, switch off: "No scores and no targets. No photos or calorie estimates unless you turn on Meal photos in You → Solia Health's AI. Kept on this device and in your backups, like the rest of your log." Switch on: "No scores and no targets. A photo goes only when you tap Send, and Solia Health doesn't keep it. Foods and calorie ranges you save are estimates, kept on this device and in your backups, like the rest of your log." |
| You → Modules, Meal notes row | "Note what kind of meal it was and how your energy felt after. No calories, no photos, no scores." | Unchanged without AI in the build; otherwise "Note what kind of meal it was and how your energy felt after. No scores and no targets. No photos or calorie estimates unless you turn on Meal photos." |
| You → Solia Health's AI, under "Exactly what the summary holds" (AI_COPY.offLine) | "Both are off until you turn them on. […] Turning one off clears what it kept on this device." | "Each of these is off until you turn it on. […] Turning the write-up or the chat off clears what it kept on this device." (Turning Meal photos off keeps saved estimates, and its own row says so.) |
| Registration, "What Solia Health's server sees" (serverSees, sign-in builds) | "If you use Pro's AI, it also counts how many questions you sent this month, never what they said." | "If you use Pro's AI, it also counts how many questions and meal photos you sent this month, never what they said or showed." |
| Delete everything, "what can't be pulled back" (consentDetails / wipeMore in lib/disclosures.js) | "questions already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms" | "questions and meal photos already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms" |
| public/legal/privacy.html, after the Section 3 table | "We do not collect your precise location, contacts, photos, advertising identifier or browsing activity on other sites." | "We do not collect your precise location, contacts, photo library, advertising identifier or browsing activity on other sites. The only photo that ever reaches us is a meal photo you choose to send with Meal photos (see the table above); our server passes it on and does not keep it." |
| privacy.html Section 3 table | (no row) | new row "Meal photos (opt-in, Pro)" |
| privacy.html: service providers; Delete everything; California table | "Anthropic (AI Features you turn on)"; "AI questions already sent"; "AI questions you send, weekly-count flags, …" | each now also names meal photos |
| public/legal/health-data.html | (not listed) | Section 1 row, Section 3 Anthropic line, the deletion sentence, and a counsel note: a meal photo plus a calorie estimate is likely consumer health data and is sent to Anthropic through our server |
| docs/CYRA-BUILD-SPEC.md §3.5 "Never" | listed calories, foods, amounts and photos without exception | names the one owner-approved exception |

### Sentences checked and left as they are (still literally true)
- Splash: "Your health log lives on your device. Nothing about your health leaves it unless you turn on a feature that
  tells you exactly what it sends, or you write it in a message you send us." Meal photos is such a feature.
- "What can leave this device" intro: "Nothing about your health leaves this device unless a row below says On, …":
  the list gains the row "Meal photos" (On / Off), so it stays true.
- "Your account holds how you sign in, never your health log." The account row gains only the `meal` count.
- You → Modules, Meal notes "What each one adds": "… An AI summary, if you use one, holds counts only." Still so.
- The appointment PDF's "(no foods, amounts or calories)": the PDF section is built from the chips only.
- "What Solia Health will send" for the write-up, chat and evidence ("Nothing else from your log is sent."): those
  bodies are unchanged.

### New sentences (all in src/lib/mealPhoto.js MEAL_COPY and src/lib/privacyFlows.js)
- Switch: "When you choose a photo in Meal notes, Solia Health makes it smaller on this device, shows you the exact
  picture, and sends it only when you tap Send. It goes through Solia Health's server to Anthropic, maker of the Claude
  AI, which keeps it for a limited time. Nothing from your log goes with it. Solia Health's server never keeps the
  photo or the answer. Turning this off stops photos; estimates you already saved stay in your meal notes until you
  remove them."
- Sheet lead: "Exactly the photo below goes through Solia Health's server to Anthropic, maker of the Claude AI, which
  keeps it for a limited time. Solia Health's server never keeps the photo or the answer. It keeps two counts: how many
  photos you've sent this month, and a daily total of how much AI processing everyone's requests used together, which
  isn't linked to you."
- Sheet: "Made smaller on this device: W × H pixels, about N kB. It was saved again as a new JPEG, which leaves out the
  camera's hidden details, such as where and when it was taken." / "Nothing from your log: no stage, no notes, no meal
  details." / "Your sign-in goes with the request, so Solia Health's server can count it toward this month." (shown
  only while she is signed in) / "Photograph only the food. Everything in the picture is sent, so leave out faces,
  papers and screens."
- After the answer: "Solia Health doesn't keep the photo, on this device or on its server. If you took it with your
  camera or picked it from your library, that copy is yours to keep or delete."
- Privacy list row "Meal photos": "Each photo you choose to send from Meal notes, made smaller on this device first,
  with nothing from your log. You see exactly what will be sent first. It goes through Solia Health's server to
  Anthropic, which keeps it for a limited time. Solia Health's server doesn't keep the photo or the answer." Details:
  "Only the foods, portion words and calorie ranges you save are kept, in that meal note on this device and in your
  backups. Solia Health keeps no copy of the photo." / "Turn it on or off in You → Solia Health's AI. Turning it off
  stops photos; estimates you saved stay in your meal notes until you remove them."
- Failures, each saying what did and did not go: a 401 / 413 / 415 / 429 from Solia Health's server is answered AFTER
  the server received the photo, so those lines say "nothing went to Anthropic", never "nothing was sent". Only the
  checks made on the device (guest, offline, a file that is not a picture, Cancel) say "Nothing was sent."

## Visible features (2026-11-19, docs/plans/visible-features.md)

### Task 1: Ask Solia on Home; the write-up where she already looks — no new request, one device-only key

- **What changed.** Home has an "Ask Solia" card under the hero (`components/ai/AiParts.jsx` AskSoliaCard, state from
  `lib/aiFeatures.js` askCard). It is a way in to two existing features and adds no AI logic: "Ask" opens Mind →
  Journey's "Chat about your log" with her question typed into that card's own box, "Ask with evidence" opens that
  card the same way. The question is NOT sent: the chat's "Preview and send" / the evidence card's "Review and send"
  and the "What Solia Health will send" sheet are still the only way anything goes (e2e/ask-solia.spec.mjs asserts no
  POST to `/api/ai/*` after either button, and none before Send in the sheet).
- **The card makes no request.** It does not ask the server whether AI is set up (the existing check still runs only
  from the chat and write-up cards, after she turned them on). So "Coming soon" shows when the build has no `ai` flag
  or no server, or when this session already heard from the server that AI isn't set up; on a server whose AI isn't
  set up, a person without Pro sees the Pro line until then (the same as You's existing locked card).
- **New sentences, each true of the build:**
  - "Nothing is sent from here. The next screen shows exactly what would go, and only your Send sends it." (the box
    state: the card navigates and types; every send is previewed in the sheet first)
  - "Chat about your log is off." with the link "Turn on in You → Solia Health's AI" (Pro, her chat switch off; the
    link opens that card and turns nothing on)
  - "With Pro, ask about your own log or get answers that cite their sources. Nothing is sent until you've seen it
    and tapped Send." (no Pro)
  - "Solia Health's AI is part of Pro and needs an account." with the existing "Create account" (a guest)
  - "Solia Health's AI isn't connected in this build yet, so there is nothing to ask here for now." (Coming soon)
  - "Ask Solia is hidden. You can bring it back from You." / "Ask Solia is back on Home."
- **One device-only key:** `askCardOff` (true once she hides the card with ×). A display choice, nothing about her
  health; `DEVICE_ONLY` and `NOT_IN_BACKUP` (never in a backup file, kept across a restore). You has the switch
  "Ask Solia on Home" to bring it back.
- **The weekly write-up** (when she has one: Pro, her switch on, a write-up kept on this device) also shows on Home
  under Today's insight (read-only, the same text and the same "Written by Solia Health's AI …" and "Associations to
  raise with your clinician, not a diagnosis or medical advice." footers) and leads the Patterns page; without one
  the Patterns card keeps its place. Nothing new is stored or sent: it is the same `aiWeekly` (device-only, never in
  a backup), cleared when she switches the write-up off.

### Task 2: Shop entry points — no new request, one device-only key

- **What changed.** The header's bag icon is a labelled "Shop" pill; the "+" sheet has a "Shop by need" row at the
  bottom; the first time this device lands on Home a one-time note "New: Shop by need" shows under the pill ("Got it"
  closes it; it also leaves when she opens the shop or leaves Home). All three only open the existing Shop page.
  Ported from `feature/shop-findable-visuals` (084da80), the entry points only: no Home shop card, no product
  illustrations, no "Illustration" tag.
- **One device-only key:** `shopHint` = `{ home, coach }` (`lib/shop.js` cleanShopHint): `coach` is true once the note
  has shown. `home` is unused here (kept so the key has the same shape as on that branch). `DEVICE_ONLY` and
  `NOT_IN_BACKUP`; nothing about her health; never sent.
- **Header on a narrow phone (under 375px):** her name's chip is not drawn, unless it also says "sharing counts ✓"
  (then it stays, so that statement is never hidden). Her name is in Home's greeting. No sentence changed.
- No privacy sentence changed. "the shop never shows in insights, Patterns or Home" (e2e/shop.spec.mjs) still holds:
  the pill is in the header, not in a Home card.

### Task 3: You as a short menu — where things are found, not what they do; no new request, no new key

- **What changed.** You shows the stage card and seven rows (`lib/youMenu.js`): Your profile, Privacy & your data,
  Solia Health's AI, Plan & account, Devices & reminders, App settings, Help & about. Each opens a page inside the You
  tab (`#/you/<slug>`). Every card keeps its id, controls and sentences; none was removed. The card JSX in
  `screens/YouScreen.jsx` is byte-for-byte what it was (the pages only place it).
- **Solia Health's AI has its own row**, so "Turn it on or off in You → Solia Health's AI." (privacy list), "Turn on in
  You → Solia Health's AI" (Home) and "Unless you turn it off (You → Privacy & your data → …)" (privacy.html) are the
  taps they name. Privacy & your data also links to the AI page: "Solia Health's AI has its own page: its switches,
  and exactly what each one sends."
- **Sentences changed so the path they name is the path on screen** (old → new):
  - privacy list, encrypted cloud backup: "…or delete it in You → Account." → "…in You → Plan & account."
  - privacy list, account row; sign-in disclosure; "what stays" after Delete everything: "You → Account" → "You →
    Plan & account" (`lib/privacyFlows.js`, `lib/signin.js`, `components/DataControls.jsx`)
  - feedback: "Only when you press Send in You → Help: …" → "…in You → Help & about: …" (`lib/feedback.js`); the
    sign-in disclosure's "If you send feedback from You → Help with …" → "…from You → Help & about with …"
    (`lib/disclosures.js`)
  - Help answers: "Open You → Data sources and connect …" / "…connected from You → Data sources" → "You → Devices &
    reminders" (`lib/feedback.js`)
  - toasts: "…resume it in You → Data sources to sync again." → "…in You → Devices & reminders to sync again.";
    "Hidden. Connect a device any time from You → Data sources." → "…from You → Devices & reminders."; "Getting
    started is hidden. You can bring it back from You." → "…bring it back in You → App settings."; "Ask Solia is
    hidden. You can bring it back from You." → "…in You → App settings."; "Hidden for today. You can create your
    account any time in You." → "…any time in You → Plan & account."
  - Getting started, backup step: "Open You and choose Encrypted backup …" → "Open You → Privacy & your data and
    choose Encrypted backup …"; its button "Open You" → "Open Privacy & your data" (it opens that page).
  - `public/legal/privacy.html` (three places): "(You → Account, or Delete everything)" → "(You → Plan & account, or
    Delete everything)"; "only when you press Send in You → Help" → "…in You → Help & about"; "Delete your account in
    the app at any time (You → Account)" → "(You → Plan & account)". Wording of a path only; an attorney should still
    see the page before it is published, as before.
  - Portal (owner-facing): "What people sent from the app's You → Help" → "…You → Help & about"; readiness line "The
    support address shown in You → Help." → "…You → Help & about."
- **Kept on purpose:** "you can change it in You" (the PCOS question at registration; true: You → Your profile);
  "Your settings, your plan, backups, privacy choices and Delete everything are all here." (the You tip; true of the
  menu's pages); every "You → Privacy & your data" and "You → Solia Health's AI".
- **New control, same key:** App settings has "Voice guide in practices", the same device-only `practiceVoice` the
  switch inside a practice sets ("Reads each step of a Mind practice aloud. The same switch is inside every practice."),
  shown only where this device can speak. Nothing is recorded or sent.
- **History:** opening a page adds a browser history entry with the page's hash; nothing is sent (a hash never
  leaves the browser), and the hash names a page, never anything about her.

## Critique fixes (2026-11-25, docs/plans/critique-fixes.md)

### Task 1: one plan message, a simpler header
- **Header:** brand, plan badge, Shop, settings, on one row at 320px and 390px. Her name's chip is gone (her name is in
  Home's greeting), so " · sharing counts ✓" is no longer drawn anywhere in the header; whether weekly counts are shared
  is said by that switch itself ("✓ On" / "Turn on") on You → Privacy & your data, where it lives. The palette button is
  gone; the same stage palettes are picked in You → App settings (`#you-palette`, same `palIdx` key, same backup rules).
- **Home:** no free-week bar and no "Pro · 7-day free trial" note; the header's plan badge ("Free week · 3 days left",
  accessible name "Free week · 3 days left. Open plans.") is the one plan message. Record key `proChip` is kept (device-only,
  never in a backup) so older records still load; nothing writes it any more. The guest line shows only in the guest
  window's last 12 hours. Nothing is sent by any of this; no privacy sentence changed.

### Task 2: Home has one first job
- **Order and folding only:** Quick log under the hero; the rest of Home in one group "More for today". Nothing removed.
- **New record key `homeMore`** (true while that group is open): device-only, never in a backup, never sent; a restore
  keeps this device's value.
- New visible sentences (no data flow): "No cycle yet" in the ring with no period start; "It sharpens as you log your
  periods." (and, where the build offers a source, "A watch or ring adds temperature, which often rises after
  ovulation.") under "Based on your sign-up answer"; for Trying to conceive, "Solia Health is not a contraceptive." on Home,
  beside the Calendar's legend and in the empty fertility summary. See docs/CLINICIAN-REVIEW.md "Critique fixes".

### Task 3: privacy defaults (shop tap count opt-in; calories hidden by default)
- **Anonymous shop tap count is OPT-IN.** New device-only key `shopTapsOn` (never in a backup, kept across a restore):
  nothing is sent until she turns "Count my shop taps anonymously" on, in You → Privacy & your data or in the Shop page's
  footer ("Help Solia Health see which products people open?" / switch "Count my taps anonymously"). The older key
  `shopTapsOff` still loads but is no longer read, so EVERY existing user starts with the count off: the old key could
  not tell an explicit "on" from the default, so no earlier "on" is carried over (deviation from the brief's "may stay
  on", in the stricter direction). Delete everything resets it to off. The request itself is unchanged.
- Sentences changed (old → new):
  - privacy list Details: "…Turn this off here and nothing is sent when you open a product." → "…It is off unless you
    turn it on; while it is off, nothing is sent when you open a product."
  - Shop footer (while on): "…You can turn this off in You → Privacy & your data." → "…You can turn this off here or in
    You → Privacy & your data."; new footer offer "Help Solia Health see which products people open?" + "Count my taps
    anonymously".
  - toast: "Shop taps are counted anonymously again." → "Shop taps are now counted anonymously from this device."
  - `public/legal/privacy.html`: "Anonymous shop tap counts (on unless you turn them off)" → "(off unless you turn them
    on)"; "…the Shop tap totals described in Section 3, which you can turn off." → "…only if you turn it on, and you can
    turn it off again."
  - portal Clicks page note (`backend/public/portal/reports.js`): "(it is on unless she turns it off in the app)" → "(it is
    off unless she turns it on in the app)".
- **Meal photos: "Show calorie estimates" is OFF unless she turns it on** (`aiPrefs.showCal`, present only when true;
  `hideCal` still loads, no longer read; device-only as before). Food names and "How sure the AI is" still show; the
  answer says "Calorie estimates are hidden. To see them, turn on "Show calorie estimates" in You → Solia Health's AI or
  at the bottom of the Meals sheet." Switch hint: "Turn this off to hide every calorie figure and portion guess. The food
  names stay." → "Off unless you turn it on: calorie figures and portion guesses stay hidden. The food names always show."
  What is sent is unchanged (the server still returns the ranges; the app only hides them).
- **Meal photos: "Take a photo" (capture="environment") and "Choose a photo" (no capture attribute)** replace "Add from a
  photo"; everything after the pick (made smaller on the device, previewed, sent only on Send) is unchanged.
  `ios/App/App/Info.plist` camera string and docs/STORE-SETUP.md now name "Take a photo".

### Task 4: one plain line visible, the full text under Details
- Seven blocks now show one new sentence; every earlier sentence is still on the page, word for word, under the app's
  Details (closed by default, the text stays in the page while closed). Each new visible sentence says what goes, to
  whom, and whether it is kept, and is literally true of the build:
  - meal photo send sheet: "Only this photo[, with your sign-in so it counts toward this month,] goes through Solia
    Health's server to Anthropic, which keeps it for a limited time; nothing from your log goes, and Solia Health's
    server doesn't keep it."
  - AI send sheets: "Only the text below goes, through Solia Health's server, to Anthropic, which keeps it for a limited
    time; Solia Health's server doesn't keep it."
  - feedback preview foot: "Nothing else goes: nothing from your log and no sign-in, and Solia Health's team keeps it for
    365 days." / (reply on) "Nothing else from your log goes; it's sent with your sign-in, linked to your account, and
    kept for 365 days or until you delete your account."
  - privacy rows (How this works): weekly write-up, chat, meal photos and feedback each show one sentence (see
    docs/plans/critique-fixes-progress.md Task 4 for the exact words); their full lines lead each row's Details.
  - sign-in: "Signing in gives Solia Health's server an account (how you signed in, and your email or name), kept until
    you delete it, and never your health log." above the existing "What signing in shares".
  - Shop footer: "Matched on this device; nothing about you is sent." / (taps on) "Matched on this device and nothing you
    log is sent; opening a product counts one anonymous tap, kept only as a daily total."
- Legal pages unchanged by this task. Nothing new is sent.

### Task 5: one free clock
- Copy only; nothing new is stored or sent. The guest window (48 hours by default) works as before underneath; no
  sentence in the app names it in hours or days, and its deadline shows only in its last 12 hours. The store's 7-day
  trial is described on the yearly tile only ("7-day free trial on yearly, starts when you subscribe"); the Pro sheet's
  "Try Pro free for 7 days…" line and the web price line's "with a 7-day free trial on the yearly plan" are gone. Every
  changed sentence, old and new: docs/plans/critique-fixes-progress.md Task 5. `public/legal/privacy.html` ("48 hours as of
  this draft") and `terms.html` are unchanged and still true.

### Task 6: check-in faces and stage illustrations
- Decorative inline SVG only (aria-hidden, drawn from the UI tokens); no new sentence, key, request or stored value. The
  quick check-in still saves 0-3 in the same keys.


## Upgrade entry and the enterprise panel (2026-11-25, docs/plans/upgrade-enterprise.md)

### Task 1: one clear way to Pro — no new request, no new key
- You shows "Upgrade to Pro" above the seven rows while she does not own Pro. It opens the existing Pro sheet; nothing is
  sold on the web (the sheet still says "Get Solia Health Pro in the app" and has no buy button there). Nothing is sent
  or stored by opening it.
- Locked parts that said they were Pro without a way to see it now have "See Pro": Home's Ask Solia card for a guest
  (beside "Create account"), and the signed-in account card when the backup needs Pro (under "An encrypted backup to
  Solia Health's server comes with Pro."). Both open the same sheet.
- New user-facing text, verbatim: "Upgrade to Pro", "See Pro". No privacy sentence changed.

### Task 2: owner settings — one new plain GET at start (server builds), one non-personal device copy
- **New request:** in a build with a server (VITE_API_BASE), the app sends `GET /api/app-config` once when it starts
  (`src/lib/appConfigLive.js`): no query, no header of ours, no token, no cookie (`credentials: "omit"`), no referrer. The
  answer is the same for everyone (backend `settings` module `publicConfig`: features turned off, the default style and
  palette for new people, the Home announcement while on, Help lines, web reference prices, when it changed). It holds no
  email: the change log with the owner's email stays behind the owner's portal sign-in. e2e `app-settings.spec.mjs` checks
  the request's method, empty query, no authorization, no cookie and no referrer. A build without a server never asks.
- **New device copy:** the cleaned answer is kept in `localStorage` under `solia.appConfig.v1` (`src/lib/appConfig.js
  keepAppConfig`), so the next start can turn off what the owner turned off before any screen is built
  (`src/lib/appConfigBoot.js`, read first in `src/main.jsx`). App settings only, never her record, never in a backup;
  Delete everything removes it too. The record itself is still in IndexedDB / NoCloud only, so "not cookies, not
  localStorage" (Privacy & your data, about the record) stays true.
- **What the owner can never change from the portal** (listed on the page, enforced by the server's checks): privacy
  claims, legal text, clinical and safety text, the sign-in order, the trial length, turning on a feature the build doesn't
  offer, and the shop tap count (it stays off until she turns it on). Sign-in, on-device sources and the encrypted backup
  can't be turned off (REMOTE_OFF is ai, shop, wearables, webReminders, counts). The announcement and Help lines are plain
  text (no markup, no control characters; 140 / 240 characters), shown as text.
- **Legal:** `public/legal/privacy.html` §3 gains a row, verbatim: "App settings" / "Nothing about you. When the app starts
  it downloads Solia Health's current app settings (for example which features are switched off, a short notice for Home
  and the reference prices shown on the web) with a plain request, like loading a web page: the request carries no stage,
  no log, no account and no identifier. A copy is kept on your device so the next start can use it, also offline." / "The
  settings are the same for everyone. Like any request, it shows our server your device's internet address (see "Every
  connection to our server")." FLAG FOR ATTORNEY REVIEW.
- **New user-facing sentences in the app:** none of the app's own (the announcement and Help lines are the owner's text).
  Portal sentences (owner-facing) are listed in docs/plans/upgrade-enterprise-progress.md Task 2.

### Task 3: organizations — one optional join request, one device-only key, one account field
- **What is sent, only on her tap:** `POST /api/orgs/join` with `{ code }` (registration's optional field or You → Your
  organization) or `{ slug }` (the "Join" button of the sheet a `?org=` link opens); nothing else may be in the body (the
  server refuses any other field). Her sign-in token goes with it only while she is signed in, and then her account row
  stores `orgSlug` (which organization it joined). `POST /api/orgs/leave` is sent only while signed in and clears it; a
  guest's leave sends nothing. Opening a `?org=` link sends `GET /api/orgs/<slug>/config` (public; counts nothing).
- **What the server keeps:** `org_joins { day, slug, joins }`: one total per organization per day, nothing about who. The
  account's `orgSlug` (signed-in joins only); deleting the account deletes it. No health data, no stage, no log.
- **On the device:** record key `org` (device-only, never in a backup): the organization's public config (name, logo as a
  small inline image, colours, stages, Shop lineup). Leaving sets it to null.
- **Look and limits:** only the UI palette's primary and accent change (checked for AA 4.5:1 on Solia's page and card in
  light and dark, on the server and again on the device); the data-viz ramps are untouched. The registration's stage
  cards are limited to the organization's stages; she still picks exactly one. "Powered by Solia Health" stays in the header.
- **The privacy line, where she joins (verbatim, literally true):** "Your organization sees how many people joined, never
  what you log." In this task the organization's admins see nothing yet (Task 4 adds their totals-only dashboard).
- **Legal:** `public/legal/privacy.html` §3 gains a row, verbatim: "Joining an organization (optional, with an invite code
  or link from a clinic or employer)" / "Only the organization's name or its invite code. If you are signed in, your
  sign-in goes with it, so your account notes which organization you joined; leaving the organization removes that note.
  The app then shows the organization's name, logo and colours and the life stages and products it offers, which it keeps
  on your device." / "Our server adds one to that organization's join total for the day; it keeps no record of who joined,
  apart from the note on your account if you were signed in. Your organization sees how many people joined, never what you
  log." FLAG FOR ATTORNEY REVIEW.
- Every new app sentence: docs/plans/upgrade-enterprise-progress.md Task 3.

### Task 4: organization dashboards — totals only; no new data from the app
- **Who sees what:** an organization's admins (the emails an owner lists on it) sign in to the same portal with the same
  emailed code and see only their organization: people joined (the daily join totals), signed-in accounts that joined,
  Pro subscribers among those accounts, joins per week (12 weeks). Owners see every organization. Every number under 10 is
  replaced by "fewer than 10" ON THE SERVER (`backend/src/modules/orgs/stats.js masked`), so the small number never
  reaches the page. No list of people, no email, no account id, no health data (the server has none).
- **Role checks on the server, every route:** `ctx.portal.auth("org")` and a slug check (another organization → 403,
  existing or not); an org admin gets 403 on every owner route and every shop, subscriptions and partner route
  (`auth("any")` now means owner or partner). Tests: `backend/test/orgs-stats.test.mjs`, `e2e/portal-dashboard.spec.mjs`.
- **Pro count:** the server asks RevenueCat (v1 `GET /v1/subscribers/{account id}`) whether each account that joined has
  the entitlement, keeps only the total for 10 minutes, and says "not available" without the RevenueCat keys. RevenueCat
  already receives the account number while she is signed in (privacy.html "Pro and tips"); nothing new is sent to it
  about her. VERIFY THE ENDPOINT AGAINST REVENUECAT'S DOCS before go-live, like the other calls in revenuecat.js.
- **New app sentence (verbatim), beside the privacy line on the join sheet and You → Your organization:** "Totals only. Its
  admins see how many people joined, how many of them have an account or Pro, and joins per week; any number under 10
  shows as "fewer than 10", and they never see a name, an email or anything you log." ("Totals only." in bold.)
- **Legal:** the "Joining an organization" row's last cell, verbatim: "Our server adds one to that organization's join
  total for the day; it keeps no record of who joined, apart from the note on your account if you were signed in. Your
  organization sees how many people joined, never what you log: its admins see totals only (how many people joined, how
  many of them have an account or Pro, and joins per week), with any number under 10 shown as "fewer than 10". To count
  Pro, our server asks RevenueCat whether each account that joined has Pro, by account number only, and keeps only the
  total." Portal footer (backend/public/portal/index.html) changed: see the progress file. FLAG FOR ATTORNEY REVIEW.

### Task 5: devices card, colour distinction — visual only
- Home's "Connect a device" card gets a tinted surface, a coloured left edge, the device rows' icon chips and a filled
  "See devices" (UI tokens only). No new sentence, request, stored value or key; the card's words are unchanged.

### Task 6: subscribe any time during the free week — copy only
- Nothing new is sent or stored. The Pro sheet adds one line under the plan tiles while the free week runs. Verbatim:
  phone, with today's store products: "You can subscribe now. Your free week isn't extended: the yearly plan's 7 free days
  start when you subscribe, and the monthly plan is charged from the day you subscribe." (each plan's days read from the
  store's own product; a plan without a store trial is "charged from the day you subscribe"); web: "You can get Pro in
  the iPhone or Android app at any time, during your free week too." Still no web checkout. Both are literally true: the
  free week (lib/trial.js) is not extended by a purchase, a store trial starts at purchase (lib/pricing.js planLines,
  App Store 3.1.2 terms under the buy button unchanged), and monthly has no store trial.

## The Solia Health website (2026-11-26, docs/plans/website.md)

### Task 1: the web app moves to /app/ — same origin, same record; no new request, nothing new leaves the device
- The website now owns `/` and the web app lives under `/app/` on the same origin. Her record (IndexedDB `cyra`) belongs
  to the origin, so it is untouched; `e2e/site-move.spec.mjs` registers at the old address, switches the same origin to
  the new build and finds the same record at `/app/`.
- `/` runs one script (`site/static/go.js`). It reads, on the device, whether this browser holds a record (it opens the
  database without a version and aborts if there is none, so it never creates one; it reads key `v1` and nothing else),
  whether the page runs as an installed app, and whether the address is an app link. It makes no request, sets no cookie
  and stores nothing (unit tests in `src/lib/site.test.mjs` run it against a fake window and scan its source).
- `/sw.js` is now a retiring worker: it deletes only the old address's file cache, unregisters and reloads. It never opens
  IndexedDB. The app's own worker is `/app/sw.js` (scope `/app/`), unchanged in what it keeps: the app's files only.
- No privacy sentence in the app changed. The portal's "How people join" line (owner-facing) names the new address.

### Task 2: the website's pages — every sentence is a public claim
- **Where every sentence comes from:** `docs/plans/website-claims.md` lists every sentence, label and alt text the pages
  show, word for word, with the app or backend file that makes it true. It is generated from the pages
  (`npm run site:claims`) and a unit test fails when it is out of date, when a page shows text that is not in it, or when a
  source file does not exist. Sentences the app already has are read from the app's modules at build time
  (`site/build/app-data.mjs`), so the site cannot drift from the app: the privacy rows (`src/lib/privacyFlows.js
  FLOW_COPY`), the splash promise, prices and plan lines (`src/lib/pricing.js`, `src/lib/plans.js`, `src/lib/trial.js`),
  what Pro adds (`src/components/ProSheet.jsx`), the cancel answers (`src/lib/feedback.js helpItems`).
- **What the website itself does:** no cookie, nothing in localStorage / sessionStorage / IndexedDB / Cache Storage, no
  service worker, no request to any other origin (fonts, images, CSS and the one script are the site's own files). Each
  page carries a Content-Security-Policy that allows this origin only (`site/pages/layout.mjs CSP`), so the browser
  enforces it. Pinned by `src/lib/site.test.mjs` (static scan) and `e2e/site.spec.mjs` (a real browser: every request,
  every `Set-Cookie`, the cookie jar, every storage). The host (Render) receives the request, like any web host.
- **Only shipping features are described.** `DEFAULT_FEATURES` has `counts` and `cloudBackup` off, so the website says
  nothing about weekly counts or an encrypted backup on Solia Health's server (a unit test checks). "Backups and files
  you make" is the encrypted backup FILE she saves herself.
- **The list of what can leave the device is the app's whole list**, not a shorter one: a question to Solia Health's AI,
  the weekly write-up, chat, meal photos, wearable connections, browser reminders, the shop tap count, feedback, files
  she makes, her account, Pro (RevenueCat) and joining an organization. A shorter list under "only when you choose" would
  have claimed more than the build does.
- **New sentences written for the website (not the app's own strings). FLAG FOR ATTORNEY REVIEW, each one:**
  - Hero: "Cycle, fertility, pregnancy, perimenopause and menopause tracking that lives on your device."
  - "Your health log lives on your device. On a phone it is kept in the app's own storage; on the web, in your browser's
    storage." and the five-item list under "What stays on your device" (shortened from `public/legal/privacy.html` §2).
  - "Each of these does nothing until you use it, and the app says exactly what it sends where you turn it on. A version
    of the app that doesn't offer one of them sends nothing for it."
  - "No ad networks and no trackers. The app shows no advertising from ad networks and has no third-party analytics or
    tracking code. Its Shop lists products, and says which links are affiliate links." (Changed in Task 4 from "No ads
    and no trackers…": the Shop lists products, some through affiliate links, so "no ads" said more than the build does.
    The draft Privacy Policy still says "the app has no advertising"; whether that sentence should also name the Shop is a
    question for the attorney.)
  - Shop: "Some product links may be affiliate links, labelled "Affiliate link" in the app. Solia Health may earn a
    commission if you buy through one. It never changes what we show you." The build has NO affiliate link configured
    today (`src/config/affiliates.json` is empty), so the page says "may be"; the build switches the sentence to "Some
    product links are affiliate links" by itself once one is configured (FTC endorsement guides: confirm the wording and
    its placement).
  - Questions: "No. Solia Health shows patterns from what you log and plain-language information. It does not diagnose,
    treat, cure or prevent any condition and does not replace your clinician. It has not been reviewed or cleared by the
    U.S. Food and Drug Administration." (from `public/legal/medical-disclaimer.html`) · "No. Solia Health is not a
    contraceptive. … Period, ovulation and fertile-window predictions are estimates and can be wrong."
  - Questions, "Does the website track me?": "No. These website pages set no cookies, keep nothing in your browser and
    load nothing from any other site: no analytics, no advertising pixels, and no fonts or scripts from elsewhere." · "The
    front page runs one small script. It looks, on your device, for a Solia Health log already in this browser so it can
    open the web app for you. It sends nothing." · "The usual caveat. Like any web host, our hosting provider (Render)
    receives the usual request details when a page loads, such as your IP address and browser type." · "The web app at
    /app/ is separate from these pages: it keeps your log in this browser, on your device."
  - Pricing: "These are reference prices. They are Solia Health's US prices as built into this version of the website.
    Prices are set by the App Store and Google Play and can differ by country; the app shows the store's own price before
    you subscribe." · "It renews until you cancel. Each plan renews automatically at the end of its month or year." ·
    "No card, and nothing to cancel." (the free week) · "Nothing is sold on the web. The web app has no free-week limit:
    logging, your cycle and a clear summary for appointments are free." (auto-renewal disclosure rules: confirm).
  - Clinics and employers: "A clinic or employer can offer Solia Health under its own name, logo and colours, with the life
    stages and products it chooses. People join with an invite code or a link." · "Totals only. The organization's admins
    see how many people joined, how many of them have an account or Pro, and joins per week. Any number under 10 shows as
    "fewer than 10", and they never see a name, an email or anything a person logs."
  - Footer: "Drafts. The policies and terms linked here are drafts waiting for attorney review; each one says so at its
    top." Shown only while a page in `public/legal/` still carries its draft notice; it disappears by itself when the
    notices are removed.
- **Deliberately not said:** no minimum age (open attorney question); no testimonial, rating, user count, press logo,
  award, "clinically proven", "doctor recommended" or "HIPAA compliant"; no promise about a health outcome; no sentence
  that states a visitor's own condition as a fact; no "we never sell your data" on the front page (that promise is in the
  draft Privacy Policy, which the page links). A unit test scans every page for these.
- **Open for the attorney:** how long Render keeps request logs (the Privacy Policy still has `[confirm with Render]`);
  whether the footer's "(Washington My Health My Data Act)" label and the separate link meet RCW 19.373's homepage-link
  requirement; whether reference prices with the trial terms on a page that sells nothing need any further disclosure.

### Task 3: support, delete your account, the policy's "This website" section, search and sharing
- **`/delete-account/` (Google Play's account-deletion page) was written from the backend's code, not from memory.**
  - *Deleted at once, in the one request* (`backend/src/modules/accounts/index.js`, `DELETE /api/accounts/me`): every
    `account_sessions` row of the account, the `accounts` row (provider, email, name, createdAt, lastSeenDay, orgSlug),
    the account's `ai_usage` rows, and through the delete hooks its linked feedback (`feedback/index.js`). A unit test
    pins those lines of the backend.
  - *Kept, and the page says so:* feedback sent without "It's OK to reply to me" (not linked to an account; 365 days,
    `FEEDBACK_KEEP_DAYS`); the daily totals that name no one (shop taps 400 days, AI use 400 days, organization joins);
    a free Pro grant's row with **the email it was made for** (`subscriptions/index.js`: the hook drops the account id
    and sets `accountDeleted`; the row and its email stay until an owner revokes it); the store's and RevenueCat's own
    purchase records; what already left (Anthropic, Terra); Apple / Google / Facebook and Resend's own records; Render's logs.
  - **FLAG FOR ATTORNEY REVIEW, two points the code makes true but the owner should decide:** (1) a deleted account
    leaves the grant row with her email until someone revokes the grant; (2) **there is no owner-side tool that deletes
    an account on request**: an emailed deletion request can only be carried out by hand on the server's data files.
    Google Play expects requests made without the app to be honoured. The page therefore promises nothing about how an
    emailed request is handled; it gives the address when `VITE_SUPPORT_EMAIL` is set and otherwise says, verbatim, "An
    email address for deletion requests has not been set up yet. Until it is, use the steps above in the app."
  - The page names the app ("Solia Health") but not the developer: the company's legal name is still a placeholder in the
    legal drafts. Google Play asks for the developer's name on this page.
- **`/support/`** uses the app's own Help answers (`src/lib/feedback.js helpItems`) and cancel lines
  (`src/lib/pricing.js CANCEL_LINES`). New sentences, FLAG FOR ATTORNEY REVIEW: "Solia Health can't help in an emergency.
  If you think you may have a medical emergency, call your local emergency number (911 in the United States) or go to the
  nearest emergency room. If you are thinking about harming yourself, in the United States call or text 988." (from the
  draft Medical and AI Disclaimer, with "local emergency number" and "in the United States" added).
- **`public/legal/privacy.html` §3 gains "This website"** (an `<h3 id="p-site">` after the table, before "We do not
  collect your precise location…"), verbatim: "Our website (the pages that describe the app, and its support and
  account-deletion pages) sets no cookies, stores nothing in your browser and loads nothing from any other company: no
  analytics, no advertising or tracking pixels, and no fonts or scripts from elsewhere. Its front page runs one small
  script that looks, on your device, for a Solia Health log already saved in that browser, so that it can open the web
  app for you. That script sends nothing to us or to anyone else." / "Like any website, loading one of its pages shows our
  hosting provider (Render) your device's internet (IP) address, your browser type and the time, as described under
  "Every connection to our server" in the table above. The web app, which is at /app/ on the same web address, keeps your
  log in your browser's storage as described in Section 2." No existing sentence was changed, weakened or strengthened;
  the "App settings" and "Joining an organization" rows are untouched (a unit test checks all three). The retention of
  Render's logs is still `[confirm with Render]`. FLAG FOR ATTORNEY REVIEW.
- **Search and sharing are first-party.** The sharing card's picture is the site's own `/site/img/og.jpg`; nothing is
  embedded from a social network and no page loads a social script. Structured data is `SoftwareApplication` with a name,
  a description, where it runs and "The web app is free to use."; it has no rating, review, award or count field, and a
  unit test fails if one appears. `/app/` is `noindex`; the legal drafts keep their own `noindex, nofollow`.

### Task 4: the ad kit — words and pictures only; no ad network, pixel, tag or SDK anywhere
- `docs/marketing/ADS.md` (generated from `site/ads.mjs`) and twelve pictures in `docs/marketing/ads/`. Nothing in the kit
  is deployed: the site builder copies `site/img/` only (a unit test checks), and the pictures are drawn offline from the
  committed app screenshots (example data), the app's tokens and the app's own font files.
- **The owner's decision stands in code:** the website and the app load nothing from an ad platform. Nobody who sees or
  clicks an ad is measured by an ad platform through Solia Health. The checklist in ADS.md says never to upload a user
  list or app events to an ad platform (FTC Health Breach Notification Rule) and never to add a pixel, tag or SDK.
- **Every line is a claim with a source** (the same rule as the website), kept within the platforms' character limits and
  pinned by unit tests: no line addresses the reader's own health or condition, asks a question, promises a result,
  names a price or uses a ranking word; "your" appears only with "device", "phone", "log" and in the app's own privacy
  sentence; a fertile window is never mentioned without "estimate" and "Solia Health is not a contraceptive."
- **Wording chosen to be narrower than the usual ad phrases, FLAG FOR ATTORNEY REVIEW:** "No ad networks. No trackers."
  (not "no ads": the Shop lists products, some through affiliate links) and "on your device" (not "private": optional
  features send what she chooses to a server). "Track in 30 seconds a day." is the app's own first-screen line.
- **The checklist is not legal advice and says so twice.** It was written from the platforms' published rules as
  remembered; no outside page could be opened in this session, so none of it was checked against today's policy text.
  Meta's adults-only rule for reproductive health ads is given as an ad-targeting setting, not as a statement about who
  may use the app (the minimum age is still an open attorney question, and the website says nothing about age).


### Brief copy (owner request 2026-12-01: "explanations too detailed can be copied by anyone keep it brief")
Words only; the pages' layout, pictures and the app are unchanged. The site now says what she gets, not how it works,
and points to the Privacy Policy for the detail. No promise was made stronger; each remaining one is still a sentence
the build makes true, with its source in `docs/plans/website-claims.md`. **FLAG FOR ATTORNEY REVIEW, every item below.**
- **Front page, privacy section.** Before: the "What stays on your device" card (two sentences on where the log is kept,
  a five-item list, the backup advice) and the app's full list of what can leave the device (the `FLOW_COPY` rows for the
  AI features, wearables, browser reminders, shop taps, feedback, files, account, Pro and organizations, the server-address
  line). After, verbatim: "Your health log lives on your device." / "Solia Health's servers don't keep a copy." / "Only
  what you choose. Nothing about your health leaves your device unless you turn on a feature that tells you exactly what
  it sends, or you write it in a message you send us." / "No ad networks and no trackers. No third-party analytics or
  tracking code." / "Delete everything, any time. Delete everything in the app erases your log, and your account if you
  made one." / "Read the Privacy Policy" (link). The third line is the app's own first-screen promise
  (`splash.yourHealthLogLivesOn`, second sentence) with "it" spelled out as "your device"; it is not a shorter list of
  flows, so it claims nothing about completeness that the earlier note on the full list warned against. The row-by-row
  detail is in the app (You → Privacy & your data) and in the draft Privacy Policy. Removed with it: "Its Shop lists
  products, and says which links are affiliate links." (the Shop's affiliate line is now in the Shop item).
- **Hero.** The lead (the app's second splash sentence) is gone; it is now in the privacy section, above.
- **Features and Pro.** Removed: "Worked out on your device… nothing is sent anywhere to make them." (patterns);
  "Apple Health and Health Connect are read on the phone… never sent to a server." (devices); "Matched on your device…
  Your stage and what you log are never sent." (Shop); each Pro item's description of what the AI receives; "Each AI
  feature is off until you turn it on, and needs Solia Health's server." Now: "A free PDF. It goes only where you take
  it." · "A weekly write-up and chat. Off until you turn them on." · "Meal photos. Foods named from a photo, if you turn it
  on." · "Ask with evidence. Answers with links to their sources." · Shop: "Some product links may be affiliate links:
  Solia Health may earn a commission." ("are" once an affiliate link is configured; FTC endorsement guides: confirm the
  shorter wording, which no longer says "It never changes what we show you" or names the in-app label).
- **Questions.** "Where is my data?": "On your device. Solia Health's servers don't keep a copy. So save a backup now and
  then." · "How do I delete…": "In the app, at any time: You → Privacy & your data → Delete everything." (the
  account-only path is on /delete-account/) · "Does the website track me?": "No. These pages set no cookies and load
  nothing from other sites. Like any website, our host receives the usual request details, such as your IP address."
  (the host is no longer named here; the Privacy Policy names it) · medical: "No. It does not diagnose or treat any
  condition. It has not been reviewed or cleared by the U.S. Food and Drug Administration." · birth control: "No. Solia
  Health is not a contraceptive. Its predictions are estimates and can be wrong."
- **Organizations.** "A version in your own look. Admins see totals only, never anyone's log." (was: the totals named
  one by one, with "fewer than 10" for small numbers).
- **Pricing.** "It renews until you cancel. Cancel any time in the App Store or Google Play." · "Reference prices. Prices
  are set by the App Store and Google Play and can differ by country." · "Your log stays yours if Pro ends." Each store's
  cancel steps and KEEP_LINE in full are on /support/ (auto-renewal disclosure rules: confirm the front page's short form
  beside the prices is enough).
- **/support/.** Removed the Send feedback / Report a problem paragraph (it described a server-only feature), the
  restore notes and the common questions. Emergency note now: "In an emergency, call your local emergency number (911 in
  the United States). If you are thinking about harming yourself, in the United States call or text 988." (no longer says
  "go to the nearest emergency room").
- **/delete-account/ (Google Play).** Short bullets; still how to delete in the app, what is deleted, what is kept and
  for how long, and how to ask without the app. Vendors are no longer named on the page (RevenueCat, Resend, Render,
  Anthropic, Terra): "Your subscription and its purchase records, under the store's own policy." · "What already left,
  such as AI questions and meal photos, under those services' own terms." · "Records kept by sign-in, email and hosting
  services, under their own policies." The grant line is now "A free Pro grant made for your email stays, without your
  account, until it is revoked." (it no longer says Solia Health's owners can see it). Retention periods (365 and 400
  days) are unchanged. The two open points above (the grant row; no owner-side tool for emailed requests) still stand.
- **Head.** Meta, Open Graph and structured-data descriptions are one sentence each; the front page's is "Cycle,
  pregnancy and menopause tracking that lives on your device."
- **Footer.** "Drafts. These policies and terms await attorney review."


### Concise layout and copy (owner request 2026-12-01: "less text and formation more concise but I love all the images")
Fewer words and a shorter page; every picture is kept and the app is unchanged. No promise was made stronger. Each line
below is still literally true of the build, with its source in `docs/plans/website-claims.md`.
**FLAG FOR ATTORNEY REVIEW, every item below.**
- **Front page, privacy section: three promises, verbatim.** "Your health log lives on your device." (the app's first
  splash sentence, unchanged) / "Nothing about your health leaves unless you choose." / "No ad networks, no trackers." /
  "Read the Privacy Policy" (link).
  - The second replaces "Only what you choose. Nothing about your health leaves your device unless you turn on a feature
    that tells you exactly what it sends, or you write it in a message you send us." The two ways out that sentence names
    (a feature she turns on, a message she writes to us) are both her own choice, so the short form claims the same and
    no more; it no longer says that each feature tells her what it sends (the app and the Privacy Policy still do).
  - The third replaces "No ad networks and no trackers. No third-party analytics or tracking code." (same claim, the
    second sentence dropped).
  - Removed from this section, not replaced: "Solia Health's servers don't keep a copy." (still in Questions → "Where is
    my data?") and "Delete everything, any time. Delete everything in the app erases your log, and your account if you
    made one." (deleting is still in Questions → "How do I delete everything?" and on /delete-account/).
- **Hero.** The heading is now "Tracking that lives on your device." with "Cycle, fertility, pregnancy, perimenopause and
  menopause." under it (the same sentence as before, in two lines).
- **Features.** Calendar: "Estimates, not contraception." (kept; "A range, not a promise." removed). Doctor summary: "A
  free one-page PDF." ("It goes only where you take it." removed). Devices: "Optional watch, ring or glucose sensor."
  Pro list: titles only; "Off until you turn them on." and "Foods named from a photo, if you turn it on." are removed
  from the page (the opt-ins themselves are unchanged, and the second promise above covers them).
- **Organizations, one line.** "Clinics and employers: your own version. Admins see totals only, never anyone's log."
  (the promise is word for word the earlier one).
- **Questions.** Answers unchanged except: the medical answer no longer repeats the disclaimer link (it is in the
  footer); link texts are now "Steps for each store" and "What is deleted and kept". Questions reworded: "Is it a
  medical device?", "Is it birth control?", "How do I delete everything?".
- **Footer.** The front page's footer no longer repeats "Guidance, never a diagnosis…" (it is in the hero of that page;
  every other page's footer still has it). "Drafts. These policies and terms await attorney review." is now "Draft
  policies, awaiting attorney review."
- **Pricing (not privacy; auto-renewal wording).** Yearly: "Free for 7 days, then $100 a year. Renews every year until
  you cancel." (the app's terms line, without its last sentence "Cancel at least a day before the trial ends and you
  won't be charged."). Monthly: "Renews every month until you cancel." Under the plans: "Cancel any time in the App
  Store or Google Play. Prices are set by the App Store and Google Play and can differ by country." Removed: "It renews
  until you cancel." (each plan says it), "Your log stays yours if Pro ends." (KEEP_LINE is on /support/), the trial
  badge "7-day free trial on yearly, starts when you subscribe", "Your first 7 days include everything." and "Pro is
  sold only in the iPhone and Android apps. Nothing is sold on the web." Confirm the short form is enough on a page that
  sells nothing.
- **/delete-account/.** "Your account, with your sign-in email and name, and every signed-in session." (two bullets
  merged). "Your subscription and its purchase records, under the store's own policy." (the repeated "Deleting your
  account does not cancel Pro." removed; "It doesn't cancel Pro" is still said under the steps). The two closing links
  are removed (both are in the footer). Everything Google Play asks for is still there: the steps, what is deleted, what
  is kept and for how long, and how to ask without the app.
- **/support/ and /accessibility/.** Shorter wording only; /accessibility/ still names the standard, each check, the
  known limitations, how to report a barrier and the review date.

### Balanced copy (owner request 2026-12-02: the concise page was too thin in four places)
About 100 words come back to the front page in four places; every picture is kept and the app is unchanged. No privacy
promise is worded more strongly than the app words it, and none is new: each sentence below is the app's own string or
one already on the page, with its source in `docs/plans/website-claims.md`.
**FLAG FOR ATTORNEY REVIEW, every item below.**
- **Front page, privacy section: now the large panel after the hero.** The wording of the three promises is unchanged;
  their order and size changed, and one sentence came back.
  - Large: "Your health log lives on your device." (the app's first splash sentence, unchanged).
  - Under it, as the one supporting fact: "Solia Health's servers don't keep a copy." This is the app's own line
    (`src/lib/disclosures.js storeCopyLine(false)`, shown in Privacy & your data), read from the app at build time. It
    was on this section before the concise pass and has stayed in Questions → "Where is my data?" throughout. It is
    the line for a build without account backup (`DEFAULT_FEATURES.cloudBackup` is off); if account backup ships, the
    app's line changes to "Solia Health's servers keep no readable copy: only your encrypted account backup, if you
    make one." and the website follows it, because the page reads the function and does not retype the sentence.
    Attorney: with the opt-in features on (the AI summary, meal photos, a connected device) data she chooses to send
    passes through Solia Health's server; the sentence says the servers keep no copy of her health log, and the next
    promise covers what leaves by her choice. Confirm the two read correctly side by side at this size.
  - Smaller, beneath: "Nothing about your health leaves unless you choose." and "No ad networks, no trackers." (both
    unchanged), then "Read the Privacy Policy" (link, unchanged).
- **Front page, life stages (not privacy; health wording).** The lead is now "One app, all five stages. One stage at a
  time. Changing it keeps everything you've logged." (the second and third sentences are the app's own
  `you.cyraIsShapedAroundOne`, whole; before, only "One stage at a time." showed). Each card has one line saying what
  the stage tracks, never a statement about the visitor: "Periods, PMS and symptoms across each cycle." / "Fertile-window
  estimates, ovulation tests and temperature." / "Week by week: symptoms, kick counts and a care roadmap." / "Hot
  flashes, sleep and cycles that are changing." / "Hot flashes, sleep, mood and any bleeding." These replace the app's
  card subtitles ("periods & PMS", "fertility", "week by week", "changing cycles", "post-transition").
- **Front page, features (not privacy).** One sentence each about what she gains, nothing about how the app works
  inside: "Log symptoms, sleep and mood in a few taps, while it's still fresh." / "See what tends to go together in
  your log, like short sleep and headaches." (the app's own tip, `VIEW_HINTS.patterns`) / "See your logged periods and
  what's likely next at a glance. Estimates, not contraception." (the caveat is kept) / "Take a free one-page summary
  to your doctor instead of relying on memory." Practices: "Short guided breathing and relaxation. Wellbeing support,
  not treatment." Devices and the affiliate disclosure are unchanged. None promises a health result.
- **Front page, closing section (new, before the footer).** "Tracking that lives on your device." (the hero's heading,
  repeated) with the same two store tags or buttons as the hero ("Coming soon to the App Store" / "Coming soon to
  Google Play" until the store addresses are set). No link to the app on the web and no mention of it.
- **Not added, on purpose:** testimonials, ratings, numbers of users, press logos, awards, advisers, "clinically
  proven", medical-source claims, anything about age, any promise of a health result
  (`src/lib/site.test.mjs` "copy rules" still fails the build on these).


### The website's privacy notice bar (owner request 2026-12-02)
The owner asked for a privacy pop-up. The website sets no cookie and runs no tracker, so a consent banner with Accept
and Deny would offer a choice that changes nothing; the site shows an honest notice instead.
**FLAG FOR ATTORNEY REVIEW, every item below.**
- **The sentence, verbatim, on every website page (/, /support/, /delete-account/, /accessibility/, the not-found
  page):** "No cookies. No trackers. This website stores nothing on your device." with a "Privacy Policy" link
  (`/legal/privacy.html`) and a "Got it" button. The region is labelled "Privacy notice".
- **What makes it true.** No response sets a cookie and no script writes one; nothing is written to localStorage,
  sessionStorage, IndexedDB or Cache Storage and no worker is registered (`e2e/site.spec.mjs`, in a real browser, on
  every page, before and after "Got it"); every page's Content-Security-Policy allows this origin only, and
  `package.json` has no advertising or analytics dependency. The Privacy Policy already says the same ("sets no cookies,
  stores nothing in your browser").
- **"Got it" keeps nothing.** `site/static/notice.js` hides the bar for that page view by setting an attribute in the
  page; it writes no cookie and no storage and makes no request (a unit test scans the file). The bar is therefore back
  on the next page load. Remembering the choice would need storage and would make the sentence false, so it is not
  remembered.
- **Limits to check.** (1) A browser keeps its own ordinary cache of the pages' files, as it does for every website;
  the site does not write to it and cannot read it. Confirm "stores nothing on your device" is fair with that.
  (2) The sentence is about the website's pages. The app on the web at /app/ on the same address keeps her log in the
  browser's storage (that is where "lives on your device" is kept); the bar is not shown there, and the Privacy Policy's
  "This website" section says so. (3) The host still receives the usual request details (IP address, browser type,
  time): said in Questions → "Does the website track me?" and in the policy, not in the bar.
- **`public/legal/privacy.html` §3 "This website", one sentence added, verbatim:** "Every page of the website also shows
  a short privacy notice; a second small script hides it when you press "Got it". It keeps that only until the page is
  loaded again, so it stores nothing, and it sends nothing." (Before this, the section said the front page runs one
  small script; with the notice there are two files, and the policy has to say so.)
- **If this ever changes:** adding any cookie, analytics or tracker makes the bar false. It must then be replaced by a
  real consent banner (equal Accept all / Reject all, nothing non-essential before a choice), and the policy, the
  Questions answer and docs/WEBSITE-COMPLIANCE.md updated in the same change.


## Meal photos, findable (2026-11-26, docs/plans/meal-photos-findable.md)

> **WITHDRAWN 2026-12-23.** Kept as a record; none of it describes the current build. See "2026-12-23: Meals withdrawn" at the end of this file.

Owner: "I don't see where can calculate calories of food when taking pictures". The feature was invisible without a
server and needed four steps in three places with one. This makes it findable and turns it on in one sheet. **Nothing
new is sent, stored on a server or kept in a backup**, and Meal photos is still Pro, off until she turns it on, and
previewed before every send (`docs/plans/meal-photos.md`).

### What changed
- **A "Meal photos" card on the Body tab** (`components/ai/MealPhoto.jsx MealPhotosCard`, `App.jsx mealCard`), in a
  build with the ai flag, in the stages that are offered Meal notes (My Cycle, Trying to conceive, Perimenopause), even
  while everything is off. Never in Pregnancy or Menopause. One state at a time, from the pure
  `lib/mealPhoto.js mealCardState` (first match wins): no server → a line and no button; this server asks for sign-in
  and the device isn't signed in (a guest included) → "Sign in to use meal photos" (the app's own "Create your account"
  sheet); not Pro → "See Pro" (the Pro sheet); Pro with Meal notes or Meal photos off → "Turn on meal photos"; on → "Take
  a photo" / "Choose a photo". The card makes no request in any state.
- **One confirmation sheet, "Turn on meal photos"** (`MealTurnOnSheet`; the same body is a step of the Meals sheet).
  Confirm runs `App.jsx turnOnMeals`: it sets `bodyPrefs.mealsOn` (if it was off), `aiPrefs.meals` and her calorie
  choice `aiPrefs.showCal` on this device, and nothing else. **Turning it on sends nothing**: e2e
  `meal-photos-findable.spec.mjs` counts every request to the mocked server before the sheet opens and after Confirm and
  finds no new one of any kind. "Not now", the close button and Escape change nothing.
- **A photo from the card** is made smaller on this device (`downsizePhoto`, unchanged) and handed to the Meals sheet,
  which opens on its existing "What Solia Health will send" for today. It goes only on Send, as `{ image }` and nothing
  else (the same `sendMealPhoto`; the e2e compares the posted bytes with the previewed picture). Cancel, Discard, a
  failed read and "not food" come back to the card. The answer asks "Which meal was this?" (the hour's meal is picked
  until she changes it) and is saved to that meal note for today, as before on the device only.
- **The Meals sheet** (Meal notes on, Meal photos off, a build that can offer it): one line, "Add a photo instead?",
  with the same way in by the same rules.
- **You → Solia Health's AI**: the Meal photos switch now shows whether photos can be taken (Meal photos AND Meal notes
  on). Turning it on opens the same sheet (or sign-in where the server asks for an account); turning it off is one tap.
- **The answer**, while calories are hidden: a "Show them" button beside the existing line. It turns on the same
  "Show calorie estimates" choice (`aiPrefs.showCal`); nothing is sent (the server already returned the ranges).
- **Hiding the card**: "Not now" / "Hide this card" sets the new record key `mealCardOff` (true or false; validated in
  `lib/record.js`; DEVICE_ONLY and NOT_IN_BACKUP, so it is never handed to another tab's record, never in a backup file
  or cloud backup, and never sent anywhere). It turns nothing on or off.
- **Sign-in where it is optional**: "Sign in to use meal photos" opens the existing create-account sheet for someone who
  skipped sign-in too (before, that sheet opened only for a guest), with the existing line "Sign in so Solia Health knows
  it's you. Your health log stays on this device."

### Every new or changed sentence, verbatim
Body card:
- "Photograph a meal. Solia Health's AI names the foods and can give a rough calorie range. Pro, and only if you turn it
  on." (sign in, See Pro and Turn on states; "Photograph a meal." in bold)
- "Photograph a meal. Solia Health's AI names the foods and can give a rough calorie range." (on)
- "Meal photos need Solia Health's server, which this version doesn't have. With a server, you photograph a meal and
  Solia Health's AI names the foods and can give a rough calorie range." (no server; the first sentence in bold. The
  feature is described only as what a server would add, so the card claims nothing this build cannot do.)
- Buttons: "Sign in to use meal photos" · "See Pro" · "Turn on meal photos" · "Not now" · "Hide this card" · "Change"
  (spoken: "Change whether calorie estimates show"). "Calories: shown" / "Calories: hidden".
- "Today already has 6 meal notes, as many as one day holds, so a photo has nowhere to be saved. Nothing was sent."
- After hiding: "Meal photos card hidden." (no server) · "Hidden. With Pro, meal photos are in You → Solia Health's AI."
  (sign in, See Pro) · "Hidden. You can turn on meal photos any time in You → Solia Health's AI." (Turn on) · "Hidden.
  Meal photos are still in the Meals sheet and in You → Solia Health's AI." (on). Each names only places that exist in
  that state: without a server there is none; without Pro the AI page has no Meal photos row yet; the Meals sheet exists
  only while Meal notes is on.
"Turn on meal photos" sheet:
- "Turning this on sends nothing. Each photo goes only after you've seen it and tapped Send: through Solia Health's
  server, which doesn't keep it, to Anthropic, which keeps it for a limited time." (visible; MEAL_COPY.adds, unchanged
  and word for word, is under Details)
- "This also turns on Meal notes, which is where the foods from a photo are saved." (only when Meal notes is off)
- "You can turn Meal photos off any time in You → Solia Health's AI." / "You can turn Meal photos off in You → Solia
  Health's AI, and Meal notes off in You → Your profile."
- Buttons "Turn on meal photos" · "Not now"; close label "Close without turning anything on". The switch is the existing
  "Show calorie estimates" with its existing hint, off unless she turns it on.
- Toast: "Meal notes and Meal photos are on. Nothing is sent until you tap Send." (both turned on; with Meal notes
  already on the existing "Meal photos on. Nothing is sent until you tap Send.")
Meals sheet:
- "Add a photo instead?" + "Turn on meal photos" / "Sign in to use meal photos" / "See Pro".
- Footer while photos are off (changed, because it can now be turned on from this sheet and from Body as well): "No
  scores and no targets. No photos or calorie estimates unless you turn on Meal photos in You → Solia Health's AI. Kept
  on this device and in your backups, like the rest of your log." → "No scores and no targets. No photos or calorie
  estimates unless you turn on Meal photos. Kept on this device and in your backups, like the rest of your log."
The answer:
- "Show them" (button). "Which meal was this?" (Breakfast · Lunch · Dinner · Snack) · "Save to today's meal notes" ·
  "Dinner already has an estimate from a photo today. Saving replaces it." (with the meal's name).
You → Solia Health's AI, Meal photos row:
- "Meal notes is off. Turn it on in You → Your profile to use this." → "Meal notes is off. Turning this on turns Meal
  notes on too."
- "Meal photos needs an account. Turning this on asks you to sign in first." (signed out where the server asks for it)

### Claims checked against the build
- "Turning this on sends nothing": `turnOnMeals` only calls `setBodyPrefs` and `setAiPrefs`; the usage count
  (`GET /api/ai/usage`) is asked at start-up from her sign-in and plan, never from these switches.
- "only after you've seen it and tapped Send": the card's buttons open a file picker; the only call to `mealSend` is the
  send sheet's Send button (`BodySheets.jsx sendShot`), for card photos and Meals sheet photos alike.
- "Solia Health's server, which doesn't keep it": `backend/src/modules/ai/meal.js`, unchanged (counts only).
- MEAL_COPY.adds still opens "When you choose a photo in Meal notes": a card photo is previewed, sent and saved by the
  Meals sheet, so the sentence covers it. Legal pages (`public/legal/*.html`) are unchanged and still true.
- Not in this change: no way to bring a hidden card back (the feature stays in You → Solia Health's AI and the Meals
  sheet, as each toast says).

## The website's front-page script no longer reads the device (2026-12-02)

Flag for attorney review. The front page stopped looking for a saved log on 2026-12-01 (site/static/go.js reads nothing),
so `public/legal/privacy.html`, "This website", changed to match the build:

- Old: "Its front page runs one small script that looks, on your device, for a Solia Health log already saved in that
  browser, so that it can open the web app for you. That script sends nothing to us or to anyone else."
- New: "Its front page runs one small script that opens the app when the page is started as an installed app or from one
  of the app's own links. That script reads nothing from your device and sends nothing to us or to anyone else."

## The detailed report (Pro, 2026-12-03)

Owner decision 2026-12-03: the "richer PDF" that was listed as planned for Pro is built as the **Detailed report**, part of
Pro at no separate charge (no lifetime plan, no paid one-off reports). Code: `src/lib/detailedReport.js` (pure),
`src/components/DetailedReportCard.jsx`, `src/lib/plan.js` (`detailedReport`), `src/components/ProSheet.jsx` (`PRO_REPORT`),
App.jsx `buildDetailed`. Tests: `src/lib/detailedReport.test.mjs`, `e2e/detailed-report.spec.mjs`,
`e2e/detailed-report-axe.spec.mjs`. The free one-page Appointment PDF, its card and its wording are unchanged.

### What leaves the device: nothing new
- **No request.** The model and the file are built on the device with the PDF writer that is already in the main bundle
  (`lib/pdf.js`, imported statically by the card), so making the file fetches nothing and sends nothing. Pinned twice:
  the unit test fails if the module or the card mentions `fetch`, `XMLHttpRequest`, `sendBeacon`, storage or a dynamic
  import, and the e2e spec records every request while the file is made and expects none (in the harness build and in the
  gallery).
- **No new stored key.** The period, her changes to the questions and the write-up tick are UI state, gone when she
  leaves the screen. Nothing counts the files she makes (the plan has no limit, as for the free PDF).
- **The file goes only where she takes it**, through the existing `lib/files.js` (a browser download, or the phone's share
  sheet; the phone's cached copy is deleted when the share ends and swept at the next launch: the sweep's pattern now
  also matches `solia-health-detailed-<date>.pdf`). File name and PDF title are neutral, like the free file's.
- **Entitlement.** `can("detailedReport", plan)`: false on the free plan, true with Pro (and the QA unlock). It is checked
  on the device and carries no health data. Without Pro the card is one line and "See Pro", which opens the existing Pro
  sheet only on her tap. Ending Pro removes the detailed file only: her log, the free PDF, the spreadsheet and the
  backup are untouched (docs/MONETIZATION.md §6).

### What is in the file, and what never is
- In: stage, the period and days logged; cycles (My Cycle, Trying to conceive, Perimenopause); symptom counts overall, by
  month and by cycle day; sleep hours and rough nights, mood check-ins, movement, and energy after meals only while Meal
  notes is on; her What I'm trying list with the days she answered; the PCOS part only while that module is on (counts,
  and the lab values and waist measures she typed, dated in the period); the POTS part only while POTS tools are on and
  unlocked (days rated, fainted / almost fainted days, standing tests counted, most frequent POTS symptoms, average
  fluids); the questions she left on the list; her saved weekly write-up only when she ticks it.
- Never: her name, day notes, journal, Connect log, registration answers, weight, meal photos or their estimates, ZIP,
  email. `detailedModel` ignores anything else it is handed (unit-tested: extra keys give byte-identical bytes).
- **Readings from a connected watch, ring or health app are NOT in the file** (this includes a glucose app's readings).
  Privacy & your data says files she makes "never include readings Solia Health gets from a connected watch, ring or
  health app" (`lib/disclosures.js` `filesSentence`), and that sentence must stay literally true. The brief asked for a
  device-readings summary and a glucose section; `detailedModel` can draw both (`wear`, `glucose`, unit-tested) but
  App.jsx passes neither, and a unit test fails if it ever does. **Owner decision needed** before they are wired: the
  sentence would have to change first (for example "…never include those readings unless you add them to a detailed
  report"), with an opt-in tick on the card.
- **The weekly write-up is never pulled in automatically.** The tick "Include my latest weekly write-up" appears only when
  the write-up is on for her and one is saved on this device; it is off on every visit; ticking it copies the saved text
  onto its own page, headed as the free report heads it ("Written by the AI from the counts she chose to send…"). No AI
  call is made to build the file.

### Every new user-facing sentence, verbatim
Report screen, the "Detailed report" card (with Pro):
- "Detailed report" (heading, with the "Pro" chip)
- "A longer PDF for your appointment: your cycles, symptoms, sleep, mood, movement and what you're taking, month by
  month. Made on this device from your own log."
- "Period to cover" · "1 month" · "3 months" · "6 months" · "12 months"; under it the dates and "N days logged of M".
- "Questions to ask" · "Starter questions drawn from the counts in your log. Change, remove or add your own before you
  make the PDF. They're questions for your clinician, not advice, and your changes here aren't saved."
- "Question 1" (each box's name) · "Remove" ("Remove question 1") · "Add a question" · "Start again from the suggestions" ·
  "That's 8 questions, as many as the page holds. Remove one to add another."
- "Include my latest weekly write-up" · "Your saved weekly write-up stays out of the PDF unless this is ticked." · "Your
  saved write-up goes on its own page, marked as written by the AI. It's copied from this device; nothing is sent to make
  the PDF."
- "Make detailed PDF" / on a phone "Share detailed PDF…" · "made on this device"
- "Made on this device. Nothing is sent to make it, and it leaves your device only if you share the file yourself."
- "What's in it" (the section names) · "Counts and values are as you entered them. Solia Health does not interpret them:
  no diagnosis, no reference ranges and no targets."
- Toasts: "Detailed PDF ready. Choose where to send it" · "Detailed PDF downloaded. It's in your browser's downloads" ·
  "Couldn't make the PDF".
- Reused unchanged: "Log a day first. The PDF is made from your check-ins.", the "This file isn't locked…" warning and
  the "Some characters… can't be shown in the PDF" line.
The card without Pro:
- "A longer PDF for your appointment, covering up to 12 months, made on this device. It's part of Pro. The one-page
  Appointment PDF above stays free." · "See Pro"
Pro sheet:
- New line: "A detailed doctor report" — "A longer PDF for your appointment, covering up to 12 months: cycles, symptoms,
  sleep, mood, movement and what you're taking, with questions to ask. Made on this device; nothing is sent to make it.
  Part of Pro, never a separate charge." Shown wherever she has the Report screen (every life stage but Pregnancy), in
  builds with and without a server, because it needs none.
- "Planned for Pro, not in this version yet" no longer lists "A richer PDF with trends and the write-up".
- Changed, because Pro is no longer empty without a server: "In this version Pro adds nothing yet: its features need
  Solia Health's server." → "In this version Pro adds nothing in Pregnancy yet: the detailed report is made on the Report
  screen, which Pregnancy doesn't have, and Pro's other features need Solia Health's server." (shown only when the list
  is empty, which now happens only in Pregnancy in a build with no AI server, no account backup and no free-week gate).
Website, "What Pro adds": "A detailed doctor report" (through the register; docs/plans/website-claims.md).
In the PDF (third person, like the free file): the section names; "Counts and values are as she entered them. Solia
Health does not interpret them: no diagnosis, no reference ranges and no targets."; "By calendar month. The first and
last months can be part months, so read each count beside that month's days logged."; the footer "Patient-reported data ·
Observations, not a diagnosis." with the page number and date; "Prepared by the patient from her own log. Not a
diagnosis." (the free file's line). The clinical lines are listed in docs/CLINICIAN-REVIEW.md "Detailed report".

### Claims checked against the build
- "Made on this device" / "nothing is sent to make it": see "No request" above; true in every build configuration,
  with or without a server, online or offline.
- "it leaves your device only if you share the file yourself": on the web the tap downloads the file to her own
  downloads; on a phone it opens the share sheet. Nothing else reads the bytes.
- "your changes here aren't saved": the list is component state only; no setter writes it to the record.
- "Part of Pro, never a separate charge": the only gate is `can("detailedReport")`; there is no product, price or
  purchase for the report anywhere in the code.
- "The one-page Appointment PDF above stays free": `ReportScreen`'s `pdfCard` is unchanged and still gated only by
  `can("pdfExport")`, true on every plan (unit-tested).
- Privacy & your data's files sentence ("Files you make yourself, like your appointment PDF or a POTS report or
  spreadsheet, go only where you save or send them. They aren't locked with a passphrase and never include readings…")
  stays true of the new file: see above. Legal pages are unchanged.
- **Flag (not introduced here):** `FREE_KEEPS_TRIAL` says "Your first 7 days include everything." During the free week
  the Pro-gated parts (the AI features, meal photos, and now the detailed report) follow the plan like every other Pro
  feature, so they are not open without Pro. The sentence predates this change; the owner may want it reworded.
- **Flag (not introduced here):** the free clinician summary can show a cycle table with a "temperature rise" column
  worked out from a connected device's nightly readings; whether that sits within the files sentence is worth an
  attorney's look.

## The free week no longer says "include everything" (2026-12-03)

Flag for attorney review. Pro-only features (Ask with evidence, the weekly write-up and chat, Meal photos, the detailed
report) are not open during the free week without Pro, so the sentence overstated it. Owner decision 2026-12-03: fix the
wording, no change to what is free.

- Old: "Your first 7 days include everything." (Pro sheet `FREE_KEEPS_TRIAL`, You → Help & about, Help "free week")
- New: "Your first 7 days include all logging and tracking; Pro adds the extras."
- Old: "…the first 7 days include everything, …" (Help, builds without the free-week limit)
- New: "…the first 7 days include all logging and tracking, …"

## The email list and anonymous usage counts: legal drafts, store answers and hosting (2026-12-17, docs/plans/email-list-usage.md)

**FLAG FOR ATTORNEY REVIEW.** Owner request 2026-12-17: "Emails for marketing and whatever else we can gather unidentified
information for analytics in future that doesn't violate our mantra." Two opt-in features are built (backend modules
`marketing` and `usage`, app flags `marketing` and `usage`), and **both ship switched OFF**: the flags are not in
`VITE_FEATURES`, the modules are not in `backend/config/app.json`, and in production each module answers 503 to every
request while `DATA_DIR` is unset. The live backend is on Render's free plan with no disk, so nothing can be kept yet.
The policy wording below is written so that it is true both before and after the owner turns them on: each new item
says it applies "if this version of the app has it turned on".

### What changed
- **The email list (marketing).** Opt-in only: an unticked box at account creation, or a switch in You → Plan & account,
  using the signed-in account's own address (read by the server from the account; never the optional email typed on the
  device, which stays device-only). A website sign-up exists in the backend (confirmed by an emailed link; unconfirmed
  rows deleted after 48 hours) but the website has no form: that waits for the owner (docs/WEBSITE-COMPLIANCE.md).
- **What the server keeps:** address (normalised), source (app or website), consent version, consent time, confirm time,
  and the account id for app sign-ups. Unsubscribe deletes the row; nothing is kept. Account deletion removes rows with
  that account id. Never sold or shared. The server sends only the website confirmation mail (Resend, text only); news
  mail is sent from the owner's own email tool using the portal's CSV export (confirmed rows only).
- **Who sees it:** Solia Health's owners, in the portal's Email list page; every owner action is audited.
- **Anonymous usage counts (usage).** Off until she turns it on after a preview of the exact message; at most one
  message a day; body exactly `{ v, platform, version, plan: free|pro, areas }` (areas = tab-level and You-page ids opened
  the previous local day); no Authorization, no cookie, no referrer. The server never stores the message: it adds 1 to
  `devices` and to each `dim:value` for its own receive day, kept 400 days; owners see sums masked under 10 ("fewer than
  10"), with no cross-tabulation. The message never carries style, theme, language, life stage or install age, so
  `privacy.html` §2 ("Your settings, theme and app lock PIN" never sent) stays true unchanged.

### Every changed sentence, verbatim (old → new)

`public/legal/privacy.html`
1. Short version, last sentence.
   - Old: "The one usage count we keep ourselves is an anonymous total of how often each product in "Shop by need" is
     opened: it records which product, never who, and you can turn it off (Section 3)."
   - New: "Our own server keeps some totals that name no one, described in Section 3. Two of them are counted from your
     device only if you turn them on: an anonymous total of how often each product in "Shop by need" is opened, which
     records which product, never who; and, if this version of the app has them turned on, anonymous daily usage
     counts. We send you news by email only if you join our email list, and you can leave it at any time (Section 3)."
   - Why: "the one usage count" was false with a second count, and already loose (AI daily totals, organization join
     totals and account counts exist, all described in §3). "you can turn it off" also implied a default-on count.
2. §3 table, new row "Anonymous usage counts (off until you turn them on, and only if this version of the app has them turned on)".
   - What is sent: "At most once a day, and only after the app has shown you the exact message it will send: the app version, whether you use the web, iOS or Android app, whether you have Pro or not, and which of these parts of the app you opened on the previous day: the Home, Body, Mind, Patterns and You tabs, and the pages under You for your profile, privacy, AI, plan, app, help, Pro, feedback and settings. Nothing else: no account, sign-in token, cookie, device identifier, date, life stage, settings, theme or language, and nothing you logged. It is sent without your sign-in."
   - Who receives it, and how long: "Our server does not store the message. It adds one to the number of devices that reported that day and one to the total for each value in the message (for example "iOS" or "Mind"), so it keeps only one total per value per day, with nothing that connects one value to another. Daily totals are kept for 400 days, then deleted. Only Solia Health's owners see them, and any total under 10 is shown as "fewer than 10". Like any request, it shows your device's internet address, which our software uses only in memory to limit repeated requests and does not store. Totals cannot be traced back to you or removed for one person. Turning the switch off stops the messages."
3. §3 table, new row "Our email list (optional, only if this version of the app has it turned on)".
   - What is sent: "Nothing is sent unless you ask to join. In the app you join with a box or switch that is never ticked for you (when you create your account, or in You → Plan & account); the app then asks our server to add the email address of your Solia Health account, the one you signed in with, never the optional email you can type into your profile on the device. An account with no email address (for example one made with Facebook) cannot join. If our website offers a sign-up form, you type your address there and we email you a link; you are added only after you press that link."
   - Who receives it, and how long: "Kept on our server: your email address, where you joined (the app or the website), which version of the consent wording you agreed to, and when you agreed (and, for the website, when you confirmed). If you joined from the app, the entry is linked to your account. An address typed on the website that is not confirmed within 48 hours is deleted. You can leave at any time with the unsubscribe link in every email, or in the app with the same switch; leaving deletes your entry from our list at once, and we keep no record of it. Deleting your account deletes the entry made from the app; an entry made on the website is not linked to an account, so use its unsubscribe link or ask us. Our email provider, Resend, delivers the email that confirms a website sign-up. To send our news, we copy the confirmed addresses (address, where you joined, date and your unsubscribe link) to [EMAIL MARKETING SERVICE], which holds them as our service provider only to deliver our emails, and we replace that copy with a fresh one before each send, so an address that has left the list is not mailed again. Our emails do not track whether you open them or which links you press. [Owner: before the first send, confirm that open and click tracking are off in both email services and that the copy is replaced before each send. Attorney: confirm this row before any address is collected.] We never sell the list, never share it for advertising and never upload it to an advertising platform."
4. §4 How we use information.
   - Old: "We use the limited information that reaches us only to: provide the features you turn on; keep your
     purchases working; …"
   - New: "We use the limited information that reaches us only to: provide the features you turn on; send you our news
     by email if you join our email list; count, in totals that name no one, which parts of the app are used, if you
     turn on usage counts; keep your purchases working; …" (the rest unchanged)
5. §5 Service providers.
   - Old: "Render (hosting), Resend (delivers email sign-in codes), Anthropic (AI Features you turn on, including Meal
     photos), …"
   - New: "Render (hosting), Resend (delivers email sign-in codes and the email that confirms a sign-up to our email list
     made on our website), [EMAIL MARKETING SERVICE] (sends our news emails to the addresses on our email list, only if
     you join it), Anthropic (AI Features you turn on, including Meal photos), …"
6. §5 Shops you choose to visit. **Fixes a sentence that was already false** (the count has been opt-in since 2026-11-25:
   `src/lib/record.js` `shopTapsOn`, false or missing = off; `src/lib/privacyFlows.js:47-48`).
   - Old: "When you open a link, it opens in your browser. Unless you turn it off (You → Privacy & your data → "Count my
     shop taps anonymously"), opening a product also tells our server which product was opened: …"
   - New: "When you open a link, it opens in your browser. This count is off until you turn it on. If you turn it on
     (You → Privacy & your data → "Count my shop taps anonymously"), opening a product also tells our server which
     product was opened: …"
7. §6 What we never do, third bullet.
   - Old: "Our own server keeps one anonymous count, the Shop tap totals described in Section 3, only if you turn it on,
     and you can turn it off again."
   - New: "Our own server receives two anonymous counts from the app, each only if you turn it on, and you can turn
     either off again: the Shop tap totals and, if this version of the app has them turned on, the daily usage counts,
     both described in Section 3."
   - The first sentence ("no advertising, crash-reporting or third-party analytics or tracking software") is unchanged
     and stays true: the usage counts are first-party, with no SDK.
8. §10 Your choices, new bullet: "Leave our email list at any time with the unsubscribe link in any of our emails or,
   in the app, in You → Plan & account. Your entry is deleted from our list at once."
9. §10 Delete your account.
   - Old: "the account record and every session are removed from our server at once."
   - New: "the account record and every session, and the entry on our email list that you made from the app (if any),
     are removed from our server at once." (The backend brief requires the list removal to finish before
     `DELETE /api/accounts/me` answers; the backend agent must keep that true.)
10. §11 CCPA table, Identifiers row.
   - Old: "IP address, sign-in email and account id, anonymous app user id, or your account number while signed in (for
     purchases), hashed email (backup account), push address | You, your device, sign-in providers | Provide features,
     sign-in, security | Render, Resend, RevenueCat"
   - New: "… push address, the email address on our email list (only if you join it) | You, your device, sign-in
     providers | Provide features, sign-in, security; our news emails, only if you join our email list | Render,
     Resend, RevenueCat; [EMAIL MARKETING SERVICE] (email list only)"
11. §11 CCPA table, Personal records row.
   - Old: "Your sign-in email and the name a provider sends, kept in your account | You, Apple, Google, Facebook |
     Sign-in | Render, Resend (email code only)"
   - New: "Your sign-in email and the name a provider sends, kept in your account; the email address on our email list,
     only if you join it | You, Apple, Google, Facebook | Sign-in; our news emails, only if you join our email list |
     Render, Resend (sign-in codes, and the email that confirms a website sign-up to our email list), [EMAIL MARKETING
     SERVICE] (email list only)"
12. §13 counsel note.
   - Old: "[Counsel: confirm age rules; an age gate is not yet built.]"
   - New: "[Counsel: confirm age rules; an age gate is not yet built. Also confirm whether anyone under 18 may join our
     email list.]"

`public/legal/health-data.html`
13. §1 table, new row: "Your email address on our email list, which can show that you use a reproductive and women's
    health app (only if you join the list, where this version of the app has it turned on)" | "To send you the news
    emails you asked for, until you leave the list."
14. §1 use.
   - Old: "We do not use it for advertising, and we never collect precise location or set geofences around health care
     facilities."
   - New: "We do not use it for advertising, except that, if you join our email list, we send our own news to the
     address you gave us; we never use consumer health data to target ads, and never give it to advertisers or upload it
     to an advertising platform. [Counsel: confirm whether sending our own news emails to people on the list is
     "advertising" or "marketing" under the Acts, and the consent wording it needs.] We never collect precise location
     or set geofences around health care facilities."
   - Why: §1's own definition says even the fact of using the app can be consumer health data, so a mailing list of
     its users, used for our news, made the flat "We do not use it for advertising" false when the list is on. This is
     a narrowing the feature forces; the attorney may prefer to restrict the list instead.
15. §3 processors, two new entries: "Resend, Inc.: delivers the email that confirms a sign-up to our email list made on
    our website (and sign-in codes), with your email address only." and "[EMAIL MARKETING SERVICE]: sends our news emails
    to the addresses on our email list, only if you join it, with your email address and your unsubscribe link only."
    (The list had no email service at all, which was already short for sign-in codes.)
16. §4 consent, new sentence after "collection then stops.": "For our email list, you can also leave with the
    unsubscribe link in any of our emails, which deletes your address from our list at once." (A website subscriber
    has no Settings.)
17. §4 counsel note. **Fixes a sentence that was already false.**
   - Old: "(… a product identifier with nothing that identifies a person or device, counted by default with a switch to
     turn it off) are not consumer health data under the Acts; if they are, the count must become opt-in."
   - New: "(… counted only after the user turns the count on, off by default since 2026-11-25) are not consumer health
     data under the Acts. Also confirm the same for the optional anonymous daily usage counts (…). Also confirm the
     consent for our email list (…): an unticked box or switch in the app, or a website form confirmed by email; whether
     that meets the Acts' consent standard …, and whether a separate consent screen is needed."

`public/legal/terms.html`
18. "Electronic communications", new last sentence: "This does not sign you up for our news emails: we send those only
    if you join our email list, and you can leave it at any time (see the Privacy Policy)." (So the consent to
    electronic notices cannot be read as consent to marketing.)

Not changed, checked: privacy.html §2 list (the usage message carries none of it), "This website" (pinned by
`src/lib/site.test.mjs:631-639`; the site does not change), §6 "never sell / never share", §11 "Shine the Light", §12
("we do none of these": sending our own news to subscribers is not sale, targeted advertising or profiling, but see the
counsel items), terms §6 "Your account holds how you sign in, your sign-in email and your name" (the list entry is
separate from the account record).

### Store declarations
Nothing changes while both flags are off. `docs/STORE-SETUP.md` §10 lists what changes when each is turned on: Email
Address gains "Developer's Advertising or Marketing" (App Store) / "Marketing" (Play); Product Interaction already has
Analytics on iOS, and Play's App interactions gains Analytics. `ios/App/App/PrivacyInfo.xcprivacy` is not changed (the
features are off); two of its comments are already stale (email: "No account record is kept"; shop taps: "On by
default").

### Already false elsewhere, noted and NOT changed here (outside this task's files)
- `site/ads.mjs:143-145` → `docs/marketing/ADS.md:13-15`: "no ad network code, no tracking pixel and no analytics on the
  website or in the app." Becomes false the day `usage` is turned on ("no analytics … in the app" has no "third-party"
  qualifier), and "That is the whole plan" is strained by an email list. Change it (and regenerate ADS.md with
  `npm run site:ads`) in the release that turns `usage` on, e.g. "no third-party analytics", with the owner's approval.
- `README.md:112-113` "the one usage count is the anonymous Shop tap total (a product id only, on by default, her switch
  turns it off …)": already false (opt-in since 2026-11-25) and false again with usage counts.
- `docs/MONETIZATION.md:11` "Cyra has no analytics, advertising or tracking code.": false once `usage` is on.
- Website `/delete-account/` (`site/pages/delete.mjs:48-62`): "what is deleted" lacks the email-list entry and "daily
  totals that name no one" lacks the usage totals once the features are on; `src/lib/site.test.mjs:572` pins exactly two
  "kept 400 days", so that test changes in the same release.
- `health-data.html` §1 row "The fact that you have an account … linked to an email hash, push address or anonymous
  purchase id": the account itself holds the sign-in email, not a hash (only the backup account uses a hash). Predates
  this change; for the attorney.
- `docs/PRIVACY-AUDIT.md` historic lines 123 ("Cyra sends no email …") and 132 ("There are no email or analytics
  vendors."), and the Play notes (~173-182, "held for up to 5 minutes", "there is no account"): stale history; left as
  history, superseded by this entry and STORE-SETUP.md §10.

### Hosting (render.yaml, .env.example)
`render.yaml` is documentation: the live services were made in the dashboard. Its `cyra-backend` block now describes
the live service (https://cyra-backend-w4y3.onrender.com, `plan: free`, no root directory with `cd backend && …`
commands, no disk, no health check path) and lists the turn-on steps (Starter plan, 1 GB disk at /var/data,
`DATA_DIR=/var/data`, health check `/health`, `RESEND_API_KEY`, `EMAIL_FROM` with open/click tracking off,
`ADMIN_EMAILS`, the two modules in `backend/config/app.json`, a storage check, then the flags). `NODE_VERSION` is
documented as "22" (Node 20 is end of life; the live value could not be read). The static site's `VITE_API_BASE` is
now the real `-w4y3` host, and the `VITE_FEATURES` comment lists `usage` and `marketing`. `.env.example` documents the
same.

### For counsel and the owner (open; nothing may be collected until these are settled)
1. **The policies are drafts, "not in effect".** No address may be collected (app or website) until the Privacy Policy
   and the Consumer Health Data Policy with these rows are approved and published (CCPA notice at collection). The
   `[EMAIL MARKETING SERVICE]` placeholder must name the owner's chosen tool.
2. **Commercial email (CAN-SPAM):** every news email needs the company's legal name and a valid postal address
   (`[COMPANY LEGAL NAME]`, `[MAILING ADDRESS]` are still placeholders) and a working unsubscribe (the CSV carries each
   row's `unsubscribe_url`; the server accepts RFC 8058 one-click).
3. **Washington My Health My Data Act (and Nevada, Connecticut):** whether an email list of a reproductive-health app's
   users is consumer health data; the consent wording for the app's box and switch and for a website form; whether a
   separate consent screen is needed; whether "advertising" in health-data.html §1 covers our own news emails.
4. **Minimum age:** no age gate exists; whether users under 18 (or 13-17 with permission) may be on the list.
5. **Whether app users' account emails may be marketed to at all**, given the sign-in and registration copy (the
   optional registration email is promised device-only and is never used; only the account address, with her tick).
6. **The email providers and their tracking settings:** Resend (confirmation mail) and the owner's news tool. The
   policy says our emails do not track opens or clicks: open and click tracking must be OFF in both, and the copy at
   the news tool must be replaced with a fresh export before each send (the policy says so). The provider's own
   retention of addresses and suppression lists needs a look.
7. **The website sign-up** is an owner decision that overrides the 2026-11-26 rule (docs/WEBSITE-COMPLIANCE.md).
8. **CCPA "In the past 12 months"** table: the new entries say "only if you join it"; while the feature is off nothing
   in them has been collected. Confirm that is acceptable wording, or add the rows only when the feature goes live.
9. **Usage counts:** confirm they are not personal information or consumer health data (no identifier; area ids such as
   "body" or "mind" are tab names, opened the previous day; daily totals only; the host still sees the IP address).

## The email list and usage counts: review fixes (2026-12-17, docs/plans/email-list-usage.md)

**FLAG FOR ATTORNEY REVIEW.** An independent review of the two opt-in features (both still switched OFF) found seven
problems; all are fixed. No promise is weakened: three sentences said more than was true and are corrected, the rest
gain detail.

### Behaviour
- **The sign-up box (app).** A ticked box kept in this tab across a web sign-in redirect is now read only on that
  redirect's own return with a code, and forgotten on every other load, when the box is unticked, and when the sign-in
  fails. Before, a failed or abandoned redirect left it behind, so a later sign-in with the box unticked still joined
  the list.
- **Usage totals.** Every number shown is rounded to the nearest 5 (under 10 still "fewer than 10"), and a number that
  could be used to work out a hidden one by subtraction (the total, the days and the platforms, plans or versions each
  add up to the same total) is shown as "hidden". Before, an exact total minus the shown rows gave the hidden one.
- **Website sign-up.** The page is answered before anything is looked up, saved or mailed, so the response time no
  longer tells whether an address is already on the list.
- **Confirm link.** Opening it shows a page with one Confirm button; only pressing it (a POST) confirms. Email security
  scanners that open links no longer confirm addresses nobody asked for. Unsubscribe already worked this way.
- **Pending sign-ups.** Expire 48 hours after the first sign-up (a repeat no longer restarts the clock), with at most
  3 confirmation mails in that time.
- **The app switch** also shows "on" when her account's address is on the list from a confirmed website sign-up.

### Every changed sentence, verbatim (old → new)
- App sign-up box: "…unsubscribe any time. Never sold or shared, and your health log is never involved." →
  "…unsubscribe any time. Never sold, and never shared for advertising. Your health log is never involved." (the
  switch's hint the same). Why: the email service that sends the news holds a copy, so "never shared" was false; the
  new words match privacy.html §5 ("never sell … never 'share' it for cross-context behavioral advertising").
- What signing in shares: "Your address is never sold or shared, and your health log is never involved." →
  "Your address is never sold, and never shared for advertising. Your health log is never involved."
- Unsubscribe page: "…Your address is deleted from the list, and nothing about it is kept." → "…Your address is
  deleted from Solia Health's list." Why: the owner's email tool may still hold an earlier export.
- Confirmation mail and confirm page: "Solia Health never sells or shares this list." → "Solia Health never sells this
  list, and never shares it for advertising."
- Usage switch hint and the privacy dashboard row: "…which main screens … were opened the day before…" → "…opened on
  the last earlier day you used the app…" Why: the app sends the latest earlier day she used it, which may be several
  days back. privacy.html §3 "on the previous day" → "on the last earlier day you used the app" for the same reason.
- Usage "kept" sentences (sheet and dashboard): "…and nobody sees a total under 10." → "…Nobody sees a total under 10,
  other totals are shown rounded to the nearest 5, and any total that could be used to work out a hidden one is hidden
  too." privacy.html §3: "Only Solia Health's owners see them, and any total under 10 is shown as "fewer than 10"." →
  "Only Solia Health's owners see them; any total under 10 is shown as "fewer than 10", other totals are shown rounded
  to the nearest 5, and a total that could be used to work out a hidden one is hidden too."
- Portal (owners only): the Email list note "never sold or shared" → "never sold, and never shared for advertising";
  the delete confirm drops "Nothing about it is kept."; the Usage note describes rounding and "hidden" and "the last
  earlier day it used the app".

## The website's launch-list form, built switched off (2026-12-17, docs/plans/website.md)

Flag for attorney review. Owner decision 2026-12-17: "Add it, switched off". The website gains a small email form on its
front page (`site/pages/home.mjs` launchList) that appears only in a build with `VITE_SITE_SIGNUP=on` and an https
`VITE_API_BASE`; the live site has no form until the owner turns it on (after the backend disk, the `marketing` module,
Resend with tracking off and the attorney-approved policy). It is the owner's one written exception to the 2026-11-26
rule that the site requests nothing from another origin: only this form, only to our own backend, only when on.

- `public/legal/privacy.html` §3 "This website", second paragraph. Added (true with the form off and on): "If this
  website shows a form to join our email list and you submit it, your browser sends the address you typed to our server
  (and, like any connection, your IP address), as described under "Our email list" in the table above; the form stores
  nothing on your device." Nothing removed; the draft banner and every earlier sentence of the section are unchanged
  ("sets no cookies, stores nothing in your browser and loads nothing from any other company" stays true: a form she
  submits loads nothing and stores nothing).
- New website words, shown only when switched on: "Email address" (label), "Join the launch list" (the button: the
  consent action), "We'll email a link to confirm. News about Solia Health only. Unsubscribe any time. Never sold, never
  shared for advertising." and a "Privacy Policy" link. Attorney: confirm this as the consent wording (Washington My
  Health My Data Act; CCPA notice at collection), and "never shared for advertising" (the policy's own words) rather than
  a bare "never shared", since confirmed addresses are copied to `[EMAIL MARKETING SERVICE]` as a service provider.
- Unchanged and still true in both states: the notice bar "No cookies. No trackers. This website stores nothing on your
  device." and the Questions answer "These pages set no cookies and load nothing from other sites."


## Policy sentences made literally true (2026-12-19, docs/legal/PRIVACY-GAP-ANALYSIS.md Part 3)

Flag for attorney review. Owner decision 2026-12-19: fix the policy sentences that are not literally true of the build,
text only, no behavior change, and never weaken a privacy claim. Both pages keep their "Draft, not in effect" banners.
Every changed sentence, old → new:

- `public/legal/privacy.html` §3, "AI questions and write-ups", What is sent (gap item 4; `backend/src/modules/ai/tasks.js:136`,
  `:181` keeps at most 6 earlier messages, role user or assistant; `backend/src/modules/ai/evidence.js` `validateEvidence`):
  "The question you type (up to 500 characters), or a summary of your log that has no dates, notes or anything that
  names you." → "The question you type (up to 500 characters); or a summary of your log that has no dates, notes or
  anything that names you; or, in chat, your message (up to 500 characters) with your last few messages in that chat
  (up to 6, yours and the AI's replies) and that summary; or, for "Ask with evidence", your question and, only if you
  tick it, that summary."
- `public/legal/privacy.html` §3, "AI questions and write-ups", Who receives it (gap item 5; `evidence.js` sends only the
  question and the optional summary: no account id, email or metadata). Added after the retention placeholder: "To find
  sources for "Ask with evidence", Anthropic may run web searches based on what you send; no account details are
  included. [confirm with Anthropic's terms before publishing]"
- `public/legal/privacy.html` §5, Service providers: "Anthropic (AI Features you turn on, including Meal photos)" →
  "Anthropic (AI Features you turn on, including Meal photos; for "Ask with evidence" it may run web searches based on
  what you send, with no account details [confirm with Anthropic's terms before publishing])".
- `public/legal/privacy.html` §3, "Backup account (where offered)", Who receives it (gap item 1): "The hash and token are
  kept until you delete the backup account or it expires." → "The hash and token are kept until you delete the backup
  account, or until it is deleted automatically 365 days after you last saved a backup with it."
- `public/legal/privacy.html` §3, the cloud backup row's name: "Encrypted cloud backup (optional, with an account)" →
  "Encrypted cloud backup (optional, with an account, where offered)" (off in production: `src/lib/features.js`,
  backup module not in `backend/config/app.json` modules). Its retention sentence "Kept until you delete it, and deleted
  automatically 365 days after you last saved it." is **unchanged, because it is true**: the app's only cloud backup is
  the account backup (`src/lib/cloudBackup.js` "the app uses cloudAccounts"; `src/lib/account.js:77`
  `/api/backup/account`), whose row expires `accountTtlDays` (365) after the last write and is removed by the hourly
  sweep (`backend/src/modules/backup/index.js:68`, `:192`, `:281-287`; `backend/config/app.json:48`). The 90-day
  `ttlDays` applies only to the id-and-token scaffold (`cloudBackup` in `src/lib/cloudBackup.js`), which the app does
  not call. Gap item 1's premise was wrong on this point.
- `public/legal/privacy.html` §6, What we never do (gap item 3; `src/App.jsx:518` → `src/lib/purchase.js:74-83`
  `startStore`; `:992` `linkAccount` while signed in; `storeFor` gives the web no store, so the web app never contacts
  RevenueCat): "The app contains no advertising, crash-reporting or third-party analytics or tracking software, and fonts
  are built in, so no third party is contacted when you simply use the app." → "The app contains no advertising,
  crash-reporting or third-party analytics or tracking software, and fonts are built in, so no advertising, analytics or
  tracking company is contacted when you use the app, and no third party is contacted when you simply use the web app.
  On the iPhone and Android apps, each time the app starts it asks RevenueCat, which manages Pro subscriptions for
  Apple's and Google's stores, whether you have Pro; that request carries an anonymous app user id (or, while you are
  signed in, your account number) and nothing you log (see "Pro and tips" in Section 3)." The rest of the bullet is
  unchanged. Attorney: confirm on a device what the RevenueCat library sends at start (gap N4).
- `public/legal/health-data.html` §1, accounts row (gap item 2): "…linked to an email hash, push address or anonymous
  purchase id" → "…linked to your sign-in account and its email (if it has one), a one-way hash of your email for a
  backup account, a push address, or an anonymous purchase id (or, while you are signed in, your account number)".
- `public/legal/health-data.html` §1 (gap item 10): "Life-stage group and yes/no symptom flags (anonymous weekly counts)"
  → "… (anonymous weekly counts, where offered)"; "Your encrypted backup" → "Your encrypted backup (where offered)".
- `public/legal/health-data.html` §3, Anthropic bullet (gap item 5). Added: "To find sources for "Ask with evidence",
  Anthropic may run web searches based on what you send; no account details are included. [confirm with Anthropic's
  terms before publishing]"

Checked, no edit: RevenueCat device-identifier collection stays off: `src/lib/purchase.js` calls no
`collectDeviceIdentifiers`, attribution or attribute setter, and `src/lib/purchase.test.mjs:143` fails if one is added
(gap item 14). No other "no third party is contacted" claim exists in the app UI, the website, its claims register
(`site/pages/copy.mjs`, `docs/plans/website-claims.md`) or `docs/STORE-SETUP.md`; "no third-party analytics or tracking
code" (`site/ads.mjs`, privacy.html short version) stays true. Left for the attorney, contracts or new processes (wording
unchanged): gap items 6, 7, 8, 9, 11, 12, 13. `src/lib/legal.test.mjs` now pins the corrected sentences.

## AI for paying customers only, with a per-account spend budget (2026-12-20 / 2026-12-21, docs/MONETIZATION.md §1f)

### What changed
- **The server now asks RevenueCat whether an account is paying.** `backend/src/modules/ai/proStatus.js` (through the
  existing client, `backend/src/modules/subscriptions/revenuecat.js` `proStatus`: `GET /v1/subscribers/{app_user_id}`).
  Sent: her Solia Health account number only, which RevenueCat already holds (the app logs in to RevenueCat with it while
  she is signed in, `src/lib/purchase.js` `linkAccount`). Read from the answer: whether the Pro entitlement is active, the
  period type of its subscription ("normal" = paid; "trial" / "intro" = not yet) and which product (monthly, yearly or a
  promotional grant). Kept: `{ paid, plan }` in the server's memory for 10 minutes per account (1 minute after a failed
  lookup), cleared on restart; nothing on disk, nothing logged (a failure keeps only RevenueCat's fixed error category for
  the portal's Readiness row, never an account id). An active portal grant (`subs_grants`, already on the server) counts
  as paying without asking RevenueCat. Without `REVENUECAT_SECRET_KEY` / `REVENUECAT_PROJECT_ID` nothing is asked.
- **One new field on an existing row.** `ai_usage` (`<account>:<YYYY-MM>`) gains `spend` (the estimated US-dollar cost of
  her AI requests that month, from the API's token and web-search totals × the AI costs page's prices, rounded to
  0.0001) and `capped` (1 when a request was refused for the spend budget). Counts and a dollar total only: never a
  question, an answer, a photo or anything she logged. Deleted with the account, as before. The guest (no sign-in) path
  keeps the same in memory only.
- **Who gets AI.** Paying Pro accounts: 10 evidence questions, 40 chat messages, 4 write-ups, 20 meal photos a month,
  within a spend budget ($4.00 monthly plan, $1.60 yearly plan, grant or unverifiable). Everyone else signed in (the free
  week, a store free trial): none (402 `pro-required`, nothing forwarded). In the app, `src/lib/plan.js`
  `PRO_UNPAID_PLAN` keeps the AI features closed while the store reports a TRIAL or INTRO period
  (`src/lib/purchase.js` `paidPro`); nothing new is stored on the device (the period type is read from RevenueCat's
  answer and kept in memory only, like `owned`).

### Every changed user-visible sentence, verbatim (old → new)
- `src/lib/aiFeatures.js` AI_COPY.offLine: "…It keeps two counts: how many you've used this month, and a daily total of
  how much AI processing everyone's requests used together, which isn't linked to you…" → "…It keeps how many you've used
  this month and roughly what they cost, and a daily total of how much AI processing everyone's requests used together,
  which isn't linked to you…"
- AI_COPY.sheetLead: "It keeps two counts: how many you've sent this month, and a daily total…" → "It keeps how many
  you've sent this month and roughly what they cost, and a daily total…"
- AI_COPY.leftChat / leftWeekly: "N of M chat messages left this month." / "N of M write-ups left this month." → "Up to N
  of M chat messages left this month." / "Up to N of M write-ups left this month."
- AI_COPY.noAnswer: "No answer came back from Solia Health's AI, and it didn't count toward this month. Try again
  later." → "No answer came back from Solia Health's AI, and it isn't counted as one of this month's. Try again later."
- New AI_COPY.limitBudget: "You've used this month's AI allowance, so nothing was sent. It starts again on <date>."
- New AI_COPY.proPaid: "AI unlocks once your first payment goes through. Nothing was sent."
- `src/lib/evidence.js` EVIDENCE_COPY "Kept": "It keeps how many questions you asked this month, and a daily total…" →
  "It keeps how many questions you asked this month and roughly what they cost, and a daily total…"; left: "N of M
  questions left this month." → "Up to N of M questions left this month."; new limitBudget (as above) and proPaid (as
  above).
- `src/lib/mealPhoto.js` MEAL_COPY.sheetLead: "It keeps two counts: how many photos you've sent this month, and a daily
  total…" → "It keeps how many photos you've sent this month and roughly what they cost, and a daily total…"; noAnswer:
  "No answer came back, and it didn't count toward this month. Try again in a moment." → "No answer came back, and it
  isn't counted as one of this month's photos. Try again in a moment."; left: "N of M meal photos left this month." → "Up
  to N of M meal photos left this month."; new limitBudget: "You've used this month's AI allowance, so this one wasn't
  read and nothing went to Anthropic. It starts again on <date>."; new proPaid: "AI unlocks once your first payment goes
  through. This photo wasn't sent."
- `src/lib/disclosures.js` (signed-in account): "If you use Pro's AI, it also counts how many questions and meal photos
  you sent this month, never what they said or showed." → "If you use Pro's AI, it also counts how many questions and
  meal photos you sent this month and roughly what they cost, never what they said or showed."
- `src/lib/signin.js` deleteBody (both versions): "…your monthly AI use counts, …" → "…your monthly AI use counts and
  their estimated cost, …"
- New `src/components/ProSheet.jsx` AI_PAID_ONLY (under "What Pro adds" wherever the AI lines show and Pro isn't on; also
  on the website's pricing, `site/pages/home.mjs`): "Pro's AI features start with your first payment: they aren't part
  of the free week or a free trial."
- New ProSheet AI_WAITING (Pro on in its store free trial): "AI unlocks once your first payment goes through."
- `public/legal/privacy.html` §3 AI row: "It keeps two kinds of count: how many questions, chat messages and write-ups
  each signed-in account used this month, to apply the monthly allowance (deleted with the account); and, …" → "It keeps
  two kinds of count: how many questions, chat messages and write-ups each signed-in account used this month, and an
  estimate in US dollars of what that account's requests cost us this month, to apply the monthly allowance and spending
  limit (deleted with the account); and, …"
- privacy.html §3 Meal photos row: "…how many photos each signed-in account sent this month (up to 60 a month; deleted
  with the account), and the daily totals…" → "…how many photos each signed-in account sent this month (up to 20 a
  month, within the same monthly spending limit; deleted with the account) with the estimated cost, and the daily
  totals…"
- privacy.html §3 "Pro and tips" row, added after "We send RevenueCat no name, email or health information.": "AI
  features are for paying Pro subscribers only: when you use one while signed in, our server asks RevenueCat whether your
  account has a paid Pro subscription and on which plan, sending only your account number. It remembers the answer in
  its memory for up to 10 minutes and stores nothing about it."
- Portal only (owners): AI costs page "Per-account spend budgets" panel; Readiness row "AI for paying customers only"
  ("Trial AI limits not active: RevenueCat not configured. …" when the key is missing); NO_SHUTOFF_LINE "Nothing is
  switched off when the budget is passed. The per-person monthly caps remain the hard limit." → "Nothing is switched off
  when this budget is passed. Each account's monthly caps and spend budget remain the hard limit." (also in the budget
  alert email).

### For counsel
- RevenueCat already received the account number; what is new is that our server, not only the app, asks it about a
  specific account, at the moment she uses an AI feature. The privacy policy's "Pro and tips" row now says so.
- VERIFY BEFORE GO-LIVE: RevenueCat's v1 subscriber response fields (`entitlements[ent].expires_date`,
  `grace_period_expires_date`, `product_identifier`; `subscriptions[product].period_type`, `store`) and the Capacitor
  SDK's `EntitlementInfo.periodType` were written without access to RevenueCat's docs.

## Ask's "Also ask" AI fallback: paying Pro only and counted (2026-12-21, docs/MONETIZATION.md §1f)

### What changed
- **Server.** `POST /api/ai/ask` now follows the same rules as the other AI routes (`backend/src/modules/ai/index.js`
  METERED, `usage.js` kind `ask`): with an Anthropic key set it needs sign-in where sign-in exists (401), a paying Pro
  account (402 `pro-required` in the free week or a store free trial), 20 a month, and room in the account's monthly
  spend budget (refused before the call; ceiling $0.088). The account's month row (`ai_usage`) gains an `ask` count and
  the estimated cost goes into its `spend`; the question itself is still never stored or logged. A red-flag question is
  still answered at once, and a server without a key still answers from the written library, unmetered.
- **App.** `src/lib/plan.js` entitlement `aiAsk` (in `AI_FEATURES`, so off in the free plan and while a store trial
  waits for payment). `App.jsx` runAsk sends nothing without it and now goes through `lib/aiClient.js` `askAi`, which adds
  her session token (Authorization header) while she is signed in; the body is still `{ question }`. Without paid Pro,
  Ask (Mind → Journey) and You → Solia Health's AI show the Pro chip with "With Pro, Solia Health's AI can also try
  questions the library can't answer. The library's answers stay free." and "See what Pro adds", or during a store free
  trial "AI unlocks once your first payment goes through." The on-device library's answers stay free.

### Every changed user-visible sentence, verbatim (old → new)
- Ask footer (`src/locales/en-ui.js` ask.questionsTheLibraryAnswersStay): "Questions the library answers stay on this
  device. If you turn on Solia Health's AI, only questions the library can't answer are sent, and never with your name
  or account." → "Questions the library answers stay on this device. If you turn on Solia Health's AI (part of Pro), only
  questions the library can't answer are sent. While you're signed in, your sign-in goes with them so they count toward
  your monthly AI allowance." (The old "never with … account" would be false now that the token goes with it.)
- "Exactly what's sent" (`src/components/Details.jsx` AiFacts, on Ask, You → Solia Health's AI and the privacy flows):
  "The question you typed (up to 500 characters) is sent. Your name, account and life stage don't go with it." → "The
  question you typed (up to 500 characters) is sent. Your life stage and your log don't go with it. While you're signed
  in, your sign-in goes with it so it counts toward your monthly AI allowance."; "Solia Health doesn't keep your
  question. Anthropic keeps it for a limited time under its own terms." → "Solia Health doesn't keep your question, only
  how many your account asked this month and their estimated cost (deleted with your account). Anthropic keeps the
  question for a limited time under its own terms."
- Privacy flows, "Ask Solia Health's AI" (`src/lib/privacyFlows.js` FLOW_COPY ai): "Only a question you type, and only
  when Solia Health's written library can't answer it. It goes through Solia Health's server to Anthropic, which keeps
  it for a limited time." → "Only a question you type, and only when Solia Health's written library can't answer it
  (part of Pro). It goes through Solia Health's server to Anthropic, which keeps it for a limited time; while you're
  signed in, your sign-in goes with it so it counts toward your monthly AI allowance."
- New (`src/lib/aiFeatures.js` AI_COPY): askLocked "With Pro, Solia Health's AI can also try questions the library
  can't answer. The library's answers stay free."; waiting "AI unlocks once your first payment goes through."; limitAsk
  "You've asked this month's {n} AI questions, so nothing was sent. They start again on {date}." Ask's answer card also
  reuses the existing proPaid ("AI unlocks once your first payment goes through. Nothing was sent."), signin ("Sign in to
  use Solia Health's AI. Nothing was sent."), limitBudget and, for a guest, GUEST_COPY.ai ("Create an account to use
  this. Nothing was sent.").
- privacy.html §3 AI row, first column: "AI questions and write-ups (opt-in)" → "AI questions and write-ups (opt-in, for
  paying Pro subscribers)". Second column: "The question you type (up to 500 characters); …" → "The question you type
  (up to 500 characters), for Ask's "Also ask" option when our written library on your device has no answer (questions
  the library answers never leave your device); …"; "The app shows you exactly what will be sent before you send it." →
  "The app shows you exactly what will be sent before you send it (for the "Also ask" option, the app explains what is
  sent next to the switch). While you are signed in, your sign-in goes with each request so it can be counted toward
  your monthly allowance."

Checked, no edit: `src/lib/disclosures.js` already says "If you use Pro's AI, it also counts how many questions and meal
photos you sent this month and roughly what they cost, never what they said or showed." (now true of Ask too); the
account-deletion sentence ("your monthly AI use counts and their estimated cost") covers the new `ask` count;
`AI_DISCLOSURE` (Ask's switch) is unchanged and still true; the website and its claims register say nothing about Ask's
fallback.

### For counsel
- Before this change Ask's fallback questions reached our server without any account link. Now, while she is signed
  in, the request carries her session token, so our server knows which account asked (it keeps only a count and an
  estimated cost per month, never the text). The sentences above say so; please confirm the privacy policy row.

## MedlinePlus summaries built into the app (2026-12-21)

### What changed
- **App.** You → Help & about → Learn gains "Health topics from MedlinePlus": short NLM health topic summaries
  (`src/lib/medlineplus.js`, text in `src/lib/medlineplusData.js`). The same entries open from the Learn explainers and
  from under an answer from Ask's written library when her question names a topic. The match is a regular expression run
  on the device (`medlineForQuestion`); nothing about the question or the topic goes anywhere.
- **Build.** `scripts/medlineplus-import.mjs` downloads NLM's health topics XML and writes the data file. It runs only on
  a developer's machine or in CI, never in the app. The app makes no request to MedlinePlus, MedlinePlus Connect
  (wsearch / connect.medlineplus.gov) or any other service for these summaries; they work offline.
- **The one way out.** Each summary has "Read the full topic on MedlinePlus.gov", a plain link (`rel="noopener noreferrer"`,
  opened by `lib/links.js openExternal`: a new tab on the web with `noopener,noreferrer`, the system browser on the
  phone). It opens only when she taps it, carries nothing from Solia Health in the address, and sends no referrer. The
  sheet says so beside it. medlineplus.gov then sees that visit as any website would: her IP address, browser and which
  topic page she opened.
- **State.** Imported 2026-12-21 from NLM's `mplus_topics_2026-12-19.xml`: 14 topics, real NLM text, shown in shipping
  builds. (Placeholders, if a data file ever holds them, are listed only in QA builds with devGallery.) The import
  script's own download runs through curl when HTTPS_PROXY is set, at build time only; the app still makes no request.

### Every new user-visible sentence, verbatim
- "Short summaries from the U.S. National Library of Medicine, built into the app. Reading one sends nothing." (true: the
  text is in the bundle; opening a summary is a state change only)
- "Leaves Solia Health and opens medlineplus.gov in your browser. MedlinePlus sees that visit; nothing from your log is
  sent." (true: the address is the topic page as published, no query added, no referrer)
- "Source: MedlinePlus.gov, U.S. National Library of Medicine", "Solia Health isn't affiliated with or endorsed by the
  National Library of Medicine.", "This is general information, not a diagnosis. Your clinician can tell you what it
  means for you."
- privacy.html Section 5, new bullet "Health information pages you choose to open (MedlinePlus)" (below).
  Changed 2026-12-28: the bullet's last sentences now say the week-by-week pregnancy card links to womenshealth.gov and
  nichd.nih.gov (it linked to MedlinePlus before). Same behaviour: a plain link, opened only by her tap, nothing added.
  Counsel should confirm the wording.

### Claims checked against the build
- privacy.html §6 "no third party is contacted when you simply use the web app": still true; reading a summary contacts
  no one. A MedlinePlus page is opened only by her tap, like a Shop link, and §5 now says so.
- The website (`site/pages/`, claims register) says nothing about what the app contacts beyond "Nothing about your health
  leaves unless you choose."; still true, so no change and `node site/build/claims.mjs --check` passes unchanged.
- `public/legal/health-data.html`: no change; opening a public web page she chooses is not data we collect or share.

### For counsel
- Confirm the §5 bullet. A visit to a topic page (for example the PCOS page) tells NLM's site, under its own policy, that
  someone at that IP address read about that topic; the app says this beside the link.

## Bring your history: period days read from another app's export, on the device (2026-12-21, docs/plans/import-history.md)

### What changed
- **App.** Registration's cycle step gains "Coming from another app? Bring your history", and You → Privacy & your data
  gains a "Bring your history" card (`src/components/ImportHistory.jsx`). She picks a file another period app exported
  (Clue or Flo JSON, or a CSV list of dates); the app shows what it found and adds the period days only when she taps
  Add.
- **Where the file goes.** Nowhere. The file input hands the file to `FileReader` in the page; its text goes to
  `src/lib/importHistory.js`, a pure module with no network and no storage call (pinned by a unit test that reads both
  sources, and by `e2e/import-history.spec.mjs`, which records every request during an import and finds none). The
  file itself is not copied or kept; only the period days she confirms are written into her record, where they are
  stored, backed up and deleted like any other day.
- **What is read from the file.** Dates of period days and spotting, and a flow level from Clue and CSV files. Nothing
  else is kept: symptoms, moods, temperatures, tests and notes are counted and dropped. The preview can name up to six
  kinds of entry it left out; those are the file's own type names ("pain", "feelings"), only when they are a plain
  word of at most 30 letters, never a value and never note text.
- **What is new in the record.** A day brought in carries `src: "import"` (documented and validated in
  `src/lib/record.js`). No new record key. Nothing new leaves the device: these days are in the encrypted backup she
  may save, as every day is. They are not check-ins, so they add nothing to the weekly counts (`contribute()` runs on a
  saved check-in only) and are excluded from the AI summary's `daysLogged` and symptom counts; the summary's cycle
  lengths, which she previews before sending, do use the imported period starts.
- **The CSV template.** "Get a CSV template" writes a five-line example file on the device (`lib/files.js saveFile`,
  as the report downloads do). It holds made-up dates and none of her data.
- **No new third party.** No logo, link or request to Clue or Flo. The app names them in words only.

### Every new user-visible sentence about privacy, verbatim
- "Have your periods in another app? Bring them here. The file is read on this device and never uploaded." (true: see
  "Where the file goes")
- "Only period days come in. Notes and other free text are never read into your log." (true: no text field of the file
  is ever written to an entry; `entryOf` builds each entry from the date, a boolean and a flow id)
- "Nothing is saved until you add it." (true: the preview holds the parsed days in component state only)
- "We couldn't read this file. Nothing was changed." / "... Nothing was changed." on every error (true: an error path
  never calls `onApply`)
- "{n} days already have an entry in your log. They stay exactly as they are." (true: `applyImport` skips any date she
  has an entry for, and a unit test checks the very same objects come back)
- "Reads Clue and Flo exports (beta), or a simple CSV list of dates." and "Clue and Flo don't publish their file
  formats, so reading them is in beta." (true: the mappings come from open-source readers and were not checked against a
  real export; docs/plans/import-history.md lists each source)
- privacy.html Section 3, one added sentence (below).

### Claims checked against the build
- Splash "Your health log lives on this device" and consent "Nothing about your health leaves this device unless you
  turn on a feature that sends it, or take it out yourself.": still true; an import sends nothing.
- "What can leave this device" (lib/privacyFlows.js): no new row, because nothing leaves.
- The website (`site/pages/`, claims register): unchanged; `node site/build/claims.mjs --check` passes. The website
  does not mention this feature.
- `public/legal/privacy.html` §3 now also says what happens to a file she brings in.

### For counsel
- Confirm the §3 sentence. An export from another app can hold more than the app reads (notes, sexual activity,
  pregnancy flags); it is read in the page's memory and dropped, never stored or sent.
- The names "Clue" and "Flo" are used in plain words to say which files can be read (no logos, no claim of
  partnership or endorsement). Confirm that wording is acceptable.


## More about today: pregnancy test, pill check, sex, feeling unwell, her tags (2026-12-21, src/lib/dayMore.js)
**What changed.** A cycle or perimenopause day entry can now also hold `ptest`, `pill`, `sex`, `unwell` and `tags`
(lib/record.js DayEntry); an appointment can hold an optional `kind`; four extra symptoms (constants.js `XSYM`) can be added
to her list; About you offers a wider birth-control list.

**Where the new day fields go.** The record on the device and her own backups (the encrypted file, and the encrypted
account backup if she turned it on), like every other day field. Nowhere else:
- Weekly counts: `contribute()` still receives exactly `{ sym, sleepQ, flow }` (unit-tested in dayMore.test.mjs).
- Partner message (lib/partner.js), AI summary and chat (lib/aiSummary.js, lib/aiClient.js), the doctor PDF, email and
  detailed report (lib/clinicianSummary.js, lib/visitReport.js, lib/detailedReport.js): none reads these fields
  (unit-tested by source check). Sex, test results and tags are therefore never in anything she shares unless she types them.
- Her tags are free text she writes; there is no tag list stored apart from her days (the chips are read from them).
- The four extra symptoms behave like every other symptom once added: they appear in patterns, the calendar, reports
  and, by name and count only, in the previewed AI summary if she chooses to send one.

**New sentences shown in the app** (src/lib/dayMore.js `MORE_COPY.privacy`): "These stay in your record on this device and
in your own backups. They are never part of weekly counts, a partner message, Solia's AI or the doctor summary." True of
this build for the five day fields named above; it sits inside the "More about today" panel, which holds the pill check,
sex, feeling unwell and tags. The pregnancy test sits in Fertility signs, under that group's existing privacy line.

**For counsel.** Sexual activity and pregnancy-test results are sensitive health data under several US state laws; they
are stored only on the device and in user-held encrypted backups. Confirm the privacy policy's description of "what
you log" needs no new category.

## Bring your history: the other app's zip is opened on the device (2026-12-21, src/lib/zipRead.js)

### What changed
- **App.** The file picker on "Bring your history" now takes the password-protected zip Clue (or Flo) sends, or
  several unzipped files at once. A locked zip shows one more step: "Password for the zip file".
- **Where the zip and the password go.** Nowhere. The bytes are read by `FileReader` in the page and decrypted and
  inflated by `src/lib/zipRead.js`, a pure module (no network, no storage; pinned by a unit test that reads the
  sources of `zipRead.js`, `importHistory.js` and `ImportHistory.jsx`, and by `e2e/import-history.spec.mjs`, which
  records every request while a locked zip is opened and finds none). The password is typed into a field with
  `autocomplete="off"`, held in component state while that step is open, and never written to the record, to
  storage or to a log. The zip's bytes are held in memory for the same time and dropped on success, Cancel or
  leaving the page.
- **What is read from a Clue download.** Period days, as before, and one new thing: the due date in
  `pregnancy.json`, offered only on registration's pregnancy step while the due-date field is empty, for a
  pregnancy the file does not mark as ended, and set only when she taps "Use this due date" or ticks "Also set my
  due date to …". The other files in the download hold account details, device and advertising identifiers, a push
  token, consents and purchases. They are recognised by key names only, so the app can say what she picked; none
  of their values is read into the record, shown or kept (a unit test checks that no such value reaches the result).
- **What is new in the record.** Nothing. The due date goes into the existing optional sign-up answer.
- **No new third party, no new dependency.**

### Every new user-visible sentence about privacy, verbatim
- "Type the password the other app gave you with your download. It is used on this device to open the file, and it
  is not saved or sent anywhere." (true: see "Where the zip and the password go")
- "The file is opened on this device and never uploaded." (true: as above)
- "We read only period days and your due date; everything else in the download is ignored." (true: `readDownload`
  returns days from the tracking file and `due` from the pregnancy file; other files contribute only "this is a
  Clue download")
- "Reads Clue and Flo exports (beta), zipped or not, or a simple CSV list of dates." (replaces the sentence without
  "zipped or not"; "beta" stays because the tracking file's format is still unchecked against a real one)
- "That password didn't open the file. Check it and try again. Nothing was changed." / "We couldn't open this zip
  file here. … Nothing was changed." / "This zip file looks damaged or incomplete. … Nothing was changed." /
  "This is a Clue download, but it has no logged period days in it. Nothing was changed." (true: no error path
  calls `onApply` or sets the due date)

### For counsel
- The legal pages need no change: privacy.html already says history brought from another app is read on the device.
  Confirm that reading a due date from the download, on the device and only when she asks, needs no further notice.

## 2026-12-22: the visit report replaces the Appointment PDF and the Detailed report

**What changed.** Patterns → Report makes one file, the visit report (`src/lib/providerReport.js`,
`components/ProviderReport.jsx`). The Appointment PDF card and the Pro Detailed report card are gone; what they held is
in the visit report as sections and ticks (spec §3.5j-4). No new data is read, nothing new is stored, and no request
is made to build the file (`e2e/visit-report.spec.mjs` counts requests while it is made).

**Claims checked against the build.**
- "Made on this device. Nothing is sent to make it, and it leaves your device only if you share the file yourself."
  Still true with every extra page ticked: the saved AI write-up is copied from the device, not fetched.
- "Everything here is what you logged yourself." would be false with the AI write-up in, so with that tick the card
  says "Apart from the AI write-up, everything here is what you logged yourself. …" instead.
- "Never in this report: sex, pregnancy tests, the pill check, your own tags and feeling unwell." Unit-tested with every
  tick on (`providerReport.test.mjs` "the promises hold with every tick on").
- "Readings from a connected device are never put in a file" and `filesSentence`'s "never include readings Solia Health
  gets from a connected watch, ring or health app". The old clinician summary could print a cycle table worked out
  from a ring's or watch's temperature nights (rise day, luteal length) and a skipped-nights line. That table is NOT
  carried into the visit report, so both sentences hold on the stricter reading. **Owner decision wanted:** if that
  table should come back, the two sentences need new wording first.
- "The 1-month and 3-month report is free, always." `FREE_RANGES` is [1, 3]; `pdfExport` is free; exports stay open
  after the free week (`lib/trial.js`).

**Sentences reworded (same meaning, new file name).** `consentDetails` li2: "an appointment PDF" → "a visit report".
`filesSentence`: "like your appointment PDF" → "like your visit report". Day-note hint: "It goes into your visit report
only if you tick My day notes; Solia Health never sends it anywhere." Meal notes: "optional counts in your visit
report". None is weaker than before.

### For counsel
- The legal pages name no file by "appointment PDF" that this changes; confirm on review.

## 2026-12-22: Device findings go into the visit report (owner decision)

**Owner's words.** "i would add device findings if abnormal such as tachycardiac or whatever important information,
or patient can have option to opt out and directly connect with oura or whoever else." This answers the "Owner
decision wanted" in the entry above.

**What changed.** With a connected watch, ring or health app that has readings in the time covered, the visit report
has a "Device findings" part (`src/lib/deviceFindings.js`, spec §3.5j-5): what crossed a stated threshold, the
temperature-rise cycle table and the count of skipped nights. It is ON to start and she can switch it off; with it off
the model has no `device` key and the file holds nothing from a device (`deviceFindings.test.mjs`). The file is still
built on the device with no request. Nothing about the server changes: no new field is sent anywhere.

**Sentences reworded so each is literally true of the build (old → new).**
- Privacy & your data, files row (`lib/disclosures.js filesSentence`, wearables builds): "… They aren't locked with a
  passphrase and never include readings Solia Health gets from a connected watch, ring or health app." → "… They
  aren't locked with a passphrase. Your visit report includes findings from a connected watch, ring or health app only
  while Device findings is ticked on it; no other file you make includes those readings." The POTS report and
  spreadsheet still read no device rows (spec A13.6); backups are covered by their own line.
- Visit report, under a device trend chart: "On this screen only. Readings from a connected device are never put in a
  file." → "This chart is on this screen only. What a connected device adds to the PDF is the Device findings part,
  and only while that is ticked."
- Visit report, under the button, with the part on: "Everything here is what you logged yourself. It describes your
  log; it is not a diagnosis." → "Apart from the device findings, everything here is what you logged yourself. It
  describes your log and your device's readings; it is not a diagnosis." (and the same with the AI write-up named).
- New, at the tick: "Adds what crossed a stated threshold in your connected device's readings, the temperature-rise
  cycle table and your skipped nights, as shown above. Switch it off and no device reading is in the PDF." / "If you'd
  rather, leave this off and show your clinician the device maker's own app or report instead."
- Medical disclaimer (legal draft): after "Solia Health does not check them and does not alert anyone if they look
  abnormal." one sentence is added: "A visit report you make can list readings that crossed a stated threshold; that
  is a count for you and your clinician to read, not an alert and not a diagnosis."

**Unchanged.** "Never in this report: sex, pregnancy tests, the pill check, your own tags and feeling unwell." Her
skip reasons can be "fever or illness", so the report prints the count of skipped nights and never the reason.
A glucose app's readings are still in no file.

**This is a weaker promise than before, by owner decision.** Until today no file held anything from a connected
device. The default is on, so a user who shares the report without reading the tick shares device findings.

### For counsel
- The privacy policy does not say that exported files exclude device readings, so no policy sentence became untrue;
  confirm on review. The medical disclaimer gained the sentence above.
- Listing counts against heart-rate thresholds from a consumer device may bear on medical-device rules; the wording
  is descriptive and names no condition, but this needs review before any marketing mentions it.

## 2026-12-22: Cycle reminders (period coming, fertile window, daily pill)

**What changed.** Three optional reminders (`src/lib/cycleReminders.js`, spec §3.5o), each off until she turns it on.
Their settings are one record key, `cycleRemind` (on this device and in her backups like any other setting). On a
phone the app hands the times to the phone's own scheduler (`LocalNotifications`, ids 4000, 4001, 4020); no server is
involved and no request is made. In a browser there is no closed-app reminder at all: the same reminders are notes
on Home when she opens Solia. A web push was rejected because it would send a predicted date to the server.

**What a reminder shows.** By default the lock screen says only "A note from Solia." Detail ("Your period is likely
in about 2 days. An estimate.") appears only if she ticks "Show what it's about on the lock screen", whose line says
anyone who sees her screen can then read it. A phone's own notification history may keep the words she chose.

**Sentences added, each checked against the build.**
- "Solia asks this phone to show these. They are worked out and kept on this phone; no server is involved. Period and
  fertile-window reminders are set again each time you open Solia, from the dates it shows you." True: `cycleReminders`
  is pure, `scheduleCycleReminders` only calls the plugin, and the effect in App.jsx re-runs when the prediction,
  the settings or the day changes. `cycleReminders.test.mjs` checks the file has no network call.
- "In a browser these appear as notes on Home when you open Solia. A reminder while Solia is closed would mean sending
  a date to a server, so the browser version doesn't have one. The phone app does, without a server." True: the web
  build schedules nothing (`scheduleCycleReminders` returns `unsupported` off the phone); `e2e/cycle-reminders.spec.mjs`
  checks no reminder request is made.
- Privacy dashboard, phone reminders detail: "…to show one check-in reminder on the days and at the time you chose. No
  server is involved. Cycle reminders you turn on (period, fertile window, pill) are set on this phone the same way."

**Sentences changed so they stay true.** "One reminder at most" described the check-in reminder. With up to three more
reminders she can switch on, it now reads "One check-in reminder at most" in Settings, at sign-up ("sends one check-in
reminder at most, never a second nudge") and in the ad copy sheet (`site/ads.mjs`, `docs/marketing/ADS.md`). This
narrows a product promise, not a privacy claim. **Owner to confirm the ad wording.**

**Delete everything** cancels these notifications with the others (`cancelAll({ all: true })`). A check-in reminder
change leaves them alone.

**Not verified.** No run on a real iPhone or Android phone: that the notifications fire while the app is closed, the
daily repeat, and behaviour after a restart or in battery saver are untested.

## 2026-12-23: Meals withdrawn (owner: "remove meal function from app")

**What changed.** Meal notes and Meal photos are removed from the app, the server, the website and the legal drafts.
One thing fewer can leave the device: **no photo is sent any more**, and the app never opens the camera. The hard rule
in CLAUDE.md is back to one exception (the opt-in, previewed AI summary). Every claim below got stricter or was removed
with the thing it described; none was weakened.

**Removed.**
- App: the Meal notes switch (You → Your profile), the Meals logger, Logs row, "+" sheet item, Home tile and calendar
  line; the "Energy after meals" pattern card; the "My meal notes, as counts" tick and page of the visit report and the
  "Energy after meals" table of its month-by-month pages; the AI summary's `meals` counts and its "Meal notes" line in
  "What Solia Health will send"; the Meal photos switch, "Show calorie estimates", the Body tab card, the "Turn on meal
  photos" sheet and the photo send sheet; the Pro sheet line; the privacy list row "Meal photos"; plan entitlement
  `aiMealPhotos`. Files deleted: `src/lib/mealPhoto.js`, `src/components/ai/MealPhoto.jsx`, the MealsSheet.
- Server: `POST /api/ai/meal` (`backend/src/modules/ai/meal.js`), its 1500 kB body parser in `server.js` (every AI path
  is back to 32 kB), the `meal` monthly cap, request ceiling and spend kind, `meals` in the accepted summary keys, and
  the meal-photo count in the owners' weekly report.
- iOS: `NSCameraUsageDescription` (Info.plist) and the Photos or Videos entry of `PrivacyInfo.xcprivacy`.

**What happens to meal notes an earlier build saved.** They are not deleted and not read.
- `bodyLog[day].meals` passes through cleaning exactly as stored (`src/lib/bodylog.js keepRetiredMeals`: plain objects,
  at most six a day; `bodylog.test.mjs` "retired meal notes"), so it stays in the record on the device, in "Export my
  data" and in backups (encrypted backups included), and **Delete everything** erases it with the rest of the record.
- Nothing shows, counts or sends it: no screen, pattern, report or AI summary reads `meals`, and a day that holds only
  meal notes no longer shows a logged dot. There is no screen to view or remove a single old meal note; export shows
  them and Delete everything removes them.
- `bodyPrefs.mealsOn` and `aiPrefs.meals` / `hideCal` / `showCal` (present only when true) are kept as stored and switch
  nothing. `mealCardOff` is no longer a record key (it was a device-only display flag, never in a backup).
- Server rows written before today may still hold a `meal` count in `ai_usage` (deleted with the account) and `meal`
  rows in `ai_spend` (totals not linked to anyone, deleted after 400 days as before). No photo and no answer was ever
  stored. In production the server has had no AI key, so no meal photo was ever forwarded there.

**Sentences changed (old → new).**
- `src/lib/disclosures.js`, signed-in account: "If you use Pro's AI, it also counts how many questions and meal photos
  you sent this month and roughly what they cost, never what they said or showed." → "If you use Pro's AI, it also
  counts how many questions you sent this month and roughly what they cost, never what they said."
- `src/lib/disclosures.js`, what can't be pulled back (consent details, Delete everything; three places): "questions
  and meal photos already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms" →
  "questions already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms".
- `src/lib/privacyFlows.js`: the row "Meal photos" and its sentences are removed; "Exactly what the summary holds" no
  longer lists meal-note counts.
- `public/legal/privacy.html` §3: the table row "Meal photos (opt-in, Pro)" is removed. After the table: "We do not
  collect your precise location, contacts, photo library, advertising identifier or browsing activity on other sites.
  The only photo that ever reaches us is a meal photo you choose to send with Meal photos (see the table above); our
  server passes it on and does not keep it." → the second sentence is removed.
- `privacy.html` §5: "Anthropic (AI Features you turn on, including Meal photos; for …" → "Anthropic (AI Features you
  turn on; for …". Delete everything: "AI questions and meal photos already sent and counts already added cannot be
  deleted for one person" → "AI questions already sent and counts already added cannot be deleted for one person".
  California table: "AI questions you send, meal photos you send, weekly-count flags, …" → "AI questions you send,
  weekly-count flags, …".
- `public/legal/health-data.html`: the Section 1 row "A photo of a meal you choose to send with Meal photos, …" is
  removed; "Anthropic, PBC: AI questions and summaries you choose to send, and meal photos you choose to send with Meal
  photos." → "Anthropic, PBC: AI questions and summaries you choose to send."; "We cannot delete AI questions or meal
  photos already processed by Anthropic …" → "We cannot delete AI questions already processed by Anthropic …"; the
  counsel note about Meal photos is removed.
- Website: the Pro list's "Meal photos" line is removed (`site/pages/home.mjs`); the delete page's "What already left,
  such as AI questions and meal photos, under those services' own terms." → "What already left, such as AI questions,
  under those services' own terms." `docs/plans/website-claims.md` regenerated (`node site/build/claims.mjs --check`).

**Deliberately kept (not this feature).** "Meal" as a clinical context word: the PCOS chip "Energy crash after meals",
the PCOS guided step "Notice your energy after meals", the walk-after-a-meal experiment and its citation, POTS triggers
("after a meal", "A big meal", "Smaller meals") and the glucose demo curve. The AI rule "Never give diet or food
advice …" stays, without its clause about meal-note counts.

**Not verified.** No run on a real iPhone or Android phone. A store listing or data-safety form that already declares
Photos must be changed by hand (docs/STORE-SETUP.md).

## 2026-12-24: Pregnancy week by week, sizes and their licence link

**Superseded 2026-12-28.** The NHS lengths, the week-41 weight, the Open Government Licence sentence and its link were
removed from the card. The sizes are now constants copied by hand from the Office on Women's Health page "Stages of
pregnancy", which the card already linked to; the app still makes no request to show them. The licence link is gone from
this card, so the card has one outside link fewer and no new one. The question for counsel below (crediting the sizes,
naming the licence link in the Privacy Policy) is resolved by removal for this card. The notes below are kept as history.

- **Nothing new leaves the device.** The typical lengths (weeks 4 to 40) and the one weight (week 41) are constants in
  `src/lib/pregWeeks.js`, read once by hand from the NHS website's week-by-week pages on 2026-12-24. The app makes no
  request to nhs.uk or anywhere else to show them, and nothing from her log is used.
- **One new link she can choose to open:** "Open Government Licence v3.0" under the size, to
  `https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/`, opened with `openExternal` (system
  browser on the phone, new tab on the web; nothing from Solia is added to the address). Its accessible name says
  where it goes and that it opens outside the app. The National Archives sees that visit as any website would.
- **Credit wording** follows the NHS website's terms, clause 3.6(b) (adapted content): the standard Open Government
  Licence attribution, no NHS name on screen, no suggestion of endorsement (3.11). For counsel: confirm this reading,
  and whether the Privacy Policy's list of pages she may choose to open (today: MedlinePlus) should also name this link.
- No privacy claim in the UI changed.

## 2026-12-24: Pregnancy week by week, typical weights and two more links

- **Nothing new leaves the device.** The estimated weights (weeks 14 to 40) are constants in `src/lib/pregWeeks.js`,
  copied once from Table 11 of the WHO Fetal Growth Charts article (PLoS Med 14(1): e1002220, CC BY 4.0) on
  2026-12-24. The app makes no request to plos.org, doi.org, nih.gov or anywhere else to show them, and nothing from
  her log is used. The US (NICHD) figures used as a cross-check exist only in `docs/CLINICIAN-REVIEW.md`.
- **Two new links she can choose to open,** both inside "About this note" on a week that shows a weight: the article
  (`https://doi.org/10.1371/journal.pmed.1002220`, which forwards to journals.plos.org) and the licence
  (`https://creativecommons.org/licenses/by/4.0/`). Both open with `openExternal` (system browser on the phone, new
  tab on the web), nothing from Solia is added to the address, and each accessible name says where it goes and that
  it opens outside the app. Those sites see the visit as any website would.
- **Credit wording** follows CC BY 4.0: authors, title, journal, year, licence and link, a statement of what Solia
  changed, and no suggestion of endorsement by the authors or the WHO. For counsel: confirm, and whether the Privacy
  Policy's list of pages she may choose to open should name these two links as well.
- **No race or ethnicity figure is shown** and none is asked of her; a unit test holds that no card string names one.
- No privacy claim in the UI changed.

## 2026-12-24: Shop, "For this part of your cycle" and the Saved list

- **What changed.** The Shop page opens on "For you": a card that picks 2 or 3 products from the cycle estimate
  (`src/lib/shopPhase.js` `shopHero`, `heroPicks`), her Saved shelf, then one swipe shelf per need. Each card has a heart.
- **Nothing new leaves the device.** The card only reorders catalogue items already on the device. Checked in
  `shopPhase.test.mjs` and `e2e/shop-phase.spec.mjs`:
  - a pick's link is `item.href`, the same URL as on its card in every phase and stage (the brand's own page; with
    `affiliates.json` empty nothing is appended), so no link carries the phase;
  - the anonymous tap count, where she turned it on, is still `POST /api/shop/tap {"productId"}` and nothing else,
    from a pick as from any card;
  - the catalogue request (`lib/shopLive.js`) is unchanged, and neither it nor `lib/shopTaps.js` reads the prediction,
    the phase or the saved list;
  - "See all" and the chips change React state only: no request, and the address stays `#/shop`.
- **New sentences, each literally true of the build.**
  - "Chosen on this phone from your cycle estimate. The Shop never sends your phase, and no link carries it."
  - "Chosen on this phone from your stage. The Shop never sends your stage, and no link carries it."
  - Footer (under Details): "The top of this page is chosen on this phone, from your stage and, when there is one, your
    cycle estimate. The Shop never sends either, and no link carries them."
  - Footer (under Details): "What you save with the heart stays in your record on this phone, and in your encrypted
    backup if you make one. No shop gets it, and Solia Health can't read it."
  The brief's wording "Your phase is never sent" was narrowed to "The Shop never sends your phase": elsewhere she can
  choose to send her cycle day and phase herself (Share with a partner), so the unscoped sentence would not be
  literally true of the whole app. No existing claim was changed or removed.
- **New record key `shopSaved`** (product ids, oldest first, at most 100). Class: record (a setting), the same as
  `practiceFavs`: saved with her record, handed to her other open tabs, **in the encrypted backup** (file and, where
  she uses it, the encrypted cloud backup, which the server cannot read), restored literally, cleared by Delete
  everything. It is not in the AI summary, the visit report, the partner message, the weekly counts or the tap count.
- **Fertile window.** For My Cycle the card never names the window and never shows a fertility or pregnancy product;
  no contraception product is listed anywhere in the Shop.
- **Not verified.** No run on a real iPhone or Android phone. The live catalogue (a build with a server) was exercised
  only through the existing mocked specs.

## "My pregnancy has ended" (2026-12-24, spec §3.5q)

**Treat `pregEnd` as the most sensitive key in the record.** It holds the day a pregnancy ended and the answers undo needs.

- **Where it is:** her on-device record, her other open tabs of the app, and her encrypted backup (file or account copy;
  the server can't read it). Restored literally; cleared by Delete everything.
- **Where it is not:** the AI summary (`aiSummary.js` takes the days only to avoid a wrong cycle day and writes neither the
  days nor a word about them), the partner message, the visit report, the emailed text, usage counts, Shop taps, links and
  notifications. The app makes no request when she confirms or undoes. Checked in `pregEnd.test.mjs`.
- **What others could infer:** if she turned on weekly counts, later counts go with the cycle group instead of the
  pregnancy group, as for any stage change, with no name or account. If she sends an AI summary later, it names her
  current stage. The phone keeps calls or texts she makes to a support line
  (a US line, 1-833-852-6262, was added 2026-12-31; the lines are plain `tel:` and `sms:` links, so the app itself sends nothing). If she taps a link there, womenshealth.gov, nichd.nih.gov or
  medlineplus.gov sees that a page was opened (changed 2026-12-30: the first two replaced the licence link to
  nationalarchives.gov.uk; plain links, nothing added; privacy.html §5 names all three sites. Counsel should confirm the wording).
- **Older AI texts** (the write-up and chat, device-only) are marked `old`: kept, not shown and not sent as chat history.
- **New sentences, each literally true of the build:** "It stays on this device, and in an encrypted backup if you save one." "Nothing you logged is deleted. It moves out of sight, into this part of your profile." "Your entries stay in your record and backups, but this page and undo go away."
- **Not covered:** dates she exported to her phone's calendar, and files or messages she already shared. The sheet says the
  calendar part.
- **Not verified:** cancelling reminders on a real phone.

## The Library (2026-12-24, spec §3.5r)

- **What it is:** topic pages that ship with the app (`src/lib/library/`), opened from You → Help & about. The search box
  filters titles in memory. "In your log" and "From your log" are worked out from her entries when the page draws.
- **What it stores:** nothing. Which topic, part or search she opened is not saved, not in the address or browser history,
  not in a backup.
- **What it sends:** nothing. Opening the Library, a topic or a part, searching, and tapping a tool make no request
  (`e2e/library.spec.mjs` counts them). Not in the weekly usage counts, the AI summary, the visit report or the partner
  message. Learn is not in them either.
- **Its file:** the topics are one separate file of the app (all stages together). Every open app loads it about a second and
  a half after the first screen, whether or not she ever opens the Library, and the offline copy holds it. If she opens the
  Library sooner, that same request happens then; it is a plain file request to the app's own address with no topic, stage or
  anything about her in it. In the phone app it is part of the app. "In your log" for the new topics reads her days, flow,
  fertility signs, cycle lengths, PCOS signals and the dates of typed results, all in memory; no result value is shown.
- **Links that leave, only on her tap:** a source (the publisher's page) and a product (the Shop's own link, with
  nothing added; where the Shop's tap count is on it sends the product id and nothing else, as on the Shop page). The site she opens sees an
  ordinary visit. Product cards here draw Solia's own artwork, never an image from the server.
- **Changed 2026-12-30:** the licence link to nationalarchives.gov.uk is no longer in the app or on the website. Every
  Library source is now a link to its publisher's page, so there is one outside site fewer and no new one.
- **New sentence, literally true of the build:** "Read on this device; opening a topic sends nothing."
- **Not verified:** no run on a real iPhone or Android phone.

## Usage counts: "off" is stored at once (2026-12-30)

- **The gap.** Turning off "Share anonymous usage counts" said "Nothing more will be sent", but the off reached this device's
  storage only with the next autosave, 400 ms later, and that write takes a moment. If she closed or reloaded the app in between,
  the next launch still found the switch on and could send one message a day. A second open tab that still showed On could
  also write its older copy back. The messages were the ones she had previewed; nothing else could go out. The feature is off by default
  in shipped builds (the `usage` flag).
- **The fix.** The off, and forgetting the places noted, are written straight away in one read-and-write step
  (`storage.update`), and "Nothing more will be sent" appears only once that is stored. If it can't be stored, the app says so instead.
  A save that began earlier, or another tab, can't turn it back on (`usageKept`, and a stored off wins in the autosave). A
  message being prepared checks the stored switch again right before it is sent.
- **What can't be undone:** a message already on its way when she taps the switch.
- **New sentence, literally true of the build:** "Usage counts are off, but Solia Health couldn't save that, so they could turn
  back on next time. Turn them on, then off again."
- **Checked by** `e2e/usage.spec.mjs` (closing right after the toast; a second tab) and `src/lib/usage.test.mjs`. **Not verified** on
  a real iPhone or Android phone.
