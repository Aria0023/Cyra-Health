# Clue vs Solia Health: capabilities, look and price

*Research note, 2026-12-20. For the owner. Not legal or medical advice.*

**How this was made.** Clue facts come from web search results: Clue's own help centre and articles, store-listing summaries, press and reviews. This session's network blocks helloclue.com, apps.apple.com and play.google.com, so none of Clue's pages were opened directly. Every Clue fact has a source in section 5, and all were looked up on 2026-12-20. Anything marked **(unverified)** could not be confirmed from a reliable source. Solia facts come from this repository's code at `main` (b76a2e5) and from screenshots of a demo build in the default Aura style (390×844, scale 1). Solia features are marked **on** (offered by the production build), **built-but-off**, or **none**. The rule throughout is to learn from Clue and **never copy it**: none of the ideas below reuse Clue's look, names, art or wording.

---

## 1. Plain-English summary

**Where Clue is ahead**
- **Size and trust.** More than 50 million Android downloads and about 1.5 million Google Play reviews. On iPhone it has about 392,000 ratings at roughly 4.8 stars. It also runs a long-standing science programme: it claims 40+ research collaborations and 25+ papers.
- **Breadth of tracking.** Over 100 things to track, plus custom tags (5 free). Solia has a fixed list of about 11 to 13 symptoms per life stage, plus sleep, mood, movement, meds and notes.
- **Reading material.** Clue has a large encyclopedia of clinician-checked articles in 17 languages. Solia has 9 short explainers and 14 answered questions, in English only.
- **Partner sharing that stays up to date.** A partner sees the cycle inside their own Clue app (the sharer needs Plus). Solia's partner share is a one-off message she sends herself.
- **A free tier that never runs out.** Clue's basic period tracking stays free. Solia's phone apps will stop new logging after a 7-day free week unless she buys Pro. Existing data stays readable, and the web app has no gate.
- **Maturity.** Clue is in both app stores, has perimenopause and pregnancy modes, and has wearable temperature from Oura and Apple Watch. Solia is not in the stores yet.

**Where Solia is ahead**
- **Privacy you can check.** The health log lives only on her phone and works offline. Nothing leaves unless she turns on a feature that shows what it sends. Since its 2023 relaunch, Clue needs an account and can't be used offline. Mozilla also reported that Clue's install data had been sold through a data broker, which Clue then changed.
- **A better doctor visit.** A free one-page clinician summary, unlimited. Pro adds a multi-page report covering 1 to 12 months. Clue's data export was taken away in its relaunch, and reviewers say it's still hard to find.
- **Whole-person care.** Free Mind practices with sources (11), PCOS and POTS add-ons, glucose from a CGM through Apple Health, a Menopause & beyond stage, and an app lock with a PIN.
- **Honest numbers.** Every prediction is shown as a range with a "±" confidence, and the app never says "safe days".
- **Calm, no-nag tone.** No streaks, grades or failure words. The style is soft and premium, with nine styles to choose from. Clue's reviewers complain about full-screen paywalls on every open.

**The highest-value original moves for Solia**, ranked by impact against effort:

| # | Move | Why | Effort |
|---|---|---|---|
| 1 | **Keep a free floor after the free week**: period dates and the next-period estimate stay free forever, and Pro sells the depth. | Clue's free tier is permanent. Locking basic logging after 7 days at a higher yearly price is the biggest reason someone would pick Clue instead. | Low (one rule in `src/lib/trial.js`) |
| 2 | **Uncertainty you can see.** Show the next period as a soft glow whose width is the real range, instead of a hard date. | Makes Solia's honesty visible at a glance. It's a look no rival has, built with plain CSS/SVG and no 3D. | Medium |
| 3 | **"Add something of my own" tracking**: up to a few personal items, stored on the phone. | Closes the biggest tracking gap without copying Clue's tags, and keeps everything on the device. | Medium |
| 4 | **An "in context" library**: grow the 9 explainers to about 60, each reached from the screen it explains and reviewed by a clinician. Publish the same pages on the website. | Clue wins on reading material. Solia can win on answers that appear right where she needs them, with sources, and work offline. It also brings website search traffic. | Medium (mostly writing and review) |
| 5 | **A "calendar heads-up" for a partner, with no partner account**: she exports a calendar file holding only the estimated period window and refreshes it when she chooses. | Gives the "always up to date" benefit while keeping the promise that nothing is stored on a server. | Low to medium |
| 6 | **A perimenopause "how things are changing" view**: 12 months of cycle-length spread, with the ≥7-day change described in plain words. | Clue sells this stage behind Plus. Solia already has the clinical rule (spec §6.2). | Medium |
| 7 | **Calendar colour harmony in Aura**: show the day-score colour as a small mark inside a pastel cell, not a full olive or teal tile. | The calendar is the one screen where the look breaks. The data colours stay separate, as the hard rule requires. | Low |
| 8 | **Spanish next**: the language system is built, and only English ships. | Clue has 17 languages. Spanish opens the second-largest US audience. | Medium to high (translation plus clinical review) |

---

## 2. Capability table

Key: Clue **Free**, **Plus** or **none**. Solia **on**, **built-but-off** or **none**. Source numbers refer to section 5.

| Feature | Clue | Solia | Gap, and an original idea |
|---|---|---|---|
| Period logging and calendar | **Free** [1][5] | **on**: Body → Calendar, the "+" sheet's Period (`src/screens/CalendarScreen.jsx`) | Even. |
| Next-period prediction | **Free** (3 months; Plus shows 12, per one review) [1] | **on**: a range from the median of her last 6 kept cycles, with ± confidence, outlier suggestions and wider ranges in perimenopause (`docs/CYRA-BUILD-SPEC.md` §6.2, `src/lib/engine.js`) | Solia's method is more open about its uncertainty. *Idea:* move 2 (show uncertainty as a glow). |
| How predictions work | Uses tracked period start dates. Clue calls fertile-day predictions "clinically validated", but no independent Clue-specific study was found [14] | Rules are documented and on the device. Never "safe days" (`src/lib/fertility.js:265-268`) | Publish a plain "How Solia estimates" page on the website. Partly built already as "How this is worked out" on the calendar. |
| Trying to conceive | **Plus** (Clue Conceive) [3] | **on**: the Trying to Conceive stage (`src/lib/record.js:681-687`), with fertility signs (mucus, LH test, BBT) on by default there (`src/lib/fertility.js:1-20`) | Solia offers it free. |
| Pregnancy | **Free and Plus** versions. Pregnancy categories went offline during the relaunch; whether they're back is **(unverified)** [3][12] | **on**: Pregnancy stage with Today, Calendar and Milestones, a kick counter and a prenatal schedule (`src/screens/PregTodayScreen.jsx:15`, spec §7) | Even on basics. Clue has week-by-week fetal development content. *Idea:* a weekly "what this week can feel like" note in Solia's calm voice, written and reviewed for Solia. |
| Postpartum | Mentioned in a developer reply. Current status **(unverified)** [3] | **none** (only an Ask answer, `src/lib/askLibrary.js`) | A gap for both. A "fourth trimester" stage would be new ground. It needs an owner decision because of the one-stage rule. |
| Perimenopause | **Plus**. Launched 2023 with 14 extra tracking options and a cycle-comparison view [15] | **on**: Perimenopause stage, 13 symptoms (spec §3.2), wider prediction ranges, and the ≥7-day variability flag with advice | *Idea:* move 6. |
| Menopause and after | **none** found | **on**: "Menopause" stage (`src/lib/record.js:686`) | Solia ahead. |
| Digital birth control | FDA-cleared in Feb 2021 (510(k) K193330). Whether it's sold now is **(unverified)**: one consumer site says it isn't available [2][16] | **none**, on purpose: "not contraception" is enforced in copy (`src/lib/fertility.js:265-268`) | Don't chase this. It's a regulated medical device. |
| Pill / birth-control tracking and reminders | Pill reminders were missing after the relaunch, and Clue said they were coming back. Current status **(unverified)** [11] | Meds logging and reminders through "Meds" in the "+" sheet. A specific pill pack schedule: **none** | Low-effort add: a pill-pack reminder that uses only a local notification. |
| Reminders | **Plus** (personalised reminders) [1]. Restored in stages after the relaunch [11] | **on**: check-in reminders as local notifications on phones and web push where offered (`src/lib/notifications.js:27-30`, `src/lib/features.js:48` webReminders) | Even. |
| Number of tracking options | **100+** [10] | About 11 to 13 symptoms per stage, 4 scales, sleep, mood, movement, meds, notes and meals (spec §3.2, `src/lib/bodylog.js`) | Clue is much broader. *Idea:* move 3. |
| Custom tags | **Free** (up to 5) / **Plus** unlimited [1][15] | **none** for the cycle (POTS has its own symptom list, `src/components/pots/PotsSymptoms.jsx`) | Move 3. |
| Fertility signs (BBT, mucus, LH) | Manual BBT entry. Oura temperature trends on **Plus**, iOS only [6] | **on**: mucus, LH test and BBT, never used in predictions (`src/lib/fertility.js:1-8`) | Even. |
| Wearables | Oura (Plus, iOS), Apple Watch on iOS: skin temperature, sleep, resting heart rate, HRV [6] | **on**: Apple Health and Health Connect read on the phone; Oura and Fitbit/Garmin/Whoop through the server (`src/lib/devices.js:98-107`, `src/lib/features.js:48`) | Solia is broader on Android. |
| Partner sharing | **Plus** (Clue Connect): one person, cycle only, not both ways, not in pregnancy [4] | **on**, free: a message she sends herself, with only the items she ticks, an optional local reminder, and no partner account (`src/lib/partner.js:1-10`) | Clue's view updates on its own. *Idea:* move 5. |
| Doctor report | Data export was removed in the relaunch, and reviewers say they can't export. A PDF for clinicians is **(unverified)** [10][17] | **on**: a free one-page clinician summary (`src/lib/clinicianSummary.js`); a **Pro** detailed multi-page report over 1 to 12 months (`src/lib/detailedReport.js:1-8`, `src/lib/plan.js:50`); spreadsheet and encrypted backup | Solia clearly ahead. Lead with this in marketing. |
| Reading material | Large encyclopedia, clinician- and science-writer-checked, with an editorial policy [18] | **on**: 9 explainers with sources (`src/lib/learn.js:40`), 14 answered questions (`src/lib/askLibrary.js:8`) | Move 4. |
| AI assistant | **none** found | **on (opt-in)**: "Also ask Solia's AI" (`src/lib/features.js:48` ai). **Pro**: answers with sources, a weekly write-up and chat about her log, each previewed (`src/lib/plan.js:50`) | Solia ahead. Keep the preview-before-send promise front and centre. |
| Mental wellbeing | **none** found beyond mood tracking | **on**, free: 11 practices of 2 to 5 minutes with sources, and voice (`src/lib/mind.js:155`) | Solia ahead. |
| Conditions | **none** found | **on**: PCOS signals and lab values, POTS add-on, glucose card (spec A13, §3.5i; `src/components/GlucoseCard.jsx`) | Solia ahead. |
| App lock | **(unverified)** | **on**: a 4 to 6 digit PIN, with a passkey on the web (`src/lib/lock.js:1-12`) | Solia ahead, or even. |
| Works offline / data on device | Since the relaunch: an account is required and it "can't be used offline" [17]. Clue says it is bound by GDPR and does not sell health data [7]. A 2022 article said data was kept on the phone, which no longer matches [7] | **on**: log stored only on the device, opens offline (README "Privacy", spec A14.1) | Solia ahead. Say it plainly and keep every claim literally true. |
| Account | Required [17] | Sign-in required by default after a 48-hour guest window. The health log still stays on the device (`src/lib/features.js:20-22`, spec A11.1-A11.2) | Both ask for an account. Solia's account holds no health data unless she opts into the encrypted backup. |
| Research programme | Opt-in, de-identified data; 40+ collaborations, 25+ papers (self-reported) [9] | Anonymous weekly counts ("You're not alone"): **built-but-off** (`src/lib/features.js:48` counts) | A long-term goal. *Idea:* later, an opt-in "help women's health research" built on the same counts-only design. |
| Languages | 17 per Clue's relaunch article; one App Store page lists 27 [10] | English only. The language system is built, and the picker stays hidden until a second language ships (`src/lib/i18n.js:22-39`) | Move 8. |
| Looks / themes | Customisable app icon [13]. Dark mode **(unverified)** | **on**: 9 styles plus light/dark/system (`src/lib/appearance.js:19-31`) | Solia ahead. |
| Anonymous usage counts / email list | n/a | **built-but-off** (`src/lib/features.js:48` usage, marketing) | n/a |
| Shop | **none** (partner offers such as LOLA, Wellhub and Urban Sports Club bundle Plus) [4][19] | **on**: "Shop by need" (`src/lib/features.js:30-36`) | Different models. Clue earns through partner bundles. |
| Clinics and employers | Insurance and employer partner pages [4] | **on**: organisations: join with a code, the clinic's own colours (`src/lib/orgLive.js`, `src/components/OrgJoin.jsx`) | Even. Both are reaching for B2B. |
| Accessibility | **(unverified)**: no public statement found | WCAG AA, 44px targets, axe audits in `e2e/`; the "Clear" style uses Atkinson Hyperlegible (`src/lib/constants.js:276`) | Publish an accessibility page that names what's tested. `site/pages/accessibility.mjs` already exists. |
| Store presence and ratings | iOS about 4.76 from about 392K reviews (aggregator) [5]. Android 50M+ downloads, about 1.51M reviews [5] | Not in the stores yet; products are listed in `docs/STORE-SETUP.md` | Launching is the real gap. |

**What reviewers complain about in Clue** [5][17]: a full-screen paywall when the app opens or a symptom is logged; features (even cycle-phase descriptions) moved behind Plus; an account is now required; no offline use; export missing after the relaunch; reminders and pregnancy categories gone for a while. Clue has replied that pop-ups "can be disruptive". **Lesson for Solia:** the current approach is right (a one-line "Pro" chip and a "See what Pro adds" sheet, never an interruption, `src/lib/plan.js:1-5`). Keep it, and never remove a feature people already use.

---

## 3. Aesthetics: Clue's look vs Solia's look

Clue's current visual details are thinly documented in public. Items from 2014 may be out of date.

| Element | Clue (as documented) | Solia (from the code and the Aura demo screenshots) |
|---|---|---|
| **Colour** | Founded on a deliberate "pink-less, flower-less, butterfly-less" stance (Android Police, 2014) [20]. Colour-coded tracking categories; the 2014 palette was red, green, teal, grey and purple, with blue for ovulation [20][13]. Gender-neutral by design [21]. Today's exact palette is **(unverified)**. | **Aura** (default since 2026-12-20, `src/lib/appearance.js:31`): a lilac → sky → peach gradient behind every screen, frosted white cards, primary periwinkle `#5F57C2` and accent rose `#B83E79` (`src/lib/constants.js:408-414`). Each card gets its own shade, and icon chips use five gradient circles (violet, pink, blue, orange, green). Dark mode is a deep indigo with light glows. |
| **Type** | **(unverified)**: no source names Clue's fonts. | Fraunces (soft-serif display, used for "Day 24" and "Good evening.") with Karla body text; Atkinson Hyperlegible in Clear; Fraunces italic in Journal (`src/lib/constants.js:272-328`). |
| **Iconography** | Neutral symptom icons. Reported: a rabbit for sex **(unverified; student project)** [21]. | Line icons inside gradient circle chips (Symptoms, Sleep, Mood, Move, Period, Meds, Note). The colour is UI decoration, not data. |
| **Data visualisation** | A circular cycle view showing cycle day, the next period and phases at a glance [13]. It later became a continuous, scrollable layout [11]. The perimenopause mode compares cycles [15]. | Home: a single progress arc around "Day N · phase", with soft blobs behind it. Calendar: day tiles filled with the day-score colour ramp (muted teal, olive, khaki), dashed outlines for predicted days and a rose outline for the estimated fertile window. Patterns: cycle-timeline bars and three rings (Body, Cycle, Mind). |
| **Motion** | **(unverified)** | Gentle CSS only. A still version is shown under reduced motion (`src/lib/motion.js`). The owner rejected 3D and GSAP-style motion (`docs/DESIGN-TASTE.md`). |
| **Illustration** | Editorial illustrations on articles, credited to illustrators (e.g. Katrin Friedmann, Emma Günther) [18][9]. The in-app style is **(unverified)**. | One abstract piece per life stage: moon phases, seeds, leaves, waves. No people. Drawn from the UI colours, so it follows every style (`src/components/StageArt.jsx:1-5`). |
| **Tone of voice** | Science-based, inclusive, gender-neutral language [21]. Copy is checked by medical reviewers and then by the community for tone [18]. | Plain words. No streaks, scores, grades or failure language. "Estimates — not contraception". Empty states encourage rather than scold (README; spec §11). |
| **Onboarding** | Long and data-rich, ending in a soft paywall after she has entered her details [13]. | Phase-first, 3 to 5 steps, with a privacy promise on the first screen ("Your health log lives on your device…"). Guest first, then sign-in (spec §4.2, A11.2). |

**What Clue does well:** one strong central picture of "where am I in my cycle"; a neutral, non-pink identity that made it stand out in 2014; serious science branding.

**What Solia does well:** premium softness with real contrast (AA on every surface); a warm display serif that feels editorial rather than clinical; nine styles, so she can make it hers; a privacy promise on the very first screen.

**Where Solia's look is weaker today (from the screenshots):**
- **The calendar breaks the palette.** Full-tile olive, teal and khaki fills sit uneasily on Aura's lilac and peach. Move 7 fixes this while keeping the data colours separate from the UI colours.
- **Home is long.** Below Quick log, a getting-started card, an Ask card, Body and Mind step rails, Today's insight and "More for today" all compete for attention. The design-taste rule "don't pile everything on one page" applies. Consider letting the getting-started card replace the Ask card in the first week.
- **The cycle ring says little.** A single arc tells her the day but not the shape of her cycle. This is where Solia can become memorable without copying anyone.

**Original directions to make Solia distinct and premium** (all CSS/SVG, all with a still version under reduced motion, none in 3D):
1. **"Honest horizon"**: the next-period range drawn as a soft blur whose width is the real ± range. It narrows as her log grows, so certainty becomes something she can see. Nobody else shows uncertainty as a visual quality.
2. **"Light through the day"**: Aura's three washes shift a few degrees with the time of day (dawn peach, midday sky, evening lilac), using the colours already in the style. Calm, not animated.
3. **Editorial numbers**: make the Fraunces numerals the signature. Large, soft-serif cycle days and lengths on Home and Patterns, like a well-set magazine. Solia already leans this way ("Day 24", "37 days").
4. **Stage art as identity**: turn the abstract moon/seed/leaf/wave pieces into a small, recognisable family for the app icon, the website and store screenshots. They are Solia's own and already in the code.
5. **"Receipts" for privacy**: a small frosted card that lists, in plain words, what left this phone in the last 30 days (often "nothing"). Turns a policy into something she can see. Check it against what `src/lib/privacyFlows.js` already shows before building.

---

## 4. Pricing

| | Clue Plus (US) | Solia Pro |
|---|---|---|
| Monthly | **$9.99** [1][8] | **$9.95** (`src/lib/pricing.js:15`) |
| Yearly | **$39.99**, about $3.33 a month [1][8] | **$45.95**, about $3.83 a month (changing today; `main` still says $100 at `src/lib/pricing.js:16` and in `docs/STORE-SETUP.md`) |
| Yearly saving vs 12 × monthly | about 67% | about 62% |
| Free trial | Not confirmed **(unverified)** | 7 days on the yearly plan (`src/lib/pricing.js:16`) |
| Discounts seen | 25% "web offer" on helloclue.com (late Nov 2026) [1][8]; partner offers bring a year down to $9.99 (LOLA, OhmBody) [8]; UK £7.99/month and £23.99/year (one source) [1] | Promotions and partner codes from the portal (`src/lib/promos.js`); optional tips of $1.99, $4.99 and $9.99 (`src/lib/pricing.js:21-25`) |
| Free forever | Period tracking, symptom logging, basic stats and predictions [1] | Web: everything except Pro. Phone (once the store is connected): 7 free days of logging, then reading, exporting and deleting stay free but new logging needs Pro (`src/lib/trial.js:1-12`) |
| What paid adds | Conceive and Perimenopause modes, Connect sharing, unlimited tags, deeper analysis, reminders, wearable temperature [1][3][15] | Sourced AI answers, weekly AI write-up and chat, AI meal photos, the detailed report, encrypted cloud backup (`src/lib/plan.js:50`) |

**Reading the prices.** At $9.95 a month Solia matches Clue. At $45.95 a year Solia costs $5.96 more than Clue Plus, which is fine if Pro clearly gives more (AI with sources and the detailed doctor report are things Clue doesn't have). The risk lies in the free side. Clue's free tier never ends, while Solia's phone app would stop new logging after a week. Someone comparing the two will see "Clue: free to track; Solia: pay after 7 days". Move 1 (a free floor for period dates and the estimate) keeps the $45.95 price believable without weakening Pro. That change is the owner's decision; this note only lays out the trade-off. (`README.md` still says "Free core forever", which no longer matches `src/lib/trial.js`. Worth fixing so the docs agree.)

---

## 5. Sources

All accessed 2026-12-20 through web search results. Pages on helloclue.com, apps.apple.com and play.google.com could not be opened directly from this session.

1. Lifestack, "Clue App Review 2026: Is Clue Plus Worth It?": https://lifestack.ai/blog/clue-app-review · Clue Plus page: https://helloclue.com/clue-plus · TheVibeCheck price guide: https://thevibecheck.app/blog/relationship-advice/clue-subscription-price-guide
2. Femtech Insider, "Clue receives FDA approval to launch a digital contraceptive": https://femtechinsider.com/clue-fda-approval-digital-contraceptive/ · TechCrunch, 2021-03-01: https://techcrunch.com/2021/03/01/clue-gets-fda-clearance-to-launch-a-digital-contraceptive/
3. Clue Help, "What are modes?": https://support.helloclue.com/hc/en-us/articles/16701057975581-What-are-modes
4. Clue Help, "How can I share my cycle with someone using Clue Connect?": https://support.helloclue.com/hc/en-us/articles/14582034397597 · "Premium features with Clue Plus": https://support.helloclue.com/hc/en-us/articles/29048806152605-Premium-features-with-Clue-Plus · Insurance partners: https://helloclue.com/landing/partner/insurance
5. Google Play listing: https://play.google.com/store/apps/details?id=com.clue.android · Bitrise app navigator (iOS rating aggregate, updated 2026-04-16): https://bitrise.io/resources/tools/app-navigator/apps/ios/com.helloclue.clue · App Store: https://apps.apple.com/us/app/clue-period-cycle-tracker/id657189652
6. Clue Help, "Which data from my wearable can I sync to the Clue app?": https://support.helloclue.com/hc/en-us/articles/33755662946077 · "What kind of temperature data does Clue receive…": https://support.helloclue.com/hc/en-us/articles/32666132807965 · Digital Health, 2023-11: https://www.digitalhealth.net/2023/11/clue-and-oura-to-integrate-for-insight-into-female-health/
7. Clue, response to Roe v. Wade: https://helloclue.com/articles/abortion/clue-s-response-to-roe-vs-wade · Mozilla *Privacy Not Included*: https://foundation.mozilla.org/privacynotincluded/clue-period-cycle-tracker/ · Medical Xpress (2022): https://medicalxpress.com/news/2022-05-period-tracking-app.pdf
8. LOLA offer: https://mylola.com/products/clue · https://help.mylola.com/en-US/what-is-the-exclusive-lola-special-offer-for-the-clue-app-2008321 · OhmBody: https://www.ohmbody.com/products/clue-plus
9. Clue, "Scientific research at Clue": https://helloclue.com/articles/about-clue/scientific-research-at-clue · https://helloclue.com/landing/scientific-research · Fortune, 2015-12-14: https://fortune.com/2015/12/14/period-tracking-app-fight-disease/
10. Clue, "Important news about Clue Period Tracking" (relaunch, 17 languages, 100+ tracking options): https://helloclue.com/articles/how-to-use-clue/clue-period-tracking-relaunched-and-newly-designed
11. Clue, "Why we relaunched Clue" (FAQ): https://helloclue.com/articles/about-clue/your-clue-relaunch-questions-answered · App Store reviews (GB): https://apps.apple.com/gb/app/clue-period-cycle-tracker/id657189652?see-all=reviews
12. Clue, "Important news about Clue Pregnancy": https://www.helloclue.com/articles/about-clue/some-important-news-about-clue-pregnancy
13. Screens Design, Clue UI breakdown: https://screensdesign.com/showcase/clue-period-cycle-tracker
14. Clue Help, "How does Clue Conceive calculate my fertile days?": https://support.helloclue.com/hc/en-us/articles/7955803910292 · UCL study of period apps: https://discovery-pp.ucl.ac.uk/10136716/1/Harper_Period%20tracker%20applications-%20What%20menstrual%20cycle%20information%20are%20they%20giving%20women_VoR.pdf
15. Clue, "Introducing Clue Perimenopause": https://helloclue.com/articles/menopause/introducing-clue-perimenopause · Clue Help, "What's Clue Perimenopause mode?": https://support.helloclue.com/hc/en-us/articles/13059487439261
16. Go-Go-Gaia, "Clue vs Natural Cycles" (claims Clue Birth Control is not currently available; a consumer site, unconfirmed): https://www.go-go-gaia.com/blog/clue-vs-natural-cycles.html · Sifted, Clue raises €16m: https://sifted.eu/articles/clue-digital-contraceptive-period-tracker
17. Clue, "Why do I need an account to use the newest version of Clue?": https://helloclue.com/de/artikel/how-to-use-clue/why-do-i-need-an-account-to-use-the-newest-version-of-clue · relaunch FAQ (source 11)
18. Clue, editorial policy: https://helloclue.com/articles/about-clue/clue's-editorial-policy · "The science of your cycle: evidence-based app design": https://helloclue.com/articles/about-clue/science-your-cycle-evidence-based-app-design
19. Clue Help, Wellhub partnership: https://support.helloclue.com/hc/en-us/articles/13793713936797 · Urban Sports Club: https://support.helloclue.com/hc/en-us/articles/22859667793437
20. Android Police, 2014-10-10, "Clue: a pink-less, flower-less, butterfly-less period tracker…": https://www.androidpolice.com/2014/10/10/ladies-clue-pink-less-flower-less-butterfly-less-period-tracker-may-ashamed-using/
21. Trans and non-binary menstruators and tracking apps (Medium essay): https://medium.com/@tnimiana/exploring-the-affordances-of-menstrual-health-tracking-apps-for-trans-and-non-binary-menstruators-e4614eb1f6c8 · UC Irvine paper: https://escholarship.org/content/qt64j9k21h/qt64j9k21h.pdf
22. Company scale: tech.eu, 2023-01-19 (25% layoffs; "11 million" users in 190 countries): https://tech.eu/2023/01/19/period-tracking-startup-clue-cuts-its-workforce-by-25-per-cent · Wikipedia, Clue (mobile app): https://en.wikipedia.org/wiki/Clue_(mobile_app)

**Could not verify:** Clue's current fonts, motion and in-app illustration style; current colour palette (the best source is from 2014); accessibility support; whether dark mode exists; whether Clue Birth Control is sold today; whether pregnancy tracking categories, all reminder types and data export have fully returned; whether Plus has a free trial; exact current App Store prices (taken from review sites that agree with each other, not from the listing); current user numbers and headcount (latest public figures are from 2023).
