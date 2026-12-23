/* Pregnancy week by week (lib/pregWeeks.js): every week has an entry, every line names the MedlinePlus page
   it was checked against, a length shows on weeks 4 to 40 (the published typical figures) and one weight on week 41, the wording never states a fact about her own baby or gives
   diet advice, and the dates for a week come from her due date. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { WEEKS, EARLY, WEEK_MIN, WEEK_MAX, WEEK_COPY, weekEntry, weekDates, offeredAround, weekWhen, weekArt, lengthLabel, weightLabel, SOURCES, OGL_URL } from "./pregWeeks.js";
import { pregProgress } from "./pregnancy.js";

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

test("every developing and may-notice line names the MedlinePlus page it was checked against", () => {
  for (const e of [...WEEKS, EARLY]) {
    for (const k of [...e.devSrc, ...e.noticeSrc]) assert.ok(SOURCES[k], `week ${e.week}: source ${k}`);
    assert.ok(e.sources.length >= 1 && e.sources.every((k) => /^https:\/\/medlineplus\.gov\/ency\//.test(SOURCES[k].url)), `week ${e.week}`);
    assert.ok(e.devSrc.every((k) => k === "F" || (e.week === 41 && k === "C")), `week ${e.week}: development lines come from the Fetal development article`);
  }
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
  assert.deepEqual(WEEKS.filter((e) => e.wt).map((e) => e.week), [41]);
  // no figure inside the lines themselves: the week note already gives MedlinePlus's one weight (weeks 35 to 37)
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
  for (const k of Object.keys(SOURCES)) assert.ok(reg.includes(SOURCES[k].url), k);
  for (const k of ["typical", "noticeFoot", "offeredFoot", "aboutText", "credit", "checked", "sizeCredit"]) assert.ok(reg.includes(WEEK_COPY[k]), k);
});
