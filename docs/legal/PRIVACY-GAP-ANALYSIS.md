# Privacy-law gap analysis: Solia Health (app, website and backend)

> **DRAFT FOR ATTORNEY REVIEW. NOT LEGAL ADVICE.**
> This is a first pass written from the code and documents in this repository on 2026-12-18 (branch
> `docs/privacy-gap-analysis`, from `main` at `6d3073a`). It prepares the attorney's review; it does not replace it.
> No law firm, regulator or legal research database was consulted. Every legal statement below carries a source tag
> (see "How to read the tags" at the end) and should be checked against the primary source before anyone relies on it.
>
> **Reviewer note.** Sources: no legal research connector was available; statute and rule citations come from general
> knowledge, not a live database. The citations most likely to be wrong are new state-law effective dates,
> enforcement start dates and pinpoint section numbers: check those first. Facts about the product were checked against
> the code, with file and line references. Statements marked **"Assumed — confirm with owner"** could not be checked
> in the repository.

---

## Part 1. Summary for the owner (plain English)

**What this covers.** Your Privacy Policy, your Consumer Health Data Policy, your Terms and Medical Disclaimer, the app,
the website and the server that runs in production today, checked against: California privacy law (CCPA/CPRA) and
California's medical-privacy law (CMIA), the health-data laws of Washington, Nevada and Connecticut, the federal email
law (CAN-SPAM), the children's privacy law (COPPA), the FTC's rules on misleading privacy claims and health-data
breaches, European and UK privacy law (GDPR), and Apple's and Google's store rules.

**The headline.** The way the app is built is your best protection: the health log stays on the phone, and only
one thing can leave it, by her own choice after she sees exactly what is sent (an AI question or summary). (Meal photos
was withdrawn by the owner on 2026-12-23: no photo is sent any more, so every "meal photo" item below, including M3's
meal-photo half, S2's "meal photo as visual information" and the meal-photo row of the table, no longer applies.) The email list, usage counts and website sign-up form are built but switched off in production. Most
of what is left is paperwork, a few operational processes, and a handful of sentences that must be made exactly true.
Regulators and lawyers who sue health apps mostly go after apps that said one thing and did another, so those
sentences matter.

**To answer your question, "does my privacy policy need settings to opt out?":** for the most part, no. Opt-out
settings and a "Do Not Sell or Share" link are needed when an app sells data, shares it for advertising or profiles
people. Yours does none of those (no ad or analytics code in `package.json`, and nothing is sent to an ad platform).
The health-data laws in Washington, Nevada and Connecticut work the other way round: they need **opt-in** consent
before health data is collected or shared. The app already asks first: every feature that sends anything starts
switched off. What the attorney must confirm is whether the wording on those switches is enough "consent" under each
law, or whether a separate consent screen is needed. Two small additions are still needed in the policy (a "Do Not
Track" sentence for California, and a few Nevada items), and the opt-out you do need is for the email list
(unsubscribe), which is already built.

### Top gaps, ranked

**Must fix before launch (10)**
1. **Your company's legal identity.** Form the company, then fill in its legal name, mailing address, privacy email and
   effective date on every page. Have the attorney approve the policies, publish them, and link them from the app
   and both stores. Today they are drafts marked "not in effect", and the app does not link them yet.
2. **Signed contracts with every service that touches data:** Anthropic (the AI), Render (hosting), Resend (email),
   RevenueCat (subscriptions), Terra and Oura (wearables). The policies already say these contracts exist, so that
   sentence is not true until they are signed. The Anthropic contract should fix how long it keeps questions and
   photos and confirm that it does not train on them.
3. **California's medical-privacy law (CMIA)** probably treats a period, fertility and pregnancy app as a "provider of
   health care". The attorney must decide whether sending an AI question or meal photo to Anthropic needs a formal
   written authorization on the send screen.
4. **Health-data consent (Washington, Nevada, Connecticut).** Confirm that each feature's switch is valid consent, or add
   a separate consent screen.
5. **Minimum age.** Decide the age (draft: 13+, with a parent's permission under 18), then build an age check. No age
   gate exists today, and app-store age laws in some states are starting to apply.
6. **A working process for privacy requests.** You need an inbox someone reads, a way to check who is asking, a way to
   delete an account when the request comes by email (there is no tool for that today), and a log so you answer within
   45 days and handle appeals.
7. **A written plan for a data breach.** The FTC's Health Breach Notification Rule and state laws set short
   deadlines. Today there is no plan.
8. **Fix the sentences that are not literally true** (Part 3). One example: the policy says a cloud backup is kept for
   365 days, but the server deletes it after 90.
9. **Decide whether you launch outside the US.** If the app is in European or UK stores, GDPR applies and needs a lot
   more (explicit consent, an EU/UK representative, an impact assessment, transfer terms). The simplest option is to
   limit both stores to the United States, which matches your Terms.
10. **Publish under the company, not as an individual.** Apple expects apps in regulated fields such as health to come
    from a legal entity, and Google has similar rules for health apps. This also protects you personally.

**Should fix (12):** a "Do Not Track" sentence (California); a more complete California notice table; the Nevada
items missing from the health-data policy; a more prominent health-data policy link on the website front page; a
legal basis before any clinic sends you patient emails for free Pro; up-to-date store privacy labels and Google's
Health apps form; persistent storage and tighter server settings; a short written privacy risk assessment; the email
list's launch checklist; exact wording for the AI chat and the evidence search; a watch on new state laws; and
matching the policy tables to the features that are actually live.

**Nice to have (6):** say the California rights are offered voluntarily (you are probably below the law's size
thresholds); keep an archive of earlier policy versions; buy cyber and errors-and-omissions insurance; review what the
RevenueCat subscription library sends; a manual screen-reader check of the legal pages; one data map kept current.

### What only the attorney can decide
- Whether CMIA applies, and if so whether the AI and meal-photo hand-off needs a CMIA authorization or fits a
  service-provider exception.
- Whether the per-feature switches meet the Washington, Nevada and Connecticut consent standards.
- Whether email-list addresses, feedback text, AI usage counts and shop or usage totals are "consumer health data".
- The minimum age and rules for teens, including any app-store age-verification duties.
- Whether you are covered by the FTC Health Breach Notification Rule as a "vendor of personal health records".
- Whether the GDPR applies (it depends on where you offer the app), and if so the legal bases.
- HIPAA exposure if clinics give you patient email lists for free Pro.
- The final wording of every consent screen and policy section.

---

## Part 0. Scope and facts (checked against the code)

### What runs in production today
| Fact | Evidence |
|---|---|
| Production server modules: push, ai, oauth, accounts, integrations, shop, portal, subscriptions, insights, feedback, settings, orgs. **Not** loaded: marketing (email list), usage (usage counts), pulse (weekly counts), backup (cloud backup), fhir, partners, referrals, webhooks, payouts. | `backend/config/app.json:5-18`; explanatory note `backend/config/app.json:2` |
| App feature defaults: AI, web reminders, sign-in, device sync, wearables and shop **on**; weekly counts, cloud backup, usage counts and email list **off**. | `src/lib/features.js:48` |
| Health log is stored on the device only (record keys and where each goes). | `src/lib/record.js:317-340` (PERSISTED, DEVICE_ONLY, NOT_IN_BACKUP) |
| Apple Health is read-only (the app never writes to it). | `ios/App/App/CyraHealthPlugin.swift:100-106` |
| Android Health Connect read permissions include heart rate, HRV, sleep, skin temperature and blood glucose. | `android/app/src/main/AndroidManifest.xml:104-110` |
| AI "ask" sends only the question text (max 500 characters). | `src/App.jsx:885`; `backend/src/modules/ai/tasks.js:91` |
| AI chat sends the question, up to 6 earlier chat messages and the de-identified log summary. | `backend/src/modules/ai/tasks.js:131-137` |
| "Ask with evidence" uses the AI provider's server-side web search tool (restricted domains). | `backend/src/modules/ai/evidence.js:22`, `:88` |
| Meal photo: shrunk and re-encoded on the device (drops camera metadata), previewed, sent only on Send; server keeps neither photo nor answer. | `docs/plans/meal-photos.md:22-30`; `backend/src/modules/ai/meal.js` |
| Server logs record only fixed error categories, never request bodies. | `backend/server.js:56-91` |
| IP addresses are used only as a daily-salted hash, in memory, for about a minute (rate limits). | `backend/src/core/memory.js:18-26` |
| Storage is JSON files in `./data` unless `DATA_DIR` is set; the live backend is on Render's **free plan with no disk**, so every stored file is erased on each deploy or restart. | `backend/src/core/store.js:84-85`; `render.yaml:126-128`, `:148` |
| CORS allows any origin unless `CORS_ORIGIN` is set. | `backend/server.js:34` |
| Phone builds start the RevenueCat purchase library at every app start (anonymous id). | `src/App.jsx:518`; `src/lib/purchase.js:77` |
| In-app account deletion exists, two taps from You → Plan & account; Sign in with Apple tokens are revoked. | `docs/STORE-SETUP.md:101-121`; `backend/src/modules/oauth/index.js:157` |
| No owner-side tool to delete an account on an emailed request. | `docs/STORE-SETUP.md:226-227` |
| No age gate exists. | `public/legal/privacy.html:169`; `docs/legal/README.md` ("Counsel: decide", item 3) |
| No third-party ad, analytics or crash SDK in the app. Dependencies: Capacitor, fonts, RevenueCat, React. | `package.json:27-41` |
| Website: no cookies, no third-party loads; the email form exists but is off (`VITE_SITE_SIGNUP` unset). | `docs/WEBSITE-COMPLIANCE.md:17-18`, `:25` |
| The health-data policy is linked in every website footer, under its own name. | `site/pages/layout.mjs:72` |
| Terms: offered for use in the United States; minimum age 13 with parental permission under 18. | `public/legal/terms.html:60-61` |

### Assumptions (none could be checked in the repository)
- **Assumed — confirm with owner:** no company has been formed yet, and the developer accounts are personal.
- **Assumed — confirm with owner:** no data processing agreement has been signed with Anthropic, Render, Resend,
  RevenueCat, Terra or Oura (`docs/PRIVACY-AUDIT.md:58` still recommends signing one).
- **Assumed — confirm with owner:** launch is US-only, but the store availability (territories) has not been
  restricted. The store checklist sets the free-trial offer for "all territories" (`docs/STORE-SETUP.md:38`).
- **Assumed — confirm with owner:** at launch the business is below CCPA thresholds (under about US$25 million in
  annual revenue, under 100,000 California consumers or households a year, and no revenue from selling or sharing data).
- **Assumed — confirm with owner:** no privacy inbox is staffed yet (`[PRIVACY EMAIL]` is a placeholder).
- **Assumed — confirm with owner:** no written incident-response or breach-notification plan exists (none is in `docs/`).

---

## Part 2. Requirement tables, law by law

Status key: **Met** (in the build and the drafts) · **Partly** · **Gap** · **N/A** (not applicable, with the reason).
"Fix" IDs (M = must, S = should, N = nice) point to the remediation plan in Part 5.

### 2.1 California CCPA / CPRA (Civ. Code §1798.100 et seq.; regs. Cal. Code Regs. tit. 11 §7000 et seq.) [settled]

**Applicability.** The CCPA covers a for-profit "business" that meets a threshold: about US$25 million in annual
gross revenue (adjusted for inflation), buying, selling or sharing the personal information of 100,000 or more consumers
or households, or earning 50% or more of revenue from selling or sharing (§1798.140(d)) [verify-pinpoint; thresholds
are CPI-adjusted, verify current figure]. **Assumed — confirm with owner:** Solia Health is below every threshold at
launch, so the CCPA probably does not yet apply by law. The policy still promises CCPA rights (§11), and the FTC and
the California Attorney General can enforce a promise like that (FTC Act §5; Cal. Bus. & Prof. Code §17200). The
table below therefore treats the CCPA as a promise to keep.

| Requirement | Where it is met | Status | Suggested fix |
|---|---|---|---|
| Privacy policy with categories collected, sources, purposes, recipients, rights and the date of last update (§1798.130(a)(5); regs §7011) [verify-pinpoint] | `public/legal/privacy.html:147-162` (§11 table); effective date placeholder at `:18` | Partly: the effective date and contact details are placeholders, and the table leaves out feedback text, meal photos as "visual information", partner-supplied emails as a source, and org membership | M1; S2 |
| Notice at collection, given at or before collection, including how long each category is kept (§1798.100(a)(3); regs §7012) [verify-pinpoint] | In-app "what will be sent" sheets (`src/lib/aiFeatures.js:61-63`; `src/lib/privacyFlows.js:82-94`); retention in `privacy.html:70-89` | Partly: in-app notices are strong; retention per CCPA category is given by cross-reference only; the policy is not yet published or linked from the app (`docs/legal/README.md`, "Going live" step 3) | M1; S2 |
| Sensitive personal information (health; account login): use only for permitted purposes, or offer a "Limit the Use" link (§1798.121; regs §7027(m)) [verify-pinpoint] | `privacy.html:148` ("we use it only as needed to provide the Service"); `privacy.html:99` | Met (no "Limit" link needed if the use really is limited to the listed purposes). Login credentials are not named as sensitive personal information in the table | S2 |
| No sale or "sharing" for cross-context behavioral advertising; otherwise a "Do Not Sell or Share" link (§1798.120, §1798.135) | `privacy.html:113`, `:162`; no ad or analytics SDK (`package.json:27-41`); website loads nothing from third parties (`docs/WEBSITE-COMPLIANCE.md:17`) | Met. No link needed while nothing is sold or shared [verify with attorney: `docs/WEBSITE-COMPLIANCE.md:24`] | — |
| Honour opt-out preference signals (Global Privacy Control) (regs §7025) [verify-pinpoint] | `privacy.html:144` | Met (nothing to opt out of; the statement is true) | — |
| Rights to know, delete and correct, with two request methods (an email address is enough for an online-only business) and responses within 45 days (+45) (§1798.130(a)) [verify-pinpoint] | `privacy.html:143`; in-app deletion (`docs/STORE-SETUP.md:101-121`) | Partly: no privacy inbox, no tool to act on emailed requests (`docs/STORE-SETUP.md:226-227`), no request log | M6 |
| Verification of requests (regs §7060-7062) [verify-pinpoint] | `privacy.html:143` ("We verify requests using information you give us") | Gap in practice: no written verification procedure | M6 |
| Contracts with service providers containing the required terms (§1798.100(d), §1798.140(ag); regs §7051) [verify-pinpoint] | `privacy.html:103` says "under contract" | Gap: **Assumed — confirm with owner:** no contracts signed | M2 |
| Minors: opt-in consent before selling or sharing data of anyone under 16 (§1798.120(c)) | `privacy.html:162` | N/A (no sale or sharing) | — |
| Non-discrimination (§1798.125) | `privacy.html:143` | Met | — |
| Reasonable security (§1798.150 private right of action for breaches of certain data) [settled] | `privacy.html:134`; design keeps health data on device; IP addresses hashed in memory (`backend/src/core/memory.js:18-26`) | Partly: no written security program; CORS open by default (`backend/server.js:34`); no persistent, access-controlled storage yet | S7 |
| Risk assessments and cybersecurity audits for processing sensitive personal information (CPPA regulations adopted 2025, phased in from 2026) [verify] | None | N/A while below thresholds. If the thresholds are reached, a written risk assessment becomes necessary | S8 |
| CalOPPA: the policy must say how the service responds to "Do Not Track" browser signals, and give its effective date (Bus. & Prof. Code §22575(b)) [verify-pinpoint] | GPC sentence only (`privacy.html:144`) | Gap: no "Do Not Track" sentence. CalOPPA applies regardless of company size | S1 |
| "Shine the Light" (Civ. Code §1798.83) | `privacy.html:162` | Met | — |
| Reproductive-health legal requests (AB 1194 / Penal Code and CMIA-related provisions on out-of-state requests) [verify] | `privacy.html:121-128` | Met in the policy. The attorney should confirm the wording | — |

### 2.2 California CMIA as applied to consumer health apps (Civ. Code §56 et seq.; AB 254 (2023)) [verify]

**Applicability.** AB 254 (2023) treats a business that offers a "reproductive or sexual health digital service" as a
provider of health care for CMIA purposes, and makes "reproductive or sexual health application information" medical
information [verify-pinpoint: Civ. Code §56.05, §56.06]. Solia Health tracks periods, fertility, pregnancy, intimacy
and menopause (`public/legal/privacy.html:52-54`), so it very likely qualifies, whatever its size. The CMIA also has a
private right of action (nominal damages of US$1,000 without proof of harm, §56.36(b)) [verify-pinpoint].

| Requirement | Where it is met | Status | Suggested fix |
|---|---|---|---|
| No disclosure of medical information without a valid authorization, except under listed exceptions (§56.10) | `privacy.html:163`. Health data stays on the device; only the AI question or summary and the meal photo go out, previewed, on Send (`src/lib/aiFeatures.js:61`; `docs/plans/meal-photos.md:22-30`) | Partly: the AI and meal-photo hand-off to Anthropic is a disclosure. It needs either a §56.11 authorization or an exception (for example the one for entities that provide administrative or data-processing services to the provider, §56.10(c)(3) [verify-pinpoint]) **and** a contract that binds Anthropic | M3; M2 |
| Authorization form requirements (§56.11: separate document or clearly separated, 14-point type or handwritten, signed, names the recipients and uses, has an end date, right to a copy) [verify-pinpoint] | None | Gap if the attorney decides an authorization is needed. The current switch and Send screen do not have these elements | M3 |
| Use of medical information only for permitted purposes, with no marketing use without authorization (§56.10(d); marketing in §56.05) [verify-pinpoint] | `privacy.html:99` | Partly: the email list (off) uses only the account email, never health data (`src/lib/marketing.js:1-14`). Whether an email address on a reproductive-health app's list is "medical information" is for the attorney | S9 |
| Preserve confidentiality and security of medical information; providers of software that keeps medical information must do so (§56.06, §56.101) [verify-pinpoint] | On-device design (`src/lib/record.js:317-340`); encrypted backups (`privacy.html:134`) | Partly: strong design, but no written security program | S7 |
| Sensitive-services protections (AB 352 (2023): segregation and access limits for data on abortion, contraception and gender-affirming care held in electronic systems) [verify] | Server holds no health log | Likely Met or N/A (the server holds no such records). The attorney should confirm | — |
| Breach of medical information: notice (Civ. Code §1798.82 for some data) [verify] | `privacy.html:172` | Gap: no plan | M7 |

### 2.3 Washington My Health My Data Act (RCW 19.373) [settled as to existence; verify-pinpoint for sections]

**Applicability.** There is no size threshold. The Act covers any "regulated entity" that does business in Washington
or targets Washington consumers and collects consumer health data. It has a private right of action through the
Consumer Protection Act. The fact that someone uses a period or pregnancy app can itself be consumer health data
(`public/legal/health-data.html:20`). **It applies.**

| Requirement | Where it is met | Status | Suggested fix |
|---|---|---|---|
| A separate consumer health data privacy policy, with categories, purposes, sources, data shared, third parties and how to exercise rights (RCW 19.373.020(1)(a)) [verify-pinpoint] | `public/legal/health-data.html` (whole page), table at `:28-34`, recipients at `:46-51`, rights at `:59-66` | Partly: draft with placeholders (`:18`, `:66`, `:73`). One sentence is not accurate (Part 3, item 2). The policy names processors but not "categories of third parties" as such | M1; M8 |
| A prominent link to that policy on the homepage (RCW 19.373.020(1)(b)) [verify-pinpoint] | Footer link on every page, with "(Washington My Health My Data Act)" beside it (`site/pages/layout.mjs:72`) | Partly: whether a footer link is "prominent" is for the attorney (`docs/WEBSITE-COMPLIANCE.md:13`) | S4 |
| Consent to collect consumer health data, separate from consent to share it, unless collection is necessary for a product the consumer asked for (RCW 19.373.030(1)) [verify-pinpoint] | Every sending feature starts off; in-app sheets show exactly what goes and to whom (`src/lib/features.js:48`; `src/lib/aiFeatures.js:61`; `src/lib/privacyFlows.js:82-94`); `health-data.html:56` | Partly: there is a per-feature opt-in, but the Act's "consent" must be clear, affirmative, freely given, informed, specific and unambiguous, and the request must name categories, purpose, recipients and how to withdraw (RCW 19.373.010(6)) [verify-pinpoint]. No standalone consent text exists. | M4 |
| No consent obtained through dark patterns or general terms of use (RCW 19.373.010(6)) [verify-pinpoint] | Unticked email box (`src/lib/marketing.js:1-14`); switches start off | Met in design. The attorney should confirm the wording | M4 |
| Valid signed authorization before any **sale**, with the statutory content and a one-year expiry (RCW 19.373.070) [verify-pinpoint] | `health-data.html:53` ("We do not sell") | Met / N/A (no sale) | — |
| No geofence around in-person health care facilities (within 2,000 feet) (RCW 19.373.080) [verify-pinpoint] | No location collected (`privacy.html:96`, `:117`); meal-photo metadata stripped on the device (`docs/plans/meal-photos.md:22-30`) | Met | — |
| Consumer rights: confirm and access (including the list of all third parties and affiliates and their contact details), withdraw consent, delete (and pass deletion on to processors and third parties), appeal; respond within 45 days (RCW 19.373.040) [verify-pinpoint] | `health-data.html:59-67` | Partly: written in the policy, but not operational (no inbox, no tool, no list of processor contact details ready to send) | M6 |
| Restrict employee and contractor access; reasonable security (RCW 19.373.050) [verify-pinpoint] | `health-data.html:70` | Partly: no written access policy; portal owner actions are audited (`docs/PRIVACY-AUDIT.md:3633`) | S7 |
| Processors bound by a contract and acting only on instructions (RCW 19.373.060) [verify-pinpoint] | `health-data.html:44` | Gap: **Assumed — confirm with owner:** no contracts signed | M2 |
| Data that is not consumer health data: de-identified data with a public commitment not to re-identify (RCW 19.373.010) [verify-pinpoint] | Shop and usage totals, weekly counts (off) described as anonymous (`privacy.html:76-78`) | Partly: the attorney must decide whether those totals are out of scope; no public "will not re-identify" commitment exists | S12 |
| Email list (off in production) | `health-data.html:33`, `:50`, `:56` (counsel notes); `docs/PRIVACY-AUDIT.md:3797-3799` | Gap to close before turning it on: the consent wording and whether our own news emails count as "advertising" | S9 |

### 2.4 Nevada SB 370 (NRS Chapter 603A, consumer health data sections, effective 2024-03-31) [verify]

**Applicability.** It covers regulated entities that do business in Nevada or target Nevada consumers. Some sections
apply regardless of size [verify]. There is no private right of action; the Attorney General enforces it [verify].
**It applies.**

| Requirement | Where it is met | Status | Suggested fix |
|---|---|---|---|
| Consumer health data privacy policy with categories, sources, purposes, how to review or change data, third parties shared with, **whether third parties may collect data about the consumer over time and across websites or apps**, how consumers are told about material changes, and the effective date [verify-pinpoint] | `health-data.html` (shared WA/NV/CT page); changes at `privacy.html:175` | Partly: the health-data page does not say whether third parties collect data over time and across sites (the truthful answer is "no"), does not explain how to review or change data, and does not describe how changes are announced | S3 |
| Consent before collecting or sharing, except where necessary for a requested service [verify-pinpoint] | As in 2.3 | Partly | M4 |
| No sale without a written authorization [verify-pinpoint] | `health-data.html:53` | Met / N/A | — |
| No geofence within 1,750 feet of a provider of health care [verify-pinpoint] | `privacy.html:117` | Met | — |
| Rights: confirm, access, list of third parties, delete, stop sharing; respond within 45 days [verify-pinpoint] | `health-data.html:59-66` | Partly (not operational) | M6 |
| Access limits and security [verify-pinpoint] | `health-data.html:70` | Partly | S7 |

### 2.5 Connecticut consumer health data provisions (Conn. Gen. Stat. §42-515 et seq., as amended by Public Act 23-56; further amended 2025) [verify]

**Applicability.** The consumer health data sections (consent, no sale without consent, geofencing, access limits)
apply to any "person", whatever its size [verify-pinpoint]. The general CTDPA thresholds were lowered in 2025, so that
controllers processing sensitive data may be covered from 2026 [verify]. The minors' provisions apply to services with
actual knowledge (or wilful disregard) of users under 18 [verify]. **It applies, at least in part.**

| Requirement | Where it is met | Status | Suggested fix |
|---|---|---|---|
| Consent before processing consumer health data [verify-pinpoint] | As in 2.3 | Partly | M4 |
| No sale of consumer health data without consent [verify-pinpoint] | `health-data.html:53` | Met | — |
| No geofence within 1,750 feet [verify-pinpoint] | `privacy.html:117` | Met | — |
| Employees and processors with access bound by confidentiality [verify-pinpoint] | `health-data.html:70` | Partly | M2; S7 |
| Data protection assessment for processing sensitive data, if the CTDPA applies [verify] | None | Gap (contingent) | S8 |
| Rights, appeal, and a privacy notice with a statement on sensitive data [verify-pinpoint] | `privacy.html:166`; `health-data.html:59-66` | Partly (not operational) | M6 |
| Minors (under 18): heightened duties and no targeted ads or sale if the service knows of minor users [verify] | Terms allow 13-17 with permission (`terms.html:60`) | Gap until the age decision is made: allowing teens knowingly may trigger these duties | M5 |

### 2.6 Other states (watch list) [verify]
| Law | Why it may matter | Status | Fix |
|---|---|---|---|
| Maryland Online Data Privacy Act (effective 2025-10-01): sensitive data may be collected only when strictly necessary; sale of sensitive data banned; threshold 35,000 Maryland consumers [verify] | Health data is sensitive data; the threshold may be reached as the app grows | N/A at launch (Assumed below threshold) | S11 |
| Virginia: consent required to obtain or disclose reproductive or sexual health information (Consumer Protection Act amendment, 2024), with a private right of action [verify] | Applies to the AI and meal-photo hand-off | Partly (opt-in exists) | M4; S11 |
| Texas Medical Records Privacy Act (Health & Safety Code ch. 181): a very broad definition of "covered entity"; training and disclosure-notice duties [verify] | May reach consumer health apps | Unknown: for the attorney | S11 |
| New York Health Information Privacy Act (passed by the legislature in 2025; status not known here) [verify] | Would add strict consent and prohibitions | Unknown | S11 |
| App-store age-verification laws (Utah, Texas, Louisiana; 2025-2026 effective dates; some under court challenge) [verify] | They may require developers to use store age signals and get parental consent for minors | Gap | M5 |
| General state privacy laws (Colorado, Virginia, Oregon, and others listed at `privacy.html:166`) | Thresholds (often 100,000 residents) probably not met at launch; the policy already offers the rights | Partly / N/A | N1 |

### 2.7 CAN-SPAM Act (15 U.S.C. §7701-7713; 16 C.F.R. Part 316) [settled]

The email list is **built but off** (`backend/config/app.json:2`, modules list `:5-18`; `src/lib/features.js:48`).
Nothing below applies until the first news email is sent.

| Requirement | Where it is met | Status | Suggested fix |
|---|---|---|---|
| No false or misleading header information or deceptive subject lines (§7704(a)(1)-(2)) | Not yet written | N/A until the first send | S9 |
| Identified as an advertisement, unless the recipient gave affirmative consent (§7704(a)(5)(A)(i)) [verify-pinpoint] | Opt-in by unticked box or double opt-in website form (`privacy.html:79`) | Met in design (affirmative consent) | — |
| A valid physical postal address in every commercial email (§7704(a)(5)(A)(iii)) | `[MAILING ADDRESS]` placeholder | Gap | M1; S9 |
| A working opt-out, honoured within 10 business days, working for 30 days after sending (§7704(a)(3)-(4)) | One-step unsubscribe, RFC 8058 one-click, deletion at once (`privacy.html:79`; `docs/PRIVACY-AUDIT.md:3793-3794`) | Met in the build. The owner must replace the export at the email tool before each send (`privacy.html:79`) | S9 |
| Responsibility for vendors who send on your behalf | `[EMAIL MARKETING SERVICE]` placeholder | Gap: choose the tool, turn off its open and click tracking (the policy promises this) | S9 |

### 2.8 COPPA and minimum age (15 U.S.C. §6501-6506; 16 C.F.R. Part 312, amended 2025 with compliance in 2026) [verify for amendment dates]

| Requirement | Where it is met | Status | Suggested fix |
|---|---|---|---|
| Not directed to children under 13; no actual knowledge of collecting from under-13s, or else verifiable parental consent | `privacy.html:169`; `terms.html:60` | Partly: the policy says the service is not for under-13s, but there is no age screen, so a child can use it. Because the health log stays on the device, little reaches the server, but sign-in (required for AI and Pro) collects an email address | M5 |
| A neutral age screen (if used) that does not encourage false answers (FTC COPPA FAQ) [verify] | None | Gap | M5 |
| Teens 13-17 "with a parent's permission" (Terms) | `terms.html:60` | Gap in practice: there is no mechanism to obtain or check permission. If teens are allowed, Connecticut minors' rules (2.5) and store age laws (2.6) follow | M5 |
| Email list and minors | `privacy.html:169` (counsel note) | Open | S9 |

### 2.9 FTC Act §5 (15 U.S.C. §45) and FTC Health Breach Notification Rule (16 C.F.R. Part 318, amended 2024) [settled for §5; verify for HBNR details]

**Section 5.** Deceptive or unfair privacy practices. FTC health-app cases (Flo Health 2021, GoodRx 2023, BetterHelp
2023, Premom 2023) were mostly about statements that were not true of the product, and about sharing with ad
platforms [verify]. Solia Health does no ad sharing. The risk is in **exact wording** (Part 3).

**HBNR.** It covers vendors of personal health records that are not covered by HIPAA. The 2024 amendment makes clear
that health apps able to draw data from several sources (user input, Apple Health or Health Connect, wearables) can be
PHR vendors, and that an unauthorized disclosure counts as a "breach" [verify]. Notice goes to affected people
without unreasonable delay and within 60 calendar days, to the FTC (timing depends on whether 500 or more people are
affected), and to the media if 500 or more residents of one state are affected [verify-pinpoint].

| Requirement | Where it is met | Status | Suggested fix |
|---|---|---|---|
| Privacy statements must be true of the build | The project's own rule; audit trail in `docs/PRIVACY-AUDIT.md`; legal page tests in `src/lib/legal.test.mjs` | Partly: see Part 3 for the sentences that are not literally true | M8 |
| No health data used for advertising, and no health data sent to ad platforms | `privacy.html:113-115`; `package.json:27-41`; `docs/WEBSITE-COMPLIANCE.md:17` | Met | — |
| Change in practices requires notice and, for health data, affirmative consent before applying it to data already collected (FTC orders / unfairness doctrine) [verify] | `privacy.html:175` | Met in the policy | — |
| Data security reasonable for sensitive data (§5 unfairness) | Design; TLS; encrypted backups (`privacy.html:134`) | Partly: no written program; CORS open by default (`backend/server.js:34`) | S7 |
| HBNR coverage determination | `privacy.html:172` says HBNR notice will be given | Open: for the attorney (the data is on the device; is Solia Health a vendor that "maintains" a PHR?) | M7 |
| Breach-notification procedure (detection, assessment, 60-day notices, FTC form) | None | Gap | M7 |
| Endorsements and affiliate links clearly labelled (16 C.F.R. Part 255) | Affiliate links labelled in the app; website disclosure (`privacy.html:108`; `docs/WEBSITE-COMPLIANCE.md:19`) | Met (the attorney should confirm placement) | — |
| Accurate medical and AI claims (FTC health claims guidance) | `public/legal/medical-disclaimer.html:103-122` | Met (not a medical device, not for birth control, AI can be wrong) | — |

### 2.10 HIPAA (for completeness)
| Requirement | Where it is met | Status | Suggested fix |
|---|---|---|---|
| Not a covered entity or business associate while no clinic functions are performed | `privacy.html:47`; FHIR, telehealth-webhook and partner modules are not loaded (`backend/config/app.json:5-18`) | N/A today | — |
| Clinics giving Solia Health patient email lists for free Pro (a disclosure of PHI by the clinic) | Portal grant flow (`docs/PRIVACY-AUDIT.md:2355-2358`) | Open: before the first clinic grant, decide the basis (patient authorization, or a business associate agreement) and the notice | S5 |

### 2.11 EU GDPR and UK GDPR (Regulation (EU) 2016/679; UK GDPR and DPA 2018) [settled]

**Applicability.** The GDPR applies to a non-EU business that offers goods or services to people in the EU (Art. 3(2)).
Making the app available in EU or UK App Store or Google Play storefronts, with EU prices, is strong evidence of
"offering". The Terms say the service is offered for the US (`terms.html:61`), but **Assumed — confirm with owner:**
the store territories are not yet restricted (`docs/STORE-SETUP.md:38`, "all territories"). **Decision needed (M9).**
If the stores are limited to the US, most rows below become N/A.

| Requirement | Where it is met | Status (if offered in the EU/UK) | Suggested fix |
|---|---|---|---|
| Lawful basis for each processing purpose (Art. 6) | Not stated | Gap | M9 |
| Explicit consent for health data (Art. 9(2)(a)) | Per-feature opt-ins exist | Partly: they would need explicit, granular wording and a record of consent | M9 |
| Transparency: controller identity, purposes and legal bases, recipients, transfers, retention, rights, the right to complain to a supervisory authority (Art. 13) | Privacy Policy (US-focused) | Gap: no legal bases, no supervisory authority information, no transfer section | M9 |
| EU and UK representatives (Art. 27; UK GDPR Art. 27) | None | Gap | M9 |
| DPIA for large-scale processing of health data (Art. 35) | None (`docs/PRIVACY-AUDIT.md` is a claims audit, not a DPIA) | Gap | M9; S8 |
| Processor contracts (Art. 28) | Not signed (Assumed) | Gap | M2 |
| International transfers (Chapter V: adequacy / EU-US Data Privacy Framework, SCCs, UK addendum) | None | Gap | M9 |
| Data subject rights incl. access, erasure, portability, objection, within one month (Art. 12, 15-22) | Delete everything; account deletion; export files (`privacy.html:61`, `:140-141`) | Partly: portability is met by exports; the request process is not operational | M6; M9 |
| Children: age of digital consent 13-16 depending on country (Art. 8) | None | Gap | M5; M9 |
| Privacy by design and by default (Art. 25) | On-device design; off-by-default features (`src/lib/features.js:48`) | Met (strong) | — |
| Breach notice to the authority within 72 hours (Art. 33-34) | None | Gap | M7; M9 |
| Records of processing (Art. 30) | Data flows documented in `docs/PRIVACY-AUDIT.md` and `privacy.html:63-96` | Partly | N6 |
| UK: ICO data protection fee | None | Gap (if offered in the UK) | M9 |
| ePrivacy / device storage (Art. 5(3) ePrivacy Directive; PECR) | Local storage holds her own log and is strictly necessary; the website sets no cookies (`docs/WEBSITE-COMPLIANCE.md:17`) | Met | — |

### 2.12 Apple App Store

| Requirement | Where it is met | Status | Suggested fix |
|---|---|---|---|
| Privacy policy link in App Store Connect and inside the app (Guideline 5.1.1(i)) [verify-pinpoint] | Planned: `VITE_PRIVACY_URL`, store fields (`docs/STORE-SETUP.md:203-210`; `docs/legal/README.md` "Going live") | Gap until the policy is published and the variable set | M1 |
| In-app account deletion (5.1.1(v)); revoke Sign in with Apple tokens | `docs/STORE-SETUP.md:110-115`; `e2e/store-checks.spec.mjs`; `backend/src/modules/oauth/index.js:157` | Met | — |
| Apps in highly regulated fields (health care) submitted by a legal entity (5.1.1(ix)) [verify-pinpoint] | None (Assumed personal account) | Gap | M10 |
| App Privacy "nutrition label" and privacy manifest accurate (5.1.2; `PrivacyInfo.xcprivacy`) | `ios/App/App/PrivacyInfo.xcprivacy`; `docs/STORE-SETUP.md:239-276` | Partly: two comments in the manifest are stale (email "No account record is kept"; shop taps "On by default") per `docs/PRIVACY-AUDIT.md:3756-3758`. The label must also cover RevenueCat's purchase data and the meal photo | S6 |
| No tracking without App Tracking Transparency (5.1.2(i)) | `NSPrivacyTracking` false (`PrivacyInfo.xcprivacy:91`); no ad SDK | Met | — |
| HealthKit data not used for advertising or marketing, not stored in iCloud, no false data written (5.1.3) | Read-only HealthKit (`CyraHealthPlugin.swift:100-106`); stays on the device (`privacy.html:58`) | Met | — |
| Sign in with Apple offered when other social logins are offered (4.8) | The project rule keeps Apple first in the list | Met | — |
| Medical app accuracy and disclaimers (1.4.1) | `public/legal/medical-disclaimer.html` | Met | — |
| Age rating questionnaire and the Declared Age Range API where state law requires (2025-2026) [verify] | None | Gap | M5 |

### 2.13 Google Play

| Requirement | Where it is met | Status | Suggested fix |
|---|---|---|---|
| Privacy policy in Play Console and inside the app (User Data policy) | Planned (`docs/STORE-SETUP.md:203-210`) | Gap until published | M1 |
| Data safety form accurate | `docs/STORE-SETUP.md:239-276` | Partly: the internal Play notes in `docs/PRIVACY-AUDIT.md` (~173-182) are stale (`docs/PRIVACY-AUDIT.md:3775-3777`) | S6 |
| Account deletion in the app **and** a web URL for requests made without the app | In-app (`docs/STORE-SETUP.md:110-121`); web page `/delete-account/` (`site/pages/delete.mjs`; `docs/WEBSITE-COMPLIANCE.md:21`) | Partly: `VITE_SUPPORT_EMAIL` is not set, so the page says no address exists, and there is no tool to act on emailed requests (`docs/STORE-SETUP.md:222-227`) | M6 |
| Health apps declaration (Play Console → App content → Health apps) [verify] | Not in the checklist | Gap | S6 |
| Health Connect permissions declaration and limited-use rules (no advertising use; only declared types) [verify] | `docs/NATIVE.md:198-199`; manifest `AndroidManifest.xml:104-110` | Partly: noted, not yet filed | S6 |
| Prominent disclosure and consent for sensitive data (User Data policy) | In-app "what will be sent" sheets | Met in design | — |
| Organization developer account for health apps [verify] | Assumed personal | Gap | M10 |

---

## Part 3. Policy sentences that may not be literally true of the build

Each item quotes the sentence, gives the evidence, and suggests a correction. This analysis itself changed no policy
text; the owner then approved the text-only fixes (2026-12-19), and each item's *Status* line says whether it was fixed
in that commit or what it still needs (every changed sentence, old → new: `docs/PRIVACY-AUDIT.md`, 2026-12-19). Under the project's rule a fix makes the sentence true; it never weakens a privacy claim.

1. **Cloud backup retention.** `public/legal/privacy.html:75`: "Kept until you delete it, and deleted automatically
   365 days after you last saved it."
   *Evidence:* the backup blob expires **90** days after the last write (`backend/config/app.json:45` `"ttlDays": 90`;
   `backend/src/modules/backup/index.js:26`, `:63`); 365 days is the *backup account's* expiry
   (`backend/config/app.json:48`; `backup/index.js:68`). The feature is off in production (`src/lib/features.js:48`;
   not in `app.json` modules), but the policy describes it as offered "with an account".
   *Fix:* make the sentence match the code (90 days for the backup, 365 for the backup account), or change the config.
   The policy's shorter number is the safer one for users, who might otherwise lose a backup they expect to be kept.
   *Status (2026-12-19):* **Fixed (this commit), with a correction to the evidence:** the 90-day `ttlDays` applies only to the id-and-token scaffold, which the app does not call (`src/lib/cloudBackup.js:11`); the app's cloud backup is the account backup (`src/lib/account.js:77`), kept 365 days after the last write (`backup/index.js:192`) and removed by the sweep (`:281-287`). The backup row's "365 days after you last saved it" is therefore true and unchanged; the backup-account row now states the same 365-day deletion, and the backup row says "where offered".

2. **"email hash" in the health-data table.** `public/legal/health-data.html:32`: "…linked to an email hash, push address
   or anonymous purchase id".
   *Evidence:* the sign-in account stores the sign-in email itself (`privacy.html:73`); only the backup account uses a
   hash (`privacy.html:74`). Already noted in `docs/PRIVACY-AUDIT.md:3772-3774`.
   *Fix:* "linked to your sign-in email and account, a push address, or an anonymous purchase id".
   *Status (2026-12-19):* **Fixed (this commit):** now "linked to your sign-in account and its email (if it has one), a one-way hash of your email for a backup account, a push address, or an anonymous purchase id (or, while you are signed in, your account number)".

3. **"No third party is contacted when you simply use the app."** `privacy.html:115`.
   *Evidence:* on phone builds with a store key, the app starts RevenueCat at every launch (`src/App.jsx:518` →
   `src/lib/purchase.js:77` `configure`), which contacts RevenueCat (and the platform store) with an anonymous id. The
   "Pro and tips" row (`privacy.html:84`) describes what RevenueCat receives, but this sentence says no third party is
   contacted.
   *Fix (keeping the claim strong):* "…no advertising or analytics company is contacted. On the phone apps, the
   subscription service RevenueCat is contacted when the app starts, with an anonymous id only (see 'Pro and tips')."
   Or start the store only when the plans sheet opens. Verify on a device.
   *Status (2026-12-19):* **Fixed (this commit):** the sentence now says no advertising, analytics or tracking company is contacted, no third party is contacted when you simply use the web app (`storeFor` gives the web no store), and on the phone apps RevenueCat is asked at each start with an anonymous id or, while signed in, the account number (`src/App.jsx:992`). A device check of what the library sends stays open (N4).

4. **What AI chat sends.** `privacy.html:70`: "The question you type (up to 500 characters), or a summary of your log…"
   *Evidence:* chat sends the question **and** up to 6 earlier chat messages (hers and the AI's) **and** the summary
   (`backend/src/modules/ai/tasks.js:131-137`; in-app copy `src/lib/privacyFlows.js:93` already says this correctly).
   *Fix:* "The question you type (up to 500 characters); a summary of your log…; or, in chat, your message with your
   last few chat messages and that summary."
   *Status (2026-12-19):* **Fixed (this commit):** the row now lists the chat body (message, up to 6 earlier messages, the summary) and the "Ask with evidence" body.

5. **"Ask with evidence" and web search.** `privacy.html:70`, `:103`; `health-data.html:46` name Anthropic as the only
   recipient of AI questions.
   *Evidence:* evidence answers use the AI provider's server-side web search tool (`backend/src/modules/ai/evidence.js:22`,
   `:88`). Search queries made from her question may be processed by the provider's search partner [verify with
   Anthropic's documentation and contract].
   *Fix:* after confirming with Anthropic, add "To find sources, Anthropic may run web searches based on your question
   through its search provider; no account details are included", or confirm that the contract treats this as Anthropic's
   own processing.
   *Status (2026-12-19):* **Fixed (this commit), wording pending confirmation:** `privacy.html` §3 and §5 and `health-data.html` §3 now say Anthropic may run web searches based on what she sends, with no account details (`evidence.js` sends only the question and the optional summary), each marked "[confirm with Anthropic's terms before publishing]".

6. **"Under contracts."** `privacy.html:103` ("Service providers that process information for us under contract") and
   `health-data.html:44` ("processors who handle it for us under contracts that limit them…").
   *Evidence:* **Assumed — confirm with owner:** no processor agreements are signed (`docs/legal/README.md`, counsel item
   6; `docs/PRIVACY-AUDIT.md:58`).
   *Fix:* sign the agreements before the policy takes effect (M2). The sentence then becomes true without changing it.
   *Status (2026-12-19):* **Open — needs the signed processor agreements (M2).** Wording unchanged.

7. **AI training.** `privacy.html:116`: "we do not allow our AI provider to do so under our agreement [confirm…]".
   *Evidence:* the placeholder is still there. Commercial API terms generally exclude training on customer content
   [verify], but the policy points to "our agreement", which must exist and must cover images.
   *Fix:* confirm in the signed agreement (M2), then remove the placeholder.
   *Status (2026-12-19):* **Open — needs the signed Anthropic agreement (M2).** Wording unchanged.

8. **"We follow them, including … CMIA … CCPA … My Health My Data Act."** `privacy.html:47`.
   *Evidence:* the CMIA authorization question, the consent question and the rights process are open (M3, M4, M6).
   *Fix:* make it true by launch, or let the attorney choose softer wording, such as "these laws apply to us and this
   policy explains how we meet them".
   *Status (2026-12-19):* **Open — needs the attorney's decisions on M3, M4 and M6.** Wording unchanged.

9. **CCPA "In the past 12 months" table** (`privacy.html:148-158`) lists categories such as weekly-count flags, the backup
   hash and email-list addresses.
   *Evidence:* those features are off (`src/lib/features.js:48`; `backend/config/app.json:5-18`), and the app has not
   launched, so nothing has been collected in the past 12 months. Already flagged in `docs/PRIVACY-AUDIT.md:3806-3807`.
   *Fix:* the attorney chooses between "categories we collect when you use these features" and adding rows only when a
   feature goes live (S12).
   *Status (2026-12-19):* **Open — needs the attorney's choice of wording (S12).** Wording unchanged.

10. **Health-data table lists features that are not live.** `health-data.html:30` (weekly counts) and `:34` (encrypted
    backup).
    *Evidence:* weekly counts and cloud backup are off by default (`src/lib/features.js:48`), and their modules (`pulse`,
    `backup`) are not loaded in production (`backend/config/app.json:5-18`).
    *Fix:* this is conservative (it over-discloses), but add "where offered" to both rows, as the Privacy Policy does
    (`privacy.html:74`, `:79`) (S12).
    *Status (2026-12-19):* **Fixed (this commit):** both rows say "where offered".

11. **Retention on a server with no disk.** `privacy.html:73` ("Stored on our server until you delete the account"),
    `:80` (feedback "Kept for 365 days"), `:84` (Pro grants kept "until it is revoked").
    *Evidence:* on Render's free plan every stored file is erased on each deploy or restart (`render.yaml:126-128`,
    `:148`; `backend/src/core/store.js:84-85`). Data is kept for **less** time than stated. This is not a privacy harm,
    but the sentence is not literally true, and users lose their accounts on every deploy.
    *Fix:* move to persistent storage before launch (S7), which makes the sentences true as written.
    *Status (2026-12-19):* **Open — needs persistent storage (S7).** Wording unchanged.

12. **Response promises without a process.** `privacy.html:143` ("We will confirm receipt within 10 business days and
    respond within 45 days"); `health-data.html:66`.
    *Evidence:* the privacy email is a placeholder; there is no tool to act on an emailed deletion request
    (`docs/STORE-SETUP.md:226-227`).
    *Fix:* build the process (M6). No change to the wording is needed.
    *Status (2026-12-19):* **Open — needs the rights-request process (M6).** Wording unchanged.

13. **Breach promise without a plan.** `privacy.html:172`: "we will notify you and the authorities as required by law,
    including the FTC Health Breach Notification Rule".
    *Evidence:* no incident-response plan in `docs/` (Assumed).
    *Fix:* write the plan (M7).
    *Status (2026-12-19):* **Open — needs the incident-response plan (M7).** Wording unchanged.

14. **"No third-party analytics or tracking code"** (`privacy.html:21`, `:115`). *Likely true:* RevenueCat is a
    subscription service, not an analytics or tracking SDK. However, it keeps purchase events that it uses for
    subscription charts. *Fix:* ask the attorney to confirm, and check that RevenueCat's device-identifier collection
    stays off (it is off unless `collectDeviceIdentifiers` is called; no such call in `src/lib/purchase.js`) (N4).
    *Status (2026-12-19):* **Checked (this commit), no edit:** `src/lib/purchase.js` calls no `collectDeviceIdentifiers`, attribution or attribute setter, and `src/lib/purchase.test.mjs:143` fails if one is added. Attorney confirmation still open.

Sentences checked and found **true** (no action): no location or geofences (`privacy.html:96`, `:117`; no location
permission); website sets no cookies and loads nothing from others (`privacy.html:94`; `docs/WEBSITE-COMPLIANCE.md:17`);
IP used only as a salted hash for about a minute (`privacy.html:89`; `backend/src/core/memory.js:18-26`); shop tap count
is off unless turned on (`privacy.html:77`; `src/lib/record.js:121`; `src/App.jsx:510`); the email list and usage counts
"only if this version of the app has [them] turned on" (`privacy.html:78-79`; `src/lib/features.js:48`); Apple Health
and Health Connect data stays on the device (`privacy.html:58`; read-only plugin); server logs hold no request bodies
(`backend/server.js:56-91`); the owners' weekly report holds totals only, no personal data
(`backend/src/modules/insights/weekly.js:8-11`, `:63`).

---

## Part 4. Open questions

### For the owner (facts only you have)
1. The company's **legal name**, type (LLC or corporation) and **state**; the **mailing address** for the policies and
   for every news email (CAN-SPAM); the **privacy, support and legal email** addresses, and who reads them.
2. **Where you will launch.** US only? If so, will you limit both stores to the United States? Any plans for the EU or
   UK, and when?
3. **Minimum age.** 18+ only, or 13+ with a parent's permission? (18+ is simplest.)
4. **Expected scale in year one:** users in California, Maryland, Connecticut; revenue. This decides which general state
   privacy laws apply by law.
5. Have you signed, or can you sign, data processing agreements with Anthropic (with limited or zero retention, and
   covering images and web search), Render, Resend, RevenueCat, Terra and Oura?
6. Will you move the backend to a paid plan with a persistent disk before launch (needed for accounts to survive
   deploys, and before the email list or usage counts can be turned on)?
7. When will you turn on the email list and usage counts, and which email-marketing tool will you use?
8. Will clinics or employers ever give you lists of patient or employee emails for free Pro?
9. Will cloud backup and the anonymous weekly counts ship? If not, the policy rows can say "where offered" or be removed.
10. Who will handle a data breach, and do you have (or will you get) cyber and E&O insurance?

### For the attorney
1. Does CMIA (as amended by AB 254) apply? If so, does the AI and meal-photo hand-off need a §56.11 authorization, or
   does a service-provider exception plus a contract cover it?
2. Do the per-feature switches and "what will be sent" screens meet the consent standards of RCW 19.373, Nevada SB 370
   and Connecticut, or is a standalone consent screen needed? Is separate consent needed to *share* with Anthropic, or
   is Anthropic a processor?
3. Are any of these consumer health data: account email (from a reproductive-health app), email-list addresses, feedback
   free text, per-account monthly AI counts, shop tap totals, usage totals, organization membership?
4. Is the footer link a "prominent" homepage link under RCW 19.373.020?
5. Minimum age and teen rules; COPPA posture without an age gate; Connecticut minors' provisions; app-store
   age-verification laws (Utah, Texas, Louisiana) and the store age-signal APIs.
6. Is Solia Health a "vendor of personal health records" under the amended HBNR, given that the log is on the device?
7. Is our own news email "advertising" or "marketing" under the health-data laws, and is an email address on the list
   CMIA "medical information"? What consent wording should the box and website form use?
8. Should California rights be presented as voluntary while below CCPA thresholds? Is a "Do Not Sell or Share" link
   unnecessary (nothing is sold or shared)?
9. HIPAA and CMIA basis for clinic-provided patient emails (free Pro grants).
10. GDPR and UK GDPR: confirm that limiting stores to the US keeps the service outside Art. 3(2); if not, the legal
    bases, representative, DPIA and transfer mechanism.
11. The status of the New York Health Information Privacy Act and Maryland's sensitive-data rules for a business of
    this size; whether the Texas Medical Records Privacy Act reaches this app.
12. The policy wording for items 5, 7, 8 and 9 of Part 3.

---

## Part 5. Remediation plan (tracker)

Owner and due dates are suggestions; "Launch" means before the policies take effect and the app is in either store.

### Must fix before launch (10)
| ID | Gap | Fix | Owner | Due | Status |
|---|---|---|---|---|---|
| M1 | Placeholders; policies are drafts and not linked from the app or stores | Form the entity; fill in name, address, emails and dates; attorney sign-off; publish; set `VITE_PRIVACY_URL`/`VITE_TERMS_URL`; fill in the store fields (`docs/legal/README.md` "Going live") | Owner + attorney | Launch | [ ] |
| M2 | No processor contracts (CCPA, MHMDA, NV, CT, CMIA, GDPR Art. 28) | Sign DPAs: Anthropic (retention, no training, images, web search), Render, Resend, RevenueCat, Terra, Oura; replace the retention placeholders (`privacy.html:70-71`, `:89`) | Owner | Launch | [ ] |
| M3 | CMIA authorization for the AI and meal-photo hand-off | Attorney decides; if needed, add a §56.11-compliant authorization to the first-use screen of each sending feature | Attorney, then build | Launch | [ ] |
| M4 | Health-data consent standard (WA/NV/CT, VA) | Attorney approves the consent text; add categories, purpose, recipient and how to withdraw to each opt-in, or a standalone consent screen; keep a consent record on the device | Attorney, then build | Launch | [ ] |
| M5 | No minimum-age mechanism | Decide the age; add an age screen and store age ratings; align `terms.html:60` and `privacy.html:169`; check store age-signal duties | Owner + attorney | Launch | [ ] |
| M6 | Rights requests not operational | Staffed privacy inbox; verification steps; portal "delete this account" tool (`docs/STORE-SETUP.md:226-227`); request and appeal log; list of processors with contact details; set `VITE_SUPPORT_EMAIL` | Owner, then build | Launch | [ ] |
| M7 | No breach or incident plan | One-page plan: who decides, how to assess, HBNR, state and CMIA notices within deadlines, FTC form, templates | Owner + attorney | Launch | [ ] |
| M8 | Sentences not literally true (Part 3, items 1-4 and 6-8) | Correct the wording or the code so each is true | Build + attorney | Launch | [ ] |
| M9 | GDPR/UK GDPR exposure undecided | Limit storefronts to the US (and say so in the policy), or do the GDPR work (Art. 6/9, 13, 27, 35, Chapter V, ICO fee) | Owner + attorney | Launch | [ ] |
| M10 | Developer accounts personal, not company | Enrol Apple and Google developer accounts as the company (D-U-N-S number) | Owner | Launch | [ ] |

### Should fix (12)
| ID | Gap | Fix | Owner | Due | Status |
|---|---|---|---|---|---|
| S1 | CalOPPA "Do Not Track" sentence missing | Add: "Our website and app do not track you across sites, so they respond the same way whether or not your browser sends a Do Not Track signal." | Attorney | Launch | [ ] Drafted 2026-12-21 in `privacy.html` (#p-dnt); attorney to confirm |
| S2 | CCPA table incomplete | Add feedback text, meal photo as visual information, partner-supplied email as a source, account login as sensitive personal information, org membership; retention per category | Attorney | Launch | [ ] |
| S3 | Nevada items missing from `health-data.html` | Add: no third party collects data over time and across sites; how to review or change data; how material changes are announced | Attorney | Launch | [ ] Drafted 2026-12-21 in `health-data.html` (#h-third, #h-review, section 7); attorney to confirm |
| S4 | Homepage link prominence (MHMDA) | Also link the health-data policy in the front-page privacy panel | Build (with attorney's view) | Launch | [ ] |
| S5 | Clinic patient-email grants | Decide the basis (patient consent, BAA) and the notice before the first clinic grant | Attorney | Before first clinic | [ ] |
| S6 | Store disclosures | Update `PrivacyInfo.xcprivacy` comments, the App Privacy label, Play Data safety, the Health apps declaration and the Health Connect declaration | Owner + build | Store submission | [ ] |
| S7 | Storage and security hygiene | Paid instance with a disk and `DATA_DIR`; set `CORS_ORIGIN`; short written security and access policy | Owner + build | Launch | [ ] |
| S8 | No written privacy risk assessment | One short PIA covering health data, the AI hand-off and meal photos (reusable as a CT assessment, CCPA risk assessment or GDPR DPIA) | Attorney + owner | Within 60 days | [ ] |
| S9 | Email list pre-launch checklist | Postal address; tool chosen with tracking off; consent wording; minors; CMIA marketing question (`docs/PRIVACY-AUDIT.md:3788-3809`) | Owner + attorney | Before turning it on | [ ] |
| S10 | Chat and evidence wording (Part 3 items 4-5) | Correct the policy rows | Build + attorney | Launch | [ ] |
| S11 | State law watch | Check MD, VA, TX ch. 181, NY HIPA and store age laws against scale and launch date | Attorney | Quarterly | [ ] |
| S12 | Tables list features that are not live (Part 3 items 9-10) | "Where offered" wording, or add rows only at turn-on | Attorney | Launch | [ ] |

### Nice to have (6)
| ID | Item | Fix | Owner | Status |
|---|---|---|---|---|
| N1 | CCPA rights offered voluntarily | Wording such as "We give these rights to everyone in the US" | Attorney | [ ] |
| N2 | Policy version archive | Keep earlier versions at stable URLs; short change log | Build | [ ] |
| N3 | Insurance | Cyber and tech E&O, asking about health-data and MHMDA claims (`docs/legal/README.md`) | Owner | [ ] |
| N4 | RevenueCat data review | Confirm what the library sends at start; keep device identifiers off; consider starting it only on the plans sheet | Build | [ ] |
| N5 | Legal pages accessibility | Manual screen-reader pass (axe already runs: `e2e/legal-axe.spec.mjs`) | Build | [ ] |
| N6 | Data map / records of processing | One table generated from `privacy.html` §3 and `docs/PRIVACY-AUDIT.md`, kept current | Build | [ ] |

### Already met (for the "mostly fine" message)
No sale, no ad sharing, no ad or analytics SDK; GPC statement true; no geofencing and no location; health log on the
device, read-only Apple Health; every sending feature off by default with an exact preview; email list and usage
counts off in production; double opt-in and one-click unsubscribe built; in-app account deletion with Apple token
revocation; IP addresses only hashed in memory; logs carry no request bodies; medical and AI disclaimers; affiliate
links labelled; website with no cookies or third-party loads; HIPAA out of scope while clinic modules stay unloaded.

### Accepted gaps
None recorded. Only the owner, advised by the attorney, can accept a gap; record the decision and the date here.

---

## Next steps (the attorney or owner picks)
1. **Draft the fixes:** prepare the policy wording for Part 3 and S1-S3 as a redline for the attorney (no publication).
2. **Escalate:** send this document, `docs/legal/README.md` and `docs/PRIVACY-AUDIT.md` (2026-12-17 sections) to the
   attorney with the questions in Part 4.
3. **Get more facts:** the owner answers the questions in Part 4; Anthropic confirms retention, training and web-search
   terms; RevenueCat's start-up traffic is checked on a device.
4. **Watch and wait:** keep the email list and usage counts off until S7 and S9 are done; recheck state laws (S11)
   each quarter.
5. **Something else:** for example, a privacy impact assessment (S8) as a separate document.

## How to read the tags
- `[settled]`: a stable, well-known reference. Still check it before filing anything, but it is a lower priority.
- `[verify]`: real but should be checked (implementing rules, thresholds, effective dates, newer state laws).
- `[verify-pinpoint]`: a specific subsection or paragraph number. These are the most error-prone; always check them
  against the official text.

> Citations in this output were generated by an AI system and have not been verified against a primary source. Before
> relying on any regulation, statute, guidance or enforcement action, check it against a legal research tool or the
> issuing authority's website for accuracy and current status. AI-generated citations are sometimes fabricated or
> misquoted. The source tags on each citation show how much checking it needs; check the `verify` tags first.
