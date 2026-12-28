/* Pregnancy week by week (lib/pregWeeks.js): every week has an entry, every line names the U.S. government page
   it was checked against, a length shows on weeks 4 to 40 (the published typical figures) and one weight on week 41, the wording never states a fact about her own baby or gives
   diet advice, and the dates for a week come from her due date. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { WEEKS, EARLY, WEEK_MIN, WEEK_MAX, WEEK_COPY, weekEntry, weekDates, offeredAround, weekWhen, weekArt, lengthLabel, weightLabel, efwLabel, efwRange, creditLine, imperial, EFW, EFW_NOTE_WEEKS, EFW_SOURCE, SOURCES, OGL_URL } from "./pregWeeks.js";
import { pregProgress, weekNote } from "./pregnancy.js";

test("one entry for every week from 4 to 41, in order, with all its parts", () => {
  assert.equal(WEEKS.length, WEEK_MAX - WEEK_MIN + 1);
  WEEKS.forEach((e, i) => {
    assert.equal(e.week, WEEK_MIN + i);
    assert.ok(e.art > 0, `week ${e.week} drawing scale`);
    assert.equal(e.dev.length, e.devSrc.length); assert.equal(e.notice.length, e.noticeSrc.length);
    assert.ok(e.dev.length >= 2 && e.dev.length <= 3, `week ${e.week} dev`);
    assert.ok(e.notice.length >= 1 && e.notice.length <= 2, `week ${e.week} notice`);
    assert.ok(e.ask.endsWith("?"), `week ${e.week} ask is a question`);
  });
});

test("weekEntry: 0 to 3 share the early entry, 41 and 42 share week 41, anything else is null", () => {
  for (const w of [0, 1, 2, 3]) assert.equal(weekEntry(w), EARLY);
  assert.equal(weekEntry(4).week, 4);
  assert.equal(weekEntry(22).week, 22);
  assert.equal(weekEntry(42), weekEntry(41));
  for (const w of [-1, 43, 2.5, null, "22"]) assert.equal(weekEntry(w), null);
});

test("every developing and may-notice line names the Office on Women's Health or NICHD page it was checked against, never an encyclopedia page", () => {
  for (const e of [...WEEKS, EARLY]) {
    for (const k of [...e.devSrc, ...e.noticeSrc]) assert.ok(SOURCES[k], `week ${e.week}: source ${k}`);
    assert.ok(e.devSrc.every((k) => k === "F" || k === "N" || (e.week === 41 && k === "L")), `week ${e.week}: development lines come from the two pages on how a pregnancy develops`);
    // the credit is true for the week: the Office on Women's Health on every week, NICHD named exactly where its page is used
    assert.ok(e.sources.some((k) => SOURCES[k].site === "womenshealth.gov"), `week ${e.week}`);
    assert.equal(/National Institute of Child Health/.test(creditLine(e)), e.sources.includes("N"), `week ${e.week}`);
    assert.match(creditLine(e), /^Sources?: Office on Women's Health/);
  }
  for (const [k, s] of Object.entries(SOURCES)) {
    assert.match(s.url, k === "N" ? /^https:\/\/www\.nichd\.nih\.gov\/health\/topics\// : /^https:\/\/womenshealth\.gov\/pregnancy\//, k);
    assert.ok(new URL(s.url).hostname.endsWith(s.site), k);
  }
  for (const v of Object.values(WEEK_COPY)) if (typeof v === "string") assert.ok(!/encyclopedia|medlineplus/i.test(v), v);
});

test("sizes: a published length on weeks 4 to 40, never falling; each comparison within 15% and not food or a flower; one weight, on week 41", () => {
  const food = /\b(seed|grain of rice|lentil|bean|pea|berry|raspberr|strawberr|blueberr|grape|olive|fig|lime|lemon|plum|peach|apricot|kiwi|apple|avocado|pear|pepper|mango|banana|carrot|papaya|grapefruit|corn|cauliflower|lettuce|cabbage|coconut|pineapple|melon|squash|leek|pumpkin|watermelon|tulip|rose|flower|petal|fruit)\b/i;
  const sized = WEEKS.filter((e) => e.len);
  assert.deepEqual(sized.map((e) => e.week), Array.from({ length: 37 }, (_, i) => i + 4));
  for (const e of sized) {
    assert.ok(Math.abs(e.likeCm - e.len) / e.len <= 0.15, `week ${e.week}: ${e.like} (${e.likeCm} cm) against ${e.len} cm`);
    assert.ok(!food.test(e.like), `week ${e.week}: ${e.like}`);
    assert.equal(e.measure, e.week < 7 ? "" : e.week < 20 ? "crl" : "ch", `week ${e.week} measure`);
    assert.equal(e.art, e.len);
  }
  for (let i = 1; i < sized.length; i++) assert.ok(sized[i].len >= sized[i - 1].len, `length week ${sized[i].week}`);
  // the figures as published (a sample across the range, and the jump where the measure changes)
  assert.deepEqual([4, 12, 16, 19, 20, 24, 40].map((w) => weekEntry(w).len), [0.2, 5.4, 11.6, 15.3, 25.6, 30, 51.2]);
  for (const e of [weekEntry(41), EARLY]) { assert.equal(lengthLabel(e), ""); assert.equal(e.like, ""); }
  assert.deepEqual(WEEKS.filter((e) => e.wt).map((e) => e.week), [41]); // the guide's one weight; the chart's are in the weight tests below
  // no figure inside the lines themselves: the week note already gives one weight (weeks 35 to 37)
  for (const e of WEEKS) assert.ok(![...e.dev, ...e.notice].some((x) => /\b\d[\d.,]*\s?(g|kg|kilograms?|grams?|pounds?|lb|oz|cm|mm|in(ches)?)\b/i.test(x)), `week ${e.week} states no figure`);
  for (let i = 1; i < WEEKS.length; i++) assert.ok(WEEKS[i].art >= WEEKS[i - 1].art, `drawing scale week ${WEEKS[i].week}`);
});

test("the size credit is the Open Government Licence attribution and names no health service as the source", () => {
  assert.equal(WEEK_COPY.sizeCredit, "Contains public sector information licensed under the Open Government Licence v3.0.");
  assert.match(OGL_URL, /^https:\/\/www\.nationalarchives\.gov\.uk\/doc\/open-government-licence\/version\/3\/$/);
  for (const v of Object.values(WEEK_COPY)) if (typeof v === "string") assert.ok(!/\bNHS\b|nhs\.uk/i.test(v), v);
});

test("wording: nothing stated as a fact about her baby, no diet advice, no diagnosis, no instruction to have a test", () => {
  const banned = [/\byour baby (is|has|weighs|measures|can|will)\b/i, /\byou should\b/i, /\byou must\b/i, /\b(eat|avoid eating|diet|calorie|kcal)\b/i, /\bdiagnos/i, /\bnormal for you\b/i, /\bis healthy\b/i, /\bguarantee/i, /[\u2014]/];
  const all = [...WEEKS, EARLY].flatMap((e) => [...e.dev, ...e.notice, e.ask, e.like].filter(Boolean)).concat(Object.values(WEEK_COPY).filter((v) => typeof v === "string"));
  for (const s of all) for (const re of banned) assert.ok(!re.test(s), `${re}: ${s}`);
  assert.match(WEEK_COPY.typical, /not a measurement of your pregnancy/);
});

test("labels: millimetres under 1 cm, the measure from week 7, inches beside, and the one weight", () => {
  assert.equal(lengthLabel(weekEntry(4)), "about 2 mm (0.08 in)");
  assert.equal(lengthLabel(weekEntry(6)), "about 6 mm (0.2 in)");
  assert.equal(lengthLabel(weekEntry(7)), "about 1 cm (0.4 in), head to bottom");
  assert.equal(lengthLabel(weekEntry(16)), "about 11.6 cm (4.6 in), head to bottom");
  assert.equal(lengthLabel(weekEntry(22)), "about 27.8 cm (10.9 in), head to heel");
  assert.equal(lengthLabel(weekEntry(40)), "about 51.2 cm (20.2 in), head to heel");
  assert.equal(lengthLabel(EARLY), "");
  assert.equal(weightLabel(weekEntry(41)), "about 3 to 4 kg (6.6 to 8.8 lb)");
  assert.equal(weightLabel(weekEntry(42)), weightLabel(weekEntry(41)));
  assert.equal(weightLabel(weekEntry(36)), "");
});

test("weekDates: the seven days a week falls on, from the due date, agreeing with pregProgress", () => {
  const due = "2027-04-25";
  const d = weekDates(22, due);
  assert.deepEqual(d, { from: "2026-12-20", to: "2026-12-26" });
  assert.equal(pregProgress(due, d.from).week, 22);
  assert.equal(pregProgress(due, d.from).day, 0);
  assert.equal(pregProgress(due, d.to).week, 22);
  assert.equal(pregProgress(due, d.to).day, 6);
  assert.equal(weekDates(40, due).from, due);
  for (const bad of ["", "2027-02-30", "nope", null]) assert.equal(weekDates(22, bad), null);
  assert.equal(weekDates(43, due), null);
});

test("offeredAround reads the care roadmap: the anatomy scan in week 20, nothing after-birth, no daily habit", () => {
  const ids = (w) => offeredAround(w).map((o) => o.id);
  assert.ok(ids(20).includes("anatomy-scan"));
  assert.ok(ids(26).includes("glucose-screen"));
  assert.ok(ids(36).includes("gbs"));
  assert.ok(!ids(30).includes("kick-awareness"));
  assert.ok(!ids(5).includes("folate-vaccines"));
  assert.deepEqual(ids(42).filter((i) => i.startsWith("postpartum")), []);
  assert.match(offeredAround(20).find((o) => o.id === "anatomy-scan").text, /Anatomy scan \(weeks 18–22\)/);
});

test("weekWhen and the drawing's numbers", () => {
  assert.equal(weekWhen(22, 22), "now");
  assert.equal(weekWhen(10, 22), "past");
  assert.equal(weekWhen(30, 22), "ahead");
  let last = 0;
  for (let w = 0; w <= 42; w++) { const a = weekArt(w); assert.ok(a.scale >= last && a.scale <= 1 && a.progress >= 0 && a.progress <= 1, `week ${w}`); last = a.scale; }
  assert.equal(weekArt(40).progress, 1);
});

test("every line a clinician should check is in docs/CLINICIAN-REVIEW.md", async () => {
  const fs = await import("node:fs");
  const reg = fs.readFileSync(new URL("../../docs/CLINICIAN-REVIEW.md", import.meta.url), "utf8").replace(/\\\|/g, "|");
  for (const e of [...WEEKS, EARLY]) for (const s of [...e.dev, ...e.notice, e.ask]) assert.ok(reg.includes(s), `week ${e.week}: ${s}`);
  for (const e of WEEKS) if (e.len) assert.ok(reg.includes(lengthLabel(e)) && reg.includes(e.like) && reg.includes(`/${e.week}-weeks/`), `week ${e.week} size`);
  assert.ok(reg.includes(weightLabel(weekEntry(41))) && reg.includes("/41-weeks/"));
  for (const e of WEEKS) if (e.efw) assert.ok(reg.includes(efwLabel(e)) && reg.includes(efwRange(e)), `week ${e.week} weight`);
  for (const k of ["efwEst", "efwCare", "efwCredit", "efwAbout", "typicalBoth"]) assert.ok(reg.includes(WEEK_COPY[k]), k);
  assert.ok(reg.includes(EFW_SOURCE.url) && reg.includes("Checked against UpToDate (clinician)") && reg.includes("PMC4584427"));
  for (const k of Object.keys(SOURCES)) assert.ok(reg.includes(SOURCES[k].url), k);
  for (const k of ["typical", "noticeFoot", "offeredFoot", "aboutText", "credit", "creditBoth", "checked", "sizeCredit"]) assert.ok(reg.includes(WEEK_COPY[k]), k);
});

test("typical weight: the WHO chart's weeks 14 to 40 as printed, never falling, one weight per card, none where the week note states one", () => {
  assert.deepEqual(Object.keys(EFW).map(Number), Array.from({ length: 27 }, (_, i) => i + 14));
  // a sample of Table 11 as printed: [10th, 50th, 90th] grams
  assert.deepEqual([EFW[14], EFW[22], EFW[30], EFW[40]], [[78, 90, 104], [412, 476, 548], [1313, 1523, 1753], [3084, 3617, 4135]]);
  for (let w = 14; w <= 40; w++) { const [a, b, c] = EFW[w]; assert.ok(a < b && b < c, `week ${w} order`); if (w > 14) for (const i of [0, 1, 2]) assert.ok(EFW[w][i] >= EFW[w - 1][i], `week ${w} never falls`); }
  const shown = WEEKS.filter((e) => e.efw).map((e) => e.week);
  assert.deepEqual(shown, [...Array.from({ length: 21 }, (_, i) => i + 14), 38, 39, 40]);
  for (const e of [...WEEKS, EARLY]) assert.ok(!(e.efw && e.wt), `week ${e.week}: one weight`);
  for (const w of EFW_NOTE_WEEKS) { assert.equal(weekEntry(w).efw, null); assert.equal(efwLabel(weekEntry(w)), ""); assert.match(weekNote(w).text, /2\.7 to 2\.9 kilograms/); }
  for (const w of [4, 13, 41, 42]) assert.equal(efwLabel(weekEntry(w)), "");
  assert.equal(efwLabel(weekEntry(22)), "about 476 g (1 lb 1 oz)");
  assert.equal(efwRange(weekEntry(22)), "Most are between 412 g and 548 g (15 oz and 1 lb 3 oz).");
  assert.equal(efwLabel(weekEntry(14)), "about 90 g (3.2 oz)");
  assert.equal(efwLabel(weekEntry(40)), "about 3,617 g (8 lb)");
  assert.equal(efwRange(EARLY), "");
  assert.deepEqual([imperial(28.35), imperial(453.6), imperial(907), imperial(3175)], ["1 oz", "1 lb", "2 lb", "7 lb"]);
});

test("typical weight: credited under CC BY wherever it shows, an estimate in plain words, no percentile talk and no race or ethnicity", () => {
  assert.match(WEEK_COPY.efwCredit, /WHO Fetal Growth Charts/); assert.match(WEEK_COPY.efwCredit, /Kiserud/); assert.match(WEEK_COPY.efwCredit, /PLOS Medicine 2017/); assert.match(WEEK_COPY.efwCredit, /CC BY 4\.0/);
  for (const part of ["Kiserud T, Piaggio G, Carroli G", "The World Health Organization Fetal Growth Charts: A Multinational Longitudinal Study of Ultrasound Biometric Measurements and Estimated Fetal Weight", "PLoS Med 14(1): e1002220", "Creative Commons Attribution License (CC BY 4.0)", "added the ounces and pounds", "not reviewed or endorsed"]) assert.ok(WEEK_COPY.efwAbout.includes(part), part);
  assert.equal(EFW_SOURCE.url, "https://doi.org/10.1371/journal.pmed.1002220");
  assert.equal(EFW_SOURCE.licenceUrl, "https://creativecommons.org/licenses/by/4.0/");
  assert.match(WEEK_COPY.efwEst, /estimate worked out from ultrasound/);
  assert.match(WEEK_COPY.efwCare, /your care team/);
  assert.match(WEEK_COPY.typicalBoth, /not a measurement of your pregnancy/);
  const strings = Object.values(WEEK_COPY).filter((v) => typeof v === "string").concat(WEEKS.flatMap((e) => [efwLabel(e), efwRange(e)]));
  for (const s of strings) {
    assert.ok(!/percentile|centile|small for|large for|growth restrict|underweight|overweight|too (small|big|large)/i.test(s), s);
    assert.ok(!/\b(race|racial|ethnic\w*|white|black|hispanic|latin[oax]|asian|pacific islander|caucasian)\b/i.test(s), s);
    assert.ok(!/uptodate|jama\b/i.test(s), s);
  }
  // the card's source file shows the credit with the weight, never one without the other
  return import("node:fs").then((fs) => {
    const card = fs.readFileSync(new URL("../components/PregWeekCard.jsx", import.meta.url), "utf8");
    assert.match(card, /\{efw && <p className="rfoot pwcredit">\{W\.efwCredit\}<\/p>\}/);
    assert.match(card, /\{efw && \(\s*<>\s*<p>\{W\.efwAbout\}<\/p>/);
  });
});
