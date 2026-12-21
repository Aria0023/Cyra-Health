import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cycleStats, basisWords, flowWords, periodLine, trendSeries, trendWords, flowLevel, STATS_COPY, TREND_MIN } from "./cycleStats.js";
import { addDays, insights, predict } from "./engine.js";
import { summaryModel, summaryTexts } from "./clinicianSummary.js";

const TODAY = "2026-12-21";
/* Periods from the oldest start: lens = cycle lengths in days, flows[i] = the flow ids of period i's days. */
function log(first, lens, flows, extra = {}) {
  const days = [];
  let s = first;
  flows.forEach((f, i) => {
    f.forEach((flow, k) => { if (flow) days.push({ date: addDays(s, k), sym: {}, period: true, ...(flow === "x" ? {} : { flow }), ...extra }); });
    if (i < lens.length) s = addDays(s, lens[i]);
  });
  return days.sort((a, b) => a.date.localeCompare(b.date));
}
const P4 = ["med", "heavy", "med", "light"];

test("no finished cycle: nothing to show, and the copy says what is needed", () => {
  const s = cycleStats({ sorted: log("2026-12-01", [], [P4]) });
  assert.equal(s.n, 0); assert.equal(s.typical, null); assert.equal(s.spread, null); assert.equal(s.period.days, null);
  assert.deepEqual(s.flow.rows, []);
  assert.equal(periodLine(s), null);
  assert.match(STATS_COPY.none, /two periods/);
});

test("one finished cycle: a typical length, no variation yet", () => {
  const s = cycleStats({ sorted: log("2026-10-01", [30], [P4, P4]) });
  assert.equal(s.n, 1); assert.equal(s.typical, 30); assert.equal(s.spread, null);
  assert.equal(s.period.days, 4);
  assert.equal(basisWords(1), "Based on your one finished cycle.");
  assert.equal(periodLine(s), "Period length: 4 days logged in one complete cycle.");
});

test("medians over the last six kept cycles; the running cycle is not in them", () => {
  const lens = [40, 26, 28, 30, 27, 29, 31, 28];
  const flows = [["med"], ["med", "med", "med", "med", "med", "med", "med"], P4, P4, [...P4, "light"], P4, ["heavy", "heavy", "med", "med", "light", "light"], P4, ["flood", "flood", "flood", "flood", "flood", "flood", "flood", "flood"]];
  const s = cycleStats({ sorted: log("2026-03-01", lens, flows) });
  assert.equal(s.n, 6);
  assert.deepEqual(s.lens, [28, 30, 27, 29, 31, 28]);
  assert.equal(s.typical, 29); // median 28.5, rounded
  assert.equal(s.spread, 4);
  assert.deepEqual(s.range, [27, 31]);
  assert.equal(s.period.days, 4); // 4,4,5,4,6,4: the 8-day running period and the two oldest are not counted
  assert.deepEqual(s.period.range, [4, 6]);
  assert.equal(basisWords(s.n), "Based on your last 6 cycles.");
  assert.match(periodLine(s), /^Period length: typically 4 days logged \(range 4–6, over 6 cycles\)\.$/);
});

test("the same cycles as the prediction: a left-out cycle is replaced by the next older one, gaps are never counted", () => {
  const lens = [28, 29, 200, 30, 50, 31];
  const days = log("2025-11-01", lens, lens.map(() => P4).concat([P4]));
  const ins = insights(days, [], new Date(TODAY + "T12:00:00"));
  const odd = ins.cycles.find((c) => c.len === 50).start;
  const flags = { [odd]: { exclude: true } };
  const s = cycleStats({ sorted: ins.sorted, starts: ins.starts, cycles: ins.cycles, flags });
  assert.deepEqual(s.lens, [28, 29, 30, 31]); // 200 is a gap (not a cycle), 50 is left out
  assert.equal(s.excluded, 1);
  const p = predict(ins, null, { flags, stage: "periods", today: TODAY });
  if (p) assert.deepEqual(p.usedLens, s.lens);
  assert.match(STATS_COPY.leftOut(1), /1 cycle you left out of predictions is not counted here/);
});

test("spotting is not a period day; imported period days count, with or without a flow level", () => {
  const withSpot = log("2026-09-01", [28], [["spot", "med", "med", "light", "spot"], P4]);
  // the spot day before the bleed is not a start, so the cycle starts on the first medium day
  const s = cycleStats({ sorted: withSpot });
  assert.equal(s.period.days, 3);
  const imported = log("2026-09-01", [28, 28], [["x", "x", "x", "x", "x"], ["x", "x", "x", "x", "x"], ["x"]], { src: "import" });
  const si = cycleStats({ sorted: imported });
  assert.equal(si.n, 2); assert.equal(si.period.days, 5);
  assert.deepEqual(si.flow.rows, []); // no flow level came with the import
  assert.equal(si.flow.periods, 0);
});

test("flow by period day: the usual level per day, days fewer than half the periods reached are dropped, ties go heavier", () => {
  const flows = [["heavy", "heavy", "med", "light"], ["med", "heavy", "med", "light", "spot"], ["heavy", "flood", "light", "light", "spot", "spot"], P4];
  const s = cycleStats({ sorted: log("2026-08-01", [28, 28, 28], flows) });
  assert.equal(s.flow.periods, 3);
  assert.deepEqual(s.flow.rows.map((r) => [r.day, r.label, r.n]), [[1, "Heavy", 3], [2, "Heavy", 3], [3, "Medium", 3], [4, "Light", 3], [5, "Spotting", 2]]);
  assert.deepEqual(flowWords(s.flow).slice(0, 1), ["Day 1: usually heavy (3 of 3 periods)."]);
  const tie = cycleStats({ sorted: log("2026-08-01", [28, 28], [["light"], ["med"], ["med"]]) });
  assert.equal(tie.flow.rows[0].label, "Medium");
  assert.equal(flowLevel("flood"), 5); assert.equal(flowLevel(undefined), null);
});

test("trends: one value per day in the 60-day window, imported days and out-of-range values left out, fixed order", () => {
  const entries = [
    { date: TODAY, sym: {}, scales: { pain: 6 }, bbt: 36.5 },
    { date: addDays(TODAY, -1), sym: {}, scales: { pain: 2 }, bbt: 36.2 },
    { date: addDays(TODAY, -2), sym: {}, scales: { pain: 4 }, bbt: 99 },
    { date: addDays(TODAY, -3), sym: {}, scales: { pain: 9 }, src: "import" },
    { date: addDays(TODAY, -70), sym: {}, scales: { pain: 10 } },
  ];
  const bodyLog = { [TODAY]: { sleepH: 7.5 }, [addDays(TODAY, -1)]: { sleepH: 6 }, [addDays(TODAY, -2)]: { sleepH: 30 }, [addDays(TODAY, -90)]: { sleepH: 8 } };
  const wear = [{ date: TODAY, rhr: 58.4, temp: 0.12 }, { date: addDays(TODAY, -1), rhr: 60, temp: null }, { date: addDays(TODAY, -2), rhr: 61 }, { date: addDays(TODAY, -3), rhr: 59 }];
  const t = trendSeries({ entries, bodyLog, wear, todayIso: TODAY, fertOn: true, tempUnit: "F" });
  assert.deepEqual(t.map((x) => x.id), ["sleep", "pain", "bbt", "rhr", "temp"]);
  const by = Object.fromEntries(t.map((x) => [x.id, x]));
  assert.equal(by.sleep.n, 2); assert.equal(by.sleep.ready, false);
  assert.match(STATS_COPY.trendsSoon(by.sleep), /needs 1 more value/);
  assert.deepEqual(by.pain.points.map((p) => p.v), [4, 2, 6]);
  assert.equal(by.pain.ready, true); assert.equal(by.pain.min, 2); assert.equal(by.pain.max, 6); assert.equal(by.pain.avg, 4);
  assert.equal(trendWords(by.pain), "Pain: 3 values in the last 60 days, from 2 of 10 to 6 of 10, average 4 of 10.");
  assert.deepEqual(by.bbt.points.map((p) => p.v), [97.16, 97.7]); // °F, the 99 °C typo is out
  assert.equal(by.rhr.n, 4); assert.equal(by.rhr.last.v, 58);
  assert.equal(by.temp.n, 1);
  assert.equal(TREND_MIN, 3);
  // no fertility signs and no wearable: only what she logged; weight is never a topic
  const plain = trendSeries({ entries, bodyLog: { ...bodyLog, [TODAY]: { sleepH: 7.5, weight: { v: 64, unit: "kg" } } }, todayIso: TODAY });
  assert.deepEqual(plain.map((x) => x.id), ["sleep", "pain"]);
  assert.deepEqual(trendSeries({ todayIso: TODAY }), []);
});

test("appointment PDF: the period-length line is in the model and its printable text", () => {
  const days = log(addDays(TODAY, -66), [28, 30], [P4, [...P4, "light"], P4]);
  const m = summaryModel({ days, today: TODAY });
  assert.equal(m.cycles.periodLine, "Period length: typically 5 days logged (range 4–5, over 2 cycles).");
  assert.ok(summaryTexts(m).includes(m.cycles.periodLine));
  assert.equal(summaryModel({ days: [], today: TODAY }).cycles.periodLine, null);
  assert.equal(summaryModel({ days, today: TODAY, stage: "preg" }).cycles.periodLine, undefined);
});

test("every sentence the cards say is registered for clinician review", () => {
  const reg = fs.readFileSync(new URL("../../docs/CLINICIAN-REVIEW.md", import.meta.url), "utf8");
  for (const l of STATS_COPY.howBody) assert.ok(reg.includes(l), `missing from CLINICIAN-REVIEW.md: ${l}`);
});
