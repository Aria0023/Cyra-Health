/* Pregnancy week by week (2026-12-23; re-sourced and checked again 2026-12-28). Pure: no React, no storage, no
   network. One entry per week of pregnancy, 4 to 41 (41 also serves 42), plus one "early weeks" entry for weeks 0 to 3.
   The week itself always comes from her due date (lib/pregnancy.js pregProgress); with no due date nothing is shown.

   Every "developing" and "may notice" line carries the page it was checked against (SOURCES below, the letter after
   the "~"). All of them are U.S. federal pages: the Office on Women's Health, whose pages state they are free of
   copyright restrictions, and NICHD. No licensed encyclopedia page is used (docs/CLINICIAN-REVIEW.md lists what
   changed and why). The pages give facts at a few points only, so lines for the weeks between say "by about week N".
   The lines are Solia Health's own short wording; nothing is stated as a fact about HER baby, and there is no
   diagnosis and no diet advice.

   Sizes (2026-12-24): the length shown for weeks 4 to 40, and the one weight
   (week 41), are the typical figures published in the NHS website's "Pregnancy week-by-week" guide, read on
   2026-12-24 and listed with each page's address in docs/CLINICIAN-REVIEW.md. They are adapted (our units, our
   wording, our own comparisons), so under the NHS website's terms (3.6b) the card carries the standard Open
   Government Licence attribution and does NOT name the NHS as the source; nothing suggests an endorsement. The
   figures are baked in: the app never requests anything from nhs.uk. Before week 20 the length is head to bottom,
   from week 20 head to heel. The size comparisons are Solia Health's own ("things around the home you can pick
   up"), each within 15% of the length (a unit test holds this); none is a food or a flower. The drawing's scale
   uses the same lengths.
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

/* The Open Government Licence v3.0, which the size figures are used under. */
export const OGL_URL = "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/";

/* week -> [length in cm (0 = none published), how it is measured ("" | "crl" head to bottom | "ch" head to heel),
   our comparison, the comparison's own length in cm]. */
const SIZES = Object.freeze({
  4: [0.2, "", "a pinhead", 0.2], 5: [0.2, "", "the lead of a pencil, across", 0.2], 6: [0.6, "", "a small bead", 0.6],
  7: [1, "crl", "a shirt button", 1], 8: [1.6, "crl", "a small coin", 1.8], 9: [2.2, "crl", "a postage stamp", 2.5],
  10: [3, "crl", "a paperclip", 3.3], 11: [4.1, "crl", "a tea light candle", 3.8], 12: [5.4, "crl", "a house key", 5.5],
  13: [7.4, "crl", "a lipstick tube", 7.5], 14: [8.5, "crl", "a bank card, end to end", 8.6], 15: [10.1, "crl", "a bar of soap", 10],
  16: [11.6, "crl", "a pocket comb", 12], 17: [12, "crl", "a teaspoon", 13.5], 18: [14.2, "crl", "a ballpoint pen", 14.5],
  19: [15.3, "crl", "a banknote", 15.5], 20: [25.6, "ch", "a tablet computer's long side", 25], 21: [26.7, "ch", "a dinner plate", 27],
  22: [27.8, "ch", "a sheet of writing paper, top to bottom", 28], 23: [28.9, "ch", "a wooden spoon", 30], 24: [30, "ch", "a school ruler", 30],
  25: [34.6, "ch", "a shoebox", 33], 26: [35.6, "ch", "a violin's body", 35.5], 27: [36.6, "ch", "a laptop, side to side", 36],
  28: [37.6, "ch", "a large chopping board", 38], 29: [38.6, "ch", "a bowling pin", 38], 30: [39.9, "ch", "a sofa cushion", 40],
  31: [41.1, "ch", "a coat hanger", 42], 32: [42.4, "ch", "a place mat's long side", 43], 33: [43.7, "ch", "a computer keyboard", 44],
  34: [45, "ch", "a tabloid newspaper page, top to bottom", 44], 35: [46.2, "ch", "a rolling pin with its handles", 45], 36: [47.4, "ch", "a small backpack", 46],
  37: [48.6, "ch", "a large pizza box, side to side", 48], 38: [49.8, "ch", "a bed pillow's short side", 50], 39: [50.7, "ch", "a soprano ukulele", 53],
  40: [51.2, "ch", "a small cabin bag", 55],
});
/* The one published weight in that guide: week -> [from kg, to kg]. */
const WEIGHTS = Object.freeze({ 41: [3, 4] });

/* Estimated fetal weight (2026-12-24): week -> [10th, 50th, 90th percentile] in grams, weeks 14 to 40, exactly as
   printed in Table 11 ("Growth chart for estimated fetal weight regardless of fetal sex") of Kiserud T, Piaggio G,
   Carroli G, et al. (2017) "The World Health Organization Fetal Growth Charts: A Multinational Longitudinal Study of
   Ultrasound Biometric Measurements and Estimated Fetal Weight", PLoS Med 14(1): e1002220, an open access article
   under the Creative Commons Attribution License (CC BY 4.0). Its two corrections (e1002284, e1003526) concern
   Fig 1 and Tables 12 and 13, not this table. The figure is an estimate worked out from ultrasound measurements,
   not a weight on a scale. The card shows the 50th as "about" and the 10th to 90th as "most are between", adds
   ounces and pounds (our conversion: the change CC BY asks us to state), and never uses the word percentile.
   One weight per card: this chart on weeks 14 to 34 and 38 to 40; none on weeks 35 to 37, where the week note
   already states the Office on Women's Health's "6 to 6½ pounds"; the guide's own range on week 41, which this chart does not
   reach. US figures (the NICHD Fetal Growth Studies) are published by race and ethnicity only, so they are a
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

/* [week, art (the drawing's scale where no length is published: week 41 only), dev[], notice[], ask]; each line ends "~" + its source. */
const ROWS = [
  [4, 0.1, ["Early on, the fertilised egg settles into the wall of the uterus.~N", "That cluster of cells will later form the fetus and the placenta.~N"], ["A period that has stopped is a clear sign of pregnancy.~F", "Some people feel tired or queasy; others feel no discomfort at all.~F"], "When would you like to see me for a first visit?"],
  [5, 0.2, ["The brain and spinal cord have begun to form.~F", "The heart begins to form, and arm and leg buds appear.~F"], ["Tiredness is common in the first few months.~S", "Needing to pass urine more often is common early on.~F"], "Which of my regular medicines and supplements should I keep taking?"],
  [6, 0.5, ["Arm and leg buds have appeared.~F", "By about week 8, the heart beats with a regular rhythm.~F"], ["Morning sickness is common early on; if nausea or vomiting is severe or constant, call your midwife or doctor.~S", "Breasts may feel tender and swollen.~F"], "What can I do if I can't keep food or drink down?"],
  [7, 1, ["By about week 8, fingers and toes have begun to form.~F", "By about week 8, the eyelids have formed.~F"], ["Needing to pass urine more often is common early on.~F", "Tiredness is common in the first few months.~S"], "Which symptoms should make me call you between visits?"],
  [8, 1.6, ["All the major organs and outer body structures have begun to form.~F", "The arms and legs are growing longer, and fingers and toes have begun to form.~F"], ["Constipation is common in pregnancy, as digestion slows down.~S", "Tiredness is common in the first few months.~S"], "Which blood tests will you do at my first visit, and what are they for?"],
  [9, 2.3, ["From the end of week 8 the embryo is called a fetus.~F", "The heart beats with a regular rhythm.~F"], ["Feeling dizzy or lightheaded can happen; if you feel faint and have bleeding or tummy pain, call your midwife or doctor.~S", "Heartburn can happen, as digestion slows down.~S"], "Is a dating scan planned, and when?"],
  [10, 3.1, ["The umbilical cord can be clearly seen.~F", "The major organs have begun to form.~F"], ["Tiredness is common in the first few months.~S", "Needing to pass urine more often is common early on.~F"], "What screening tests are available to me, and are they optional?"],
  [11, 4.1, ["By about week 12, the nerves and muscles begin to work together.~F", "By about week 12, the eyelids close; they stay closed until about week 28.~F"], ["Nosebleeds and a stuffy nose are common in pregnancy.~S", "Constipation is common in pregnancy.~S"], "How much activity and exercise is right for me now?"],
  [12, 5.4, ["The fingers can curl into a fist.~F", "The eyelids close; they stay closed until about week 28.~F"], ["Heartburn can happen, as digestion slows down.~S", "Cravings, or going off certain foods, are common early on.~F"], "What did my first scan and blood tests show?"],
  [13, 7.4, ["The nerves and muscles have begun to work together.~F", "Growth of the head has slowed, and the body is much longer.~F"], ["Nausea and tiredness often ease in the second trimester.~F", "Aches in the back, belly, groin or thighs can appear.~F"], "Is there anything in my history that changes how often you want to see me?"],
  [14, 8.7, ["By about week 16, muscle and bone are forming a more complete skeleton.~F", "The eyelids stay closed until about week 28.~F"], ["Nosebleeds can happen in pregnancy.~S", "Gums may swell and bleed more easily.~H"], "Which vaccines do you recommend in pregnancy, and when?"],
  [15, 10.1, ["Muscle and bone keep developing.~F", "By about week 16, the mouth makes sucking motions.~F"], ["Heartburn can happen, as digestion slows down.~S", "Constipation is common in pregnancy.~S"], "Should I see a dentist during pregnancy?"],
  [16, 11.6, ["The skin is forming and is nearly see-through.~F", "The mouth makes sucking motions.~F"], ["Back pain and other aches are common in the second trimester.~F", "Stretch marks can appear on the belly, breasts, thighs or bottom.~F"], "When should I expect to feel movement, given my history?"],
  [17, 13, ["Muscle and bone keep forming a more complete skeleton.~F", "The first stool, called meconium, is developing in the gut.~F"], ["Mild swelling of the ankles, hands or face can happen; if it is sudden or extreme, call your midwife or doctor.~F", "Veins in the legs can become larger (varicose veins).~S"], "What sleeping positions do you suggest as I get bigger?"],
  [18, 14.2, ["The skin is almost transparent.~F", "By about week 20, the eyebrows, eyelashes and nails have formed.~F"], ["Heartburn can happen, as digestion slows down.~S", "Some people leak a little urine when they cough or sneeze.~S"], "When is my anatomy scan, and what does it look at?"],
  [19, 15.3, ["By about week 20, hearing and swallowing are possible.~F", "Movement becomes more active.~F"], ["A slight fluttering may be the first movement you feel.~F", "Back pain and other aches are common in the second trimester.~F"], "What can I do for back or pelvic pain?"],
  [20, 25.6, ["Hearing and swallowing are now possible.~F", "Fine, downy hair (lanugo) and a waxy coating (vernix) cover the skin.~F"], ["You may begin to feel movement around now, perhaps as a slight fluttering.~F", "Heartburn can happen, as digestion slows down.~S"], "Were all parts of the anatomy scan seen clearly, or is a repeat needed?"],
  [21, 26.7, ["Movement is more active.~F", "The eyebrows, eyelashes and nails have formed.~F"], ["Movement may be felt as a slight fluttering.~F", "Mild swelling of the ankles, hands or face can happen; if it is sudden or extreme, call your midwife or doctor.~F"], "How much swelling is expected, and what kind should I report?"],
  [22, 27.8, ["Fine, downy hair and a waxy coating protect the skin forming underneath.~F", "By about week 24, taste buds form on the tongue.~F"], ["Movement is usually felt before the second trimester ends.~F", "Constipation is common in pregnancy.~S"], "What should I know about the signs of early labour?"],
  [23, 28.9, ["By about week 24, the bone marrow begins to make blood cells.~F", "By about week 24, fingerprints and footprints have formed.~N"], ["Back pain and other aches are common in the second trimester.~F", "Some people leak a little urine when they cough or sneeze.~S"], "How do I tell practice tightenings from labour?"],
  [24, 30, ["Fat is being stored.~F", "The lungs are formed but do not work yet.~F"], ["Heartburn can happen, as digestion slows down.~S", "Swollen veins in the rectum (haemorrhoids) can appear in pregnancy.~S"], "When is my glucose screening, and how should I prepare?"],
  [25, 34.6, ["The bone marrow is making blood cells.~F", "There are regular times of sleeping and waking.~N"], ["Mild swelling of the ankles, hands or face can happen; if it is sudden or extreme, call your midwife or doctor.~F", "Nosebleeds and a stuffy nose are common in pregnancy.~S"], "Which heartburn remedies are safe for me?"],
  [26, 35.6, ["The hand and startle reflexes have developed.~F", "Real hair is growing on the head.~F"], ["Leg cramps can happen, usually at night.~S", "Constipation is common in pregnancy.~S"], "What does my blood pressure look like so far?"],
  [27, 36.6, ["By about week 28, the eyelids can open.~F", "There are regular times of sleeping and waking.~N"], ["Veins in the legs can become larger (varicose veins).~S", "Heartburn can happen, as digestion slows down.~S"], "Which vaccines are due in the third trimester?"],
  [28, 37.6, ["The eyelids can open from about now.~F", "Fat is being stored.~F"], ["From week 28, get to know the usual movement; if it slows down or stops, call your midwife or doctor straight away.~P", "Back pain and other aches are common in the second trimester.~F"], "What should I do, and whom do I call, if the movements change?"],
  [29, 38.6, ["By about week 32, the eyes sense changes in light.~F", "By about week 32, minerals such as iron and calcium begin to be stored.~F"], ["Heartburn is common in the third trimester.~F", "Trouble sleeping is common in the third trimester.~F"], "How often will my visits be from here?"],
  [30, 39.9, ["By about week 32, the eyes can open and close.~N", "By about week 32, practice breathing movements occur.~F"], ["Shortness of breath is common in the later weeks, as the baby takes up more room.~F", "Constipation is common in pregnancy.~S"], "Is my iron level where you want it?"],
  [31, 41.1, ["Weight gain is quick in these weeks.~F", "By about week 32, the bones are formed but still soft.~F"], ["If movement slows down or stops, call your midwife or doctor straight away.~P", "Some people leak a little urine when they cough or sneeze.~S"], "Would pelvic floor exercises help me, and how do I do them?"],
  [32, 42.4, ["The bones are formed but still soft.~F", "Practice breathing movements occur, but the lungs are not fully formed.~F"], ["Swelling may be more noticeable as birth gets closer; if it is sudden, call your midwife or doctor.~S", "Tiredness often returns in the third trimester.~S"], "What are my options for where and how to give birth?"],
  [33, 43.7, ["The eyes sense changes in light.~F", "Weight gain is quick in these weeks.~F"], ["If movement slows down or stops, call your midwife or doctor straight away.~P", "Heartburn is common in the third trimester.~F"], "Which kinds of swelling or headache should I report straight away?"],
  [34, 45, ["Iron and calcium are being stored.~F", "The fine, downy hair begins to fall off.~F"], ["Back pain can carry on into the third trimester.~F", "Swollen veins in the rectum (haemorrhoids) can appear in pregnancy.~S"], "What pain relief choices will I have in labour?"],
  [35, 46.2, ["By about week 36, body fat has increased.~F", "The fine, downy hair has begun to fall off.~F"], ["Shortness of breath is common in the later weeks, as the baby takes up more room.~F", "Tiredness often returns in the third trimester.~S"], "When should I come in or call once contractions start?"],
  [36, 47.4, ["Body fat is increasing.~F", "The waxy coating on the skin gets thicker.~F"], ["Needing to pass urine even more often is common in the later weeks.~F", "If movement slows down or stops, call your midwife or doctor straight away.~P"], "Which way is the baby lying, and does it matter yet?"],
  [37, 48.6, ["Weeks 37 and 38 are called early term.~N", "The baby may turn head down as the due date gets closer.~F"], ["Heartburn is common in the third trimester.~F", "If movement slows down or stops, call your midwife or doctor straight away.~P"], "What are the signs that my waters have broken?"],
  [38, 49.8, ["The lungs, brain and liver are still finishing their development.~N", "Full term begins at 39 weeks.~F"], ["Tiredness often returns in the third trimester.~S", "Needing to pass urine even more often is common in the later weeks.~F"], "What happens if I go past my due date?"],
  [39, 50.7, ["From 39 weeks a pregnancy is called full term.~F", "The organs are ready to work on their own.~F"], ["Swelling may be more noticeable as birth gets closer; if it is sudden, call your midwife or doctor.~S", "If movement slows down or stops, call your midwife or doctor straight away.~P"], "Who should I call, at any hour, when I think labour has started?"],
  [40, 51.2, ["Pregnancy lasts about 40 weeks, counted from the first day of the last period.~F", "Most babies are head down for birth.~F"], ["If movement slows down or stops, call your midwife or doctor straight away.~P", "Tiredness often returns in the third trimester.~S"], "What is the plan if labour has not started in the next week?"],
  [41, 51.2, ["Week 41 is called late term, and 42 weeks or more is called post term.~N", "Starting labour (induction) is often considered when a pregnancy goes past its due date.~L"], ["If movement slows down or stops, call your midwife or doctor straight away.~P", "Tiredness often returns in the third trimester.~S"], "What monitoring do you suggest now, and when would you offer induction?"],
];

const split = (lines) => { const text = [], src = []; for (const l of lines) { const i = l.lastIndexOf("~"); text.push(l.slice(0, i)); src.push(l.slice(i + 1)); } return [Object.freeze(text), Object.freeze(src)]; };
const entry = (week, art, devL, noticeL, ask, early = false) => {
  const [dev, devSrc] = split(devL), [notice, noticeSrc] = split(noticeL);
  const z = SIZES[week] || null, wt = WEIGHTS[week] || null;
  const efw = EFW[week] && !EFW_NOTE_WEEKS.includes(week) && !wt ? Object.freeze(EFW[week].slice()) : null;
  return Object.freeze({ week, early, art: z ? z[0] : art, len: z ? z[0] : 0, measure: z ? z[1] : "", like: z ? z[2] : "", likeCm: z ? z[3] : 0, wt: wt ? Object.freeze(wt) : null, efw, dev, devSrc, notice, noticeSrc, ask, sources: Object.freeze([...new Set([...devSrc, ...noticeSrc])]) });
};

export const EARLY = entry(0, 0.05,
  ["Pregnancy is counted from the first day of the last period, so the count starts before conception.~F", "Once an egg is fertilised, it travels through the fallopian tube to the uterus.~N"],
  ["A period that has stopped is a clear sign of pregnancy.~F"],
  "Is there anything I should start or stop now that I am pregnant?", true);

export const WEEKS = Object.freeze(ROWS.map(([week, art, dev, notice, ask]) => entry(week, art, dev, notice, ask)));

/** The entry for a whole week: weeks 0 to 3 share EARLY, 41 and 42 share week 41. null for anything else. */
export function weekEntry(week) {
  if (!Number.isInteger(week) || week < 0 || week > 42) return null;
  if (week < WEEK_MIN) return EARLY;
  return WEEKS[Math.min(week, WEEK_MAX) - WEEK_MIN];
}

const inch = (cm) => { const i = cm / 2.54; return i < 0.1 ? i.toFixed(2) : i.toFixed(1).replace(/\.0$/, ""); };
const lb = (kg) => (kg * 2.2046).toFixed(1).replace(/\.0$/, "");
/** "about 27.8 cm (10.9 in), head to heel", "about 6 mm (0.2 in)"; "" on a week with no published length. */
export function lengthLabel(e) {
  if (!e || !e.len) return "";
  const fig = e.len < 1 ? `${Math.round(e.len * 10)} mm` : `${e.len} cm`;
  return `about ${fig} (${inch(e.len)} in)${e.measure ? `, ${WEEK_COPY.measure[e.measure]}` : ""}`;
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
/** "about 3 to 4 kg (6.6 to 8.8 lb)" on the one week with a published weight; "" otherwise. */
export function weightLabel(e) {
  return e && e.wt ? `about ${e.wt[0]} to ${e.wt[1]} kg (${lb(e.wt[0])} to ${lb(e.wt[1])} lb)` : "";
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
    The form grows week on week with the typical length the card shows (`art`; week 41 carries week 40's on). */
export function weekArt(week) {
  const w = Math.max(0, Math.min(42, Number.isInteger(week) ? week : 0));
  const e = weekEntry(w);
  const len = e && e.art ? e.art : 0.05;
  return { progress: Math.min(1, w / 40), scale: Math.max(0.12, Math.min(1, Math.sqrt(len / 52))), lean: ((w * 37) % 40) - 20 };
}

export const WEEK_COPY = Object.freeze({
  heading: "Week by week",
  weekOf: (w) => (w < WEEK_MIN ? "Weeks 0 to 3" : w >= 41 ? "Week 41 and after" : `Week ${w}`),
  now: "This week",
  past: "Earlier",
  ahead: "Ahead",
  yours: (range) => `For you: ${range}`,
  size: "Typical length",
  weight: "Typical weight",
  measure: Object.freeze({ crl: "head to bottom", ch: "head to heel" }),
  like: (thing) => `About as long as ${thing}.`,
  efwEst: "An estimate worked out from ultrasound measurements, not a weight on a scale.",
  efwCare: "How growth is going is for your care team to read, from their own measurements over time.",
  efwCredit: "Weight: WHO Fetal Growth Charts, Kiserud and others, PLOS Medicine 2017, CC BY 4.0.",
  efwAbout: "The weight shown on weeks 14 to 34 and 38 to 40 is the middle estimated fetal weight for that week, with the range most fall in, from Table 11 of: Kiserud T, Piaggio G, Carroli G, Widmer M, Carvalho J, Neerup Jensen L, et al. (2017) The World Health Organization Fetal Growth Charts: A Multinational Longitudinal Study of Ultrasound Biometric Measurements and Estimated Fetal Weight. PLoS Med 14(1): e1002220. It is an open access article under the Creative Commons Attribution License (CC BY 4.0). Solia Health added the ounces and pounds and wrote the wording; the authors and the World Health Organization have not reviewed or endorsed this app. The study followed pregnancies in ten countries, so the figures are international, not from any one country.",
  efwOpen: "Open the WHO Fetal Growth Charts article on doi.org",
  efwArticle: "The WHO Fetal Growth Charts article",
  efwLicenceOpen: "Open the Creative Commons Attribution 4.0 licence on creativecommons.org",
  efwLicence: "Creative Commons Attribution 4.0",
  typicalBoth: "Typical figures for this week, not a measurement of your pregnancy. Babies vary, and your care team's measurements are the ones that count.",
  typical: "A typical figure for this week, not a measurement of your pregnancy. Babies vary, and your care team's measurements are the ones that count.",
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
  sizeCredit: "Contains public sector information licensed under the Open Government Licence v3.0.",
  sizeLicence: "Open Government Licence v3.0",
  opensLicence: "Open the Open Government Licence v3.0 on nationalarchives.gov.uk",
  checked: "The week notes and the lines under \u201cMore about\u201d are Solia Health\u2019s own wording, checked on 28 December 2026 against \u201cStages of pregnancy\u201d and these U.S. government pages:",
  opens: (s) => `Open \u201c${s.title}\u201d on ${s.site}`,
  aboutText: "The length shown is a typical published figure for that week, used under the Open Government Licence v3.0 and put into Solia Health's own words; the comparison beside it is Solia Health's own. Up to week 19 length is given head to bottom, and from week 20 head to heel, which is why the figure jumps at week 20. The lines about symptoms describe what is common in that part of pregnancy, not what will happen in a given week. Nothing on this card is worked out from anything you logged, and nothing is sent anywhere.",
});
