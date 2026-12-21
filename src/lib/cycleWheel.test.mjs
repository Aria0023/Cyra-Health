import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { wheelModel, wheelLines, nextEventLine, dayKind, dayName, dayDetail, wheelKey, wheelHit, WHEEL_COPY, WHEEL_MAX } from "./cycleWheel.js";
import { insights, predict, addDays } from "./engine.js";

const period = (start, n = 4, flow = "med") => Array.from({ length: n }, (_, i) => ({ date: addDays(start, i), period: true, flow, sym: {} }));
const predFor = (days, today, opts = {}) => predict(insights(days, ["crm"], today), opts.prior || null, { today, stage: opts.stage || "periods" });

test("a 28-day cycle: one slot a day from her last start to the end of the likely-start range", () => {
  const days = [...period("2026-09-01"), ...period("2026-09-29"), ...period("2026-10-27"), { date: "2026-11-05", sym: { crm: 1 } }];
  const today = "2026-11-07";
  const pred = predFor(days, today);
  assert.ok(pred);
  const m = wheelModel({ pred, days, todayIso: today });
  assert.equal(m.days[0].iso, pred.lastStart);
  assert.equal(m.today, pred.cycleDay);
  assert.equal(m.days[m.len - 1].iso, pred.toIso); // ends where the likely-start range ends
  assert.deepEqual(m.periodDays, [1, 2, 3, 4]);
  assert.equal(m.days[m.today - 1].today, true);
  // The same days the Calendar marks
  for (const d of m.days) {
    assert.equal(d.predicted, d.iso >= pred.fromIso && d.iso <= pred.toIso);
    assert.equal(d.fertile, d.iso >= pred.fertileFromIso && d.iso <= pred.fertileToIso);
    assert.equal(d.future, d.iso > today);
  }
  assert.equal(m.days[9].logged, true); // 5 Nov, a symptom-only day
  assert.equal(dayKind(m.days[0]), "period");
  assert.equal(dayKind(m.days[m.len - 1]), "predicted");
  assert.equal(m.next, WHEEL_COPY.expected(pred.daysTo, pred.half));
  assert.match(m.next, /^Period expected in about \d+ days? \(±\d+\)$/);
});

test("short and long cycles give short and long wheels; a wider range gives more estimated days", () => {
  const short = [...period("2026-10-01"), ...period("2026-10-22"), ...period("2026-11-12")];
  const ps = predFor(short, "2026-11-14");
  const ms = wheelModel({ pred: ps, days: short, todayIso: "2026-11-14" });
  const long = [...period("2026-07-01"), ...period("2026-08-10"), ...period("2026-09-19")];
  const pl = predFor(long, "2026-09-21");
  const ml = wheelModel({ pred: pl, days: long, todayIso: "2026-09-21" });
  assert.ok(ms.len < ml.len);
  assert.equal(ms.len, ps.center + ps.half + 1); // day 1 is the start, so the last likely-start day is slot centre + half + 1
  assert.equal(ml.len, pl.center + pl.half + 1);
  const irregular = [...period("2026-06-01"), ...period("2026-06-25"), ...period("2026-08-03"), ...period("2026-08-30")];
  const pi = predFor(irregular, "2026-09-02");
  const mi = wheelModel({ pred: pi, days: irregular, todayIso: "2026-09-02" });
  assert.ok(pi.half > pl.half);
  assert.equal(mi.predicted[1] - mi.predicted[0] + 1, mi.days.filter((d) => d.predicted).length);
  assert.ok(mi.days.filter((d) => d.predicted).length > ml.days.filter((d) => d.predicted).length);
});

test("no prediction, no wheel: nothing is drawn that the engine did not predict", () => {
  assert.equal(wheelModel({ pred: null, days: [], todayIso: "2026-11-07" }), null);
  assert.equal(predFor([], "2026-11-07"), null);
  assert.equal(nextEventLine(null), "");
  assert.deepEqual(wheelLines(null, null), []);
});

test("past the likely range the wheel runs to today and says so; in the range it says any day now", () => {
  const days = [...period("2026-09-01"), ...period("2026-09-29"), ...period("2026-10-27")];
  const late = predFor(days, "2026-12-05");
  assert.equal(late.state, "later");
  const m = wheelModel({ pred: late, days, todayIso: "2026-12-05" });
  assert.equal(m.len, m.today);
  assert.equal(m.next, WHEEL_COPY.later);
  const win = predFor(days, "2026-11-24");
  assert.equal(win.state, "window");
  assert.equal(nextEventLine(win), WHEEL_COPY.window);
  assert.ok(m.len <= WHEEL_MAX);
});

test("imported period days count as the engine counts them, and say where they came from", () => {
  const days = [...period("2026-09-29").map((d) => ({ ...d, src: "import" })), ...period("2026-10-27").map((d) => ({ ...d, src: "import" }))];
  const pred = predFor(days, "2026-11-02");
  const m = wheelModel({ pred, days, todayIso: "2026-11-02" });
  assert.deepEqual(m.periodDays, [1, 2, 3, 4]);
  assert.match(dayDetail(m.days[0]), /^Period logged, medium flow \(brought in from another app\)\.$/);
});

test("a day in words: what she logged first, then what is estimated; spotting is not a period day", () => {
  const days = [...period("2026-09-01"), ...period("2026-09-29"), ...period("2026-10-27", 3, "heavy"), { date: "2026-10-30", period: true, flow: "spot", sym: {} }];
  const today = "2026-11-03";
  const pred = predFor(days, today);
  const m = wheelModel({ pred, days, todayIso: today });
  assert.equal(dayDetail(m.days[0]), "Period logged, heavy flow.");
  assert.equal(dayDetail(m.days[3]), "Spotting logged.");
  assert.equal(dayKind(m.days[3]), "plain");
  assert.equal(dayDetail(m.days[4]), "Nothing logged.");
  assert.equal(dayDetail(m.days[m.today - 1]), "Nothing logged yet today.");
  const fert = m.days.find((d) => d.fertile && !d.logged);
  assert.equal(dayDetail(fert), `${WHEEL_COPY.fertileDay}.`);
  const last = m.days[m.len - 1];
  assert.equal(dayDetail(last), `${WHEEL_COPY.predictedDay}.`);
  const quiet = m.days.find((d) => d.future && !d.fertile && !d.predicted);
  assert.equal(dayDetail(quiet), "Nothing predicted for this day.");
  assert.match(dayName(m.days[m.today - 1]), /^Day 8, Tuesday, November 3, today$/);
  assert.match(dayName(m.days[0]), /^Day 1, Tuesday, October 27$/);
});

test("the text alternative says everything the picture says", () => {
  const days = [...period("2026-09-01"), ...period("2026-09-29"), ...period("2026-10-27")];
  const today = "2026-11-07";
  const pred = predFor(days, today);
  const m = wheelModel({ pred, days, todayIso: today });
  const lines = wheelLines(m, pred);
  assert.match(lines[0], /^Today is day 12 of this cycle, \w+ phase\. The wheel shows \d+ days\.$/);
  assert.equal(lines[1], "Period logged on days 1 to 4.");
  assert.match(lines[2], /^Estimated fertile window: .+ – .+ \(days \d+ to \d+\)\.$/);
  assert.match(lines[3], /^Next period likely to start: .+ – .+ \(days \d+ to \d+\)\. Period expected in about \d+ days \(±\d+\)\.$/);
  assert.match(lines[4], /^4 days logged in this cycle\. Based on your last 2 cycles\.$/);
  assert.equal(lines[5], WHEEL_COPY.estimate);
  assert.match(WHEEL_COPY.estimate, /Not contraception/);
});

test("moving through the days: keys clamp to the wheel, other keys are left alone", () => {
  assert.equal(wheelKey("ArrowRight", 5, 30), 6);
  assert.equal(wheelKey("ArrowLeft", 1, 30), 1);
  assert.equal(wheelKey("ArrowUp", 30, 30), 30);
  assert.equal(wheelKey("PageUp", 27, 30), 30);
  assert.equal(wheelKey("PageDown", 10, 30), 3);
  assert.equal(wheelKey("Home", 10, 30), 1);
  assert.equal(wheelKey("End", 10, 30), 30);
  assert.equal(wheelKey("Tab", 10, 30), null);
  assert.equal(wheelKey("a", 10, 30), null);
});

test("a tap on the ring picks the day under it; the middle and the corners pick nothing", () => {
  const size = 200, r = 80, len = 28;
  assert.equal(wheelHit(101, 20, size, len, r), 1); // just right of 12 o'clock
  assert.equal(wheelHit(99, 20, size, len, r), 28); // just left of it
  assert.equal(wheelHit(180, 100, size, len, r), 8); // 3 o'clock: a quarter of the way round, start of day 8
  assert.equal(wheelHit(100, 180, size, len, r), 15); // 6 o'clock
  assert.equal(wheelHit(100, 100, size, len, r), null); // the centre text
  assert.equal(wheelHit(2, 2, size, len, r), null); // a corner
});

test("the wheel's wording is in the clinician review register", () => {
  const reg = fs.readFileSync(new URL("../../docs/CLINICIAN-REVIEW.md", import.meta.url), "utf8");
  for (const k of ["estimate", "window", "later", "predictedDay", "fertileDay", "legendFertile", "legendPredicted"]) assert.ok(reg.includes(WHEEL_COPY[k]), k);
  assert.ok(reg.includes("Period expected in about N days (±H)"));
});
