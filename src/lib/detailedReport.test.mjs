/* Unit tests for lib/detailedReport.js (the Pro detailed report, 2026-12-03): the period, every section of the model,
   the empty-log and no-cycle cases, each life stage, the module gates, the questions, the write-up tick, the wording
   rules, and the file itself (deterministic bytes, WinAnsi only, no network or storage in the code that makes it).
   Run with `npm run test:unit`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  detailedModel, detailedPdf, detailedTexts, periodRange, monthsIn, starterQuestions, periodLabel,
  PERIODS, DEFAULT_PERIOD, DETAILED_TITLE, VALUES_LINE, NO_CYCLES_HERE, CYCLE_DAY_NOTE, MEDS_NOTE, DEVICE_NOTE, GLUCOSE_NOTE, PCOS_LAB_NOTE, POTS_NOTE,
  QUESTIONS_HEAD, Q_FOLLOW_UP, STARTERS_MAX, SYM_ROWS, detailedFooter, QUESTIONS_MAX, PATTERNS_HEAD, Q_HRT, ASK_RULES,
} from "./detailedReport.js";
import { PdfDoc } from "./pdf.js";
import { addDays } from "./engine.js";
import { pdfLossy } from "./potsReport.js";
import { SUMMARY_MADE, AI_HEAD, NO_QUESTIONS, summaryModel } from "./clinicianSummary.js";
import { FERT_BANNED, contraOk } from "./fertility.js";
import { MODULE_FRAMING } from "./modules.js";
import { freshEmpty } from "./pots.js";
import { FREE_PLAN, PRO_PLAN, can } from "./plan.js";
import { filesSentence } from "./disclosures.js";
import { SOFT_RAMP, PALETTES } from "./constants.js";

const SRC = dirname(fileURLToPath(import.meta.url));
const TODAY = "2026-12-03";
const latin1 = (bytes) => Buffer.from(bytes).toString("latin1");
const pageCount = (s) => (s.match(/\/Type \/Page\b/g) || []).length;
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");

/* A perimenopause log: 150 days back, every third day skipped before day 100, period starts 5, 33, 64, 104 and 140
   days ago (cycles of 28, 31, 40 and 36 days, the newest still running), hot flashes most days, cramps on period days. */
function fixture() {
  const starts = [5, 33, 64, 104, 140].map((k) => addDays(TODAY, -k));
  const pd = new Set(starts.flatMap((s) => [0, 1, 2, 3].map((k) => addDays(s, k))));
  const days = [];
  for (let i = 0; i < 150; i++) {
    const iso = addDays(TODAY, -i);
    if (!pd.has(iso) && i < 100 && i % 3 === 2) continue;
    const sym = { hf: i % 4 === 0 ? 3 : 1, fog: i % 2 ? 2 : 0, slp: i % 5 === 0 ? 2 : 0 };
    const e = { date: iso, sym, sleepQ: i % 5 === 0 ? "poor" : "good" };
    if (pd.has(iso)) { e.period = true; e.flow = "med"; e.sym.crm = 2; }
    if (i === 3) e.note = "NOTESENTINEL never in the file";
    days.push(e);
  }
  return days.sort((a, b) => a.date.localeCompare(b.date));
}
const bodyLog = () => Object.fromEntries(Array.from({ length: 80 }, (_, i) => [addDays(TODAY, -i), {
  sleepH: 6 + (i % 4) * 0.5,
  ...(i % 2 === 0 ? { move: [{ id: `m${i}`, type: "walk", min: 30 }] } : {}),
  ...(i % 10 === 0 ? { pcos: ["crash", "sug", "hls"] } : {}),
  ...(i % 4 === 0 ? { meals: [{ id: "lunch", meal: "lunch", kind: "balanced", energy: i % 8 === 0 ? "crashed" : "steady" }] } : {}),
  ...(i === 1 ? { weight: { v: 70, unit: "kg" } } : {}),
}]));
const moodLog = () => Object.fromEntries(Array.from({ length: 30 }, (_, i) => [addDays(TODAY, -i * 2), { mood: 1 + (i % 5) }]));
const MEDS = [{ id: 1, name: "Magnesium", kind: "supp", started: addDays(TODAY, -20) }, { id: "x2", name: "Estradiol patch", kind: "rx", started: addDays(TODAY, -200) }, { id: 3, name: "  ", kind: "rx", started: TODAY }];
const medLog = () => Object.fromEntries(Array.from({ length: 10 }, (_, i) => [addDays(TODAY, -i), { 1: i % 2 === 0, x2: true }]));
const LABS = [{ id: "a", kind: "fglu", value: 92, unit: "mg/dL", date: addDays(TODAY, -10) }, { id: "b", kind: "hba1c", value: 5.4, unit: "%", date: addDays(TODAY, -400) }];
const base = (over = {}) => detailedModel({ days: fixture(), stage: "peri", stageName: "Perimenopause", today: TODAY, months: 3, meds: MEDS, medLog: medLog(), bodyLog: bodyLog(), moodLog: moodLog(), labs: LABS, ...over });

const BANNED = /\b(you have|diagnosed with|confirm(s|ed)? ovulation|ovulation (is )?confirmed|safe days?|contracept\w*|abnormal|normal|disorder|should|you need|too (high|low|long|short|few|many)|improv\w*|worse\w*|better|healthy|unhealthy|target of|goal of|irregular)\b/i;
const checkWording = (m) => {
  for (const t of detailedTexts(m)) {
    assert.ok(contraOk(t), `contraception claim: ${t}`);
    assert.ok(!FERT_BANNED.test(t), `FERT_BANNED: ${t}`);
    assert.ok(!BANNED.test(t), `banned wording: ${t}`);
    for (const x of t.matchAll(/diagnosis/gi)) assert.match(t.slice(Math.max(0, x.index - 6), x.index + 9), /(not|no) (a )?diagnosis/i, `diagnosis outside 'not a diagnosis': ${t}`);
  }
};

test("the period: 1, 3, 6 or 12 calendar months ending today, 3 by default; month ends are clamped", () => {
  assert.deepEqual([...PERIODS], [1, 3, 6, 12]);
  assert.equal(DEFAULT_PERIOD, 3);
  assert.deepEqual(periodRange("2026-12-03", 3), { months: 3, from: "2026-09-04", to: "2026-12-03", n: 91 });
  assert.equal(periodRange("2026-12-03", 1).from, "2026-11-04");
  assert.equal(periodRange("2026-12-03", 6).from, "2026-06-04");
  assert.equal(periodRange("2026-12-03", 12).from, "2025-12-04");
  assert.equal(periodRange("2026-12-03", 12).n, 365);
  assert.equal(periodRange("2026-05-31", 3).from, "2026-03-01", "Feb 31 does not exist: Feb 28, then the next day");
  assert.equal(periodRange("2026-03-31", 1).from, "2026-03-01");
  assert.equal(periodRange("2026-01-15", 3).from, "2025-10-16", "across a new year");
  for (const bad of [0, 2, 24, "3", null, undefined]) assert.equal(periodRange(TODAY, bad).months, 3, String(bad));
  assert.equal(periodLabel(1), "Last month");
  assert.equal(periodLabel(6), "Last 6 months");
});

test("monthsIn: calendar months clipped to the period, the year on the first month and each January", () => {
  const m = monthsIn("2026-09-04", "2026-12-03");
  assert.deepEqual(m.map((x) => x.label), ["Sep '26", "Oct", "Nov", "Dec"]);
  assert.deepEqual(m.map((x) => x.days), [27, 31, 30, 3]);
  assert.deepEqual([m[0].from, m[0].to, m[3].from, m[3].to], ["2026-09-04", "2026-09-30", "2026-12-01", "2026-12-03"]);
  const y = monthsIn("2025-12-04", "2026-12-03");
  assert.equal(y.length, 13);
  assert.deepEqual(y.slice(0, 3).map((x) => x.label), ["Dec '25", "Jan '26", "Feb"]);
  assert.equal(y.reduce((a, x) => a + x.days, 0), 365);
});

test("cover: stage, period covered, days logged, days logged by month, what is in the file", () => {
  const m = base();
  assert.equal(m.header.title, DETAILED_TITLE);
  assert.equal(m.header.stage, "Perimenopause · PCOS module off");
  assert.equal(m.header.period, "Sep 4 – Dec 3, 2026 · last 3 months");
  const inWin = fixture().filter((e) => e.date >= "2026-09-04").length;
  assert.equal(m.logged, inWin);
  assert.equal(m.header.logged, `${inWin} days logged of 91`);
  assert.equal(m.header.made, SUMMARY_MADE);
  assert.deepEqual(m.cover.byMonth.rows.map((r) => r[0]), ["Sep '26", "Oct", "Nov", "Dec"]);
  assert.equal(m.cover.byMonth.rows.reduce((a, r) => a + Number(r[1]), 0), inWin);
  assert.deepEqual(m.cover.byMonth.rows.map((r) => r[2]), ["27", "31", "30", "3"]);
  assert.deepEqual(m.cover.contents, ["Cycles", "Symptoms", "Sleep, mood and movement", "Medicines and supplements", "Patterns worth discussing", QUESTIONS_HEAD]);
  assert.equal(m.cover.values, VALUES_LINE);
  assert.equal(m.files.pdf, "solia-health-detailed-2026-12-03.pdf");
  assert.equal(m.enough, true);
});

test("cycles: lengths, period lengths and variability, as a table and chart bars", () => {
  const m = base();
  const c = m.cycles;
  assert.equal(c.shown, true);
  // starts 64, 33 and 5 days ago fall in the 91 days: cycles of 31 and 28 days, then the running one
  assert.deepEqual(c.rows.map((r) => r.cells[1]), ["31 days", "28 days", "day 6 so far"]);
  assert.deepEqual(c.rows.map((r) => r.cells[2]), ["4", "4", "4"]);
  assert.equal(c.rows[2].cells[3], "Still running");
  assert.deepEqual(c.stats, { n: 2, min: 28, max: 31, avg: 30, spread: 3, long: 0 });
  assert.equal(c.lines[0], "2 complete cycles started in this period: shortest 28 days, longest 31 days, average 30 days (3-day spread).");
  assert.equal(c.lines[1], "Period days logged in each: 4 to 4, average 4.");
  assert.deepEqual(c.chart.map((b) => [b.value, b.inner, b.text]), [[31, 4, "31"], [28, 4, "28"]]);
  // six months: the 40-day cycle is marked, and a cycle she left out of predictions is still counted
  const six = base({ months: 6, cycleFlags: { [addDays(TODAY, -104)]: { exclude: true } } });
  assert.deepEqual(six.cycles.rows.map((r) => r.cells[1]), ["36 days", "40 days", "31 days", "28 days", "day 6 so far"]);
  assert.match(six.cycles.rows[1].cells[3], /Left out of predictions; Longer than 35 days/);
  assert.equal(six.cycles.stats.long, 2);
  assert.equal(six.cycles.stats.spread, 12);
  assert.ok(six.cycles.lines.includes("1 left out of predictions by her; every cycle is counted here."));
  assert.equal(six.cycles.longestGap, 40);
  // one complete cycle; none in the period; none at all
  const unset = new Set([0, 1, 2, 3].map((k) => addDays(TODAY, -64 + k)));
  const one = base({ days: fixture().map((e) => (unset.has(e.date) ? { ...e, period: false } : e)) });
  assert.deepEqual(one.cycles.lines, ["One complete cycle started in this period: 28 days, with 4 period days logged."]);
  assert.equal(one.cycles.chart.length, 1);
  const month = base({ months: 1 });
  assert.deepEqual(month.cycles.lines, ["No complete cycle started in this period."], "only the running cycle started in the last month");
  assert.deepEqual(month.cycles.chart, []);
  const noStart = base({ days: fixture().map((e) => ({ ...e, period: false })) });
  assert.deepEqual(noStart.cycles.lines, ["No period start logged in Solia Health."]);
  assert.deepEqual(noStart.cycles.rows, []);
  assert.equal(noStart.symptoms.byCycle, null);
});

test("symptoms: most frequent, by month and by cycle day", () => {
  const m = base();
  const s = m.symptoms;
  assert.equal(s.rows[0].label, "Hot flashes");
  assert.equal(s.rows[0].days, m.logged, "hot flashes are logged every logged day");
  assert.equal(s.top.head[1], `Days (of ${m.logged} logged)`);
  assert.ok(s.rows.every((r, i) => i === 0 || r.days <= s.rows[i - 1].days), "most frequent first");
  const hf = s.rows[0];
  assert.equal(hf.months.reduce((a, b) => a + b, 0), hf.days);
  assert.deepEqual(s.byMonth.head, ["Days with it", "Sep '26", "Oct", "Nov", "Dec"]);
  assert.deepEqual(s.byMonth.rows[0].slice(1), m.cover.byMonth.rows.map((r) => r[1]), "the days-logged row equals the cover's");
  assert.deepEqual(s.byCycle.head, ["Days with it", "Days 1–5", "Days 6–12", "Days 13–19", "Days 20–28", "Day 29 on"]);
  assert.equal(s.byCycle.note, CYCLE_DAY_NOTE);
  const crm = s.rows.find((r) => r.id === "crm");
  assert.deepEqual(crm.buckets, [12, 0, 0, 0, 0], "cramps were logged on period days only: cycle days 1 to 4 of three cycles");
  assert.equal(hf.buckets.reduce((a, b) => a + b, 0), Number(s.byCycle.rows[0].slice(1).reduce((a, b) => a + Number(b), 0)));
  assert.equal(s.chart[0].text, `${hf.days} days, ${hf.strong} moderate or strong`);
  // more than SYM_ROWS symptoms: the rest are named in one line
  const many = fixture().map((e) => ({ ...e, sym: { ...e.sym, ns: 1, mood: 1, ach: 1, dry: 1, pal: 1, hda: 1, lib: 1, anx: 1 } }));
  const mm = base({ days: many });
  assert.equal(mm.symptoms.rows.length, SYM_ROWS);
  assert.match(mm.symptoms.more, /^Also logged: .+ \(\d+ days\)/);
  // an id outside the stage's libraries is never printed
  assert.ok(!detailedTexts(base({ days: fixture().map((e) => ({ ...e, sym: { ...e.sym, zzz: 3 } })) })).some((t) => /zzz/.test(t)));
});

test("sleep, mood, movement by month; energy after meals only with Meal notes on", () => {
  const m = base();
  const d = m.daily;
  assert.deepEqual(d.sleep.head, ["Month", "Nights with hours", "Average hours", "Rough nights (check-ins)"]);
  assert.equal(d.sleep.rows.reduce((a, r) => a + Number(r[1]), 0), 80);
  assert.equal(d.sleep.rows[3][2], "6.5 h", "Dec 1 to 3: 7, 6.5 and 6 hours");
  assert.equal(d.sleep.rows.reduce((a, r) => a + Number(r[3]), 0), d.sleepRough);
  assert.equal(d.sleep.chart.length, 4);
  assert.deepEqual(d.mood.head, ["Month", "Check-ins", "Very low", "Low", "Okay", "Good", "Very good"]);
  assert.equal(d.mood.rows.reduce((a, r) => a + Number(r[1]), 0), 30);
  for (const r of d.mood.rows) assert.equal(r.slice(2).reduce((a, b) => a + Number(b), 0), Number(r[1]));
  assert.equal(d.move.rows.reduce((a, r) => a + Number(r[1]), 0), 40);
  assert.equal(d.move.rows.reduce((a, r) => a + Number(r[2]), 0), 1200);
  assert.equal(d.meals, undefined, "Meal notes off: no table and no sentence");
  assert.equal(d.mealsNone, null);
  const on = base({ mealsOn: true });
  assert.deepEqual(on.daily.meals.head, ["Month", "Meal notes", "Steady after", "Dipped after", "Crashed after"]);
  assert.equal(on.daily.meals.rows.reduce((a, r) => a + Number(r[1]), 0), 20);
  assert.equal(on.daily.meals.rows.reduce((a, r) => a + Number(r[4]), 0), 10);
  assert.ok(on.cover.contents.includes("Sleep, mood and movement, and energy after meals"));
  const none = base({ bodyLog: {}, moodLog: {}, mealsOn: true, days: fixture().map((e) => ({ ...e, sleepQ: "good", sym: { hf: 1 } })) });
  assert.deepEqual([none.daily.sleep, none.daily.mood, none.daily.move, none.daily.meals], [null, null, null, null]);
  assert.deepEqual([none.daily.sleepNone, none.daily.moodNone, none.daily.moveNone, none.daily.mealsNone], ["No sleep hours or rough nights logged in this period.", "No mood check-ins in this period.", "No movement sessions logged in this period.", "No meal notes in this period."]);
});

test("medicines and supplements: as she entered them, with the days she answered", () => {
  const m = base();
  assert.deepEqual(m.meds.rows.map((r) => r.cells), [
    ["Magnesium", "Supplement", "Nov 13, 2026", "5 of 10 days answered"],
    ["Estradiol patch", "Prescription", "May 17, 2026", "10 of 10 days answered"],
  ]);
  assert.equal(m.meds.note, MEDS_NOTE);
  const none = base({ meds: [], medLog: {} });
  assert.equal(none.meds.none, "Nothing listed under What I'm trying.");
  assert.equal(base({ medLog: {} }).meds.rows[0].cells[3], "No days answered");
});

test("device readings: only when connected, by month, skipped nights left out", () => {
  assert.equal(base().device, null);
  const night = (k, v, extra = {}) => ({ day: addDays(TODAY, -k), value: v, valid: true, ...extra });
  const nightly = { temp: [night(1, 0.1), night(2, 0.2)], rhr: [night(1, 60), night(2, 64), night(3, 99, { valid: false, skipped: "fever" }), night(200, 70)], hrv: [night(1, 40)], sleep: [night(40, 80)] };
  const m = base({ wear: { nightly, names: ["Oura Ring"] } });
  assert.equal(m.device.source, "Source: Oura Ring.");
  assert.equal(m.device.note, DEVICE_NOTE);
  assert.deepEqual(m.device.rows[3], ["Dec", "2", "62", "40", "–", "2"]);
  assert.deepEqual(m.device.rows[1], ["Oct", "1", "–", "–", "80", "0"]);
  assert.ok(m.cover.contents.includes("Device readings"));
  assert.equal(base({ wear: { nightly: { temp: [], rhr: [], hrv: [], sleep: [] }, names: [] } }).device.none, "No nightly readings in this period.");
});

test("module sections only where that module is on: PCOS, POTS, glucose", () => {
  const off = base();
  assert.deepEqual([off.pcos, off.pots, off.glucose], [null, null, null]);
  assert.ok(!detailedTexts(off).some((t) => /PCOS symptom|POTS|Glucose|Insulin/.test(t)));
  assert.ok(!latin1(detailedPdf(off, PdfDoc)).match(/\((PCOS|POTS|GLUCOSE)\)/));

  const p = base({ pcosOn: true, months: 6 }).pcos;
  assert.deepEqual(p.cycleLines, ["Cycles longer than 35 days: 2 of 4 complete cycles that started in this period.", "Longest gap between period starts: 40 days."]);
  assert.deepEqual(p.symptoms.rows.find((r) => r[0] === "Hair loss"), ["Hair loss", "8", "–"]);
  assert.deepEqual(p.symptoms.rows.find((r) => r[0] === "Cramps").slice(1), ["20", "20"]);
  assert.deepEqual(p.signals.rows, [["Energy crash after meals", "8"], ["Cravings", "0"], ["Skin darkening (neck, armpits)", "0"], ["High-sugar day", "8"]]);
  assert.deepEqual(p.labs.rows, [["Fasting glucose", "92 mg/dL", "Nov 23, 2026"]], "only values dated in the period, exactly as typed");
  assert.equal(p.labs.note, PCOS_LAB_NOTE);
  assert.equal(PCOS_LAB_NOTE, "Values as entered; Solia Health does not interpret lab results.");
  assert.equal(p.framing, MODULE_FRAMING);
  assert.equal(base({ pcosOn: true, labs: [] }).pcos.labs.none, "No lab values or waist measures typed in for this period.");
  assert.equal(base({ pcosOn: true, stage: "preg", stageName: "Pregnancy" }).pcos, null, "never in Pregnancy");

  const pots = { ...freshEmpty(), on: true };
  pots.days = { [addDays(TODAY, -1)]: { rating: 3, sym: { dizzy: 2 }, eps: [{ id: "e", faint: "almost" }], intake: [{ id: "i", ml: 500 }] }, [addDays(TODAY, -40)]: { rating: 1, sym: { dizzy: 1 } }, [addDays(TODAY, -300)]: { rating: 4 } };
  pots.tests = [{ id: "t", date: addDays(TODAY, -2), status: "done" }, { id: "r", date: TODAY, status: "running" }];
  const withPots = base({ pots });
  assert.deepEqual(withPots.pots.rows[3], ["Dec", "1", "0", "0", "1", "0", "0", "1", "1"]);
  assert.deepEqual(withPots.pots.rows[1], ["Oct", "1", "1", "0", "0", "0", "0", "0", "0"]);
  assert.match(withPots.pots.lines[0], /^Most frequent POTS symptoms: .+ \(2 days\)\.$/);
  assert.equal(withPots.pots.lines[1], "Fluids: about 0.5 L a day on the 1 day with drinks logged.");
  assert.equal(withPots.pots.note, POTS_NOTE);
  assert.equal(base({ pots: { ...pots, on: false } }).pots, null, "POTS switched off");
  assert.equal(base({ pots: { ...pots, v: 2 } }).pots, null, "a POTS record from a newer build is never read");
  assert.equal(base({ pots: { ...freshEmpty(), on: true } }).pots.none, "Nothing logged in POTS tools in this period.");

  const day = (n, min, max, mean) => ({ n, min, max, mean, last: mean, lastAt: "08:00" });
  const glucose = { apps: ["dexcom"], days: { [addDays(TODAY, -1)]: day(288, 72, 160, 101), [addDays(TODAY, -2)]: day(100, 80, 140, 105), [addDays(TODAY, -35)]: day(10, 90, 120, 99) } };
  const g = base({ glucose }).glucose;
  assert.deepEqual(g.rows[3], ["Dec", "2", "388", "72 mg/dL", "160 mg/dL", "103 mg/dL"]);
  assert.deepEqual(g.rows[0], ["Sep '26", "0", "0", "–", "–", "–"]);
  assert.equal(g.note, GLUCOSE_NOTE);
  assert.equal(base({ glucose, glucoseUnit: "mmol/L" }).glucose.rows[3][3], "4.0 mmol/L");
  assert.equal(base({ glucose: { ...glucose, apps: [] } }).glucose, null, "no glucose app connected");
  assert.equal(base({ glucose: { apps: ["libre"], days: {} } }).glucose.none, "No glucose readings in this period.");
  const all = base({ pcosOn: true, pots, glucose });
  assert.deepEqual(all.cover.contents.slice(5, 8), ["PCOS", "POTS", "Glucose"]);
});

test("each life stage: cycles are skipped honestly where they are not tracked", () => {
  const cyc = detailedModel({ days: fixture(), stage: "periods", stageName: "My Cycle", today: TODAY });
  assert.equal(cyc.header.stage, "My Cycle · PCOS module off");
  assert.equal(cyc.cycles.shown, true);
  assert.equal(detailedModel({ days: fixture(), stage: "periods", stageName: "Trying to Conceive", today: TODAY }).header.stage, "Trying to conceive · PCOS module off");
  assert.equal(base({ pcosOn: true }).header.stage, "Perimenopause · PCOS module on");

  const meno = detailedModel({ days: fixture(), stage: "peri", stageName: "Menopause", today: TODAY });
  assert.equal(meno.cycles.shown, false);
  assert.equal(meno.cycles.line, NO_CYCLES_HERE);
  assert.equal(meno.cycles.bleedLine, "Bleeding was logged on 12 days in this period.");
  assert.deepEqual([meno.cycles.rows, meno.cycles.chart, meno.symptoms.byCycle], [[], [], null]);
  assert.equal(detailedModel({ days: fixture().map((e) => ({ ...e, period: false })), stage: "peri", stageName: "Menopause", today: TODAY }).cycles.bleedLine, null);

  const pregDays = Array.from({ length: 20 }, (_, i) => ({ date: addDays(TODAY, -i), sym: { nau: 2, hb: 1, hf: 3 }, period: i === 4 }));
  const preg = detailedModel({ days: pregDays, stage: "preg", stageName: "Pregnancy", today: TODAY, pcosOn: true, mealsOn: true, bodyLog: bodyLog() });
  assert.equal(preg.header.stage, "Pregnancy");
  assert.equal(preg.cycles.shown, false);
  assert.equal(preg.cycles.bleedLine, null);
  assert.deepEqual(preg.symptoms.rows.map((r) => r.label), ["Nausea", "Heartburn"], "the pregnancy library only");
  assert.equal(preg.symptoms.byCycle, null);
  assert.equal(preg.pcos, null);
  assert.equal(preg.daily.meals, undefined, "Meal notes is never offered in Pregnancy");
  for (const m of [cyc, meno, preg]) { checkWording(m); assert.ok(pageCount(latin1(detailedPdf(m, PdfDoc))) >= 3); }
  assert.ok(!starterQuestions(meno).some((q) => /cycle/i.test(q)));
});

test("an empty log: every section says so, and the file is still made", () => {
  const m = detailedModel({ days: [], stage: "periods", stageName: "My Cycle", today: TODAY });
  assert.equal(m.logged, 0);
  assert.equal(m.enough, false);
  assert.equal(m.header.logged, "0 days logged of 91");
  assert.deepEqual(m.cycles.lines, ["No period start logged in Solia Health."]);
  assert.equal(m.symptoms.none, "Nothing logged in this period.");
  assert.equal(m.meds.none, "Nothing listed under What I'm trying.");
  assert.deepEqual(m.starters, [Q_FOLLOW_UP]);
  checkWording(m);
  const s = latin1(detailedPdf(m, PdfDoc));
  assert.ok(s.startsWith("%PDF-1.4"));
  assert.equal(pageCount(s), 2, "the summary page and the questions page");
  // nothing at all passed
  assert.equal(detailedModel({ today: TODAY }).enough, false);
  // logged days but no symptom
  assert.equal(detailedModel({ days: [{ date: TODAY, sym: {} }], stage: "periods", today: TODAY }).symptoms.none, "No symptoms logged in this period.");
  // only days before the period
  assert.equal(detailedModel({ days: [{ date: "2025-01-01", sym: { hf: 2 }, period: true }], stage: "peri", stageName: "Perimenopause", today: TODAY }).cycles.lines[0], "No period start logged in this period.");
});

test("questions to ask: starters from the counts, each a question; her edited list replaces them", () => {
  const m = base({ months: 6, pcosOn: true, glucose: { apps: ["dexcom"], days: { [TODAY]: { n: 1, min: 90, max: 90, mean: 90, last: 90, lastAt: "08:00" } } } });
  assert.ok(m.starters.length <= STARTERS_MAX);
  assert.equal(m.starters[m.starters.length - 1], Q_FOLLOW_UP);
  // rule-based first (docs/plans/pro-insights.md): pain that limits days, the perimenopause range, hot flashes, sleep
  assert.equal(m.starters[0], "I logged cramps as moderate or strong on 20 days in this period. Could it be endometriosis, and how would we check?");
  assert.equal(m.starters[1], "My cycles have ranged from 28 to 40 days. Could I be in perimenopause, and what does that mean for me?");
  assert.equal(m.starters[2], "Am I a candidate for hormone therapy? If not, what non-hormonal options would you consider?");
  assert.match(m.starters[3], /^I marked \d+ rough nights in this period\. Could I be referred for CBT-I(, and are my night sweats part of why I'm not sleeping)?\?$/);
  assert.equal(m.starters.length, STARTERS_MAX);
  for (const q of m.starters) assert.match(q, /\?$/, q);
  assert.deepEqual(m.questions, m.starters, "untouched: the starters print");
  const few = base({ meds: [MEDS[0]], days: fixture().map((e) => ({ ...e, sleepQ: "good", sym: { hf: 1 } })), months: 1 });
  assert.deepEqual(few.starters.slice(-2), ["This report lists one thing I'm taking or trying. Could we go through it together?", Q_FOLLOW_UP]);
  // (with fewer counts to raise, so the rule-based questions leave room for it)
  const g = base({ glucose: { apps: ["dexcom"], days: { [TODAY]: { n: 1, min: 90, max: 90, mean: 90, last: 90, lastAt: "08:00" } } }, meds: [], stage: "periods", stageName: "My Cycle", days: fixture().map((e) => ({ ...e, sleepQ: "good", flow: null, sym: { hda: 1 } })) });
  assert.ok(g.starters.includes("This report has a summary of the readings from my glucose app. Is there anything in them you'd want to look at?"));
  // her list: tidied, capped, repeats and empties dropped; an empty list prints the "none" line
  const mine = base({ questions: ["  Is HRT   an option?  ", "", "Is HRT an option?", "Second"] });
  assert.deepEqual(mine.questions, ["Is HRT an option?", "Second"]);
  assert.ok(mine.starters.length > 1, "the starters are still offered to the screen");
  assert.equal(base({ questions: Array.from({ length: 12 }, (_, i) => `Q${i}`) }).questions.length, QUESTIONS_MAX);
  const none = base({ questions: [] });
  assert.deepEqual(none.questions, []);
  const s = latin1(detailedPdf(none, PdfDoc));
  assert.ok(s.includes(`(${NO_QUESTIONS})`));
  assert.ok(!s.includes("What could be behind it"));
  assert.ok(latin1(detailedPdf(mine, PdfDoc)).includes("(Is HRT an option?)"));
});

test("the weekly write-up is never pulled in on its own: only what the caller passes, on its own page", () => {
  const off = base();
  assert.equal(off.ai, null);
  const sOff = latin1(detailedPdf(off, PdfDoc));
  assert.ok(!sOff.includes("WRITE-UP"));
  const on = base({ writeUp: { writeup: "  WRITEUPSENTINEL steady weeks.  ", day: "2026-11-30", ask: "ignored" } });
  assert.deepEqual(on.ai, { writeup: "WRITEUPSENTINEL steady weeks.", day: "2026-11-30" });
  const sOn = latin1(detailedPdf(on, PdfDoc));
  assert.equal(pageCount(sOn), pageCount(sOff) + 1);
  assert.ok(sOn.includes("WRITEUPSENTINEL"));
  assert.ok(sOn.includes(`(${AI_HEAD.toUpperCase()})`));
  assert.ok(sOn.includes("Written by the AI from the counts she chose to send on Nov 30, 2026. Not a diagnosis; not reviewed by a clinician."));
  assert.equal(on.cover.contents[on.cover.contents.length - 1], AI_HEAD);
  for (const bad of [null, {}, { writeup: "   " }, { writeup: 5 }, "text"]) assert.equal(base({ writeUp: bad }).ai, null);
});

test("wording: no diagnosis, interpretation, target or verdict in any string the file can print", () => {
  const pots = { ...freshEmpty(), on: true, days: { [TODAY]: { rating: 2, sym: { dizzy: 1 } } } };
  const full = base({ months: 12, pcosOn: true, mealsOn: true, pots, glucose: { apps: ["dexcom"], days: { [TODAY]: { n: 1, min: 90, max: 90, mean: 90, last: 90, lastAt: "08:00" } } }, wear: { nightly: { temp: [], rhr: [{ day: TODAY, value: 60, valid: true }], hrv: [], sleep: [] }, names: ["Oura Ring"] } });
  checkWording(full);
  for (const mo of PERIODS) checkWording(base({ months: mo }));
  for (const t of detailedTexts(full)) assert.ok(!pdfLossy(t), `not printable: ${t}`);
  assert.ok(detailedTexts(base({ questions: ["Ünïcode ok?", "emoji 🙂 here"] })).some(pdfLossy), "her own typing is checked by the screen");
});

test("never in the file: her name, day notes, weight, the journal or anything else it is handed", () => {
  const m = base({ mealsOn: true, pcosOn: true });
  const extra = base({ mealsOn: true, pcosOn: true, name: "Ada", journal: { [TODAY]: "JOURNALSENTINEL" }, regAnswers: { zip: "94110" }, acct: { email: "a@b.c" }, connLog: {}, appts: [] });
  const a = detailedPdf(m, PdfDoc), b = detailedPdf(extra, PdfDoc);
  assert.deepEqual(a, b, "extra keys change nothing");
  const s = latin1(a);
  for (const bad of ["NOTESENTINEL", "JOURNALSENTINEL", "Ada", "94110", "70 kg", "@"]) assert.ok(!s.includes(bad), bad);
  assert.ok(!detailedTexts(m).some((t) => /weight/i.test(t)));
});

test("the file: several pages, both paper sizes, the footer on each, the same bytes for the same input", () => {
  const m = base({ pcosOn: true, mealsOn: true });
  const a = detailedPdf(m, PdfDoc, "#5B4FA8"), b = detailedPdf(base({ pcosOn: true, mealsOn: true }), PdfDoc, "#5B4FA8");
  assert.deepEqual(a, b);
  const s = latin1(a);
  assert.ok(s.startsWith("%PDF-1.4"));
  const n = pageCount(s);
  assert.ok(n >= 4, `multi-page: ${n}`);
  assert.equal((s.match(new RegExp(detailedFooter.replace(/[.·]/g, "."), "g")) || []).length, n, "the disclaimer footer is on every page");
  assert.ok(s.includes(`(Page ${n} of ${n})`));
  assert.ok(s.includes("(Generated Dec 3, 2026)"));
  assert.ok(s.includes("/Title (Solia Health report)"), "a neutral title, like the free file");
  assert.ok(s.includes(`(${VALUES_LINE.slice(0, 40)}`));
  assert.ok(s.includes("/MediaBox [0 0 595.28 841.89]"));
  assert.ok(latin1(detailedPdf(base({ paper: "letter" }), PdfDoc)).includes("/MediaBox [0 0 612 792]"));
  for (const mo of PERIODS) assert.ok(pageCount(latin1(detailedPdf(base({ months: mo, pcosOn: true }), PdfDoc))) >= 4);
  // the questions get their own page: the heading is the first label on its page
  const pages = s.split("endstream");
  const qPage = pages.find((p) => p.includes("(QUESTIONS TO ASK)"));
  assert.ok(qPage && !qPage.includes("(SYMPTOMS)") && !qPage.includes("(CYCLES)"));
});

test("charts use the data-viz soft ramp, never a UI palette colour, and each bar carries its number", () => {
  const rgbOp = (hex) => [1, 3, 5].map((i) => { const r = Math.round((parseInt(hex.slice(i, i + 2), 16) / 255) * 100) / 100; return String(r); }).join(" ");
  const s = latin1(detailedPdf(base(), PdfDoc, "#5B4FA8"));
  assert.ok(s.includes(`${rgbOp(SOFT_RAMP.light[0])} rg`), "the light step fills the bars");
  assert.ok(s.includes(`${rgbOp(SOFT_RAMP.light[3])} rg`), "the dark step fills the inner part");
  const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (lum(SOFT_RAMP.light[0]) + 0.05) / (lum(SOFT_RAMP.light[3]) + 0.05);
  assert.ok(ratio >= 3, `the two steps are ${ratio.toFixed(2)}:1 apart in lightness, so they differ in greyscale`);
  // the only fills are greys, white, and the two ramp steps; the accent (chrome) is never a fill
  const fills = new Set([...s.matchAll(/q [\d.]+ w ((?:[\d.]+ ){3})rg /g)].map((x) => x[1].trim()));
  const ok = new Set([rgbOp(SOFT_RAMP.light[0]), rgbOp(SOFT_RAMP.light[3])]);
  for (const f of fills) { const [r, g, b] = f.split(" ").map(Number); assert.ok(ok.has(f) || (Math.abs(r - g) <= 0.02 && Math.abs(g - b) <= 0.03), `fill ${f}`); } // greys (the table head, the bar track) may carry the chrome's faint cool cast
  const code = stripComments(readFileSync(join(SRC, "detailedReport.js"), "utf8"));
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(code), "no colour literal in the module");
  assert.ok(!/PALETTES|paletteFor|paletteVars/.test(code), "no UI palette");
  assert.ok(PALETTES, "palettes exist and are simply not imported here");
  // the bars' numbers are printed as text
  assert.ok(s.includes("(31) Tj") && s.includes("(28) Tj"));
});

test("made on the device: the module and the visit report card do no network or storage I/O and never import pdf.js themselves", () => {
  const lib = stripComments(readFileSync(join(SRC, "detailedReport.js"), "utf8"));
  for (const w of ["fetch(", "XMLHttpRequest", "sendBeacon", "WebSocket", "EventSource", "indexedDB", "localStorage", "sessionStorage", "import.meta", "Date.now", "new Date()", "navigator.", "api.js", "aiClient"]) assert.ok(!lib.includes(w), `detailedReport.js mentions ${w}`);
  assert.ok(!/from "\.\/pdf\.js"/.test(lib), "the caller passes PdfDoc");
  const card = stripComments(readFileSync(join(SRC, "..", "components", "ProviderReport.jsx"), "utf8"));
  for (const w of ["fetch(", "XMLHttpRequest", "sendBeacon", "WebSocket", "api.js", "aiClient", "localStorage", "indexedDB", "import("]) assert.ok(!card.includes(w), `the card mentions ${w}`);
  assert.ok(/import \{ PdfDoc \} from "\.\.\/lib\/pdf\.js"/.test(card), "PdfDoc is bundled statically, so making the file fetches nothing");
  assert.ok(/saveFile\(/.test(card), "the file leaves only through lib/files.js, on her tap");
});

test("the gate: the detailed part of the visit report is Pro, the 1- and 3-month report stays free", () => {
  assert.equal(can("detailedReport", FREE_PLAN), false);
  assert.equal(can("detailedReport", PRO_PLAN), true);
  assert.equal(can("pdfExport", FREE_PLAN), true);
  const app = readFileSync(join(SRC, "..", "App.jsx"), "utf8");
  assert.ok(app.includes('pro={can("detailedReport", planLive)}'), "the card asks the plan, never a tier name");
  assert.ok(app.includes("onPro={() => setProOpen(true)}"), "See Pro opens the same Pro sheet as every other Pro part");
  const screen = readFileSync(join(SRC, "..", "screens", "ReportScreen.jsx"), "utf8");
  // 2026-12-22: the visit report replaced the Appointment PDF card and this report's own card; one card is left
  assert.ok(!/pdfCard|detailCard|DetailedReportCard|ClinicianPreview/.test(screen), "the old cards are gone from the Report");
  assert.ok(screen.indexOf("visitCard(") > 0 && screen.indexOf("visitCard(") < screen.indexOf("{qCard}"), "the visit report leads, her questions under it");
  const pr = readFileSync(join(SRC, "providerReport.js"), "utf8");
  assert.ok(pr.includes('free: "The 1-month and 3-month report is free, always."'), "the free promise, said on the card");
  assert.ok(/export const FREE_RANGES = Object\.freeze\(\[1, 3\]\)/.test(pr), "and true: both ranges are free");
  assert.ok(/id: "monthly", label: "Month-by-month pages", on: false, pro: true/.test(pr), "the month-by-month pages are Pro and start off");
  // the old summary's model still builds (lib only; its parts feed the visit report)
  const sm = summaryModel({ days: fixture(), stage: "peri", stageName: "Perimenopause", today: TODAY });
  assert.equal(sm.files.pdf, "solia-health-summary-2026-12-03.pdf");
});

test("the Pro sheet: the report is a real Pro line wherever she has the Report screen, and no longer 'planned'", () => {
  const src = readFileSync(join(SRC, "..", "components", "ProSheet.jsx"), "utf8");
  const planned = /export const PRO_PLANNED = Object\.freeze\(\[([^\]]*)\]\)/.exec(src)[1];
  assert.ok(!/PDF|report/i.test(planned), "not listed as planned any more");
  assert.equal(planned.split('", "').length, 2);
  assert.ok(src.includes('export const proAddsFor = (ai, cloud = false, gateOn = false, report = false) => [...(gateOn ? [PRO_LOG] : []), ...(gateOn && report ? [PRO_IMPORT] : []), ...(report ? [PRO_INSIGHTS, PRO_REPORT] : []), ...(ai ? [PRO_EVIDENCE, PRO_AI, PRO_MEAL] : []), ...(cloud ? [PRO_CLOUD] : [])];'), "needs no server: listed with or without the AI lines, only where the Report screen exists (2026-12-21: What's affecting me with it)");
  const ins = /export const PRO_INSIGHTS = Object\.freeze\(\[("[^\]]*")\]\)/.exec(src)[1];
  assert.match(ins, /^"chart", "What's affecting me", "/);
  assert.ok(!BANNED.test(ins));
  assert.ok(src.includes("every pattern card in What you're learning"), "the free promise names what stays free");
  const line = /export const PRO_REPORT = Object\.freeze\(\[("[^\]]*")\]\)/.exec(src)[1];
  assert.match(line, /^"clipboard", "A detailed doctor report", "/);
  assert.match(line, /Made on this device; nothing is sent to make it\. Part of Pro, never a separate charge\."$/);
  assert.match(line, /patterns worth discussing/);
  assert.ok(!BANNED.test(line));
  assert.ok(src.includes("proAddsFor(ai, cloud, gateOn, report)"));
  const app = readFileSync(join(SRC, "..", "App.jsx"), "utf8");
  assert.equal((app.match(/<ProSheet gateOn=\{TRIAL_GATE\} report=\{stage !== "preg"\}/g) || []).length, 2, "Pregnancy has no Report screen, so the line is not shown there");
  assert.match(/export const PRO_NONE = "([^"]*)"/.exec(src)[1], /Pregnancy/);
});

test("device readings reach one file only, the visit report's Device findings; the old month-by-month model still gets neither device nor glucose input", () => {
  // Privacy & your data says so (lib/disclosures.js filesSentence; owner, 2026-12-22).
  assert.match(filesSentence({ wearables: true }), /Your visit report includes findings from a connected watch, ring or health app only while Device findings is ticked on it; no other file you make includes those readings\.$/);
  const app = readFileSync(join(SRC, "..", "App.jsx"), "utf8");
  assert.ok(!/buildDetailed|buildClinician/.test(app), "the old builders are gone");
  // `wear` is for the on-screen Trends charts (fileModel drops them); `device` is the Device findings input; nothing from a glucose app
  const call = /const buildReport = [\s\S]*?\n {2}\}\);/.exec(app)[0];
  assert.ok(call.includes("device: signals ? { nightly: signals.nightly, table: signals.table, skips: nightSkips } : null"));
  for (const w of ["glucoseLog", "glucose:", "wearSources"]) assert.ok(!call.includes(w), `buildReport passes ${w}`);
  assert.ok(!/detail: \{[^}]*(wear|glucose|signals|nightly)/.test(call), "the month-by-month pages get no device or glucose input");
  const m = base();
  assert.deepEqual([m.device, m.glucose], [null, null]);
  assert.ok(!m.cover.contents.some((c) => /Device|Glucose/.test(c)));
  assert.ok(!/DEVICE READINGS|GLUCOSE/.test(latin1(detailedPdf(m, PdfDoc))));
});

/* ---------- Pro "What's affecting me" in the report (2026-12-21, docs/plans/pro-insights.md) ---------- */
test("patterns worth discussing: the same items and wording as the Patterns tab, in her voice, printable", async () => {
  const { insightsDemo } = await import("../dev/insightsDemo.js");
  const { affectingModel } = await import("./affecting.js");
  const today = TODAY;
  const d = insightsDemo(today);
  const ids = ["crm", "hda", "blo", "mood", "ten", "acn", "bak", "nau", "cra", "lib", "eng"];
  const m = detailedModel({ days: d.days, stage: "periods", stageName: "My Cycle", today, months: 6, meds: d.meds, medLog: d.medLog, bodyLog: d.bodyLog, moodLog: d.moodLog, symIds: ids });
  const app = affectingModel({ entries: d.days, ids, stage: "periods", stageName: "My Cycle", todayIso: today, moodLog: d.moodLog, bodyLog: d.bodyLog, meds: d.meds, medLog: d.medLog });
  assert.ok(m.patterns.items.length >= 3);
  assert.deepEqual(m.patterns.items.map((x) => x.sentence), app.items.slice(0, 5).map((x) => x.report), "the same items, in the same order");
  assert.equal(m.patterns.note, "These are associations in her own log, not a diagnosis.");
  assert.ok(m.cover.contents.includes(PATTERNS_HEAD));
  checkWording(m);
  // questions: heavy flow and pain first (reused wording), then her strongest pattern as a question
  assert.match(m.starters[0], /^I logged heavy flow or flooding on \d+ days in this period\. Could we check a blood count and iron, and which treatment options fit my situation\?$/);
  assert.match(m.starters[1], /^I logged cramps as moderate or strong on \d+ days in this period\. Could it be endometriosis, and how would we check\?$/);
  assert.ok(m.starters.some((q) => /^In my log, .+ What could be behind that\?$/.test(q)), m.starters.join(" | "));
  assert.equal(m.starters[m.starters.length - 1], Q_FOLLOW_UP);
  const s = latin1(detailedPdf(m, PdfDoc));
  assert.ok(s.includes("(PATTERNS WORTH DISCUSSING)"));
  assert.ok(s.includes("These are associations in her own log, not a diagnosis."));
  assert.ok(!detailedTexts(m).some(pdfLossy), "every string prints");
  // thin: the "not yet" line; Pregnancy: no section at all
  const thin = detailedModel({ days: d.days.slice(-10), stage: "periods", stageName: "My Cycle", today });
  assert.equal(thin.patterns.none, "Not enough information yet for patterns worth discussing.");
  assert.ok(latin1(detailedPdf(thin, PdfDoc)).includes("Not enough information yet for patterns worth discussing."));
  const preg = detailedModel({ days: [{ date: today, sym: { nau: 2 } }], stage: "preg", stageName: "Pregnancy", today });
  assert.equal(preg.patterns, null);
  assert.ok(!preg.cover.contents.includes(PATTERNS_HEAD));
});

test("rule-based questions: thresholds, reused wording, and the CBT-I night-sweats variant", () => {
  const rows = { range: { from: "2026-09-04", to: TODAY }, symptoms: { rows: [], logged: 0 }, cycles: { shown: true, stats: { n: 3, min: 26, max: 35, spread: 9, long: 0 } }, daily: { sleepRough: 9 }, meds: { rows: [] }, pcos: null, glucose: null };
  const q = (o) => starterQuestions({ ...rows, ...o });
  assert.deepEqual(q({ peri: true, signals: { crmStrong: 6, heavy: 1, flood: 1, hfDays: 8, nsDays: 3 } }), [
    "I logged heavy flow or flooding on 1 day in this period. Could we check a blood count and iron, and which treatment options fit my situation?",
    "I logged cramps as moderate or strong on 6 days in this period. Could it be endometriosis, and how would we check?",
    "My cycles have ranged from 26 to 35 days. Could I be in perimenopause, and what does that mean for me?",
    Q_HRT,
    "I marked 9 rough nights in this period. Could I be referred for CBT-I, and are my night sweats part of why I'm not sleeping?",
    Q_FOLLOW_UP,
  ]);
  const under = q({ peri: false, daily: { sleepRough: 7 }, signals: { crmStrong: 5, heavy: 2, flood: 0, hfDays: 20, nsDays: 0 } });
  assert.ok(!under.some((x) => /endometriosis|blood count|hormone therapy|CBT-I|perimenopause/.test(x)), under.join(" | "));
  assert.ok(under.includes("My cycles in this period ranged from 26 to 35 days. What do you make of that range?"));
  assert.ok(under.includes("I marked 7 rough nights in this period. Could we talk about my sleep?"));
  assert.deepEqual(ASK_RULES, { crampsStrong: 6, heavyDays: 3, spread: 7, hfDays: 8, roughNights: 8, sweatsDays: 3 });
});

test("the question from her strongest pattern skips a topic an earlier question already asks about", () => {
  const rows = { range: { from: "2026-09-04", to: TODAY }, symptoms: { rows: [], logged: 0 }, cycles: { shown: true, stats: { n: 3, min: 26, max: 35, spread: 9, long: 0 } }, daily: { sleepRough: 0 }, meds: { rows: [] }, pcos: null, glucose: null };
  const item = (key, ids, first) => ({ key, ids, first });
  const cramps = item("cycle:before:crm", ["crm"], "Cramps (moderate or strong) came in the 3 days before my period in 5 of my last 6 cycles.");
  const heavy = item("lately:heavy", ["flow"], "Heavy flow or flooding was logged on 6 days in my last 3 cycles, against 2 in the 3 before.");
  const sleep = item("next:rough:mood", ["moodLow"], "Days after a rough night lined up with a low mood face more often: 8 of 10 days, against 2 of 12 after a good night.");
  const flashes = item("next:hf:night", ["hf"], "Days with moderate or strong hot flashes were followed by a rough night more often: 7 of 9, against 2 of 14 after other days.");
  const spread = item("lately:spread", ["cycle"], "My last 3 cycles ran 24, 31 and 38 days, a 14-day spread; the 3 before ran 27, 28 and 29, a 2-day spread.");
  const head = item("cycle:before:hda", ["hda"], "Headaches (moderate or strong) came in the 3 days before my period in 5 of my last 6 cycles.");
  const pats = (qs) => qs.filter((x) => x.startsWith("In my log, "));
  const sig = { crmStrong: 7, heavy: 4, flood: 0, hfDays: 9, nsDays: 0 };
  // cramps asked via endometriosis: the next strongest finding, headaches
  let qs = starterQuestions({ ...rows, signals: { ...sig, heavy: 0 }, affect: { items: [cramps, head] } });
  assert.deepEqual(pats(qs), ["In my log, headaches (moderate or strong) came in the 3 days before my period in 5 of my last 6 cycles. What could be behind that?"], qs.join(" | "));
  qs = starterQuestions({ ...rows, signals: { ...sig, crmStrong: 0 }, affect: { items: [heavy, cramps] } });
  assert.deepEqual(pats(qs), ["In my log, cramps (moderate or strong) came in the 3 days before my period in 5 of my last 6 cycles. What could be behind that?"], "cramps not asked yet, so it may be");
  qs = starterQuestions({ ...rows, daily: { sleepRough: 9 }, signals: { crmStrong: 0, heavy: 0, flood: 0, hfDays: 0, nsDays: 0 }, affect: { items: [sleep, head] } });
  assert.ok(pats(qs)[0].startsWith("In my log, headaches"), qs.join(" | "));
  qs = starterQuestions({ ...rows, peri: true, signals: { crmStrong: 0, heavy: 0, flood: 0, hfDays: 9, nsDays: 0 }, affect: { items: [flashes, spread, head] } });
  assert.ok(pats(qs)[0].startsWith("In my log, headaches"), "hot flashes (HRT) and cycle spread (perimenopause) already asked: " + qs.join(" | "));
  // every finding already covered: no pattern question at all
  qs = starterQuestions({ ...rows, signals: { ...sig, hfDays: 0 }, affect: { items: [cramps, heavy] } });
  assert.deepEqual(pats(qs), []);
  // nothing covered: the strongest one, as before
  qs = starterQuestions({ ...rows, signals: { crmStrong: 0, heavy: 0, flood: 0, hfDays: 0, nsDays: 0 }, affect: { items: [cramps, head] } });
  assert.ok(pats(qs)[0].startsWith("In my log, cramps"));
});
