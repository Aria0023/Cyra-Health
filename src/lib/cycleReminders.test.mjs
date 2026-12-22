import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cycleReminders, homeNotes, cleanCycleRemind, cycleRemindOffered, validateCycleRemind, CYCLE_REMIND_DEFAULT, CYCLE_REMIND_COPY, CYCLE_NOTIFY, CYCLE_NOTIFY_IDS, PERIOD_AHEAD, FERTILE_AHEAD, isTime } from "./cycleReminders.js";
import { predict, insights, addDays, localDay } from "./engine.js";
import { PERSISTED, RECORD, RULES } from "./record.js";
import { PLAN_NOTIFY } from "./schedule.js";

const TODAY = "2026-06-15";
const nowAt = (iso, h, m = 0) => { const d = new Date(iso + "T12:00:00"); d.setHours(h, m, 0, 0); return d.getTime(); };
/* A prediction from the real engine: periods began 28 days apart, the last one `since` days before TODAY. */
const predFor = (since, stage = "periods") => {
  const days = [];
  for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) days.push({ date: addDays(TODAY, -since - c * 28 + k), period: true, flow: "med", sym: {} });
  return predict(insights(days, [], TODAY), null, { today: TODAY, stage });
};
const ON = (over = {}) => ({ period: { on: true, days: 2, time: "09:00" }, fertile: { on: true, days: 1, time: "08:30" }, pill: { on: true, time: "21:15" }, detail: false, ...over });

test("defaults: all three off, discreet; a stored value is cleaned to known shapes", () => {
  const d = cleanCycleRemind(undefined);
  assert.deepEqual(d, JSON.parse(JSON.stringify(CYCLE_REMIND_DEFAULT)));
  assert.equal(d.period.on || d.fertile.on || d.pill.on || d.detail, false);
  const c = cleanCycleRemind({ period: { on: "yes", days: 9, time: "25:00" }, fertile: { on: true, days: 3, time: "07:05" }, pill: { on: true, time: "9:00" }, detail: 1, extra: 1 });
  assert.deepEqual(c, { period: { on: false, days: 2, time: "09:00" }, fertile: { on: true, days: 3, time: "07:05" }, pill: { on: true, time: "09:00" }, detail: false });
  assert.ok(isTime("00:00") && isTime("23:59") && !isTime("24:00") && !isTime("7:00"));
  assert.ok(PERIOD_AHEAD.includes(CYCLE_REMIND_DEFAULT.period.days) && FERTILE_AHEAD.includes(CYCLE_REMIND_DEFAULT.fertile.days));
});

test("record: cycleRemind is a record key in backups, checked by its clean function", () => {
  assert.ok(PERSISTED.includes("cycleRemind") && RECORD.includes("cycleRemind"));
  assert.deepEqual(RULES.cycleRemind(undefined, "cycleRemind"), []);
  assert.deepEqual(RULES.cycleRemind(cleanCycleRemind(ON()), "cycleRemind"), []);
  assert.equal(RULES.cycleRemind({ period: true }, "cycleRemind").length, 1);
  assert.equal(validateCycleRemind("x", "cycleRemind").length, 1);
});

test("who is offered what: never pregnancy, never after menopause; fertile only in My Cycle; pill only with Pill", () => {
  assert.deepEqual(cycleRemindOffered({ stage: "periods", contra: "Pill" }), { period: true, fertile: true, pill: true });
  assert.deepEqual(cycleRemindOffered({ stage: "periods", contra: "None" }), { period: true, fertile: true, pill: false });
  assert.deepEqual(cycleRemindOffered({ stage: "peri", contra: "Pill" }), { period: true, fertile: false, pill: true });
  assert.deepEqual(cycleRemindOffered({ stage: "peri", isMeno: true, contra: "Pill" }), { period: false, fertile: false, pill: false });
  assert.deepEqual(cycleRemindOffered({ stage: "preg", contra: "Pill" }), { period: false, fertile: false, pill: false });
  const all = ON();
  assert.deepEqual(cycleReminders({ prefs: all, pred: predFor(5), stage: "preg", contra: "Pill", nowMs: nowAt(TODAY, 6) }), { once: [], daily: null });
  assert.deepEqual(homeNotes({ prefs: all, pred: predFor(5), stage: "preg", contra: "Pill", todayIso: TODAY, nowHm: "23:00" }), []);
});

test("off sends nothing; on uses the engine's own dates, at her time, only while still ahead", () => {
  const pred = predFor(5); // day 6: fertile window and next period both ahead
  assert.deepEqual(cycleReminders({ prefs: undefined, pred, stage: "periods", contra: "Pill", nowMs: nowAt(TODAY, 6) }), { once: [], daily: null });
  const r = cycleReminders({ prefs: ON(), pred, stage: "periods", contra: "Pill", nowMs: nowAt(TODAY, 6) });
  const per = r.once.find((x) => x.kind === "period"), fer = r.once.find((x) => x.kind === "fertile");
  assert.equal(per.atMs, nowAt(addDays(pred.fromIso, -2), 9)); assert.equal(per.id, CYCLE_NOTIFY.period);
  assert.equal(fer.atMs, nowAt(addDays(pred.fertileFromIso, -1), 8, 30)); assert.equal(fer.id, CYCLE_NOTIFY.fertile);
  assert.deepEqual(r.daily, { id: CYCLE_NOTIFY.pill, hour: 21, minute: 15, body: CYCLE_NOTIFY.discreet });
  // a moment already past is not scheduled
  const late = cycleReminders({ prefs: ON(), pred, stage: "periods", nowMs: nowAt(addDays(pred.fromIso, -2), 9, 1) });
  assert.ok(!late.once.some((x) => x.kind === "period"));
  // no prediction: nothing for period or fertile, the pill still runs
  const none = cycleReminders({ prefs: ON(), pred: null, stage: "periods", contra: "Pill", nowMs: nowAt(TODAY, 6) });
  assert.deepEqual(none.once, []); assert.ok(none.daily);
  // inside or past the likely range: no "coming" reminder
  const inWin = predFor(28);
  assert.notEqual(inWin.state, "upcoming");
  assert.ok(!cycleReminders({ prefs: ON(), pred: inWin, stage: "periods", nowMs: nowAt(TODAY, 6) }).once.some((x) => x.kind === "period"));
  // perimenopause: period yes, fertile never
  const peri = cycleReminders({ prefs: ON(), pred: predFor(5, "peri"), stage: "peri", nowMs: nowAt(TODAY, 6) });
  assert.ok(!peri.once.some((x) => x.kind === "fertile"));
});

test("lock-screen words: discreet unless she ticks detail; the fertile words always say not contraception", () => {
  const pred = predFor(5);
  const quiet = cycleReminders({ prefs: ON(), pred, stage: "periods", contra: "Pill", nowMs: nowAt(TODAY, 6) });
  for (const n of [...quiet.once, quiet.daily]) assert.equal(n.body, "A note from Solia.");
  const loud = cycleReminders({ prefs: ON({ detail: true }), pred, stage: "periods", contra: "Pill", nowMs: nowAt(TODAY, 6) });
  assert.equal(loud.once.find((x) => x.kind === "period").body, "Your period is likely in about 2 days. An estimate.");
  assert.equal(loud.once.find((x) => x.kind === "fertile").body, "Your estimated fertile window begins in about 1 day. An estimate, not contraception.");
  assert.equal(loud.daily.body, "Time for today's pill.");
  assert.match(CYCLE_REMIND_COPY.fertileSub, /not contraception/);
  assert.match(CYCLE_REMIND_COPY.fertileNote(TODAY), /not contraception/);
  for (const s of [CYCLE_REMIND_COPY.short.fertile(2), CYCLE_REMIND_COPY.fertileNote(TODAY), CYCLE_REMIND_COPY.fertileSub]) assert.ok(!/\bsafe\b|unsafe|protected/i.test(s));
});

test("Home notes: period and fertile inside their days-ahead; the pill from her time until today's answer", () => {
  const pred = predFor(5);
  const ctx = { prefs: ON(), pred, stage: "periods", contra: "Pill" };
  assert.deepEqual(homeNotes({ ...ctx, todayIso: TODAY, nowHm: "08:00" }), []);
  const two = homeNotes({ ...ctx, todayIso: addDays(pred.fromIso, -2), pred: { ...pred }, nowHm: "08:00" });
  assert.deepEqual(two.map((n) => n.kind), ["period"]); assert.match(two[0].text, /^Period likely /);
  assert.deepEqual(homeNotes({ ...ctx, todayIso: addDays(pred.fromIso, -3), nowHm: "08:00" }).filter((n) => n.kind === "period"), []);
  assert.deepEqual(homeNotes({ ...ctx, todayIso: pred.fromIso, nowHm: "08:00" }).filter((n) => n.kind === "period"), []);
  const f = homeNotes({ ...ctx, todayIso: addDays(pred.fertileFromIso, -1), nowHm: "08:00" });
  assert.deepEqual(f.map((n) => n.kind), ["fertile"]);
  assert.deepEqual(homeNotes({ ...ctx, todayIso: TODAY, nowHm: "21:15" }), [{ kind: "pill", text: CYCLE_REMIND_COPY.pillNote, action: "checkin" }]);
  assert.deepEqual(homeNotes({ ...ctx, todayIso: TODAY, nowHm: "21:14" }), []);
  for (const a of ["taken", "late", "missed"]) assert.deepEqual(homeNotes({ ...ctx, todayIso: TODAY, pillToday: a, nowHm: "23:00" }), []);
  assert.deepEqual(homeNotes({ ...ctx, contra: "None", todayIso: TODAY, nowHm: "23:00" }), []);
});

test("ids never collide with the other notifications; the file sends nothing and is not in any payload builder", () => {
  for (const id of CYCLE_NOTIFY_IDS) assert.ok(id >= 4000 && (id < PLAN_NOTIFY.baseId || id >= PLAN_NOTIFY.baseId + PLAN_NOTIFY.max));
  const src = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
  assert.ok(!/fetch\(|apiPost|apiFetch|XMLHttpRequest|sendBeacon/.test(src("./cycleReminders.js")));
  for (const f of ["./aiSummary.js", "./partner.js", "./providerReport.js", "./usage.js"]) assert.ok(!/cycleRemind/.test(src(f)), f);
  assert.equal(typeof localDay(), "string");
});
