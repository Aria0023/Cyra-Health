# Pro: "What's affecting me" and a stronger doctor report

Owner decision 2026-12-21: Pro sells value that costs nothing per user and never leaves the phone, instead of AI (AI may
be off at launch). Two Pro features, both worked out on the device by pure functions, with no network and no new record
key. Branch `feat/pro-insights-report`.

## What is free and what is Pro

| Free (unchanged) | Pro (new) |
| --- | --- |
| Patterns → "What you're learning": the L8 sleep links (rough night → that day's top symptoms) and cycle-day clusters over the last 60 days and 4 cycles, the PCOS questions, What I'm trying, the perimenopause spread card, the most-logged card | Patterns → "What's affecting me": cycle-timed symptom patterns counted per cycle over the last 6 cycles, next-day links over 90 days (sleep hours, rough nights → mood and energy, movement, hot flashes → the next night, What I'm trying), the PCOS questions with the stricter bar, and "What's changed lately" (last 3 cycles against the 3 before) |
| The one-page Appointment PDF (visitReport.js, clinicianSummary.js): unchanged in scope | The detailed report gains "Patterns worth discussing" (the same items, the same rules and wording) and rule-based "Questions to ask" |

Without Pro the Patterns tab shows one calm card: the title, one line saying what Pro adds, the Pro chip and "See what Pro
adds" (the same Pro sheet as everywhere). It never shows any of her data as a teaser and never opens anything on its own.
Gate: `can("insightsPlus")` (new entitlement in `src/lib/plan.js`; true in `PRO_PLAN` and `DEV_PRO_PLAN`). No new tab:
the section sits on Patterns under "What you're learning". Pregnancy has no Patterns tab, so nothing changes there.

## Code

- `src/lib/affecting.js` (new, pure): `affectingModel({ entries, ids, labels, stage, stageName, todayIso, moodLog,
  bodyLog, meds, medLog, pcosOn })` → `{ items, shown, checked, tested, thin, needs }`; `reportPatterns(model)` for the PDF;
  `visitAsks(...)` is in `detailedReport.js` (`starterQuestions`).
- `src/components/patterns/AffectingCard.jsx` (new): the section, locked and Pro.
- `src/lib/detailedReport.js`: "Patterns worth discussing" section + rule-based questions.
- No new record key. Nothing is stored: everything is computed on render, like the free cards.

## Inputs it reads, and never reads

Reads: a check-in's date, symptom severities (`sym`), its "Last night" answer (`sleepQ`, through `nightOf`), `period` and
`flow`; Mind's mood face and energy (`moodLog`); sleep hours and movement minutes from the fast log (`bodyLog`); PCOS
chips (only with the PCOS module on); What I'm trying names and their daily taken / not taken ticks (`meds`, `medLog`).
Never reads: day notes, journal, fertility signs (`cm`, `opk`, `bbt`), discharge or odour, weight, meal photos, device or
glucose-app readings, registration answers. A unit test changes every one of these and checks the output is identical.

## Rules and thresholds (`AFFECT_RULES`, unit-tested)

Every statement is a count ("in 5 of your last 6 cycles", "6 of 9 days, against 5 of 41"), never a p-value, a percentage
score, a grade or a verdict.

1. **Cycle-timed patterns** (My Cycle, Trying to conceive, Perimenopause; never Menopause). For each of her last 6 logged
   period starts (`cycleStarts`, every start counts, including cycles left out of predictions), two 3-day windows: the 3
   days before the start and the first 3 days of the period. A window counts for a cycle when she logged at least 2 of
   its 3 days; it is a hit when the symptom was logged as moderate or strong (level 2 or more) on one of them. Her other time in the same cycles
   is cut into 3-day stretches (each with 2 logged days or more) for the comparison.
   Named when: at least **4 cycles** counted, the symptom came in at least **3** of them and in at least **60%**, the
   window's share is at least **0.3 above** the other stretches' share, and it passes the chance guard (below).
   Wording: "Headaches (moderate or strong) came in the 3 days before your period in 5 of your last 6 cycles." Lines:
   "At other times in those cycles, they came in 4 of 31 three-day stretches." "Seen before the periods that started
   Jun 4, Jul 2, …; not before the ones that started Oct 22." Symptoms tested: her 5 most often logged as moderate or
   strong in those cycles (`cycleSyms`). Counting only moderate-or-strong days keeps an everyday mild symptom from
   reading as a pattern.
2. **Next-day links** over the last **90 days** (day pairs; the outcome is the day after the exposure, or the day a
   night's answer is recorded on):
   - nights under 6 hours (fast-log sleep hours) → her top 3 symptoms that day (never Sleep disruption itself);
   - a rough night → a low mood face (1–2 of 5) and low energy on the Mind check-in that day;
   - 20+ minutes of movement → her top 3 symptoms the next day (either direction);
   - Perimenopause / Menopause: hot flashes or night sweats moderate or strong → a rough night recorded the next day;
   - What I'm trying: days marked taken against days marked not taken → her top 2 symptoms that day (either direction);
   - PCOS module on: the module's own pattern questions (`MODULES.pcos.patternQuestions`, `questionSides`) over 90 days.
   Named when: at least **8 days on each side**, at least **5** days with the outcome in all, at least **1.5×** as often
   and **0.2 apart** (stricter than the free tab's 5 / 4 / 1.3× / 0.2), the same direction in **both halves** of the 90
   days (consistency), and it passes the chance guard.
   Wording: "Days after a night under 6 hours lined up with more headaches: 6 of 9 days, against 5 of 41 after longer
   nights."
3. **What's changed lately**: her last 3 complete cycles against the 3 before (needs 7 logged starts).
   - Per symptom (top 4): days logged against logged days in each group, needs **20 logged days** in each, a gap of
     **0.15** and **1.5×**, plus the chance guard. "Headaches showed up on 12 of 70 logged days in your last 3 cycles,
     against 4 of 66 in the 3 before."
   - Heavy flow: heavy or flooding days in each group (an observation, no chance test).
   - Cycle lengths: named when the medians differ by **5 days or more**; in Perimenopause the spread of each group is
     named and, at 7 days or more in the last 3, the STRAW line (spec §6.2) is added. Observations, not associations.
4. **The chance guard (multiple comparisons).** Every comparison that had enough data counts toward `tested` (a
   direction-free one, such as movement or What I'm trying, counts twice). Each candidate's count is checked against
   her own rate on the other side with a one-sided binomial tail, and must come out under **0.05 ÷ tested** (a
   Bonferroni split). So the more things are checked, the stronger each result must be to be named. This number is never
   shown; the screen says "With N things checked, each one needs a stronger result before it is named, so chance alone
   is unlikely to put one here."
5. **Thin data.** Under the minimums the section says "Not enough information yet." and names what it needs ("4 logged
   cycles, or 8 days on each side of a comparison").
6. **Ranking.** By strength (the gap between the two sides) times consistency (share of cycles, or both halves); the top
   **4** show, "Show all (N)" the rest. Observations from "What's changed lately" rank after associations unless a
   safety line applies.

## Wording rules (plan §7 tone)

"Lined up with", "came in", "showed up": associations in her own log, never causes, verdicts, grades or advice. No
"safe days", no fertile-window claims, no named cycle phase (windows are counted from logged period starts). The section
carries "These are associations in your own log, not a diagnosis." and the not-medical-advice line. A unit test scans
every sentence for causal or grading words (cause, because, trigger, due to, leads to, makes you, safe day, score,
grade, significant, p-value).

Safety lines where a pattern touches a red flag (reused where the app already has the wording):
- cramps moderate or strong in a pattern: the existing endometriosis line (patterns.js topCard);
- flooding logged in "What's changed lately": the existing flooding line (BodySignals.jsx);
- low mood in a pattern: "If low moods last two weeks or more, talk to a clinician. If you are thinking about harming
  yourself, call or text 988 (US) or your local crisis line." (second sentence reused from askLibrary.js URGENT);
- heart flutters in a pattern: "Heart flutters with chest pain, fainting or trouble breathing need care right away: call
  your local emergency number (911 in the US)." (POTS safety wording, shortened).

## The detailed report

- **"Patterns worth discussing"** (new section, after Medicines and supplements): the same model as the Patterns tab
  (`affectingModel`, same inputs, same `today`), up to 5 items in report voice ("Headaches (moderate or strong) came in the 3
  days before her period in 5 of her last 6 cycles."), each with its count lines, then "These are associations in her own log, not a
  diagnosis." and how they were found. Thin data: "Not enough information yet for patterns worth discussing."
- **"Questions to ask"** (rule-based starters, each a question, never advice; at most 6, the last always the follow-up
  question). Reused wording first:
  - cramps moderate or strong on 6+ days in the period → "…Could it be endometriosis, and how would we check?" (askLibrary);
  - heavy flow or flooding on 3+ days (or any flooding) → "…Could we check a blood count and iron, and which treatment
    options fit my situation?" (askLibrary);
  - Perimenopause, cycle spread 7+ days → "My cycles have ranged from X to Y days. Could I be in perimenopause, and what
    does that mean for me?" (Report screen script);
  - Perimenopause, hot flashes on 8+ days → "Am I a candidate for hormone therapy? If not, what non-hormonal options would
    you consider?" (Report screen script);
  - 8+ rough nights → "I marked N rough nights in this period. Could I be referred for CBT-I?" (askLibrary; with night
    sweats logged on 3+ days: "…, and are my night sweats part of why I'm not sleeping?");
  - the strongest pattern worth discussing whose topic no earlier question already asks about (cramps via endometriosis, heavy flow via iron, sleep via CBT-I, hot flashes via hormone therapy, cycle spread via perimenopause; lib/detailedReport.js patternTopics), else none → "In my log, {pattern in first person}. What could be behind that?";
  - then the existing starters (top symptom, PCOS long cycles, what she's taking), then the follow-up.
- The free one-page Appointment PDF is unchanged.

## Clinician review needed before launch

New clinical wording, to be reviewed by a clinician (also listed in docs/CLINICIAN-REVIEW.md):
1. "If low moods last two weeks or more, talk to a clinician." (low-mood safety line)
2. "Heart flutters with chest pain, fainting or trouble breathing need care right away: call your local emergency number (911 in the US)."
3. "I logged cramps as moderate or strong on N days in this period. Could it be endometriosis, and how would we check?" (count lead-in is new; tail reused)
4. "I logged heavy flow or flooding on N days in this period. Could we check a blood count and iron, and which treatment options fit my situation?" (lead-in new)
5. "I marked N rough nights in this period. Could I be referred for CBT-I?" (and the night-sweats variant)
6. "In my log, … What could be behind that?" (pattern-to-question template)
7. The thresholds themselves: 3-day windows before and at the period start; nights under 6 hours; 20+ minutes of movement; hot flashes or night sweats → next night; the 7-day STRAW spread line reused in "What's changed lately".
8. The "These are associations in your own log, not a diagnosis." framing and the "Patterns worth discussing" section as a whole.

## Copy changed

- Pro sheet: new line `PRO_INSIGHTS` ("What's affecting me"); `PRO_REPORT` mentions patterns worth discussing;
  `FREE_KEEPS` says "every pattern card in What you're learning" instead of "every pattern Solia Health finds" (literally true now).
- Website "What Pro adds": adds "What's affecting me: deeper patterns from your log" (only what is built).
- docs/MONETIZATION.md §1g.

## Checks

lint, unit tests (thresholds, per-cycle counting, the chance guard, thin data, causal-word scan, never reads notes or
fertility signs), backend tests, build stamp, claims check, Playwright: new `e2e/insights.spec.mjs` and
`e2e/insights-axe.spec.mjs` (Aura, Soft, Mono; light and dark), plus the existing patterns, report and plans specs.
