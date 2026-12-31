/* Pregnancy week by week (2026-12-23; re-sourced and checked again 2026-12-28). Pure: no React, no storage, no
   network. One entry per week of pregnancy, 4 to 41 (41 also serves 42), plus one "early weeks" entry for weeks 0 to 3.
   The week itself always comes from her due date (lib/pregnancy.js pregProgress); with no due date nothing is shown.

   Every "developing" and "may notice" line carries the page it was checked against (SOURCES below, the letter after
   the "~"). All of them are U.S. federal pages: the Office on Women's Health, whose pages state they are free of
   copyright restrictions, and NICHD. No licensed encyclopedia page is used (docs/CLINICIAN-REVIEW.md lists what
   changed and why). The pages give facts at a few points only, so lines for the weeks between say "by about week N".
   The lines are Solia Health's own short wording; nothing is stated as a fact about HER baby, and there is no
   diagnosis and no diet advice.

   Sizes (2026-12-28): the lengths, and the weight range on week 41, are the figures the Office on Women's Health
   states on "Stages of pregnancy" (page F), in its own inches, pounds and ounces. That page gives a length at about
   weeks 4 to 5, 8, 12, 16, 20, 24, 32 and 36 and at birth, and nothing between. So a week between two of those points
   shows the NEXT one and names the week it belongs to ("By about week 24: ..."); weeks 37 on show the length at
   birth. Nothing is worked out for the weeks between, and the card doesn't say how a length is measured, because the
   page doesn't. The centimetres and kilograms are our conversion; the size comparisons are Solia Health's own
   ("things around the home you can pick up") and a unit test holds each one to the figure beside it; none is a food
   or a flower. The figures are baked in: the app requests nothing from the page.
   - The "often offered around now" lines are read from PRENATAL (lib/constants.js), the care roadmap's schedule. */
import { PRENATAL, prenatalWhen } from "./constants.js";
import { TERM_DAYS } from "./pregnancy.js";

export const WEEK_MIN = 4;
export const WEEK_MAX = 41;

/* The pages the lines were checked against on 2026-12-28: F, S, P, H and L are the Office on Women's Health, N is NICHD. */
export const SOURCES = Object.freeze({
  F: Object.freeze({ title: "Stages of pregnancy", url: "https://womenshealth.gov/pregnancy/youre-pregnant-now-what/stages-pregnancy", site: "womenshealth.gov" }),
  S: Object.freeze({ title: "Body changes and discomforts", url: "https://womenshealth.gov/pregnancy/youre-pregnant-now-what/body-changes-and-discomforts", site: "womenshealth.gov" }),
  P: Object.freeze({ title: "Prenatal care and tests", url: "https://womenshealth.gov/pregnancy/youre-pregnant-now-what/prenatal-care-and-tests", site: "womenshealth.gov" }),
  H: Object.freeze({ title: "Staying healthy and safe", url: "https://womenshealth.gov/pregnancy/youre-pregnant-now-what/staying-healthy-and-safe", site: "womenshealth.gov" }),
  L: Object.freeze({ title: "Labor and birth", url: "https://womenshealth.gov/pregnancy/childbirth-and-beyond/labor-and-birth", site: "womenshealth.gov" }),
  N: Object.freeze({ title: "About Pregnancy", url: "https://www.nichd.nih.gov/health/topics/pregnancy/conditioninfo", site: "nichd.nih.gov" }),
});

/* Each length page F states: [the weeks it is for, from, to (null: at birth)], the figure in the page's own units with our
   centimetres, the inches [low, high] and centimetres [low, high] it says, our comparison and the comparison's own length in cm. */
export const LENGTHS = Object.freeze([
  [4, 5, "one twenty-fifth of an inch (1 mm)", [0.04, 0.04], [0.1, 0.1], "", 0],
  [8, 8, "nearly 1 inch (2.5 cm)", [1, 1], [2.5, 2.5], "a postage stamp", 2.5],
  [12, 12, "about 3 inches (8 cm)", [3, 3], [8, 8], "a lipstick tube", 7.5],
  [16, 16, "about 4 to 5 inches (10 to 13 cm)", [4, 5], [10, 13], "a pocket comb", 12],
  [20, 20, "about 6 inches (15 cm)", [6, 6], [15, 15], "a banknote", 15.5],
  [24, 24, "about 12 inches (30 cm)", [12, 12], [30, 30], "a school ruler", 30],
  [32, 32, "about 15 to 17 inches (38 to 43 cm)", [15, 17], [38, 43], "a sofa cushion", 40],
  [36, 36, "about 16 to 19 inches (41 to 48 cm)", [16, 19], [41, 48], "a computer keyboard", 44],
  [null, null, "19 to 21 inches (48 to 53 cm)", [19, 21], [48, 53], "a bed pillow's short side", 50],
].map(([from, to, text, inches, cm, like, likeCm]) => Object.freeze({ from, to, text, inches: Object.freeze(inches), cm: Object.freeze(cm), like, likeCm })));
/* The length a week shows: its own, or else the next one the page states (weeks 37 on: at birth). None before week 4. */
const lengthFor = (week) => (week < WEEK_MIN ? null : LENGTHS.find((l) => l.to === null || week <= l.to));
/* The page's weight range at birth, shown on week 41 only, where the chart below has stopped. */
const BIRTH_WEIGHT = "6 pounds 2 ounces to 9 pounds 2 ounces (2.8 to 4.1 kg)";

/* Estimated fetal weight (2026-12-24): week -> [10th, 50th, 90th percentile] in grams, weeks 14 to 40, exactly as
   printed in Table 11 ("Growth chart for estimated fetal weight regardless of fetal sex") of Kiserud T, Piaggio G,
   Carroli G, et al. (2017) "The World Health Organization Fetal Growth Charts: A Multinational Longitudinal Study of
   Ultrasound Biometric Measurements and Estimated Fetal Weight", PLoS Med 14(1): e1002220, an open access article
   under the Creative Commons Attribution License (CC BY 4.0). Its two corrections (e1002284, e1003526) concern
   Fig 1 and Tables 12 and 13, not this table. The figure is an estimate worked out from ultrasound measurements,
   not a weight on a scale. The card shows the 50th as "about" and the 10th to 90th as "most are between", adds
   ounces and pounds (our conversion: the change CC BY asks us to state), and never uses the word percentile.
   One weight per card: this chart on weeks 14 to 34 and 38 to 40; none on weeks 35 to 37, where the week note
   already states the Office on Women's Health's "6 to 6½ pounds"; that office's range at birth on week 41, which this chart does
   not reach. US figures (the NICHD Fetal Growth Studies) are published by race and ethnicity only, so they are a
   cross-check in docs/CLINICIAN-REVIEW.md and never shown. */
export const EFW = Object.freeze({
  14: [78, 90, 104], 15: [99, 114, 132], 16: [124, 144, 166], 17: [155, 179, 207], 18: [192, 222, 255],
  19: [235, 272, 313], 20: [286, 330, 380], 21: [345, 398, 458], 22: [412, 476, 548], 23: [489, 565, 650],
  24: [576, 665, 765], 25: [673, 778, 894], 26: [780, 902, 1038], 27: [898, 1039, 1196], 28: [1026, 1189, 1368],
  29: [1165, 1350, 1554], 30: [1313, 1523, 1753], 31: [1470, 1707, 1964], 32: [1635, 1901, 2187],
  33: [1807, 2103, 2419], 34: [1985, 2312, 2659], 35: [2167, 2527, 2904], 36: [2352, 2745, 3153],
  37: [2537, 2966, 3403], 38: [2723, 3186, 3652], 39: [2905, 3403, 3897], 40: [3084, 3617, 4135],
});
export const EFW_NOTE_WEEKS = Object.freeze([35, 36, 37]);
export const EFW_SOURCE = Object.freeze({
  url: "https://doi.org/10.1371/journal.pmed.1002220",
  licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
});

/* [week, dev[], notice[], ask]; each line ends "~" + its source. */
const ROWS = [
  [4, ["Early on, the fertilised egg settles into the wall of the uterus.~N", "That cluster of cells will later form the fetus and the placenta.~N"], ["A period that has stopped is a clear sign of pregnancy.~F", "Some people feel tired or queasy; others feel no discomfort at all.~F"], "When would you like to see me for a first visit?"],
  [5, ["The brain and spinal cord have begun to form.~F", "The heart begins to form, and arm and leg buds appear.~F"], ["Tiredness is common in the first few months.~S", "Needing to pass urine more often is common early on.~F"], "Which of my regular medicines and supplements should I keep taking?"],
  [6, ["Arm and leg buds have appeared.~F", "By about week 8, the heart beats with a regular rhythm.~F"], ["Morning sickness is common early on; if nausea or vomiting is severe or constant, call your midwife or doctor.~S", "Breasts may feel tender and swollen.~F"], "What can I do if I can't keep food or drink down?"],
  [7, ["By about week 8, fingers and toes have begun to form.~F", "By about week 8, the eyelids have formed.~F"], ["Needing to pass urine more often is common early on.~F", "Tiredness is common in the first few months.~S"], "Which symptoms should make me call you between visits?"],
  [8, ["All the major organs and outer body structures have begun to form.~F", "The arms and legs are growing longer, and fingers and toes have begun to form.~F"], ["Constipation is common in pregnancy, as digestion slows down.~S", "Tiredness is common in the first few months.~S"], "Which blood tests will you do at my first visit, and what are they for?"],
  [9, ["From the end of week 8 the embryo is called a fetus.~F", "The heart beats with a regular rhythm.~F"], ["Feeling dizzy or lightheaded can happen; if you feel faint and have bleeding or tummy pain, call your midwife or doctor.~S", "Heartburn can happen, as digestion slows down.~S"], "Is a dating scan planned, and when?"],
  [10, ["The umbilical cord can be clearly seen.~F", "The major organs have begun to form.~F"], ["Tiredness is common in the first few months.~S", "Needing to pass urine more often is common early on.~F"], "What screening tests are available to me, and are they optional?"],
  [11, ["By about week 12, the nerves and muscles begin to work together.~F", "By about week 12, the eyelids close; they stay closed until about week 28.~F"], ["Nosebleeds and a stuffy nose are common in pregnancy.~S", "Constipation is common in pregnancy.~S"], "How much activity and exercise is right for me now?"],
  [12, ["The fingers can curl into a fist.~F", "The eyelids close; they stay closed until about week 28.~F"], ["Heartburn can happen, as digestion slows down.~S", "Cravings, or going off certain foods, are common early on.~F"], "What did my first scan and blood tests show?"],
  [13, ["The nerves and muscles have begun to work together.~F", "Growth of the head has slowed, and the body is much longer.~F"], ["Nausea and tiredness often ease in the second trimester.~F", "Aches in the back, belly, groin or thighs can appear.~F"], "Is there anything in my history that changes how often you want to see me?"],
  [14, ["By about week 16, muscle and bone are forming a more complete skeleton.~F", "The eyelids stay closed until about week 28.~F"], ["Nosebleeds can happen in pregnancy.~S", "Gums may swell and bleed more easily.~H"], "Which vaccines do you recommend in pregnancy, and when?"],
  [15, ["Muscle and bone keep developing.~F", "By about week 16, the mouth makes sucking motions.~F"], ["Heartburn can happen, as digestion slows down.~S", "Constipation is common in pregnancy.~S"], "Should I see a dentist during pregnancy?"],
  [16, ["The skin is forming and is nearly see-through.~F", "The mouth makes sucking motions.~F"], ["Back pain and other aches are common in the second trimester.~F", "Stretch marks can appear on the belly, breasts, thighs or bottom.~F"], "When should I expect to feel movement, given my history?"],
  [17, ["Muscle and bone keep forming a more complete skeleton.~F", "The first stool, called meconium, is developing in the gut.~F"], ["Mild swelling of the ankles, hands or face can happen; if it is sudden or extreme, call your midwife or doctor.~F", "Veins in the legs can become larger (varicose veins).~S"], "What sleeping positions do you suggest as I get bigger?"],
  [18, ["The skin is almost transparent.~F", "By about week 20, the eyebrows, eyelashes and nails have formed.~F"], ["Heartburn can happen, as digestion slows down.~S", "Some people leak a little urine when they cough or sneeze.~S"], "When is my anatomy scan, and what does it look at?"],
  [19, ["By about week 20, hearing and swallowing are possible.~F", "Movement becomes more active.~F"], ["A slight fluttering may be the first movement you feel.~F", "Back pain and other aches are common in the second trimester.~F"], "What can I do for back or pelvic pain?"],
  [20, ["Hearing and swallowing are now possible.~F", "Fine, downy hair (lanugo) and a waxy coating (vernix) cover the skin.~F"], ["You may begin to feel movement around now, perhaps as a slight fluttering.~F", "Heartburn can happen, as digestion slows down.~S"], "Were all parts of the anatomy scan seen clearly, or is a repeat needed?"],
  [21, ["Movement is more active.~F", "The eyebrows, eyelashes and nails have formed.~F"], ["Movement may be felt as a slight fluttering.~F", "Mild swelling of the ankles, hands or face can happen; if it is sudden or extreme, call your midwife or doctor.~F"], "How much swelling is expected, and what kind should I report?"],
  [22, ["Fine, downy hair and a waxy coating protect the skin forming underneath.~F", "By about week 24, taste buds form on the tongue.~F"], ["Movement is usually felt before the second trimester ends.~F", "Constipation is common in pregnancy.~S"], "What should I know about the signs of early labour?"],
  [23, ["By about week 24, the bone marrow begins to make blood cells.~F", "By about week 24, fingerprints and footprints have formed.~N"], ["Back pain and other aches are common in the second trimester.~F", "Some people leak a little urine when they cough or sneeze.~S"], "How do I tell practice tightenings from labour?"],
  [24, ["Fat is being stored.~F", "The lungs are formed but do not work yet.~F"], ["Heartburn can happen, as digestion slows down.~S", "Swollen veins in the rectum (haemorrhoids) can appear in pregnancy.~S"], "When is my glucose screening, and how should I prepare?"],
  [25, ["The bone marrow is making blood cells.~F", "There are regular times of sleeping and waking.~N"], ["Mild swelling of the ankles, hands or face can happen; if it is sudden or extreme, call your midwife or doctor.~F", "Nosebleeds and a stuffy nose are common in pregnancy.~S"], "Which heartburn remedies are safe for me?"],
  [26, ["The hand and startle reflexes have developed.~F", "Real hair is growing on the head.~F"], ["Leg cramps can happen, usually at night.~S", "Constipation is common in pregnancy.~S"], "What does my blood pressure look like so far?"],
  [27, ["By about week 28, the eyelids can open.~F", "There are regular times of sleeping and waking.~N"], ["Veins in the legs can become larger (varicose veins).~S", "Heartburn can happen, as digestion slows down.~S"], "Which vaccines are due in the third trimester?"],
  [28, ["The eyelids can open from about now.~F", "Fat is being stored.~F"], ["From week 28, get to know the usual movement; if it slows down or stops, call your midwife or doctor straight away.~P", "Back pain and other aches are common in the second trimester.~F"], "What should I do, and whom do I call, if the movements change?"],
  [29, ["By about week 32, the eyes sense changes in light.~F", "By about week 32, minerals such as iron and calcium begin to be stored.~F"], ["Heartburn is common in the third trimester.~F", "Trouble sleeping is common in the third trimester.~F"], "How often will my visits be from here?"],
  [30, ["By about week 32, the eyes can open and close.~N", "By about week 32, practice breathing movements occur.~F"], ["Shortness of breath is common in the later weeks, as the baby takes up more room.~F", "Constipation is common in pregnancy.~S"], "Is my iron level where you want it?"],
  [31, ["Weight gain is quick in these weeks.~F", "By about week 32, the bones are formed but still soft.~F"], ["If movement slows down or stops, call your midwife or doctor straight away.~P", "Some people leak a little urine when they cough or sneeze.~S"], "Would pelvic floor exercises help me, and how do I do them?"],
  [32, ["The bones are formed but still soft.~F", "Practice breathing movements occur, but the lungs are not fully formed.~F"], ["Swelling may be more noticeable as birth gets closer; if it is sudden, call your midwife or doctor.~S", "Tiredness often returns in the third trimester.~S"], "What are my options for where and how to give birth?"],
  [33, ["The eyes sense changes in light.~F", "Weight gain is quick in these weeks.~F"], ["If movement slows down or stops, call your midwife or doctor straight away.~P", "Heartburn is common in the third trimester.~F"], "Which kinds of swelling or headache should I report straight away?"],
  [34, ["Iron and calcium are being stored.~F", "The fine, downy hair begins to fall off.~F"], ["Back pain can carry on into the third trimester.~F", "Swollen veins in the rectum (haemorrhoids) can appear in pregnancy.~S"], "What pain relief choices will I have in labour?"],
  [35, ["By about week 36, body fat has increased.~F", "The fine, downy hair has begun to fall off.~F"], ["Shortness of breath is common in the later weeks, as the baby takes up more room.~F", "Tiredness often returns in the third trimester.~S"], "When should I come in or call once contractions start?"],
  [36, ["Body fat is increasing.~F", "The waxy coating on the skin gets thicker.~F"], ["Needing to pass urine even more often is common in the later weeks.~F", "If movement slows down or stops, call your midwife or doctor straight away.~P"], "Which way is the baby lying, and does it matter yet?"],
  [37, ["Weeks 37 and 38 are called early term.~N", "The baby may turn head down as the due date gets closer.~F"], ["Heartburn is common in the third trimester.~F", "If movement slows down or stops, call your midwife or doctor straight away.~P"], "What are the signs that my waters have broken?"],
  [38, ["The lungs, brain and liver are still finishing their development.~N", "Full term begins at 39 weeks.~F"], ["Tiredness often returns in the third trimester.~S", "Needing to pass urine even more often is common in the later weeks.~F"], "What happens if I go past my due date?"],
  [39, ["From 39 weeks a pregnancy is called full term.~F", "The organs are ready to work on their own.~F"], ["Swelling may be more noticeable as birth gets closer; if it is sudden, call your midwife or doctor.~S", "If movement slows down or stops, call your midwife or doctor straight away.~P"], "Who should I call, at any hour, when I think labour has started?"],
  [40, ["Pregnancy lasts about 40 weeks, counted from the first day of the last period.~F", "Most babies are head down for birth.~F"], ["If movement slows down or stops, call your midwife or doctor straight away.~P", "Tiredness often returns in the third trimester.~S"], "What is the plan if labour has not started in the next week?"],
  [41, ["Week 41 is called late term, and 42 weeks or more is called post term.~N", "Starting labour (induction) is often considered when a pregnancy goes past its due date.~L"], ["If movement slows down or stops, call your midwife or doctor straight away.~P", "Tiredness often returns in the third trimester.~S"], "What monitoring do you suggest now, and when would you offer induction?"],
];

const split = (lines) => { const text = [], src = []; for (const l of lines) { const i = l.lastIndexOf("~"); text.push(l.slice(0, i)); src.push(l.slice(i + 1)); } return [Object.freeze(text), Object.freeze(src)]; };
const entry = (week, devL, noticeL, ask, early = false) => {
  const [dev, devSrc] = split(devL), [notice, noticeSrc] = split(noticeL);
  const wt = week === WEEK_MAX ? BIRTH_WEIGHT : "";
  const efw = EFW[week] && !EFW_NOTE_WEEKS.includes(week) && !wt ? Object.freeze(EFW[week].slice()) : null;
  return Object.freeze({ week, early, len: lengthFor(week), wt, efw, dev, devSrc, notice, noticeSrc, ask, sources: Object.freeze([...new Set([...devSrc, ...noticeSrc])]) });
};

export const EARLY = entry(0,
  ["Pregnancy is counted from the first day of the last period, so the count starts before conception.~F", "Once an egg is fertilised, it travels through the fallopian tube to the uterus.~N"],
  ["A period that has stopped is a clear sign of pregnancy.~F"],
  "Is there anything I should start or stop now that I am pregnant?", true);

export const WEEKS = Object.freeze(ROWS.map(([week, dev, notice, ask]) => entry(week, dev, notice, ask)));

/** The entry for a whole week: weeks 0 to 3 share EARLY, 41 and 42 share week 41. null for anything else. */
export function weekEntry(week) {
  if (!Number.isInteger(week) || week < 0 || week > 42) return null;
  if (week < WEEK_MIN) return EARLY;
  return WEEKS[Math.min(week, WEEK_MAX) - WEEK_MIN];
}

/** A figure's line in display parts, joined back to the same words: "At about week 20: about" + "6 inches" + "(15 cm)". */
export function figureParts(text) {
  const m = /^((?:[^:]*:)?(?: ?(?:about|nearly)(?= ))?) ?(.*?)(?: (\([^()]*\)))?$/.exec(text || "");
  return { lead: m[1], main: m[2], alt: m[3] || "" };
}
/** The length line, always naming the point it belongs to: "At about week 24: about 12 inches (30 cm)" in that week,
    "By about week 24: ..." in the weeks before it, "At birth: ..." from week 37; "" in weeks 0 to 3. */
export function lengthLabel(e) {
  if (!e || !e.len) return "";
  const { from, to, text } = e.len;
  if (to === null) return `At birth: ${text}`;
  return `${e.week >= from ? "At" : "By"} about ${from === to ? `week ${to}` : `weeks ${from} to ${to}`}: ${text}`;
}
/** Grams as she would say them in ounces and pounds: "3.2 oz", "1 lb 1 oz", "7 lb 16 oz" never (it rolls over). */
export function imperial(g) {
  const oz = g / 28.349523;
  if (oz < 16) return `${oz < 10 ? oz.toFixed(1).replace(/\.0$/, "") : Math.round(oz)} oz`;
  let l = Math.floor(oz / 16), o = Math.round(oz - l * 16);
  if (o === 16) { l += 1; o = 0; }
  return o ? `${l} lb ${o} oz` : `${l} lb`;
}
const grams = (g) => `${g.toLocaleString("en-US")} g`;
/** "about 476 g (1 lb 1 oz)": the middle estimated weight for the week; "" where the card shows none. */
export function efwLabel(e) {
  return e && e.efw ? `about ${grams(e.efw[1])} (${imperial(e.efw[1])})` : "";
}
/** "Most are between 412 g and 548 g (15 oz and 1 lb 3 oz)."; "" where the card shows none. */
export function efwRange(e) {
  return e && e.efw ? `Most are between ${grams(e.efw[0])} and ${grams(e.efw[2])} (${imperial(e.efw[0])} and ${imperial(e.efw[2])}).` : "";
}
/** "At birth: 6 pounds 2 ounces to ..." on week 41; "" otherwise. */
export function weightLabel(e) {
  return e && e.wt ? `At birth: ${e.wt}` : "";
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** The seven calendar days week `week` falls on for her: { from, to }, from her due date. null without a valid due
    date or week. Week 22 runs from day 154 to day 160 of the 280. */
export function weekDates(week, dueIso) {
  if (!Number.isInteger(week) || week < 0 || week > 42 || !ISO.test(dueIso || "")) return null;
  const due = new Date(`${dueIso}T12:00:00`);
  if (Number.isNaN(due.getTime()) || iso(due) !== dueIso) return null;
  const at = (n) => { const x = new Date(due.getTime()); x.setDate(x.getDate() - TERM_DAYS + n); x.setHours(12, 0, 0, 0); return iso(x); };
  return { from: at(week * 7), to: at(week * 7 + 6) };
}

/** What the care roadmap lists for this week, as short lines: "Anatomy scan (Weeks 18–22)". Daily habits, the
    any-week item and after-birth items are left out. */
export function offeredAround(week) {
  if (!Number.isInteger(week)) return [];
  return PRENATAL.flatMap((g) => g.items)
    .filter((m) => m.kind !== "habit" && m.kind !== "vitamin" && m.to <= 42 && week >= m.from && week <= m.to)
    .map((m) => ({ id: m.id, text: `${m.label} (${prenatalWhen(m).toLowerCase()})` }));
}

/** The credit under the lists: it names NICHD only on a week whose lines were checked against its page. */
export const creditLine = (e) => (e.sources.includes("N") ? WEEK_COPY.creditBoth : WEEK_COPY.credit);

/** Whether a browsed week is before, at, or after the week she is in. */
export const weekWhen = (week, nowWeek) => (week === nowWeek ? "now" : week < nowWeek ? "past" : "ahead");

/** The illustration's numbers for a week, 0..1: how far through the 40 weeks, and the soft form's share of the ring.
    The form grows by the same small step every week. It is a picture of time passing, not of a length. */
export function weekArt(week) {
  const w = Math.max(0, Math.min(42, Number.isInteger(week) ? week : 0));
  const progress = Math.min(1, w / 40);
  return { progress, scale: 0.12 + 0.88 * progress, lean: ((w * 37) % 40) - 20 };
}

/* "About this note", in the parts the card groups under its sub-headings. aboutText and efwAbout below are these
   parts joined, so the wording is stated once. */
const ABOUT_LENGTHS = Object.freeze([
  "The lengths, and the weight range at birth on week 41, are the ones the Office on Women's Health gives on its page \u201cStages of pregnancy\u201d, read on 28 December 2026.",
  "That page gives a length at about weeks 4 to 5, 8, 12, 16, 20, 24, 32 and 36, and at birth.",
  "In the weeks between, the card shows the next one and says which week it is for.",
  "The page doesn't say how the lengths are measured.",
  "The metric figures and the comparisons are Solia Health's own; the Office on Women's Health has not reviewed or endorsed this app.",
]);
const ABOUT_SYMPTOMS = "The lines about symptoms describe what is common in that part of pregnancy, not what will happen in a given week.";
const ABOUT_PRIVATE = "Nothing on this card is worked out from anything you logged, and nothing is sent anywhere.";
const ABOUT_WEIGHTS = Object.freeze([ // [1] is the study's citation
  "The weight shown on weeks 14 to 34 and 38 to 40 is the middle estimated fetal weight for that week, with the range most fall in, from Table 11 of:",
  "Kiserud T, Piaggio G, Carroli G, Widmer M, Carvalho J, Neerup Jensen L, et al. (2017) The World Health Organization Fetal Growth Charts: A Multinational Longitudinal Study of Ultrasound Biometric Measurements and Estimated Fetal Weight. PLoS Med 14(1): e1002220.",
  "It is an open access article under the Creative Commons Attribution License (CC BY 4.0).",
  "Solia Health added the ounces and pounds and wrote the wording; the authors and the World Health Organization have not reviewed or endorsed this app.",
  "The study followed pregnancies in ten countries, so the figures are international, not from any one country.",
]);

export const WEEK_COPY = Object.freeze({
  heading: "Week by week",
  weekOf: (w) => (w < WEEK_MIN ? "Weeks 0 to 3" : w >= 41 ? "Week 41 and after" : `Week ${w}`),
  now: "This week",
  past: "Earlier",
  ahead: "Ahead",
  yours: (range) => `For you: ${range}`,
  size: "Typical length",
  weight: "Typical weight",
  like: (thing) => `That is about as long as ${thing}.`,
  efwEst: "An estimate worked out from ultrasound measurements, not a weight on a scale.",
  efwCare: "How growth is going is for your care team to read, from their own measurements over time.",
  efwCredit: "Weight: WHO Fetal Growth Charts, Kiserud and others, PLOS Medicine 2017, CC BY 4.0.",
  efwAbout: ABOUT_WEIGHTS.join(" "),
  efwOpen: "Open the WHO Fetal Growth Charts article on doi.org",
  efwArticle: "The WHO Fetal Growth Charts article",
  efwLicenceOpen: "Open the Creative Commons Attribution 4.0 licence on creativecommons.org",
  efwLicence: "Creative Commons Attribution 4.0",
  typicalBoth: "Typical figures, not a measurement of your pregnancy. Babies vary, and your care team's measurements are the ones that count.",
  typical: "A typical figure, not a measurement of your pregnancy. Babies vary, and your care team's measurements are the ones that count.",
  dev: "What is usually developing",
  notice: "What you may notice",
  noticeFoot: "Common, not a checklist: you may have none of these. Anything that worries you is worth a call to your care team.",
  ask: "To ask at your next visit",
  offered: "Often offered around now",
  offeredFoot: "From your care roadmap. What you are offered, and when, is for you and your care team to decide.",
  more: (w) => (w < 4 ? "More about these weeks" : `More about week ${Math.min(w, 41)}`),
  prev: "Previous week",
  next: "Next week",
  back: "Back to this week",
  status: (w, when) => `${WEEK_COPY.weekOf(w)}, ${when === "now" ? "this week" : when === "past" ? "earlier" : "ahead"}`,
  credit: "Source: Office on Women's Health (U.S. Department of Health and Human Services)",
  creditBoth: "Sources: Office on Women's Health (U.S. Department of Health and Human Services) and National Institute of Child Health and Human Development (U.S. National Institutes of Health)",
  sizeCredit: "Length: Office on Women's Health (U.S. Department of Health and Human Services), \u201cStages of pregnancy\u201d.",
  sizeCreditBoth: "Length and weight: Office on Women's Health (U.S. Department of Health and Human Services), \u201cStages of pregnancy\u201d.",
  checked: "The week notes and the lines under \u201cMore about\u201d are Solia Health\u2019s own wording, checked on 28 December 2026 against \u201cStages of pregnancy\u201d and these U.S. government pages:",
  opens: (s) => `Open \u201c${s.title}\u201d on ${s.site}`,
  aboutText: [...ABOUT_LENGTHS, ABOUT_SYMPTOMS, ABOUT_PRIVATE].join(" "),
  aboutLengths: ABOUT_LENGTHS,
  aboutWeights: ABOUT_WEIGHTS,
  aboutSymptoms: ABOUT_SYMPTOMS,
  aboutPrivate: ABOUT_PRIVATE,
  hLengths: "Where the lengths come from",
  hWeights: "Where the weights come from",
  hWho: "Who wrote this",
  hPrivacy: "Your privacy",
});
