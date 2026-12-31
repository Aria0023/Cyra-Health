# Clinician review register

Every sentence in Solia Health that states something about a condition, a practice, an exercise or a marker is listed here
with where it appears and the named source it rests on. Nothing in this file is shown to users. A sentence ships to a
public release only after a clinician has signed it off here (name, role, date). Until then its status reads
"Awaiting clinician sign-off". Framing rules for every entry: an association or what a guideline describes, never a
diagnosis, never treatment advice; near insights, "Associations to raise with your clinician, not a diagnosis or
medical advice." (`MODULE_FRAMING`, src/lib/modules.js). Practices and movement plans also carry "wellbeing support,
not treatment" (R5 adds them here with docs/EVIDENCE.md).

The POTS add-on's safety, result, pattern, movement and Ask copy has its own sign-off item (Q1) recorded in
docs/PRIVACY-AUDIT.md; it is not repeated here.

## Sources cited

- **teede2023** — Recommendations from the 2023 International Evidence-based Guideline for the Assessment and
  Management of Polycystic Ovary Syndrome. Teede HJ, Tay CT, Laven JJE, et al., International PCOS Network (Monash
  University with ESHRE, ASRM and partner societies); published together in Fertility and Sterility, Human
  Reproduction, the Journal of Clinical Endocrinology & Metabolism and the European Journal of Endocrinology. 2023.
- **rotterdam2004** — Revised 2003 consensus on diagnostic criteria and long-term health risks related to polycystic
  ovary syndrome. The Rotterdam ESHRE/ASRM-Sponsored PCOS Consensus Workshop Group. Fertility and Sterility
  81(1):19–25; Human Reproduction 19(1):41–47. 2004 (criteria agreed 2003).
- **nicecks** — Polycystic ovary syndrome, NICE Clinical Knowledge Summaries (cks.nice.org.uk). Listed in the module's
  evidence for the reviewer's cross-check; no sentence cites it alone yet. Its revision date (recorded as 2023) is to
  be confirmed at review.

## PCOS module (calm R1; src/lib/modules.js `MODULES.pcos`)

Data only in R1: no screen shows these yet (R2 onboarding, R4 Body, R5/R6 Ask and patterns, R7 You surface them).
The unit test `modules.test.mjs` fails if a medical sentence in the module is missing from this file or has no source.

### pcos.cycle.expected
- Where: Body → Cycles, PCOS cycle wording (R4)
- Text: Long or missed cycles are common with PCOS — part of your pattern, not a mistake. (Solia C, 2026-11-01: reworded from "Long or missed cycles are common with PCOS. Solia Health shows them as part of your pattern, not as mistakes." — same claim, shorter; on Body → Cycles it is now the one visible line under the count, and the guideline definition moved behind "What counts as long".)
- Sources: Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome (2023); Revised 2003 consensus on diagnostic criteria and long-term health risks related to polycystic ovary syndrome (2004)
- Status: Awaiting clinician sign-off

### pcos.cycle.definition
- Where: Body → Cycles, PCOS cycle wording (R4)
- Text: For adults, the international PCOS guideline describes cycles shorter than 21 days or longer than 35 days, or fewer than eight a year, as irregular.
- Sources: Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome (2023)
- Status: Awaiting clinician sign-off

### pcos.signal.acan
- Where: Body → PCOS signals logger (R4)
- Text: Darker, velvety patches of skin, often on the neck or in the armpits, are listed among signs linked with insulin resistance. Worth raising with your clinician if you notice them.
- Sources: Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome (2023)
- Status: Awaiting clinician sign-off

### pcos.ask.pcos-long-cycles
- Where: Ask library: "Why are my cycles so long?" (R5/R6)
- Text: Irregular or long cycles are one of the features the 2023 international PCOS guideline describes. For adults it calls cycles under 21 or over 35 days, or fewer than eight a year, irregular. Solia Health counts cycles longer than 35 days so you can show your clinician the pattern.
- Sources: Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome (2023)
- Status: Awaiting clinician sign-off

### pcos.ask.pcos-diagnosis
- Where: Ask library: "How is PCOS diagnosed?" (R5/R6)
- Text: Clinicians use the Rotterdam criteria as refined by the 2023 guideline: two of irregular cycles, signs of higher androgens (such as excess hair growth or acne, or a blood test) and ovary findings on ultrasound or an AMH blood test in adults, once other causes are ruled out. Solia Health does not diagnose PCOS.
- Sources: Revised 2003 consensus on diagnostic criteria and long-term health risks related to polycystic ovary syndrome (2004); Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome (2023)
- Status: Awaiting clinician sign-off

### pcos.ask.pcos-labs
- Where: Ask library: "Which numbers from my blood tests can I add?" (R5/R6)
- Text: The guideline recommends that blood sugar is checked (for example fasting glucose or HbA1c) when PCOS is diagnosed and every one to three years after. You can type values from your own results with their unit and date. Solia Health keeps them on this device and does not interpret them.
- Sources: Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome (2023)
- Status: Awaiting clinician sign-off

### pcos.ask.pcos-skin
- Where: Ask library: "What is skin darkening on the neck?" (R5/R6)
- Text: Darker, velvety skin, often on the neck or in the armpits, is called acanthosis nigricans. The guideline lists it among signs linked with insulin resistance. It is worth mentioning to your clinician.
- Sources: Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome (2023)
- Status: Awaiting clinician sign-off

### pcos.ask.pcos-mood
- Where: Ask library: "Can PCOS affect my mood?" (R5/R6)
- Text: The guideline notes that depression and anxiety are more common with PCOS and recommends that clinicians ask about them. Logging mood next to sleep and cycles can help that conversation.
- Sources: Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome (2023)
- Status: Awaiting clinician sign-off


### pcos.wording (non-medical, for the reviewer's context)
- The module describes itself as: "Adds PCOS symptoms, insulin-resistance signals, PCOS-aware cycle wording, pattern
  questions and a Report section. It does not diagnose PCOS."
- Pattern questions (sleep vs fatigue, high-sugar days vs cravings/energy, movement vs mood, cycle length over time)
  are reported as associations in her own log, with `MODULE_FRAMING`.
- Lab values (fasting glucose in mg/dL or mmol/L, HbA1c in % or mmol/mol) are stored as she types them, with the test
  date; Solia Health never interprets them.
- Reviewer questions: (1) is "Long or missed cycles are common with PCOS" acceptable lay wording for the guideline's
  irregular-cycle feature; (2) should the high-sugar day marker carry any caution about food anxiety or disordered
  eating; (3) confirm the NICE CKS revision date.
- Status: Awaiting clinician sign-off

## Home: Today's small step (calm R3; src/lib/home.js `STEPS`)

One optional, rule-based suggestion on Home, with a "Why" line. Only the steps that say what a practice or signal does
are listed (the others are logging prompts). `home.test.mjs` fails if a sourced step's Why line is missing here.

### home.step.breathe
- Where: Home → Today's small step, after a rough night is logged today
- Text: After a rough night, slow breathing (around six breaths a minute) is linked with feeling calmer in small studies. Wellbeing support, not treatment.
- Sources: How Breath-Control Can Change Your Life: A Systematic Review on Psycho-Physiological Correlates of Slow Breathing (Zaccaro A, Piarulli A, Laurino M, et al. Frontiers in Human Neuroscience 12:353, 2018); also in docs/EVIDENCE.md
- Reviewer question: is "in for about 4, out for about 6, for three minutes" acceptable as a generic instruction (no breath holds)?
- Status: Awaiting clinician sign-off

### home.step.pcos
- Where: Home → Today's small step, PCOS module on and no PCOS symptom logged today
- Text: Energy crashes after meals and cravings are among the signals the PCOS module keeps next to your cycles, to show your clinician. Associations, not a diagnosis.
- Sources: Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome (2023)
- Status: Awaiting clinician sign-off

### home.insight.pcos-cycle-length
- Where: Home → Today's insight (PCOS module on, two or more counted cycles)
- Text: In your log, {n} of your last {m} cycles ran over 35 days. / In your log, none of your last {m} cycles ran over 35 days. (Shown with MODULE_FRAMING under the insight.)
- Sources: the 35-day threshold of the 2023 international PCOS guideline (see pcos.cycle.definition)
- Status: Awaiting clinician sign-off

## Body: the fast log and PCOS surfaces (calm R4; src/lib/bodylog.js, components/BodySheets.jsx, screens/CyclesScreen.jsx)

No new medical claim was written in R4; registered PCOS sentences are now shown in new places, and the loggers add
labels only. Listed so the reviewer sees each placement.

### body.pcos.sheet
- Where: Body → Logs → PCOS signals (sheet), PCOS module on
- Shows: chips "Energy crash after meals", "Cravings", "Skin darkening (neck, armpits)" under "Insulin-resistance
  signals"; "Hair loss", "Excess hair growth", "Pelvic pain" under "PCOS symptoms"; "High-sugar day" under "Day marker";
  the acanthosis line (pcos.signals.acan, sourced teede2023) behind "About skin darkening"; MODULE_FRAMING at the foot.
- Lab entry: fasting glucose (mg/dL or mmol/L), HbA1c (% or mmol/mol), waist (cm or in), each dated. A typo guard
  rejects values outside 20–600 mg/dL, 1–33 mmol/L, 3–20 %, 9–195 mmol/mol, 40–200 cm, 16–80 in ("That looks outside
  … Check the number?"). These are not clinical ranges and nothing is interpreted.
- Reviewer questions: (1) is grouping these chips as "Insulin-resistance signals" acceptable lay wording; (2) are the
  typo-guard bounds wide enough for real results; (3) the unit conversion shown when she switches units uses
  mg/dL = mmol/L × 18 and IFCC mmol/mol = (% − 2.15) × 10.929 — acceptable?
- Status: Awaiting clinician sign-off

### body.cycles.pcos-long
- Where: Body → Cycles, PCOS module on
- Text: "{n} of your {m} finished cycles on record." under "Cycles longer than 35 days", with pcos.cycle.expected and,
  behind "What counts as a long cycle", pcos.cycle.definition (sourced teede2023) and MODULE_FRAMING.
- Status: Awaiting clinician sign-off

### body.weight
- Where: Body → Logs → Weight (only after she turns it on with "Add weight to your log (optional)")
- Text: pcos.weight.note. Weight is never on Home and never charted.
- Reviewer question: should the weight logger carry any wording for people with a history of disordered eating (see
  also the high-sugar marker question above)?
- Status: Awaiting clinician sign-off

## Mind: practices library (calm R5; src/lib/mind.js `PRACTICES`, screens/PracticesScreen.jsx, components/mind/PracticeSheet.jsx)

Short guided practices grouped by need (Feel calmer, Ease worry, Clear brain fog, Lift low energy, Wind down & rest).
Each carries its evidence line, named sources and "Wellbeing support, not treatment." or "Comfort, not treatment.".
`mind.test.mjs` fails if a practice's evidence text is missing here or in docs/EVIDENCE.md, if a non-comfort practice
has no source, or if the data uses diagnosis, cure, treat-claims, streak or score words. The check-in's suggestion
lines ("You said your head feels foggy." …) only repeat what she tapped and are not listed.

### mind.practices.footer
- Where: Mind → Practices, end of the page
- Text: Practices are wellbeing support, not treatment. If low mood or worry is staying with you, or you feel unsafe, talk to your doctor, or call your local emergency number.
- Reviewer question: should a named crisis line be shown per locale (no network call; a static list)?
- Status: Awaiting clinician sign-off

### mind.practice.slow
- Where: Mind → Practices and the practice sheet; can be suggested as "Your next practice" on Mind → Today
- Text (evidence): Breathing at around six breaths a minute is linked with a calmer body (higher heart-rate variability) and calmer mood in healthy adults; trials of breathwork show small-to-medium drops in stress. Most studies are small. Wellbeing support, not treatment.
- Text (instructions): In for 4, out for 6: about six breaths a minute. Paced for 3 minutes.
- Sources: How Breath-Control Can Change Your Life: A Systematic Review on Psycho-Physiological Correlates of Slow Breathing (Zaccaro A, Piarulli A, Laurino M, et al. Frontiers in Human Neuroscience 12:353, 2018); Effect of breathwork on stress and mental health: a meta-analysis of randomised-controlled trials (Fincham GW, Strauss C, Montero-Marin J, Cavanagh K. Scientific Reports 13:432, 2023); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### mind.practice.box
- Where: Mind → Practices and the practice sheet
- Text (evidence): In a one-month randomised trial with healthy adults, five minutes a day of structured breathing, box breathing among them, lifted mood; practices with a long, slow out-breath did best. Wellbeing support, not treatment.
- Text (instructions): In 4, hold 4, out 4, hold 4. Paced for 3 minutes.
- Text (caution): If holding your breath feels uncomfortable, skip the holds and just breathe slowly.
- Sources: Brief structured respiration practices enhance mood and reduce physiological arousal (Balban MY, Neri E, Kogon MM, et al. Cell Reports Medicine 4(1):100895, 2023); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### mind.practice.ground
- Where: Mind → Practices and the practice sheet; can be suggested as "Your next practice" on Mind → Today
- Text (evidence): A widely used way to bring attention back to the present. We found no controlled trials of this exact exercise, so it is offered as a comfort. Comfort, not treatment.
- Text (instructions): Look around. Name five things you can see. / Notice four things you can feel: your feet, your clothes, the chair. / Listen for three things you can hear. / Find two things you can smell, or two scents you like. / Notice one thing you can taste, or take a sip of water. / Take one slow breath out. You're here.
- Sources: none (comfort, not treatment); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### mind.practice.reframe
- Where: Mind → Practices and the practice sheet; can be suggested as "Your next practice" on Mind → Today
- Text (evidence): Noticing and re-weighing thoughts is a core skill of cognitive behavioural therapy (CBT). NICE recommends guided self-help based on CBT as a first option for less severe depression. This short exercise is one piece of that, not a full course. Wellbeing support, not treatment.
- Text (instructions): Name the thought that keeps coming back, in a few words. / What makes it feel true? What doesn't quite fit? / What would you say to a friend who had this thought? / Try a more balanced version of it. It doesn't need to be positive, just fair. / Notice how strongly you believe the first thought now.
- Sources: Depression in adults: treatment and management (NG222) (National Institute for Health and Care Excellence (NICE) guideline, 2022); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### mind.practice.pause
- Where: Mind → Practices and the practice sheet; can be suggested as "Your next practice" on Mind → Today
- Text (evidence): Reviews of brief mindfulness training find a small easing of stress, worry and low mood compared with control activities; the effect is modest and some studies may be unpublished. Wellbeing support, not treatment.
- Text (instructions): Sit comfortably. Notice what's on your mind right now, without changing it. / Bring your attention to your breathing. Follow a few breaths in and out. / Widen your attention to your whole body, then to the sounds around you.
- Sources: Brief mindfulness training for negative affectivity: a systematic review and meta-analysis (Schumer MC, Lindsay EK, Creswell JD. Journal of Consulting and Clinical Psychology 86(7), 2018); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### mind.practice.step
- Where: Mind → Practices and the practice sheet; can be suggested as "Your next practice" on Mind → Today
- Text (evidence): Behavioural activation, scheduling small rewarding or meaningful activities, reduced symptoms of depression in randomised trials; many trials were of modest quality. Here it is one small step, not a programme. Wellbeing support, not treatment.
- Text (instructions): Think of one small thing you've been putting off or would enjoy: a text, a tidy shelf, stepping outside. / Make it smaller still, something you could do in the next few minutes. / Do it now. Take your time. / Notice how you feel afterwards, even if it's only a little different.
- Sources: Behavioural activation for depression; an update of meta-analysis of effectiveness and sub group analysis (Ekers D, Webster L, Van Straten A, et al. PLoS One 9(6):e100100, 2014); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### mind.practice.move
- Where: Mind → Practices and the practice sheet; can be suggested as "Your next practice" on Mind → Today
- Text (evidence): A single bout of exercise raised feelings of energy in most trials, and short bouts of exercise give a small, short-lived boost to attention and thinking. Effects are small. Wellbeing support, not treatment.
- Text (instructions): Stand up, or stay seated if standing makes you dizzy. Roll your shoulders back five times. / March on the spot or walk around the room at an easy pace. / Reach your arms up, then gently to each side. / Keep walking or marching, a little brisker if it feels good. / Slow down. Notice your breathing and how your head feels.
- Text (caution): Keep it gentle. Sit down and stop if you feel dizzy, short of breath or unwell.
- Sources: The effect of a single bout of exercise on energy and fatigue states: a systematic review and meta-analysis (Loy BD, O'Connor PJ, Dishman RK. Fatigue: Biomedicine, Health & Behavior 1(4):223–242, 2013); The effects of acute exercise on cognitive performance: a meta-analysis (Chang YK, Labban JD, Gapin JI, Etnier JL. Brain Research 1453:87–101, 2012); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### mind.practice.gratitude
- Where: Mind → Practices and the practice sheet
- Text (evidence): Reviews find gratitude exercises give a small lift to wellbeing at most, and little change in low mood or anxiety compared with other activities. Offered as a comfort. Comfort, not treatment.
- Text (instructions): Think of one thing that went well today or recently, however small. / A second thing. What made it good? / A third. Who or what helped it happen? / Stay with the feeling for a moment.
- Sources: Thankful for the little things: a meta-analysis of gratitude interventions (Davis DE, Choe E, Meyers J, et al. Journal of Counseling Psychology 63(1):20–31, 2016); Gratitude Interventions: Effective Self-help? A Meta-analysis of the Impact on Symptoms of Depression and Anxiety (Cregg DR, Cheavens JS. Journal of Happiness Studies 22(1), doi 10.1007/s10902-020-00236-6, 2021); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### mind.practice.pmr
- Where: Mind → Practices and the practice sheet
- Text (evidence): Progressive muscle relaxation reduced stress, anxiety and low mood in adults across many studies, often alongside other approaches; study quality varies. Wellbeing support, not treatment.
- Text (instructions): Make fists and squeeze for five seconds. Let go and feel the difference. / Lift your shoulders to your ears, hold, then let them drop. / Scrunch your face gently, hold, then soften your jaw and forehead. / Press your feet into the floor and tense your legs, hold, then release. / Tense your belly and back gently, hold, then let go. / Now let your whole body be heavy. Breathe out slowly a few times.
- Text (caution): Skip any area that hurts, and tense gently.
- Sources: Efficacy of Progressive Muscle Relaxation in Adults for Stress, Anxiety, and Depression: A Systematic Review (Muhammad Khir S, et al. Psychology Research and Behavior Management 17:345–365, 2024); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### mind.practice.scan
- Where: Mind → Practices and the practice sheet
- Text (evidence): The body scan is one of the brief mindfulness practices; reviews of brief mindfulness training find a small easing of stress and low mood, a modest effect. Wellbeing support, not treatment.
- Text (instructions): Lie or sit comfortably. Let your breathing settle on its own. / Notice your feet and legs: warmth, weight, tingling, or nothing at all. / Move up to your hips, belly and back. Let them soften if they want to. / Notice your hands, arms and shoulders. / Notice your neck, jaw, face and head. / Feel your whole body breathing for a few breaths.
- Sources: Brief mindfulness training for negative affectivity: a systematic review and meta-analysis (Schumer MC, Lindsay EK, Creswell JD. Journal of Consulting and Clinical Psychology 86(7), 2018); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### mind.practice.winddown
- Where: Mind → Practices and the practice sheet; can be suggested as "Your next practice" on Mind → Today
- Text (evidence): Stimulus control is one of the parts of cognitive behavioural therapy for insomnia (CBT-I); the American Academy of Sleep Medicine suggests it for adults with chronic insomnia. The full multi-part CBT-I is recommended most strongly. Wellbeing support, not treatment.
- Text (instructions): Tonight, go to bed only when you feel sleepy, not just tired. / Keep the bed for sleep and intimacy: no scrolling, work or worrying there. / If you can't sleep after about 20 minutes, get up and do something quiet in dim light. Go back when sleepy. / Get up at the same time tomorrow, however the night went. / Settle with a few slow breaths: in for 4, out for 6.
- Sources: Behavioral and psychological treatments for chronic insomnia disorder in adults: an American Academy of Sleep Medicine clinical practice guideline (Edinger JD, Arnedt JT, Bertisch SM, et al. Journal of Clinical Sleep Medicine 17(2):255–262, 2021); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

## Patterns: weekly review experiments and pattern wording (calm R6; src/lib/experiments.js, src/lib/patterns.js)
The experiments' "why" lines below are medical-adjacent sentences. Pattern cards only repeat counts from her log as
associations ("Rough nights lined up with more headaches in your log.") with the line "Associations to raise with your
clinician, not a diagnosis or medical advice."; their advice text is the L8 copy, moved unchanged into the detail sheet.

### patterns.experiment.walk-lunch
- Where: Patterns → Weekly review (one optional experiment) and Home → small-step card while it runs
- Text: Try a 10-minute walk after lunch on 3 days this week. In small trials, light walking after a meal lowered the rise in blood sugar that follows it. Whether it changes energy dips or cravings for you is what your own log can show. Wellbeing support, not treatment.
- Sources: The Acute Effects of Interrupting Prolonged Sitting Time in Adults with Standing and Light-Intensity Walking on Biomarkers of Cardiometabolic Health in Adults: A Systematic Review and Meta-analysis (Buffey AJ, Herring MP, Langley CK, Donnelly AE, Carson BP. Sports Medicine 52(8):1765–1787, 2022); Advice to walk after meals is more effective for lowering postprandial glycaemia in type 2 diabetes mellitus than advice that does not specify timing: a randomised crossover study (Reynolds AN, Mann JI, Williams S, Venn BJ. Diabetologia 59(12):2572–2578, 2016); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### patterns.experiment.winddown
- Where: Patterns → Weekly review (one optional experiment) and Home → small-step card while it runs
- Text: Try the wind-down practice on 4 nights this week. Stimulus control (keeping bed for sleep) is one part of cognitive behavioural therapy for insomnia, which sleep medicine guidelines suggest for adults with ongoing insomnia. Wellbeing support, not treatment.
- Sources: Behavioral and psychological treatments for chronic insomnia disorder in adults: an American Academy of Sleep Medicine clinical practice guideline (Edinger JD, Arnedt JT, Bertisch SM, et al. Journal of Clinical Sleep Medicine 17(2):255–262, 2021); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### patterns.experiment.breathe
- Where: Patterns → Weekly review (one optional experiment) and Home → small-step card while it runs
- Text: Try three minutes of slow breathing on 4 days this week. Breathing at around six breaths a minute is linked with feeling calmer, and trials of breathwork show small drops in stress. Most studies are small. Wellbeing support, not treatment.
- Sources: How Breath-Control Can Change Your Life: A Systematic Review on Psycho-Physiological Correlates of Slow Breathing (Zaccaro A, Piarulli A, Laurino M, et al. Frontiers in Human Neuroscience 12:353, 2018); Effect of breathwork on stress and mental health: a meta-analysis of randomised-controlled trials (Fincham GW, Strauss C, Montero-Marin J, Cavanagh K. Scientific Reports 13:432, 2023); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### patterns.experiment.move
- Where: Patterns → Weekly review (one optional experiment) and Home → small-step card while it runs
- Text: Try 10 to 20 minutes of movement you enjoy on 3 days this week. A single bout of exercise raised feelings of energy in most trials, with small, short-lived effects. Wellbeing support, not treatment.
- Sources: The effect of a single bout of exercise on energy and fatigue states: a systematic review and meta-analysis (Loy BD, O'Connor PJ, Dishman RK. Fatigue: Biomedicine, Health & Behavior 1(4):223–242, 2013); also in docs/EVIDENCE.md
- Status: Awaiting clinician sign-off

### patterns.marker.spread
- Where: Patterns → What you're learning (perimenopause), detail sheet
- Text: A spread of 7 days or more between cycles is the clinical marker of the menopause transition (STRAW staging). (moved from the L5 Patterns card, unchanged in substance)
- Status: Awaiting clinician sign-off

## You: module descriptions
### you.module.pcos
- Where: You → Modules → PCOS, "What it adds"
- Text: Adds a PCOS signals log, a count of cycles longer than 35 days and pattern questions about sleep, cravings, movement and cycle length. It does not diagnose PCOS.
- Sources: describes what the module's data does (lib/modules.js MODULES.pcos, whose sentences are registered above); no new clinical claim. The 35-day line is the module's own "cycles longer than 35 days" definition.
- Status: Awaiting clinician sign-off

### you.module.pots
- Where: You → Modules → POTS, "What it adds"
- Text: Adds a guided standing test, drinks and salt, symptoms, medicines, an exercise plan and a clinician report, opened from Home.
- Sources: describes the POTS page's tools (components/pots/PotsAddon.jsx's existing sentence, reworded); no clinical claim.
- Status: Awaiting clinician sign-off

### you.module.fert
- Where: You → Modules → Track fertility signs, "What it adds"
- Text: Adds cervical mucus, ovulation tests and basal temperature to your log, marked on your Calendar.
- Sources: describes the fertility-signs group (lib/fertility.js FERT_COPY.settingCycle, shortened); no clinical claim.
- Status: Awaiting clinician sign-off

## Solia Health's AI write-up and chat (calm R8)
### ai.system.frame
- Where: backend/src/modules/ai/tasks.js AI_FRAME (the system prompt for the weekly write-up and the chat)
- Text: describes associations in her own data she could raise with her clinician; never diagnose, never name or adjust a treatment, medicine, supplement or dose, never tell her to start or stop anything; never interpret a lab value (normal, high, low, worrying); never grade, score or rate her; say plainly when there is too little data; plain warm language; for an emergency or red-flag question, no discussion of the data, the emergency line instead.
- Sources: the existing Ask GUARDRAILS and red-flag list (askLibrary.js / tasks.js RED_FLAGS); no new clinical claim.
- Status: Awaiting clinician sign-off

### ai.emergency
- Where: chat, a red-flag question (on the device: AI_COPY.urgentLocal; on the server: EMERGENCY_ANSWER)
- Text: What you're describing needs care now, not an app. Please call your local emergency number (911 in the US) or go to urgent care. If you are thinking about harming yourself, call or text 988 (US) or your local crisis line. (The device version ends "Nothing was sent."; the server's "You are not overreacting by asking.")
- Sources: the same routing as Ask's existing urgent answer (askLibrary.js URGENT).
- Status: Awaiting clinician sign-off

### ai.notadvice
- Where: Patterns → Solia Health's write-up, Mind → Journey → Chat about your log
- Text: Associations to raise with your clinician, not a diagnosis or medical advice. / Written by Solia Health's AI (Claude, made by Anthropic) from your summary.
- Sources: MODULE_FRAMING (R2), unchanged wording.
- Status: Awaiting clinician sign-off

## Meal notes (optional, PCOS-linked; 2026-10-30) — WITHDRAWN 2026-12-23

**Withdrawn 2026-12-23 (owner: "remove meal function from app").** None of the wording in this section is shown any more: there is no Meal notes switch, Meals sheet, "Energy after meals" card, meal page in the Visit report or meal line in the AI summary. Nothing here needs review. The one sentence that remains is the AI rule "Never give diet or food advice: do not call any food or meal good, bad, healthy or unhealthy, never mention calories, weight or weight loss, and never tell her what to eat." (backend AI_FRAME), now without its clause about meal-note counts.
No foods, calories, macros, photos or scores; no diet advice, no "good" or "bad" food, no weight. The existing PCOS
"high-sugar day" marker is unchanged. (2026-11-19: this holds while Meal photos is off, the default. With that Pro
switch on, a meal note can also hold food names and calorie ranges estimated from a photo: see "Meal photos" at the
end of this file. The two sentences below that said "No calories, no photos, no scores." are reworded there.)

### meals.setting — withdrawn 2026-12-23
- Where: You → Modules → Meal notes (under PCOS), the row's line and "What each one adds"
- Text: Note what kind of meal it was and how your energy felt after. No calories, no photos, no scores. / A Meals row in Body, a Meals logger in the + sheet and on Home, an "Energy after meals" pattern once there are enough notes, and an optional line in your appointment PDF. Kept on this device and in your backups, like the rest of your log. An AI summary, if you use one, holds counts only.
- Sources: describes the feature; no clinical claim.
- Status: Awaiting clinician sign-off

### meals.sheet — withdrawn 2026-12-23
- Where: Body → Meals sheet (#meals-sheet)
- Text: Chips "Breakfast · Lunch · Dinner · Snack"; "What it was mostly": Balanced · Mostly carbs or sweet · Protein-forward · Skipped · Ate late; "Energy after": Steady · Dipped · Crashed. Sub-line: "What kind of meal it was and how your energy felt after, {day}. Every tap saves; all of it is optional." Footer: "No calories, no photos, no scores. Kept on this device and in your backups, like the rest of your log."
- Sources: none needed (her own description of a meal); please check the kind labels read as neutral, not as a verdict.
- Status: Awaiting clinician sign-off

### meals.pattern — withdrawn 2026-12-23
- Where: Patterns → "What you're learning", card "Energy after meals" (lib/patterns.js mealCards), and its detail sheet
- Text: "In your log, energy dipped or crashed more often (/ less often) after meals that were mostly carbs or sweet than after your other meals." / "Meals that were mostly carbs or sweet and (fewer) energy dips are still showing up together in your log, without a clear gap yet." / "In your log, energy dipped or crashed about as often after meals that were mostly carbs or sweet as after your other meals." Question: "Does my energy dip more often after some kinds of meals?" Detail lines: the counts; "A pattern is named with at least 5 meal notes on each side and 4 dips or crashes in all. Skipped meals and notes without an energy answer are left out."; "This is what your own notes show, not a rule about food. Energy after a meal also follows sleep, stress, your cycle and more."; "The 2023 International PCOS Guideline recommends healthy eating without naming any one specific diet." Followed by the not-medical-advice line.
- Sources: teede2023 (Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome, 2023). Verified only through a PubMed-indexed summary of the 2023 guideline ("a healthy lifestyle should be at the focus of care … with no specific diet or physical exercise recommended"); the guideline's own text could not be opened from the build environment. Please confirm the wording against the guideline's lifestyle/dietary recommendations.
- Status: Awaiting clinician sign-off

### meals.report — withdrawn 2026-12-23
- Where: Report → Visit report, the "My meal notes, as counts" extra page (lib/bodylog.js mealReportLines; until 2026-12-22 the Appointment PDF's "Include meal notes" tick)
- Text: "N meal notes on N days (no foods, amounts or calories)." / "What meals were mostly: balanced on N days, mostly carbs or sweet on N days, …" / "Energy after meals: steady after N meals, dipped after N meals and crashed after N meals."
- Sources: counts of her own notes; no clinical claim.
- Status: Awaiting clinician sign-off

### meals.ai — withdrawn 2026-12-23
- Where: backend AI_FRAME (added rule) and "What Solia Health will send" line "Meal notes (counts only, no foods)"
- Text: Never give diet or food advice: do not call any food or meal good, bad, healthy or unhealthy, never mention calories, weight or weight loss, and never tell her what to eat; meal-note counts are only associations with how her energy felt.
- Sources: product rule (no diet advice); no clinical claim.
- Status: Awaiting clinician sign-off

## Readability pass (Solia C, 2026-11-01): medical sentences moved behind a tap or reworded

No medical claim was added. The sentences below keep their facts; they were shortened, or moved behind a disclosure so
a card shows one or two short lines. Every one still renders (in the page, inside the closed panel).

### pcos.cycle.expected (reworded)
- Where: Body → Cycles, PCOS card (the one visible line under the count); Patterns → cycle timeline → "About long cycles" (moved there from the timeline sentence); Home hero note on a long gap
- Before: Long or missed cycles are common with PCOS. Solia Health shows them as part of your pattern, not as mistakes.
- After: Long or missed cycles are common with PCOS — part of your pattern, not a mistake.
- Sources: teede2023, rotterdam2004 (unchanged)
- Status: Awaiting clinician sign-off

### pcos.cycle.definition (moved)
- Where: Body → Cycles, PCOS card → "What counts as long" (was "What counts as a long cycle"); the source and the not-a-diagnosis line → "Source"
- Text (unchanged): For adults, the international PCOS guideline describes cycles shorter than 21 days or longer than 35 days, or fewer than eight a year, as irregular.
- Status: Awaiting clinician sign-off

### report.meanings (split: first sentence visible, the rest behind "Why this matters")
- Where: Patterns → Report → "What this might mean" (src/screens/ReportScreen.jsx meanings)
- Visible / behind the tap:
  - "Periods that vary by a week or more are one of the clearest signs the menopause transition has started." / "That's not a diagnosis — but it's the exact thing doctors look at, and it usually means this is a years-long change worth planning for, not a random bad month."
  - "Hot flashes and night sweats this often are treatable — this is the single most fixable thing on your list." / "Most women are never offered treatment simply because it never gets discussed."
  - "Sleep that's disrupted this often is worth treating on its own, not just waiting out." / "Poor sleep tends to make every other symptom louder, so fixing it often improves several things at once."
  - "Pain this strong, this often, isn't something to just get through." / "Period pain that regularly stops you has causes that are diagnosable and treatable — it often goes unaddressed for years because people are told it's normal."
- The observations-not-a-diagnosis line under them is unchanged (now one small line).
- Status: Awaiting clinician sign-off (the wording itself predates this pass and was never registered here)

### trial.detail and What I'm trying (reworded)
- Where: Patterns → a "What I'm trying" card → its sheet (lib/patterns.js trialCards); Home → What I'm trying → "How comparing works"; Body → Meds sheet footnote
- Before: "Solia Health compares once there are 5 logged days on each side. It never suggests a dose or a change." / "Change one variable at a time for two weeks, then look … Solia Health never recommends doses or changes; those stay with you and your clinician."
- After: "Compared once there are 5 logged days on each side. Never a suggested dose or change." / "Try one change for two weeks and compare." + "How comparing works": "Your days are compared once there are 5 logged days on each side: the 2 weeks before you started and the 2 weeks from the start. Lighter days for you count, never a score." and "It never recommends doses or changes; those stay with you and your clinician." / Meds sheet: "Never a dose or a change from here; those stay with you and your clinician."
- Status: Awaiting clinician sign-off

### calendar.prediction and calendar.why (moved / reworded, no new claim)
- Where: Body → Calendar. The range and "Estimates — not contraception." stay on the card; what the estimate rests on (and "Cycles vary more in perimenopause, so the range is wider.") moved behind "How this is worked out". The no-prediction lines drop the app's name ("After menopause, periods aren't predicted. Any bleeding now is worth mentioning to your doctor — log it on the Today screen so it's in your record.").
- Status: Awaiting clinician sign-off

### meals.pattern detail line (reworded) — withdrawn 2026-12-23
- "Solia Health names a pattern with at least 5 meal notes on each side …" → "A pattern is named with at least 5 meal notes on each side …" (same rule; the meals.pattern entry above now quotes the new wording).

## Clinician summary (doctor report v2, 2026-11-02): page 1 of the appointment PDF
2026-12-22: the app no longer makes this file. The visit report replaced it and reuses the What I'm trying, lab values and sleep / movement / mood sentences below word for word; the auto-tracked cycle table was not carried over. See "The visit report".
Code: src/lib/clinicianSummary.js. No new medical claim and no suggested questions; these are the new sentences a clinician
reads, all descriptive counts. Please check that none reads as a diagnosis or a verdict on a treatment.

### summary.header
- "Solia Health · Clinician summary"; "Prepared by the patient from her own log. Not a diagnosis."; footer "Patient-reported data".
- Status: Awaiting clinician sign-off

### summary.cycles
- Boxes labelled "over 35 d" for cycles longer than 35 days (the same 35-day line as pcos.cycle.definition), "excluded" for
  cycles she left out of predictions; "Average N days, range a–b, over k cycles. m of n longer than 35 days. j left out of
  predictions by her (shown, not averaged)."; "Current cycle: day N".
- Status: Awaiting clinician sign-off

### summary.symptoms
- "mostly cycle days 20–28 (k of n)" when at least 40% and 3 of a symptom's days fall in one bucket (1–5, 6–12, 13–19,
  20–28, 29 on); otherwise "spread across the cycle". A count, not a phase claim (no "luteal", no "premenstrual").
- Status: Awaiting clinician sign-off

### summary.treatment
- "Cycle length: before 40 d avg (1 cycle); since 30 d avg (2 cycles). Bloating days: before 50 of 71 logged; since 18 of 71
  logged." or "Not enough days to compare."; footnote "Counts from her log before and since each start date: what changed in
  her log, not a judgement of the treatment." Equal windows (at most 90 days) either side; no statistics, no causal words.
- Status: Awaiting clinician sign-off

### summary.labs
- Values and units exactly as typed, newest first, with dates; a small line oldest to newest; "Values exactly as she typed
  them, newest first; the small line runs oldest to newest. Not interpreted; no reference ranges." No flags or ranges.
- Status: Awaiting clinician sign-off

### summary.ai
- Detailed pages only, when ticked: "Written by the AI from the counts she chose to send on <date>. Not a diagnosis; not
  reviewed by a clinician." followed by the stored write-up (already registered under "Cyra's AI write-up and chat").
- Status: Awaiting clinician sign-off


## Auto-tracked (passive tracking S2, 2026-11-09): the Home card, the cycle markers, the clinician table, two pattern cards
Code: src/lib/signals.js (the rules and every fixed sentence, `SIGNAL_COPY`), src/lib/autoTracked.js, src/components/AutoTrackedCard.jsx,
src/components/CycleList.jsx, src/lib/clinicianSummary.js, src/lib/patterns.js `wearCards`. Plan: docs/PASSIVE-TRACKING-PLAN.md §1.6, §2.1,
§2.2, §2.7, §7. Every sentence is worded as an observation from her own device's nightly readings; none says ovulation happened or
was confirmed (`FERT_BANNED` is unit-tested over `SIGNAL_COPY` and the markers) and contraception is named only as "Solia Health is
not a contraceptive." for Trying to conceive. Please check that nothing reads as a diagnosis, a fertility verdict or a score.

### auto.words (Home → "Today's auto-tracked")
- "Sleep · at your usual", "Temperature · lower than usual" / "higher than usual", "HRV · lower, usual for your luteal days",
  "a few more nights will show your usual", "no reading", "left out". Method: her own mean ± 1 standard deviation per cycle
  phase (period · follicular · ovulatory · luteal), each phase needing 7 of her nights, else all her nights; fewer than 7 in all
  gives the "few more nights" line. Notes: "Left out: much higher than your other nights" (a night more than 1.0 °C over the mean
  of her other nights, fever-like), "Skipped: fever or illness / alcohol / travel / other". Never a number, never a score.
- Details: "Each reading is compared with your own nights in the same cycle phase … A phase needs 7 of your nights before it
  speaks …", "A night more than 1 °C above your other nights is left out as fever-like …", "Looks right only notes that you saw
  this; it never adds a symptom or a day to your log.", and `SIGNAL_COPY.guidance`: "From your own nightly temperatures, read on
  this device. Guidance for a conversation with your clinician, not a diagnosis."
- Status: Awaiting clinician sign-off

### auto.rise (Body → Cycles markers; the Report preview; the PDF table; the Home "From your wearable" card)
- Per cycle: "Temperature rise seen · day 14" (+ " · luteal 14 days" when the next start is known), "No sustained rise seen this
  cycle", "Not enough nights". Rule (three-over-six): three consecutive valid nights each at least 0.2 °C above the mean of the six
  valid nights before them; nothing is said under 10 valid nights in the cycle or without six before a candidate; a positive LH
  test within 2 days makes the confidence "clear" (the table says "(LH)"), else "possible". Skipped and fever-like nights never count.
- Explanations: "A rise consistent with ovulation, from your own nightly temperatures: three nights in a row at least 0.2 °C above
  the six before. An observation, not a confirmation." / "N nights read, none held 0.2 °C above the six before for three nights in a
  row." / "Nights read: N. The rise test needs 10 valid nights in a cycle, with 6 before any candidate."
- Home (My Cycle, builds with wearables, replaces the earlier "Ovulated" card): "A temperature rise consistent with ovulation
  began on cycle day N (date): three nights in a row at least 0.2 °C above the six before, from your own nightly readings. An
  observation after the fact, the way basal-temperature charting works; it can't predict next month." TTC advice: "If you're trying
  to conceive, the days most often fertile were the ~5 before and the day of that rise." Without a rise: "No sustained temperature
  rise yet this cycle — which fits: based on your usual N-day cycle, a rise would be expected around day N−14. Solia Health will say
  so once one holds for three nights." Milestone label: "Temperature rise seen in a cycle" (was "Ovulation confirmed by temperature").
- Trying to conceive, once under the list: "Solia Health is not a contraceptive."
- Status: Awaiting clinician sign-off

### auto.table (clinician PDF page 1, "Cycles · newest first", when temperature nights exist)
- Columns start · length · bleeding days · temperature rise ("seen, day 14", "seen, day 14 (LH)", "no sustained rise", "not enough
  nights") · luteal length; at most 12 cycles, trimmed to 6 before anything else when page 1 is full; the strip stays without
  temperature nights. Note: "Temperature rise: three nights in a row at least 0.2 °C above the six before, from her wearable's
  nightly readings, read on her device. An observation consistent with ovulation, not a confirmation." Appendix: "Auto-tracked
  nights" → "Nights she marked as not usable: N (fever or illness 2, travel 1)." / "No nights marked as not usable." and "A night she
  marked as not usable stays out of every baseline and of the temperature-rise test."
- Status: Awaiting clinician sign-off

### auto.patterns (Patterns → "What you're learning", two cards; `PATTERN_RULES` thresholds)
- "Nights with lower-than-usual sleep lined up with more <top symptom> the next day in your log." / "Days after a lower-than-usual
  HRV night lined up with more low mood or low energy in your log." (Supported pattern), the "still showing up together … without
  a clear gap yet" variants, and "A few more logs will show clearer associations." Detail: the counts on each side, "\"Lower than
  usual\" means more than one standard deviation under your own average, from at least 7 nights. Nights you skipped are left
  out.", and the usual threshold sentence. Associations in her log, never causes.
- Weekly review, when a rise was seen: "Temperature rose on day 32." or "Temperature rose on day 32; HRV was lower in the 5 days
  before." (the second clause only when at least 3 of the 5 nights before the rise read lower than her usual).
- Status: Awaiting clinician sign-off

### auto.reminder (phone reminder body while a source synced in the last 36 h)
- "Confirm today (10 s)" instead of "Time for your 30-second check-in." (lib/autoTracked.js `CONFIRM_BODY`); the Home card shows the
  same line above Looks right. No health content.
- Status: Awaiting clinician sign-off

### auto.notification (S3; phone local notification and web push, `lib/confirmNight.js`, `public/sw.js`, backend push)
- "Last night synced. Looks right?" with the actions "Looks right" and "Open". Only fires at 07:00 local after an overnight sync,
  never before 07:00, never when the night is confirmed; no reading, number or word about her body is in it.
- Status: Awaiting clinician sign-off

### auto.sources (S3; You → Data sources, `src/components/DataSourcesCard.jsx`, `lib/sources.js` statsView)
- No medical sentence: source names, what each reads, where it goes, Pause / Disconnect, and the spike's counts ("3 nights
  confirmed with Looks right since 2026-10-02.", "Typically 9 seconds from the card appearing to the tap (67% under 15
  seconds).", "A source has been connected since … (30 days)."). Counts of her own taps, never a score or a grade.
- Status: Awaiting clinician sign-off (for the record; no claim about a condition)

## Ask with evidence (Pro, Task 3, 2026-11-12): the system prompt and the app's fixed lines

### evidence.system (backend/src/modules/ai/evidence.js `EVIDENCE_SYSTEM`, sent with every question)
- Must use the web_search tool, limited to PubMed, NCBI, MedlinePlus, NIH, CDC, ACOG, WHO, NICE, the Cochrane Library,
  the Endocrine Society and the FDA (at most 5 searches), and base the answer only on what it finds.
- Plain language at about an 8th-grade reading level, at most 220 words; cite every medical claim (uncited claims are not
  allowed); say plainly when evidence is weak, mixed, early or only from small studies; guidance, never a diagnosis;
  never doses or dosing advice, never start/stop/change a medicine or supplement; never contraception claims; suggest
  her clinician and end with one question to ask them; red-flag symptoms → care now and the emergency line (911 / 988 US),
  without searching. A pseudonymized summary of her logs, if she included it, may be related to the evidence but never
  interpreted as a diagnosis.
- The server withholds any answer with no source at all ("No sources could be found for that just now, so there's no
  answer."), and only links on those domains are shown.
- Status: Awaiting clinician sign-off

### evidence.app (src/lib/evidence.js `EVIDENCE_COPY`)
- Under every answer: "Guidance, not a diagnosis or dosing advice. Bring what you read to your clinician."
- A red-flag question, answered on the device and never sent: "What you're describing needs care now, not an app. Please
  call your local emergency number (911 in the US) or go to urgent care. If you are thinking about harming yourself, call
  or text 988 (US) or your local crisis line. Your question wasn't sent anywhere."
- A model refusal: "This one can't be answered here. Please ask your clinician."
- Status: Awaiting clinician sign-off

### practices.voice (src/lib/voice.js, free)
- Breathing cues spoken by the device's built-in voice: "Breathe in", "Hold", "and out", "Rest"; step practices speak each
  step's existing text. No new medical claim.
- Status: Awaiting clinician sign-off (for the record)


## Learn (2026-11-14, Task A3): plain-language explainers (src/lib/learn.js `LEARN`, components/Learn.jsx)
Reached from You → Learn and from "What does this mean?" beside the cycle ring, the fertile-window row, fertility signs, the
auto-tracked card and (Task B) the glucose card. General education only: no diagnosis, no target, alert or dose for her, no
contraception claim ("Solia Health is not a contraceptive." is the existing line). Sources are named in the app behind a
"Sources" disclosure; they were written from the publications below without an online re-check in this session (no PubMed
connector), so please confirm each title and edition at review. `learn.test.mjs` fails when an explainer or a sentence is missing here.

Sources:
- **acogCycle** — ACOG Committee Opinion 651, Menstruation in Girls and Adolescents: Using the Menstrual Cycle as a Vital Sign (2015, reaffirmed).
- **nichdMenses** — NICHD (NIH), About Menstruation.
- **owhCycle** — Office on Women's Health (HHS), Your menstrual cycle. https://womenshealth.gov/menstrual-cycle/your-menstrual-cycle, updated December 4, 2026, read 2026-12-30.
- **owhConceive** — Office on Women's Health (HHS), Trying to conceive. https://womenshealth.gov/pregnancy/you-get-pregnant/trying-conceive, updated September 26, 2025, read 2026-12-30.
- **wilcox1995** — Wilcox AJ, Weinberg CR, Baird DD. Timing of sexual intercourse in relation to ovulation. New England Journal of Medicine, 1995.
- **medlineLh** — MedlinePlus (NIH), Luteinizing Hormone (LH) Levels Test. https://medlineplus.gov/lab-tests/luteinizing-hormone-lh-levels-test/, read 2026-12-30.
- **medlineHomeTests** — MedlinePlus (NIH), At-Home Medical Tests. https://medlineplus.gov/lab-tests/at-home-medical-tests/, read 2026-12-30.
- **su2017** — Su HW, et al. Detection of ovulation, a review of currently available methods. Bioengineering & Translational Medicine, 2017.
- **acogPcos** — ACOG FAQ, Polycystic Ovary Syndrome (PCOS).
- **owhPcos** — Office on Women's Health (HHS), Polycystic ovary syndrome. https://womenshealth.gov/a-z-topics/polycystic-ovary-syndrome, updated December 7, 2026, read 2026-12-30.
- **nichdPcos** — NICHD (NIH), Polycystic Ovary Syndrome (PCOS). https://www.nichd.nih.gov/health/topics/pcos, reviewed July 2, 2026, read 2026-12-30.
- **nichdIrregular** — NICHD (NIH), What are menstrual irregularities? https://www.nichd.nih.gov/health/topics/menstruation/conditioninfo/irregularities, reviewed January 31, 2017, read 2026-12-30.
- **acogMeno** — ACOG FAQ, The Menopause Years.
- **niaMeno** — National Institute on Aging (NIH), What Is Menopause?.
- **medlineVitals** — MedlinePlus (NIH), Vital Signs. https://medlineplus.gov/vitalsigns.html, read 2026-12-30.
- **medlineStress** — MedlinePlus (NIH), Stress. https://medlineplus.gov/stress.html, read 2026-12-30.
- **shaffer2017** — Shaffer F, Ginsberg JP. An Overview of Heart Rate Variability Metrics and Norms. Frontiers in Public Health, 2017. https://pmc.ncbi.nlm.nih.gov/articles/PMC5624990/, read 2026-12-30 for what HRV is; cited, not copied.
- **maijala2019** — Maijala A, et al. Nocturnal finger skin temperature in menstrual cycle tracking: ambulatory pilot study using a wearable Oura ring. BMC Women's Health, 2019.
- **niddkCgm** — NIDDK (NIH), Continuous Glucose Monitoring.
- **cdcGlucose** — CDC, Monitoring Your Blood Sugar.
- **battelino2019** — Battelino T, et al. Clinical Targets for Continuous Glucose Monitoring Data Interpretation: Recommendations From the International Consensus on Time in Range. Diabetes Care, 2019.

### learn.cycle (“The menstrual cycle and its phases”)
- A cycle runs from the first day of one period to the day before the next.
- Many adults have cycles between 21 and 35 days, and the length can vary from month to month.
- The period days come first. Then, in the follicular phase, an egg matures, and ovulation usually happens once in each cycle.
- The luteal phase follows ovulation and lasts until the next period, often about two weeks.
- Solia Health names the phase from your logged period starts, so it's an estimate.
- Sources: acogCycle, nichdMenses, owhCycle, owhConceive
- Status: Awaiting clinician sign-off

### learn.fertile (“What the fertile window is, and why it's an estimate”)
- The fertile window is the days in a cycle when pregnancy is most likely: about the five days before ovulation and the day of it.
- Ovulation moves from cycle to cycle, so no app can know the exact days ahead of time.
- Solia Health works the window out from your past cycle lengths and widens it when your cycles vary.
- Signs like ovulation tests, cervical mucus and temperature can add detail about the cycle you're in.
- Solia Health is not a contraceptive.
- Sources: wilcox1995, owhCycle, owhConceive
- Status: Awaiting clinician sign-off

### learn.lh (“Ovulation tests (LH)”)
- Ovulation tests check urine for luteinizing hormone (LH), which rises sharply a day or two before ovulation.
- A positive test means the surge was found, so ovulation is likely soon. It doesn't confirm that ovulation happened.
- Follow your kit's instructions step by step, because small slips can change the result.
- Some conditions, such as PCOS, can affect the result, so ask your clinician if yours are confusing.
- Sources: medlineLh, medlineHomeTests, owhCycle, su2017
- Status: Awaiting clinician sign-off

### learn.bbt (“Basal body temperature”)
- Basal body temperature is your temperature at rest, taken before you get up.
- After ovulation it usually goes up only slightly, by about 0.4 to 0.8 °F (0.2 to 0.4 °C), and stays up until the next period.
- The rise shows after ovulation has happened, so it helps you see a pattern over cycles rather than predict this month.
- Fever, alcohol, smoking and short sleep can all move the reading.
- Sources: owhConceive, su2017
- Status: Awaiting clinician sign-off

### learn.mucus (“Cervical mucus”)
- Cervical mucus changes through the cycle as hormones change.
- Just after a period there is often little or none. Later it can be sticky and cloudy, then clear, slippery and stretchy, like raw egg white.
- The egg-white kind usually appears in the days before ovulation, when the fertile window is open.
- The pattern isn't clear for everyone, so it helps to notice your own over a few cycles.
- Sources: owhConceive, owhCycle, su2017
- Status: Awaiting clinician sign-off

### learn.irregular (“Irregular cycles and PCOS basics”)
- Cycles that are often shorter than 21 days, longer than 35 days, or very different from one month to the next are worth raising with a clinician.
- Polycystic ovary syndrome (PCOS) is a common hormone condition and one of the usual reasons for long or irregular cycles.
- It is diagnosed by a clinician from cycles, signs such as extra hair or acne, blood tests and sometimes an ultrasound. An app can't diagnose it.
- PCOS is also linked with how the body handles insulin, which is why blood sugar can come up at check-ups.
- Sources: acogPcos, owhPcos, nichdPcos, nichdIrregular
- Status: Awaiting clinician sign-off

### learn.peri (“Perimenopause signs”)
- Perimenopause is the years before periods stop for good, often starting in the 40s.
- Periods may come closer together or further apart, and be lighter or heavier.
- Hot flashes, night sweats, poorer sleep, mood changes and vaginal dryness are common.
- Menopause is reached 12 months after the last period.
- Talk with your clinician about symptoms that bother you; there are options that help.
- Sources: acogMeno, niaMeno
- Status: Awaiting clinician sign-off

### learn.wearables (“Resting heart rate, HRV and temperature from a wearable”)
- Resting heart rate is how many times your heart beats a minute at rest. Heart rate variability (HRV) is how much the time between beats changes.
- Watches and rings also read skin or wrist temperature at night, usually as a change from your own usual.
- These readings shift with sleep, stress, illness, alcohol and the menstrual cycle, so they're most useful compared with your own past nights.
- They can't diagnose a condition or confirm ovulation, and different devices measure in different ways.
- Sources: medlineVitals, medlineStress, shaffer2017, owhConceive, maijala2019
- Status: Awaiting clinician sign-off

### learn.glucose (“Blood glucose, CGMs and time in range”)
- Blood glucose is the sugar in your blood. It rises after eating and falls with activity and overnight.
- A continuous glucose monitor (CGM) is a small sensor worn on the skin that reads glucose every few minutes, day and night.
- Time in range is the share of the day your readings sit inside a range. The right range is different for different people.
- Solia Health shows your readings without judging them, and never sets a target, an alert or a dose. Ask your clinician about your targets.
- Sources: niddkCgm, cdcGlucose, battelino2019
- Status: Awaiting clinician sign-off

### mind.feelings (2026-11-14; src/lib/mind.js `FEELINGS`, "What these words mean")
- 24 feeling words in five groups (Calm, Low, Tense, Body, Connection), each with a one-line everyday meaning, e.g. "Numb: Flat, as
  if feelings are far away." No medical claim; listed so the reviewer can check none reads as a symptom or a diagnosis.
- Status: Awaiting clinician sign-off (for the record)

### partner.share (2026-11-14; src/lib/partner.js)
- Message lines: "My next period is likely to start between <date> and <date>. It's an estimate, so it can move.", "My estimated
  fertile window is <date> to <date>. An estimate, not a guarantee." (Trying to conceive only), "Today is day N of my cycle (<phase>)."
  where phase is period days / follicular phase / luteal phase / fertile window (the last only for Trying to conceive). Phone
  reminder text: "A reminder you set: send your partner an update." (no health content).
- Status: Awaiting clinician sign-off

## Blood glucose on Body (2026-11-14, Task B; src/lib/glucose.js `glucoseCard`, components/GlucoseCard.jsx)
Readings read on her phone from Apple Health / Health Connect (Dexcom, FreeStyle Libre). Descriptive only.

### glucose.card
- "<value> mg/dL at HH:MM" (or mmol/L, her unit), "Today: N readings, from <min> to <max> mg/dL.", a 7-day line ("Each bar is
  a day's range, the line its average."), and "What does this mean?" → learn.glucose. No target, no range band, no "high" /
  "low" / "normal", no colour that judges (single-hue soft ramp), no alert, no dosing (`glucose.test.mjs` checks the words).
- Status: Awaiting clinician sign-off

## Shop by need (2026-11-14, Task C; src/lib/shop.js `SHOP_ITEMS`, components/Shop.jsx)
One plain "why" line per product or service, with its evidence label (tone → strong / mixed / comfort / clinical) and named
sources. Shown on You → Shop by need and from quiet links (devices sheet, Trying to conceive fertility signs, the glucose card);
never in insights, Patterns findings, urgent guidance, notifications or onboarding. Listing is not an endorsement as a
treatment ("Not medical advice, and not an endorsement of any product as a treatment."). Sources written without an online
re-check in this session: confirm at review. `shop.test.mjs` fails when a why line or a source is missing here.

Sources:
- **manders2015** — Manders M, et al. Timed intercourse for couples trying to conceive. Cochrane Database of Systematic Reviews, 2015.
- **medlineLh** — MedlinePlus (NIH), Luteinizing Hormone (LH) Levels Test. https://medlineplus.gov/lab-tests/luteinizing-hormone-lh-levels-test/, read 2026-12-30.
- **owhCycle** — Office on Women's Health (HHS), Your menstrual cycle. https://womenshealth.gov/menstrual-cycle/your-menstrual-cycle, updated December 4, 2026, read 2026-12-30.
- **su2017** — Su HW, et al. Detection of ovulation, a review of currently available methods. Bioengineering & Translational Medicine, 2017.
- **uspstfFolic** — US Preventive Services Task Force, Folic Acid Supplementation to Prevent Neural Tube Defects, 2023.
- **cdcFolic** — CDC, Folic Acid.
- **medlinePregTest** — MedlinePlus (NIH), Pregnancy test.
- **fdaStelo** — FDA news release, FDA Clears First Over-the-Counter Continuous Glucose Monitor, March 2024.
- **fdaLingo** — FDA 510(k) clearance of Abbott's over-the-counter Lingo and Libre Rio systems, June 2024.
- **niddkCgm** — NIDDK (NIH), Continuous Glucose Monitoring.
- **maijala2019** — Maijala A, et al. Nocturnal finger skin temperature in menstrual cycle tracking (Oura ring). BMC Women's Health, 2019.
- **medlineVitals** — MedlinePlus (NIH), Vital Signs. https://medlineplus.gov/vitalsigns.html, read 2026-12-30.
- **shaffer2017** — Shaffer F, Ginsberg JP. An Overview of Heart Rate Variability Metrics and Norms. Frontiers in Public Health, 2017. https://pmc.ncbi.nlm.nih.gov/articles/PMC5624990/, read 2026-12-30 for what HRV is; cited, not copied.
- **jo2018** — Jo J, Lee SH. Heat therapy for primary dysmenorrhea: a systematic review and meta-analysis. Scientific Reports, 2018.
- **noTrial** — No trial evidence; listed as a comfort item.
- **nams2022** — The 2022 Hormone Therapy Position Statement of The North American Menopause Society. Menopause, 2022.
- **qaseem2016** — Qaseem A, et al. Management of Chronic Insomnia Disorder in Adults: A Clinical Practice Guideline From the American College of Physicians. Annals of Internal Medicine, 2016.

### shop.easyhome-lh (Easy@Home, Ovulation (LH) test strips)
- Finds the LH surge that usually comes a day or two before ovulation, to help time sex.
- Label: Mixed evidence · "Mixed evidence on pregnancy rates". Sources: manders2015, medlineLh, owhCycle
- Status: Awaiting clinician sign-off

### shop.clearblue-ovulation (Clearblue, Digital Ovulation Test)
- The same LH check with a digital readout instead of reading lines.
- Label: Mixed evidence · "Mixed evidence on pregnancy rates". Sources: manders2015, medlineLh, owhCycle
- Status: Awaiting clinician sign-off

### shop.mira (Mira, Fertility hormone monitor)
- Reads hormone levels in urine at home and charts them in an app.
- Label: Mixed evidence · "Early evidence". Sources: su2017
- Status: Awaiting clinician sign-off

### shop.inito (Inito, Fertility monitor)
- Reads several fertility hormones from one urine strip with your phone.
- Label: Mixed evidence · "Early evidence". Sources: su2017
- Status: Awaiting clinician sign-off

### shop.proov (Proov, PdG test strips)
- Checks for a progesterone marker in urine in the days after ovulation.
- Label: Mixed evidence · "Early evidence". Sources: su2017
- Status: Awaiting clinician sign-off

### shop.easyhome-bbt (Easy@Home, Basal body thermometer)
- Reads to two decimals, for charting the small rise that follows ovulation.
- Label: Mixed evidence · "Shows ovulation after it happens". Sources: su2017
- Status: Awaiting clinician sign-off

### shop.prenatal (Nature Made, Prenatal multivitamin with folic acid)
- Folic acid before and in early pregnancy lowers the risk of neural tube defects.
- Label: Strong evidence · "Strong evidence (folic acid)". Sources: uspstfFolic, cdcFolic
- Status: Awaiting clinician sign-off

### shop.pregnancy-test (First Response, Early Result pregnancy test)
- Home tests detect the pregnancy hormone hCG; a positive is worth confirming with a clinician.
- Label: Strong evidence · "Reliable from a missed period". Sources: medlinePregTest
- Status: Awaiting clinician sign-off

### shop.stelo (Dexcom, Stelo over-the-counter CGM)
- A glucose sensor sold without a prescription in the US, for adults not using insulin.
- Label: Clinical care · "FDA-cleared device". Sources: fdaStelo, niddkCgm
- Status: Awaiting clinician sign-off

### shop.lingo (Abbott, Lingo glucose biosensor)
- An over-the-counter sensor and app for adults not using insulin.
- Label: Clinical care · "FDA-cleared device". Sources: fdaLingo, niddkCgm
- Status: Awaiting clinician sign-off

### shop.libre (FreeStyle Libre, CGM, by prescription)
- A prescription CGM. Ask your clinician whether it fits you.
- Label: Clinical care · "Prescription device". Sources: niddkCgm
- Status: Awaiting clinician sign-off

### shop.oura (Oura, Oura Ring)
- Reads nightly temperature, heart rate, HRV and sleep; connects to Solia Health.
- Label: Mixed evidence · "Useful trends, not a diagnosis". Sources: maijala2019
- Status: Awaiting clinician sign-off

### shop.apple-watch (Apple, Apple Watch)
- Recent models read wrist temperature at night, plus heart rate and sleep, through Apple Health.
- Label: Mixed evidence · "Useful trends, not a diagnosis". Sources: medlineVitals
- Status: Awaiting clinician sign-off

### shop.garmin (Garmin, Garmin smartwatch)
- Reads heart rate, HRV and sleep. Its app can share sleep and heart rate with Apple Health or Health Connect, which Solia Health reads on your phone. (2026-11-19: no longer names the Fitbit · Garmin · Whoop row, which shows only where the server has Terra set up.)
- Label: Mixed evidence · "Useful trends, not a diagnosis". Sources: medlineVitals, shaffer2017
- Status: Awaiting clinician sign-off

### shop.fitbit (Fitbit, Fitbit tracker)
- Reads heart rate, sleep and, on some models, skin temperature.
- Label: Mixed evidence · "Useful trends, not a diagnosis". Sources: medlineVitals
- Status: Awaiting clinician sign-off

### shop.whoop (Whoop, Whoop strap)
- A screenless strap that reads heart rate, HRV, skin temperature and sleep.
- Label: Mixed evidence · "Useful trends, not a diagnosis". Sources: medlineVitals, shaffer2017
- Status: Awaiting clinician sign-off

### shop.heat-wrap (ThermaCare, Menstrual heat wraps)
- Heat on the lower belly eased period cramps in trials.
- Label: Strong evidence · "Strong evidence". Sources: jo2018
- Status: Awaiting clinician sign-off

### shop.period-underwear (Thinx, Period underwear)
- Reusable underwear that absorbs flow, for comfort and fewer pads.
- Label: Comfort · "Comfort, not a treatment". Sources: noTrial
- Status: Awaiting clinician sign-off

### shop.midi (Midi Health, Menopause-trained clinicians, by video)
- Clinicians who focus on perimenopause and menopause care, including treatment options.
- Label: Clinical care · "Clinical care". Sources: nams2022
- Status: Awaiting clinician sign-off

### shop.cooling-bedding (Slumber Cloud, Cooling bedding)
- Bedding made to feel cooler, which some people find helps with night sweats.
- Label: Comfort · "Comfort, not a treatment". Sources: noTrial
- Status: Awaiting clinician sign-off

### shop.sleepio (Sleepio, Digital CBT-I program)
- Cognitive behavioural therapy for insomnia (CBT-I) is the first-line treatment for long-term insomnia.
- Label: Strong evidence · "Strong evidence (CBT-I)". Sources: qaseem2016
- Status: Awaiting clinician sign-off

### shop.cbti-coach (US Department of Veterans Affairs, CBT-i Coach app (free))
- A free app that guides you through CBT-I steps, best used alongside a clinician.
- Label: Strong evidence · "Strong evidence (CBT-I)". Sources: qaseem2016
- Status: Awaiting clinician sign-off

### Shop page additions (2026-11-15, plans-shop-page Task 3 owner update): lab tests, "what it covers" lines, brand lines
The four lab-test items below are new; every why line is marked confirm at review. A "Clinician reviewed" badge shows on an
item only when its entry here says `Status: Signed` AND its id is listed in src/config/shop-reviewed.json (none yet).
New sources (confirm editions at review):
- **medlineTsh** — MedlinePlus (NIH), TSH (Thyroid-stimulating hormone) Test.
- **medlineA1c** — MedlinePlus (NIH), Hemoglobin A1C (HbA1c) Test.
- **teede2023** — Teede HJ, et al. Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome. Journal of Clinical Endocrinology & Metabolism, 2023.
- **asrm2020** — Practice Committee of the American Society for Reproductive Medicine. Testing and interpreting measures of ovarian reserve: a committee opinion. Fertility and Sterility, 2020.
- **nice2015** — NICE guideline NG23, Menopause: identification and management (2015, updated 2024).

### shop.quest-thyroid (Quest Diagnostics, Thyroid tests you order online)
- Thyroid problems can change periods and fertility; a TSH blood test is the usual first check.
- Covers: Thyroid blood tests, such as TSH
- Label: Clinical care · "Lab test; go over results with a clinician". Sources: medlineTsh
- Status: Awaiting clinician sign-off (confirm at review)

### shop.labcorp-a1c (Labcorp OnDemand, HbA1c blood sugar test you order online)
- PCOS guidelines advise checking blood sugar from time to time; HbA1c is one common way.
- Covers: HbA1c: your average blood sugar over about three months
- Label: Clinical care · "Lab test; go over results with a clinician". Sources: teede2023, medlineA1c
- Status: Awaiting clinician sign-off (confirm at review)

### shop.everly-fertility (Everlywell, Women's Fertility Test)
- Hormone levels can point to things worth discussing with a clinician, but they can't tell you whether you'll get pregnant.
- Covers: Reproductive hormones and thyroid (TSH) from a finger-prick sample
- Label: Mixed evidence · "Limited value for predicting fertility". Sources: asrm2020
- Status: Awaiting clinician sign-off (confirm at review)

### shop.everly-peri (Everlywell, Perimenopause Test)
- Over 45, perimenopause is usually recognised from symptoms; hormone levels swing from day to day, so one test says little.
- Covers: Hormones such as FSH and estradiol
- Label: Mixed evidence · "Rarely needed to recognise perimenopause". Sources: nice2015
- Status: Awaiting clinician sign-off (confirm at review)

#### "What it covers" lines on the product cards (confirm at review)
- shop.easyhome-lh: LH, the hormone that surges before ovulation
- shop.clearblue-ovulation: LH, with a digital result
- shop.mira: Fertility hormones in urine, read by a small monitor
- shop.inito: Several fertility hormones on one strip
- shop.proov: PdG, a progesterone marker in urine
- shop.easyhome-bbt: Basal body temperature, to two decimals
- shop.prenatal: Folic acid and other vitamins for pregnancy
- shop.pregnancy-test: hCG, the pregnancy hormone
- shop.stelo: Glucose, read by a sensor on your arm
- shop.lingo: Glucose, read by a sensor on your arm
- shop.libre: Glucose, read by a sensor on your arm
- shop.oura: Sleep, heart rate, HRV and temperature
- shop.apple-watch: Heart rate, sleep and wrist temperature on recent models
- shop.garmin: Heart rate, HRV and sleep
- shop.fitbit: Heart rate and sleep
- shop.whoop: Heart rate, HRV, skin temperature and sleep
- shop.heat-wrap: Steady heat for period cramps
- shop.period-underwear: Absorbs period flow
- shop.midi: Perimenopause and menopause care by video
- shop.cooling-bedding: Bedding that feels cooler
- shop.sleepio: A self-guided CBT-I course
- shop.cbti-coach: CBT-I tools and a sleep diary

#### One line about each brand (the brand band; confirm at review)
- Easy@Home (AT-HOME TESTS): Home ovulation and pregnancy tests and a basal thermometer.
- Clearblue (AT-HOME TESTS): Home pregnancy and ovulation tests.
- Mira (AT-HOME TESTS): A home hormone monitor that reads urine test wands, with an app.
- Inito (AT-HOME TESTS): A fertility monitor that works with your phone and reads urine test strips.
- Proov (AT-HOME TESTS): Home urine tests for ovulation markers, including PdG.
- Nature Made (SUPPLEMENTS): Vitamins and supplements sold in US stores.
- First Response (AT-HOME TESTS): Home pregnancy and ovulation tests.
- Dexcom (GLUCOSE SENSOR): Makes continuous glucose monitors, including Stelo, sold without a prescription in the US.
- Abbott (GLUCOSE SENSOR): Makes the Lingo glucose biosensor, sold without a prescription in the US.
- FreeStyle Libre (GLUCOSE SENSOR): Abbott's continuous glucose monitors, by prescription.
- Oura (WEARABLE): A smart ring that reads sleep, heart rate and temperature.
- Apple (WEARABLE): Apple Watch, read through Apple Health on iPhone.
- Garmin (WEARABLE): Smartwatches and fitness trackers.
- Fitbit (WEARABLE): Fitness trackers and smartwatches.
- Whoop (WEARABLE): A screenless wearable strap, sold as a membership.
- ThermaCare (PERIOD CARE): Heat wraps that warm up when opened.
- Thinx (PERIOD CARE): Reusable period underwear.
- Midi Health (TELEHEALTH): A US telehealth service for perimenopause and menopause care.
- Slumber Cloud (HOME COMFORT): Bedding made with fabrics meant to feel cooler.
- Sleepio (SLEEP PROGRAM): A digital CBT-I program for insomnia.
- US Department of Veterans Affairs (FREE APP): Free mental health and sleep apps from the US VA.
- Quest Diagnostics (LAB NETWORK): A US lab network; on its consumer site you order a test and give the sample at a Quest location.
- Labcorp OnDemand (LAB NETWORK): Labcorp's consumer site: you order a test online and give the sample at a Labcorp location or with a home kit.
- Everlywell (AT-HOME TESTS): Home test kits: you collect a sample and mail it to a lab.

## Shop: for this part of your cycle (2026-12-24; src/lib/shopPhase.js `HERO_COPY`, `PHASE_NEEDS`)
The top card of the Shop page. It reorders products the catalogue already lists (each with its own reviewed "why" line and
evidence label above); it adds no product and no claim about a product. Chosen on the device from the cycle estimate
(lib/engine.js predict, the Home ring's own line) or from her stage. **Evidence label for every line below: framing only,
no clinical claim** (source: none needed; the estimate's own wording is registered under the cycle ring). Not yet signed
by a clinician: confirm at review that no line reads as advice or as treating a condition. `shopPhase.test.mjs` fails
when a line is missing here.

Which needs lead, by state (My Cycle never sees a fertility or pregnancy product here, in any state):

| State (from the estimate) | My Cycle | Trying to conceive |
|---|---|---|
| Menstrual (cycle days 1 to 5) | Period comfort | Fertility, Lab tests |
| Follicular | Wearables | Fertility, Wearables |
| Fertile window (estimated) | Wearables, Sleep; the window is not named | Fertility; named as an estimate, "not contraception" |
| Luteal | Period comfort | Pregnancy, Sleep |
| Period any day now (likely-start range) | Period comfort | Pregnancy, Sleep |
| Later than usual | Period comfort | Pregnancy |
| No cycle estimate, pregnancy, perimenopause, menopause | her stage's first two needs; no phase is named | the same |

Lines:
- Eyebrows: "For this part of your cycle" · "For your stage"
- Headlines: the ring's line ("Period in about N days", "Period any day now", "Later than usual") · "Day N of your cycle"
  (cycle days 1 to 5) · "Fertile window, estimated" (Trying to conceive only)
- "Things people often use on period days."
- "Things people often keep ready."
- "For tracking between periods."
- "Everyday tracking and sleep." (My Cycle, during the estimated fertile window: deliberately says nothing about it)
- "Cycles vary. Things people often keep ready."
- "For planning the cycle ahead."
- "For finding your fertile window."
- "For timing. An estimate, not a confirmation of ovulation, and not contraception." (the wording of lib/fertility.js)
- "Cycles vary."
- "When Solia Health has a cycle estimate, this follows your cycle."
- Stage headlines: "For tracking your cycle" · "For trying to conceive" · "For pregnancy" · "For perimenopause" · "For menopause"
- "Things people often use in pregnancy." · "Things people often use in perimenopause." · "Things people often use around menopause."
- Privacy lines (not clinical; docs/PRIVACY-AUDIT.md): "Chosen on this phone from your cycle estimate. The Shop never
  sends your phase, and no link carries it." · "Chosen on this phone from your stage. The Shop never sends your stage,
  and no link carries it."

For the reviewer: (1) is "Things people often use…" acceptable beside items whose own label is "Comfort, not a treatment"
or "Lab test; go over results with a clinician"? (2) For Trying to conceive in the luteal days the card leads with
pregnancy tests and says only "Things people often keep ready." Confirm that is not read as advice on when to test.
(3) "Later than usual" for My Cycle shows period comfort items and never a pregnancy test: confirm.

## Meal photos: food names and calorie ranges estimated from a photo (2026-11-19, docs/plans/meal-photos.md) — WITHDRAWN 2026-12-23

**Withdrawn 2026-12-23.** The feature is removed: no photo is sent, no food is named and no calorie figure is shown anywhere. The open questions in this section are closed without an answer; nothing here needs review.

Owner request. A Pro feature she turns on herself (You → Solia Health's AI → "Meal photos", off by default). In a meal
note she can take a photo; Solia Health's AI (Claude) names the foods and gives a portion guess and a calorie RANGE for
each. She can edit or remove anything before saving, or discard it all.

**Please review in particular:** showing calorie figures at all. Calorie display may be unsuitable for people with a
history of disordered eating. What the build does about it: the feature is off by default; every figure is a range and
is labelled an estimate; there are no targets, goals, "over" or "under", scores, streaks, grades or good/bad colours,
and no diet or weight advice anywhere; and a switch, "Show calorie estimates", hides every calorie figure and portion
guess while keeping the food names (it sits in the Meals sheet beside the numbers and in You → Solia Health's AI).
Please say whether the hide switch should instead be OFF by default (numbers hidden until she asks), whether a short
notice should appear the first time the feature is turned on, and whether any wording below should change.
**Answered 2026-11-25: hidden by default, owner decision 2026-11-25; clinician to confirm.** "Show calorie estimates" is now
OFF for everyone who has not turned it on herself (docs/plans/critique-fixes.md Task 3): food names and the "how sure"
line show; calorie figures and portion guesses appear only after she turns the switch on, and the answer says how
("mealphotos.calHidden" below). The first-use notice and the wording remain open questions. The
feature is not offered in the Pregnancy stage today (Meal notes is not offered there); the pregnancy line below is
written and wired for the day it is.

### mealphotos.setting — withdrawn 2026-12-23
- Where: You → Solia Health's AI → "Meal photos" row, and "Show calorie estimates" under it
- Text: Meal photos / Photograph a meal in Meal notes; the AI names the foods and gives a rough calorie range / When you choose a photo in Meal notes, Solia Health makes it smaller on this device, shows you the exact picture, and sends it only when you tap Send. It goes through Solia Health's server to Anthropic, maker of the Claude AI, which keeps it for a limited time. Nothing from your log goes with it. Solia Health's server never keeps the photo or the answer. Turning this off stops photos; estimates you already saved stay in your meal notes until you remove them. / Show calorie estimates / Turn this off to hide every calorie figure and portion guess. The food names stay. (2026-11-25, now: "Off unless you turn it on: calorie figures and portion guesses stay hidden. The food names always show.")
- Sources: describes the feature; no clinical claim.
- Status: Awaiting clinician sign-off

### mealphotos.estimate — withdrawn 2026-12-23
- Where: Meals sheet: the answer ("What the photo shows"), a saved estimate, the meal list and the day total
- Text: A rough estimate from a photo. It can be well off. / Estimated from a photo / Total {low}–{high} kcal / Day total from {N} photos: {low}–{high} kcal / How sure the AI is: Not very sure · Fairly sure · Quite sure / Named and estimated by Solia Health's AI (Claude, made by Anthropic) from your photo. Guidance, not a diagnosis or advice. / Change a name or remove anything that's wrong, then save. Nothing is saved until you do.
- Sources: none; an estimate from an image. No reference intake, target or comparison is shown anywhere.
- Status: Awaiting clinician sign-off

### mealphotos.notfood — withdrawn 2026-12-23
- Where: Meals sheet, after a photo that could not be read
- Text: That didn't look like food, or it was too unclear to read, so nothing was added. It still counted toward this month.
- Sources: none.
- Status: Awaiting clinician sign-off

### mealphotos.pregnancy — withdrawn 2026-12-23
- Where: Meals sheet, under an estimate, only in the Pregnancy stage (not reachable today: Meal notes is not offered in pregnancy)
- Text: Energy needs change in pregnancy. Ask your clinician what's right for you.
- Sources: general statement, deliberately without a number; please confirm it is acceptable as written or supply a source.
- Status: Awaiting clinician sign-off

### mealphotos.footers — withdrawn 2026-12-23
- Where: Meals sheet footer and You → Modules → Meal notes row (these replace "No calories, no photos, no scores." in a build that can offer Meal photos; a build without AI keeps the old sentence)
- Text: No scores and no targets. No photos or calorie estimates unless you turn on Meal photos in You → Solia Health's AI. Kept on this device and in your backups, like the rest of your log. / No scores and no targets. A photo goes only when you tap Send, and Solia Health doesn't keep it. Foods and calorie ranges you save are estimates, kept on this device and in your backups, like the rest of your log. / Note what kind of meal it was and how your energy felt after. No scores and no targets. No photos or calorie estimates unless you turn on Meal photos.
- Sources: describes the feature; no clinical claim.
- Status: Awaiting clinician sign-off

### mealphotos.prompt — withdrawn 2026-12-23
- Where: backend/src/modules/ai/meal.js MEAL_SYSTEM (the instruction the AI gets with the photo; she never sees it)
- Text: If the photo does not show food or drink, or is too dark, blurred or far away to tell, set is_food to false […] Do not guess. / kcal_low and kcal_high: a RANGE of kilocalories for that portion […] keep the range honest and wide; never give a single figure. / Never judge the food or the person: no words such as healthy, unhealthy, good, bad, junk, clean, light, heavy, indulgent or treat. No advice, no targets, no comparison with what anyone should eat, nothing about weight or diets.
- Sources: product rule; the server also drops any item whose name carries a judgement word, and any range outside 0–3000 kcal.
- Status: Awaiting clinician sign-off

## Critique fixes (2026-11-25, docs/plans/critique-fixes.md)

### home.noCycleYet
- Where: Home, inside the cycle ring when no period start is known (perimenopause and anyone without a period start); the date sits small under it
- Text: No cycle yet
- Sources: describes the app's state; no clinical claim. The row under it is unchanged: "Log a period start to see your cycle day" / "Any cycle length works."
- Status: Awaiting clinician sign-off

### home.startHere
- Where: Home, inside the placeholder ring when no period start is known, under the small "No cycle yet" (2026-12-23, components/CycleWheel.jsx CycleWheelGhost; spec §3.5n). The ring behind it is a faint, evenly blended band in the style's phase colours with no today mark, day numbers, phase names, fertile or ovulation marks and no countdown.
- Text: Your cycle starts here
- Sources: an invitation to log; describes the app's state, no clinical claim. The four colours sit in equal quarters and carry no labels, so no cycle length or phase is implied.
- Question for the clinician: does a faint coloured ring before any period is logged risk reading as an estimate? If so it becomes a single neutral colour.
- Status: Awaiting clinician sign-off

### home.predictionSharpens
- Where: Home, under "Based on your sign-up answer" on the next-period row (only while the prediction rests on her sign-up answer)
- Text: It sharpens as you log your periods. (Where the build offers a watch or ring source, followed by:) A watch or ring adds temperature, which often rises after ovulation.
- Sources: the prediction moves from her sign-up answer to her own logged cycles (lib/engine.js basisLine); the temperature sentence restates the existing basal-temperature wording ("A rise like this is often seen after ovulation"). Deliberately NOT "temperature improves the prediction": the app's prediction uses period starts only.
- Status: Awaiting clinician sign-off

### ttc.notContraceptiveVisible
- Where: Trying to conceive only: Home under the ring / fertile-window row, beside the Calendar's legend (fertile days), and the empty fertility summary on Patterns
- Text: Solia Health is not a contraceptive.
- Sources: the same sentence as Learn → "What the fertile window is" and the cycle markers (lib/signals.js SIGNAL_COPY.ttc); only its placement is new.
- Status: Awaiting clinician sign-off

### mealphotos.calHidden — withdrawn 2026-12-23
- Where: the Meals sheet's answer ("What the photo shows"), while "Show calorie estimates" is off (the default since 2026-11-25)
- Text: Calorie estimates are hidden. To see them, turn on "Show calorie estimates" in You → Solia Health's AI or at the bottom of the Meals sheet.
- Sources: describes the setting; no clinical claim.
- Status: Awaiting clinician sign-off

### mealphotos.pick — withdrawn 2026-12-23
- Where: the Meals sheet, with Meal photos on: two buttons replace "Add from a photo" (2026-11-25)
- Text: Take a photo / Choose a photo (and, for a note that already has an estimate, Take a new photo / Choose a new photo)
- Sources: describes the feature; no clinical claim.
- Status: Awaiting clinician sign-off


## Meal photos, findable (2026-11-26, docs/plans/meal-photos-findable.md) — WITHDRAWN 2026-12-23

**Withdrawn 2026-12-23.** The card, the turn-on sheet and the "Which meal was this?" step are removed with the feature; nothing here needs review.

Owner request: the feature could not be found. It now has a card on the Body tab and one sheet that turns it on. Two
things need a clinician's decision before launch, beyond the wording below:
1. **Calorie defaults.** Calorie estimates are still hidden unless she turns them on. But she is now asked at the
   moment she turns Meal photos on (a "Show calorie estimates" switch in that sheet, off until she moves it), and an
   answer with calories hidden has a one-tap "Show them". Both make showing calories easier than it was on 2026-11-25
   (when the only switches were in You and at the bottom of the Meals sheet). Is that acceptable, including for people
   with a history of disordered eating? The alternative is to drop one or both.
2. **Who sees the card.** Everyone in My Cycle, Trying to conceive and Perimenopause now sees a card that names a
   "rough calorie range", before opting in to anything (she can hide it with "Not now"). It is never shown in Pregnancy.
   It is not shown in Menopause, only because Meal notes is not offered there today: should Menopause be offered Meal
   notes and Meal photos?

### mealphotos.card — withdrawn 2026-12-23
- Where: Body tab, a tinted card near the top, in My Cycle, Trying to conceive and Perimenopause (never Pregnancy or Menopause), until she hides it
- Text: Photograph a meal. Solia Health's AI names the foods and can give a rough calorie range. Pro, and only if you turn it on. / (once on) Photograph a meal. Solia Health's AI names the foods and can give a rough calorie range. / (a build without a server) Meal photos need Solia Health's server, which this version doesn't have. With a server, you photograph a meal and Solia Health's AI names the foods and can give a rough calorie range. / Calories: shown · Change / Calories: hidden · Change
- Sources: describes the feature; no clinical claim. No target, score, colour or advice. See decision 2 above.
- Status: Awaiting clinician sign-off

### mealphotos.turnOn — withdrawn 2026-12-23
- Where: the "Turn on meal photos" sheet (opened from the Body card, the Meals sheet's "Add a photo instead?" and You → Solia Health's AI)
- Text: Turning this on sends nothing. Each photo goes only after you've seen it and tapped Send: through Solia Health's server, which doesn't keep it, to Anthropic, which keeps it for a limited time. / This also turns on Meal notes, which is where the foods from a photo are saved. / Show calorie estimates / Off unless you turn it on: calorie figures and portion guesses stay hidden. The food names always show. / You can turn Meal photos off any time in You → Solia Health's AI.
- Sources: describes the settings; no clinical claim. The calorie switch starts off. See decision 1 above.
- Status: Awaiting clinician sign-off

### mealphotos.showThem — withdrawn 2026-12-23
- Where: the answer ("What the photo shows") while calorie estimates are hidden: a button under the existing line "Calorie estimates are hidden. To see them, turn on "Show calorie estimates" in You → Solia Health's AI or at the bottom of the Meals sheet."
- Text: Show them
- Sources: turns on the same "Show calorie estimates" setting; she can turn it off again in You → Solia Health's AI or at the bottom of the Meals sheet. Every figure it reveals is still a range with "A rough estimate from a photo. It can be well off." See decision 1 above.
- Status: Awaiting clinician sign-off

### mealphotos.whichMeal — withdrawn 2026-12-23
- Where: the answer for a photo taken from the Body card (it has no meal note yet)
- Text: Which meal was this? (Breakfast / Lunch / Dinner / Snack; the meal for the time of day is picked until she changes it) / Save to today's meal notes / Dinner already has an estimate from a photo today. Saving replaces it.
- Sources: describes where the estimate is saved; no clinical claim. Meal times used for the first pick: 4–11 Breakfast, 11–16 Lunch, 16–22 Dinner, otherwise Snack (a convenience only; nothing is said about when to eat).
- Status: Awaiting clinician sign-off

## Detailed report (Pro, 2026-12-03, src/lib/detailedReport.js)

2026-12-22: no longer a card or a file of its own. Its month tables, "Patterns worth discussing", PCOS and POTS parts print as the visit report's Pro "Month-by-month pages", and its starter questions are the visit report's "Suggested from your log". Its cycles and most-frequent-symptoms charts and its medicines table are not repeated (pages 1 and 2 of the visit report cover them). See "The visit report".

A multi-page PDF she makes on her device for an appointment, covering the last 1, 3, 6 or 12 months. It prints counts and
the values she entered; it draws no conclusion. Rules built in and unit-tested against a banned-word list: no diagnosis,
no interpretation, no reference ranges, no targets, no "normal / abnormal / irregular", no "better / worse / improved"
(a month's numbers stand beside the next month's and that is all), no advice.

**Flagged for the clinician — please decide:**
1. **The starter questions** (detailed.questions): are these safe and useful as written, and is any of them a leading
   question that should go? She can change or remove every one, and they print only if she leaves them on the list.
2. **Cycle day, not cycle phase** (detailed.cycleDay): the brief asked for symptoms "by cycle phase". The report groups
   by cycle day counted from each logged period start (days 1–5, 6–12, 13–19, 20–28, 29 on, the free report's groups) and
   names no phase, because a log does not show when ovulation happened. Is that the right call, or would named phases with
   a caveat serve a clinician better?
3. **"Longer than 35 days"** is printed as a note beside a cycle in every stage with cycles (the free report marks the
   same thing), and counted in the PCOS part. It is a count against a fixed number, with no word about what it means. OK?
4. **Menopause**: cycles are not shown; if any bleeding was logged the report says "Bleeding was logged on N days in this
   period." and nothing more. Should the file say anything else there (the app's own advice card already covers bleeding
   after menopause on screen)?
5. **POTS part**: days rated good / okay / rough / bad, days with a faint or near-faint, standing tests counted, and
   average fluids, with no threshold comparison (that stays in the separate POTS report). Enough, too much?
6. **Trend charts**: bars for cycle length, sleep hours and movement minutes by month, each bar with its number. No
   trend line, arrow or comparison word. OK?

### detailed.cover
- Where: page 1 of the file
- Text: Solia Health · Detailed report / (dates) · last 3 months · Perimenopause · PCOS module off / N days logged of M · Prepared by the patient from her own log. Not a diagnosis. / Counts and values are as she entered them. Solia Health does not interpret them: no diagnosis, no reference ranges and no targets. / By calendar month. The first and last months can be part months, so read each count beside that month's days logged. / Footer on every page: Patient-reported data · Observations, not a diagnosis.
- Sources: describes the file; no clinical claim.
- Status: Awaiting clinician sign-off

### detailed.cycles
- Where: "Cycles" (not in Pregnancy or Menopause)
- Text: N complete cycles started in this period: shortest A days, longest B days, average C days (D-day spread). / Period days logged in each: A to B, average C. / One complete cycle started in this period: A days, with B period days logged. / No complete cycle started in this period. / No period start logged in this period. / No period start logged in Solia Health. / N left out of predictions by her; every cycle is counted here. / N gaps under 15 or over 120 days not counted as cycles. / Table notes: Still running · Left out of predictions · Longer than 35 days · Not counted as a cycle: under 15 days / over 120 days / Chart: Each bar is one complete cycle, by its start date: the whole bar is its length in days, the darker part the period days logged in it. A cycle she left out of predictions is still shown. / Other stages: Cycles are not tracked in this life stage. / Menopause only: Bleeding was logged on N days in this period.
- Sources: counts from her log, with the cycle definition the app already uses (15 to 120 days). See decisions 3 and 4.
- Status: Awaiting clinician sign-off

### detailed.symptoms
- Where: "Symptoms": Most frequent, By month, By cycle day
- Text: Symptom / Days (of N logged) / Moderate or strong / Days with it / Days logged / Also logged: X (n days), … / The whole bar is the days a symptom was logged; the darker part is the days it was moderate or strong. / Nothing logged in this period. / No symptoms logged in this period.
- Sources: counts only, from the symptom list of her life stage.
- Status: Awaiting clinician sign-off

### detailed.cycleDay
- Where: under "By cycle day"
- Text: Grouped by cycle day, counted from each logged period start. No cycle phase is named, because a log alone does not show when ovulation happened.
- Sources: see decision 2.
- Status: Awaiting clinician sign-off

### detailed.daily
- Where: "Sleep, mood and movement" (the "Energy after meals" part was withdrawn 2026-12-23)
- Text: Month / Nights with hours / Average hours / Rough nights (check-ins) / Average hours slept on nights with hours / Check-ins / Very low / Low / Okay / Good / Very good / Sessions / Minutes / Days with movement / Minutes of movement / No sleep hours or rough nights logged in this period. / No mood check-ins in this period. / No movement sessions logged in this period. / No meal notes in this period.
- Sources: counts and averages of what she logged, by calendar month; her own words for mood and energy. No target (no hours or minutes goal), no score. No foods, amounts or calories.
- Status: Awaiting clinician sign-off

### detailed.medicines
- Where: "Medicines and supplements"
- Text: Name / Kind / Started / Marked taken or done, this period / N of M days answered / No days answered / Names, kinds and start dates exactly as she entered them. Solia Health does not check doses, interactions or whether anything is working. / Nothing listed under What I'm trying.
- Sources: her What I'm trying list as typed. Unlike the free page 1, no before / since comparison is printed here.
- Status: Awaiting clinician sign-off

### detailed.pcos
- Where: "PCOS", only while the PCOS module is on (never in Pregnancy)
- Text: Associations to raise with your clinician, not a diagnosis or medical advice. / Cycles longer than 35 days: N of M complete cycles that started in this period. / Longest gap between period starts: N days. / PCOS symptom / Days logged / Moderate or strong / Counts only. A dash means that item is logged as a yes or no chip, with no severity. / Insulin-resistance signal / Days logged / Lab values and waist measures / Values as entered; Solia Health does not interpret lab results. / No lab values or waist measures typed in for this period.
- Sources: the module's own report spec (src/lib/modules.js reportSections), already in this document; the 35-day count is the module's (2023 International PCOS Guideline). Weight is never printed.
- Status: Awaiting clinician sign-off

### detailed.pots
- Where: "POTS", only while POTS tools are on
- Text: Month / Days logged / Good days / Okay days / Rough days / Bad days / Fainted (days) / Almost fainted (days) / Standing tests / Most frequent POTS symptoms: X (n days), … / Fluids: about N L a day on the M days with drinks logged. / Standing-test readings, drinks, salt and POTS medicines are in her separate POTS report. / Nothing logged in POTS tools in this period.
- Sources: counts from her POTS log; her own day ratings. No threshold, no result wording. See decision 5.
- Status: Awaiting clinician sign-off

### detailed.questions
- Where: the card's "Questions to ask" list (she can change, remove or add) and the file's own page
- Text (each offered only when its count rule holds, docs/plans/pro-insights.md; at most six, the last always offered): I logged heavy flow or flooding on N days in this period. Could we check a blood count and iron, and which treatment options fit my situation? (3+ heavy days, or any flooding) / I logged cramps as moderate or strong on N days in this period. Could it be endometriosis, and how would we check? (6+ days) / My cycles have ranged from A to B days. Could I be in perimenopause, and what does that mean for me? (Perimenopause, spread 7+ days) / Am I a candidate for hormone therapy? If not, what non-hormonal options would you consider? (Perimenopause, 8+ hot-flash days) / I marked N rough nights in this period. Could I be referred for CBT-I[, and are my night sweats part of why I'm not sleeping]? (8+ nights) / In my log, {her strongest pattern}. What could be behind that? / I logged {symptom} on N of the M days I logged between {date} and {date}. What could be behind it? / My cycles in this period ranged from A to B days. What do you make of that range? / (PCOS module on) N of my M complete cycles in this period were longer than 35 days. What does that mean for me? / I marked N rough nights in this period. Could we talk about my sleep? (3 to 7) / This report lists N things I'm taking or trying. Could we go through them together? / If we try something, how will we know in a few months whether it's working? / In the file: Her own questions for this visit. Any that Solia Health suggested came from the counts in this report, and she chose to keep them. / No questions added.
- Sources: the endometriosis, iron, perimenopause, hormone-therapy and CBT-I tails reuse wording already in the free Report's scripts and the Ask library (entries above); the count lead-ins are new. Each restates a count from her log. See decision 1 and docs/plans/pro-insights.md "Clinician review needed before launch".
- Status: Awaiting clinician sign-off

### detailed.patterns
- Where: the detailed report's "Patterns worth discussing" section (Pro) and, in "your" voice, Patterns → What's affecting me (Pro)
- Text: {Symptom} (moderate or strong) came in the 3 days before her period / the first 3 days of her period in N of her last M cycles. / Days after a rough night / a night under 6 hours / 20+ minutes of movement lined up with … more (less) often: A of B days, against C of D … / Heavy flow or flooding was logged on N days in her last 3 cycles, against M in the 3 before. / Her last 3 cycles ran …, a N-day spread; the 3 before ran …, a M-day spread. / These are associations in her own log, not a diagnosis. / Not enough information yet for patterns worth discussing. / Found on her device with the same rules as What's affecting me in the app … Counts only.
- Safety lines added with it: If low moods last two weeks or more, talk to a clinician. If you are thinking about harming yourself, call or text 988 (US) or your local crisis line. / Heart flutters with chest pain, fainting or trouble breathing need care right away: call your local emergency number (911 in the US). (The cramps and flooding lines reuse existing entries.)
- Sources: counts from her own log only; thresholds in src/lib/affecting.js `AFFECT_RULES`, listed for review in docs/plans/pro-insights.md.
- Status: Awaiting clinician sign-off

### detailed.notWired
- Where: not shown to anyone yet
- Text: Device readings — Nightly readings from her connected device, averaged by month on her device. Nights she marked as not usable are left out. Not interpreted; no reference ranges. / Glucose — Readings from her glucose app, as read on her device. Not interpreted; no target range. / This report has a summary of the readings from my glucose app. Is there anything in them you'd want to look at?
- Sources: written and unit-tested, but the app passes no device or glucose-app readings to the file (docs/PRIVACY-AUDIT.md "The detailed report"). For review before they are ever turned on.
- Status: Awaiting clinician sign-off (not in the build's output)

## MedlinePlus health topic summaries (2026-12-21; src/lib/medlineplus.js, src/lib/medlineplusData.js, components/Learn.jsx)
Owner-approved 2026-12-21. Short summaries written by the U.S. National Library of Medicine on MedlinePlus.gov health topic
pages (public domain), copied into the app bundle at build time by `scripts/medlineplus-import.mjs` and shown word for word
(cut at a paragraph boundary when long, with "Shortened here. The full topic is on MedlinePlus.gov."). Reached from You →
Help & about → Learn ("Health topics from MedlinePlus"), from "More on … from MedlinePlus" under the Learn explainers
cycle, fertile, irregular and peri, and under an answer from Ask's written library when her question names a topic (matched
on the device). Never under an urgent answer. Free for everyone.

**State of the bundled text: IMPORTED (real NLM text, no placeholders).** Imported on 2026-12-21 from NLM's official health
topics XML `mplus_topics_2026-12-19.xml` (generated 12/19/2026, 2,033 topics). The XML carries no per-topic review date, so
each summary is dated "Text as of December 19, 2026" (the file's date). Shipping builds now show the section. The text is
NLM's word for word; only whole sections are left out where long (a heading always with its answer, a sentence ending ":"
always with its whole list), and the sheet then says "Shortened here. The full topic is on MedlinePlus.gov.". NLM's own
closing source line (for example "NIH: National Institute of Child Health and Human Development") is shown under the credit.
Please review which topics are offered, where, and how they sit beside the app's own lines; the full bundled text is in
`src/lib/medlineplusData.js`.

| Topic id | MedlinePlus health topic used | Page | Shortened |
| --- | --- | --- | --- |
| menstruation | Menstruation | https://medlineplus.gov/menstruation.html | yes |
| periodpain | Period Pain | https://medlineplus.gov/periodpain.html | yes |
| heavybleeding | Vaginal Bleeding (the XML has no "Heavy Menstrual Bleeding" or "Abnormal Uterine Bleeding" topic) | https://medlineplus.gov/vaginalbleeding.html | no |
| pms | Premenstrual Syndrome | https://medlineplus.gov/premenstrualsyndrome.html | yes |
| endometriosis | Endometriosis | https://medlineplus.gov/endometriosis.html | yes |
| pcos | Polycystic Ovary Syndrome | https://medlineplus.gov/polycysticovarysyndrome.html | yes |
| menopause | Menopause | https://medlineplus.gov/menopause.html | yes |
| birthcontrol | Birth Control (only "What is birth control?": the next section's list of methods is a table, so the summary stops before it) | https://medlineplus.gov/birthcontrol.html | yes |
| pregnancy | Pregnancy | https://medlineplus.gov/pregnancy.html | yes |
| infertility | Infertility | https://medlineplus.gov/infertility.html | yes |
| anemia | Anemia (no "Iron Deficiency Anemia" health topic) | https://medlineplus.gov/anemia.html | no |
| insomnia | Insomnia | https://medlineplus.gov/insomnia.html | yes |
| sleepdisorders | Sleep Disorders | https://medlineplus.gov/sleepdisorders.html | yes |
| fibroids | Uterine Fibroids | https://medlineplus.gov/uterinefibroids.html | yes |

Not imported: Hot flashes / perimenopause (no English health topic titled "Hot Flashes" or "Perimenopause"; the Menopause
summary covers perimenopause).

For the reviewer:
- **Pregnancy** opens with NLM's "You're going to have a baby! It's an exciting time…". Owner decision 2026-12-21: it is
  offered only in the pregnancy experience (listed there first, and matched by Ask only for her), never to someone in
  another stage, trying to conceive, or after a loss. The text can't be reworded. Please confirm that's enough.
- **The "you have" rule.** The app refuses any summary that tells her she has a condition (lib/medlineplus.js
  `MEDLINE_BANNED`). One narrow exception: a conditional "if you have <condition>" (NLM's "If you have PCOS, you usually
  have at least two of these problems:", "If you have anemia, your blood does not carry enough oxygen…") describes the
  condition rather than telling her she has it. Every other banned phrase still applies inside an "if".
- NLM's text is kept as published, typos included ("PMDD much less common than PMS." in Premenstrual Syndrome).

The app's own lines around each summary:
- Credit: Source: MedlinePlus.gov, U.S. National Library of Medicine
- Under it: the page address and "Last updated <date>" (or "Text as of <date>" when the XML gives only its own date)
- This is general information, not a diagnosis. Your clinician can tell you what it means for you.
- Leaves Solia Health and opens medlineplus.gov in your browser. MedlinePlus sees that visit; nothing from your log is sent.
- Solia Health isn't affiliated with or endorsed by the National Library of Medicine.
- List lead: Short summaries from the U.S. National Library of Medicine, built into the app. Reading one sends nothing.
- Under the credit, NLM's closing source line when the summary has one (e.g. "NIH: National Heart, Lung, and Blood Institute")
- Shortened here. The full topic is on MedlinePlus.gov.
- Placeholder note (QA builds only, and only with a placeholder data file; none is bundled now): Not the real summary yet. The National Library of Medicine's text replaces this when the app is built.
- Status: Awaiting clinician sign-off

## Cycle statistics and trends (2026-12-21; src/lib/cycleStats.js, components/CycleStats.jsx, components/Trends.jsx)
Counts and medians from her own log, shown on Body → Cycles and Patterns. No verdict, no normal range, no advice.
- Figures: Typical cycle (median length), Variation (longest minus shortest), Typical period (median count of logged period days), each over the cycles the prediction uses.
- Flow through your period: the usual flow level she logged on each day of her period.
- Your trends: sleep hours, the Pain scale, basal temperature (fertility signs on), resting heart rate and night temperature from a connected device. Weight is never charted and there is no BMI.
- The typical cycle and typical period are medians: the middle value, so one odd cycle does not pull them.
- They use the same cycles as your predictions: your last six finished cycles of 15 to 120 days, minus any you left out.
- A period day is a day you logged bleeding heavier than spotting. Days brought in from another app count too.
- These describe your own log. They are not a diagnosis and not a forecast.
- Appointment PDF line: Period length: typically N days logged (range A–B, over M cycles).


## Pregnancy: week, due date, week-by-week notes and kick counting (2026-12-21; src/lib/pregnancy.js, screens/PregTodayScreen.jsx)

Shown only in the pregnancy experience, free. The week comes only from the due date she gave; with no due date the app
shows no week and asks for one.

### preg.due
- **Where:** registration (Pregnancy step) and You → Profile → About you → Your pregnancy, under the due-date field.
- This is an estimate. If your midwife or doctor gives you a date, from a scan for example, use theirs.
- Counted as 40 weeks (280 days) from that day. Only the due date is kept.
- Past the due date (up to two weeks): A pregnancy can run to 42 weeks. Your care team will plan the next steps with you.
- **Source:** "Pregnancy lasts about 40 weeks, counting from the first day of your last normal period" (Office on Women's Health, Stages of pregnancy, https://womenshealth.gov/pregnancy/youre-pregnant-now-what/stages-pregnancy); births at 42 weeks and beyond are "post term" (NICHD, About Pregnancy, https://www.nichd.nih.gov/health/topics/pregnancy/conditioninfo). Checked 2026-12-28.
- **For the reviewer:** the estimate is not adjusted for cycle length. Is the wording clear enough that her clinician's date wins?
- Status: Awaiting clinician sign-off

### preg.weeknotes
- **Where:** Body → Logs in pregnancy, the "This week" card. One note per week band; the bands are Solia Health's own, set around the points the source pages give.
- **Source (changed 2026-12-28):** F = Office on Women's Health (U.S. Department of Health and Human Services), "Stages of pregnancy", https://womenshealth.gov/pregnancy/youre-pregnant-now-what/stages-pregnancy (page last updated September 26, 2025). N = Eunice Kennedy Shriver National Institute of Child Health and Human Development (NICHD), "About Pregnancy", https://www.nichd.nih.gov/health/topics/pregnancy/conditioninfo (last reviewed 5/29/2024). Both read on 2026-12-28. Each note is Solia Health's own short wording. The only weight given (weeks 35 to 37) is page F's "about 6 to 6½ pounds" at 36 weeks, with kilograms worked out by us. The card names both sources and links to them.
- **Weeks between two points:** page F gives facts at weeks 4 to 5, 8, 12, 16, 20, 24, 32, 36 and 37 to 40 only. Neither page puts fertilization or implantation in a numbered week; the notes for weeks 3 and 4 are placed there by us.
- Under every note: General information about how a pregnancy usually develops. Every pregnancy is different, and your care team knows yours.
- Credit in "About this note": Written by Solia Health from “Stages of pregnancy” (Office on Women's Health, U.S. Department of Health and Human Services) and “About Pregnancy” (National Institute of Child Health and Human Development, U.S. National Institutes of Health), both checked on 28 December 2026. Neither has reviewed or endorsed this app.
- Link and leaving line: Open “Stages of pregnancy” on womenshealth.gov / Leaves Solia Health and opens womenshealth.gov or nichd.nih.gov in your browser. That site sees the visit; nothing from your log is sent.
- **Weeks 0 to 2: Before conception.** Pregnancy is counted from the first day of your last period, so the count starts before conception. That is why your week number is higher than the time since you conceived. [F]
- **Week 3: Conception.** A sperm and an egg meet, and the fertilized egg travels through the fallopian tube to the uterus. [N]
- **Week 4: Settling in.** The fertilized egg settles into the wall of the uterus. It is a cluster of cells that will later form the fetus and the placenta. [N]
- **Week 5: The first structures.** The brain and spinal cord have begun to form, the heart is beginning to form, and small buds appear where the arms and legs will be. [F]
- **Weeks 6 to 7: Early shapes.** The brain, spinal cord and heart have begun to form, and arm and leg buds have appeared. By about week 8 the heart beats with a regular rhythm. [F]
- **Week 8: Arms and legs lengthen.** All the major organs and outer body structures have begun to form. The arms and legs are growing longer, and the heart beats with a regular rhythm. [F]
- **Weeks 9 to 10: From embryo to fetus.** From the end of week 8 the embryo is called a fetus. The umbilical cord can be clearly seen, and the major organs have begun to form. [F]
- **Weeks 11 to 14: Making a fist.** Nerves and muscles begin to work together, and by about week 12 your baby can make a fist. The eyelids close; they stay closed until about week 28. [F]
- **Weeks 15 to 18: Muscle and bone.** Muscle and bone keep forming, and the skeleton becomes more complete. The skin is nearly see-through, and your baby makes sucking motions. [F]
- **Weeks 19 to 21: First flutters.** By about week 20 your baby can hear and swallow, and is more active. You may begin to feel movement, perhaps as a slight fluttering. [F]
- **Week 22: Movement you can feel.** Your baby is more active, and you may be able to feel movement. The eyebrows, eyelashes and nails have formed. [F]
- **Weeks 23 to 25: Storing fat.** The bone marrow begins to make blood cells, taste buds form, and your baby stores fat. The lungs are formed but do not work yet. [F]
- **Week 26: Asleep and awake.** Your baby sleeps and wakes regularly, and the startle reflex has developed. The eyelids stay closed until about week 28. [F]
- **Weeks 27 to 30: Eyes that open.** The eyelids can open from about week 28. By about week 32 the eyes open and close and sense changes in light. [F]
- **Weeks 31 to 34: Growing quickly.** Your baby gains weight quickly. The bones are formed but still soft. The lungs are not fully formed, but practice breathing movements occur. [F]
- **Weeks 35 to 37: Filling out.** Body fat increases. At about 36 weeks a typical weight is 6 to 6½ pounds (2.7 to 2.9 kilograms), and babies vary. [F]
- **Weeks 38 to 40: Close to the due date.** From 39 weeks a pregnancy is called full term, and your baby's organs are ready to work on their own. Most babies are head down for birth. [F]
- **Weeks 41 to 42: Past the due date.** Week 41 is called late term, and 42 weeks or more is called post term. Your care team will talk with you about what happens from here. [N]
- **For the reviewer:** is each note right for its weeks, and calm enough? Please look hard at: when an embryo is called a fetus (page F says the end of week 8 counted from the last period; the earlier source said the end of week 10, and some books count 8 weeks from conception); the regular heart rhythm "by about week 8"; and the weight at 36 weeks.
- **Every note, old and new (2026-12-28):**

| Weeks (old band) | Old note | New note for those weeks | Change |
|---|---|---|---|
| 0 to 2 | Before conception: Pregnancy is counted from the first day of your last period, so in these first two weeks you are not pregnant yet. An egg is usually released around the end of the second week. | Before conception: Pregnancy is counted from the first day of your last period, so the count starts before conception. That is why your week number is higher than the time since you conceived. | changed in substance |
| 3 | Conception: A sperm and an egg meet in the fallopian tube. The fertilized egg divides into a ball of cells as it travels toward the uterus. | Conception: A sperm and an egg meet, and the fertilized egg travels through the fallopian tube to the uterus. | reworded |
| 4 | Settling in: The ball of cells reaches the uterus and attaches to its lining, which is thick and ready to nourish it. | Settling in: The fertilized egg settles into the wall of the uterus. It is a cluster of cells that will later form the fetus and the placenta. | reworded |
| 5 | The major systems begin: This is the start of the embryonic period, when all the major systems and structures develop. The brain, spinal cord and heart begin to form. | The first structures: The brain and spinal cord have begun to form, the heart is beginning to form, and small buds appear where the arms and legs will be. | reworded |
| 6 to 7 | A regular heartbeat: Arm and leg buds start to grow, and the eyes and ears begin to form. The heart keeps growing and now beats at a regular rhythm. | Early shapes: The brain, spinal cord and heart have begun to form, and arm and leg buds have appeared. By about week 8 the heart beats with a regular rhythm. | changed in substance |
| 8 | Arms and legs lengthen: The arms and legs have grown longer, and the hands and feet begin to form. The lungs start to form. | Arms and legs lengthen: All the major organs and outer body structures have begun to form. The arms and legs are growing longer, and the heart beats with a regular rhythm. | changed in substance |
| 9 | Elbows and toes: The arms grow and elbows develop, and the toes can be seen. All of the essential organs have begun to grow. | From embryo to fetus: From the end of week 8 the embryo is called a fetus. The umbilical cord can be clearly seen, and the major organs have begun to form. | changed in substance |
| 10 | From embryo to fetus: The facial features become more distinct and the outer ears take shape. At the end of this week the embryo is called a fetus, the name used until birth. | From embryo to fetus: From the end of week 8 the embryo is called a fetus. The umbilical cord can be clearly seen, and the major organs have begun to form. | changed in substance |
| 11 to 14 | A well-formed face: The face is well formed and the eyelids close; they stay closed until about week 28. Nails appear on the fingers and toes, and your baby can make a fist. | Making a fist: Nerves and muscles begin to work together, and by about week 12 your baby can make a fist. The eyelids close; they stay closed until about week 28. | changed in substance |
| 15 to 18 | Moving and stretching: Muscle and bone keep developing, and the bones become harder. Your baby begins to move and stretch, and makes sucking motions. | Muscle and bone: Muscle and bone keep forming, and the skeleton becomes more complete. The skin is nearly see-through, and your baby makes sucking motions. | changed in substance |
| 19 to 21 | First flutters: Your baby can hear and is more active. You may feel a fluttering low in your abdomen: the first movements you can feel, called quickening. | First flutters: By about week 20 your baby can hear and swallow, and is more active. You may begin to feel movement, perhaps as a slight fluttering. | reworded |
| 22 | Movement you can feel: Eyebrows and lashes appear, and your baby is more active as the muscles develop. You can feel your baby moving. | Movement you can feel: Your baby is more active, and you may be able to feel movement. The eyebrows, eyelashes and nails have formed. | reworded |
| 23 to 25 | Storing fat: The bone marrow begins to make blood cells, the lower airways of the lungs develop, and your baby begins to store fat. | Storing fat: The bone marrow begins to make blood cells, taste buds form, and your baby stores fat. The lungs are formed but do not work yet. | changed in substance |
| 26 | Startling at sounds: All parts of the eyes are developed, and your baby may startle at loud noises. Air sacs form in the lungs, which are not yet ready to work outside the womb. | Asleep and awake: Your baby sleeps and wakes regularly, and the startle reflex has developed. The eyelids stay closed until about week 28. | changed in substance |
| 27 to 30 | A fast-growing brain: The brain grows rapidly, and the nervous system can now control some body functions. The eyelids can open and close. | Eyes that open: The eyelids can open from about week 28. By about week 32 the eyes open and close and sense changes in light. | changed in substance |
| 31 to 34 | Growing quickly: Your baby grows quickly and gains a lot of fat. The bones are fully developed but still soft, and the lungs are not yet fully mature. | Growing quickly: Your baby gains weight quickly. The bones are formed but still soft. The lungs are not fully formed, but practice breathing movements occur. | reworded |
| 35 to 37 | Filling out: Your baby weighs about 5½ pounds (2.5 kilograms) and keeps gaining weight. Sleeping patterns are definite, and the heart and blood vessels are complete. | Filling out: Body fat increases. At about 36 weeks a typical weight is 6 to 6½ pounds (2.7 to 2.9 kilograms), and babies vary. | changed in substance |
| 38 to 40 | Any day now: The fine body hair is mostly gone and the head hair is thicker. By week 40 your baby could be born any day. | Close to the due date: From 39 weeks a pregnancy is called full term, and your baby's organs are ready to work on their own. Most babies are head down for birth. | changed in substance |
| 41 to 42 | Past the due date: A normal pregnancy lasts anywhere from 37 to 42 weeks. Your care team will talk with you about what happens from here. | Past the due date: Week 41 is called late term, and 42 weeks or more is called post term. Your care team will talk with you about what happens from here. | changed in substance |

- Status: Awaiting clinician sign-off

### preg.kicks
- **Where:** Body → Logs in pregnancy, the kick counter card (a tap counter, plus an optional timed count of 10 movements).
- Some care teams ask you to time how long it takes to feel 10 movements. Count the way your own midwife or doctor showed you.
- If your baby's movements slow down, stop or change from their usual pattern, call your maternity unit or care team straight away. Don't wait until tomorrow, and never rely on this counter to tell you that all is well.
- **Source:** none cited in the app. The app gives no threshold (no "10 in 2 hours") and never says a count is normal.
- **For the reviewer:** is "maternity unit or care team" the right wording for US users, and should the timed count be offered before the third trimester?
- Status: Awaiting clinician sign-off

### preg.symptoms
- **Where:** the pregnancy symptom chips. Added 2026-12-21: Leg cramps, Nosebleeds, Stuffy nose, Heart flutters (severity 0 to 3, like the others). Swollen feet and ankles stay under the existing Swelling chip, which keeps its advice: "Sudden or severe swelling — especially with headaches or vision changes — is a call-your-provider-today signal, not a wait-and-see one."
- **For the reviewer:** no new advice text is attached to the four new chips. Should strong Heart flutters or Dizziness carry a "call your provider" line like Swelling does?


## More about today, extra symptoms and birth control (2026-12-21; src/lib/dayMore.js `MORE_COPY`, components/DayMore.jsx)
Owner request 2026-12-21. New optional fields on a cycle or perimenopause day: a pregnancy test result (inside Fertility
signs), the daily pill check (only while her profile says Pill), sex and protection, feeling unwell and her own tags; four
extra symptoms she can add from "Your symptoms" (Ovulation pain, Bladder urgency, Burning when peeing, Breast lump or
change); a wider birth-control list in About you; an optional kind of visit on an appointment. None of the day fields enter
the day score, predictions, weekly counts, the partner message, the AI summary or the doctor summary. Nothing here calls a
result a pregnancy, reads a day as safe or unsafe, or says what to do after a missed pill (unit-tested: `MORE_BANNED`).

### daymore.ptest.pos (shown under a Positive pregnancy test; chip "Next visit")
- Text: A positive home test is worth confirming with a clinician, who can also talk through what comes next. Solia doesn't change anything by itself: if you want the pregnancy view, it's under You → Change stage.
- Status: Awaiting clinician sign-off

### daymore.ptest.neg (shown under a Negative pregnancy test)
- Text: A negative result can come from testing early. If your period stays away, a repeat test in a few days or a word with a clinician can settle it.
- Status: Awaiting clinician sign-off

### daymore.pill.missed (shown when today's pill is marked Missed; chip "Self-care")
- Text: What to do after a missed pill depends on which pill you take. The leaflet in the pack has the steps for yours, and a pharmacist or clinician can tell you.
- Note for the reviewer: deliberately no missed-pill rules (they differ by pill type and by how many were missed).
- Status: Awaiting clinician sign-off

### daymore.sex.note (under the Sex choices)
- Text: For your own record. Solia's fertile-window estimate is not contraception, and a logged day is never read as safe or unsafe.
- Status: Awaiting clinician sign-off

### daymore.unwell.note (under Feeling unwell)
- Text: Being ill can shift a cycle. Marking it helps you read an odd one later.
- Status: Awaiting clinician sign-off

### daymore.sym.brn (shown while "Burning when peeing" has a severity; chip "This week")
- Text: Burning when you pee, especially with needing to go often, is commonly a urinary infection. It usually clears quickly with treatment, so it's worth a call this week. Fever, back or side pain, or blood in your urine mean get seen today.
- Status: Awaiting clinician sign-off

### daymore.sym.lmp (shown while "Breast lump or change" has a severity; chip "Next visit")
- Text: Most breast lumps are not cancer, and breasts often feel lumpier before a period. A lump that is new, or still there after your next period, should be checked by a clinician, so book a visit rather than wait.
- Status: Awaiting clinician sign-off

## Care roadmap and appointments: her own marks, dates, calendar and reminders (2026-12-21; src/lib/schedule.js, components/PlanActions.jsx, screens/MilestonesScreen.jsx)

The schedule itself (spec §7, `PRENATAL`) is unchanged and already listed above. What is new is how it is shown: nothing is marked done for her any more. Each item opens to its existing note, its usual weeks, the calendar dates those weeks fall on for her (counted from her due date, 280 days), and her own mark: done (with the day), scheduled (day and optional time) or skipped. An item whose usual weeks have passed with no mark reads "not marked".
- Under every opened item: Your care team's schedule wins. If they give you a different date, use theirs.
- On an unmarked item past its usual weeks: Its usual time has passed and it isn't marked. If it happened, mark it done. If it isn't for you, skip it. If you're not sure, ask your care team at your next visit.
- On the folate and vaccines item, "Where to get it": From a pharmacy, or ask your care team which one suits you.
- Under it: A place to buy is not medical advice. Check with your care team before starting any supplement.
- The reminder switch (phone only): The day before anything you schedule, and when something on your roadmap comes into its usual time or is about to pass unmarked. The words on your screen never say what it is. Done and skipped items never remind.
- Notification words (never name the item): "You have something planned for tomorrow." / "Something on your care roadmap is coming into its usual time." / "Something on your care roadmap hasn't been marked yet."
- Calendar note: Your calendar may sync to a cloud account or a shared family calendar, so the entry is called “Appointment” unless you tick this. Solia Health sends nothing; the file goes only where you put it.
- Timing of reminders for review: the day before a scheduled item; the day an unmarked item's usual weeks begin; 3 days before they end. Is a reminder that an unmarked item's usual time is about to pass acceptable for every item on the list (for example RhoGAM, which applies only to Rh-negative blood types, and the seasonal RSV vaccine)?
- Status: Awaiting clinician sign-off


## The cycle wheel on Home (2026-12-21; src/lib/cycleWheel.js, components/CycleWheel.jsx)
Home's ring for a cycle the app predicts: one slice per cycle day, from the first day of her last period to the last day her next period is likely to start. It draws only what she logged and what the existing prediction already says (the same likely-start range and estimated fertile window as the Calendar); no new calculation and no new claim. She can move through the days; the centre and a caption describe the selected day.
- Under the wheel, today: Period expected in about N days (±H)
- In the likely-start range: Period likely any day now
- Past it: Later than your usual range
- A day in the likely-start range: Your next period is likely to start around here (an estimate)
- A day in the fertile window: In your estimated fertile window
- Legend: Period logged; Estimated fertile window; Next period likely to start; Today; A day you logged
- Other day lines: Nothing logged. Nothing logged yet today. Nothing predicted for this day. Spotting logged.
- In "The same as text": These are estimates, not a guarantee. Not contraception.
- Status: Awaiting clinician sign-off

## The cycle wheel as a phase ribbon (2026-12-22; src/lib/cycleWheel.js, components/CycleWheel.jsx)
Owner request 2026-12-22: the Home ring becomes one ribbon whose colour follows the cycle phase, with details written on it. Every date and day number still comes from the existing prediction and her own log; no new calculation. New for review: phase names are now written on the ring for the whole cycle (before, only today's phase was named), and the engine's ovulation estimate (the cycle length it uses minus 14 days), which was used only to place the fertile window, is now shown as a mark on one day.
- Phase names round the ring and in the centre: Menstrual; Follicular; Fertile window · est. (short form: Fertile); Luteal. The spans follow the rule the app already uses for today's phase: days 1 to 5 menstrual, then follicular up to the estimated fertile window, the window, then luteal.
- In "The same as text": Phases on the ring, estimated from your cycle length: menstrual days 1 to 5, follicular days 6 to 9, fertile window days 10 to 16, luteal days 17 to 31.
- The ovulation mark (a diamond on one day, only when that day falls inside the estimated fertile window). Legend: Estimated ovulation day. On that day: Ovulation is estimated around this day (an estimate only). In "The same as text": Ovulation is estimated around day 14 (Dec 11): an estimate only.
- Question for review: is showing a single estimated ovulation day acceptable on a calendar-method estimate, with this wording, or should only the window be shown?
- Centre of the ring: Day N; of about L (L is the cycle length the prediction uses); and one of: Period in about N days / Period any day now / Later than usual.
- In "The same as text": This estimate uses a cycle of about 28 days.
- Facts under the ring: Next period likely Dec 24 – Dec 30 (past the range: Next period later than your usual range); Fertile window, estimated Dec 9 – Dec 15; Logged 17 of 24 days.
- Legend additions: Colour follows the estimated phase. Tag on the ring: Today.
- Unchanged: These are estimates, not a guarantee. Not contraception.
- Not built: an "often around now" symptom line. The app has no per-phase symptom pattern for the current day to draw it from honestly.
- Status: Awaiting clinician sign-off

## Kick counter: saving as she taps (2026-12-21; src/lib/pregnancy.js, components/KickCounter.jsx)
The counter now opens from Home's Kicks tile and the "+" sheet as well as Body → Logs, and every tap is saved at once. The reduced-movement line (preg.kicks above) is unchanged and always shown; no threshold is stated.
- Every tap is saved on this device as you go. You can come back and add more all day.
- Kept with today as you tap.
- Undo last tap
- Status: Awaiting clinician sign-off

## The visit report (2026-12-21; src/lib/providerReport.js, components/ProviderReport.jsx)
Patterns → Report now opens with her log as a strip of figures, a few plain sentences and a few charts, and a PDF of the same sections, two pages unless she ticks extra pages (owner, 2026-12-21: curves and a calendar as the lead charts, in soft colour). It draws only what she logged; nothing is interpreted. No verdict words are used, and "unusual" appears only on a cycle the app already marks (the existing rule, unchanged). Sex, pregnancy tests, the pill check, her own tags and "feeling unwell" are never part of it. Readings from a connected device can show in the on-screen Trends and are never drawn into the file.
- Under the title: Your log as a few charts your clinician can read in half a minute. Tap a symptom, a day or a cycle to see what is behind it.
- Figures: Typical cycle (the middle of her complete cycles in the time covered, at most the 6 most recent); Variation (longest minus shortest); Typical period (the middle count of logged period days); Days logged; Range covered. With no cycles tracked: Most logged (the symptom logged on most days).
- A figure that cannot be worked out shows "Not yet" and one of: Needs one complete cycle: two period starts logged. / Needs two complete cycles to compare. / Needs period days logged in a complete cycle. / Needs a symptom logged in this time.
- What the log shows (on screen and at the top of the file; up to four sentences, each a count or a range already shown elsewhere; a sentence is left out when its section is off or its data is thin): The 3 most recent complete cycles in this time ran from 26 to 31 days. / The 2 most recent complete cycles in this time were all 28 days long. / One complete cycle in this time, 29 days long. / Cramps: logged on 12 days, 12 of them moderate or strong; logged most on cycle day 1. (a symptom needs 3 logged days for a sentence; "logged most on cycle day N" is said only when it was logged on that cycle day at least twice) / Bleeding: 12 period days logged, 4 heavy and 0 flooding. / Sleep hours: average 7, from 6 to 8, over 30 values. Under the box: Counts and ranges from your log, in plain words. Nothing here is a finding.
- Where in your cycle (the curves; needs one complete cycle): Each curve lays the cycles in this time over one another, counted from each logged period start. It is higher where the symptom was logged on more days, and it is smoothed across the days either side. The ring marks the cycle day it was logged on most. No cycle phase is named. / The shaded band is your typical period length. Key: higher = logged on more days / the cycle day logged most / your typical period length. On a row: 12 days · most on day 1. Before a complete cycle: The curves need one complete cycle in this time: two period starts logged. Until then this is drawn as squares.
- Day by day (the calendar): One square per day. A bar under the date is a period day, taller for heavier flow; an outlined square is the day a period started. Each symptom has its own shape, and a bigger shape is a stronger day. A day, opened: Mon, Oct 19: a period started; period day, medium flow; Cramps strong. / period day, flow not logged / spotting / nothing to draw / no check-in. Empty: Nothing is logged in these weeks. Only the four most-logged symptoms get a mark; the newest 26 weeks are drawn and earlier weeks are counted.
- Cycle timeline: Each bar is one cycle, from one period start to the next. The small squares are logged period days.
- A cycle, opened: Cycle from D to D: N days. N period days logged, N heavy or flooding. N spotting days. N days brought in from another app. You left this cycle out of predictions. Outside 15 to 120 days, so it is not counted in any figure. Marked unusual by the app: longer than your others. (or "shorter")
- Symptom map, by cycle day: Each square is one cycle day, counted from a logged period start. Its shade is the strongest it was logged on that day; the key shows mild, moderate and strong. No cycle phase is named.
- Symptom map, by week or month (Menopause, or no period start yet): Each square is one week. Its shade is the strongest it was logged in that week; the key shows mild, moderate and strong. / (the same sentence for a month) / No period start is logged yet, so this is drawn by time, not by cycle day.
- A square, opened: Cramps on cycle day 2: logged on 3 days, strongest strong. / not logged.
- A symptom, as text: Cramps: logged on 12 days, 9 of them moderate or strong. Most often on cycle days 1, 2, 3.
- Bleeding: Flow as you logged it, by day of the period. Spotting is counted apart and is not a period day. Counts: Period days; Heavy days; Flooding days; Spotting days; Spotting away from a period (more than two days from a logged period day). No threshold is stated and no count is called heavy or light for her.
- Trends: Each line is its own measure with its own scale, oldest to newest. As text: Pain: 40 values, from 0 to 6 of 10, average 2.4. First 3, latest 1. (first and latest are stated; no direction or judgement word is used)
- Device readings in Trends: This chart is on this screen only. What a connected device adds to the PDF is the Device findings part, and only while that is ticked.
- Medicines: Names, kinds and start dates as you entered them. Not checked for doses or interactions. With Pro and her tick: Marked taken or done on N of M days answered.
- Choose what's included: The sections above are the ones the PDF holds. Anything you switch off is left out of both. / Off unless you turn it on, every time you open this page. / Never in this report: sex, pregnancy tests, the pill check, your own tags and feeling unwell.
- Under the button: Made on this device. Nothing is sent to make it, and it leaves your device only if you share the file yourself. / Everything here is what you logged yourself. It describes your log; it is not a diagnosis. / Pages 1 and 2 keep the newest and most-logged rows, and anything they leave out is counted on the page. Tick Detail pages for the full lists; extra pages come after page 2.
- Empty: Nothing logged in this time yet. Log a day and it shows up here.
- The PDF: header "Solia Health · Visit report", the range and days logged, life stage, "Prepared by the patient from her own log. Not a diagnosis."; a "PATIENT-REPORTED · NOT A DIAGNOSIS" tag; footer on both pages "Patient-reported data · Page N of 2 · Not a diagnosis · Generated <date>". Page 1: figures, What the log shows, the curves (or the squares), cycle lengths as dots, usual flow by period day, her questions, medicines. Page 2: the calendar with its key, bleeding counts, trends (dashed = average), her notes if ticked. The file is in soft colour and no meaning rests on colour: each curve is labelled on its own row, each calendar symptom has its own shape, flow levels step in lightness and are named in the key. Legends: Cycles laid over one another, counted from each logged period start. Higher = logged on more days (smoothed). Ring = the cycle day it was logged on most. / Each dot is one complete cycle. The bar spans the shortest to the longest. / Open ring = a cycle she left out of predictions. / N cycles marked unusual by the app. / Taller and darker = heavier. / A bigger mark is a stronger day. / Lighter to darker: mild, moderate, strong (the strongest logged).
- For review (added with the curves): is "logged most on cycle day N" acceptable wording when it is a plain count over the cycles in the range and says nothing about cause or phase? Is a smoothed curve (each day averaged with its neighbours, 1-2-1) acceptable when the caption says it is smoothed?
- For review: is a one-line "typical cycle" from as few as one complete cycle acceptable when it says how many cycles it stands on? Is "Spotting away from a period" (more than two days from a logged period day) a useful count as defined?
- 2026-12-22, the visit report is the one doctor report: it replaced the free Appointment PDF and the Pro Detailed report (owner request). What those two files held is carried here, in the same words where the words already existed ("Clinician summary" and "Detailed report" above stay as the record of those sentences). Under the lead: The 1-month and 3-month report is free, always.
- Sleep, movement and mood (free, on to start; the old summary's three sentences over the time covered, "your" on screen and "her" in the file): Sleep hours and movement from your logs, rough nights from your check-ins, and mood from your Mind check-ins, in this time.
- Lab values I typed (free, on to start; every test, newest first; page 2 shows up to 5 tests and 3 values each and counts the rest): Values exactly as you typed them, newest first. Not interpreted; no reference ranges.
- Medicines, with the old summary's before and since counts on each row that has a start date: Before and since counts are what changed in your log around each start date, not a judgement of the treatment. In the file: the summary's own line, "Counts from her log before and since each start date: what changed in her log, not a judgement of the treatment."
- My name at the top (free, off to start, never in Anonymous Mode): Your first name is on the top line of the PDF.
- Extra pages (after page 2, each only while ticked): Extra pages / Each one you tick adds pages after page 2, and shows above so you can read it first. / Shown as it prints. The PDF is written for your clinician, so it says "she" and "her". Detail pages: 30-day tables and full lists (free, off to start: recent cycles, symptoms against the 30 days before, the day-score sentence, fertility signs only for Trying to conceive with signs on, every lab value, and the questions and ticked day notes page 2 had no room for). Under the day-score sentence: Solia Health's 0–100 day score, from her symptom severities and her fatigue, pain and mood ratings. Higher is a better day. (The "My meal notes, as counts" page was withdrawn 2026-12-23.) Month-by-month pages (Pro, off to start: the Detailed report's tables by month, "Patterns worth discussing", and the PCOS and POTS parts while those are on). The AI write-up (off to start, only when a saved write-up exists): Your saved write-up goes on its own page, marked as written by the AI. It is copied from this device; nothing is sent to make the PDF. / Apart from the AI write-up, everything here is what you logged yourself. It describes your log; it is not a diagnosis.
- Suggested questions (Pro; the Detailed report's rule-based starter questions, on screen until she adds one to her own list): Suggested from your log / Built from your own counts in this time. One you add joins your questions, where you can remove it. / Add to my questions / In your questions
- Sharing: Share… / the PDF, to Messages, Mail or a portal / Couldn't open the share sheet. Use Download visit report instead
- The old summary's temperature-rise cycle table and skipped-nights line (worked out from a connected device's nightly readings) were first left out, then brought back on 2026-12-22 inside "Device findings" below. Not carried over, on purpose: the old page-1 preview and "What's in it" are gone: the card's own sections are the on-screen version.
- For review (added 2026-12-22): are the before / since counts acceptable beside a medicine's name when the note under them says they are not a judgement of the treatment? Is it acceptable that the screen says "your" where the printed page says "her"?
- Device findings (owner, 2026-12-22: "add device findings if abnormal ... or patient can have option to opt out"; src/lib/deviceFindings.js). Free. Offered only when a connected watch, ring or health app has readings in the time covered; on to start; printed after page 2 while ticked, and page 1 then carries one line: "Device findings, from a connected consumer device: N listed, page 3." / "Device findings, from a connected consumer device: none over the stated thresholds, page 3." The record holds four nightly values and nothing else is read: resting heart rate (bpm), HRV (ms), the device's sleep measure (0–100) and night temperature (°C from the device's own baseline).
  - At the tick: Adds what crossed a stated threshold in your connected device's readings, the temperature-rise cycle table and your skipped nights, as shown above. Switch it off and no device reading is in the PDF. / If you'd rather, leave this off and show your clinician the device maker's own app or report instead.
  - Heading and source line (in the file's voice): Device findings / From a consumer device she connected, read on her device. It is not a medical device and Solia Health does not check its readings. Counts against the stated thresholds, not a diagnosis.
  - Lead: Device readings on N nights in this time. Listed below: only what crossed a stated threshold. / Device readings on N nights in this time. None crossed the thresholds listed below. / Device readings on N nights in this time. 7 nights are needed before anything is listed.
  - Reference thresholds (a count of nights with the extreme value and its date; no condition is named and no word such as "tachycardia" is printed): Resting heart rate above 100 bpm on N of M nights (highest X bpm, date). / Resting heart rate below 50 bpm on N of M nights (lowest X bpm, date). Sources: above 100 bpm, American Heart Association, "Tachycardia: Fast Heart Rate" (a resting adult heart rate over 100 beats per minute), and Page RL et al., 2015 ACC/AHA/HRS Guideline for the Management of Adult Patients With Supraventricular Tachycardia (sinus tachycardia, rate above 100 bpm); below 50 bpm, Kusumoto FM et al., 2018 ACC/AHA/HRS Guideline on the Evaluation and Management of Patients With Bradycardia and Cardiac Conduction Delay (sinus bradycardia, sinus rate below 50 bpm). Both thresholds are defined for awake resting adults; the device's figure is a night-time one, so the part adds: Resting heart rate here is the device's night-time figure; heart rates in sleep are usually lower than daytime ones.
  - Her own range (not a clinical reference; the app's own descriptive rule, needs 14 nights and 3 or more nights over): Resting heart rate more than 2 standard deviations above her own average for this time (A bpm) on N of M nights (highest X bpm, date). / HRV more than 2 standard deviations below her own average for this time (A ms) on N of M nights (lowest X ms, date). / The device's sleep measure (0–100) more than 2 standard deviations below her own average for this time (A) on N of M nights (lowest X, date). / Night temperature more than 1.0 °C above the average of her other nights on N of M nights (highest +X °C from the device's baseline, date). Those nights are left out of the temperature-rise test. No reference range is stated for HRV, the sleep measure or temperature because none is widely accepted for consumer devices.
  - What was checked: Checked: resting heart rate above 100 or below 50 bpm on any night; resting heart rate more than 2 standard deviations above her own average on 3 or more nights; … / Not checked yet: HRV (N nights; the own-average check needs 14).
  - The cycle table (cycles that touch the time covered, only when a cycle has temperature nights; "Auto-tracked" above holds the rule): Cycles and the temperature-rise test: Cycle start, Length, Bleeding days, Temperature rise, Luteal length. / Temperature rise: three nights in a row at least 0.2 °C above the six before, from her wearable's nightly readings, read on her device. An observation consistent with ovulation, not a confirmation.
  - Skipped nights (the count only; her reason, which can be "fever or illness", is never printed): Nights she marked as not usable in this time: N. They are left out of everything here.
  - Under the button, with Device findings on: Apart from the device findings, everything here is what you logged yourself. It describes your log and your device's readings; it is not a diagnosis. / Apart from the device findings and the AI write-up, everything here is what you logged yourself. It describes your log and your device's readings; it is not a diagnosis.
  - For review (pending clinician review, all of it): are 100 and 50 bpm the right thresholds to print against a wearable's night-time resting figure, or should the low one be left out for sleeping heart rates? Is "more than 2 standard deviations from her own average on 3 or more nights" a useful and safe own-range rule? Should a single night above 100 bpm be listed, as it is now? Is it acceptable that with nothing over a threshold the page still says readings were present?
- Status: Awaiting clinician sign-off

## Cycle reminders: period coming, fertile window, daily pill (2026-12-22; src/lib/cycleReminders.js, components/CycleReminders.jsx)
Owner request 2026-12-22. Three optional reminders, each off until she turns it on (You → Check-ins and reminders → Cycle reminders). Every date comes from the prediction the app already shows; nothing new is calculated. Period: My Cycle, Trying to Conceive and Perimenopause, only while the estimate says the period is still ahead. Fertile window: My Cycle and Trying to Conceive only. Pill: only while About you says Pill. Never in pregnancy or after menopause. The pill reminder does not check which pill she takes and gives no missed-pill rule.
- Settings rows: Period coming / A few days before the first likely day of your next period. Fertile window / Before your estimated fertile window begins. An estimate, not contraception. Daily pill / Every day at the time you choose. Shown because About you says Pill.
- With no estimate: Solia has no period estimate right now, so there is nothing to time yet. It starts once there is one.
- On the lock screen, by default (nothing about her body): A note from Solia.
- On the lock screen, only if she ticks "Show what it's about on the lock screen": Your period is likely in about 2 days. An estimate. / Your estimated fertile window begins in about 1 day. An estimate, not contraception. / Time for today's pill.
- On Home while one is due: the existing headline "Period likely Dec 23 – Dec 31." / Your estimated fertile window begins around Dec 8. An estimate, not contraception. / Today's pill isn't marked yet. (button: Open today's check-in)
- For review: is "Time for today's pill." acceptable for every pill type, given that it is only a time she chose and says nothing about a missed or late pill? Should the fertile-window reminder be withheld while About you says a hormonal method (the app already shows the estimated window to those users, labelled as an estimate)? Is "begins in about N days" acceptable for an estimated window?
- Status: Awaiting clinician sign-off

## Pregnancy week by week (2026-12-23; src/lib/pregWeeks.js, components/PregWeekCard.jsx)

Shown on Pregnancy → Body as the "This week" card, and for any other week through the ‹ › buttons. Only shown when she has given a due date.

**Encyclopedia pages no longer used (2026-12-28).** Until this date the week notes and the lines below were checked against, and credited to, pages of a medical encyclopedia that appears on MedlinePlus but belongs to a private publisher and is licensed for use on MedlinePlus. The wording was our own, but the owner asked for sources that are free to use and safe to cite, so no pregnancy line relies on those pages any more. Every line was checked again, on 2026-12-28, against the U.S. federal pages below. Office on Women's Health pages state that their material is "free of copyright restrictions" and that citing the source is appreciated. NICHD is part of the U.S. National Institutes of Health. A fact that none of these pages states was changed to what they do state, or removed; nothing was filled in from memory. www.cdc.gov refused our requests that day, so no CDC page was used.

**Where the content comes from (checked 2026-12-28).** The letter in brackets after each line names the page. A source check is not a clinical sign-off: the tick boxes are still yours.

| Key | Publisher | Page | URL |
|---|---|---|---|
| F | Office on Women's Health (U.S. Department of Health and Human Services) | Stages of pregnancy | https://womenshealth.gov/pregnancy/youre-pregnant-now-what/stages-pregnancy |
| S | Office on Women's Health (U.S. Department of Health and Human Services) | Body changes and discomforts | https://womenshealth.gov/pregnancy/youre-pregnant-now-what/body-changes-and-discomforts |
| P | Office on Women's Health (U.S. Department of Health and Human Services) | Prenatal care and tests | https://womenshealth.gov/pregnancy/youre-pregnant-now-what/prenatal-care-and-tests |
| H | Office on Women's Health (U.S. Department of Health and Human Services) | Staying healthy and safe | https://womenshealth.gov/pregnancy/youre-pregnant-now-what/staying-healthy-and-safe |
| L | Office on Women's Health (U.S. Department of Health and Human Services) | Labor and birth | https://womenshealth.gov/pregnancy/childbirth-and-beyond/labor-and-birth |
| N | NICHD (U.S. National Institutes of Health) | About Pregnancy | https://www.nichd.nih.gov/health/topics/pregnancy/conditioninfo |

**What the check found, per field.**
- **Length (changed 2026-12-28, owner: replace the lengths with U.S. government figures):** every length is one the Office on Women's Health states on page F, read again on 2026-12-28 (page last updated September 26, 2025). The page gives a length at nine points only. A week between two points shows the **next** point's figure and names the week it is for ("By about week 24: ..."); in the point's own week the line says "At about week ..."; weeks 37 to 42 show the length at birth; weeks 0 to 3 show none. Nothing was worked out for the weeks between. The page's own units come first; the centimetres are Solia Health's arithmetic, rounded to whole centimetres (one decimal under 2 inches). NICHD "About Pregnancy" and the MedlinePlus topic pages "Pregnancy" and "Fetal Health and Development" were read the same day and state no length. See "Lengths: week, figure shown, source sentence" below.
- **Weight (changed 2026-12-28):** week 41 shows page F's range at birth, "At birth: 6 pounds 2 ounces to 9 pounds 2 ounces (2.8 to 4.1 kg)" (the kilograms are ours). The week note above the card states the same office's "6 to 6½ pounds" at about 36 weeks, so the card adds none on weeks 35 to 37. Weeks 14 to 34 and 38 to 40 show the WHO Fetal Growth Charts weight, unchanged; see "Typical weight: WHO chart, US cross-check" at the end of this section. Page F also gives a weight at each of its points; those are not shown, so that a card has one weight.
- **Measuring convention:** page F does not say how its lengths are measured, so the card does not either, and "About this note" says so.
- **NHS figures and the Open Government Licence credit removed (2026-12-28).** From 2026-12-24 the lengths on weeks 4 to 40 and the weight on week 41 came from the NHS week-by-week guide, credited with the Open Government Licence sentence. Those page addresses were found on 2026-12-28 to forward to another site whose own terms reserve all rights and do not allow commercial use without a licence. The owner chose to replace the figures rather than rely on the licence. All of them, the licence sentence and the licence link are gone from this card. **The question for counsel about crediting them is closed: resolved by removal.** (The licence is still used elsewhere: the Library's UK sources and "My pregnancy has ended". Those were not part of this change and still need counsel's view.)
- **Developing lines:** from pages F and N. Those pages give facts at a few points only, so a line for a week before such a point says "by about week N"; some facts repeat in neighbouring weeks.
- **May-notice lines:** pages F, S, P and H describe what is common in pregnancy or in a trimester, not in a single week; page F gives the first fluttering at about 20 weeks. The lines are placed in a matching part of pregnancy and the card says they describe that part of pregnancy, not the week. The movement line is firmer than page P, which says to call if the baby moves less than normal and "right away" if not moving at all: ours says straight away for both, to match the kick counter's own warning.
- **"Often offered around now":** read from the care roadmap (§ Care roadmap), not written here and not changed. Checked 2026-12-28 against page P, NICHD "What happens during prenatal visits?" (https://www.nichd.nih.gov/health/topics/preconceptioncare/conditioninfo/prenatal-visits), and the MedlinePlus lab-test pages "Prenatal Cell-Free DNA Screening" (https://medlineplus.gov/lab-tests/prenatal-cell-free-dna-screening/) and "Sonogram" (https://medlineplus.gov/lab-tests/sonogram/). Supported: a first visit after the eighth week; cell-free DNA from week 10; the quad screen at 15 to 20 weeks; the anatomy ultrasound at 18 to 22 weeks; glucose screening "usually between 24 and 28 weeks" (NICHD; page P says 26 to 28); the whooping cough vaccine at 27 to 36 weeks; the group B strep test at 36 to 37 weeks; weekly visits from week 36. **Not covered by these pages, still unverified:** the dating scan's weeks (8 to 12), RhoGAM at 28 weeks, the RSV vaccine (32 to 36), extra monitoring from 41 weeks and induction timing at 41 to 42.
- **Drawing:** the soft form grows by the same small step every week (changed 2026-12-28; it used the removed lengths). It stands for time passing, not a length.
- **"To ask at your next visit":** questions, not statements; not source-checked.

Questions for the clinician:
1. Is each line acceptable where it is placed? The symptom lines come from pages about a trimester or pregnancy in general.
2. Does any "may notice" line need a "call your care team" line beside it (for example leg swelling, shortness of breath, vaginal discharge)?
3. Is every "to ask at your next visit" question a reasonable one to put to a midwife or doctor at that point?
4. Is it clear and acceptable that a week between two of page F's points shows the next one, for example "By about week 24: about 12 inches (30 cm)" in week 23? Page F goes from about 6 inches at 20 weeks to about 12 inches at 24 weeks without saying how either is measured; does the card need a line about that?
5. Is each household-object comparison in the table a fair, inoffensive one for its length?

Fixed wording on the card:
- Typical length
- Typical weight
- A typical figure, not a measurement of your pregnancy. Babies vary, and your care team's measurements are the ones that count.
- Source: Office on Women's Health (U.S. Department of Health and Human Services)
- Sources: Office on Women's Health (U.S. Department of Health and Human Services) and National Institute of Child Health and Human Development (U.S. National Institutes of Health) (on weeks whose lines use page N)
- Length: Office on Women's Health (U.S. Department of Health and Human Services), “Stages of pregnancy”.
- Length and weight: Office on Women's Health (U.S. Department of Health and Human Services), “Stages of pregnancy”. (week 41)
- What is usually developing
- What you may notice
- Common, not a checklist: you may have none of these. Anything that worries you is worth a call to your care team.
- To ask at your next visit
- Often offered around now
- From your care roadmap. What you are offered, and when, is for you and your care team to decide.
- The week notes and the lines under “More about” are Solia Health’s own wording, checked on 28 December 2026 against “Stages of pregnancy” and these U.S. government pages:
- The lengths, and the weight range at birth on week 41, are the ones the Office on Women's Health gives on its page “Stages of pregnancy”, read on 28 December 2026. That page gives a length at about weeks 4 to 5, 8, 12, 16, 20, 24, 32 and 36, and at birth. In the weeks between, the card shows the next one and says which week it is for. The page doesn't say how the lengths are measured. The metric figures and the comparisons are Solia Health's own; the Office on Women's Health has not reviewed or endorsed this app. The lines about symptoms describe what is common in that part of pregnancy, not what will happen in a given week. Nothing on this card is worked out from anything you logged, and nothing is sent anywhere.
- At about week {N}: {length} / By about week {N}: {length} / At birth: {length}
- That is about as long as {object}.

| Week | Developing | May notice | To ask | Size shown, our comparison | OK? |
|---|---|---|---|---|---|
| 0 to 3 | Pregnancy is counted from the first day of the last period, so the count starts before conception. [F]<br>Once an egg is fertilised, it travels through the fallopian tube to the uterus. [N] | A period that has stopped is a clear sign of pregnancy. [F] | Is there anything I should start or stop now that I am pregnant? | none | ☐ |
| 4 | Early on, the fertilised egg settles into the wall of the uterus. [N]<br>That cluster of cells will later form the fetus and the placenta. [N] | A period that has stopped is a clear sign of pregnancy. [F]<br>Some people feel tired or queasy; others feel no discomfort at all. [F] | When would you like to see me for a first visit? | At about weeks 4 to 5: one twenty-fifth of an inch (1 mm); no comparison [F] | ☐ |
| 5 | The brain and spinal cord have begun to form. [F]<br>The heart begins to form, and arm and leg buds appear. [F] | Tiredness is common in the first few months. [S]<br>Needing to pass urine more often is common early on. [F] | Which of my regular medicines and supplements should I keep taking? | At about weeks 4 to 5: one twenty-fifth of an inch (1 mm); no comparison [F] | ☐ |
| 6 | Arm and leg buds have appeared. [F]<br>By about week 8, the heart beats with a regular rhythm. [F] | Morning sickness is common early on; if nausea or vomiting is severe or constant, call your midwife or doctor. [S]<br>Breasts may feel tender and swollen. [F] | What can I do if I can't keep food or drink down? | By about week 8: nearly 1 inch (2.5 cm); "That is about as long as a postage stamp." [F] | ☐ |
| 7 | By about week 8, fingers and toes have begun to form. [F]<br>By about week 8, the eyelids have formed. [F] | Needing to pass urine more often is common early on. [F]<br>Tiredness is common in the first few months. [S] | Which symptoms should make me call you between visits? | By about week 8: nearly 1 inch (2.5 cm); "That is about as long as a postage stamp." [F] | ☐ |
| 8 | All the major organs and outer body structures have begun to form. [F]<br>The arms and legs are growing longer, and fingers and toes have begun to form. [F] | Constipation is common in pregnancy, as digestion slows down. [S]<br>Tiredness is common in the first few months. [S] | Which blood tests will you do at my first visit, and what are they for? | At about week 8: nearly 1 inch (2.5 cm); "That is about as long as a postage stamp." [F] | ☐ |
| 9 | From the end of week 8 the embryo is called a fetus. [F]<br>The heart beats with a regular rhythm. [F] | Feeling dizzy or lightheaded can happen; if you feel faint and have bleeding or tummy pain, call your midwife or doctor. [S]<br>Heartburn can happen, as digestion slows down. [S] | Is a dating scan planned, and when? | By about week 12: about 3 inches (8 cm); "That is about as long as a lipstick tube." [F] | ☐ |
| 10 | The umbilical cord can be clearly seen. [F]<br>The major organs have begun to form. [F] | Tiredness is common in the first few months. [S]<br>Needing to pass urine more often is common early on. [F] | What screening tests are available to me, and are they optional? | By about week 12: about 3 inches (8 cm); "That is about as long as a lipstick tube." [F] | ☐ |
| 11 | By about week 12, the nerves and muscles begin to work together. [F]<br>By about week 12, the eyelids close; they stay closed until about week 28. [F] | Nosebleeds and a stuffy nose are common in pregnancy. [S]<br>Constipation is common in pregnancy. [S] | How much activity and exercise is right for me now? | By about week 12: about 3 inches (8 cm); "That is about as long as a lipstick tube." [F] | ☐ |
| 12 | The fingers can curl into a fist. [F]<br>The eyelids close; they stay closed until about week 28. [F] | Heartburn can happen, as digestion slows down. [S]<br>Cravings, or going off certain foods, are common early on. [F] | What did my first scan and blood tests show? | At about week 12: about 3 inches (8 cm); "That is about as long as a lipstick tube." [F] | ☐ |
| 13 | The nerves and muscles have begun to work together. [F]<br>Growth of the head has slowed, and the body is much longer. [F] | Nausea and tiredness often ease in the second trimester. [F]<br>Aches in the back, belly, groin or thighs can appear. [F] | Is there anything in my history that changes how often you want to see me? | By about week 16: about 4 to 5 inches (10 to 13 cm); "That is about as long as a pocket comb." [F] | ☐ |
| 14 | By about week 16, muscle and bone are forming a more complete skeleton. [F]<br>The eyelids stay closed until about week 28. [F] | Nosebleeds can happen in pregnancy. [S]<br>Gums may swell and bleed more easily. [H] | Which vaccines do you recommend in pregnancy, and when? | By about week 16: about 4 to 5 inches (10 to 13 cm); "That is about as long as a pocket comb." [F] | ☐ |
| 15 | Muscle and bone keep developing. [F]<br>By about week 16, the mouth makes sucking motions. [F] | Heartburn can happen, as digestion slows down. [S]<br>Constipation is common in pregnancy. [S] | Should I see a dentist during pregnancy? | By about week 16: about 4 to 5 inches (10 to 13 cm); "That is about as long as a pocket comb." [F] | ☐ |
| 16 | The skin is forming and is nearly see-through. [F]<br>The mouth makes sucking motions. [F] | Back pain and other aches are common in the second trimester. [F]<br>Stretch marks can appear on the belly, breasts, thighs or bottom. [F] | When should I expect to feel movement, given my history? | At about week 16: about 4 to 5 inches (10 to 13 cm); "That is about as long as a pocket comb." [F] | ☐ |
| 17 | Muscle and bone keep forming a more complete skeleton. [F]<br>The first stool, called meconium, is developing in the gut. [F] | Mild swelling of the ankles, hands or face can happen; if it is sudden or extreme, call your midwife or doctor. [F]<br>Veins in the legs can become larger (varicose veins). [S] | What sleeping positions do you suggest as I get bigger? | By about week 20: about 6 inches (15 cm); "That is about as long as a banknote." [F] | ☐ |
| 18 | The skin is almost transparent. [F]<br>By about week 20, the eyebrows, eyelashes and nails have formed. [F] | Heartburn can happen, as digestion slows down. [S]<br>Some people leak a little urine when they cough or sneeze. [S] | When is my anatomy scan, and what does it look at? | By about week 20: about 6 inches (15 cm); "That is about as long as a banknote." [F] | ☐ |
| 19 | By about week 20, hearing and swallowing are possible. [F]<br>Movement becomes more active. [F] | A slight fluttering may be the first movement you feel. [F]<br>Back pain and other aches are common in the second trimester. [F] | What can I do for back or pelvic pain? | By about week 20: about 6 inches (15 cm); "That is about as long as a banknote." [F] | ☐ |
| 20 | Hearing and swallowing are now possible. [F]<br>Fine, downy hair (lanugo) and a waxy coating (vernix) cover the skin. [F] | You may begin to feel movement around now, perhaps as a slight fluttering. [F]<br>Heartburn can happen, as digestion slows down. [S] | Were all parts of the anatomy scan seen clearly, or is a repeat needed? | At about week 20: about 6 inches (15 cm); "That is about as long as a banknote." [F] | ☐ |
| 21 | Movement is more active. [F]<br>The eyebrows, eyelashes and nails have formed. [F] | Movement may be felt as a slight fluttering. [F]<br>Mild swelling of the ankles, hands or face can happen; if it is sudden or extreme, call your midwife or doctor. [F] | How much swelling is expected, and what kind should I report? | By about week 24: about 12 inches (30 cm); "That is about as long as a school ruler." [F] | ☐ |
| 22 | Fine, downy hair and a waxy coating protect the skin forming underneath. [F]<br>By about week 24, taste buds form on the tongue. [F] | Movement is usually felt before the second trimester ends. [F]<br>Constipation is common in pregnancy. [S] | What should I know about the signs of early labour? | By about week 24: about 12 inches (30 cm); "That is about as long as a school ruler." [F] | ☐ |
| 23 | By about week 24, the bone marrow begins to make blood cells. [F]<br>By about week 24, fingerprints and footprints have formed. [N] | Back pain and other aches are common in the second trimester. [F]<br>Some people leak a little urine when they cough or sneeze. [S] | How do I tell practice tightenings from labour? | By about week 24: about 12 inches (30 cm); "That is about as long as a school ruler." [F] | ☐ |
| 24 | Fat is being stored. [F]<br>The lungs are formed but do not work yet. [F] | Heartburn can happen, as digestion slows down. [S]<br>Swollen veins in the rectum (haemorrhoids) can appear in pregnancy. [S] | When is my glucose screening, and how should I prepare? | At about week 24: about 12 inches (30 cm); "That is about as long as a school ruler." [F] | ☐ |
| 25 | The bone marrow is making blood cells. [F]<br>There are regular times of sleeping and waking. [N] | Mild swelling of the ankles, hands or face can happen; if it is sudden or extreme, call your midwife or doctor. [F]<br>Nosebleeds and a stuffy nose are common in pregnancy. [S] | Which heartburn remedies are safe for me? | By about week 32: about 15 to 17 inches (38 to 43 cm); "That is about as long as a sofa cushion." [F] | ☐ |
| 26 | The hand and startle reflexes have developed. [F]<br>Real hair is growing on the head. [F] | Leg cramps can happen, usually at night. [S]<br>Constipation is common in pregnancy. [S] | What does my blood pressure look like so far? | By about week 32: about 15 to 17 inches (38 to 43 cm); "That is about as long as a sofa cushion." [F] | ☐ |
| 27 | By about week 28, the eyelids can open. [F]<br>There are regular times of sleeping and waking. [N] | Veins in the legs can become larger (varicose veins). [S]<br>Heartburn can happen, as digestion slows down. [S] | Which vaccines are due in the third trimester? | By about week 32: about 15 to 17 inches (38 to 43 cm); "That is about as long as a sofa cushion." [F] | ☐ |
| 28 | The eyelids can open from about now. [F]<br>Fat is being stored. [F] | From week 28, get to know the usual movement; if it slows down or stops, call your midwife or doctor straight away. [P]<br>Back pain and other aches are common in the second trimester. [F] | What should I do, and whom do I call, if the movements change? | By about week 32: about 15 to 17 inches (38 to 43 cm); "That is about as long as a sofa cushion." [F] | ☐ |
| 29 | By about week 32, the eyes sense changes in light. [F]<br>By about week 32, minerals such as iron and calcium begin to be stored. [F] | Heartburn is common in the third trimester. [F]<br>Trouble sleeping is common in the third trimester. [F] | How often will my visits be from here? | By about week 32: about 15 to 17 inches (38 to 43 cm); "That is about as long as a sofa cushion." [F] | ☐ |
| 30 | By about week 32, the eyes can open and close. [N]<br>By about week 32, practice breathing movements occur. [F] | Shortness of breath is common in the later weeks, as the baby takes up more room. [F]<br>Constipation is common in pregnancy. [S] | Is my iron level where you want it? | By about week 32: about 15 to 17 inches (38 to 43 cm); "That is about as long as a sofa cushion." [F] | ☐ |
| 31 | Weight gain is quick in these weeks. [F]<br>By about week 32, the bones are formed but still soft. [F] | If movement slows down or stops, call your midwife or doctor straight away. [P]<br>Some people leak a little urine when they cough or sneeze. [S] | Would pelvic floor exercises help me, and how do I do them? | By about week 32: about 15 to 17 inches (38 to 43 cm); "That is about as long as a sofa cushion." [F] | ☐ |
| 32 | The bones are formed but still soft. [F]<br>Practice breathing movements occur, but the lungs are not fully formed. [F] | Swelling may be more noticeable as birth gets closer; if it is sudden, call your midwife or doctor. [S]<br>Tiredness often returns in the third trimester. [S] | What are my options for where and how to give birth? | At about week 32: about 15 to 17 inches (38 to 43 cm); "That is about as long as a sofa cushion." [F] | ☐ |
| 33 | The eyes sense changes in light. [F]<br>Weight gain is quick in these weeks. [F] | If movement slows down or stops, call your midwife or doctor straight away. [P]<br>Heartburn is common in the third trimester. [F] | Which kinds of swelling or headache should I report straight away? | By about week 36: about 16 to 19 inches (41 to 48 cm); "That is about as long as a computer keyboard." [F] | ☐ |
| 34 | Iron and calcium are being stored. [F]<br>The fine, downy hair begins to fall off. [F] | Back pain can carry on into the third trimester. [F]<br>Swollen veins in the rectum (haemorrhoids) can appear in pregnancy. [S] | What pain relief choices will I have in labour? | By about week 36: about 16 to 19 inches (41 to 48 cm); "That is about as long as a computer keyboard." [F] | ☐ |
| 35 | By about week 36, body fat has increased. [F]<br>The fine, downy hair has begun to fall off. [F] | Shortness of breath is common in the later weeks, as the baby takes up more room. [F]<br>Tiredness often returns in the third trimester. [S] | When should I come in or call once contractions start? | By about week 36: about 16 to 19 inches (41 to 48 cm); "That is about as long as a computer keyboard." [F] | ☐ |
| 36 | Body fat is increasing. [F]<br>The waxy coating on the skin gets thicker. [F] | Needing to pass urine even more often is common in the later weeks. [F]<br>If movement slows down or stops, call your midwife or doctor straight away. [P] | Which way is the baby lying, and does it matter yet? | At about week 36: about 16 to 19 inches (41 to 48 cm); "That is about as long as a computer keyboard." [F] | ☐ |
| 37 | Weeks 37 and 38 are called early term. [N]<br>The baby may turn head down as the due date gets closer. [F] | Heartburn is common in the third trimester. [F]<br>If movement slows down or stops, call your midwife or doctor straight away. [P] | What are the signs that my waters have broken? | At birth: 19 to 21 inches (48 to 53 cm); "That is about as long as a bed pillow's short side." [F] | ☐ |
| 38 | The lungs, brain and liver are still finishing their development. [N]<br>Full term begins at 39 weeks. [F] | Tiredness often returns in the third trimester. [S]<br>Needing to pass urine even more often is common in the later weeks. [F] | What happens if I go past my due date? | At birth: 19 to 21 inches (48 to 53 cm); "That is about as long as a bed pillow's short side." [F] | ☐ |
| 39 | From 39 weeks a pregnancy is called full term. [F]<br>The organs are ready to work on their own. [F] | Swelling may be more noticeable as birth gets closer; if it is sudden, call your midwife or doctor. [S]<br>If movement slows down or stops, call your midwife or doctor straight away. [P] | Who should I call, at any hour, when I think labour has started? | At birth: 19 to 21 inches (48 to 53 cm); "That is about as long as a bed pillow's short side." [F] | ☐ |
| 40 | Pregnancy lasts about 40 weeks, counted from the first day of the last period. [F]<br>Most babies are head down for birth. [F] | If movement slows down or stops, call your midwife or doctor straight away. [P]<br>Tiredness often returns in the third trimester. [S] | What is the plan if labour has not started in the next week? | At birth: 19 to 21 inches (48 to 53 cm); "That is about as long as a bed pillow's short side." [F] | ☐ |
| 41 | Week 41 is called late term, and 42 weeks or more is called post term. [N]<br>Starting labour (induction) is often considered when a pregnancy goes past its due date. [L] | If movement slows down or stops, call your midwife or doctor straight away. [P]<br>Tiredness often returns in the third trimester. [S] | What monitoring do you suggest now, and when would you offer induction? | At birth: 19 to 21 inches (48 to 53 cm); "That is about as long as a bed pillow's short side."; weight At birth: 6 pounds 2 ounces to 9 pounds 2 ounces (2.8 to 4.1 kg) [F] | ☐ |

### Lengths: week, figure shown, source sentence (2026-12-28)

All from page F, "Stages of pregnancy", Office on Women's Health, read 2026-12-28. The comparisons are Solia Health's own; the size of each object is ours and a unit test holds it to the figure.

| Weeks on the card | Figure shown | Heading on page F | Sentence on page F | Our comparison (object's size) | OK? |
|---|---|---|---|---|---|
| 4, 5 | one twenty-fifth of an inch (1 mm) | At four to five weeks | "Your baby is now an embryo and one-twenty-fifth inch long." | none | ☐ |
| 6, 7 (By); 8 (At) | nearly 1 inch (2.5 cm) | At eight weeks | "Your baby is nearly 1 inch long and weighs less than one-eighth ounce." | a postage stamp (2.5 cm) | ☐ |
| 9 to 11 (By); 12 (At) | about 3 inches (8 cm) | At 12 weeks | "Now, at about 3 inches long, your baby weighs almost an ounce." | a lipstick tube (7.5 cm) | ☐ |
| 13 to 15 (By); 16 (At) | about 4 to 5 inches (10 to 13 cm) | At 16 weeks | "Your baby reaches a length of about 4 to 5 inches and weighs almost 3 ounces." | a pocket comb (12 cm) | ☐ |
| 17 to 19 (By); 20 (At) | about 6 inches (15 cm) | At 20 weeks | "Now halfway through your pregnancy, your baby is about 6 inches long and weighs about 9 ounces." | a banknote (15.5 cm) | ☐ |
| 21 to 23 (By); 24 (At) | about 12 inches (30 cm) | At 24 weeks | "Now at about 12 inches long, your baby weighs about 1½ pounds." | a school ruler (30 cm) | ☐ |
| 25 to 31 (By); 32 (At) | about 15 to 17 inches (38 to 43 cm) | At 32 weeks | "Now, your baby is about 15 to 17 inches long and weighs about 4 to 4½ pounds." | a sofa cushion (40 cm) | ☐ |
| 33 to 35 (By); 36 (At) | about 16 to 19 inches (41 to 48 cm) | At 36 weeks | "Your baby is about 16 to 19 inches long and weighs about 6 to 6½ pounds." | a computer keyboard (44 cm) | ☐ |
| 37 to 42 | 19 to 21 inches (48 to 53 cm) | Weeks 37–40 | "At birth, your baby may weigh somewhere between 6 pounds 2 ounces and 9 pounds 2 ounces and be 19 to 21 inches long." | a bed pillow's short side (50 cm) | ☐ |
| 41, 42 (weight) | 6 pounds 2 ounces to 9 pounds 2 ounces (2.8 to 4.1 kg) | Weeks 37–40 | "At birth, your baby may weigh somewhere between 6 pounds 2 ounces and 9 pounds 2 ounces and be 19 to 21 inches long." | none | ☐ |

**Removed on 2026-12-28:**
- The separate typical length on each week from 4 to 40, and the weight range on week 41, all taken from the NHS week-by-week guide.
- "head to bottom" and "head to heel" beside the length, and the sentence in "About this note" about the jump at week 20.
- The Open Government Licence sentence and link on this card.
- The comparisons that belonged to the removed lengths: a pinhead; the lead of a pencil, across; a small bead; a shirt button; a small coin; a paperclip; a tea light candle; a house key; a bank card, end to end; a bar of soap; a teaspoon; a ballpoint pen; a tablet computer's long side; a dinner plate; a sheet of writing paper, top to bottom; a wooden spoon; a shoebox; a violin's body; a laptop, side to side; a large chopping board; a bowling pin; a coat hanger; a place mat's long side; a tabloid newspaper page, top to bottom; a rolling pin with its handles; a small backpack; a large pizza box, side to side; a soprano ukulele; a small cabin bag.

**Kept, now beside a figure they are true of:** a postage stamp; a lipstick tube; a pocket comb; a banknote; a school ruler; a sofa cushion; a computer keyboard; a bed pillow's short side.

**For the clinician:** page F's lengths and the WHO weights come from different sources and are shown on the same card. In weeks 37 to 40 the length is the one at birth, while the weight is the WHO estimate for that week.

### What changed in these lines on 2026-12-28

109 different lines before: 16 kept word for word, 26 reworded with the same fact, 34 changed in substance, 33 removed. There are 111 different lines now. The questions to ask and the WHO weights did not change. The lengths and comparisons changed later the same day (table above).

**Removed: none of the pages used states it.**

| Week | Removed line |
|---|---|
| 0 to 3 | In weeks 1 and 2, pregnancy has not yet begun. |
| 4 | It is early: a heartbeat usually cannot be heard or seen on a scan until at least week 6 or 7. |
| 5 | The digestive tract starts to form. |
| 6 | Some people feel short of breath at times in early pregnancy. |
| 7 | Tissue grows that will become the spine and other bones. |
| 8 | The lungs start to form. |
| 9, 12, 16 | There may be more vaginal discharge in pregnancy. |
| 10 | Facial features become more distinct. |
| 11 | The face is well formed. |
| 13 | The limbs are long and thin. |
| 13 | The liver is making red blood cells. |
| 13 | The need to pass urine so often may lessen as the uterus rises. |
| 14 | Tooth buds for the baby teeth appear. |
| 16 | Movements such as stretching begin. |
| 18 | The liver and pancreas produce secretions. |
| 20 | Movement and floating around continue. |
| 22 | Activity increases as the muscles develop. |
| 23, 24 | The lower airways of the lungs develop. |
| 26 | All parts of the eyes are developed. |
| 27 | The brain grows rapidly. |
| 27, 30 | The nervous system can control some body functions. |
| 28 | The lungs begin to make surfactant, which helps the air sacs fill with air after birth. |
| 28 | There are periods of activity and periods of quiet. |
| 29 | The brain keeps growing rapidly. |
| 29 | Movements are mostly rolling and squirming, with a few strong kicks. |
| 36 | The heart and blood vessels are complete. |
| 36 | Muscles and bones are fully developed. |
| 37 | The skin is less wrinkled as fat forms under it. |
| 38 | Head hair is coarser and thicker. |
| 39 | Fingernails may reach past the fingertips. |
| 39 | Small breast buds are present in both sexes. |
| 40 | Birth could happen any day now. |
| 40 | It has been 38 weeks since conception. |

**Changed in substance.**

| Week | Old line | New line |
|---|---|---|
| 0 to 3 | Pregnancy is counted from the first day of the last period, so the first two weeks come before conception. | Pregnancy is counted from the first day of the last period, so the count starts before conception. |
| 0 to 3 | Around week 3 a fertilised egg divides into a ball of cells as it travels toward the uterus. | Once an egg is fertilised, it travels through the fallopian tube to the uterus. (week number and cell division dropped) |
| 4 | An inner group of cells will become the embryo, and an outer group the membranes that nourish and protect it. | That cluster of cells will later form the fetus and the placenta. |
| 6 | The heart beats at a regular rhythm. | By about week 8, the heart beats with a regular rhythm. (was stated for week 6) |
| 7 | The eyes and ears begin to form. | By about week 8, the eyelids have formed. (ears dropped) |
| 8 | Hands and feet begin to form. | The arms and legs are growing longer, and fingers and toes have begun to form. |
| 9 | Elbows develop and toes can be seen. | By about week 8, fingers and toes have begun to form. (elbows dropped; now on week 7) |
| 10 | From the end of this week the embryo is called a fetus. | From the end of week 8 the embryo is called a fetus. (was week 10) |
| 11, 25 | Nosebleeds or bleeding gums can happen in pregnancy. | Nosebleeds and a stuffy nose are common in pregnancy. (gums stay on week 14) |
| 12 | Nails appear on the fingers and toes. | By about week 20, the eyebrows, eyelashes and nails have formed. (was week 12) |
| 13 | Most people feel tired in the first few months, then again toward the end. | Nausea and tiredness often ease in the second trimester. |
| 14 | The head is large, about half of the total size. | Growth of the head has slowed, and the body is much longer. ("half of the total size" dropped) |
| 15 | The bones become harder. | By about week 16, muscle and bone are forming a more complete skeleton. ("harder" dropped) |
| 17 | Fine hair called lanugo grows on the head. | Fine, downy hair (lanugo) and a waxy coating (vernix) cover the skin. (was week 17, now week 20) |
| 17 | Bones keep getting harder. | Muscle and bone keep forming a more complete skeleton. ("harder" dropped) |
| 17, 21, 25 | Swelling in the legs is common in pregnancy. | Mild swelling of the ankles, hands or face can happen; if it is sudden or extreme, call your midwife or doctor. (call line added) |
| 20 | First movements are often felt as a fluttering in weeks 19 to 21. | You may begin to feel movement around now, perhaps as a slight fluttering. (week range dropped) |
| 22 | Movement can be felt. | Movement is usually felt before the second trimester ends. |
| 23 | The bone marrow begins to make blood cells. | By about week 24, the bone marrow begins to make blood cells. (week moved from 23 to about 24) |
| 26 | Air sacs form in the lungs, which are still not ready to work outside the womb. | The lungs are formed but do not work yet. (air sacs dropped) |
| 26 | Loud noises may be followed by a startle. | The hand and startle reflexes have developed. (loud noise dropped) |
| 29 | The breathing system is still immature. | By about week 32, practice breathing movements occur. / Practice breathing movements occur, but the lungs are not fully formed. |
| 29, 33, 37 | Heartburn and low back pain are common in the third trimester. | Heartburn is common in the third trimester. (back pain now its own line on week 34) |
| 31, 37, 39, 40, 41 | Movement is usually still felt often through the day; if it suddenly seems less, call your midwife or doctor. | If movement slows down or stops, call your midwife or doctor straight away. ("still felt often through the day" dropped; urgency raised to match the kick counter) |
| 32, 33 | A lot of fat is being gained. | Weight gain is quick in these weeks. ("fat" dropped) |
| 32, 36, 39 | Swelling in the legs may increase as birth gets closer. | Swelling may be more noticeable as birth gets closer; if it is sudden, call your midwife or doctor. (call line added) |
| 33 | The pattern of movement can feel different from earlier on; if it suddenly seems less, call your midwife or doctor. | If movement slows down or stops, call your midwife or doctor straight away. ("can feel different" dropped) |
| 34 | Iron, calcium and phosphorus begin to be stored. | Iron and calcium are being stored. (phosphorus dropped) |
| 35 | Weight keeps rising, while length changes little from here. | By about week 36, body fat has increased. (statement about length dropped) |
| 35 | Sleeping patterns are definite. | There are regular times of sleeping and waking. (was week 35, now weeks 25 and 27) |
| 36 | As the baby moves down into the pelvis, the need to pass urine becomes much more frequent. | Needing to pass urine even more often is common in the later weeks. (baby moving down dropped) |
| 37, 41 | A normal pregnancy lasts anywhere from 37 to 42 weeks. | Weeks 37 and 38 are called early term. / Week 41 is called late term, and 42 weeks or more is called post term. |
| 38 | The fine body hair is gone except on the upper arms and shoulders. | The fine, downy hair begins to fall off. (where it remains dropped; now from week 34) |
| 41 | Extra tests to check on the baby may be done when a pregnancy goes past 40 weeks. | Starting labour (induction) is often considered when a pregnancy goes past its due date. (extra tests dropped here; the care roadmap still lists them) |

**Reworded, same fact.**

| Week | Old line | New line |
|---|---|---|
| 4 | The ball of cells settles into the lining of the uterus. | Early on, the fertilised egg settles into the wall of the uterus. |
| 5 | The brain, spinal cord and heart begin to develop. | The brain and spinal cord have begun to form. / The heart begins to form, and arm and leg buds appear. |
| 6 | Arm and leg buds start to grow. | Arm and leg buds have appeared. |
| 6 | Morning sickness is something to raise at an early visit; a lot of nausea and vomiting is a reason to call. | Morning sickness is common early on; if nausea or vomiting is severe or constant, call your midwife or doctor. |
| 9 | All of the essential organs have begun to grow. | All the major organs and outer body structures have begun to form. |
| 9, 12, 15, 18, 20, 24, 27 | Heartburn can happen, as food stays longer in the stomach. | Heartburn can happen, as digestion slows down. |
| 14 | Gums may bleed more easily. | Gums may swell and bleed more easily. |
| 16 | Sucking motions begin. | The mouth makes sucking motions. |
| 16, 19, 23 | Back pain and other aches are common topics at second-trimester visits. | Back pain and other aches are common in the second trimester. |
| 19, 20 | Hearing develops in weeks 19 to 21. | By about week 20, hearing and swallowing are possible. / Hearing and swallowing are now possible. |
| 19 | A fluttering low in the abdomen may be the first movements you feel. | A slight fluttering may be the first movement you feel. |
| 21 | Swallowing is possible by about the end of this week. | By about week 20, hearing and swallowing are possible. |
| 21 | Movement may be felt as a fluttering low in the abdomen. | Movement may be felt as a slight fluttering. |
| 22 | Eyebrows and lashes appear. | The eyebrows, eyelashes and nails have formed. |
| 24 | Fat begins to be stored. | Fat is being stored. |
| 28, 30 | The eyelids can open and close. | The eyelids can open from about now. / By about week 32, the eyes can open and close. |
| 28, 32 | Tiredness often increases in the third trimester. | Tiredness often returns in the third trimester. |
| 30 | Shortness of breath can return in the later weeks. | Shortness of breath is common in the later weeks, as the baby takes up more room. |
| 31, 34 | Growth is quick in these weeks. | Weight gain is quick in these weeks. |
| 31 | The bones are fully developed but still soft. | The bones are formed but still soft. |
| 32 | Rhythmic breathing occurs, but the lungs are not fully mature. | Practice breathing movements occur, but the lungs are not fully formed. |
| 33 | Rhythmic breathing occurs. | By about week 32, practice breathing movements occur. |
| 34 | Low back pain is common in the third trimester. | Back pain can carry on into the third trimester. |
| 35 | Shortness of breath is common in the later weeks, as the uterus takes up more room. | Shortness of breath is common in the later weeks, as the baby takes up more room. |
| 35, 38, 40, 41 | Most people feel tired again toward the end. | Tiredness often returns in the third trimester. |
| 38 | Passing urine often, a little at a time, is common close to birth. | Needing to pass urine even more often is common in the later weeks. |

**Where the pages differ, for the clinician:**
1. An embryo is called a fetus at the end of week 8 (page F); the earlier text said the end of week 10.
2. A regular heart rhythm is given at 8 weeks (page F); the earlier text said weeks 6 to 7.
3. The bones are "fully formed, but still soft" at 32 weeks (page F) or "almost fully formed" (page N); the card says "formed but still soft".
4. The eyes open at about week 28 on page F and are listed as opening and closing at 32 weeks on both pages.

### Typical weight: WHO chart, US cross-check (2026-12-24)

Owner request 2026-12-24: add US data and weights. What was read that day, and what the card now does:

- **Shown on the card (weeks 14 to 34 and 38 to 40):** the estimated fetal weight from Table 11 ("Growth chart for estimated fetal weight regardless of fetal sex") of Kiserud T, Piaggio G, Carroli G, Widmer M, Carvalho J, Neerup Jensen L, et al. (2017) The World Health Organization Fetal Growth Charts: A Multinational Longitudinal Study of Ultrasound Biometric Measurements and Estimated Fetal Weight. PLoS Med 14(1): e1002220, https://doi.org/10.1371/journal.pmed.1002220 (read at https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1002220). Open access under the Creative Commons Attribution License (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/). The table covers weeks 14 to 40. Its two published corrections (PLoS Med 14(3): e1002284 and 18(1): e1003526) concern Fig 1 and Tables 12 and 13, not Table 11. The study followed 1,387 low-risk pregnancies in ten countries (none of them the United States), so it is an international chart, not a US one.
- **How it is shown:** the 50th percentile as "about N g", the 10th and 90th as "Most are between …", with ounces and pounds added by Solia Health. The word "percentile" is not used, and nothing about small or large for dates.
- **US data, cross-check only:** Buck Louis GM, Grewal J, Albert PS, et al. Racial/ethnic standards for fetal growth: the NICHD Fetal Growth Studies. Am J Obstet Gynecol 2015;213(4):449.e1-449.e41, read as the author manuscript at https://pmc.ncbi.nlm.nih.gov/articles/PMC4584427/ (NIH public access; not an open licence, so no figure from it is reused in the app). It gives estimated fetal weight only as four separate standards by race and ethnicity, so nothing from it is shown; the column below is the lowest and highest of the four 50th percentiles for that week.
- **One weight per card:** the WHO chart on weeks 14 to 34 and 38 to 40. None on weeks 35 to 37, where the week note above the card already states the Office on Women's Health's 6 to 6½ pounds (2.7 to 2.9 kilograms) at about 36 weeks (the WHO chart's middle figures there are 2,527 g, 2,745 g and 2,966 g, all within 15% of the note's range). Week 41, which the chart does not reach, shows page F's range at birth (changed 2026-12-28). Weeks 4 to 13 show no weight: the chart starts at week 14.
- **Week counting:** the chart's "gestational age (weeks)" row is shown on the card for the same numbered week ("Week 22" is 22 weeks and 0 to 6 days). The paper does not say on the page read whether a row means exact or completed weeks; a clinician should confirm the row-to-week match.
- **Not from UpToDate or JAMA:** nothing in the app is taken from either. The last column is for the clinician to tick after checking a week against UpToDate by hand.

Questions for the clinician:
1. Is an international (WHO) estimated-weight chart acceptable for a mostly US audience, given the US study publishes only race-specific standards?
2. Is "Most are between …" (the 10th to 90th) a fair, calm way to show the spread? Would you rather the card showed the middle figure only?
3. Should weeks 35 to 37 show the chart's weight and the week note lose its weight at about 36 weeks (which needs the note reworded)?
4. Does the chart's week row match how the card numbers weeks?

Fixed wording on the card (new):
- An estimate worked out from ultrasound measurements, not a weight on a scale.
- How growth is going is for your care team to read, from their own measurements over time.
- Weight: WHO Fetal Growth Charts, Kiserud and others, PLOS Medicine 2017, CC BY 4.0.
- Typical figures, not a measurement of your pregnancy. Babies vary, and your care team's measurements are the ones that count.
- The weight shown on weeks 14 to 34 and 38 to 40 is the middle estimated fetal weight for that week, with the range most fall in, from Table 11 of: Kiserud T, Piaggio G, Carroli G, Widmer M, Carvalho J, Neerup Jensen L, et al. (2017) The World Health Organization Fetal Growth Charts: A Multinational Longitudinal Study of Ultrasound Biometric Measurements and Estimated Fetal Weight. PLoS Med 14(1): e1002220. It is an open access article under the Creative Commons Attribution License (CC BY 4.0). Solia Health added the ounces and pounds and wrote the wording; the authors and the World Health Organization have not reviewed or endorsed this app. The study followed pregnancies in ten countries, so the figures are international, not from any one country.
- Most are between {10th} and {90th} ({ounces and pounds}).

A flag marks a week where the US range's nearest end is more than 15% from the WHO middle figure, or (weeks 35 to 37) where the week note's nearest end is.

| Week | Length shown (page F) | WHO weight shown | WHO range shown | US (NICHD) 50th, lowest to highest of four standards | Flag | Checked against UpToDate (clinician) |
|---|---|---|---|---|---|---|
| 4 | At about weeks 4 to 5: one twenty-fifth of an inch (1 mm) | none |  | not read (chart shown starts at week 14) |  | ☐ |
| 5 | At about weeks 4 to 5: one twenty-fifth of an inch (1 mm) | none |  | not read (chart shown starts at week 14) |  | ☐ |
| 6 | By about week 8: nearly 1 inch (2.5 cm) | none |  | not read (chart shown starts at week 14) |  | ☐ |
| 7 | By about week 8: nearly 1 inch (2.5 cm) | none |  | not read (chart shown starts at week 14) |  | ☐ |
| 8 | At about week 8: nearly 1 inch (2.5 cm) | none |  | not read (chart shown starts at week 14) |  | ☐ |
| 9 | By about week 12: about 3 inches (8 cm) | none |  | not read (chart shown starts at week 14) |  | ☐ |
| 10 | By about week 12: about 3 inches (8 cm) | none |  | not read (chart shown starts at week 14) |  | ☐ |
| 11 | By about week 12: about 3 inches (8 cm) | none |  | not read (chart shown starts at week 14) |  | ☐ |
| 12 | At about week 12: about 3 inches (8 cm) | none |  | not read (chart shown starts at week 14) |  | ☐ |
| 13 | By about week 16: about 4 to 5 inches (10 to 13 cm) | none |  | not read (chart shown starts at week 14) |  | ☐ |
| 14 | By about week 16: about 4 to 5 inches (10 to 13 cm) | about 90 g (3.2 oz) | Most are between 78 g and 104 g (2.8 oz and 3.7 oz). | 83 to 89 g |  | ☐ |
| 15 | By about week 16: about 4 to 5 inches (10 to 13 cm) | about 114 g (4 oz) | Most are between 99 g and 132 g (3.5 oz and 4.7 oz). | 108 to 114 g |  | ☐ |
| 16 | At about week 16: about 4 to 5 inches (10 to 13 cm) | about 144 g (5.1 oz) | Most are between 124 g and 166 g (4.4 oz and 5.9 oz). | 138 to 144 g |  | ☐ |
| 17 | By about week 20: about 6 inches (15 cm) | about 179 g (6.3 oz) | Most are between 155 g and 207 g (5.5 oz and 7.3 oz). | 173 to 180 g |  | ☐ |
| 18 | By about week 20: about 6 inches (15 cm) | about 222 g (7.8 oz) | Most are between 192 g and 255 g (6.8 oz and 9 oz). | 215 to 222 g |  | ☐ |
| 19 | By about week 20: about 6 inches (15 cm) | about 272 g (9.6 oz) | Most are between 235 g and 313 g (8.3 oz and 11 oz). | 264 to 273 g |  | ☐ |
| 20 | At about week 20: about 6 inches (15 cm) | about 330 g (12 oz) | Most are between 286 g and 380 g (10 oz and 13 oz). | 320 to 332 g |  | ☐ |
| 21 | By about week 24: about 12 inches (30 cm) | about 398 g (14 oz) | Most are between 345 g and 458 g (12 oz and 1 lb). | 385 to 401 g |  | ☐ |
| 22 | By about week 24: about 12 inches (30 cm) | about 476 g (1 lb 1 oz) | Most are between 412 g and 548 g (15 oz and 1 lb 3 oz). | 458 to 479 g |  | ☐ |
| 23 | By about week 24: about 12 inches (30 cm) | about 565 g (1 lb 4 oz) | Most are between 489 g and 650 g (1 lb 1 oz and 1 lb 7 oz). | 541 to 569 g |  | ☐ |
| 24 | At about week 24: about 12 inches (30 cm) | about 665 g (1 lb 7 oz) | Most are between 576 g and 765 g (1 lb 4 oz and 1 lb 11 oz). | 634 to 671 g |  | ☐ |
| 25 | By about week 32: about 15 to 17 inches (38 to 43 cm) | about 778 g (1 lb 11 oz) | Most are between 673 g and 894 g (1 lb 8 oz and 2 lb). | 740 to 785 g |  | ☐ |
| 26 | By about week 32: about 15 to 17 inches (38 to 43 cm) | about 902 g (2 lb) | Most are between 780 g and 1,038 g (1 lb 12 oz and 2 lb 5 oz). | 859 to 911 g |  | ☐ |
| 27 | By about week 32: about 15 to 17 inches (38 to 43 cm) | about 1,039 g (2 lb 5 oz) | Most are between 898 g and 1,196 g (2 lb and 2 lb 10 oz). | 990 to 1,052 g |  | ☐ |
| 28 | By about week 32: about 15 to 17 inches (38 to 43 cm) | about 1,189 g (2 lb 10 oz) | Most are between 1,026 g and 1,368 g (2 lb 4 oz and 3 lb). | 1,136 to 1,205 g |  | ☐ |
| 29 | By about week 32: about 15 to 17 inches (38 to 43 cm) | about 1,350 g (3 lb) | Most are between 1,165 g and 1,554 g (2 lb 9 oz and 3 lb 7 oz). | 1,293 to 1,373 g |  | ☐ |
| 30 | By about week 32: about 15 to 17 inches (38 to 43 cm) | about 1,523 g (3 lb 6 oz) | Most are between 1,313 g and 1,753 g (2 lb 14 oz and 3 lb 14 oz). | 1,463 to 1,555 g |  | ☐ |
| 31 | By about week 32: about 15 to 17 inches (38 to 43 cm) | about 1,707 g (3 lb 12 oz) | Most are between 1,470 g and 1,964 g (3 lb 4 oz and 4 lb 5 oz). | 1,642 to 1,750 g |  | ☐ |
| 32 | At about week 32: about 15 to 17 inches (38 to 43 cm) | about 1,901 g (4 lb 3 oz) | Most are between 1,635 g and 2,187 g (3 lb 10 oz and 4 lb 13 oz). | 1,830 to 1,958 g |  | ☐ |
| 33 | By about week 36: about 16 to 19 inches (41 to 48 cm) | about 2,103 g (4 lb 10 oz) | Most are between 1,807 g and 2,419 g (4 lb and 5 lb 5 oz). | 2,026 to 2,178 g |  | ☐ |
| 34 | By about week 36: about 16 to 19 inches (41 to 48 cm) | about 2,312 g (5 lb 2 oz) | Most are between 1,985 g and 2,659 g (4 lb 6 oz and 5 lb 14 oz). | 2,229 to 2,404 g |  | ☐ |
| 35 | By about week 36: about 16 to 19 inches (41 to 48 cm) | not shown (chart: 2,527 g; week note: 2.7 to 2.9 kg at about 36 weeks) | not shown (chart: 2,167 to 2,904 g) | 2,438 to 2,634 g |  | ☐ |
| 36 | At about week 36: about 16 to 19 inches (41 to 48 cm) | not shown (chart: 2,745 g; week note: 2.7 to 2.9 kg at about 36 weeks) | not shown (chart: 2,352 to 3,153 g) | 2,653 to 2,862 g |  | ☐ |
| 37 | At birth: 19 to 21 inches (48 to 53 cm) | not shown (chart: 2,966 g; week note: 2.7 to 2.9 kg at about 36 weeks) | not shown (chart: 2,537 to 3,403 g) | 2,855 to 3,084 g |  | ☐ |
| 38 | At birth: 19 to 21 inches (48 to 53 cm) | about 3,186 g (7 lb) | Most are between 2,723 g and 3,652 g (6 lb and 8 lb 1 oz). | 3,054 to 3,299 g |  | ☐ |
| 39 | At birth: 19 to 21 inches (48 to 53 cm) | about 3,403 g (7 lb 8 oz) | Most are between 2,905 g and 3,897 g (6 lb 6 oz and 8 lb 9 oz). | 3,260 to 3,505 g |  | ☐ |
| 40 | At birth: 19 to 21 inches (48 to 53 cm) | about 3,617 g (8 lb) | Most are between 3,084 g and 4,135 g (6 lb 13 oz and 9 lb 2 oz). | 3,434 to 3,702 g |  | ☐ |
| 41 | At birth: 19 to 21 inches (48 to 53 cm) | At birth: 6 pounds 2 ounces to 9 pounds 2 ounces (2.8 to 4.1 kg) (page F) |  | not read (chart shown starts at week 14) |  | ☐ |

## My pregnancy has ended (2026-12-24; src/lib/pregEnd.js, components/PregnancyEnd.jsx)

Opened only by her, from You → Your profile, beside the due date, or on the stage questions. The app never asks how the
pregnancy ended, so the same safety wording is shown after a loss, a birth or an abortion: please check that each line is
right for all three. A source check is not a clinical sign-off. Re-sourced 2026-12-30: every page below is a U.S. government
page read that day, with no copyright notice or third-party credit on the text used. What changed is in "My pregnancy has
ended and Learn sources (2026-12-30)".

- W1 Pregnancy loss, Office on Women's Health, womenshealth.gov/pregnancy/youre-pregnant-now-what/pregnancy-loss (updated February 22, 2021)
- W2 Recovering from birth, Office on Women's Health, womenshealth.gov/pregnancy/childbirth-and-beyond/recovering-birth (updated September 26, 2025)
- W3 Period problems, Office on Women's Health, womenshealth.gov/menstrual-cycle/period-problems (updated December 7, 2026)
- W4 Postpartum depression, Office on Women's Health, womenshealth.gov/mental-health/mental-health-conditions/postpartum-depression (updated October 17, 2023)
- N1 How Do Health Care Providers Diagnose and Treat Pregnancy Loss (Before 20 Weeks of Pregnancy)?, NICHD, nichd.nih.gov/health/topics/pregnancyloss/conditioninfo/diagnosed (reviewed September 1, 2017)
- N2 Perinatal Depression, NIMH, nimh.nih.gov/health/publications/perinatal-depression (revised 2023)
- N3 What are the symptoms of preeclampsia, eclampsia, & HELLP syndrome?, NICHD, nichd.nih.gov/health/topics/preeclampsia/conditioninfo/symptoms
- MedlinePlus health topic pages, U.S. National Library of Medicine (medlineplus.gov/…): M1 miscarriage.html (updated July 2, 2025) · M2 stillbirth.html (July 17, 2025) · M3 postpartumdepression.html (December 9, 2025) · M4 suicide.html (April 22, 2024) · M5 ectopicpregnancy.html (June 17, 2025) · M6 highbloodpressureinpregnancy.html (May 29, 2024) · M7 deepveinthrombosis.html (November 20, 2025) · M8 pulmonaryembolism.html (August 3, 2026) · M9 postpartumcare.html (July 30, 2024) · M10 chestpain.html (August 24, 2025)

The wording is Solia's own. The credit on screen names the four offices and says they have not reviewed or endorsed the app.

| Care and support wording | Checked against | OK |
|---|---|---|
| Get medical help right away for very heavy bleeding, severe pain, chest pain, trouble breathing, or if you feel faint. | N1, M5, M8, M10 | ☐ |
| When to get medical help | Solia's wording | ☐ |
| Call your local emergency number (911 in the US, 999 in the UK) if you have: | Solia's wording; 911 is in M3, N1 and N2. **999 is not on a page we may use: please confirm** | ☐ |
| Very heavy bleeding, such as soaking through a pad in an hour or less | W3 (a pad or more every one to two hours is a reason to call a doctor), N1 (calls it heavy at two maxi pads an hour for two hours). Solia's line asks for help sooner than N1 does: please confirm | ☐ |
| Bleeding with severe belly pain, or pain in your shoulder | M5 (belly pain, shoulder pain, vaginal bleeding), N1 (severe lower belly pain) | ☐ |
| Fainting, or feeling like you will | M5 (dizzy or faint), M8 (fainting) | ☐ |
| Chest pain or trouble breathing | M8 (the risk is highest for about six weeks after a birth), M10, M6 (trouble breathing) | ☐ |
| Thoughts of harming yourself, and you're in danger now | M3, M4, N2 | ☐ |
| Contact your doctor, midwife or clinic right away if you have: | Solia's wording | ☐ |
| A fever, or discharge that smells bad | N1. **N1 says to call 911 for these after treatment for a loss (see below): please decide the tier** | ☐ |
| Bleeding that gets heavier instead of lighter, or doesn't stop | W2 (bleeding gets lighter until it goes away after a few weeks). "Heavier instead of lighter" follows from this but is not stated: please confirm | ☐ |
| Pain, swelling, warmth or redness in one leg | M7 | ☐ |
| A bad or lasting headache, changes in your vision, or vomiting | M6 (a headache that does not go away, blurred vision or spots; can start after delivery), N3 (severe headache, vision problems, nausea and vomiting) | ☐ |
| Pain that keeps going or gets worse, or anything else that worries you | N1 (pain is a risk after a loss; severe pain is an emergency), M1 (talk to your provider if something is worrying you) | ☐ |
| In the UK you can also call 111 for urgent advice. | **No U.S. government page supports this. Kept because it is a safety line: please confirm** | ☐ |
| This is general information, not a diagnosis. Your care team knows you, so ask them about anything here. | Solia's wording | ☐ |
| Someone to talk to | Solia's wording | ☐ |
| Sadness and low mood can follow the end of any pregnancy. If they don't lift, or they make daily life hard, tell your care team. | W1, W2, W4, M1, M2, N2 | ☐ |
| If you have had a loss | Solia's wording | ☐ |
| These services support people after pregnancy or baby loss. | Solia's wording | ☐ |
| Outside the US and UK, ask your doctor or midwife for a local support line. In an emergency, call your local emergency number. | Solia's wording (added 2026-12-31, after the lines in both lists) | ☐ |
| Sources, all U.S. government: the Office on Women's Health (“Recovering from birth”, “Pregnancy loss”, “Period problems”), the National Institute of Child Health and Human Development (“Pregnancy Loss”), the National Institute of Mental Health (“Perinatal Depression”), and MedlinePlus health topics from the National Library of Medicine. | Solia's wording | ☐ |
| The wording is our own, and these offices have not reviewed or endorsed this app. | Solia's wording | ☐ |
| Predictions stay off until you log a new period. Bleeding in the first weeks may not be a period. If you log it, choose Spotting so it isn't counted as one. | M9 (bleeding off and on for up to six weeks after a birth), W2 (a period could return in six to eight weeks, or sooner), N1 (bleeding with a loss) | ☐ |

| Line | Number | Page it was checked against | OK |
|---|---|---|---|
| 988 Suicide & Crisis Lifeline (US, call or text) | 988 | M3, M4, N2, W4 (M3, N2 and W4 read again 2026-12-31) | ☐ |
| National Maternal Mental Health Hotline (US, call or text, for support during and after pregnancy) | 1-833-852-6262 | N2, W4 (read 2026-12-31; added that day, in both lists) | ☐ |
| Samaritans (UK, day or night) | 116 123 | Not on a U.S. government page; the charity's own site can't be opened from here: **please confirm before release** | ☐ |
| Shout (UK, text the word SHOUT) | 85258 | Not on a U.S. government page; the charity's own site can't be opened from here: **please confirm before release** | ☐ |
| Miscarriage UK (UK helpline) | 0303 003 6464 | Not on a U.S. government page; the charity's own site can't be opened from here: **please confirm before release** | ☐ |
| Tommy's (UK, for anyone affected by baby loss) | 0800 0147 800 | Not on a U.S. government page; the charity's own site can't be opened from here: **please confirm before release** | ☐ |

**Links under the credit:** Recovering from birth, on womenshealth.gov (W2) · Care after a pregnancy loss, on nichd.nih.gov (N1).

**Link under "If you have had a loss", added 2026-12-31:** US support after a pregnancy loss, listed on nichd.nih.gov.

**Not in the app:** a US phone line only for pregnancy loss (no page we could read gives a number for one; see "US help lines
(2026-12-31)").

Every other sentence of the setting:

- My pregnancy has ended
- Turns off weeks, sizes and your due date.
- My pregnancy has ended
- This turns off pregnancy tracking. You don't need to give a reason, and you can undo it.
- It stays on this device, and in an encrypted backup if you save one.
- What stops now
- Weeks, sizes and your due date
- Kick counts and pregnancy milestones
- Pregnancy reminders on this phone
- Pregnancy and fertility products in the Shop
- What is kept
- Nothing you logged is deleted. It moves out of sight, into this part of your profile.
- Appointments you added yourself stay under Home. Pregnancy checkups from the roadmap are hidden.
- If you added dates to your phone's own calendar, they stay there until you remove them.
- The date it ended (optional)
- Leave it empty if you'd rather not say. Solia Health then uses today.
- Turn off pregnancy tracking
- Cancel
- Pregnancy tracking is off
- What should Solia Health follow now?
- There's no rush. You can choose later in You → Your profile.
- My Cycle
- Periods and how you feel
- Perimenopause
- Changing cycles, sleep and hot flashes
- Not now
- Log how you feel, or nothing at all
- Other choices
- Since my pregnancy ended
- What you logged, support, and undo.
- Not chosen yet
- Choose what to follow whenever you like. There's no rush.
- Choose what to follow
- What you logged in pregnancy
- You didn't log any days in pregnancy.
- Check-in
- Undo: turn pregnancy tracking back on
- Your due date and weeks come back. Anything you logged since then is kept.
- Take this off my profile
- Your entries stay in your record and backups, but this page and undo go away.
- Pregnancy tracking is back on
- Taken off your profile
- Okay. Choose whenever you like.
- Here when you want it
- Log how you feel, or nothing at all.
- No predictions for now
- They start again after you log a new period.
- No predictions for now. They start again after you log a new period. Earlier periods aren't used.

## Library: pregnancy and trying-to-conceive sources (2026-12-30)
The five Pregnancy topics and the five Trying to conceive topics (src/lib/library/preg.js, src/lib/library/ttc.js) no longer
rest on any UK health service page. Every sentence that cited one was checked again on 30 December 2026 against US
government pages, or against the ACOG pages and papers named below, then kept, reworded or removed. Source numbers in the ten
sections were redone in order of first use. **None of this has been reviewed by a clinician yet.**

"Behm and colleagues" is a paper by authors at the Centers for Disease Control and Prevention. Its Table 1 lists the urgent
maternal warning signs, which were written by an outside council, so the facts are cited and the words are ours.

### Please check these first
1. **library.your-babys-movements, 24 weeks.** "You are 24 weeks and have not felt your baby move yet. Call today." is kept as
   a safety line. The source given says only to speak up when something seems unusual. No US government page read names a week.
2. **library.your-babys-movements, near labor.** "Movements should not fade as labor gets near, or during labor." The paper
   (read as an excerpt) covers late pregnancy. Nothing read covers labor itself. One US government page says movements get
   less forceful near the end.
3. **"Call now, even at night"** and "Call even in the middle of the night". The sources say to get care right away. The time
   of day is our wording. "Call again if it happens again" is also kept without a source that says it.
4. **Counting movements.** One US government page tells everyone to track movement from 28 weeks and to call below 10 in two
   hours. The CDC paper says no number is normal and a change is what matters. We say both, and that a change comes first.
   The old line "You do not have to count unless your care team asks you to" was removed because it went against the first page.
5. **Home heartbeat monitors.** The advice not to use one rests on one paper, read as an excerpt, that says home devices
   cannot replace a clinician's check. That a normal count cannot prove a baby is well is a caution kept without a direct source.
6. **library.sleep-in-pregnancy, which side.** We say left or right is fine from 28 weeks, from pooled studies. One US
   government page suggests the left side. No US government page read gives the 28-week advice.
7. **library.sleep-in-pregnancy, itching.** The liver-condition source supports severe itch and itchy palms and soles. It does
   not say the itch is worse at night. The line is kept as it was.
8. **library.back-pain-in-pregnancy, "Call 911" lines.** Numbness, weakness, and loss of bladder or bowel control rest on a
   government page about spinal cord injury and on one review read as an abstract. Please confirm the list and "Call 911".
9. **library.help-getting-pregnant, fertility treatment warnings.** Belly swelling, trouble breathing and passing less urine
   are in the paper cited. "Very thirsty" and swelling "anywhere else" are kept from before without a direct source.
10. **library.morning-sickness, time limits.** "Not passed urine in 8 hours" became "not been able to drink for 8 hours or eat
    for 24 hours", from the CDC paper. "Very little urine or none" is still its own "Right away" line.
11. **library.wait-before-pregnancy-test.** With no known due date, the test day moved from 21 days after sex to four weeks
    after sex, or 36 days after the last period started.
12. **Every pregnancy "Right away" list, two lines.** "Pain in the tip of your shoulder" is now "shoulder pain", and "just
    below your ribs" is now "high in your belly or under your ribs", because that is what the sources say. Is plain
    "shoulder pain" too broad?

### What changed, topic by topic

#### library.morning-sickness
UK pages removed: Vomiting and morning sickness; Severe vomiting in pregnancy; Medicines in pregnancy; Pregnancy symptoms you need to get help for; Stomach pain in pregnancy; Pre-eclampsia; DVT (deep vein thrombosis); Your baby's movements.
Sources added (all opened 30 December 2026 unless marked as a summary):
- [3] Eunice Kennedy Shriver National Institute of Child Health and Human Development, National Institutes of Health, What are some common signs of pregnancy?, reviewed January 2017. https://www.nichd.nih.gov/health/topics/pregnancy/conditioninfo/signs
- [5] Behm and colleagues, Centers for Disease Control and Prevention, Journal of Women's Health, A National Communication Effort Addressing Maternal Mortality in the United States: Implementation of the Hear Her Campaign, 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC10964150/
- [6] Matthews and colleagues, Cochrane Database of Systematic Reviews, Interventions for nausea and vomiting in early pregnancy, 2015. https://pubmed.ncbi.nlm.nih.gov/26348534/ (summary only)
- [7] MedlinePlus, U.S. National Library of Medicine, Pregnancy and Medicines (health topic), updated July 2025. https://medlineplus.gov/pregnancyandmedicines.html
- [8] Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy and medicines, updated December 2024. https://womenshealth.gov/a-z-topics/pregnancy-and-medicines
- [12] MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy (health topic), updated June 2025. https://medlineplus.gov/ectopicpregnancy.html
- [13] MedlinePlus, U.S. National Library of Medicine, Pulmonary Embolism, updated August 2026. https://medlineplus.gov/pulmonaryembolism.html
- [14] MedlinePlus, U.S. National Library of Medicine, Deep Vein Thrombosis, updated November 2025. https://medlineplus.gov/deepveinthrombosis.html
- [15] Office on Women's Health, U.S. Department of Health and Human Services, Prenatal care and tests, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/prenatal-care-and-tests
Sentences changed:
- Old: It usually starts before week 9. Many people feel better by about week 14, and most by week 16 to 20. For a few, it lasts longer or never fully lifts until birth.
  New: It usually starts before week 9, and for most people it has gone by about week 14. For some it goes on for weeks or months longer. For a few, it lasts until the birth.
- Old: Changing hormones are thought to play a part. It is more likely if you are carrying twins, had it badly before, get motion sick, or have migraines. It does not mean your baby is sick.
  New: Changing hormones are thought to play a part. A severe form is more likely if you are carrying more than one baby, had it in an earlier pregnancy, get motion sick, or have migraines. It does not mean your baby is sick.
- Old: Up to 3 in 100 pregnant people get a severe form called hyperemesis gravidarum. It can cause weight loss and leave the body short of fluids, and it sometimes needs hospital care. It is not caused by anything you did.
  New: Up to 3 in 100 pregnant people get a severe form called hyperemesis gravidarum. It can cause weight loss and leave the body short of fluids, and it sometimes needs hospital care.
- Old: An empty stomach can make nausea worse, so eat a little and often. Dry toast or crackers before you get out of bed may help. Cold food may be easier if the smell of cooking bothers you.
  New: An empty stomach can make nausea worse, so eat a little and often. Dry toast or crackers before you get out of bed may help. If cooking smells bother you, run a fan while you cook.
- Old: Being tired can make nausea worse, so rest when you can. Stay away from smells that set it off, and let someone else take out the trash.
  New: Stay away from smells that set it off, and let someone else take out the trash. Rest when you can too. Early pregnancy is tiring.
- Old: Some people press on the inner wrist or wear a wristband made for nausea. There is some evidence that it eases symptoms.
  New: Some people press on the inner wrist or wear a wristband made for nausea. A 2015 review found some evidence that this helps, but not much of it.
- Old: You have not passed urine in 8 hours, your urine is very dark, or you have kept no food down for 24 hours.
  New: You have not been able to drink for 8 hours or eat for 24 hours, or your urine is very dark.
- Old: You have belly pain that is severe, constant, or does not go away with rest, or pain in the tip of your shoulder.
  New: You have belly pain that is severe, constant, or does not go away, or you have shoulder pain.
- Old: Your face, hands, or feet swell suddenly, or you have pain just below your ribs.
  New: Your face, hands, or feet swell suddenly, or you have pain high in your belly or under your ribs.

#### library.tiredness-in-pregnancy
UK pages removed: Tiredness and sleep problems in pregnancy; Iron deficiency anaemia; Medicines in pregnancy; Severe vomiting in pregnancy; Pregnancy symptoms you need to get help for; Vomiting and morning sickness; Stomach pain in pregnancy; Pre-eclampsia; DVT (deep vein thrombosis); Your baby's movements.
Sources added (all opened 30 December 2026 unless marked as a summary):
- [2] Office on Women's Health, U.S. Department of Health and Human Services, Stages of pregnancy, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/stages-pregnancy
- [3] Eunice Kennedy Shriver National Institute of Child Health and Human Development, National Institutes of Health, What are some common signs of pregnancy?, reviewed January 2017. https://www.nichd.nih.gov/health/topics/pregnancy/conditioninfo/signs
- [4] Office on Women's Health, U.S. Department of Health and Human Services, Iron-deficiency anemia, updated December 2026. https://womenshealth.gov/a-z-topics/iron-deficiency-anemia
- [7] Office on Women's Health, U.S. Department of Health and Human Services, Staying healthy and safe, updated December 2026. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/staying-healthy-and-safe
- [11] Office on Women's Health, U.S. Department of Health and Human Services, Insomnia, updated December 2026. https://womenshealth.gov/a-z-topics/insomnia
- [12] Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy and medicines, updated December 2024. https://womenshealth.gov/a-z-topics/pregnancy-and-medicines
- [13] MedlinePlus, U.S. National Library of Medicine, Pregnancy and Medicines (health topic), updated July 2025. https://medlineplus.gov/pregnancyandmedicines.html
- [15] Behm and colleagues, Centers for Disease Control and Prevention, Journal of Women's Health, A National Communication Effort Addressing Maternal Mortality in the United States: Implementation of the Hear Her Campaign, 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC10964150/
- [16] MedlinePlus, U.S. National Library of Medicine, Pulmonary Embolism, updated August 2026. https://medlineplus.gov/pulmonaryembolism.html
- [18] MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy (health topic), updated June 2025. https://medlineplus.gov/ectopicpregnancy.html
- [20] MedlinePlus, U.S. National Library of Medicine, Deep Vein Thrombosis, updated November 2025. https://medlineplus.gov/deepveinthrombosis.html
- [21] Office on Women's Health, U.S. Department of Health and Human Services, Prenatal care and tests, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/prenatal-care-and-tests
Sentences changed:
- Old: Many people feel tired in pregnancy, and some feel worn out. It is most common in the first 12 weeks.
  New: Many people feel tired in pregnancy, and some feel worn out. It is very common in the first trimester.
- Old: Energy often comes back in the middle months. Later on, tiredness can return as your body carries more weight. Broken sleep adds to it.
  New: Energy often comes back in the middle months. Later on, tiredness can return as you get bigger and sleep gets harder. A busy baby, bathroom trips, and leg cramps can all break up the night.
- Old: Tiredness by itself will not harm you or your baby. Still, it can make daily life hard, above all before you have shared your news.
  New: Being worn out early in pregnancy is normal, and it is a good reason to rest more. It can still make daily life hard, so go easy on yourself.
- Old: Feeling very tired is common, most of all in the first 12 weeks.
  New: Feeling very tired is common, most of all in the first trimester.
- Old: Sit with your feet up for part of the day. Say yes when family, friends, or coworkers offer a hand.
  New: Rest when your body asks for it, even for a short while. Say yes when family, friends, or coworkers offer a hand.
- Old: You have belly pain that is severe, constant, or does not go away with rest, or pain in the tip of your shoulder.
  New: You have belly pain that is severe, constant, or does not go away, or you have shoulder pain.
- Old: Your face, hands, or feet swell suddenly, or you have pain just below your ribs.
  New: Your face, hands, or feet swell suddenly, or you have pain high in your belly or under your ribs.

#### library.sleep-in-pregnancy
UK pages removed: Tiredness and sleep problems in pregnancy; Preventing stillbirth; Medicines in pregnancy; Pregnancy symptoms you need to get help for; Itching in pregnancy; Your baby's movements; Stomach pain in pregnancy; Pre-eclampsia; Vomiting and morning sickness; DVT (deep vein thrombosis).
Sources added (all opened 30 December 2026 unless marked as a summary):
- [3] Silver, EClinicalMedicine, Maternal Going to Sleep Position and Late Stillbirth: Time to Act but With Care, 2019. https://pmc.ncbi.nlm.nih.gov/articles/PMC6543170/
- [5] Office on Women's Health, U.S. Department of Health and Human Services, Staying healthy and safe, updated December 2026. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/staying-healthy-and-safe
- [6] MedlinePlus, U.S. National Library of Medicine, Pregnancy and Medicines (health topic), updated July 2025. https://medlineplus.gov/pregnancyandmedicines.html
- [7] Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy and medicines, updated December 2024. https://womenshealth.gov/a-z-topics/pregnancy-and-medicines
- [9] Office on Women's Health, U.S. Department of Health and Human Services, Insomnia, updated December 2026. https://womenshealth.gov/a-z-topics/insomnia
- [12] MedlinePlus, U.S. National Library of Medicine, Intrahepatic cholestasis of pregnancy, updated April 2024. https://medlineplus.gov/genetics/condition/intrahepatic-cholestasis-of-pregnancy/
- [13] Behm and colleagues, Centers for Disease Control and Prevention, Journal of Women's Health, A National Communication Effort Addressing Maternal Mortality in the United States: Implementation of the Hear Her Campaign, 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC10964150/
- [14] Office on Women's Health, U.S. Department of Health and Human Services, Prenatal care and tests, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/prenatal-care-and-tests
- [15] MedlinePlus, U.S. National Library of Medicine, Pulmonary Embolism, updated August 2026. https://medlineplus.gov/pulmonaryembolism.html
- [17] MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy (health topic), updated June 2025. https://medlineplus.gov/ectopicpregnancy.html
- [20] MedlinePlus, U.S. National Library of Medicine, Deep Vein Thrombosis, updated November 2025. https://medlineplus.gov/deepveinthrombosis.html
Sentences changed:
- Old: Vivid or upsetting dreams are common. A dream about your baby or the birth does not mean it will come true.
  New: (removed)
- Old: Lying on your back can press on a large blood vessel. That may lower blood flow to the baby and make you dizzy. If you wake up on your back, try not to worry. Turn onto your side and go back to sleep.
  New: Lying on your back can press on a large blood vessel. That may lower blood flow to the baby and make you dizzy. If you wake up on your back, try not to worry. The studies are about how you fall asleep, not how you wake. Turn onto your side and go back to sleep.
- Old: Slow breathing or another way to relax before bed may ease worry. Talking about dreams that upset you can help too.
  New: Slow breathing, quiet music, or another way to relax before bed may help you settle.
- Old: You have belly pain that is severe, constant, or does not go away with rest, or pain in the tip of your shoulder.
  New: You have belly pain that is severe, constant, or does not go away, or you have shoulder pain.
- Old: Your face, hands, or feet swell suddenly, or you have pain just below your ribs.
  New: Your face, hands, or feet swell suddenly, or you have pain high in your belly or under your ribs.

#### library.back-pain-in-pregnancy
UK pages removed: Back pain in pregnancy; Pelvic pain in pregnancy; Medicines in pregnancy; Back pain; Stomach pain in pregnancy; Pregnancy symptoms you need to get help for; Pre-eclampsia; Vomiting and morning sickness; DVT (deep vein thrombosis); Your baby's movements.
Sources added (all opened 30 December 2026 unless marked as a summary):
- [2] Office on Women's Health, U.S. Department of Health and Human Services, Body changes and discomforts, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/body-changes-and-discomforts
- [6] MedlinePlus, U.S. National Library of Medicine, Pregnancy and Medicines (health topic), updated July 2025. https://medlineplus.gov/pregnancyandmedicines.html
- [7] Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy and medicines, updated December 2024. https://womenshealth.gov/a-z-topics/pregnancy-and-medicines
- [8] Behm and colleagues, Centers for Disease Control and Prevention, Journal of Women's Health, A National Communication Effort Addressing Maternal Mortality in the United States: Implementation of the Hear Her Campaign, 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC10964150/
- [9] Eunice Kennedy Shriver National Institute of Child Health and Human Development, National Institutes of Health, What are the symptoms of SCI?, reviewed January 2022. https://www.nichd.nih.gov/health/topics/spinalinjury/conditioninfo/symptoms
- [10] Review, Journal of the American Academy of Orthopaedic Surgeons, Cauda equina syndrome, 2008. https://pubmed.ncbi.nlm.nih.gov/18664636/ (summary only)
- [11] MedlinePlus, U.S. National Library of Medicine, Spinal Cord Injuries, updated January 2026. https://medlineplus.gov/spinalcordinjuries.html
- [12] MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy (health topic), updated June 2025. https://medlineplus.gov/ectopicpregnancy.html
- [15] MedlinePlus, U.S. National Library of Medicine, Pulmonary Embolism, updated August 2026. https://medlineplus.gov/pulmonaryembolism.html
- [16] MedlinePlus, U.S. National Library of Medicine, Deep Vein Thrombosis, updated November 2025. https://medlineplus.gov/deepveinthrombosis.html
- [17] Office on Women's Health, U.S. Department of Health and Human Services, Prenatal care and tests, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/prenatal-care-and-tests
Sentences changed:
- Old: Back pain is one of the most common aches of pregnancy. It can start early and often gets worse in the later months.
  New: Back pain is one of the most common aches of pregnancy, above all in the later months.
- Old: Hormones also loosen the joints around your pelvis to get ready for birth. Some people feel this as pain low in the back, over the pubic bone, or down the thighs.
  New: Hormones also loosen the joints around your pelvis to get ready for birth. Some people feel this low in the back, near the pubic bone, in the groin, or in the thighs.
- Old: Wear low shoes with good support, not high heels. Put a small pillow behind your lower back when you sit. To lift, bend your knees and keep your back straight, and leave heavy things for someone else.
  New: Wear low shoes with good support, not high heels. Put a small pillow behind your lower back when you sit. If you must lift something, squat, bend your knees, and keep your back straight.
- Old: Pain makes it hard to walk, climb stairs, or turn over in bed.
  New: Pain does not get better, or makes it hard to move around or sleep.
- Old: Pain is getting you down or keeping you from your usual day.
  New: Pain is wearing you down or keeping you from your usual day.
- Old: You have belly pain that is severe, constant, or does not go away with rest, or pain in the tip of your shoulder.
  New: You have belly pain that is severe, constant, or does not go away, or you have shoulder pain.
- Old: Your face, hands, or feet swell suddenly, or you have pain just below your ribs.
  New: Your face, hands, or feet swell suddenly, or you have pain high in your belly or under your ribs.

#### library.your-babys-movements
UK pages removed: Your baby's movements; Preventing stillbirth; Pregnancy symptoms you need to get help for; Stomach pain in pregnancy; Pre-eclampsia; Vomiting and morning sickness; DVT (deep vein thrombosis).
Sources added (all opened 30 December 2026 unless marked as a summary):
- [1] Eunice Kennedy Shriver National Institute of Child Health and Human Development, National Institutes of Health, About Pregnancy, reviewed May 2024. https://www.nichd.nih.gov/health/topics/pregnancy/conditioninfo
- [2] Office on Women's Health, U.S. Department of Health and Human Services, Stages of pregnancy, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/stages-pregnancy
- [3] MedlinePlus, U.S. National Library of Medicine, Stillbirth, updated July 2025. https://medlineplus.gov/stillbirth.html
- [4] Behm and colleagues, Centers for Disease Control and Prevention, Journal of Women's Health, A National Communication Effort Addressing Maternal Mortality in the United States: Implementation of the Hear Her Campaign, 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC10964150/
- [7] Piron-Dumitrascu and colleagues, Journal of Medicine and Life, Non-invasive monitoring solutions in the second trimester of pregnancy, 2025. https://pmc.ncbi.nlm.nih.gov/articles/PMC12467439/ (summary only)
- [9] Thompson and colleagues, BMC Medicine, A better understanding of the association between maternal perception of foetal movements and late stillbirth, 2021. https://pmc.ncbi.nlm.nih.gov/articles/PMC8591897/ (summary only)
- [11] MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy (health topic), updated June 2025. https://medlineplus.gov/ectopicpregnancy.html
- [13] Office on Women's Health, U.S. Department of Health and Human Services, Body changes and discomforts, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/body-changes-and-discomforts
- [15] MedlinePlus, U.S. National Library of Medicine, Pulmonary Embolism, updated August 2026. https://medlineplus.gov/pulmonaryembolism.html
- [16] MedlinePlus, U.S. National Library of Medicine, Deep Vein Thrombosis, updated November 2025. https://medlineplus.gov/deepveinthrombosis.html
Sentences changed:
- Old: Most people first feel movement between 16 and 24 weeks. In a first pregnancy it may be after 20 weeks. If you have felt nothing by 24 weeks, tell your midwife or clinician.
  New: Many people start to feel movement at about 20 weeks. In a first pregnancy it can be harder to notice. If you have felt nothing by 24 weeks, tell your midwife or clinician.
- Old: Early movements can feel like a flutter or a swirl. Later you may feel kicks, rolls, and jerks.
  New: Early movements can feel like a light flutter. Later you may feel kicks, stretches, and wiggles.
- Old: A baby who is not well may move less. Calling early means you and your baby can be checked and treated sooner. If movements slow down, stop, or change, call your maternity unit or clinician at once, day or night.
  New: Moving less can be a sign that a baby needs care. Calling early means you and your baby can be checked sooner. If movements slow down, stop, or change, call your maternity unit or clinician at once, day or night.
- Old: Babies should keep moving right up to labor and during it.
  New: Movements should not fade as labor gets near, or during labor.
- Old: Notice how your baby usually moves from day to day. You do not have to count unless your care team asks you to.
  New: Notice how your baby usually moves from day to day, above all from 28 weeks. Counting is one way to keep track, so ask your care team if they want you to count.
- Old: You have belly pain that is severe, constant, or does not go away with rest, or pain in the tip of your shoulder.
  New: You have belly pain that is severe, constant, or does not go away, or you have shoulder pain.
- Old: Your face, hands, or feet swell suddenly, or you have pain just below your ribs.
  New: Your face, hands, or feet swell suddenly, or you have pain high in your belly or under your ribs.

#### library.fertile-window
UK pages removed: Periods and fertility in the menstrual cycle.
Sources added (all opened 30 December 2026 unless marked as a summary):
- [1] Office on Women's Health, U.S. Department of Health and Human Services, Your menstrual cycle, updated 2026. https://womenshealth.gov/menstrual-cycle/your-menstrual-cycle
- [4] Office on Women's Health, U.S. Department of Health and Human Services, Trying to conceive, updated 2025. https://womenshealth.gov/pregnancy/you-get-pregnant/trying-conceive
- [5] Office on Women's Health, U.S. Department of Health and Human Services, Ovulation calculator, updated 2021. https://womenshealth.gov/ovulation-calculator
Sentences changed: none. Every line was supported as it stood.

#### library.using-ovulation-tests
UK pages removed: Periods and fertility in the menstrual cycle; Trying to get pregnant.
Sources added (all opened 30 December 2026 unless marked as a summary):
- [7] Office on Women's Health, U.S. Department of Health and Human Services, Trying to conceive, updated 2025. https://womenshealth.gov/pregnancy/you-get-pregnant/trying-conceive
- [9] MedlinePlus, U.S. National Library of Medicine, Pregnancy and Medicines (health topic), updated July 2025. https://medlineplus.gov/pregnancyandmedicines.html
Sentences changed: none. Every line was supported as it stood.

#### library.before-you-start-trying
UK pages removed: Trying to get pregnant.
Sources added (all opened 30 December 2026 unless marked as a summary):
- [7] Office on Women's Health, U.S. Department of Health and Human Services, Preconception health, updated 2025. https://womenshealth.gov/pregnancy/you-get-pregnant/preconception-health
Sentences changed: none. Every line was supported as it stood.

#### library.wait-before-pregnancy-test
UK pages removed: Periods and fertility in the menstrual cycle; Doing a pregnancy test; Trying to get pregnant.
Sources added (all opened 30 December 2026 unless marked as a summary):
- [1] Office on Women's Health, U.S. Department of Health and Human Services, Trying to conceive, updated 2025. https://womenshealth.gov/pregnancy/you-get-pregnant/trying-conceive
- [2] Office on Women's Health, U.S. Department of Health and Human Services, Your menstrual cycle, updated 2026. https://womenshealth.gov/menstrual-cycle/your-menstrual-cycle
- [5] Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy tests, updated 2026. https://womenshealth.gov/a-z-topics/pregnancy-tests
- [11] Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy and medicines, updated December 2024. https://womenshealth.gov/a-z-topics/pregnancy-and-medicines
Sentences changed:
- Old: After ovulation, it takes about 10 to 16 days for a period to come. Waiting to find out can stir up a lot of feelings.
  New: After ovulation, a period often comes about two weeks later, though it can be sooner or later than that. Waiting to find out can stir up a lot of feelings.
- Old: Most tests can be used from the first day of a missed period. Waiting one more week usually makes the answer more reliable. If you do not know when your period is due, test at least 21 days after you last had sex without protection.
  New: Most tests can be used from the first day of a missed period. Waiting one more week usually makes the answer more reliable. If you do not know when your period is due, test four weeks after you last had sex without protection, or 36 days after your last period started.

#### library.help-getting-pregnant
UK pages removed: Trying to get pregnant; Infertility; IVF.
Sources added (all opened 30 December 2026 unless marked as a summary):
- [6] Office on Women's Health, U.S. Department of Health and Human Services, Trying to conceive, updated 2025. https://womenshealth.gov/pregnancy/you-get-pregnant/trying-conceive
- [10] Rosenberg and colleagues, CMAJ, Ovarian hyperstimulation syndrome, 2024. https://pmc.ncbi.nlm.nih.gov/articles/PMC11383550/
- [11] MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy (health topic), updated June 2025. https://medlineplus.gov/ectopicpregnancy.html
- [14] MedlinePlus, U.S. National Library of Medicine, Pulmonary Embolism, updated August 2026. https://medlineplus.gov/pulmonaryembolism.html
Sentences changed:
- Old: You are having fertility treatment and have low belly pain on one side, swelling anywhere in your body, trouble breathing, pain in your chest or upper back, or you are very thirsty and pee less than usual. These can be signs that the ovaries have reacted too strongly.
  New: You are having fertility treatment and have low belly pain on one side, new swelling in your belly, your legs, or anywhere else, trouble breathing, pain in your chest or upper back, or you are very thirsty and pee less than usual. These can be signs that the ovaries have reacted too strongly, or of a blood clot.

## Library (2026-12-24; topics in src/lib/library/, rules in src/lib/library.js, components/Library.jsx, spec §3.5r)
Topic pages in You → Help & about → Library: Talk, Points, What helps, Tools, Products, "When to see a clinician" and a
sources list. General education only: no diagnosis, no dose, no target for her. **None of it has been reviewed by a
clinician yet**, and the app never says it has. `library.test.mjs` fails when a topic, a sentence or a source is missing here.
The number in brackets after each line is the source it was checked against. 26 topics: 6 in My Cycle, 5 in Trying to
conceive, 5 in Pregnancy, 5 in Perimenopause (3 of them in Menopause too) and 5 with the PCOS module.
"Summary only" marks a source read as an abstract or search excerpt, not in full.

### Read first (please start here)
1. **Every pregnancy "Right away" list** (library.morning-sickness, library.tiredness-in-pregnancy,
   library.sleep-in-pregnancy, library.back-pain-in-pregnancy, library.your-babys-movements), and the whole of
   **library.your-babys-movements**. Each list shows the topic's own signs first, then the rest under "Also call right away
   if". Please check the order as well as the words.
2. **library.pcos-blood-sugar, the diabetes emergency line.** "Hard to wake or very confused" was left out because no source
   that may be used was found for it. Should it be added back?
3. **Every "Good evidence" label:** library.before-you-start-trying "Folic acid"; library.hot-flashes "Cognitive
   behavioral therapy (CBT)"; library.pcos-hair-and-acne "Benzoyl peroxide for acne".
4. **library.cramps:** the sentence marked "needs a replacement source; clinician to confirm", and the two "right away"
   lines, which now have a source but keep wording of our own (see the note at the top of that topic).
5. **Pain-reliever warnings:** should they name pregnancy, kidney disease and blood thinners? library.cramps names none of
   the three; library.headaches-around-your-period names pregnancy only; library.heavy-periods names pregnancy and blood
   thinners. Kidney disease is in none. library.back-pain-in-pregnancy names no medicine and says to ask first.
6. **library.spotting-between-periods:** the first Point is new wording (2026-12-30; see the note there).
7. **The short question under the parts of each topic** (for example "Baby moving less or differently?"). These are new
   words, drawn from each topic's own "Right away" list.

### library.cramps (“Period cramps”) — My Cycle only
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, Dysmenorrhea: Painful Periods, FAQ046, reviewed January 2022. https://www.acog.org/womens-health/faqs/dysmenorrhea-painful-periods
- **[2]** — Jo J, Lee SH. Heat therapy for primary dysmenorrhea. Scientific Reports, 2018. https://pubmed.ncbi.nlm.nih.gov/30389956/
- **[3]** — Armour M, et al. Self-care and lifestyle interventions in primary dysmenorrhea. BMC Complementary and Alternative Medicine, 2019. https://pubmed.ncbi.nlm.nih.gov/30654775/
- **[4]** — Zheng Q, et al. Exercise interventions for primary dysmenorrhea. BMC Women's Health, 2024. https://pubmed.ncbi.nlm.nih.gov/39550537/
- **[5]** — MedlinePlus (U.S. National Library of Medicine), Period Pain, updated 2024. https://medlineplus.gov/periodpain.html
- **[6]** — Yale Medicine, Dysmenorrhea, 2024. https://www.yalemedicine.org/conditions/dysmenorrhea
- **[7]** — Office on Women's Health, U.S. Department of Health and Human Services, Period problems, updated 2026. https://womenshealth.gov/menstrual-cycle/period-problems Read 2026-12-30.
- **[8]** — MedlinePlus, U.S. National Library of Medicine, Endometriosis, updated 2025. https://medlineplus.gov/endometriosis.html Read 2026-12-30.
- **[9]** — MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy, updated 2025. https://medlineplus.gov/ectopicpregnancy.html Read 2026-12-30.

**Limits of the source check, please read first:** the three research reviews [2], [3] and [4] were read only as PubMed search
excerpts, not as full papers. The evidence labels ("Some evidence", "Usual first treatment", "Not rated yet", "Ask a
clinician") are Solia Health's own reading of these sources and **need clinician sign-off**. The app says "Labels follow the
sources below." The Shop's card for a heat wrap says "Strong evidence" while this topic says "Some evidence" for heat: the
owner has that decision open.

**Changed 2026-12-30:** three cautious safety sentences had no named source here. The fever line and the sudden or severe
pain line are now supported by MedlinePlus (see each line). The cloth layer and heating pad sentence still has none and is
marked "needs a replacement source; clinician to confirm". They once rested on one MedlinePlus Medical Encyclopedia page,
which is A.D.A.M.'s copyright and not government text, so it is no longer used or listed.

Summary
- Why they happen, what can ease them, and how your own log can help. (no health claim)

Talk
- Cramps are a throbbing or aching pain low in the belly. The pain can reach the lower back and thighs. Some people also have nausea, diarrhea, or a headache. [1, 5, 6]
- They come from the uterus. It makes chemicals called prostaglandins, and these make its muscle tighten and relax. Making too many of them is the usual cause of cramps. [5, 6]
- The pain may begin a day or two before bleeding, or as it starts. Prostaglandin levels are high on the first day, then fall. That is why cramps tend to fade after a few days. [1, 5]
- Cramps often begin in the early years of having periods. For many people they ease with age. [1, 5, 6]
- Sometimes a condition such as endometriosis or fibroids is the cause. That pain often starts later in life and gets worse over time. [1, 5, 6]

Points
- Some pain with a period is common. [1, 5, 7]
- Pain that keeps you from your usual day is worth a visit to a clinician. [5, 7]
- Heat, movement, and good sleep are simple things to try. [1, 5]
- Cramps and PMS are different. PMS often starts a week or two before a period. [5]
- Pain that keeps getting worse, or comes when you have no period, should be checked. [5]

What helps
- Heat on the lower belly. Label: Some evidence. Try a heating pad, a hot water bottle, or a warm bath. Reviews of studies found less pain with heat, but the studies had limits. Keep a layer of cloth between the heat and your skin, and never fall asleep with a heating pad on. [1, 2, 3] The last sentence (cloth layer and heating pad) **needs a replacement source; clinician to confirm**.
- Regular movement. Label: Some evidence. Walking, biking, and swimming are all options. In studies, pain eased over several weeks of regular exercise. [1, 4]
- Anti-inflammatory pain relievers. Label: Usual first treatment. Ibuprofen and naproxen lower the amount of prostaglandins your body makes. Do not take them if you have asthma, ulcers or other stomach problems, a bleeding problem, liver disease, or an aspirin allergy. If you are not sure, ask a clinician first. [1, 5]. Please check whether pregnancy, trying to conceive, kidney disease or blood thinners should be named too; the topic shows in My Cycle only.
- Ways to relax. Label: Not rated yet. Meditation or yoga can make the pain easier to cope with. [1, 5]
- Treatment from a clinician. Label: Ask a clinician. If home care is not enough, options include hormonal birth control and prescription pain relievers. [1, 5]

When to see a clinician (the line "Severe or sudden pain? See when to get help" stays on every part of the topic)
- Pain relievers and home care do not help, or pain stops your usual activities. [5, 7]
- Your periods change: they are heavier, hurt more, or stop being regular. [5, 7]
- You are over 25 and have severe cramps for the first time. [5]
- You bleed between periods, or it hurts to have sex, to pee, or to have a bowel movement. [7, 8]
- Right away: You have a fever with pelvic pain. [5] The source says to contact a health care provider. "Right away" is our more cautious reading; please confirm.
- Right away: You have sudden or severe pain, especially if your period is more than a week late and you have been sexually active. [5, 9] "More than a week late" has no source; please confirm or change it.

- Status: Awaiting clinician sign-off

### library.pms-and-mood (“PMS and mood”) — My Cycle only
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, Premenstrual Syndrome (PMS), reviewed 2025. https://www.acog.org/womens-health/faqs/premenstrual-syndrome
- **[2]** — Office on Women's Health, U.S. Department of Health and Human Services, Premenstrual syndrome (PMS), updated 2026. https://womenshealth.gov/menstrual-cycle/premenstrual-syndrome
- **[3]** — Office on Women's Health, U.S. Department of Health and Human Services, Premenstrual dysphoric disorder (PMDD), updated 2025. https://womenshealth.gov/menstrual-cycle/premenstrual-syndrome/premenstrual-dysphoric-disorder-pmdd
- **[4]** — Pearce and colleagues, BJGP Open, Exercise for premenstrual syndrome: a systematic review and meta-analysis of randomised controlled trials, 2020. https://pubmed.ncbi.nlm.nih.gov/32522750/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[5]** — National Institute of Mental Health, Suicide Prevention, reviewed 2026. https://www.nimh.nih.gov/health/topics/suicide-prevention

**Read as a summary only:** [4].

Summary
- Why your mood can dip before a period, what may help, and when to ask for support.

Talk
- Many people notice changes in how they feel in the days before a period. Your mood may drop, or you may feel tense, tearful, or quick to anger. Your body can change too, with bloating, sore breasts, or tiredness. [1, 2]
- It is called PMS, short for premenstrual syndrome, when this happens month after month and gets in the way of normal life. The signs show up in the 5 days before a period and end within 4 days after it starts. [1, 2]
- The exact cause is not known. Hormone levels rise and fall through the cycle, and some people may be more sensitive to that than others. [2]
- A smaller group, less than 5 in 100, has a severe form called PMDD. It can bring deep sadness, anger, or worry that strains work and relationships. It can be treated. [1, 2, 3]
- Timing is a useful clue. Depression and anxiety can look a lot like PMS, and both can get worse before a period. With depression, low mood is often there all month. [1, 2]

Points
- As many as 3 in 4 women say they have had PMS signs at some point, and most say they are mild. [2]
- The pattern matters more than any single bad day. [1]
- A daily log over 2 to 3 months can help a clinician see what is going on. [1]
- Low mood that stays after your period, or lasts all month, is worth talking about. [1]
- You can ask for help at any point. It is enough that your signs bother you or disrupt your day. [2]

What helps
- Regular exercise. Label: Limited evidence. Walking fast, running, cycling, and swimming all count. Guidelines suggest exercise for PMS, but the studies behind that advice have been weak. The usual advice is to keep it up all month, not only on hard days. [1, 2, 4]
- Steady sleep and time to unwind. Label: Not rated yet. Going to bed and getting up at the same times each day may ease moodiness and tiredness. Yoga, meditation, and breathing exercises help some people. [1, 2]
- Food and drink. Label: Not rated yet. Eating smaller meals more often suits some people. Cutting back on caffeine, alcohol, salt, and sugar in the two weeks before a period may ease some signs too. [1, 2]
- Vitamins and herbal products. Label: Limited evidence. Some studies found that calcium and vitamin B6 ease some PMS signs. Results for magnesium and herbal products are mixed. Some products can clash with medicines, so ask a clinician first. [1, 2]
- Treatment from a clinician. Label: Ask a clinician. Options include some hormonal birth control and medicines also used for depression. Hormonal birth control may not help mood, and for some people it makes mood worse. [1, 2]

When to see a clinician (the line "Thoughts of hurting yourself? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- Home steps are not enough, and your signs still bother you. [1, 2]
- Your mood or other signs get in the way of work, school, or relationships. [1, 2]
- You feel low or anxious for most of the month, not only before a period. [1]
- Another health problem, such as asthma or migraine, gets worse before your period. [1, 2]
- Right away: You have thoughts of suicide or of hurting yourself. In the US, call or text 988, the Suicide & Crisis Lifeline. [5]
- Right away: You feel you might hurt yourself or someone else, or a life is in danger. Call 911 or your local emergency number. [3, 5]

- Status: Awaiting clinician sign-off

### library.heavy-periods (“Heavy periods”) — My Cycle only
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, Heavy Menstrual Bleeding, reviewed 2026. https://www.acog.org/womens-health/faqs/heavy-menstrual-bleeding
- **[2]** — Office on Women's Health, U.S. Department of Health and Human Services, Period problems, updated 2026. https://womenshealth.gov/menstrual-cycle/period-problems
- **[3]** — American College of Obstetricians and Gynecologists, Abnormal Uterine Bleeding, reviewed 2025. https://www.acog.org/womens-health/faqs/abnormal-uterine-bleeding
- **[4]** — Bofill Rodriguez and colleagues, Cochrane Database of Systematic Reviews, Non-steroidal anti-inflammatory drugs for heavy menstrual bleeding, 2019. https://pubmed.ncbi.nlm.nih.gov/31535715/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[5]** — American College of Obstetricians and Gynecologists, Dysmenorrhea: Painful Periods, reviewed 2022. https://www.acog.org/womens-health/faqs/dysmenorrhea-painful-periods
- **[6]** — Bryant-Smith and colleagues, Cochrane Database of Systematic Reviews, Antifibrinolytics for heavy menstrual bleeding, 2018. https://pubmed.ncbi.nlm.nih.gov/29656433/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[7]** — MedlinePlus, U.S. National Library of Medicine, Vaginal Bleeding, updated 2026. https://medlineplus.gov/vaginalbleeding.html
- **[8]** — American College of Obstetricians and Gynecologists, Ectopic Pregnancy, reviewed 2026. https://www.acog.org/womens-health/faqs/ectopic-pregnancy
- **[9]** — Office on Women's Health, U.S. Department of Health and Human Services, Iron-deficiency anemia, updated 2026. https://womenshealth.gov/a-z-topics/iron-deficiency-anemia Read 2026-12-30.
- **[10]** — Office on Women's Health, U.S. Department of Health and Human Services, Migraine, updated 2026. https://womenshealth.gov/a-z-topics/migraine Read 2026-12-30.
- **[11]** — MedlinePlus, U.S. National Library of Medicine, Blood Thinners, updated 2024. https://medlineplus.gov/bloodthinners.html Read 2026-12-30.

**Read as a summary only:** [4], [6].

Summary
- How to tell if your flow is heavy, what can cause it, and the care that can help.

Talk
- Most of us have only our own periods to go by, so it can be hard to tell if yours are heavy. Some signs are bleeding for more than 7 days, needing to change a pad or tampon overnight, or passing clots the size of a quarter or bigger. Wearing more than one pad at a time is another. [1]
- Heavy bleeding is common, and about one third of women seek care for it. Common does not mean you have to live with it. It can point to a health problem, and there are treatments for it. [1, 2]
- Fibroids and polyps, which are growths in the uterus, are two possible causes. Others include not ovulating regularly, thyroid problems, and some medicines, such as blood thinners. The copper IUD can also make bleeding heavier, mostly in the first year. [1, 2]
- Sometimes the cause is a bleeding disorder, and clues include easy bruising and frequent nosebleeds. In rare cases, heavy bleeding can be a sign of cancer in the uterus. In some people the cause is never found. [1, 3]
- Losing a lot of blood can leave you low in iron, which is called iron deficiency anemia. It can make you tired, short of breath, or pale. [1, 9]

Points
- Bleeding for more than 7 days is a reason to talk with a clinician. [1, 3]
- Heavy periods can lead to low iron. [1, 9]
- Feeling worn out or short of breath can be linked to blood loss. [2, 9]
- Medicine is often tried before any procedure. [1]
- Dates, length, and flow from several cycles are useful to bring to a visit. [1]

What helps
- Anti-inflammatory pain relievers. Label: Some evidence. Ibuprofen may lighten heavy bleeding, though a review found that this type of medicine works less well than some prescribed options. Do not take these if you have a bleeding disorder, asthma, ulcers or other stomach problems, liver damage, or an aspirin allergy. If you are pregnant, take blood thinners, or are not sure, ask a clinician first. [1, 4, 5, 10, 11]
- A check for low iron. Label: Not rated yet. A blood test can look for anemia. If your iron is low, a clinician can explain how to treat it. Meat, fish, beans, and dark leafy greens all have iron. Do not start iron pills without asking first. [9]
- Writing down your flow. Label: Not rated yet. Note the start date, how many days you bled, and how heavy each day was. This gives a clinician a clearer picture than memory alone. [1]
- Treatment from a clinician. Label: Ask a clinician. Options include hormonal birth control, a hormonal IUD, and a prescription medicine that helps blood clot. If medicine does not help enough, there are procedures that treat the cause or the lining of the uterus. [1, 2, 3, 6]

When to see a clinician (the line "Soaking a pad or tampon every hour? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- Your period lasts more than 7 days, or you pass clots the size of a quarter or bigger. [1]
- Heavy bleeding makes it hard to do your usual things, such as work, school, or exercise. [2]
- You feel tired, weak, or short of breath a lot. [2]
- There is severe pain too, or you bleed between periods or after sex. [2, 3]
- Your periods have been heavy since they first began, or you bruise or bleed easily. [3]
- Right away: You soak a pad or tampon every hour for more than 2 hours in a row and have chest pain, trouble breathing, or feel lightheaded or dizzy. Call 911 or your local emergency number. [3]
- Right away: A sudden spell of very heavy bleeding starts, even without those signs. It should be treated right away. [3]
- Right away: You are pregnant, or might be, and you are bleeding. [7, 8]

- Status: Awaiting clinician sign-off

### library.irregular-cycles (“Irregular cycles”) — My Cycle only
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, Amenorrhea: Absence of Periods, reviewed 2024. https://www.acog.org/womens-health/faqs/amenorrhea-absence-of-periods
- **[2]** — American College of Obstetricians and Gynecologists, Abnormal Uterine Bleeding, reviewed 2025. https://www.acog.org/womens-health/faqs/abnormal-uterine-bleeding
- **[3]** — Office on Women's Health, U.S. Department of Health and Human Services, Period problems, updated 2026. https://womenshealth.gov/menstrual-cycle/period-problems
- **[4]** — American College of Obstetricians and Gynecologists, Ectopic Pregnancy, reviewed 2026. https://www.acog.org/womens-health/faqs/ectopic-pregnancy
- **[5]** — MedlinePlus, U.S. National Library of Medicine, Menstruation, updated 2026. https://medlineplus.gov/menstruation.html Read 2026-12-30.
- **[6]** — MedlinePlus, U.S. National Library of Medicine, Hypothyroidism, updated 2026. https://medlineplus.gov/hypothyroidism.html Read 2026-12-30.
- **[7]** — MedlinePlus, U.S. National Library of Medicine, Polycystic Ovary Syndrome, updated 2026. https://medlineplus.gov/polycysticovarysyndrome.html Read 2026-12-30.
- **[8]** — MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy, updated 2025. https://medlineplus.gov/ectopicpregnancy.html Read 2026-12-30.

**Read as a summary only:** none; every source was read in full.

Summary
- What counts as irregular, common reasons for it, and when it is worth a check.

Talk
- A cycle is counted from the first day of one period to the first day of the next. Most last between 21 and 35 days. [1, 2]
- Clinicians look more closely when cycles are often outside that range, or when their length shifts by more than 7 to 9 days. Going 3 months or more with no period also counts. A cycle that is a little longer or shorter than average can still be normal. [1, 2, 5]
- Cycles often vary in the first years of having periods and again in the years before menopause. Pregnancy and breastfeeding can pause them. Hormonal birth control can change or stop bleeding too. [1, 2, 3]
- Stress, a lot of exercise, and big changes in weight can all play a part. So can eating disorders, some medicines, and health conditions such as PCOS or a thyroid problem. [1, 3]
- Your body may not release an egg in every cycle when periods are irregular. That can make it harder to get pregnant. Dates in an app are estimates, and estimates are not contraception. [2, 3]

Points
- Cycles that are often shorter than 21 days or longer than 35 days are worth raising with a clinician. [2]
- If a period is late and you could be pregnant, a test is a sensible first step. [1]
- Irregular cycles can be normal, most of all in the teen years and in the years before menopause. [2, 3]
- Treatment depends on what is causing the change. [3]
- Long gaps between periods should not be ignored, because some causes can affect bone health. [1]

What helps
- Tracking your start dates. Label: Not rated yet. Write down the first day of each period. After a few months you can see what is usual for you, and a change is easier to spot. [5]
- Looking after stress, food, and rest. Label: Not rated yet. Long-lasting stress can upset or stop periods, and easing it can help them return. Eating enough matters too. If food or exercise has started to feel hard to manage, a clinician can point you to the right support. [1, 3]
- Finding the cause. Label: Ask a clinician. A clinician may ask about your health, medicines, and habits. Blood tests or an ultrasound are sometimes used. [1, 2]
- Treatment from a clinician. Label: Ask a clinician. Some people are offered hormonal birth control to make bleeding more regular. If a thyroid or other hormone problem is behind it, treating that can help. [2, 3]

When to see a clinician (the line "Severe pain or very heavy bleeding? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- Your cycles were regular and now they are not. [3]
- You have gone 3 months without a period and are not pregnant or breastfeeding. [1, 3]
- Your cycles are often shorter than 21 days or longer than 35 days. [2]
- You also have new hair on your face, very oily or dry skin, or tiredness that does not lift. [6, 7]
- You are trying to get pregnant and your periods are irregular. [3]
- You are 15 or older and have not had a first period. [1]
- Right away: You have missed a period and have unusual bleeding with belly or pelvic pain. Get medical care right away. [8]
- Right away: You have sudden, severe belly pain, shoulder pain, or weakness, or you faint, and you could be pregnant. Go to an emergency room. [4]
- Right away: You soak a pad or tampon every hour for more than 2 hours in a row and have chest pain, trouble breathing, or dizziness. [2]

- Status: Awaiting clinician sign-off

### library.spotting-between-periods (“Spotting between periods”) — My Cycle only
Sources (last read December 2026):
- **[1]** — Office on Women's Health, U.S. Department of Health and Human Services, Period problems, updated 2026. https://womenshealth.gov/menstrual-cycle/period-problems
- **[2]** — American College of Obstetricians and Gynecologists, Abnormal Uterine Bleeding, reviewed 2025. https://www.acog.org/womens-health/faqs/abnormal-uterine-bleeding
- **[3]** — American College of Obstetricians and Gynecologists, Combined Hormonal Birth Control: Pill, Patch, and Ring, reviewed 2025. https://www.acog.org/womens-health/faqs/combined-hormonal-birth-control-pill-patch-ring
- **[4]** — American College of Obstetricians and Gynecologists, Ectopic Pregnancy, reviewed 2026. https://www.acog.org/womens-health/faqs/ectopic-pregnancy
- **[5]** — MedlinePlus, U.S. National Library of Medicine, Vaginal Bleeding, updated 2026. https://medlineplus.gov/vaginalbleeding.html
- **[6]** — American College of Obstetricians and Gynecologists, Perimenopausal Bleeding and Bleeding After Menopause, reviewed 2024. https://www.acog.org/womens-health/faqs/perimenopausal-bleeding-and-bleeding-after-menopause Read 2026-12-30.
- **[7]** — MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy, updated 2025. https://medlineplus.gov/ectopicpregnancy.html Read 2026-12-30.

**Read as a summary only:** none; every source was read in full.

**Changed 2026-12-30:** a Talk paragraph had been left out because it named a UK source. It is no longer needed: the first
Point now says that some causes are minor and that spotting should always be checked, both from the Office on Women's Health.

Summary
- What light bleeding outside your period can mean, and why it is worth a check.

Talk
- Spotting is light bleeding that comes when you are not on your period. It is different from your usual flow. [1]
- Hormonal birth control is a common reason. Bleeding like this is often called breakthrough bleeding. For many people it fades with time. [2, 3, 5]
- Other causes include small growths in the uterus or on the cervix, such as polyps and fibroids, and some infections passed on through sex. A polyp on the cervix can also bleed after sex. [2, 6]
- Bleeding outside a period can be linked to pregnancy, including an ectopic pregnancy, which needs urgent care. Less often, it can be a sign of cancer. That is the main reason not to guess at the cause on your own. [1, 2, 4]

Points
- Some causes are minor and easy to treat, but spotting between periods should always be checked. [1]
- If you could be pregnant, take a test and tell the clinician the result. [2]
- Bleeding after sex counts, even if it is light. [2] The Office on Women's Health [1] says "more than once"; the wider reading here follows [3].
- Any bleeding after menopause needs a visit. [1, 2]
- Note when it happens, because timing helps a clinician work out the cause. [2]

What helps
- Writing down each spot. Label: Not rated yet. Record the dates, how long it lasted, and how heavy it was. Mention any pain, and whether it came after sex. [2] The pain and after-sex notes are ours, drawn from the signs these sources list.
- Checking in about birth control. Label: Ask a clinician. If spotting began after you started a new method, tell the clinician who prescribed it. Talk with them before you change or stop anything. [3] "Talk with them before you change or stop anything" is a general caution, not from the source.
- Simple tests. Label: Ask a clinician. A visit may include a pregnancy test, a test for sexually transmitted infections, and a pelvic exam. Sometimes an ultrasound is needed. [2]
- Treating the cause. Label: Ask a clinician. What comes next depends on what is found. An infection may need an antibiotic, and some growths can be removed. [2, 5]

When to see a clinician (the line "Pregnant and bleeding, or in severe pain? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You bleed or spot between periods, even if it is light. [1, 2]
- You bleed after sex. [1, 2]
- You bleed at any time after menopause. [1, 2]
- Your periods have also become heavier or longer. [1, 2]
- Right away: You are pregnant, or might be, and you are bleeding. Contact a clinician right away. [4, 5]
- Right away: You have missed a period and have unusual bleeding with pain in your belly or pelvis. [4, 7]
- Right away: You have sudden, severe pain in your belly or pelvis, shoulder pain, or weakness, or you feel faint. Go to an emergency room. [4]
- Right away: You soak a pad or tampon every hour for more than 2 hours in a row and have chest pain, trouble breathing, or dizziness. Call 911 or your local emergency number. [2]

- Status: Awaiting clinician sign-off

### library.headaches-around-your-period (“Headaches around your period”) — My Cycle only
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, Premenstrual Syndrome (PMS), reviewed 2025. https://www.acog.org/womens-health/faqs/premenstrual-syndrome
- **[2]** — Office on Women's Health, U.S. Department of Health and Human Services, Premenstrual syndrome (PMS), updated 2026. https://womenshealth.gov/menstrual-cycle/premenstrual-syndrome
- **[3]** — Office on Women's Health, U.S. Department of Health and Human Services, Migraine, updated 2026. https://womenshealth.gov/a-z-topics/migraine
- **[4]** — American College of Obstetricians and Gynecologists, Combined Hormonal Birth Control: Pill, Patch, and Ring, reviewed 2025. https://www.acog.org/womens-health/faqs/combined-hormonal-birth-control-pill-patch-ring
- **[5]** — Office on Women's Health, U.S. Department of Health and Human Services, Period problems, updated 2026. https://womenshealth.gov/menstrual-cycle/period-problems
- **[6]** — American College of Obstetricians and Gynecologists, Dysmenorrhea: Painful Periods, reviewed 2022. https://www.acog.org/womens-health/faqs/dysmenorrhea-painful-periods
- **[7]** — Treadwell and colleagues, Headache, Behavioral interventions for migraine prevention: A systematic review and meta-analysis, 2025. https://pubmed.ncbi.nlm.nih.gov/39968795/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[8]** — Varangot-Reille and colleagues, The Journal of Pain, Effects of Different Therapeutic Exercise Modalities on Migraine or Tension-Type Headache: A Systematic Review and Meta-Analysis with a Replicability Analysis, 2022. https://pubmed.ncbi.nlm.nih.gov/34929374/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[9]** — MedlinePlus, U.S. National Library of Medicine, Migraine, updated 2025. https://medlineplus.gov/migraine.html Read 2026-12-30.
- **[10]** — MedlinePlus, U.S. National Library of Medicine, Headache, updated 2025. https://medlineplus.gov/headache.html Read 2026-12-30.
- **[11]** — MedlinePlus, U.S. National Library of Medicine, Stroke, updated 2025. https://medlineplus.gov/stroke.html Read 2026-12-30.
- **[12]** — MedlinePlus, U.S. National Library of Medicine, Meningitis, updated 2025. https://medlineplus.gov/meningitis.html Read 2026-12-30.
- **[13]** — MedlinePlus, U.S. National Library of Medicine, Meningococcal Disease, updated 2024. https://medlineplus.gov/meningococcaldisease.html Read 2026-12-30.
- **[14]** — MedlinePlus, U.S. National Library of Medicine, Brain Aneurysm, updated 2024. https://medlineplus.gov/brainaneurysm.html Read 2026-12-30.
- **[15]** — MedlinePlus, U.S. National Library of Medicine, Traumatic Brain Injury, updated 2024. https://medlineplus.gov/traumaticbraininjury.html Read 2026-12-30.
- **[16]** — MedlinePlus, U.S. National Library of Medicine, High Blood Pressure in Pregnancy, updated 2024. https://medlineplus.gov/highbloodpressureinpregnancy.html Read 2026-12-30.

**Read as a summary only:** [7], [8].

Summary
- Why headaches can come with your period, ways to ease them, and signs to act on fast.

Talk
- If your head tends to hurt around the same time each month, your cycle may be part of the reason. Headache is one of the physical signs of PMS. It can also be a migraine, which is more than a bad headache. [1, 2, 3]
- A migraine often throbs, may be on one side, and can get worse when you move. You might feel sick to your stomach or want to get away from light and sound. [3, 9]
- Levels of estrogen and progesterone fall sharply just before a period. That drop may set off a migraine, though the link is not fully clear. [3]
- Only a small share of people with migraine around their period get it at that time alone. Stress, skipped meals, tiredness, and too much caffeine can be triggers as well. [3]
- Some people have warning signs called aura, such as zigzag lines, flashing lights, or tingling. If you do, tell the clinician who handles your birth control, because methods with estrogen are not advised for people who have migraine with aura. Talk with them before you change anything. [3, 4, 9]

Points
- Of women who get migraine, about half say it comes around their period. [5]
- Taking pain relievers too often can lead to more headaches. [3]
- A headache log that includes your period days can help show a link. [3]
- Migraine cannot be cured, but it can be treated. [3, 5, 9]
- A headache that is sudden and extremely painful is an emergency. [10, 11]

What helps
- Rest, water, and regular meals. Label: Not rated yet. During a migraine, try resting in a quiet, dark room and sipping fluids. Between attacks, do not skip meals, and keep to regular sleep times. [3, 9]
- Pain relievers you can buy. Label: Not rated yet. Acetaminophen and ibuprofen are common choices, and they tend to work best at the first sign of pain. Try not to use them on more than 2 days a week. For ibuprofen and medicines like it: do not take them if you have a bleeding disorder, asthma, ulcers or other stomach problems, liver damage, or an aspirin allergy. If you are not sure, or could be pregnant, ask a clinician first. [3, 6]
- Relaxation and talking therapy. Label: Limited evidence. A 2025 review found that relaxation training, mindfulness, or a talking therapy called CBT may cut how often migraine comes. The proof was rated low, and it covered migraine in general, not period migraine alone. [7]
- Regular exercise. Label: Limited evidence. Being active is often suggested for people with migraine. One review found less pain with aerobic exercise, but rated the proof as very low. [3, 8]
- Treatment from a clinician. Label: Ask a clinician. There are prescription medicines to treat an attack and others to prevent one. For some people whose migraine follows their cycle, hormone treatment is an option. [3, 5]

When to see a clinician (the line "Sudden or extremely painful headache? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- Migraine tends to come just before or during your period. [3, 5]
- Your headaches have changed, come more often, or are getting worse. [3, 5]
- Home care and store-bought pain relievers are not enough, or you need them more than 2 days a week. [3, 5]
- You have aura and use hormonal birth control pills. [4, 5]
- Right away: A very severe headache comes on all at once. [10, 11]
- Right away: Part of your body is weak or numb, or you have trouble speaking, walking, keeping your balance, or remembering. [11, 15]
- Right away: Your sight changes: you cannot see, or things look blurred or double. [11, 14]
- Right away: You have a seizure, or you are confused, very sleepy, or hard to wake. [3, 10, 11]
- Right away: You also have a high fever, a stiff neck, or a rash that is dark purple or does not fade when you press on it. [10, 12, 13] The fever, stiff neck and dark purple rash are sourced. The press test for a rash: **needs a replacement source; clinician to confirm**
- Right away: You have hit your head at any time in the last 3 months. [3, 10, 15] A headache after a blow to the head is sourced. The 3-month limit: **needs a replacement source; clinician to confirm**
- Right away: You are pregnant or gave birth recently, and you have a migraine or a bad headache. [16] The source names a headache that does not go away, as a sign of preeclampsia before or after birth. We kept the wider line.
- Right away: A migraine goes on for more than 72 hours, or aura for more than an hour. **needs a replacement source; clinician to confirm**

- Status: Awaiting clinician sign-off

### library.fertile-window (“Your fertile window”) — Trying to conceive only
Sources (last read December 2026):
- **[1]** — Office on Women's Health, U.S. Department of Health and Human Services, Your menstrual cycle, updated 2026. https://womenshealth.gov/menstrual-cycle/your-menstrual-cycle
- **[2]** — American College of Obstetricians and Gynecologists, Fertility Awareness-Based Methods of Family Planning, updated 2019, reviewed 2026. https://www.acog.org/womens-health/faqs/fertility-awareness-based-methods-of-family-planning
- **[3]** — American College of Obstetricians and Gynecologists, Trying to Get Pregnant? Here's When to Have Sex., updated 2023, reviewed 2025. https://www.acog.org/womens-health/experts-and-stories/the-latest/trying-to-get-pregnant-heres-when-to-have-sex
- **[4]** — Office on Women's Health, U.S. Department of Health and Human Services, Trying to conceive, updated 2025. https://womenshealth.gov/pregnancy/you-get-pregnant/trying-conceive
- **[5]** — Office on Women's Health, U.S. Department of Health and Human Services, Ovulation calculator, updated 2021. https://womenshealth.gov/ovulation-calculator
- **[6]** — Gibbons and colleagues, Cochrane Database of Systematic Reviews, Timed intercourse for couples trying to conceive, 2023. https://pubmed.ncbi.nlm.nih.gov/37709293/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[7]** — American College of Obstetricians and Gynecologists, Evaluating Infertility, published 2020, reviewed 2026. https://www.acog.org/womens-health/faqs/evaluating-infertility
- **[8]** — Office on Women's Health, U.S. Department of Health and Human Services, Infertility, updated 2026. https://womenshealth.gov/a-z-topics/infertility
- **[9]** — American College of Obstetricians and Gynecologists, Ectopic Pregnancy, published 2020, reviewed 2026. https://www.acog.org/womens-health/faqs/ectopic-pregnancy
- **[10]** — American College of Obstetricians and Gynecologists, Bleeding During Pregnancy, updated 2021, reviewed 2024. https://www.acog.org/womens-health/faqs/bleeding-during-pregnancy

**Read as a summary only:** [6].

Summary
- Which days matter most, why they move, and why any date is an estimate.

Talk
- Pregnancy can only start around the time an ovary releases an egg. This is called ovulation. Sperm can live in the body for several days, but an egg lasts only about a day. So the days before ovulation matter most. [1, 2, 3]
- Specialists count about six fertile days in a cycle. They begin about five days before ovulation and end around the day it happens, or up to a day after. [2, 3]
- Ovulation often comes about two weeks before your next period starts. It does not always fall on day 14. If your cycles run shorter or longer than 28 days, your fertile days shift too. [1, 2, 4]
- It is hard to know the exact day, even with careful tracking. Any window you see on a calendar is an estimate, and it is not contraception. Many healthy couples need several months, so a cycle without a pregnancy does not mean you missed your chance or did something wrong. [3, 5]

Points
- The best days are the ones just before ovulation, not after it. [2, 3]
- Counting back from your next period tells you more than counting to day 14. [2, 4]
- Clear, slippery, stretchy mucus is a sign that ovulation may be near. [2, 3]
- A rise in resting temperature shows up once ovulation has already happened. [2]
- An estimate can help you plan, but it cannot rule a day in or out. [3, 5]

What helps
- Sex every day or every other day in the window. Label: Not rated yet. This is what specialists suggest for the fertile days. You do not need to find one perfect day. If a schedule adds pressure, a looser plan is fine. [2, 3]
- Watching cervical mucus. Label: Limited evidence. Look for mucus that turns thin and slippery. Specialists find this one of the more useful signs to check at home, but trials are too few to show that it leads to more births. Some medicines, breastfeeding, and vaginal products can change how it looks. [2, 3, 6]
- Taking your resting temperature. Label: Not rated yet. Take it each morning before you get up. It can show a pattern over a few cycles, but it is not a good guide by itself. A fever can throw it off. [2, 7]
- Adding an ovulation test. Label: Some evidence. A urine test can give a day or two of notice. A 2023 review found that timing sex with these tests probably raises the chance of pregnancy, mostly in people under 40 who had been trying for less than a year. Several of the studies were paid for by test makers. [6, 7]

When to see a clinician (the line "Sudden, severe belly pain? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You are under 35 and have been trying for a year. [3, 7]
- You are 35 or older and have been trying for six months. At 40 or older, talk with a clinician now. [3, 7]
- Your periods are very irregular or have stopped. [3, 8]
- You have endometriosis, polycystic ovary syndrome (PCOS), or past pelvic surgery. [3]
- Right away: You have sudden, severe pain in your belly or pelvis, pain in your shoulder, or you feel weak, dizzy, or faint. You could be pregnant without knowing it, and these can be signs of a pregnancy outside the uterus. [9, 10]

- Status: Awaiting clinician sign-off

### library.using-ovulation-tests (“Using ovulation tests”) — Trying to conceive only
Sources (last read December 2026):
- **[1]** — MedlinePlus, U.S. National Library of Medicine, Luteinizing Hormone (LH) Levels Test, updated 2026. https://medlineplus.gov/lab-tests/luteinizing-hormone-lh-levels-test/
- **[2]** — American College of Obstetricians and Gynecologists, Evaluating Infertility, published 2020, reviewed 2026. https://www.acog.org/womens-health/faqs/evaluating-infertility
- **[3]** — Gibbons and colleagues, Cochrane Database of Systematic Reviews, Timed intercourse for couples trying to conceive, 2023. https://pubmed.ncbi.nlm.nih.gov/37709293/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[4]** — Su and colleagues, Bioengineering & Translational Medicine, Detection of ovulation, a review of currently available methods, 2017. https://pmc.ncbi.nlm.nih.gov/articles/PMC5689497/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[5]** — American College of Obstetricians and Gynecologists, Trying to Get Pregnant? Here's When to Have Sex., updated 2023, reviewed 2025. https://www.acog.org/womens-health/experts-and-stories/the-latest/trying-to-get-pregnant-heres-when-to-have-sex
- **[6]** — American College of Obstetricians and Gynecologists, Fertility Awareness-Based Methods of Family Planning, updated 2019, reviewed 2026. https://www.acog.org/womens-health/faqs/fertility-awareness-based-methods-of-family-planning
- **[7]** — Office on Women's Health, U.S. Department of Health and Human Services, Trying to conceive, updated 2025. https://womenshealth.gov/pregnancy/you-get-pregnant/trying-conceive
- **[8]** — American College of Obstetricians and Gynecologists, Good Health Before Pregnancy: Prepregnancy Care, updated 2020, reviewed 2025. https://www.acog.org/womens-health/faqs/good-health-before-pregnancy-prepregnancy-care
- **[9]** — MedlinePlus, U.S. National Library of Medicine, Pregnancy and Medicines (health topic), updated July 2025. https://medlineplus.gov/pregnancyandmedicines.html
- **[10]** — Office on Women's Health, U.S. Department of Health and Human Services, Infertility, updated 2026. https://womenshealth.gov/a-z-topics/infertility
- **[11]** — American College of Obstetricians and Gynecologists, Ectopic Pregnancy, published 2020, reviewed 2026. https://www.acog.org/womens-health/faqs/ectopic-pregnancy
- **[12]** — American College of Obstetricians and Gynecologists, Bleeding During Pregnancy, updated 2021, reviewed 2024. https://www.acog.org/womens-health/faqs/bleeding-during-pregnancy

**Read as a summary only:** [3], [4].

Summary
- What the strips look for, when to start, and what they cannot tell you.

Talk
- Ovulation tests check your urine for luteinizing hormone, or LH. A sharp rise in LH tells an ovary to release an egg. [1, 2]
- A positive test means the rise was found. Ovulation often follows within about one to two days. That makes the day of the result, and the day or so after, a useful time for sex. [2, 3]
- A positive result does not prove that an egg was released. Now and then a test is positive when ovulation is not coming. PCOS can cause this, because LH may already be high. [4]
- Home tests do not work well for everyone, and results are not always right. If your periods are very irregular, predicting ovulation at home may not be worth the effort. A clinician can look into why they are irregular. [5]
- These tests are optional. If they make you more anxious, it is fine to stop using them. [5]

Points
- The test looks for a hormone rise, not for the egg itself. [1, 2]
- Ovulation often comes within one to two days of a positive result. [2]
- Home results are not always right. [5]
- Very irregular cycles make home tests much less useful. [5]
- Sex up to five days before ovulation can lead to pregnancy, so a negative test does not rule pregnancy out. [5, 6]

What helps
- Timing sex with test results. Label: Some evidence. A 2023 review of trials found this probably raises the chance of pregnancy and birth compared with no ovulation prediction. The finding fits best for people under 40 who have tried for less than a year. Test makers paid for several of the trials, so read it with care. [3]
- Working out when to start. Label: Not rated yet. Ovulation often comes about two weeks before the next period, so your usual cycle length is a helpful guide. If your cycles vary a lot, ask a clinician before you spend money on tests. [5, 6, 7]
- Following your kit closely. Label: Not rated yet. Use the instructions that come with your test. Your cycle pattern and your mucus can add to what the test tells you. [1, 5]
- Checking what else can change a result. Label: Ask a clinician. Some medicines and supplements may affect an LH test, so tell a clinician everything you take. Do not stop a prescribed medicine to get a clearer test. Ask a clinician first. [1, 8, 9]

When to see a clinician (the line "Sudden, severe belly pain? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You are under 35 and have been trying for a year. [2, 5]
- You are 35 or older and have been trying for six months. At 40 or older, talk with a clinician now. [2, 5]
- Your periods are very irregular or have stopped. [5, 10]
- You have PCOS and your results are confusing. [4, 5]
- Right away: You have sudden, severe pain in your belly or pelvis, pain in your shoulder, or you feel weak, dizzy, or faint. You could be pregnant without knowing it, and these can be signs of a pregnancy outside the uterus. [11, 12]

- Status: Awaiting clinician sign-off

### library.before-you-start-trying (“Before you start trying”) — Trying to conceive only
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, Good Health Before Pregnancy: Prepregnancy Care, updated 2020, reviewed 2025. https://www.acog.org/womens-health/faqs/good-health-before-pregnancy-prepregnancy-care
- **[2]** — Office on Women's Health, U.S. Department of Health and Human Services, Folic acid, updated 2026. https://womenshealth.gov/a-z-topics/folic-acid
- **[3]** — MedlinePlus, U.S. National Library of Medicine, Preconception Care, updated 2024. https://medlineplus.gov/preconceptioncare.html
- **[4]** — Office on Women's Health, U.S. Department of Health and Human Services, Infertility, updated 2026. https://womenshealth.gov/a-z-topics/infertility
- **[5]** — US Preventive Services Task Force, JAMA, Folic Acid Supplementation to Prevent Neural Tube Defects: Reaffirmation Recommendation Statement, 2023. https://pubmed.ncbi.nlm.nih.gov/37526713/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[6]** — American College of Obstetricians and Gynecologists, Evaluating Infertility, published 2020, reviewed 2026. https://www.acog.org/womens-health/faqs/evaluating-infertility
- **[7]** — Office on Women's Health, U.S. Department of Health and Human Services, Preconception health, updated 2025. https://womenshealth.gov/pregnancy/you-get-pregnant/preconception-health
- **[8]** — American College of Obstetricians and Gynecologists, Repeated Miscarriages, updated 2023, reviewed 2026. https://www.acog.org/womens-health/faqs/repeated-miscarriages
- **[9]** — American College of Obstetricians and Gynecologists, Ectopic Pregnancy, published 2020, reviewed 2026. https://www.acog.org/womens-health/faqs/ectopic-pregnancy
- **[10]** — American College of Obstetricians and Gynecologists, Bleeding During Pregnancy, updated 2021, reviewed 2024. https://www.acog.org/womens-health/faqs/bleeding-during-pregnancy
- **[11]** — National Institute of Mental Health, Caring for Your Mental Health, reviewed 2026. https://www.nimh.nih.gov/health/topics/caring-for-your-mental-health

**Read as a summary only:** [5].

Summary
- What to sort out ahead of time, and what to bring to a clinician.

Talk
- A baby's main organs form in the first eight weeks of pregnancy. Many people do not know they are pregnant for part of that time. That is why some steps are best taken before you start trying. [1, 2, 3]
- A visit before pregnancy is a good first step. You can go over your health, your family history, your medicines, and any past pregnancies. You can go even if you feel well. [1, 3, 4]
- Specialist groups advise folic acid for anyone who is planning a pregnancy, starting before it begins. It lowers the risk of serious problems with a baby's brain and spine. The right amount is not the same for everyone, so ask a clinician what fits you. [1, 2, 5]
- Partners matter here too. Smoking, alcohol, and drugs can affect sperm. [1, 6]
- Nobody starts from perfect health. If you are already trying, or already pregnant, you can still talk these steps over with a clinician. [1, 7]

Points
- Some steps work best when they start before pregnancy. [1, 3]
- Folic acid is advised before pregnancy as well as early in it. [1, 5]
- Keep taking prescribed medicines until you have talked with a clinician. [1, 7]
- Some vaccines cannot be given in pregnancy, so check yours now. [1]
- A long-term condition does not rule out a healthy pregnancy, but planning ahead helps. [1]

What helps
- Folic acid. Label: Good evidence. A US expert panel gives this its strongest rating for people who plan to become pregnant or could. Ask a clinician how much is right for you. Some people need a different amount, such as those who have had a pregnancy affected by a brain or spine defect, or who take certain medicines. [1, 2, 5]
- A visit before pregnancy. Label: Not rated yet. Bring every medicine, vitamin, and herbal product you use, in its package. Ask which ones are fine to use while trying, and whether any should be changed. [1, 7]
- Checking your vaccines. Label: Not rated yet. Ask if you are up to date, including for measles, mumps, and rubella. It is best to catch up before pregnancy, because some vaccines have to wait until after it. [1, 7]
- Support to stop smoking, alcohol, or drugs. Label: Not rated yet. Specialists advise stopping these before pregnancy. It can be hard to do alone. A clinician can help you find support without judgment. [1, 7]
- Food and movement that suit you. Label: Not rated yet. Balanced meals and regular activity support your health before pregnancy. If you have concerns about weight in either direction, a clinician can talk through what fits you. [1, 7]

When to see a clinician (the line "Severe pain, or thoughts of suicide? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You have a long-term condition such as diabetes, high blood pressure, epilepsy, or an eating disorder. [1, 7]
- You or your partner take any medicine, supplement, or herbal product. [1, 7]
- You had a problem in a past pregnancy, or two or more miscarriages. [1, 8]
- You or your partner may have a sexually transmitted infection. [1, 7]
- You want help to stop smoking, drinking, or using drugs, or you do not feel safe with your partner. [1, 7]
- Right away: You have sudden, severe pain in your belly or pelvis, pain in your shoulder, or you feel weak, dizzy, or faint. You could be pregnant without knowing it, and these can be signs of a pregnancy outside the uterus. [9, 10]
- Right away: You have thoughts of suicide, or you are in crisis. In the US, call or text 988, the Suicide & Crisis Lifeline. If life is in danger, call 911. [11]

- Status: Awaiting clinician sign-off

### library.wait-before-pregnancy-test (“The wait before a pregnancy test”) — Trying to conceive only
Sources (last read December 2026):
- **[1]** — Office on Women's Health, U.S. Department of Health and Human Services, Trying to conceive, updated 2025. https://womenshealth.gov/pregnancy/you-get-pregnant/trying-conceive
- **[2]** — Office on Women's Health, U.S. Department of Health and Human Services, Your menstrual cycle, updated 2026. https://womenshealth.gov/menstrual-cycle/your-menstrual-cycle
- **[3]** — Office on Women's Health, U.S. Department of Health and Human Services, Knowing if you are pregnant, updated 2025. https://womenshealth.gov/pregnancy/you-get-pregnant/knowing-if-you-are-pregnant
- **[4]** — MedlinePlus, U.S. National Library of Medicine, Pregnancy Test, updated 2025. https://medlineplus.gov/lab-tests/pregnancy-test/
- **[5]** — Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy tests, updated 2026. https://womenshealth.gov/a-z-topics/pregnancy-tests
- **[6]** — American College of Obstetricians and Gynecologists, Premenstrual Syndrome (PMS), updated 2021, reviewed 2025. https://www.acog.org/womens-health/faqs/premenstrual-syndrome
- **[7]** — American College of Obstetricians and Gynecologists, Bleeding During Pregnancy, updated 2021, reviewed 2024. https://www.acog.org/womens-health/faqs/bleeding-during-pregnancy
- **[8]** — Systematic review and meta-analysis, listed in PubMed, The efficacy of psychological interventions for infertile women, 2025. https://pubmed.ncbi.nlm.nih.gov/41121216/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[9]** — Randomized controlled trial, listed in PubMed, Smartphone-supported Positive Adjustment Coping Intervention (PACI) for couples undergoing fertility treatment, 2025. https://pubmed.ncbi.nlm.nih.gov/41359611/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[10]** — American College of Obstetricians and Gynecologists, Good Health Before Pregnancy: Prepregnancy Care, updated 2020, reviewed 2025. https://www.acog.org/womens-health/faqs/good-health-before-pregnancy-prepregnancy-care
- **[11]** — Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy and medicines, updated December 2024. https://womenshealth.gov/a-z-topics/pregnancy-and-medicines
- **[12]** — American College of Obstetricians and Gynecologists, Early Pregnancy Loss, updated 2024, reviewed 2025. https://www.acog.org/womens-health/faqs/early-pregnancy-loss
- **[13]** — National Institute of Mental Health, Caring for Your Mental Health, reviewed 2026. https://www.nimh.nih.gov/health/topics/caring-for-your-mental-health
- **[14]** — American College of Obstetricians and Gynecologists, Ectopic Pregnancy, published 2020, reviewed 2026. https://www.acog.org/womens-health/faqs/ectopic-pregnancy

**Read as a summary only:** [8], [9].

Summary
- When a test can give a clear answer, and how to look after yourself until then.

Talk
- After ovulation, a period often comes about two weeks later, though it can be sooner or later than that. Waiting to find out can stir up a lot of feelings. [1, 2]
- Home tests look for a hormone called hCG. Your body starts to make it after a fertilized egg attaches to the uterus, and the level climbs day by day. Test too soon and there may not be enough to find, even if you are pregnant. [3, 4]
- Most tests can be used from the first day of a missed period. Waiting one more week usually makes the answer more reliable. If you do not know when your period is due, test four weeks after you last had sex without protection, or 36 days after your last period started. [3, 4, 5]
- Symptoms cannot settle the question. Sore breasts and bloating can come before a period, and they can also come early in pregnancy. Light spotting can happen in early pregnancy too, but it is not proof either way. [4, 6, 7]

Points
- A positive home test is usually right. [3]
- A negative test is less certain, above all when it is taken early. [3, 5]
- Feeling different, or feeling nothing, does not tell you the result. [4, 6]
- Fertility medicines can affect a test, so ask your clinic when to test. [4]
- If the test is negative, it is not because of something you did while you waited. [3, 4]

What helps
- Choosing a test day ahead of time. Label: Not rated yet. The day your period is due is a sensible earliest date, and a week later is clearer. If you test before then, plan to test again. [3, 4, 5]
- Following the test steps. Label: Not rated yet. Check the date on the box, use a timer, and look for the control line that shows the test worked. First morning urine often has more hCG. Avoid drinking a lot right before you test. [4]
- Support for worry. Label: Limited evidence. Talking therapies eased anxiety in studies of people with infertility, but results were mixed overall. One small program of phone messages gave people in fertility treatment some distraction and relief while they waited. It did not clearly lower their anxiety. [8, 9]
- Asking about medicines. Label: Ask a clinician. Keep taking what you are prescribed unless a clinician tells you to change it. Before you take something new, ask if it is fine when you might be pregnant. [10, 11]

When to see a clinician (the line "Severe pain or heavy bleeding? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- Your test is positive. Early care matters, and a clinician can confirm the result. [3, 4]
- You have had two negative tests, and your period has not come or you still think you are pregnant. [3, 4, 5]
- You have light bleeding after a positive test. Call a clinician, even though it is often not serious. [7, 12]
- Distress has lasted two weeks or more, or makes daily life hard. [13]
- Right away: You have sudden, severe pain in your belly or pelvis, pain in your shoulder, or you feel weak, dizzy, or faint. You could be pregnant without knowing it, and these can be signs of a pregnancy outside the uterus. [7, 14]
- Right away: You have heavy bleeding, or bleeding with cramps or pain, after a positive test. [7, 12]
- Right away: You have thoughts of suicide, or you are in crisis. In the US, call or text 988, the Suicide & Crisis Lifeline. If life is in danger, call 911. [13]

- Status: Awaiting clinician sign-off

### library.help-getting-pregnant (“When to ask for help getting pregnant”) — Trying to conceive only
Sources (last read December 2026):
- **[1]** — Office on Women's Health, U.S. Department of Health and Human Services, Infertility, updated 2026. https://womenshealth.gov/a-z-topics/infertility
- **[2]** — American College of Obstetricians and Gynecologists, Trying to Get Pregnant? Here's When to Have Sex., updated 2023, reviewed 2025. https://www.acog.org/womens-health/experts-and-stories/the-latest/trying-to-get-pregnant-heres-when-to-have-sex
- **[3]** — American College of Obstetricians and Gynecologists, Evaluating Infertility, published 2020, reviewed 2026. https://www.acog.org/womens-health/faqs/evaluating-infertility
- **[4]** — MedlinePlus, U.S. National Library of Medicine, Infertility (health topic), updated 2026. https://medlineplus.gov/infertility.html
- **[5]** — American College of Obstetricians and Gynecologists, Treating Infertility, published 2019, reviewed 2024. https://www.acog.org/womens-health/faqs/treating-infertility
- **[6]** — Office on Women's Health, U.S. Department of Health and Human Services, Trying to conceive, updated 2025. https://womenshealth.gov/pregnancy/you-get-pregnant/trying-conceive
- **[7]** — American College of Obstetricians and Gynecologists, Good Health Before Pregnancy: Prepregnancy Care, updated 2020, reviewed 2025. https://www.acog.org/womens-health/faqs/good-health-before-pregnancy-prepregnancy-care
- **[8]** — Systematic review and meta-analysis, listed in PubMed, The efficacy of psychological interventions for infertile women, 2025. https://pubmed.ncbi.nlm.nih.gov/41121216/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[9]** — American College of Obstetricians and Gynecologists, Repeated Miscarriages, updated 2023, reviewed 2026. https://www.acog.org/womens-health/faqs/repeated-miscarriages
- **[10]** — Rosenberg and colleagues, CMAJ, Ovarian hyperstimulation syndrome, 2024. https://pmc.ncbi.nlm.nih.gov/articles/PMC11383550/
- **[11]** — MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy (health topic), updated June 2025. https://medlineplus.gov/ectopicpregnancy.html
- **[12]** — American College of Obstetricians and Gynecologists, Ectopic Pregnancy, published 2020, reviewed 2026. https://www.acog.org/womens-health/faqs/ectopic-pregnancy
- **[13]** — American College of Obstetricians and Gynecologists, Bleeding During Pregnancy, updated 2021, reviewed 2024. https://www.acog.org/womens-health/faqs/bleeding-during-pregnancy
- **[14]** — MedlinePlus, U.S. National Library of Medicine, Pulmonary Embolism, updated August 2026. https://medlineplus.gov/pulmonaryembolism.html
- **[15]** — National Institute of Mental Health, Caring for Your Mental Health, reviewed 2026. https://www.nimh.nih.gov/health/topics/caring-for-your-mental-health

**Read as a summary only:** [8].

Summary
- How long to wait, when not to wait, and what a first visit is like.

Talk
- Trouble getting pregnant is common. In the US, about 1 in 10 women ages 15 to 44 has difficulty getting pregnant or staying pregnant. [1]
- Under 35, the usual advice is to see a clinician after a year of regular sex without birth control. From 35, it is six months. At 40 or older, ask right away. [1, 2, 3]
- You do not have to wait that long if something already points to a problem. Irregular or missing periods, endometriosis, PCOS, and past pelvic infection are all good reasons to go early. [1, 2, 4]
- The cause can lie with either partner, with both, or with no clear reason at all. Common causes are trouble releasing an egg and problems with sperm. It is not a sign that you did something wrong. [1, 3, 4]
- A first visit is mostly questions and an exam. Tests may include blood work, an ultrasound, and a semen test, and they can often be done within a few cycles. [3]

Points
- Asking for help is a check, not a promise to start treatment. [3]
- Age changes the timing: a year under 35, six months from 35, and now from 40. [1, 2, 3]
- Both partners should be checked, not just one. [1, 3]
- Sometimes no cause is found, and treatment may still be possible. [3, 5]
- If sex is difficult or not possible for you, you can ask for help from the start. [1, 6]

What helps
- Bringing your cycle record. Label: Not rated yet. You may be asked about your periods, how long you have been trying, and past pregnancies. Dates on paper are easier than memory. List your medicines and herbal products too. [3, 7]
- Getting checked together. Label: Not rated yet. If you have a partner, go together if you can. A semen test is a common early step. [3, 4]
- Treatment choices. Label: Ask a clinician. What is offered depends on the cause, your age, and how long you have been trying. Options include medicines that help an egg release, surgery, insemination, and in vitro fertilization (IVF). No treatment is sure to work, so ask about risks, costs, and likely results for you. [1, 4, 5, 6]
- Emotional support. Label: Limited evidence. Fertility problems can be stressful for you and your partner. In a 2025 review, talking therapies eased anxiety and low mood in people with infertility, though results were mixed overall. Counseling or a support group may help you cope. [4, 8]

When to see a clinician (the line "Severe pain, or thoughts of suicide? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You are under 35 and have been trying for a year. [2, 3]
- You are 35 or older and have been trying for six months, or you are 40 or older and want to be pregnant. [1, 2, 3]
- Your periods are irregular, very painful, or have stopped. [1]
- You or your partner have a condition or past treatment that can affect fertility, such as endometriosis, PCOS, pelvic infection, a low sperm count, or cancer treatment. [1, 2, 6]
- You have had two or more miscarriages. [1, 9]
- You are having fertility treatment and have belly pain with bloating, vomiting, or vaginal bleeding, or you feel faint. Contact your fertility clinic as soon as possible. [5, 10, 11]
- Right away: You have sudden, severe pain in your belly or pelvis, pain in your shoulder, or you feel weak, dizzy, or faint. You could be pregnant without knowing it, and these can be signs of a pregnancy outside the uterus. [12, 13]
- Right away: You are having fertility treatment and have low belly pain on one side, new swelling in your belly, your legs, or anywhere else, trouble breathing, pain in your chest or upper back, or you are very thirsty and pee less than usual. These can be signs that the ovaries have reacted too strongly, or of a blood clot. [5, 10, 11, 14]
- Right away: You have thoughts of suicide, or you are in crisis. In the US, call or text 988, the Suicide & Crisis Lifeline. If life is in danger, call 911. [15]

- Status: Awaiting clinician sign-off

### library.morning-sickness (“Morning sickness”) — Pregnancy only
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, Morning Sickness: Nausea and Vomiting of Pregnancy, reviewed November 2025. https://www.acog.org/womens-health/faqs/morning-sickness-nausea-and-vomiting-of-pregnancy
- **[2]** — Office on Women's Health, U.S. Department of Health and Human Services, Body changes and discomforts, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/body-changes-and-discomforts
- **[3]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, National Institutes of Health, What are some common signs of pregnancy?, reviewed January 2017. https://www.nichd.nih.gov/health/topics/pregnancy/conditioninfo/signs
- **[4]** — Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy complications, updated March 2026. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/pregnancy-complications
- **[5]** — Behm and colleagues, Centers for Disease Control and Prevention, Journal of Women's Health, A National Communication Effort Addressing Maternal Mortality in the United States: Implementation of the Hear Her Campaign, 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC10964150/
- **[6]** — Matthews and colleagues, Cochrane Database of Systematic Reviews, Interventions for nausea and vomiting in early pregnancy, 2015. https://pubmed.ncbi.nlm.nih.gov/26348534/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[7]** — MedlinePlus, U.S. National Library of Medicine, Pregnancy and Medicines (health topic), updated July 2025. https://medlineplus.gov/pregnancyandmedicines.html
- **[8]** — Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy and medicines, updated December 2024. https://womenshealth.gov/a-z-topics/pregnancy-and-medicines
- **[9]** — American College of Obstetricians and Gynecologists, Depression During Pregnancy, reviewed November 2024. https://www.acog.org/womens-health/faqs/depression-during-pregnancy
- **[10]** — American College of Obstetricians and Gynecologists, Preeclampsia and High Blood Pressure During Pregnancy, reviewed April 2025. https://www.acog.org/womens-health/faqs/preeclampsia-and-high-blood-pressure-during-pregnancy
- **[11]** — American College of Obstetricians and Gynecologists, Preterm Labor and Birth, reviewed January 2026. https://www.acog.org/womens-health/faqs/preterm-labor-and-birth
- **[12]** — MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy (health topic), updated June 2025. https://medlineplus.gov/ectopicpregnancy.html
- **[13]** — MedlinePlus, U.S. National Library of Medicine, Pulmonary Embolism, updated August 2026. https://medlineplus.gov/pulmonaryembolism.html
- **[14]** — MedlinePlus, U.S. National Library of Medicine, Deep Vein Thrombosis, updated November 2025. https://medlineplus.gov/deepveinthrombosis.html
- **[15]** — Office on Women's Health, U.S. Department of Health and Human Services, Prenatal care and tests, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/prenatal-care-and-tests

**Read as a summary only:** [6].

Summary
- Why nausea comes at any hour, what may ease it, and when vomiting needs care fast.

Talk
- The name is misleading. Nausea and vomiting in pregnancy can come in the morning, at night, or all day. It is very common in the early weeks. [1, 2, 3]
- It usually starts before week 9, and for most people it has gone by about week 14. For some it goes on for weeks or months longer. For a few, it lasts until the birth. [1]
- Changing hormones are thought to play a part. A severe form is more likely if you are carrying more than one baby, had it in an earlier pregnancy, get motion sick, or have migraines. It does not mean your baby is sick. [1, 2]
- Up to 3 in 100 pregnant people get a severe form called hyperemesis gravidarum. It can cause weight loss and leave the body short of fluids, and it sometimes needs hospital care. [1, 4]

Points
- Nausea in pregnancy can come at any time of day. [1, 2]
- Mild sickness usually does not harm the baby. [1]
- Ask for help early, because treatment can stop it from getting worse. [1]
- Nausea that first starts after week 9 should be checked, as it may have another cause. [1]
- Not being able to keep fluids down needs a call right away. [1, 5]

What helps
- Small, plain meals. Label: Not rated yet. An empty stomach can make nausea worse, so eat a little and often. Dry toast or crackers before you get out of bed may help. If cooking smells bother you, run a fan while you cook. [1, 2]
- Small sips, often. Label: Not rated yet. Sip water through the day. Running low on fluids can make nausea worse. [1, 2]
- Rest and fewer triggers. Label: Not rated yet. Stay away from smells that set it off, and let someone else take out the trash. Rest when you can too. Early pregnancy is tiring. [1, 2]
- Wrist pressure. Label: Limited evidence. Some people press on the inner wrist or wear a wristband made for nausea. A 2015 review found some evidence that this helps, but not much of it. [6]
- Treatment in pregnancy. Label: Ask a clinician. If food and rest are not enough, a clinician can talk through medicines used for nausea in pregnancy. Ask before you take anything, including vitamins, ginger products, and herbal remedies. [1, 7, 8]

When to see a clinician (the line "Cannot keep fluids down? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You vomit more than once or twice a day, or feel sick for hours each day. [1, 2]
- You are losing weight. [1]
- Nausea or vomiting starts for the first time after week 9. [1]
- Eating changes do not help, or sickness keeps you from work or daily life. [1]
- Being sick is making you feel low, anxious, or alone. [9]
- Right away: You have not been able to drink for 8 hours or eat for 24 hours, or your urine is very dark. [1, 5]
- Right away: Your heart is racing or pounding, or you are dizzy or faint when you stand. [1, 5]
- Right away: You start vomiting in the second half of pregnancy. [10]
- Right away: You cannot keep fluids down, you vomit blood, or you pass very little urine or none. [1, 5]
- Right away (under "Also call right away if"): You are bleeding from the vagina, or fluid is leaking or gushing out. [4, 5, 11]
- Right away (under "Also call right away if"): You have belly pain that is severe, constant, or does not go away, or you have shoulder pain. [5, 10, 12]
- Right away (under "Also call right away if"): Before 37 weeks, you have regular cramps or tightenings, pelvic pressure, a new dull backache, or a change in your discharge. [11]
- Right away (under "Also call right away if"): You have a severe headache, a headache that will not go away, blurred vision, or you see spots or flashing lights. [5, 10]
- Right away (under "Also call right away if"): Your face, hands, or feet swell suddenly, or you have pain high in your belly or under your ribs. [2, 5, 10]
- Right away (under "Also call right away if"): You have a fever of 100.4 F (38 C) or higher, or chills. [4, 5]
- Right away (under "Also call right away if"): You have chest pain, or you are suddenly short of breath or breathless lying down. [5, 13]
- Right away (under "Also call right away if"): One leg is swollen, painful, or a different color. [5, 14]
- Right away (under "Also call right away if"): You feel faint, very dizzy, or very weak. [4, 5]
- Right away (under "Also call right away if"): It burns or hurts when you pass urine. [4]
- Right away (under "Also call right away if"): Your baby is moving less than usual, has stopped moving, or the usual pattern has changed. Call now, even at night. [4, 5, 15]
- Right away (under "Also call right away if"): You have thoughts of harming yourself or your baby. In the US, call or text 988, the Suicide & Crisis Lifeline. [4, 9]
- Right away (under "Also call right away if"): You have any of these signs and cannot reach your maternity unit or clinician. Go to the hospital, or call 911 if it may be life-threatening. [4, 11]

- Status: Awaiting clinician sign-off

### library.tiredness-in-pregnancy (“Tiredness in pregnancy”) — Pregnancy only
Sources (last read December 2026):
- **[1]** — Office on Women's Health, U.S. Department of Health and Human Services, Body changes and discomforts, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/body-changes-and-discomforts
- **[2]** — Office on Women's Health, U.S. Department of Health and Human Services, Stages of pregnancy, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/stages-pregnancy
- **[3]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, National Institutes of Health, What are some common signs of pregnancy?, reviewed January 2017. https://www.nichd.nih.gov/health/topics/pregnancy/conditioninfo/signs
- **[4]** — Office on Women's Health, U.S. Department of Health and Human Services, Iron-deficiency anemia, updated December 2026. https://womenshealth.gov/a-z-topics/iron-deficiency-anemia
- **[5]** — Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy complications, updated March 2026. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/pregnancy-complications
- **[6]** — American College of Obstetricians and Gynecologists, Depression During Pregnancy, reviewed November 2024. https://www.acog.org/womens-health/faqs/depression-during-pregnancy
- **[7]** — Office on Women's Health, U.S. Department of Health and Human Services, Staying healthy and safe, updated December 2026. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/staying-healthy-and-safe
- **[8]** — Liu and colleagues, European Journal of Obstetrics & Gynecology and Reproductive Biology, Effects of exercise on pregnancy and postpartum fatigue: a systematic review and meta-analysis, 2020. https://pubmed.ncbi.nlm.nih.gov/32916639/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[9]** — American College of Obstetricians and Gynecologists, Back Pain During Pregnancy, reviewed October 2025. https://www.acog.org/womens-health/faqs/back-pain-during-pregnancy
- **[10]** — American College of Obstetricians and Gynecologists, Exercise During Pregnancy, reviewed November 2025. https://www.acog.org/womens-health/faqs/exercise-during-pregnancy
- **[11]** — Office on Women's Health, U.S. Department of Health and Human Services, Insomnia, updated December 2026. https://womenshealth.gov/a-z-topics/insomnia
- **[12]** — Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy and medicines, updated December 2024. https://womenshealth.gov/a-z-topics/pregnancy-and-medicines
- **[13]** — MedlinePlus, U.S. National Library of Medicine, Pregnancy and Medicines (health topic), updated July 2025. https://medlineplus.gov/pregnancyandmedicines.html
- **[14]** — American College of Obstetricians and Gynecologists, Morning Sickness: Nausea and Vomiting of Pregnancy, reviewed November 2025. https://www.acog.org/womens-health/faqs/morning-sickness-nausea-and-vomiting-of-pregnancy
- **[15]** — Behm and colleagues, Centers for Disease Control and Prevention, Journal of Women's Health, A National Communication Effort Addressing Maternal Mortality in the United States: Implementation of the Hear Her Campaign, 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC10964150/
- **[16]** — MedlinePlus, U.S. National Library of Medicine, Pulmonary Embolism, updated August 2026. https://medlineplus.gov/pulmonaryembolism.html
- **[17]** — American College of Obstetricians and Gynecologists, Preterm Labor and Birth, reviewed January 2026. https://www.acog.org/womens-health/faqs/preterm-labor-and-birth
- **[18]** — MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy (health topic), updated June 2025. https://medlineplus.gov/ectopicpregnancy.html
- **[19]** — American College of Obstetricians and Gynecologists, Preeclampsia and High Blood Pressure During Pregnancy, reviewed April 2025. https://www.acog.org/womens-health/faqs/preeclampsia-and-high-blood-pressure-during-pregnancy
- **[20]** — MedlinePlus, U.S. National Library of Medicine, Deep Vein Thrombosis, updated November 2025. https://medlineplus.gov/deepveinthrombosis.html
- **[21]** — Office on Women's Health, U.S. Department of Health and Human Services, Prenatal care and tests, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/prenatal-care-and-tests

**Read as a summary only:** [8].

Summary
- Why you may feel worn out, simple ways to cope, and when to ask for a check.

Talk
- Many people feel tired in pregnancy, and some feel worn out. It is very common in the first trimester. [1, 2]
- Hormone changes are one reason. They can also bring nausea and strong emotions at the same time. [2, 3]
- Energy often comes back in the middle months. Later on, tiredness can return as you get bigger and sleep gets harder. A busy baby, bathroom trips, and leg cramps can all break up the night. [1]
- Being worn out early in pregnancy is normal, and it is a good reason to rest more. It can still make daily life hard, so go easy on yourself. [1]
- Sometimes there is another cause. Low iron is common in pregnancy and can leave you tired and short of breath. Depression can also show up as very low energy. [4, 5, 6]

Points
- Feeling very tired is common, most of all in the first trimester. [1, 2]
- Rest is a real need, not a sign that you are doing something wrong. [1]
- Gentle activity can help you feel less tired. [7]
- Tiredness with breathlessness or low mood is worth a check. [4, 6]

What helps
- Rest, and let people help. Label: Not rated yet. Rest when your body asks for it, even for a short while. Say yes when family, friends, or coworkers offer a hand. [1]
- Gentle movement. Label: Limited evidence. A walk at lunch or a swim may lift your energy. A 2020 review noted that earlier studies did not agree with each other. Check with your clinician before you start something new. Stop and call if you bleed, leak fluid, or feel dizzy or faint, or have chest pain, a headache, calf pain or swelling, or regular painful tightenings. [7, 8, 9, 10]
- An earlier night. Label: Not rated yet. Going to bed a little sooner, and at the same time each night, may help. A nap can make up for a rough night. Late naps can make it harder to fall asleep. [1, 11]
- A check for other causes. Label: Ask a clinician. Ask whether a blood test for low iron makes sense for you. Do not start iron or any other supplement without asking first. [4, 12, 13]

When to see a clinician (the line "Chest pain, short of breath, or faint? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You are tired and also often short of breath. [4, 5]
- For two weeks or more you have felt very tired along with low mood, or have lost interest in things you enjoy. [6]
- Tiredness or poor sleep is bothering you or making daily life hard. [5]
- Nausea or vomiting is wearing you out. [14]
- Right away: You have chest pain, or you are suddenly short of breath or breathless lying down. [15, 16]
- Right away: You feel faint, very dizzy, or very weak. [5, 15]
- Right away (under "Also call right away if"): You are bleeding from the vagina, or fluid is leaking or gushing out. [5, 15, 17]
- Right away (under "Also call right away if"): You have belly pain that is severe, constant, or does not go away, or you have shoulder pain. [15, 18, 19]
- Right away (under "Also call right away if"): Before 37 weeks, you have regular cramps or tightenings, pelvic pressure, a new dull backache, or a change in your discharge. [17]
- Right away (under "Also call right away if"): You have a severe headache, a headache that will not go away, blurred vision, or you see spots or flashing lights. [15, 19]
- Right away (under "Also call right away if"): Your face, hands, or feet swell suddenly, or you have pain high in your belly or under your ribs. [1, 15, 19]
- Right away (under "Also call right away if"): You have a fever of 100.4 F (38 C) or higher, or chills. [5, 15]
- Right away (under "Also call right away if"): You cannot keep fluids down, you vomit blood, or you pass very little urine or none. [14, 15]
- Right away (under "Also call right away if"): One leg is swollen, painful, or a different color. [15, 20]
- Right away (under "Also call right away if"): It burns or hurts when you pass urine. [5]
- Right away (under "Also call right away if"): Your baby is moving less than usual, has stopped moving, or the usual pattern has changed. Call now, even at night. [5, 15, 21]
- Right away (under "Also call right away if"): You have thoughts of harming yourself or your baby. In the US, call or text 988, the Suicide & Crisis Lifeline. [5, 6]
- Right away (under "Also call right away if"): You have any of these signs and cannot reach your maternity unit or clinician. Go to the hospital, or call 911 if it may be life-threatening. [5, 17]

- Status: Awaiting clinician sign-off

### library.sleep-in-pregnancy (“Sleep in pregnancy”) — Pregnancy only
Sources (last read December 2026):
- **[1]** — Office on Women's Health, U.S. Department of Health and Human Services, Body changes and discomforts, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/body-changes-and-discomforts
- **[2]** — Cronin and colleagues, EClinicalMedicine, Going-to-sleep position and the risk of late stillbirth: an individual participant data meta-analysis, 2019. https://pubmed.ncbi.nlm.nih.gov/31193832/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[3]** — Silver, EClinicalMedicine, Maternal Going to Sleep Position and Late Stillbirth: Time to Act but With Care, 2019. https://pmc.ncbi.nlm.nih.gov/articles/PMC6543170/
- **[4]** — American College of Obstetricians and Gynecologists, Can I sleep on my back when I'm pregnant?, reviewed January 2021. https://www.acog.org/womens-health/experts-and-stories/ask-acog/can-i-sleep-on-my-back-when-im-pregnant
- **[5]** — Office on Women's Health, U.S. Department of Health and Human Services, Staying healthy and safe, updated December 2026. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/staying-healthy-and-safe
- **[6]** — MedlinePlus, U.S. National Library of Medicine, Pregnancy and Medicines (health topic), updated July 2025. https://medlineplus.gov/pregnancyandmedicines.html
- **[7]** — Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy and medicines, updated December 2024. https://womenshealth.gov/a-z-topics/pregnancy-and-medicines
- **[8]** — American College of Obstetricians and Gynecologists, Depression During Pregnancy, reviewed November 2024. https://www.acog.org/womens-health/faqs/depression-during-pregnancy
- **[9]** — Office on Women's Health, U.S. Department of Health and Human Services, Insomnia, updated December 2026. https://womenshealth.gov/a-z-topics/insomnia
- **[10]** — Shang and colleagues, Sleep Medicine, Cognitive behavioral therapy for insomnia in pregnant women: a systematic review and meta-analysis, 2023. https://pubmed.ncbi.nlm.nih.gov/37952481/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[11]** — Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy complications, updated March 2026. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/pregnancy-complications
- **[12]** — MedlinePlus, U.S. National Library of Medicine, Intrahepatic cholestasis of pregnancy, updated April 2024. https://medlineplus.gov/genetics/condition/intrahepatic-cholestasis-of-pregnancy/
- **[13]** — Behm and colleagues, Centers for Disease Control and Prevention, Journal of Women's Health, A National Communication Effort Addressing Maternal Mortality in the United States: Implementation of the Hear Her Campaign, 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC10964150/
- **[14]** — Office on Women's Health, U.S. Department of Health and Human Services, Prenatal care and tests, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/prenatal-care-and-tests
- **[15]** — MedlinePlus, U.S. National Library of Medicine, Pulmonary Embolism, updated August 2026. https://medlineplus.gov/pulmonaryembolism.html
- **[16]** — American College of Obstetricians and Gynecologists, Preterm Labor and Birth, reviewed January 2026. https://www.acog.org/womens-health/faqs/preterm-labor-and-birth
- **[17]** — MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy (health topic), updated June 2025. https://medlineplus.gov/ectopicpregnancy.html
- **[18]** — American College of Obstetricians and Gynecologists, Preeclampsia and High Blood Pressure During Pregnancy, reviewed April 2025. https://www.acog.org/womens-health/faqs/preeclampsia-and-high-blood-pressure-during-pregnancy
- **[19]** — American College of Obstetricians and Gynecologists, Morning Sickness: Nausea and Vomiting of Pregnancy, reviewed November 2025. https://www.acog.org/womens-health/faqs/morning-sickness-nausea-and-vomiting-of-pregnancy
- **[20]** — MedlinePlus, U.S. National Library of Medicine, Deep Vein Thrombosis, updated November 2025. https://medlineplus.gov/deepveinthrombosis.html

**Read as a summary only:** [2], [10].

Summary
- Why nights get harder, how to settle on your side, and what to ask about.

Talk
- Sleep often gets harder as your belly grows. It can be tough to get comfortable, and you may be up often to use the bathroom. Leg cramps and a busy baby can wake you too. [1]
- From 28 weeks, the safest way to fall asleep is on your side. Left or right is fine. ACOG says side sleeping may be best from the second trimester on. Studies link falling asleep on your back late in pregnancy with a higher risk of stillbirth. [2, 3, 4]
- Lying on your back can press on a large blood vessel. That may lower blood flow to the baby and make you dizzy. If you wake up on your back, try not to worry. The studies are about how you fall asleep, not how you wake. Turn onto your side and go back to sleep. [3, 4, 5]

Points
- From 28 weeks, go to sleep on your side. [2, 3]
- Either side is fine. [2, 3]
- Waking up on your back is not a reason to panic. Just roll over. [3]
- Ask before you take anything for sleep, even an herbal product. [6, 7]
- Poor sleep with low mood deserves a talk with a clinician. [8]

What helps
- Side sleeping with pillows. Label: Some evidence. Pooled studies link falling asleep on the back with a higher risk of late stillbirth, which is why side sleeping is advised. Bend your knees, and put one pillow between them and one under your belly. [2, 3, 4]
- A steady bedtime. Label: Not rated yet. Go to bed and get up at about the same time each day. Keep late afternoon and evening for being awake, not for naps. [1, 9]
- Less caffeine and fluid at night. Label: Not rated yet. Skip coffee, tea, and cola in the evening. Drink more of your fluids earlier in the day so you get up less at night. [1, 9]
- Winding down. Label: Not rated yet. Slow breathing, quiet music, or another way to relax before bed may help you settle. [9]
- Talking therapy for insomnia. Label: Limited evidence. There is a therapy made for insomnia called CBT-I. A 2023 review describes it as a first choice that may ease insomnia in pregnancy. Ask a clinician if it fits you. [9, 10]

When to see a clinician (the line "Very itchy skin, or baby moving less? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- Lack of sleep is bothering you or making days hard. [11]
- You cannot sleep and also feel hopeless, or have lost interest in things you enjoy. [8]
- Worry or low mood is affecting your daily life. [8]
- Right away: You have very itchy skin that keeps you awake or gets worse at night, or itchy palms or soles. This can be a sign of a liver condition. [12]
- Right away: Your baby is moving less than usual, has stopped moving, or the usual pattern has changed. Call now, even at night. [11, 13, 14]
- Right away: You have chest pain, or you are suddenly short of breath or breathless lying down. [13, 15]
- Right away (under "Also call right away if"): You are bleeding from the vagina, or fluid is leaking or gushing out. [11, 13, 16]
- Right away (under "Also call right away if"): You have belly pain that is severe, constant, or does not go away, or you have shoulder pain. [13, 17, 18]
- Right away (under "Also call right away if"): Before 37 weeks, you have regular cramps or tightenings, pelvic pressure, a new dull backache, or a change in your discharge. [16]
- Right away (under "Also call right away if"): You have a severe headache, a headache that will not go away, blurred vision, or you see spots or flashing lights. [13, 18]
- Right away (under "Also call right away if"): Your face, hands, or feet swell suddenly, or you have pain high in your belly or under your ribs. [1, 13, 18]
- Right away (under "Also call right away if"): You have a fever of 100.4 F (38 C) or higher, or chills. [11, 13]
- Right away (under "Also call right away if"): You cannot keep fluids down, you vomit blood, or you pass very little urine or none. [13, 19]
- Right away (under "Also call right away if"): One leg is swollen, painful, or a different color. [13, 20]
- Right away (under "Also call right away if"): You feel faint, very dizzy, or very weak. [11, 13]
- Right away (under "Also call right away if"): It burns or hurts when you pass urine. [11]
- Right away (under "Also call right away if"): You have thoughts of harming yourself or your baby. In the US, call or text 988, the Suicide & Crisis Lifeline. [8, 11]
- Right away (under "Also call right away if"): You have any of these signs and cannot reach your maternity unit or clinician. Go to the hospital, or call 911 if it may be life-threatening. [11, 16]

- Status: Awaiting clinician sign-off

### library.back-pain-in-pregnancy (“Back pain in pregnancy”) — Pregnancy only
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, Back Pain During Pregnancy, reviewed October 2025. https://www.acog.org/womens-health/faqs/back-pain-during-pregnancy
- **[2]** — Office on Women's Health, U.S. Department of Health and Human Services, Body changes and discomforts, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/body-changes-and-discomforts
- **[3]** — American College of Obstetricians and Gynecologists, Preterm Labor and Birth, reviewed January 2026. https://www.acog.org/womens-health/faqs/preterm-labor-and-birth
- **[4]** — Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy complications, updated March 2026. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/pregnancy-complications
- **[5]** — American College of Obstetricians and Gynecologists, Exercise During Pregnancy, reviewed November 2025. https://www.acog.org/womens-health/faqs/exercise-during-pregnancy
- **[6]** — MedlinePlus, U.S. National Library of Medicine, Pregnancy and Medicines (health topic), updated July 2025. https://medlineplus.gov/pregnancyandmedicines.html
- **[7]** — Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy and medicines, updated December 2024. https://womenshealth.gov/a-z-topics/pregnancy-and-medicines
- **[8]** — Behm and colleagues, Centers for Disease Control and Prevention, Journal of Women's Health, A National Communication Effort Addressing Maternal Mortality in the United States: Implementation of the Hear Her Campaign, 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC10964150/
- **[9]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, National Institutes of Health, What are the symptoms of SCI?, reviewed January 2022. https://www.nichd.nih.gov/health/topics/spinalinjury/conditioninfo/symptoms
- **[10]** — Review, Journal of the American Academy of Orthopaedic Surgeons, Cauda equina syndrome, 2008. https://pubmed.ncbi.nlm.nih.gov/18664636/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[11]** — MedlinePlus, U.S. National Library of Medicine, Spinal Cord Injuries, updated January 2026. https://medlineplus.gov/spinalcordinjuries.html
- **[12]** — MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy (health topic), updated June 2025. https://medlineplus.gov/ectopicpregnancy.html
- **[13]** — American College of Obstetricians and Gynecologists, Preeclampsia and High Blood Pressure During Pregnancy, reviewed April 2025. https://www.acog.org/womens-health/faqs/preeclampsia-and-high-blood-pressure-during-pregnancy
- **[14]** — American College of Obstetricians and Gynecologists, Morning Sickness: Nausea and Vomiting of Pregnancy, reviewed November 2025. https://www.acog.org/womens-health/faqs/morning-sickness-nausea-and-vomiting-of-pregnancy
- **[15]** — MedlinePlus, U.S. National Library of Medicine, Pulmonary Embolism, updated August 2026. https://medlineplus.gov/pulmonaryembolism.html
- **[16]** — MedlinePlus, U.S. National Library of Medicine, Deep Vein Thrombosis, updated November 2025. https://medlineplus.gov/deepveinthrombosis.html
- **[17]** — Office on Women's Health, U.S. Department of Health and Human Services, Prenatal care and tests, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/prenatal-care-and-tests
- **[18]** — American College of Obstetricians and Gynecologists, Depression During Pregnancy, reviewed November 2024. https://www.acog.org/womens-health/faqs/depression-during-pregnancy

**Read as a summary only:** [10].

Summary
- Why backs ache in pregnancy, gentle ways to ease it, and the signs to call about.

Talk
- Back pain is one of the most common aches of pregnancy, above all in the later months. [1]
- Your growing belly shifts your balance and stretches the muscles that hold up your spine. Your back then has to work harder, so it may ache more by evening. [1]
- Hormones also loosen the joints around your pelvis to get ready for birth. Some people feel this low in the back, near the pubic bone, in the groin, or in the thighs. [1, 2]
- The pain usually goes away after the birth, though for some it lasts for months. [1]
- Back pain can also be an early sign of labor or an infection. That is why new pain, or pain with other signs, should be checked. [1, 3, 4]

Points
- An achy back is very common in pregnancy. [1]
- Staying active can ease back pain for many people. [1, 5]
- In the second or third trimester, call right away about new back pain, because it can be a sign of early labor. [1, 3]
- Back pain with fever, bleeding, or burning when you pass urine needs a call right away. [1, 4]

What helps
- Gentle activity. Label: Not rated yet. Walking and moving in water are good choices for many people. Ask your clinician which exercises are safe for you. Stop if something hurts. [1]
- Everyday support. Label: Not rated yet. Wear low shoes with good support, not high heels. Put a small pillow behind your lower back when you sit. If you must lift something, squat, bend your knees, and keep your back straight. [1]
- Side sleeping with pillows. Label: Not rated yet. Lie on your side with your knees bent. Try a pillow between your knees and one under your belly. [1]
- Warmth or cold on sore muscles. Label: Not rated yet. Use a heating pad on its lowest setting, wrapped in a towel, on your back. A cold pack can help too. Keep either one on for a short time only. [1]
- Physical therapy and pain relief. Label: Ask a clinician. Ask about physical therapy or a support belt. Ask which pain relief is safe for you before you take any, even one you can buy without a prescription. [1, 6, 7]

When to see a clinician (the line "Severe or new back pain? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- Back pain lasts more than two weeks. [1]
- Pain does not get better, or makes it hard to move around or sleep. [2]
- Pain is wearing you down or keeping you from your usual day. [4]
- Right away: You have severe back pain, or new back pain in the second or third trimester. [1, 3, 8]
- Right away: You have pain in your side, under your ribs. [4]
- Right away: You have pain, tingling, weakness, or numbness in both legs, or you lose feeling in a leg, your buttocks, or your genitals. Call 911. [9, 10]
- Right away: You have back pain and trouble passing urine, or you lose control of your bladder or bowels. Call 911. [9, 10]
- Right away: You have back pain after a serious accident, or back pain with chest pain. Call 911. [8, 9, 11]
- Right away: Before 37 weeks, you have regular cramps or tightenings, pelvic pressure, a new dull backache, or a change in your discharge. [3]
- Right away (under "Also call right away if"): You are bleeding from the vagina, or fluid is leaking or gushing out. [3, 4, 8]
- Right away (under "Also call right away if"): You have a fever of 100.4 F (38 C) or higher, or chills. [4, 8]
- Right away (under "Also call right away if"): It burns or hurts when you pass urine. [4]
- Right away (under "Also call right away if"): You have belly pain that is severe, constant, or does not go away, or you have shoulder pain. [8, 12, 13]
- Right away (under "Also call right away if"): You have a severe headache, a headache that will not go away, blurred vision, or you see spots or flashing lights. [8, 13]
- Right away (under "Also call right away if"): Your face, hands, or feet swell suddenly, or you have pain high in your belly or under your ribs. [2, 8, 13]
- Right away (under "Also call right away if"): You cannot keep fluids down, you vomit blood, or you pass very little urine or none. [8, 14]
- Right away (under "Also call right away if"): You have chest pain, or you are suddenly short of breath or breathless lying down. [8, 15]
- Right away (under "Also call right away if"): One leg is swollen, painful, or a different color. [8, 16]
- Right away (under "Also call right away if"): You feel faint, very dizzy, or very weak. [4, 8]
- Right away (under "Also call right away if"): Your baby is moving less than usual, has stopped moving, or the usual pattern has changed. Call now, even at night. [4, 8, 17]
- Right away (under "Also call right away if"): You have thoughts of harming yourself or your baby. In the US, call or text 988, the Suicide & Crisis Lifeline. [4, 18]
- Right away (under "Also call right away if"): You have any of these signs and cannot reach your maternity unit or clinician. Go to the hospital, or call 911 if it may be life-threatening. [3, 4]

- Status: Awaiting clinician sign-off

### library.your-babys-movements (“Your baby's movements”) — Pregnancy only
Sources (last read December 2026):
- **[1]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, National Institutes of Health, About Pregnancy, reviewed May 2024. https://www.nichd.nih.gov/health/topics/pregnancy/conditioninfo
- **[2]** — Office on Women's Health, U.S. Department of Health and Human Services, Stages of pregnancy, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/stages-pregnancy
- **[3]** — MedlinePlus, U.S. National Library of Medicine, Stillbirth, updated July 2025. https://medlineplus.gov/stillbirth.html
- **[4]** — Behm and colleagues, Centers for Disease Control and Prevention, Journal of Women's Health, A National Communication Effort Addressing Maternal Mortality in the United States: Implementation of the Hear Her Campaign, 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC10964150/
- **[5]** — Office on Women's Health, U.S. Department of Health and Human Services, Prenatal care and tests, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/prenatal-care-and-tests
- **[6]** — American College of Obstetricians and Gynecologists, Special Tests for Monitoring Fetal Well-Being, reviewed January 2026. https://www.acog.org/womens-health/faqs/special-tests-for-monitoring-fetal-well-being
- **[7]** — Piron-Dumitrascu and colleagues, Journal of Medicine and Life, Non-invasive monitoring solutions in the second trimester of pregnancy, 2025. https://pmc.ncbi.nlm.nih.gov/articles/PMC12467439/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[8]** — Office on Women's Health, U.S. Department of Health and Human Services, Pregnancy complications, updated March 2026. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/pregnancy-complications
- **[9]** — Thompson and colleagues, BMC Medicine, A better understanding of the association between maternal perception of foetal movements and late stillbirth, 2021. https://pmc.ncbi.nlm.nih.gov/articles/PMC8591897/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[10]** — American College of Obstetricians and Gynecologists, Preterm Labor and Birth, reviewed January 2026. https://www.acog.org/womens-health/faqs/preterm-labor-and-birth
- **[11]** — MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy (health topic), updated June 2025. https://medlineplus.gov/ectopicpregnancy.html
- **[12]** — American College of Obstetricians and Gynecologists, Preeclampsia and High Blood Pressure During Pregnancy, reviewed April 2025. https://www.acog.org/womens-health/faqs/preeclampsia-and-high-blood-pressure-during-pregnancy
- **[13]** — Office on Women's Health, U.S. Department of Health and Human Services, Body changes and discomforts, updated September 2025. https://womenshealth.gov/pregnancy/youre-pregnant-now-what/body-changes-and-discomforts
- **[14]** — American College of Obstetricians and Gynecologists, Morning Sickness: Nausea and Vomiting of Pregnancy, reviewed November 2025. https://www.acog.org/womens-health/faqs/morning-sickness-nausea-and-vomiting-of-pregnancy
- **[15]** — MedlinePlus, U.S. National Library of Medicine, Pulmonary Embolism, updated August 2026. https://medlineplus.gov/pulmonaryembolism.html
- **[16]** — MedlinePlus, U.S. National Library of Medicine, Deep Vein Thrombosis, updated November 2025. https://medlineplus.gov/deepveinthrombosis.html
- **[17]** — American College of Obstetricians and Gynecologists, Depression During Pregnancy, reviewed November 2024. https://www.acog.org/womens-health/faqs/depression-during-pregnancy

**Read as a summary only:** [7], [9].

Summary
- What movements feel like, getting to know the pattern, and when to call right away.

Talk
- Many people start to feel movement at about 20 weeks. In a first pregnancy it can be harder to notice. If you have felt nothing by 24 weeks, tell your midwife or clinician. [1, 2, 3]
- Early movements can feel like a light flutter. Later you may feel kicks, stretches, and wiggles. [2]
- There is no set number that is right for every baby. What matters is your own baby's usual pattern, and any change from it. [4, 5]
- Moving less can be a sign that a baby needs care. Calling early means you and your baby can be checked sooner. If movements slow down, stop, or change, call your maternity unit or clinician at once, day or night. [4, 5, 6]
- A normal count cannot tell you that your baby is well, and neither can an app or a home heartbeat monitor. If something feels different, call, whatever the count says. [4, 7]

Points
- Get to know what is usual for your baby. [4, 5]
- Fewer movements, no movements, or a changed pattern means call now, not tomorrow. [4, 5, 8]
- Movements should not fade as labor gets near, or during labor. [9]
- Do not use a home heartbeat monitor to check on your baby. [7]
- No app, including Solia, can show that your baby is well. [7]

What helps
- Learning the pattern. Label: Not rated yet. Notice how your baby usually moves from day to day, above all from 28 weeks. Counting is one way to keep track, so ask your care team if they want you to count. [5, 6]
- Counting, if your care team asks. Label: Not rated yet. Some clinicians ask people to time how long it takes to feel 10 movements. Advice differs from place to place, so ask how to count, how often, and when to call. If you count and feel fewer than 10 in two hours, call right away. If the pattern already feels different, do not wait to finish a count. [4, 5, 6, 8]
- Being checked. Label: Ask a clinician. When you call about a change, your care team will need to check the movements and the heartbeat. Call again if it happens again. [5, 6]

When to see a clinician (the line "Baby moving less or differently? See when to call" stays on every part of the topic; it is new wording, drawn from the list below)
- You are 24 weeks and have not felt your baby move yet. Call today. [3]
- You are not sure what is usual, or how your care team wants you to keep track. Ask before your next visit. [5, 6]
- Right away: Your baby is moving less than usual. [4, 5, 8]
- Right away: You cannot feel your baby moving anymore. [4, 5]
- Right away: There is any change in your baby's usual pattern of movements. Do not wait until the next day. Call even in the middle of the night. [4, 5]
- Right away (under "Also call right away if"): You are bleeding from the vagina, or fluid is leaking or gushing out. [4, 8, 10]
- Right away (under "Also call right away if"): You have belly pain that is severe, constant, or does not go away, or you have shoulder pain. [4, 11, 12]
- Right away (under "Also call right away if"): Before 37 weeks, you have regular cramps or tightenings, pelvic pressure, a new dull backache, or a change in your discharge. [10]
- Right away (under "Also call right away if"): You have a severe headache, a headache that will not go away, blurred vision, or you see spots or flashing lights. [4, 12]
- Right away (under "Also call right away if"): Your face, hands, or feet swell suddenly, or you have pain high in your belly or under your ribs. [4, 12, 13]
- Right away (under "Also call right away if"): You have a fever of 100.4 F (38 C) or higher, or chills. [4, 8]
- Right away (under "Also call right away if"): You cannot keep fluids down, you vomit blood, or you pass very little urine or none. [4, 14]
- Right away (under "Also call right away if"): You have chest pain, or you are suddenly short of breath or breathless lying down. [4, 15]
- Right away (under "Also call right away if"): One leg is swollen, painful, or a different color. [4, 16]
- Right away (under "Also call right away if"): You feel faint, very dizzy, or very weak. [4, 8]
- Right away (under "Also call right away if"): It burns or hurts when you pass urine. [8]
- Right away (under "Also call right away if"): You have thoughts of harming yourself or your baby. In the US, call or text 988, the Suicide & Crisis Lifeline. [8, 17]
- Right away (under "Also call right away if"): You have any of these signs and cannot reach your maternity unit or clinician. Go to the hospital, or call 911 if it may be life-threatening. [8, 10]

- Status: Awaiting clinician sign-off

### library.hot-flashes (“Hot flashes”) — Perimenopause and Menopause
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, The Menopause Years, reviewed December 2025. https://www.acog.org/womens-health/faqs/the-menopause-years
- **[2]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause symptoms and relief, updated October 2026. https://womenshealth.gov/menopause/menopause-symptoms-and-relief
- **[3]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause basics, updated October 2026. https://womenshealth.gov/menopause/menopause-basics
- **[4]** — Cochrane Database of Systematic Reviews, Black cohosh for menopausal symptoms, 2012. https://pubmed.ncbi.nlm.nih.gov/22972105/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[5]** — The North American Menopause Society, Menopause, The 2023 nonhormone therapy position statement, 2023. https://pubmed.ncbi.nlm.nih.gov/37252752/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[6]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause treatment, updated October 2026. https://womenshealth.gov/menopause/menopause-treatment
- **[7]** — Systematic review and meta-analysis (PubMed 35904028), Effects of exercise on vasomotor symptoms in menopausal women, 2022. https://pubmed.ncbi.nlm.nih.gov/35904028/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[8]** — American College of Obstetricians and Gynecologists, Hormone Therapy for Menopause, updated October 2021, reviewed February 2024. https://www.acog.org/womens-health/faqs/hormone-therapy-for-menopause
- **[9]** — MedlinePlus, U.S. National Library of Medicine, Menopause, updated 2026. https://medlineplus.gov/menopause.html Read 2026-12-30.
- **[10]** — MedlinePlus, U.S. National Library of Medicine, Herbal Medicine, updated 2025. https://medlineplus.gov/herbalmedicine.html Read 2026-12-30.
- **[11]** — MedlinePlus, U.S. National Library of Medicine, Arrhythmia, updated 2025. https://medlineplus.gov/arrhythmia.html Read 2026-12-30.
- **[12]** — MedlinePlus, U.S. National Library of Medicine, Tuberculosis, updated 2024. https://medlineplus.gov/tuberculosis.html Read 2026-12-30.
- **[13]** — MedlinePlus, U.S. National Library of Medicine, Lymphoma, updated 2024. https://medlineplus.gov/lymphoma.html Read 2026-12-30.

**Read as a summary only:** [4], [5], [7].

Summary
- What a hot flash is, what has been tested, and how to describe yours.

Talk
- A hot flash is a wave of heat that comes on fast, mostly in the face, neck, and chest. You may also flush and sweat. [1, 2, 9]
- One can pass in seconds or go on for several minutes. Some people get a few in a month, and others get several in a day. [1]
- They are linked with the drop in hormones around menopause, and they can start while you still have periods. When they come during sleep, they are called night sweats. [1, 2, 9]
- Many people have them for years. The average is about 7 to 12 years, and for some people it is longer. They can be mild, or strong enough to disrupt your day. [2, 3]
- Herbal products are often sold for hot flashes, but few have been well studied. A Cochrane review of black cohosh did not find enough evidence to support it. Some herbs can clash with medicines or cause harm, so ask a clinician or pharmacist first. [1, 4, 10]

Points
- Hot flashes can begin before your periods stop. [1, 2]
- How often they come, and how strong they are, differs a lot from person to person. [1, 2]
- There are hormone and nonhormone treatments, and each has benefits and risks. [2]
- Common tips, such as cooling down or avoiding triggers, have less proof behind them than many people think. [5]
- "Natural" on a label does not tell you that a product is safe or that it works. [1, 10]

What helps
- Cognitive behavioral therapy (CBT). Label: Good evidence. This is a practical kind of talk therapy. The Menopause Society recommends it for hot flashes. It can lower how much they bother you, even if they still come. [5, 6]
- Layers and cooler air. Label: Limited evidence. Dressing in layers or using a small fan may feel good in the moment. Studies have not clearly shown that cooling cuts down hot flashes, so think of it as comfort. [5, 9]
- Looking for your own triggers. Label: Limited evidence. Spicy food, caffeine, alcohol, and smoking are often named as triggers. Research has not shown that avoiding them works for everyone. If you see a clear link in your own log, it may be worth a try. [5, 9]
- Regular movement. Label: Limited evidence. Studies disagree on whether exercise eases hot flashes, and the evidence is weak. It has other benefits in midlife, such as slowing bone loss. [1, 5, 7]
- Treatment from a clinician. Label: Ask a clinician. Options include hormone therapy and several nonhormone prescription medicines. Each has benefits and risks that depend on your age, your health history, and the type of medicine. A clinician can go through them with you, and the choice is shared. [6]

When to see a clinician (the line "Racing heart that will not settle? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- Hot flashes disturb your sleep, your work, or your day, or you want to know your options. [2, 9]
- Your heart often beats fast, pounds, or flutters, even if you feel well otherwise. [11]
- You sweat heavily and also have a fever, a cough, or weight loss you cannot explain. [12, 13]
- You have any bleeding or spotting after 12 months without a period, even once. Do not put off the visit. [2, 3]
- Right away: Your heart keeps racing or pounding and does not calm down, or it comes with chest pain, trouble breathing, or feeling faint. [11] Chest pain and trouble breathing: sourced. The racing heart that does not calm down on its own, and faintness, as a reason for urgent care: **needs a replacement source; clinician to confirm**

- Status: Awaiting clinician sign-off

### library.night-sweats-and-sleep (“Night sweats and sleep”) — Perimenopause and Menopause
Sources (last read December 2026):
- **[1]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause symptoms and relief, updated October 2026. https://womenshealth.gov/menopause/menopause-symptoms-and-relief
- **[2]** — American College of Obstetricians and Gynecologists, The Menopause Years, reviewed December 2025. https://www.acog.org/womens-health/faqs/the-menopause-years
- **[3]** — Moon and colleagues, Women's Health Nursing, Effects of cognitive behavioral therapy on sleep quality and insomnia severity in women with menopausal insomnia, 2025. https://pubmed.ncbi.nlm.nih.gov/41531400/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[4]** — Lam and colleagues, Menopause, Behavioral interventions for improving sleep outcomes in menopausal women, 2022. https://pubmed.ncbi.nlm.nih.gov/36067398/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[5]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause treatment, updated October 2026. https://womenshealth.gov/menopause/menopause-treatment
- **[6]** — American College of Obstetricians and Gynecologists, Mood Changes During Perimenopause Are Real. Here's What to Know., published April 2023, reviewed February 2025. https://www.acog.org/womens-health/experts-and-stories/the-latest/mood-changes-during-perimenopause-are-real-heres-what-to-know
- **[7]** — The North American Menopause Society, Menopause, The 2023 nonhormone therapy position statement, 2023. https://pubmed.ncbi.nlm.nih.gov/37252752/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[8]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause basics, updated October 2026. https://womenshealth.gov/menopause/menopause-basics
- **[9]** — National Institute of Mental Health, Depression, revised 2024. https://www.nimh.nih.gov/health/publications/depression
- **[10]** — Office on Women's Health, U.S. Department of Health and Human Services, Insomnia, updated 2026. https://womenshealth.gov/a-z-topics/insomnia Read 2026-12-30.
- **[11]** — MedlinePlus, U.S. National Library of Medicine, Insomnia, updated 2024. https://medlineplus.gov/insomnia.html Read 2026-12-30.
- **[12]** — MedlinePlus, U.S. National Library of Medicine, Menopause, updated 2026. https://medlineplus.gov/menopause.html Read 2026-12-30.
- **[13]** — MedlinePlus, U.S. National Library of Medicine, Sleep Apnea, updated 2025. https://medlineplus.gov/sleepapnea.html Read 2026-12-30.
- **[14]** — MedlinePlus, U.S. National Library of Medicine, Sweat, updated 2024. https://medlineplus.gov/sweat.html Read 2026-12-30.
- **[15]** — MedlinePlus, U.S. National Library of Medicine, Tuberculosis, updated 2024. https://medlineplus.gov/tuberculosis.html Read 2026-12-30.
- **[16]** — MedlinePlus, U.S. National Library of Medicine, Lymphoma, updated 2024. https://medlineplus.gov/lymphoma.html Read 2026-12-30.
- **[17]** — MedlinePlus, U.S. National Library of Medicine, Hyperthyroidism, updated 2024. https://medlineplus.gov/hyperthyroidism.html Read 2026-12-30.
- **[18]** — MedlinePlus, U.S. National Library of Medicine, Arrhythmia, updated 2025. https://medlineplus.gov/arrhythmia.html Read 2026-12-30.

**Read as a summary only:** [3], [4], [7].

Summary
- Why nights can get harder in midlife, and what may help you rest.

Talk
- Night sweats are hot flashes that happen while you sleep. They can wake you up and leave you worn out the next day. [1, 2]
- Sweats are only one reason for a bad night. You may find it hard to fall asleep, or wake long before you planned to. A full bladder, a low mood, or worry can also break up sleep. [1, 2, 10]
- Poor sleep can spill into the day. It may leave you tired, irritable, or anxious, and make it hard to focus. [10, 11]
- Not every night sweat comes from menopause. Low blood sugar, thyroid problems, and some infections can also cause heavy sweating. Anyone can sweat when a room is too hot. [14, 15]
- Sleep apnea is another cause of broken sleep, and it can start around menopause. Breathing stops again and again in the night, and often restarts with a snort or a choking sound. It needs treatment, so it is worth asking about. [1, 13]

Points
- Night sweats and trouble sleeping often come together, but you can have one without the other. [1, 12]
- Easing night sweats may also help you sleep. [1]
- Trouble sleeping can be treated, so it is worth telling a clinician. [1, 10]
- Loud snoring with choking sounds, or pauses in breathing that someone else notices, should be checked. [13]
- Poor sleep can make you drowsy at the wheel. If you feel sleepy, do not drive. [11, 13]

What helps
- CBT for insomnia (CBT-I). Label: Some evidence. This program works on the habits and worries that keep you awake. In reviews of women around menopause, it improved sleep. One review rated the overall proof as very low quality, so results may vary. You usually work with a therapist over a number of weeks. [3, 4, 10]
- A steady sleep routine. Label: Not rated yet. Get up at the same time each day, and go to bed when you feel sleepy. Give yourself a quiet hour first, with screens off. Caffeine and alcohol close to bedtime can keep you up. [6, 10]
- A cooler bed and room. Label: Limited evidence. Try layers you can take off, a cool bedroom, or a fan. This can feel better, but research has not clearly shown that it reduces sweats. [6, 7, 12]
- Movement during the day. Label: Limited evidence. In a review of studies in midlife women, exercise was linked with better sleep. The proof was rated very low quality. Finish hard exercise well before bed. [4, 10]
- Treatment from a clinician. Label: Ask a clinician. A clinician can look for the cause and talk about options for sweats, for sleep, or for both. These include hormone and nonhormone medicines, and each has benefits and risks that depend on you. Ask before you use a sleep aid from the store. [5, 10]

When to see a clinician (the line "Racing heart, or thoughts of harming yourself? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- Night sweats keep waking you, soak your bedding, or have you worried. [1, 16]
- Night sweats come with a fever, a cough, diarrhea, or weight loss you cannot explain. [15, 16, 17] Diarrhea is supported only as a sign of an overactive thyroid; please confirm it belongs here.
- Trouble sleeping has gone on for months, or it gets in the way of your days. [10]
- You snort, choke, or stop breathing in your sleep, or you are very tired every day. [13]
- You have any bleeding or spotting after 12 months without a period, even once. Do not put off the visit. [1, 8]
- Right away: Your heart keeps racing or pounding and does not calm down, or it comes with chest pain, trouble breathing, or feeling faint. [18] Chest pain and trouble breathing: sourced. The racing heart that does not calm down on its own, and faintness, as a reason for urgent care: **needs a replacement source; clinician to confirm**
- Right away: You have thoughts of suicide or of harming yourself. In the US, call or text 988, the Suicide & Crisis Lifeline, at any hour. If your life is in danger, get emergency help now. [1, 9]

- Status: Awaiting clinician sign-off

### library.changing-periods-in-perimenopause (“Changing periods in perimenopause”) — Perimenopause only, not Menopause
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, My Periods Have Changed. Is Menopause Around the Corner?, published October 2020, reviewed February 2026. https://www.acog.org/womens-health/experts-and-stories/the-latest/my-periods-have-changed-is-menopause-around-the-corner
- **[2]** — American College of Obstetricians and Gynecologists, The Menopause Years, reviewed December 2025. https://www.acog.org/womens-health/faqs/the-menopause-years
- **[3]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause basics, updated October 2026. https://womenshealth.gov/menopause/menopause-basics
- **[4]** — American College of Obstetricians and Gynecologists, Perimenopausal Bleeding and Bleeding After Menopause, updated October 2020, reviewed February 2024. https://www.acog.org/womens-health/faqs/perimenopausal-bleeding-and-bleeding-after-menopause
- **[5]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause symptoms and relief, updated October 2026. https://womenshealth.gov/menopause/menopause-symptoms-and-relief
- **[6]** — American College of Obstetricians and Gynecologists, Abnormal Uterine Bleeding, updated December 2021, reviewed August 2025. https://www.acog.org/womens-health/faqs/abnormal-uterine-bleeding
- **[7]** — American College of Obstetricians and Gynecologists, Heavy Menstrual Bleeding, updated May 2021, reviewed May 2026. https://www.acog.org/womens-health/faqs/heavy-menstrual-bleeding
- **[8]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause treatment, updated October 2026. https://womenshealth.gov/menopause/menopause-treatment
- **[9]** — American College of Obstetricians and Gynecologists, Ectopic Pregnancy, reviewed April 2026. https://www.acog.org/womens-health/faqs/ectopic-pregnancy

**Read as a summary only:** none; every source was read in full.

Summary
- What often shifts, which bleeding needs a check, and what to write down.

Talk
- A change in your periods is often the first sign of perimenopause. This is the stretch of years before periods stop for good. It often begins in the 40s, though some people notice signs earlier. [1, 2, 3]
- The gap between periods may get shorter or longer. Bleeding may be lighter or heavier than you are used to, and some periods may not come at all. [4, 5]
- The reason is that your ovaries no longer release an egg every month. Without that regular release, the lining of the uterus can get too thick, and bleeding can become irregular or heavy. [4, 6]
- You reach menopause when 12 months have gone by with no period and no spotting. In the United States this happens at about 51 or 52 on average. Until then, you can still get pregnant, even if you skip periods. [3, 4]
- Not every change comes from perimenopause. Thyroid problems, fibroids, and small growths called polyps can also change bleeding. That is why it helps to tell a clinician what you see, even when the change seems normal. [1, 2, 4, 6]

Points
- Periods that change in timing and flow are common in perimenopause. [4, 5]
- Bleeding between periods or after sex is not a usual part of it and should be checked. [4]
- Any bleeding after menopause needs a visit, even if it happens once. [4, 5]
- Blood tests for hormones are not usually needed to tell if you are in perimenopause. [3]
- Cycle dates in an app are estimates, and estimates are not contraception. [3]

What helps
- A simple bleeding record. Label: Not rated yet. Write down the dates, how long bleeding lasts, and how heavy it is. Note any spotting too. A few weeks of notes gives a clinician something clear to work with. [6]
- A check for the cause. Label: Ask a clinician. A clinician may suggest an exam, blood tests, an ultrasound, or a small tissue sample from the uterus. Which ones make sense depends on your bleeding and your history. [1, 4]
- Asking about iron. Label: Ask a clinician. Losing a lot of blood can lead to low iron and anemia. If your periods are heavy, or you feel tired or short of breath, ask if a blood test makes sense. [6, 7]
- Treatment for heavy or irregular bleeding. Label: Ask a clinician. The right choice depends on the cause. Options include hormone medicines, medicines that reduce bleeding, and procedures. Each has benefits and risks to talk through with a clinician. [4, 6, 8]

When to see a clinician (the line "Soaking a pad or tampon every hour? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You have any bleeding or spotting after 12 months without a period, even once. Do not put off the visit. [3, 5]
- You bleed or spot between periods, or after sex. [4]
- Your periods last more than 7 days, or are heavier than they used to be. [4, 6]
- You use pads or tampons in pairs, change them during the night, or pass clots the size of a quarter or larger. [7]
- Your periods start less than 21 days apart, or stop before you turn 40. [3, 6]
- Right away: You soak a pad or tampon every hour for more than 2 hours in a row. [6]
- Right away: You are bleeding heavily and have chest pain, trouble breathing, or feel dizzy or lightheaded. Get emergency care. [6]
- Right away: You could be pregnant and have sudden, strong belly pain, shoulder pain, weakness, or fainting. Get emergency care. [9]

- Status: Awaiting clinician sign-off

### library.mood-changes-in-perimenopause (“Mood changes in perimenopause”) — Perimenopause only, not Menopause
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, Mood Changes During Perimenopause Are Real. Here's What to Know., published April 2023, reviewed February 2025. https://www.acog.org/womens-health/experts-and-stories/the-latest/mood-changes-during-perimenopause-are-real-heres-what-to-know
- **[2]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause symptoms and relief, updated October 2026. https://womenshealth.gov/menopause/menopause-symptoms-and-relief
- **[3]** — Badawy and colleagues, Journal of Affective Disorders, The risk of depression in the menopausal stages, 2024. https://pubmed.ncbi.nlm.nih.gov/38642901/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[4]** — American College of Obstetricians and Gynecologists, My Periods Have Changed. Is Menopause Around the Corner?, published October 2020, reviewed February 2026. https://www.acog.org/womens-health/experts-and-stories/the-latest/my-periods-have-changed-is-menopause-around-the-corner
- **[5]** — National Institute of Mental Health, Depression, revised 2024. https://www.nimh.nih.gov/health/publications/depression
- **[6]** — National Institute of Mental Health, Depression in Women, revised 2023. https://www.nimh.nih.gov/health/publications/depression-in-women
- **[7]** — Liu and colleagues, Frontiers in Psychiatry, Effect of leisure-time physical activity on depression and depressive symptoms in menopausal women, 2025. https://pubmed.ncbi.nlm.nih.gov/39949496/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[8]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause treatment, updated October 2026. https://womenshealth.gov/menopause/menopause-treatment
- **[9]** — Wang and colleagues, Journal of Affective Disorders, The effectiveness of mindfulness-based interventions on menopausal symptoms, 2025. https://pubmed.ncbi.nlm.nih.gov/40194630/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[10]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause basics, updated October 2026. https://womenshealth.gov/menopause/menopause-basics

**Read as a summary only:** [3], [7], [9].

Summary
- Why feelings can shift in these years, and when to ask for support.

Talk
- Feeling more irritable, tearful, or low on energy is common in perimenopause. About 4 in 10 women have changes like these, and they can look a lot like PMS. Unlike PMS, they may come at any time, with no link to your cycle. [1, 2]
- Shifting hormones can affect your emotions as well as your periods. Hot flashes and broken sleep can add stress and make feelings harder to handle. Work, family, and caring for others often pile up at the same age. [1]
- Perimenopause is also a time when depression becomes more likely. A review that pooled seven studies found a higher risk than in the years before it. If you have had depression or anxiety before, it may come back. [1, 3, 4]
- Depression is more than a bad day. Strong sadness, worry, or anger, or losing interest in things you enjoy, can be signs of it. It can also affect sleep, focus, and appetite. [5, 6]
- Depression does not come from anything you did or did not do. Support and treatment can help, and you can ask for them at any point. [2, 5, 6]

Points
- Mood changes in perimenopause are real and common. [1]
- They can have more than one cause, so it helps to look at sleep, stress, and health together. [1]
- Low mood on most days for 2 weeks or longer is a reason to see a clinician. [5, 6]
- Anxiety can happen in these years too, though it has been studied less than depression. [1]
- Depression can be treated, with talk therapy, medicine, or both. [5]

What helps
- Talk therapy. Label: Some evidence. CBT is one kind that is used to treat depression. It may also help with low mood and worry around menopause. It can work in person or online. [2, 5]
- Regular movement. Label: Some evidence. Reviews of studies in midlife women found fewer signs of depression with exercise. They could not say for sure how big the benefit is. It can sit beside treatment, but it does not replace it. [7, 8]
- Mindfulness practice. Label: Limited evidence. Studies found less anxiety and low mood with mindfulness training. The quality of the proof was low to moderate. [9]
- Looking after your sleep. Label: Not rated yet. Too little sleep makes it harder to manage feelings and cope with change. Keeping the same bedtime and wake time is a simple place to start. [1, 8]
- Treatment from a clinician. Label: Ask a clinician. Options include antidepressants and, for some people in perimenopause, hormone therapy. Both have benefits and risks that depend on you. If you already take a medicine for mood, talk with your clinician before you change anything. [1, 5, 8]

When to see a clinician (the line "Thoughts of harming yourself? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You feel low, empty, or hopeless most of the day, nearly every day, for 2 weeks or more. [5, 6]
- You have lost interest in things you usually enjoy. [1, 5]
- Worry, anger, or mood swings get in the way of work, sleep, or relationships. [1, 6]
- You have had depression or anxiety before and feel it coming back. [4]
- You have any bleeding or spotting after 12 months without a period, even once. Do not put off the visit. [2, 10]
- Right away: You have thoughts of suicide or of harming yourself. In the US, call or text 988, the Suicide & Crisis Lifeline, at any hour. If your life is in danger, get emergency help now. [2, 5]

- Status: Awaiting clinician sign-off

### library.vaginal-dryness (“Vaginal dryness”) — Perimenopause and Menopause
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, Experiencing Vaginal Dryness? Here's What You Need to Know., updated October 2020, reviewed April 2026. https://www.acog.org/womens-health/experts-and-stories/the-latest/experiencing-vaginal-dryness-heres-what-you-need-to-know
- **[2]** — American College of Obstetricians and Gynecologists, The Menopause Years, reviewed December 2025. https://www.acog.org/womens-health/faqs/the-menopause-years
- **[3]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause symptoms and relief, updated October 2026. https://womenshealth.gov/menopause/menopause-symptoms-and-relief
- **[4]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause basics, updated October 2026. https://womenshealth.gov/menopause/menopause-basics
- **[5]** — National Institute of Mental Health, Depression, revised 2024. https://www.nimh.nih.gov/health/publications/depression
- **[6]** — Office on Women's Health, U.S. Department of Health and Human Services, Menopause treatment, updated October 2026. https://womenshealth.gov/menopause/menopause-treatment
- **[7]** — American College of Obstetricians and Gynecologists, Perimenopausal Bleeding and Bleeding After Menopause, updated October 2020, reviewed February 2024. https://www.acog.org/womens-health/faqs/perimenopausal-bleeding-and-bleeding-after-menopause
- **[8]** — Danan and colleagues, Annals of Internal Medicine, Hormonal Treatments and Vaginal Moisturizers for Genitourinary Syndrome of Menopause, 2024. https://pubmed.ncbi.nlm.nih.gov/39250810/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[9]** — Office on Women's Health, U.S. Department of Health and Human Services, Period problems, updated 2026. https://womenshealth.gov/menstrual-cycle/period-problems Read 2026-12-30.
- **[10]** — MedlinePlus, U.S. National Library of Medicine, Vaginitis, updated 2024. https://medlineplus.gov/vaginitis.html Read 2026-12-30.
- **[11]** — Office on Women's Health, U.S. Department of Health and Human Services, Douching, updated 2026. https://womenshealth.gov/a-z-topics/douching Read 2026-12-30.
- **[12]** — Office on Women's Health, U.S. Department of Health and Human Services, Urinary tract infections, updated 2026. https://womenshealth.gov/a-z-topics/urinary-tract-infections Read 2026-12-30.
- **[13]** — National Institute of Diabetes and Digestive and Kidney Diseases, Symptoms & Causes of Kidney Infection (Pyelonephritis), reviewed 2024. https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-infection-pyelonephritis/symptoms-causes Read 2026-12-30.
- **[14]** — MedlinePlus, U.S. National Library of Medicine, Sepsis, updated 2023. https://medlineplus.gov/sepsis.html Read 2026-12-30.
- **[15]** — MedlinePlus, U.S. National Library of Medicine, Delirium, updated 2023. https://medlineplus.gov/delirium.html Read 2026-12-30.

**Read as a summary only:** [8].

Summary
- A common change that can be treated, with or without hormones.

Talk
- Dryness, burning, itching, or soreness in or around the vagina is common after menopause. It can start in the years before it too. You may feel it during sex, or just when getting dressed. [1, 3]
- Estrogen helps keep this tissue moist, thick, and stretchy. When estrogen drops, the tissue can get thinner and drier. [1, 2]
- The bladder can be affected as well. You may need to pee more often, or get more urinary tract infections (UTIs). Clinicians group these changes under one name, genitourinary syndrome of menopause, or GSM. [1, 3]
- Some menopause symptoms ease with time, but this one may not. Without treatment, it can get worse over the years. You can bring it up at any visit. [3, 4]
- Menopause is not the only cause. Breastfeeding, some allergy medicines and antidepressants, and cancer treatment can all play a part. Some sprays, soaps, and douches can irritate the area too. If you think a prescribed medicine is part of it, talk with a clinician before you stop it. [1, 5, 10]

Points
- Dryness is common, and there are treatments for it. [3, 6]
- Moisturizers and lubricants do different jobs, and you can use both. [1, 6]
- Sex does not have to hurt, and pain is a good reason to ask for help. [1]
- The Office on Women's Health advises against vaginal laser and other energy treatments for this, because they can cause pain and scarring. [6]
- Bleeding after sex should be checked, even if you think dryness is the cause. [7, 9]

What helps
- Vaginal moisturizer. Label: Limited evidence. This is used every few days, not just for sex, to add moisture. A review found it may ease dryness, but the proof was weak and most studies were short. You can buy one without a prescription. Choose one made for the vagina. [1, 2, 6, 8]
- Lubricant during sex. Label: Not rated yet. A water-based lubricant can cut down on rubbing and pain. Oil-based ones can irritate and can damage condoms. [1, 6]
- Going easy on the skin. Label: Not rated yet. Skip scented soaps, sprays, and douches in and around the vagina. Rinsing the outside with warm water does no harm. [10, 11]
- Treatment from a clinician. Label: Ask a clinician. Options include low-dose hormones placed in the vagina and other prescription medicines. They have benefits and risks that depend on you. If you have or have had breast cancer, talk with your cancer care team before you use any hormone, even in the vagina. [6]

When to see a clinician (the line "UTI signs with a fever or confusion? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You have tried moisturizers or lubricants without enough relief, or dryness gets in the way of daily life or sex. [1, 3]
- Your discharge looks or smells different from usual. [10, 11]
- You bleed after sex or between periods. [7, 9]
- It burns when you pee, or you keep getting UTIs. [3, 12]
- You have any bleeding or spotting after 12 months without a period, even once. Do not put off the visit. [3, 4]
- Right away: You have signs of a UTI along with a fever, chills, blood in your pee, throwing up, or pain in your lower belly, back, side, or groin. This may be a kidney infection. [12, 13] Pain in the lower belly is not named by the kidney infection page; it was kept from the earlier line. Please confirm.
- Right away: You may have a UTI and you become confused or unusually sleepy, or have trouble speaking. Get emergency care. [12, 14, 15]

- Status: Awaiting clinician sign-off

### library.pcos-basics (“PCOS basics”) — only with the PCOS module on, in My Cycle, Trying to conceive and Perimenopause; never in Menopause
Sources (last read December 2026):
- **[1]** — Office on Women's Health, U.S. Department of Health and Human Services, Polycystic ovary syndrome, updated 2026. https://womenshealth.gov/a-z-topics/polycystic-ovary-syndrome
- **[2]** — American College of Obstetricians and Gynecologists, Polycystic Ovary Syndrome (PCOS), updated 2022, reviewed 2025. https://www.acog.org/womens-health/faqs/polycystic-ovary-syndrome-pcos
- **[3]** — Teede and others, The Lancet, Polyendocrine metabolic ovarian syndrome, the new name for polycystic ovary syndrome: a multistep global consensus process, 2026. https://pubmed.ncbi.nlm.nih.gov/42119588/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[4]** — Centers for Disease Control and Prevention, Diabetes and Polycystic Ovary Syndrome (PCOS), 2024. https://www.cdc.gov/diabetes/risk-factors/pcos-polycystic-ovary-syndrome.html
- **[5]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, About Polycystic Ovary Syndrome (PCOS), reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo
- **[6]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, How do health care providers diagnose PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/diagnose
- **[7]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are the symptoms of PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/symptoms
- **[8]** — Kite and others, Systematic Reviews, Exercise, or exercise and diet for the management of polycystic ovary syndrome: a systematic review and meta-analysis, 2019. https://pubmed.ncbi.nlm.nih.gov/30755271/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[9]** — Journal of Obstetrics and Gynaecology Research, The Effect of Exercise on Reproductive and Metabolic Outcomes in Women With Polycystic Ovary Syndrome: A Systematic Review and Meta-Analysis, 2026. https://pubmed.ncbi.nlm.nih.gov/42679860/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[10]** — Nordic summary of the international guideline, International evidence-based guideline on assessment and management of PCOS: A Nordic perspective, 2023. https://pubmed.ncbi.nlm.nih.gov/37983875/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[11]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are the treatments for PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/treatments
- **[12]** — American College of Obstetricians and Gynecologists, Amenorrhea: Absence of Periods, reviewed 2024. https://www.acog.org/womens-health/faqs/amenorrhea-absence-of-periods
- **[13]** — American College of Obstetricians and Gynecologists, Abnormal Uterine Bleeding, updated 2021, reviewed 2025. https://www.acog.org/womens-health/faqs/abnormal-uterine-bleeding
- **[14]** — American College of Obstetricians and Gynecologists, Ectopic Pregnancy, published 2020, reviewed 2026. https://www.acog.org/womens-health/faqs/ectopic-pregnancy
- **[15]** — National Institute of Mental Health, Depression, revised 2024. https://www.nimh.nih.gov/health/publications/depression
- **[16]** — MedlinePlus, U.S. National Library of Medicine, Polycystic Ovary Syndrome, updated 2026. https://medlineplus.gov/polycysticovarysyndrome.html Read 2026-12-30.
- **[17]** — Office on Women's Health, U.S. Department of Health and Human Services, Period problems, updated 2026. https://womenshealth.gov/menstrual-cycle/period-problems Read 2026-12-30.

**Read as a summary only:** [3], [8], [9], [10].

Summary
- What PCOS is, how it can show up, and what a clinician can do to help.

Talk
- PCOS is short for polycystic ovary syndrome, a common hormone condition. It can affect periods, skin, hair, mood, and the way the body uses sugar. In 2026 experts gave it a new name, polyendocrine metabolic ovarian syndrome (PMOS), so you may see both. [1, 2, 3, 5]
- Nobody knows the exact cause. Hormones called androgens are often higher than usual, and the body may not respond well to insulin. It can run in families. [1, 2, 16]
- PCOS looks different from one person to the next. You might have long gaps between periods, extra hair, or acne, or you might notice very little. Despite the old name, some people with PCOS have no cysts, and some people with cysts do not have PCOS. [4, 5, 7, 16]
- The same signs can come from other conditions. That is why a clinician makes the diagnosis, after an exam and tests. An app or a list of symptoms cannot. [1, 6]
- There is no cure, but symptoms can be treated. Having PCOS does not mean you cannot get pregnant. [1, 7]

Points
- PCOS is common, and it is not your fault. [1, 2]
- You do not need to have every sign to have PCOS. [1, 4]
- PCOS is linked with a higher chance of type 2 diabetes and heart problems, so regular check-ups matter. [2, 7]
- Low mood and anxiety are more common with PCOS, and they deserve care too. [1, 7]
- Many people with PCOS become pregnant, some with treatment. [1, 7]

What helps
- Regular movement. Label: Some evidence. In pooled trials, exercise lowered insulin levels in people with PCOS. Some of that research was rated very low quality, so the size of the benefit is not certain. Experts do not point to one best type, so a kind you enjoy is a fair place to start. [8, 9, 10]
- Advice on eating that fits you. Label: Not rated yet. Experts do not single out one eating plan for PCOS. If food or weight is on your mind, a clinician or dietitian can talk through what fits you. [10, 11]
- Support for your mood. Label: Not rated yet. If PCOS comes with anxiety or low mood, talk therapy is one treatment that can help. It can be one to one or in a group. [1, 15]
- Treatment from a clinician. Label: Ask a clinician. The plan depends on your symptoms, your health, and whether you want to get pregnant. Options include hormonal birth control, metformin, and medicines that help with ovulation. Some treatments are not safe in pregnancy, so say if you are trying or might be pregnant. [1, 2, 11]

When to see a clinician (the line "Very heavy bleeding or severe pain? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You think you might have PCOS, or your symptoms get in the way of daily life. [1, 7]
- Your period has stopped for more than 3 months and you do not know why. [12]
- Your periods are irregular and you are finding it hard to get pregnant. [1, 17]
- You have PCOS and have not had your blood sugar checked. [4]
- You feel low or anxious and it is affecting your days. [1, 15]
- Right away: You soak a pad or tampon every hour for more than 2 hours in a row, especially with chest pain, trouble breathing, or feeling faint. [13]
- Right away: You could be pregnant and have sudden, severe belly or pelvic pain, shoulder pain, weakness, or fainting. Go to an emergency room. [14]
- Right away: You have thoughts of suicide or of harming yourself. In the US, call or text 988 for the Suicide & Crisis Lifeline. If life is in danger, call 911. [15]

- Status: Awaiting clinician sign-off

### library.pcos-long-gaps (“Long gaps between periods”) — only with the PCOS module on, in My Cycle, Trying to conceive and Perimenopause; never in Menopause
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, Amenorrhea: Absence of Periods, reviewed 2024. https://www.acog.org/womens-health/faqs/amenorrhea-absence-of-periods
- **[2]** — American College of Obstetricians and Gynecologists, Abnormal Uterine Bleeding, updated 2021, reviewed 2025. https://www.acog.org/womens-health/faqs/abnormal-uterine-bleeding
- **[3]** — Office on Women's Health, U.S. Department of Health and Human Services, Polycystic ovary syndrome, updated 2026. https://womenshealth.gov/a-z-topics/polycystic-ovary-syndrome
- **[4]** — American College of Obstetricians and Gynecologists, Polycystic Ovary Syndrome (PCOS), updated 2022, reviewed 2025. https://www.acog.org/womens-health/faqs/polycystic-ovary-syndrome-pcos
- **[5]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, About Polycystic Ovary Syndrome (PCOS), reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo
- **[6]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, How do health care providers diagnose PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/diagnose
- **[7]** — Systematic review indexed in PubMed, Polycystic Ovarian Syndrome and the Risk of Ovarian, Endometrial, and Breast Cancer: A Systematic Review and Meta-Analysis, 2025. https://pubmed.ncbi.nlm.nih.gov/40740582/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[8]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are the symptoms of PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/symptoms
- **[9]** — Systematic review indexed in PubMed, Effect of the combined oral contraceptive pill and/or metformin in the management of polycystic ovary syndrome: A systematic review with meta-analyses, 2019. https://pubmed.ncbi.nlm.nih.gov/31087796/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[10]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are the treatments for PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/treatments
- **[11]** — American College of Obstetricians and Gynecologists, Ectopic Pregnancy, published 2020, reviewed 2026. https://www.acog.org/womens-health/faqs/ectopic-pregnancy
- **[12]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are menstrual irregularities?, reviewed 2017. https://www.nichd.nih.gov/health/topics/menstruation/conditioninfo/irregularities Read 2026-12-30.
- **[13]** — Office on Women's Health, U.S. Department of Health and Human Services, Period problems, updated 2026. https://womenshealth.gov/menstrual-cycle/period-problems Read 2026-12-30.
- **[14]** — MedlinePlus, U.S. National Library of Medicine, Menstruation, updated 2026. https://medlineplus.gov/menstruation.html Read 2026-12-30.
- **[15]** — MedlinePlus, U.S. National Library of Medicine, Hypothyroidism, updated 2026. https://medlineplus.gov/hypothyroidism.html Read 2026-12-30.

**Read as a summary only:** [7], [9].

Summary
- Why periods can be far apart with PCOS, and when a gap is worth a visit.

Talk
- Count a cycle from the first day of one period to the first day of the next. In adults, cycles longer than 35 days count as irregular. Some people with PCOS have fewer than eight periods a year, and some have none. [1, 2, 3, 12]
- Ovulation is when an ovary releases an egg. With PCOS, higher androgen levels can keep that from happening each month. When ovulation is skipped, a period may come late or not at all. [3, 4, 5, 6]
- Going several cycles without ovulating can let the lining of the uterus grow too thick. Bleeding may then be heavy or hard to predict. Over time a thick lining can raise the chance of cancer of the uterus, but there are treatments that lower that risk. [2, 3, 4, 7]
- PCOS is not the only reason for a long gap. Pregnancy, breastfeeding, thyroid problems, stress, fast weight loss, a lot of exercise, and hormonal birth control can all do it. Gaps often stretch in the years before menopause too. [1, 2, 13]
- Long gaps can make it harder to get pregnant, but they do not rule it out. If pregnancy is possible, take a test rather than guess. [1, 3, 8, 13]

Points
- Long gaps are common with PCOS, but they are still worth raising with a clinician. [3, 12]
- More than 3 months without a period should be checked if you do not know the reason. [1]
- Very heavy bleeding after a long gap needs attention. [2]
- Treatment can make periods more regular and help protect the lining of the uterus. [3, 4]
- A written record of dates helps your clinician see the pattern. [2]

What helps
- Write down each period. Label: Not rated yet. Note the first day, how long it lasts, and how heavy it is. Over a few months this shows what is usual for you, and it helps at a visit. [2, 14]
- A pregnancy test when one is possible. Label: Not rated yet. A missed period is often an early sign of pregnancy. A clinician may also ask you to take one. [1]
- Hormone treatment. Label: Ask a clinician. Hormonal birth control can make bleeding more regular and lower the risk to the lining of the uterus. Pills, a patch, a ring, and a hormonal IUD are some of the forms. A clinician can go over which ones are safe for you. [2, 3, 4, 10]
- Other prescription options. Label: Ask a clinician. Metformin may help some people with PCOS have more regular periods. If you want to get pregnant, there are medicines that help the ovaries release an egg. [3, 4]

When to see a clinician (the line "Very heavy bleeding or severe pain? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- Your period has been gone for more than 3 months and you do not know why. [1, 13]
- Your cycles are often shorter than 21 days or longer than 35 days, or the length keeps changing by more than about a week. [2, 12]
- You bleed for more than 7 days, between periods, or after sex. [2]
- Your periods are irregular and you are trying to get pregnant. [3, 13]
- You also have new hair growth, weight changes, or unusual tiredness. [3, 15]
- Right away: You soak a pad or tampon every hour for more than 2 hours in a row, especially with chest pain, trouble breathing, or feeling faint. [2]
- Right away: You could be pregnant and have sudden, severe belly or pelvic pain, shoulder pain, weakness, or fainting. Go to an emergency room. [11]

- Status: Awaiting clinician sign-off

### library.pcos-blood-sugar (“Blood sugar and PCOS”) — only with the PCOS module on, in My Cycle, Trying to conceive and Perimenopause; never in Menopause
Sources (last read December 2026):
- **[1]** — National Institute of Diabetes and Digestive and Kidney Diseases, Symptoms and Causes of Diabetes, reviewed 2024. https://www.niddk.nih.gov/health-information/diabetes/overview/symptoms-causes
- **[2]** — American College of Obstetricians and Gynecologists, Polycystic Ovary Syndrome (PCOS), updated 2022, reviewed 2025. https://www.acog.org/womens-health/faqs/polycystic-ovary-syndrome-pcos
- **[3]** — National Institute of Diabetes and Digestive and Kidney Diseases, Insulin Resistance and Prediabetes, reviewed 2025. https://www.niddk.nih.gov/health-information/diabetes/overview/what-is-diabetes/prediabetes-insulin-resistance
- **[4]** — Office on Women's Health, U.S. Department of Health and Human Services, Polycystic ovary syndrome, updated 2026. https://womenshealth.gov/a-z-topics/polycystic-ovary-syndrome
- **[5]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are the symptoms of PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/symptoms
- **[6]** — Centers for Disease Control and Prevention, Diabetes and Polycystic Ovary Syndrome (PCOS), 2024. https://www.cdc.gov/diabetes/risk-factors/pcos-polycystic-ovary-syndrome.html
- **[7]** — National Institute of Diabetes and Digestive and Kidney Diseases, Diabetes Tests and Diagnosis, reviewed 2022. https://www.niddk.nih.gov/health-information/diabetes/overview/tests-diagnosis
- **[8]** — Diabetes & Metabolic Syndrome, Diagnostic accuracy of oral glucose tolerance tests, fasting plasma glucose and haemoglobin A1c for type 2 diabetes in women with polycystic ovary syndrome: A systematic review and meta-analysis, 2024. https://pubmed.ncbi.nlm.nih.gov/38442646/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[9]** — National Institute of Diabetes and Digestive and Kidney Diseases, Continuous Glucose Monitoring, reviewed 2023. https://www.niddk.nih.gov/health-information/diabetes/overview/managing-diabetes/continuous-glucose-monitoring
- **[10]** — Scoping review indexed in PubMed, Continuous glucose monitoring in women with polycystic ovary syndrome: 4,826 records screened, six studies spanning 22 years. Zero evidence for the clinical benefits claimed in marketing. A scoping review, 2026. https://pubmed.ncbi.nlm.nih.gov/43140521/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[11]** — MedlinePlus, U.S. National Library of Medicine, Blood Glucose Test, updated 2024. https://medlineplus.gov/lab-tests/blood-glucose-test/
- **[12]** — Kite and others, Systematic Reviews, Exercise, or exercise and diet for the management of polycystic ovary syndrome: a systematic review and meta-analysis, 2019. https://pubmed.ncbi.nlm.nih.gov/30755271/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[13]** — Journal of Obstetrics and Gynaecology Research, The Effect of Exercise on Reproductive and Metabolic Outcomes in Women With Polycystic Ovary Syndrome: A Systematic Review and Meta-Analysis, 2026. https://pubmed.ncbi.nlm.nih.gov/42679860/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[14]** — Nordic summary of the international guideline, International evidence-based guideline on assessment and management of PCOS: A Nordic perspective, 2023. https://pubmed.ncbi.nlm.nih.gov/37983875/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[15]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are the treatments for PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/treatments

**Read as a summary only:** [8], [10], [12], [13], [14].

Summary
- How PCOS and insulin are linked, and which blood sugar tests to ask about.

Talk
- Insulin is a hormone that helps move sugar from your blood into your cells for energy. With insulin resistance, the cells respond less well to it. The body may make extra insulin to keep up. [1, 2, 3]
- Many people with PCOS have insulin resistance. Over time it can lead to prediabetes or type 2 diabetes. That is a higher chance, not a certainty. [3, 4, 5, 6]
- Most people cannot feel insulin resistance. Dark, velvety patches of skin on the neck or in the armpits can be one sign. Because there are often no symptoms, a blood test is the way to check blood sugar. [2, 3, 5, 7]
- A fasting test shows your blood sugar at one moment. An A1C test shows your average over about 3 months. In a glucose tolerance test, you have a sweet drink and your blood is tested again 2 hours later. One review found that the first two can miss diabetes in some people with PCOS, so ask which test suits you. [3, 7, 8]
- A continuous glucose monitor (CGM) is a sensor that estimates your glucose every few minutes. A 2026 review found no proof yet that wearing one helps people with PCOS. The right range is personal, so ask your clinician about yours. [9, 10, 11]

Points
- Insulin resistance is common with PCOS and usually has no symptoms. [3, 5]
- If you have PCOS, ask when your blood sugar should be checked. [6]
- Ask before pregnancy too, since testing is advised when you are planning one. [7]
- Being active and getting enough sleep may help your body handle sugar. [3]
- One reading on its own does not tell you whether you have diabetes. [7, 11]

What helps
- Regular movement. Label: Some evidence. Reviews of trials in people with PCOS found lower insulin levels and less insulin resistance with exercise. Some of the evidence was rated very low quality. [12, 13]
- Enough sleep. Label: Not rated yet. Getting enough sleep is one of the everyday steps advised for insulin resistance. PCOS is linked with sleep apnea, so mention loud snoring or pauses in breathing. [2, 3, 6]
- Support with food. Label: Not rated yet. No single eating plan has been picked out as best for PCOS. A clinician or dietitian can talk through what fits your body, budget, and tastes. [14, 15]
- Medicine. Label: Ask a clinician. Metformin is one option that helps the body use insulin. In the US it is not approved for PCOS itself, so ask what it could and could not do for you. [2, 4, 15]

When to see a clinician (the line "Trouble breathing, fruity breath, or fainting? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You are often very thirsty, pass urine a lot, have blurred vision, or lose weight without trying. [1, 11]
- You have sores that heal slowly, or numbness or tingling in your hands or feet. [1, 11]
- You notice dark, velvety skin on your neck, armpits, or groin. [4, 6]
- You have PCOS and have never had a blood sugar test. [6]
- You are pregnant or planning to be, and have PCOS. [4, 7]
- Right away: You have trouble breathing, breath that smells fruity, or you faint, above all if you have diabetes. Get emergency care. [1]
- Right away: You have diabetes and have belly pain, or feel sick or throw up. [1]

- Status: Awaiting clinician sign-off

### library.pcos-hair-and-acne (“Extra hair growth and acne with PCOS”) — only with the PCOS module on, in My Cycle, Trying to conceive and Perimenopause; never in Menopause
Sources (last read December 2026):
- **[1]** — American College of Obstetricians and Gynecologists, Polycystic Ovary Syndrome (PCOS), updated 2022, reviewed 2025. https://www.acog.org/womens-health/faqs/polycystic-ovary-syndrome-pcos
- **[2]** — Office on Women's Health, U.S. Department of Health and Human Services, Polycystic ovary syndrome, updated 2026. https://womenshealth.gov/a-z-topics/polycystic-ovary-syndrome
- **[3]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are the symptoms of PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/symptoms
- **[4]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are the treatments for PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/treatments
- **[5]** — American College of Obstetricians and Gynecologists, Skin Conditions During Pregnancy, updated 2026. https://www.acog.org/womens-health/faqs/skin-conditions-during-pregnancy
- **[6]** — Observational study indexed in PubMed, Impact of Laser Therapy on the Quality of Life in Women Living With Polycystic Ovary Syndrome-Associated Hirsutism: An Observational Study, 2024. https://pubmed.ncbi.nlm.nih.gov/38813070/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[7]** — Clayton and others, A randomized controlled trial of laser treatment among hirsute women with polycystic ovary syndrome, 2005. https://pubmed.ncbi.nlm.nih.gov/15888157/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[8]** — American Academy of Dermatology, Journal of the American Academy of Dermatology, Guidelines of care for the management of acne vulgaris, 2024. https://pubmed.ncbi.nlm.nih.gov/38300170/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[9]** — National Institute of Mental Health, Depression, revised 2024. https://www.nimh.nih.gov/health/publications/depression
- **[10]** — MedlinePlus, U.S. National Library of Medicine, Acne, updated 2024. https://medlineplus.gov/acne.html Read 2026-12-30.
- **[11]** — MedlinePlus, U.S. National Library of Medicine, Skin Infections, updated 2024. https://medlineplus.gov/skininfections.html Read 2026-12-30.
- **[12]** — MedlinePlus, U.S. National Library of Medicine, DHEA Sulfate Test, updated 2024. https://medlineplus.gov/lab-tests/dhea-sulfate-test/ Read 2026-12-30.
- **[13]** — MedlinePlus, U.S. National Library of Medicine, Testosterone Levels Test, updated 2025. https://medlineplus.gov/lab-tests/testosterone-levels-test/ Read 2026-12-30.

**Read as a summary only:** [6], [7], [8].

Summary
- Why hair and skin can change with PCOS, and the options for each.

Talk
- Some people with PCOS grow extra hair on the face, chest, belly, or thighs. The medical word for this is hirsutism, and it is one of the most common signs of PCOS. [1, 2, 3]
- Androgens are hormones that all women make in small amounts. When levels are higher, body hair can grow coarser and acne can flare. Hair on the scalp may get thinner at the same time. [1, 2]
- Acne with PCOS can be severe, or go on past the teen years. It can show up on the face, chest, and upper back. [1, 2, 3]
- Treatment can help, but results differ from person to person. Laser and electrolysis can last a long time, but hair may still come back. Hair also grows back if you stop using a cream that slows it. [4, 6, 7]
- Living with PCOS can weigh on your mood, and depression and anxiety are common with it. If your hair or skin is getting you down, that is reason enough to ask for help. [2, 9]

Points
- Extra hair and acne are common signs of PCOS, but other things can cause them too. [1, 2, 12]
- Removing hair is a personal choice, not something you have to do for your health. [4]
- Picking at acne can leave scars, so try not to touch it. [5, 10]
- Some acne and hair treatments are not safe in pregnancy. [4, 5]
- Fast new hair growth with a deeper voice needs a quick check. [12]

What helps
- Hair removal at home. Label: Not rated yet. Shaving, waxing, plucking, and hair removal creams all work for a while. They can irritate the skin, and shaving or plucking can lead to ingrown hairs. [4]
- Laser or electrolysis. Label: Limited evidence. In studies of people with PCOS, laser treatment eased facial hair and lifted quality of life for a time. In one study, hair was growing back at 6 months. Both methods may take several sessions, and insurance may not pay for them. Ask about the risks first. [2, 4, 6, 7]
- Benzoyl peroxide for acne. Label: Good evidence. US skin specialists strongly recommend this treatment, which you put on the skin. You can buy it without a prescription. Read labels: avoid products with retinoids if you are pregnant or trying to be. [4, 5, 8]
- Gentle skin care. Label: Not rated yet. Clean your skin gently with a mild cleanser, and try not to scrub or pick at it. [5, 10] The mild cleanser advice in [8] is written for pregnancy; the MedlinePlus page gives gentle cleaning as general advice.
- Treatment from a clinician. Label: Ask a clinician. Options include hormonal birth control, medicines that block androgens, a cream that slows facial hair, and prescription acne treatment. Some of these can harm a pregnancy, so say if you are pregnant or trying. [2, 4, 5]

When to see a clinician (the line "Sudden hair growth or a deeper voice? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You have new or extra hair on your face, chest, belly, or back. [2, 3]
- Your periods are also irregular. [2]
- Your acne hurts, leaves scars, or does not improve with products you bought. [3, 10]
- Your skin is red, swollen, hot, or oozing pus. [11]
- Your hair or skin is affecting your mood. [2, 9]
- A medicine you take may be behind the extra hair. Ask before you change or stop it. [4, 13] Source [5] names some birth control pills as a cause of extra hair growth.
- Right away: Thick, dark hair appears quickly, your voice gets deeper, or your muscles get bigger. Ask to be seen urgently. [12, 13] The hair and voice signs and their possible causes are sourced. The muscle sign and the word "urgently": **needs a replacement source; clinician to confirm**
- Right away: You have thoughts of suicide or of harming yourself. In the US, call or text 988 for the Suicide & Crisis Lifeline. If life is in danger, call 911. [9]

- Status: Awaiting clinician sign-off

### library.pcos-tests (“Tests your clinician may discuss for PCOS”) — only with the PCOS module on, in My Cycle, Trying to conceive and Perimenopause; never in Menopause
Sources (last read December 2026):
- **[1]** — Office on Women's Health, U.S. Department of Health and Human Services, Polycystic ovary syndrome, updated 2026. https://womenshealth.gov/a-z-topics/polycystic-ovary-syndrome
- **[2]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, How do health care providers diagnose PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/diagnose
- **[3]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, About Polycystic Ovary Syndrome (PCOS), reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo
- **[4]** — Systematic review indexed in PubMed, Evaluating the diagnostic accuracy of androgen measurement in polycystic ovary syndrome: a systematic review and diagnostic meta-analysis to inform evidence-based guidelines, 2024. https://pubmed.ncbi.nlm.nih.gov/39305127/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[5]** — American College of Obstetricians and Gynecologists, Amenorrhea: Absence of Periods, reviewed 2024. https://www.acog.org/womens-health/faqs/amenorrhea-absence-of-periods
- **[6]** — Teede and others, for the International PCOS Network, Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome, 2023. https://pubmed.ncbi.nlm.nih.gov/37580037/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[7]** — BMC Medicine, International evidence-based recommendations for polycystic ovary syndrome in adolescents, 2025. https://pubmed.ncbi.nlm.nih.gov/40069730/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[8]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are the symptoms of PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/symptoms
- **[9]** — Centers for Disease Control and Prevention, Diabetes and Polycystic Ovary Syndrome (PCOS), 2024. https://www.cdc.gov/diabetes/risk-factors/pcos-polycystic-ovary-syndrome.html
- **[10]** — MedlinePlus, U.S. National Library of Medicine, Blood Glucose Test, updated 2024. https://medlineplus.gov/lab-tests/blood-glucose-test/
- **[11]** — National Institute of Diabetes and Digestive and Kidney Diseases, Diabetes Tests and Diagnosis, reviewed 2022. https://www.niddk.nih.gov/health-information/diabetes/overview/tests-diagnosis
- **[12]** — American College of Obstetricians and Gynecologists, Abnormal Uterine Bleeding, updated 2021, reviewed 2025. https://www.acog.org/womens-health/faqs/abnormal-uterine-bleeding
- **[13]** — National Institute of Diabetes and Digestive and Kidney Diseases, Insulin Resistance and Prediabetes, reviewed 2025. https://www.niddk.nih.gov/health-information/diabetes/overview/what-is-diabetes/prediabetes-insulin-resistance
- **[14]** — Diabetes & Metabolic Syndrome, Diagnostic accuracy of oral glucose tolerance tests, fasting plasma glucose and haemoglobin A1c for type 2 diabetes in women with polycystic ovary syndrome: A systematic review and meta-analysis, 2024. https://pubmed.ncbi.nlm.nih.gov/38442646/ **Summary only:** read as an abstract or search excerpt, not in full.
- **[15]** — American College of Obstetricians and Gynecologists, Ectopic Pregnancy, published 2020, reviewed 2026. https://www.acog.org/womens-health/faqs/ectopic-pregnancy
- **[16]** — MedlinePlus, U.S. National Library of Medicine, Anti-Müllerian Hormone Test, updated 2026. https://medlineplus.gov/lab-tests/anti-mullerian-hormone-test/ Read 2026-12-30.
- **[17]** — Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are the treatments for PCOS?, reviewed 2026. https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/treatments Read 2026-12-30.
- **[18]** — MedlinePlus, U.S. National Library of Medicine, Hypothyroidism, updated 2026. https://medlineplus.gov/hypothyroidism.html Read 2026-12-30.
- **[19]** — MedlinePlus, U.S. National Library of Medicine, DHEA Sulfate Test, updated 2024. https://medlineplus.gov/lab-tests/dhea-sulfate-test/ Read 2026-12-30.
- **[20]** — MedlinePlus, U.S. National Library of Medicine, Testosterone Levels Test, updated 2025. https://medlineplus.gov/lab-tests/testosterone-levels-test/ Read 2026-12-30.

**Read as a summary only:** [4], [6], [7], [14].

Summary
- What each check looks for, and how to get ready for the visit.

Talk
- No single test can show that you have PCOS. A clinician puts together your history, an exam, and test results, and rules out other causes. [1]
- In adults, most approaches look for at least two of three things. These are irregular periods, signs or blood levels of high androgens, and ovaries that look a certain way on a scan. So you may not need every test. [1, 2, 3]
- Blood tests can measure androgens such as testosterone. Others check for conditions that can look like PCOS, such as thyroid problems. You may be asked to take a pregnancy test as well. [1, 4, 5]
- An ultrasound uses sound waves to look at your ovaries and the lining of your uterus. For adults, a blood test called AMH can sometimes be used in place of the scan. Neither one is used to diagnose PCOS in teens. [1, 6, 7]
- If you do have PCOS, more checks look after your wider health. Your clinician may check blood sugar, cholesterol, and blood pressure, and ask about mood and sleep. [1, 6, 8, 9]

Points
- PCOS is diagnosed by a clinician, not by one result. [1, 2, 16]
- Many small follicles on a scan do not always mean PCOS. [9]
- Some blood sugar tests need you to fast, and others do not. [10, 11]
- You can ask what each test is for and what happens next. (no source listed in the draft)
- Results make the most sense when you go over them with a clinician. [10]

What helps
- Bring your cycle dates. Label: Not rated yet. A few weeks or more of dates, length, and flow helps a clinician work out what is going on. [12]
- List your medicines and family history. Label: Not rated yet. Include birth control, supplements, and anything you buy yourself. Hormonal birth control can change your periods, and some medicines can cause extra hair. Tell them if a close relative has PCOS or diabetes. [1, 5, 12, 13, 17]
- Ask which blood sugar test fits. Label: Some evidence. A 2024 review found that the glucose tolerance test picked up diabetes that fasting and A1C tests can miss in people with PCOS. It takes longer and costs more, so ask what makes sense for you. [11, 13, 14]
- Ask how to prepare. Label: Not rated yet. Find out if you need to fast, and for how long. Ask how a pelvic exam or scan will be done if you feel uneasy about it. [10]

When to see a clinician (the line "Very heavy bleeding or severe pain? See when to get help" stays on every part of the topic; it is new wording, drawn from the list below)
- You think you might have PCOS and have not been checked. [1, 2]
- You have irregular periods along with extra hair, acne, or tiredness. [1, 18]
- Your period has stopped for more than 3 months and you do not know why. [5]
- You ordered a test yourself and do not know what the result means. [10]
- Right away: Thick, dark hair appears quickly, your voice gets deeper, or your muscles get bigger. Ask to be seen urgently. [19, 20] The hair and voice signs and their possible causes are sourced. The muscle sign and the word "urgently": **needs a replacement source; clinician to confirm**
- Right away: You soak a pad or tampon every hour for more than 2 hours in a row, especially with chest pain, trouble breathing, or feeling faint. [12]
- Right away: You could be pregnant and have sudden, severe belly or pelvic pain, shoulder pain, weakness, or fainting. Go to an emergency room. [15]

- Status: Awaiting clinician sign-off

## Library: cycle, perimenopause and PCOS sources (2026-12-30)
The owner asked for no reliance on NHS material. This covers the 16 topics in src/lib/library/periods.js, peri.js and pcos.js.
Every NHS source and its Open Government Licence credit is gone from them. Each sentence that cited one was checked again on
2026-12-30 against a page named below, then kept, reworded in Solia Health's own words, or cut back. 88 sentences changed and
95 kept their wording with a different source. No NHS page was opened for this work. A source check is not a clinical
sign-off: every topic is still **awaiting clinician sign-off**.

**How the pages were read.** All new sources were read in full on 2026-12-30, and each showed the date given. They are U.S.
government pages with no third-party copyright notice on the text used, except one page of the American College of
Obstetricians and Gynecologists, which is cited for a fact and not copied. Pages of the National Institute on Aging, the
National Heart, Lung, and Blood Institute and the CDC could not be opened, so nothing here newly rests on them. The CDC page
on diabetes and PCOS was already a source in three PCOS topics and could not be read again.

### For the physician (please check these first)
1. **No source found, safety line kept:** library.headaches-around-your-period: migraine for more than 72 hours or aura for more
   than an hour; a head injury within 3 months; a rash that does not fade when pressed.
2. **No source found for part of the line, kept:** a racing or pounding heart that does not calm down, and feeling faint, as a
   reason for urgent care (library.hot-flashes and library.night-sweats-and-sleep); bigger muscles with sudden hair growth,
   and how urgent that visit is (library.pcos-hair-and-acne and library.pcos-tests); "more than a week late" with sudden pain,
   and the cloth layer and heating pad sentence (library.cramps); lower belly pain as a kidney infection sign
   (library.vaginal-dryness).
3. **Source says it more mildly than we do:** a fever with period pain (library.cramps) is "contact your provider" in the source
   and "right away" here. The bleeding after 12 months line is under "soon" and says not to put off the visit; the Office on
   Women's Health says "right away". Should it move?
4. **Diarrhea with night sweats** (library.night-sweats-and-sleep) is supported only as a sign of an overactive thyroid.
5. **Removed because no allowed source was found. Should any come back?** That Black women are more likely to have strong, long
   hot flashes; talk therapy (CBT) for PMS; that migraine near a period is longer and stronger; dizziness, anxiety and a
   pounding heart as part of a hot flash; hot drinks as a trigger; alcohol and some medicines as causes of night sweats; that
   fine, light facial hair is usually something else; washing twice a day and non-comedogenic products for acne.
6. **Vitamins for PMS** (library.pms-and-mood): the line used to say there is little proof. The Office on Women's Health reports
   benefit for calcium and vitamin B6 and mixed results for magnesium. The label is still "Limited evidence".

### cramps: old and new
- **Sources removed:** NHS, Period pain, reviewed 18 March 2026 (nhs.uk/conditions/period-pain)
- **Sources added:** [7] Office on Women's Health, U.S. Department of Health and Human Services, Period problems, updated 2026, https://womenshealth.gov/menstrual-cycle/period-problems / [8] MedlinePlus, U.S. National Library of Medicine, Endometriosis, updated 2025, https://medlineplus.gov/endometriosis.html / [9] MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy, updated 2025, https://medlineplus.gov/ectopicpregnancy.html
- Old: "Cramps are a throbbing or aching pain low in the belly. The pain can reach the back and thighs. Some people also have nausea, diarrhea, or a headache." New: "Cramps are a throbbing or aching pain low in the belly. The pain can reach the lower back and thighs. Some people also have nausea, diarrhea, or a headache." [1, 5, 6]
- Old: "Try a heating pad, a hot water bottle, or a warm bath. Reviews of studies found less pain with heat, but the studies had limits. Wrap a hot water bottle in a towel. Never fall asleep with a heating pad on." New: "Try a heating pad, a hot water bottle, or a warm bath. Reviews of studies found less pain with heat, but the studies had limits. Keep a layer of cloth between the heat and your skin, and never fall asleep with a heating pad on." [1, 2, 3]
- Old: "Your periods become heavier, more painful, or irregular." New: "Your periods change: they are heavier, hurt more, or stop being regular." [5, 7]
- Old: "You bleed between periods, or have pain during sex or when you use the bathroom." New: "You bleed between periods, or it hurts to have sex, to pee, or to have a bowel movement." [7, 8]
- **Wording kept, source replaced:** "Some pain with a period is common." [1, 5, 7]; "Pain that keeps you from your usual day is worth a visit to..." [5, 7]; "Pain relievers and home care do not help, or pain stops..." [5, 7]; "You have a fever with pelvic pain." [5]; "You have sudden or severe pain, especially if your period..." [5, 9]

### pms-and-mood: old and new
- **Sources removed:** NHS, PMS (premenstrual syndrome), reviewed 2024. https://www.nhs.uk/conditions/pre-menstrual-syndrome/
- **Sources added:** none; the sources already listed cover it
- Old: "Nobody knows the exact cause. Shifting hormone levels likely play a part, and some people seem to feel those shifts more than others." New: "The exact cause is not known. Hormone levels rise and fall through the cycle, and some people may be more sensitive to that than others." [2]
- Old: "Support exists, and you do not need to wait until things feel unbearable to ask." New: "You can ask for help at any point. It is enough that your signs bother you or disrupt your day." [2]
- Old: "Some people feel better with smaller, more frequent meals. Cutting back on caffeine, alcohol, salt, and sugar before a period may help too." New: "Eating smaller meals more often suits some people. Cutting back on caffeine, alcohol, salt, and sugar in the two weeks before a period may ease some signs too." [1, 2]
- Old: "Calcium, magnesium, and vitamin B6 are often sold for PMS, but there is not much proof that they work. Some products can clash with medicines, so ask a clinician or pharmacist first." New: "Some studies found that calcium and vitamin B6 ease some PMS signs. Results for magnesium and herbal products are mixed. Some products can clash with medicines, so ask a clinician first." [1, 2]
- Old: "Options include talking therapy called CBT, some hormonal birth control, and medicines also used for depression. Hormonal birth control may not help mood, and for some people it makes mood worse." New: "Options include some hormonal birth control and medicines also used for depression. Hormonal birth control may not help mood, and for some people it makes mood worse." [1, 2]
- Old: "Changes in your daily habits have not helped." New: "Home steps are not enough, and your signs still bother you." [1, 2]
- **Wording kept, source replaced:** "Many people notice changes in how they feel in the days..." [1, 2]; "Your mood or other signs get in the way of work, school, or..." [1, 2]

### heavy-periods: old and new
- **Sources removed:** NHS, Heavy periods, reviewed 2024. https://www.nhs.uk/conditions/heavy-periods/ / NHS, Iron deficiency anaemia, reviewed 2024. https://www.nhs.uk/conditions/iron-deficiency-anaemia/ / NHS, NSAIDs, reviewed 2026. https://www.nhs.uk/medicines/nsaids/
- **Sources added:** [9] Office on Women's Health, U.S. Department of Health and Human Services, Iron-deficiency anemia, updated 2026, https://womenshealth.gov/a-z-topics/iron-deficiency-anemia / [10] Office on Women's Health, U.S. Department of Health and Human Services, Migraine, updated 2026, https://womenshealth.gov/a-z-topics/migraine / [11] MedlinePlus, U.S. National Library of Medicine, Blood Thinners, updated 2024, https://medlineplus.gov/bloodthinners.html
- Old: "It can be hard to know if your period is heavy, since most of us only know our own. Some signs are bleeding for more than 7 days, needing to change a pad or tampon overnight, or passing clots the size of a quarter or bigger. Using two products at once to keep up is another." New: "Most of us have only our own periods to go by, so it can be hard to tell if yours are heavy. Some signs are bleeding for more than 7 days, needing to change a pad or tampon overnight, or passing clots the size of a quarter or bigger. Wearing more than one pad at a time is another." [1]
- Old: "Heavy bleeding is common, and about one third of women seek care for it. Being common does not mean you have to put up with it. Treatment can help if it affects your daily life." New: "Heavy bleeding is common, and about one third of women seek care for it. Common does not mean you have to live with it. It can point to a health problem, and there are treatments for it." [1, 2]
- Old: "Sometimes the cause is a bleeding disorder, and clues include easy bruising and frequent nosebleeds. In rare cases, heavy bleeding can be a sign of cancer in the uterus. Sometimes no cause is found." New: "Sometimes the cause is a bleeding disorder, and clues include easy bruising and frequent nosebleeds. In rare cases, heavy bleeding can be a sign of cancer in the uterus. In some people the cause is never found." [1, 3]
- Old: "Heavy periods are a very common cause of low iron." New: "Heavy periods can lead to low iron." [1, 9]
- Old: "A blood test can look for anemia. If your iron is low, a clinician can explain how to treat it. Meat, beans, lentils, and dark leafy greens are foods with iron." New: "A blood test can look for anemia. If your iron is low, a clinician can explain how to treat it. Meat, fish, beans, and dark leafy greens all have iron. Do not start iron pills without asking first." [9]
- Old: "Heavy bleeding keeps you from work, exercise, or other plans." New: "Heavy bleeding makes it hard to do your usual things, such as work, school, or exercise." [2]
- Old: "You also have severe pain, or you bleed between periods or after sex." New: "There is severe pain too, or you bleed between periods or after sex." [2, 3]
- **Wording kept, source replaced:** "Losing a lot of blood can leave you low in iron, which is..." [1, 9]; "Feeling worn out or short of breath can be linked to blood..." [2, 9]; "Ibuprofen may lighten heavy bleeding, though a review found..." [1, 4, 5, 10, 11]; "Options include hormonal birth control, a hormonal IUD, and..." [1, 2, 3, 6]; "You feel tired, weak, or short of breath a lot." [2]

### irregular-cycles: old and new
- **Sources removed:** NHS, Irregular periods, reviewed 2026. https://www.nhs.uk/symptoms/irregular-periods/ / NHS, Vaginal bleeding between periods or after sex, reviewed 2024. https://www.nhs.uk/symptoms/vaginal-bleeding-between-periods-or-after-sex/
- **Sources added:** [5] MedlinePlus, U.S. National Library of Medicine, Menstruation, updated 2026, https://medlineplus.gov/menstruation.html / [6] MedlinePlus, U.S. National Library of Medicine, Hypothyroidism, updated 2026, https://medlineplus.gov/hypothyroidism.html / [7] MedlinePlus, U.S. National Library of Medicine, Polycystic Ovary Syndrome, updated 2026, https://medlineplus.gov/polycysticovarysyndrome.html / [8] MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy, updated 2025, https://medlineplus.gov/ectopicpregnancy.html
- Old: "Clinicians look more closely when cycles are often outside that range, or when their length shifts by more than 7 to 9 days. Going 3 months or more with no period also counts. A different length now and then is usually not a sign of a problem." New: "Clinicians look more closely when cycles are often outside that range, or when their length shifts by more than 7 to 9 days. Going 3 months or more with no period also counts. A cycle that is a little longer or shorter than average can still be normal." [1, 2, 5]
- Old: "Your body may not release an egg in every cycle when periods are irregular. That can make it take longer to get pregnant. Dates in an app are estimates, and estimates are not contraception." New: "Your body may not release an egg in every cycle when periods are irregular. That can make it harder to get pregnant. Dates in an app are estimates, and estimates are not contraception." [2, 3]
- Old: "Irregular does not always mean something is wrong." New: "Irregular cycles can be normal, most of all in the teen years and in the years before menopause." [2, 3]
- Old: "Treatment depends on the cause, and it is not always needed." New: "Treatment depends on what is causing the change." [3]
- Old: "The first day of each period is the most useful thing to write down. A few months of dates can show whether your cycles really are irregular." New: "Write down the first day of each period. After a few months you can see what is usual for you, and a change is easier to spot." [5]
- Old: "Your cycles used to be steady and have changed." New: "Your cycles were regular and now they are not." [3]
- Old: "You also have new facial hair, tiredness, or very dry or oily skin." New: "You also have new hair on your face, very oily or dry skin, or tiredness that does not lift." [6, 7]
- Old: "You have missed a period and have unusual bleeding with belly or pelvic pain. This needs to be checked as soon as possible." New: "You have missed a period and have unusual bleeding with belly or pelvic pain. Get medical care right away." [8]
- **Wording kept, source replaced:** "Cycles often vary in the first years of having periods and..." [1, 2, 3]; "Stress, a lot of exercise, and big changes in weight can..." [1, 3]; "Cycles that are often shorter than 21 days or longer than..." [2]; "If a period is late and you could be pregnant, a test is a..." [1]; "Some people are offered hormonal birth control to make..." [2, 3]; "Your cycles are often shorter than 21 days or longer than..." [2]; "You are trying to get pregnant and your periods are..." [3]

### spotting-between-periods: old and new
- **Sources removed:** NHS, Vaginal bleeding between periods or after sex, reviewed 2024. https://www.nhs.uk/symptoms/vaginal-bleeding-between-periods-or-after-sex/
- **Sources added:** [6] American College of Obstetricians and Gynecologists, Perimenopausal Bleeding and Bleeding After Menopause, reviewed 2024, https://www.acog.org/womens-health/faqs/perimenopausal-bleeding-and-bleeding-after-menopause / [7] MedlinePlus, U.S. National Library of Medicine, Ectopic Pregnancy, updated 2025, https://medlineplus.gov/ectopicpregnancy.html
- Old: "Hormonal birth control is a common reason. Bleeding like this is often called breakthrough bleeding. It usually settles as the body gets used to the change in hormones." New: "Hormonal birth control is a common reason. Bleeding like this is often called breakthrough bleeding. For many people it fades with time." [2, 3, 5]
- Old: "Other causes include small growths in the uterus or on the cervix, such as polyps and fibroids, and some infections passed on through sex. Bleeding after sex can also come from vaginal dryness or changes on the cervix." New: "Other causes include small growths in the uterus or on the cervix, such as polyps and fibroids, and some infections passed on through sex. A polyp on the cervix can also bleed after sex." [2, 6]
- Old: "Spotting is common to see and usually not serious, but it should always be checked." New: "Some causes are minor and easy to treat, but spotting between periods should always be checked." [1]
- **Wording kept, source replaced:** "Bleeding outside a period can be linked to pregnancy,..." [1, 2, 4]; "If you could be pregnant, take a test and tell the..." [2]; "Bleeding after sex counts, even if it is light." [2]; "Record the dates, how long it lasted, and how heavy it was...." [2]; "If spotting began after you started a new method, tell the..." [3]; "A visit may include a pregnancy test, a test for sexually..." [2]; "What comes next depends on what is found. An infection may..." [2, 5]; "You bleed or spot between periods, even if it is light." [1, 2]; "You bleed after sex." [1, 2]; "You have missed a period and have unusual bleeding with..." [4, 7]

### headaches-around-your-period: old and new
- **Sources removed:** NHS, Migraine, reviewed 2026. https://www.nhs.uk/conditions/migraine/ / NHS, Headaches, reviewed 2024. https://www.nhs.uk/symptoms/headaches/ / NHS, NSAIDs, reviewed 2026. https://www.nhs.uk/medicines/nsaids/
- **Sources added:** [9] MedlinePlus, U.S. National Library of Medicine, Migraine, updated 2025, https://medlineplus.gov/migraine.html / [10] MedlinePlus, U.S. National Library of Medicine, Headache, updated 2025, https://medlineplus.gov/headache.html / [11] MedlinePlus, U.S. National Library of Medicine, Stroke, updated 2025, https://medlineplus.gov/stroke.html / [12] MedlinePlus, U.S. National Library of Medicine, Meningitis, updated 2025, https://medlineplus.gov/meningitis.html / [13] MedlinePlus, U.S. National Library of Medicine, Meningococcal Disease, updated 2024, https://medlineplus.gov/meningococcaldisease.html / [14] MedlinePlus, U.S. National Library of Medicine, Brain Aneurysm, updated 2024, https://medlineplus.gov/brainaneurysm.html / [15] MedlinePlus, U.S. National Library of Medicine, Traumatic Brain Injury, updated 2024, https://medlineplus.gov/traumaticbraininjury.html / [16] MedlinePlus, U.S. National Library of Medicine, High Blood Pressure in Pregnancy, updated 2024, https://medlineplus.gov/highbloodpressureinpregnancy.html
- Old: "Levels of estrogen and progesterone fall sharply just before a period. That drop may set off a migraine, though the link is not fully clear. Migraine attacks near a period are often longer and stronger than at other times." New: "Levels of estrogen and progesterone fall sharply just before a period. That drop may set off a migraine, though the link is not fully clear." [3]
- Old: "During a migraine, try lying down in a dark room. Between attacks, drink enough water, eat at regular times, and get plenty of sleep." New: "During a migraine, try resting in a quiet, dark room and sipping fluids. Between attacks, do not skip meals, and keep to regular sleep times." [3, 9]
- Old: "You often get migraine before or during your period." New: "Migraine tends to come just before or during your period." [3, 5]
- Old: "Your headaches are getting worse, lasting longer, or have changed." New: "Your headaches have changed, come more often, or are getting worse." [3, 5]
- Old: "What you do at home is not helping, or you need pain relievers more than 2 days a week." New: "Home care and store-bought pain relievers are not enough, or you need them more than 2 days a week." [3, 5]
- Old: "Your headache came on suddenly and is extremely painful." New: "A very severe headache comes on all at once." [10, 11]
- Old: "You also have weakness or numbness, or trouble with speech, balance, walking, or memory." New: "Part of your body is weak or numb, or you have trouble speaking, walking, keeping your balance, or remembering." [11, 15]
- Old: "You lose your sight, or have blurred or double vision." New: "Your sight changes: you cannot see, or things look blurred or double." [11, 14]
- Old: "You have a seizure, or feel confused or very drowsy." New: "You have a seizure, or you are confused, very sleepy, or hard to wake." [3, 10, 11]
- Old: "You also have a very high fever, a stiff neck, or a rash that does not fade when pressed." New: "You also have a high fever, a stiff neck, or a rash that is dark purple or does not fade when you press on it." [10, 12, 13]
- Old: "You have had a head injury in the last 3 months." New: "You have hit your head at any time in the last 3 months." [3, 10, 15]
- Old: "You have a migraine and are pregnant or recently gave birth." New: "You are pregnant or gave birth recently, and you have a migraine or a bad headache." [16]
- Old: "A migraine lasts more than 72 hours, or aura lasts more than an hour." New: "A migraine goes on for more than 72 hours, or aura for more than an hour." (no source)
- **Wording kept, source replaced:** "If your head tends to hurt around the same time each month,..." [1, 2, 3]; "A migraine often throbs, may be on one side, and can get..." [3, 9]; "Only a small share of people with migraine around their..." [3]; "Some people have warning signs called aura, such as zigzag..." [3, 4, 9]; "Taking pain relievers too often can lead to more headaches." [3]; "Migraine cannot be cured, but it can be treated." [3, 5, 9]; "A headache that is sudden and extremely painful is an..." [10, 11]; "Acetaminophen and ibuprofen are common choices, and they..." [3, 6]; "Being active is often suggested for people with migraine...." [3, 8]; "There are prescription medicines to treat an attack and..." [3, 5]

### hot-flashes: old and new
- **Sources removed:** NHS, Symptoms of menopause and perimenopause, reviewed May 2026. https://www.nhs.uk/conditions/menopause-and-perimenopause/symptoms/ / NHS, What are menopause and perimenopause?, reviewed May 2026. https://www.nhs.uk/conditions/menopause-and-perimenopause/what-are-menopause-and-perimenopause/ / NHS, Treatment for menopause and perimenopause, reviewed May 2026. https://www.nhs.uk/conditions/menopause-and-perimenopause/treatment/ / NHS, Things you can do to help menopause and perimenopause symptoms, reviewed May 2026. https://www.nhs.uk/conditions/menopause-and-perimenopause/things-you-can-do/ / NHS, Heart palpitations, reviewed March 2026. https://www.nhs.uk/symptoms/heart-palpitations/ / NHS, Night sweats, reviewed November 2023. https://www.nhs.uk/symptoms/night-sweats/
- **Sources added:** [9] MedlinePlus, U.S. National Library of Medicine, Menopause, updated 2026, https://medlineplus.gov/menopause.html / [10] MedlinePlus, U.S. National Library of Medicine, Herbal Medicine, updated 2025, https://medlineplus.gov/herbalmedicine.html / [11] MedlinePlus, U.S. National Library of Medicine, Arrhythmia, updated 2025, https://medlineplus.gov/arrhythmia.html / [12] MedlinePlus, U.S. National Library of Medicine, Tuberculosis, updated 2024, https://medlineplus.gov/tuberculosis.html / [13] MedlinePlus, U.S. National Library of Medicine, Lymphoma, updated 2024, https://medlineplus.gov/lymphoma.html
- Old: "A hot flash is a wave of heat that comes on fast, mostly in the face, neck, and chest. You may flush and sweat, feel dizzy or anxious, or notice your heart beating hard." New: "A hot flash is a wave of heat that comes on fast, mostly in the face, neck, and chest. You may also flush and sweat." [1, 2, 9]
- Old: "Many people have them for years, and about 7 to 12 years is a common average. Some have hardly any trouble. Black women are more likely to have hot flashes that are strong and last longer." New: "Many people have them for years. The average is about 7 to 12 years, and for some people it is longer. They can be mild, or strong enough to disrupt your day." [2, 3]
- Old: "Herbal products are often sold for hot flashes, but few have been well studied. A Cochrane review of black cohosh did not find enough evidence to support it. Some herbal products can cause serious side effects when mixed with medicines, so ask a clinician or pharmacist first." New: "Herbal products are often sold for hot flashes, but few have been well studied. A Cochrane review of black cohosh did not find enough evidence to support it. Some herbs can clash with medicines or cause harm, so ask a clinician or pharmacist first." [1, 4, 10]
- Old: "Light clothing, a fan, or a cold drink may feel good in the moment. Studies have not clearly shown that cooling cuts down hot flashes, so think of it as comfort." New: "Dressing in layers or using a small fan may feel good in the moment. Studies have not clearly shown that cooling cuts down hot flashes, so think of it as comfort." [5, 9]
- Old: "Spicy food, caffeine, hot drinks, alcohol, and smoking are often named as triggers. Research has not shown that avoiding them works for everyone. If you see a clear link in your own log, it may be worth a try." New: "Spicy food, caffeine, alcohol, and smoking are often named as triggers. Research has not shown that avoiding them works for everyone. If you see a clear link in your own log, it may be worth a try." [5, 9]
- Old: "You keep noticing a fast or pounding heartbeat, even if you feel well." New: "Your heart often beats fast, pounds, or flutters, even if you feel well otherwise." [11]
- Old: "You have heavy sweating along with a fever, a cough, or weight loss you cannot explain." New: "You sweat heavily and also have a fever, a cough, or weight loss you cannot explain." [12, 13]
- Old: "You have any bleeding after 12 months without a period, even one small spot. Do not wait to see if it happens again." New: "You have any bleeding or spotting after 12 months without a period, even once. Do not put off the visit." [2, 3]
- Old: "Your heart is racing or pounding and will not settle, or you also have chest pain, trouble breathing, or feel faint." New: "Your heart keeps racing or pounding and does not calm down, or it comes with chest pain, trouble breathing, or feeling faint." [11]
- **Wording kept, source replaced:** "One can pass in seconds or go on for several minutes. Some..." [1]; "They are linked with the drop in hormones around menopause,..." [1, 2, 9]; "How often they come, and how strong they are, differs a lot..." [1, 2]; ""Natural" on a label does not tell you that a product is..." [1, 10]; "This is a practical kind of talk therapy. The Menopause..." [5, 6]; "Hot flashes disturb your sleep, your work, or your day, or..." [2, 9]

### night-sweats-and-sleep: old and new
- **Sources removed:** NHS, Insomnia, reviewed March 2024. https://www.nhs.uk/conditions/insomnia/ / NHS, Symptoms of menopause and perimenopause, reviewed May 2026. https://www.nhs.uk/conditions/menopause-and-perimenopause/symptoms/ / NHS, Night sweats, reviewed November 2023. https://www.nhs.uk/symptoms/night-sweats/ / NHS, Sleep apnoea, reviewed May 2026. https://www.nhs.uk/conditions/sleep-apnoea/ / NHS, Things you can do to help menopause and perimenopause symptoms, reviewed May 2026. https://www.nhs.uk/conditions/menopause-and-perimenopause/things-you-can-do/ / NHS, Heart palpitations, reviewed March 2026. https://www.nhs.uk/symptoms/heart-palpitations/
- **Sources added:** [10] Office on Women's Health, U.S. Department of Health and Human Services, Insomnia, updated 2026, https://womenshealth.gov/a-z-topics/insomnia / [11] MedlinePlus, U.S. National Library of Medicine, Insomnia, updated 2024, https://medlineplus.gov/insomnia.html / [12] MedlinePlus, U.S. National Library of Medicine, Menopause, updated 2026, https://medlineplus.gov/menopause.html / [13] MedlinePlus, U.S. National Library of Medicine, Sleep Apnea, updated 2025, https://medlineplus.gov/sleepapnea.html / [14] MedlinePlus, U.S. National Library of Medicine, Sweat, updated 2024, https://medlineplus.gov/sweat.html / [15] MedlinePlus, U.S. National Library of Medicine, Tuberculosis, updated 2024, https://medlineplus.gov/tuberculosis.html / [16] MedlinePlus, U.S. National Library of Medicine, Lymphoma, updated 2024, https://medlineplus.gov/lymphoma.html / [17] MedlinePlus, U.S. National Library of Medicine, Hyperthyroidism, updated 2024, https://medlineplus.gov/hyperthyroidism.html / [18] MedlinePlus, U.S. National Library of Medicine, Arrhythmia, updated 2025, https://medlineplus.gov/arrhythmia.html
- Old: "Poor sleep can spill into the day. It may leave you short-tempered, stressed, or foggy." New: "Poor sleep can spill into the day. It may leave you tired, irritable, or anxious, and make it hard to focus." [10, 11]
- Old: "Not every night sweat comes from menopause. Some medicines, low blood sugar, and alcohol can also cause them. A room or bedding that is too warm can make anyone sweat." New: "Not every night sweat comes from menopause. Low blood sugar, thyroid problems, and some infections can also cause heavy sweating. Anyone can sweat when a room is too hot." [14, 15]
- Old: "Sleep apnea is another cause of broken sleep, and it can start around menopause. Breathing stops and starts during the night, often with gasps or snorts. It needs treatment, so it is worth asking about." New: "Sleep apnea is another cause of broken sleep, and it can start around menopause. Breathing stops again and again in the night, and often restarts with a snort or a choking sound. It needs treatment, so it is worth asking about." [1, 13]
- Old: "Loud gasping, or pauses in breathing that someone else notices, should be checked." New: "Loud snoring with choking sounds, or pauses in breathing that someone else notices, should be checked." [13]
- Old: "If you feel sleepy, do not drive." New: "Poor sleep can make you drowsy at the wheel. If you feel sleepy, do not drive." [11, 13]
- Old: "This program works on the habits and worries that keep you awake. In reviews of women around menopause, it improved sleep. One review rated the overall proof as very low quality, so results may vary. It can be done with a therapist or as an online program." New: "This program works on the habits and worries that keep you awake. In reviews of women around menopause, it improved sleep. One review rated the overall proof as very low quality, so results may vary. You usually work with a therapist over a number of weeks." [3, 4, 10]
- Old: "Try light nightclothes, a cool bedroom, or a fan. This can feel better, but research has not clearly shown that it reduces sweats." New: "Try layers you can take off, a cool bedroom, or a fan. This can feel better, but research has not clearly shown that it reduces sweats." [6, 7, 12]
- Old: "Sweats often wake you, soak your sheets, or worry you." New: "Night sweats keep waking you, soak your bedding, or have you worried." [1, 16]
- Old: "You also have a fever, a cough, diarrhea, or weight loss you cannot explain." New: "Night sweats come with a fever, a cough, diarrhea, or weight loss you cannot explain." [15, 16, 17]
- Old: "You have slept badly for months, or poor sleep makes daily life hard." New: "Trouble sleeping has gone on for months, or it gets in the way of your days." [10]
- Old: "You gasp, snort, or stop breathing in your sleep, or you are very tired every day." New: "You snort, choke, or stop breathing in your sleep, or you are very tired every day." [13]
- Old: "You have any bleeding after 12 months without a period, even one small spot. Do not wait to see if it happens again." New: "You have any bleeding or spotting after 12 months without a period, even once. Do not put off the visit." [1, 8]
- Old: "Your heart is racing or pounding and will not settle, or you also have chest pain, trouble breathing, or feel faint." New: "Your heart keeps racing or pounding and does not calm down, or it comes with chest pain, trouble breathing, or feeling faint." [18]
- **Wording kept, source replaced:** "Sweats are only one reason for a bad night. You may find it..." [1, 2, 10]; "Night sweats and trouble sleeping often come together, but..." [1, 12]; "Trouble sleeping can be treated, so it is worth telling a..." [1, 10]; "Get up at the same time each day, and go to bed when you..." [6, 10]; "In a review of studies in midlife women, exercise was..." [4, 10]; "A clinician can look for the cause and talk about options..." [5, 10]

### changing-periods-in-perimenopause: old and new
- **Sources removed:** NHS, Symptoms of menopause and perimenopause, reviewed May 2026. https://www.nhs.uk/conditions/menopause-and-perimenopause/symptoms/
- **Sources added:** none; the sources already listed cover it
- Old: "You have any bleeding after 12 months without a period, even one small spot. Do not wait to see if it happens again." New: "You have any bleeding or spotting after 12 months without a period, even once. Do not put off the visit." [3, 5]
- **Wording kept, source replaced:** "A change in your periods is often the first sign of..." [1, 2, 3]; "Periods that change in timing and flow are common in..." [4, 5]; "Any bleeding after menopause needs a visit, even if it..." [4, 5]; "Your periods last more than 7 days, or are heavier than..." [4, 6]

### mood-changes-in-perimenopause: old and new
- **Sources removed:** NHS, Symptoms of menopause and perimenopause, reviewed May 2026. https://www.nhs.uk/conditions/menopause-and-perimenopause/symptoms/ / NHS, Things you can do to help menopause and perimenopause symptoms, reviewed May 2026. https://www.nhs.uk/conditions/menopause-and-perimenopause/things-you-can-do/ / NHS, Treatment for menopause and perimenopause, reviewed May 2026. https://www.nhs.uk/conditions/menopause-and-perimenopause/treatment/
- **Sources added:** none; the sources already listed cover it
- Old: "You have any bleeding after 12 months without a period, even one small spot. Do not wait to see if it happens again." New: "You have any bleeding or spotting after 12 months without a period, even once. Do not put off the visit." [2, 10]
- **Wording kept, source replaced:** "Shifting hormones can affect your emotions as well as your..." [1]; "CBT is one kind that is used to treat depression. It may..." [2, 5]; "Options include antidepressants and, for some people in..." [1, 5, 8]

### vaginal-dryness: old and new
- **Sources removed:** NHS, Symptoms of menopause and perimenopause, reviewed May 2026. https://www.nhs.uk/conditions/menopause-and-perimenopause/symptoms/ / NHS, Vaginal dryness, reviewed July 2025. https://www.nhs.uk/symptoms/vaginal-dryness/ / NHS, Things you can do to help menopause and perimenopause symptoms, reviewed May 2026. https://www.nhs.uk/conditions/menopause-and-perimenopause/things-you-can-do/ / NHS, Urinary tract infections (UTIs), reviewed July 2025. https://www.nhs.uk/conditions/urinary-tract-infections-utis/
- **Sources added:** [9] Office on Women's Health, U.S. Department of Health and Human Services, Period problems, updated 2026, https://womenshealth.gov/menstrual-cycle/period-problems / [10] MedlinePlus, U.S. National Library of Medicine, Vaginitis, updated 2024, https://medlineplus.gov/vaginitis.html / [11] Office on Women's Health, U.S. Department of Health and Human Services, Douching, updated 2026, https://womenshealth.gov/a-z-topics/douching / [12] Office on Women's Health, U.S. Department of Health and Human Services, Urinary tract infections, updated 2026, https://womenshealth.gov/a-z-topics/urinary-tract-infections / [13] National Institute of Diabetes and Digestive and Kidney Diseases, Symptoms & Causes of Kidney Infection (Pyelonephritis), reviewed 2024, https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-infection-pyelonephritis/symptoms-causes / [14] MedlinePlus, U.S. National Library of Medicine, Sepsis, updated 2023, https://medlineplus.gov/sepsis.html / [15] MedlinePlus, U.S. National Library of Medicine, Delirium, updated 2023, https://medlineplus.gov/delirium.html
- Old: "Menopause is not the only cause. Breastfeeding, some allergy medicines and antidepressants, cancer treatment, and scented washes can all play a part. If you think a prescribed medicine is part of it, talk with a clinician before you stop it." New: "Menopause is not the only cause. Breastfeeding, some allergy medicines and antidepressants, and cancer treatment can all play a part. Some sprays, soaps, and douches can irritate the area too. If you think a prescribed medicine is part of it, talk with a clinician before you stop it." [1, 5, 10]
- Old: "This is used every few days, not just for sex, to add moisture. A review found it may ease dryness, but the proof was weak and most studies were short. You can buy one without a prescription. Choose one made for the vagina, since other creams can irritate." New: "This is used every few days, not just for sex, to add moisture. A review found it may ease dryness, but the proof was weak and most studies were short. You can buy one without a prescription. Choose one made for the vagina." [1, 2, 6, 8]
- Old: "Skip scented soaps, washes, and douches in and around the vagina. Use an unscented wash if you want one." New: "Skip scented soaps, sprays, and douches in and around the vagina. Rinsing the outside with warm water does no harm." [10, 11]
- Old: "Moisturizers or lubricants have not helped, or dryness affects your daily life or sex." New: "You have tried moisturizers or lubricants without enough relief, or dryness gets in the way of daily life or sex." [1, 3]
- Old: "You have discharge that is unusual for you." New: "Your discharge looks or smells different from usual." [10, 11]
- Old: "You have any bleeding after 12 months without a period, even one small spot. Do not wait to see if it happens again." New: "You have any bleeding or spotting after 12 months without a period, even once. Do not put off the visit." [3, 4]
- Old: "You have signs of a UTI along with a fever, shivering, blood in your pee, or pain in your lower belly or in your back under the ribs. This may be a kidney infection." New: "You have signs of a UTI along with a fever, chills, blood in your pee, throwing up, or pain in your lower belly, back, side, or groin. This may be a kidney infection." [12, 13]
- Old: "You have signs of a UTI and become confused, very drowsy, or have trouble speaking. Get emergency care." New: "You may have a UTI and you become confused or unusually sleepy, or have trouble speaking. Get emergency care." [12, 14, 15]
- **Wording kept, source replaced:** "Dryness, burning, itching, or soreness in or around the..." [1, 3]; "Dryness is common, and there are treatments for it." [3, 6]; "Bleeding after sex should be checked, even if you think..." [7, 9]; "A water-based lubricant can cut down on rubbing and pain...." [1, 6]; "You bleed after sex or between periods." [7, 9]; "It burns when you pee, or you keep getting UTIs." [3, 12]

### pcos-basics: old and new
- **Sources removed:** NHS, Polyendocrine metabolic ovarian syndrome (PMOS), reviewed 2026. https://www.nhs.uk/conditions/polyendocrine-metabolic-ovarian-syndrome-pmos/ / NHS, Irregular periods, reviewed 2026. https://www.nhs.uk/symptoms/irregular-periods/
- **Sources added:** [16] MedlinePlus, U.S. National Library of Medicine, Polycystic Ovary Syndrome, updated 2026, https://medlineplus.gov/polycysticovarysyndrome.html / [17] Office on Women's Health, U.S. Department of Health and Human Services, Period problems, updated 2026, https://womenshealth.gov/menstrual-cycle/period-problems
- Old: "Talking therapy or a support group can help when PCOS brings anxiety or low mood." New: "If PCOS comes with anxiety or low mood, talk therapy is one treatment that can help. It can be one to one or in a group." [1, 15]
- **Wording kept, source replaced:** "PCOS is short for polycystic ovary syndrome, a common..." [1, 2, 3, 5]; "Nobody knows the exact cause. Hormones called androgens are..." [1, 2, 16]; "PCOS looks different from one person to the next. You might..." [4, 5, 7, 16]; "The same signs can come from other conditions. That is why..." [1, 6]; "There is no cure, but symptoms can be treated. Having PCOS..." [1, 7]; "PCOS is linked with a higher chance of type 2 diabetes and..." [2, 7]; "You think you might have PCOS, or your symptoms get in the..." [1, 7]; "Your periods are irregular and you are finding it hard to..." [1, 17]; "You feel low or anxious and it is affecting your days." [1, 15]

### pcos-long-gaps: old and new
- **Sources removed:** NHS, Irregular periods, reviewed 2026. https://www.nhs.uk/symptoms/irregular-periods/ / NHS, Missed or late periods, reviewed 2026. https://www.nhs.uk/symptoms/missed-or-late-periods/
- **Sources added:** [12] Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are menstrual irregularities?, reviewed 2017, https://www.nichd.nih.gov/health/topics/menstruation/conditioninfo/irregularities / [13] Office on Women's Health, U.S. Department of Health and Human Services, Period problems, updated 2026, https://womenshealth.gov/menstrual-cycle/period-problems / [14] MedlinePlus, U.S. National Library of Medicine, Menstruation, updated 2026, https://medlineplus.gov/menstruation.html / [15] MedlinePlus, U.S. National Library of Medicine, Hypothyroidism, updated 2026, https://medlineplus.gov/hypothyroidism.html
- Old: "Note the first day, how long it lasts, and how heavy it is. This shows whether your gaps are really irregular, and it helps at a visit." New: "Note the first day, how long it lasts, and how heavy it is. Over a few months this shows what is usual for you, and it helps at a visit." [2, 14]
- **Wording kept, source replaced:** "Count a cycle from the first day of one period to the first..." [1, 2, 3, 12]; "PCOS is not the only reason for a long gap. Pregnancy,..." [1, 2, 13]; "Long gaps can make it harder to get pregnant, but they do..." [1, 3, 8, 13]; "Long gaps are common with PCOS, but they are still worth..." [3, 12]; "A missed period is often an early sign of pregnancy. A..." [1]; "Your period has been gone for more than 3 months and you do..." [1, 13]; "Your cycles are often shorter than 21 days or longer than..." [2, 12]; "You bleed for more than 7 days, between periods, or after..." [2]; "Your periods are irregular and you are trying to get..." [3, 13]; "You also have new hair growth, weight changes, or unusual..." [3, 15]

### pcos-blood-sugar: old and new
- **Sources removed:** NHS, Polyendocrine metabolic ovarian syndrome (PMOS), reviewed 2026. https://www.nhs.uk/conditions/polyendocrine-metabolic-ovarian-syndrome-pmos/
- **Sources added:** none; the sources already listed cover it
- **Wording kept, source replaced:** "Most people cannot feel insulin resistance. Dark, velvety..." [2, 3, 5, 7]

### pcos-hair-and-acne: old and new
- **Sources removed:** NHS, Excessive hair growth (hirsutism), reviewed 2025. https://www.nhs.uk/symptoms/hirsutism/ / NHS, Polyendocrine metabolic ovarian syndrome (PMOS), reviewed 2026. https://www.nhs.uk/conditions/polyendocrine-metabolic-ovarian-syndrome-pmos/ / NHS, Acne, reviewed 2026. https://www.nhs.uk/conditions/acne/ / NHS, Irregular periods, reviewed 2026. https://www.nhs.uk/symptoms/irregular-periods/
- **Sources added:** [10] MedlinePlus, U.S. National Library of Medicine, Acne, updated 2024, https://medlineplus.gov/acne.html / [11] MedlinePlus, U.S. National Library of Medicine, Skin Infections, updated 2024, https://medlineplus.gov/skininfections.html / [12] MedlinePlus, U.S. National Library of Medicine, DHEA Sulfate Test, updated 2024, https://medlineplus.gov/lab-tests/dhea-sulfate-test/ / [13] MedlinePlus, U.S. National Library of Medicine, Testosterone Levels Test, updated 2025, https://medlineplus.gov/lab-tests/testosterone-levels-test/
- Old: "Some people with PCOS grow thick, dark hair on the face, chest, belly, or thighs. The medical word for this is hirsutism, and PCOS is its most common cause. Fine, light hair in these places is usually something else." New: "Some people with PCOS grow extra hair on the face, chest, belly, or thighs. The medical word for this is hirsutism, and it is one of the most common signs of PCOS." [1, 2, 3]
- Old: "Treatment can help, but results differ from person to person. Longer-lasting hair removal is not usually permanent. Hair also grows back if you stop using a cream that slows it." New: "Treatment can help, but results differ from person to person. Laser and electrolysis can last a long time, but hair may still come back. Hair also grows back if you stop using a cream that slows it." [4, 6, 7]
- Old: "PCOS can be hard to live with emotionally as well as physically. Acne can also wear down your mood and confidence. You can ask for help for that reason alone." New: "Living with PCOS can weigh on your mood, and depression and anxiety are common with it. If your hair or skin is getting you down, that is reason enough to ask for help." [2, 9]
- Old: "Picking or scrubbing can make acne worse or leave scars." New: "Picking at acne can leave scars, so try not to touch it." [5, 10]
- Old: "In studies of people with PCOS, laser treatment eased facial hair and lifted quality of life for a time. In one study, hair was growing back at 6 months. Both methods may take several sessions and can cost a lot. Ask about the risks first." New: "In studies of people with PCOS, laser treatment eased facial hair and lifted quality of life for a time. In one study, hair was growing back at 6 months. Both methods may take several sessions, and insurance may not pay for them. Ask about the risks first." [2, 4, 6, 7]
- Old: "US skin specialists strongly recommend this treatment, which you put on the skin. You can buy it without a prescription, and a pharmacist can help you choose. Read labels: avoid products with retinoids if you are pregnant or trying to be." New: "US skin specialists strongly recommend this treatment, which you put on the skin. You can buy it without a prescription. Read labels: avoid products with retinoids if you are pregnant or trying to be." [4, 5, 8]
- Old: "Wash twice a day with a mild cleanser, and choose products marked non-comedogenic, which means they should not clog pores." New: "Clean your skin gently with a mild cleanser, and try not to scrub or pick at it." [5, 10]
- Old: "You have thick, dark hair on your face, chest, belly, or back." New: "You have new or extra hair on your face, chest, belly, or back." [2, 3]
- Old: "Your acne is painful, leaves scars, or is not getting better with treatment you bought." New: "Your acne hurts, leaves scars, or does not improve with products you bought." [3, 10]
- Old: "Your skin is hot, swollen, or looks infected." New: "Your skin is red, swollen, hot, or oozing pus." [11]
- Old: "You think a medicine you take is causing the hair growth. Ask before you change or stop it." New: "A medicine you take may be behind the extra hair. Ask before you change or stop it." [4, 13]
- Old: "Thick, dark hair starts suddenly, your voice gets deeper, or your muscles get bigger. Ask for an urgent appointment." New: "Thick, dark hair appears quickly, your voice gets deeper, or your muscles get bigger. Ask to be seen urgently." [12, 13]
- **Wording kept, source replaced:** "Extra hair and acne are common signs of PCOS, but other..." [1, 2, 12]; "Fast new hair growth with a deeper voice needs a quick..." [12]; "Shaving, waxing, plucking, and hair removal creams all work..." [4]; "Options include hormonal birth control, medicines that..." [2, 4, 5]; "Your periods are also irregular." [2]; "Your hair or skin is affecting your mood." [2, 9]

### pcos-tests: old and new
- **Sources removed:** NHS, Polyendocrine metabolic ovarian syndrome (PMOS), reviewed 2026. https://www.nhs.uk/conditions/polyendocrine-metabolic-ovarian-syndrome-pmos/ / NHS, Irregular periods, reviewed 2026. https://www.nhs.uk/symptoms/irregular-periods/ / NHS, Excessive hair growth (hirsutism), reviewed 2025. https://www.nhs.uk/symptoms/hirsutism/
- **Sources added:** [16] MedlinePlus, U.S. National Library of Medicine, Anti-Müllerian Hormone Test, updated 2026, https://medlineplus.gov/lab-tests/anti-mullerian-hormone-test/ / [17] Eunice Kennedy Shriver National Institute of Child Health and Human Development, What are the treatments for PCOS?, reviewed 2026, https://www.nichd.nih.gov/health/topics/pcos/conditioninfo/treatments / [18] MedlinePlus, U.S. National Library of Medicine, Hypothyroidism, updated 2026, https://medlineplus.gov/hypothyroidism.html / [19] MedlinePlus, U.S. National Library of Medicine, DHEA Sulfate Test, updated 2024, https://medlineplus.gov/lab-tests/dhea-sulfate-test/ / [20] MedlinePlus, U.S. National Library of Medicine, Testosterone Levels Test, updated 2025, https://medlineplus.gov/lab-tests/testosterone-levels-test/
- Old: "Thick, dark hair starts suddenly, your voice gets deeper, or your muscles get bigger. Ask for an urgent appointment." New: "Thick, dark hair appears quickly, your voice gets deeper, or your muscles get bigger. Ask to be seen urgently." [19, 20]
- **Wording kept, source replaced:** "An ultrasound uses sound waves to look at your ovaries and..." [1, 6, 7]; "PCOS is diagnosed by a clinician, not by one result." [1, 2, 16]; "Include birth control, supplements, and anything you buy..." [1, 5, 12, 13, 17]; "You think you might have PCOS and have not been checked." [1, 2]; "You have irregular periods along with extra hair, acne, or..." [1, 18]

- Status: Awaiting clinician sign-off

## My pregnancy has ended and Learn sources (2026-12-30; src/lib/pregEnd.js, components/PregnancyEnd.jsx, src/lib/learn.js)

Every use of UK health service pages in these two places is gone, with the licence sentence and its link. Support is now from
U.S. government pages read on 2026-12-30, listed in the two sections above. No sentence was removed.

### My pregnancy has ended

| Old | New |
|---|---|
| Very heavy bleeding, such as soaking a pad soon after putting it on | Very heavy bleeding, such as soaking through a pad in an hour or less |
| Bleeding with severe tummy pain, or pain in your shoulder | Bleeding with severe belly pain, or pain in your shoulder |
| Contact your doctor, midwife or clinic straight away if you have: | Contact your doctor, midwife or clinic right away if you have: |
| Bleeding that gets heavier or doesn't stop | Bleeding that gets heavier instead of lighter, or doesn't stop |
| Pain, swelling or redness in one leg | Pain, swelling, warmth or redness in one leg |
| A bad headache, changes in your vision, or vomiting | A bad or lasting headache, changes in your vision, or vomiting |
| Pain that doesn't ease, or that worries you | Pain that keeps going or gets worse, or anything else that worries you |
| Low feelings can follow the end of any pregnancy. If they don't ease, or get in the way of daily life, tell your care team. | Sadness and low mood can follow the end of any pregnancy. If they don't lift, or they make daily life hard, tell your care team. |
| Sources: MedlinePlus (U.S. National Library of Medicine), and public sector information. | Sources, all U.S. government: the Office on Women's Health (“Recovering from birth”, “Pregnancy loss”, “Period problems”), the National Institute of Child Health and Human Development (“Pregnancy Loss”), the National Institute of Mental Health (“Perinatal Depression”), and MedlinePlus health topics from the National Library of Medicine. |
| Contains public sector information licensed under the Open Government Licence v3.0. | The wording is our own, and these offices have not reviewed or endorsed this app. |
| Link: the licence | Links: Recovering from birth, on womenshealth.gov · Care after a pregnancy loss, on nichd.nih.gov |

Every other line of the setting keeps its wording; its support is in the table above.

### Learn

| Old | New |
|---|---|
| After ovulation it usually rises a little, by about 0.2 to 0.5 °C, and stays up until the next period. | After ovulation it usually goes up only slightly, by about 0.4 to 0.8 °F (0.2 to 0.4 °C), and stays up until the next period. |
| Illness, alcohol, travel and short sleep can all move the reading. | Fever, alcohol, smoking and short sleep can all move the reading. |
| After a period it is often dry or sticky, then creamier, then clear, stretchy and slippery, like raw egg white. | Just after a period there is often little or none. Later it can be sticky and cloudy, then clear, slippery and stretchy, like raw egg white. |
| Patterns differ between people, so it helps to notice your own over a few cycles. | The pattern isn't clear for everyone, so it helps to notice your own over a few cycles. |
| nhsFertility (cycle, fertile, bbt, mucus) | owhConceive in all four; owhCycle in cycle, fertile and mucus |
| nhsPcos (irregular) | owhPcos, and nichdIrregular for the 21 and 35 day figures |

### For the physician

- **Fever and bad-smelling discharge.** The app says to contact the care team right away. NICHD says to call 911 for a fever over
  100.4 °F on more than two occasions, severe lower belly pain, or bloody discharge that has pus or smells foul, more than 24 hours after
  treatment for a loss. Should these move to the emergency list? Not moved here: the screen is also shown after a birth or an abortion.
- **Heavy bleeding.** Is "soaking through a pad in an hour or less" right as a reason to call emergency services?
- **After an abortion.** No U.S. government page we could open describes warning signs after an abortion. Those lines rest on pages
  about loss, birth, ectopic pregnancy and blood clots.
- **UK lines kept without a source we may use:** 999, 111, Samaritans, Shout, Miscarriage UK and Tommy's. The four charities'
  numbers were first taken from UK health service pages on 2026-12-24; please check each on the charity's own site.
- **Fertile window.** Learn says about five days before ovulation and the day of it (wilcox1995). The Office on Women's Health
  says the three days before and the day of it, and that sperm can live 3 to 5 days.
- **Cycle length.** Learn keeps 21 to 35 days (NICHD, and owhConceive). The Office on Women's Health's cycle page says 24 to 38.
- **Done later the same day:** the two MedlinePlus titles that looked like licensed encyclopedia articles were replaced; see the
  next section.

## Learn and Shop: two encyclopedia titles replaced (2026-12-30; src/lib/learn.js, src/lib/shop.js)

Two sources, "Ovulation home test" and "Pulse", were titles of MedlinePlus encyclopedia articles, which belong to a private
publisher. Neither article was opened. Every line that cited them was checked against the pages below, all read on 2026-12-30.
The MedlinePlus pages are ones the National Library of Medicine writes (medical tests, health topic summaries). Two papers are
cited for a fact and not copied.

| Old source | New source | Used for |
|---|---|---|
| medlineOvTest, in learn.lh | medlineLh, medlineHomeTests, owhCycle (su2017 stays) | LH in urine and the rise before ovulation; following the kit; the surge starting about 36 hours before ovulation |
| medlineOvTest, in shop.easyhome-lh and shop.clearblue-ovulation | medlineLh, owhCycle (manders2015 stays) | the same |
| medlinePulse, in learn.wearables | medlineVitals, medlineStress, shaffer2017, owhConceive (maijala2019 stays) | heart rate; stress and heart rate; what HRV is; fever, alcohol, poor sleep, ovulation and temperature |
| medlinePulse, in shop.apple-watch and shop.fitbit | medlineVitals | what heart rate is |
| medlinePulse, in shop.garmin and shop.whoop | medlineVitals, shaffer2017 | what heart rate and HRV are |

| Old sentence | New sentence |
|---|---|
| Testing at about the same time each day, and following the kit's instructions, gives the clearest results. | Follow your kit's instructions step by step, because small slips can change the result. |
| Some conditions, such as PCOS, can cause positive tests without ovulation, so ask your clinician if results are confusing. | Some conditions, such as PCOS, can affect the result, so ask your clinician if yours are confusing. |

The first changed because no page we could use gives a time of day. The second was cut back: the sources say PCOS can raise LH and
make these tests less dependable, not that it causes positive tests without ovulation. No other sentence changed.

### For the physician

- **learn.lh:** is the softer PCOS line enough, or should it say again that a test can be positive without ovulation?
- **learn.lh:** "It doesn't confirm that ovulation happened" rests on su2017 (an LH surge without the egg being released is reported).
- **learn.wearables:** no government page covers the last sentence (a wearable can't diagnose a condition or confirm ovulation, and
  devices measure differently). It is a caution, so it is kept. Please confirm it.
- **Shop wearables:** the sources say what heart rate and HRV are. What each device reads comes from its maker, and "Useful
  trends, not a diagnosis" is Solia Health's own label.

## US help lines on "My pregnancy has ended" (2026-12-31; src/lib/pregEnd.js)

Owner request: US help lines next to the UK ones, US first, each labelled by country, and one sentence for everyone else. No other wording changed. All pages below
were read on 2026-12-31. The descriptions are Solia's own words, and nothing on screen says these services endorse the app.

| Line | Where it shows | Page title | Organisation | URL | OK |
|---|---|---|---|---|---|
| 988 Suicide & Crisis Lifeline, 988, call or text (already there; checked again) | Someone to talk to | Help for Mental Illnesses (reviewed April 2026) | National Institute of Mental Health | https://www.nimh.nih.gov/health/find-help | ☐ |
| the same | the same | Postpartum depression (updated October 17, 2023) | Office on Women's Health | https://womenshealth.gov/mental-health/mental-health-conditions/postpartum-depression | ☐ |
| National Maternal Mental Health Hotline, 1-833-852-6262, call or text | Someone to talk to; If you have had a loss | Perinatal Depression (revised 2023) | National Institute of Mental Health | https://www.nimh.nih.gov/health/publications/perinatal-depression | ☐ |
| the same | the same | Postpartum depression (updated October 17, 2023) | Office on Women's Health | https://womenshealth.gov/mental-health/mental-health-conditions/postpartum-depression | ☐ |
| Link: US support after a pregnancy loss, listed on nichd.nih.gov | If you have had a loss | Pregnancy Loss (Before 20 Weeks of Pregnancy) Resources (reviewed June 20, 2023) | National Institute of Child Health and Human Development | https://www.nichd.nih.gov/health/topics/pregnancyloss/more_information/resources | ☐ |

- **For people outside the US and UK**, after the rows in both lists: "Outside the US and UK, ask your doctor or midwife for a local support line. In an emergency, call your local emergency number." It names no other country and
  gives no number. The emergency sentence under "When to get medical help" is unchanged and says the same thing first.
- **Why the maternal hotline is in both lists.** NIMH describes it as support before, during and after pregnancy. NICHD's pregnancy
  loss page above names it for patients.
- **Not added.** The two NICHD resource pages (pregnancy loss; stillbirth) name US charities such as Share, MEND, The
  Compassionate Friends and First Candle, but give no phone number, and the charities' sites can't be opened from here. The link
  leads to the pregnancy loss list. The hotline's own page at HRSA can't be opened from here either.

### For the physician

- Is the maternal hotline right under "If you have had a loss"? It is a mental health line for pregnancy and after, not a loss
  charity. The line above the list says "These services support people after pregnancy or baby loss."
- **Still to be confirmed on each charity's own site:** Samaritans 116 123, Shout 85258, Miscarriage UK 0303 003 6464, Tommy's
  0800 0147 800. Unchanged here.
