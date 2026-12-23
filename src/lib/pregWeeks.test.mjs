/* Pregnancy week by week (lib/pregWeeks.js): every week has an entry, the typical figures only ever grow, the size
   comparisons are honest about length and are not food, the wording never states a fact about her own baby or gives
   diet advice, and the dates for a week come from her due date. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { WEEKS, EARLY, WEEK_MIN, WEEK_MAX, WEEK_COPY, weekEntry, weekDates, offeredAround, weekWhen, weekArt, lengthLabel, weightLabel } from "./pregWeeks.js";
import { pregProgress } from "./pregnancy.js";

test("one entry for every week from 4 to 41, in order, with all its parts", () => {
  assert.equal(WEEKS.length, WEEK_MAX - WEEK_MIN + 1);
  WEEKS.forEach((e, i) => {
    assert.equal(e.week, WEEK_MIN + i);
    assert.ok(e.len > 0 && e.like && e.likeCm > 0, `week ${e.week} size`);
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

test("typical length and weight never go down from one week to the next", () => {
  for (let i = 1; i < WEEKS.length; i++) {
    assert.ok(WEEKS[i].len >= WEEKS[i - 1].len, `length week ${WEEKS[i].week}`);
    assert.ok(WEEKS[i].wt >= WEEKS[i - 1].wt, `weight week ${WEEKS[i].week}`);
  }
  assert.ok(WEEKS.at(-1).len < 56 && WEEKS.at(-1).wt < 4000);
});

test("each comparison object is within 15% of the stated length (2 mm for the first weeks), and none is food or a flower", () => {
  const food = /\b(seed|grain of rice|lentil|bean|pea|berry|blueberr|grape|olive|fig|lime|lemon|plum|peach|apple|avocado|pear|pepper|mango|banana|carrot|papaya|grapefruit|corn|cauliflower|lettuce|cabbage|coconut|pineapple|melon|squash|leek|pumpkin|watermelon|tulip|rose|flower|petal|fruit)\b/i;
  for (const e of WEEKS) {
    const off = Math.abs(e.likeCm - e.len);
    assert.ok(e.len < 1 ? off <= 0.2 : off / e.len <= 0.15, `week ${e.week}: ${e.like} (${e.likeCm} cm) against ${e.len} cm`);
    assert.ok(!food.test(e.like), `week ${e.week}: ${e.like}`);
  }
});

test("wording: nothing stated as a fact about her baby, no diet advice, no diagnosis, no instruction to have a test", () => {
  const banned = [/\byour baby (is|has|weighs|measures|can|will)\b/i, /\byou should\b/i, /\byou must\b/i, /\b(eat|avoid eating|diet|calorie|kcal)\b/i, /\bdiagnos/i, /\bnormal for you\b/i, /\bis healthy\b/i, /\bguarantee/i, /[\u2014]/];
  const all = [...WEEKS, EARLY].flatMap((e) => [...e.dev, ...e.notice, e.ask, e.like]).concat(Object.values(WEEK_COPY).filter((v) => typeof v === "string"));
  for (const s of all) for (const re of banned) assert.ok(!re.test(s), `${re}: ${s}`);
  assert.match(WEEK_COPY.typical, /not a measurement of your pregnancy/);
});

test("labels: millimetres for the first weeks, centimetres and inches after, how it is measured, grams then kilograms", () => {
  assert.equal(lengthLabel(weekEntry(4)), "about 1 mm");
  assert.equal(lengthLabel(weekEntry(12)), "about 5.4 cm (2.1 in), head to bottom");
  assert.equal(lengthLabel(weekEntry(24)), "about 30 cm (11.8 in), head to heel");
  assert.equal(lengthLabel(EARLY), "");
  assert.equal(weightLabel(weekEntry(5)), "");
  assert.equal(weightLabel(weekEntry(24)), "about 600 g (1 lb 5 oz)");
  assert.equal(weightLabel(weekEntry(28)), "about 1 kg (2 lb 3 oz)");
  assert.equal(weightLabel(weekEntry(40)), "about 3.5 kg (7 lb 10 oz)");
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
  for (const e of WEEKS) assert.ok(reg.includes(`| ${e.week} | ${lengthLabel(e)} |`) && reg.includes(e.like), `week ${e.week} size`);
  for (const k of ["typical", "noticeFoot", "offeredFoot", "aboutText"]) assert.ok(reg.includes(WEEK_COPY[k]), k);
});
