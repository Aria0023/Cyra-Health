import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { dueFromLmp, lmpBounds, pregProgress, weeksDaysLabel, toGoLabel, weekNote, noteSpan, WEEK_NOTES, PREG_COPY, FETAL_SOURCE_URL, isKickRun, kickAdd, kickUndo, kickStart, kickStop, kickEntry, foldKickTally, isKickSession, cleanKickSessions, kickMinutes, kickSessionFrom, KICK_SESSIONS_MAX, trimesterName } from "./pregnancy.js";
import { pregWeekFrom, dueDateBounds } from "./onboarding.js";
import { trimesterOf } from "./engine.js";
import { GSYM, SYM_FAMILY } from "./constants.js";

const plus = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const T = "2026-12-21";

test("dueFromLmp: the first day of the last period + 280 days", () => {
  assert.equal(dueFromLmp("2026-10-01", T), "2027-07-08");
  assert.equal(dueFromLmp("2026-01-01", "2026-03-01"), "2026-10-08");
  assert.equal(dueFromLmp("2027-06-01", "2027-07-01"), "2028-03-07"); // across 29 February 2028
  assert.equal(dueFromLmp("2028-02-29", "2028-03-10"), "2028-12-05"); // from a leap day
  assert.equal(dueFromLmp(T, T), plus(T, 280)); // today is allowed
});
test("dueFromLmp: malformed, future and implausibly old dates give null", () => {
  for (const bad of ["", undefined, null, "2026-13-01", "2026-02-30", "21/12/2026", 20261221]) assert.equal(dueFromLmp(bad, T), null);
  assert.equal(dueFromLmp(plus(T, 1), T), null);
  assert.equal(dueFromLmp(plus(T, -294), T), plus(T, -14)); // exactly two weeks past due: still in range
  assert.equal(dueFromLmp(plus(T, -295), T), null);
  assert.equal(dueFromLmp("1990-01-01", T), null);
  assert.equal(dueFromLmp("2026-10-01", "nope"), null);
});
test("dueFromLmp always lands inside the due-date field's own bounds, and lmpBounds matches", () => {
  const b = dueDateBounds(T), l = lmpBounds(T);
  assert.equal(l.max, T); assert.equal(l.min, plus(T, -294));
  assert.equal(dueFromLmp(l.min, T), b.min); assert.equal(dueFromLmp(l.max, T), b.max);
  for (let i = 0; i <= 294; i += 7) { const due = dueFromLmp(plus(T, -i), T); assert.ok(due >= b.min && due <= b.max); assert.ok(pregProgress(due, T)); }
});

test("pregProgress: weeks + days, trimester and days to go", () => {
  assert.deepEqual(pregProgress(plus(T, 280), T), { days: 0, week: 0, day: 0, trimester: "first", left: 280, leftWeeks: 40, leftDays: 0, over: 0 });
  const p = pregProgress(plus(T, 123), T); // 157 days in
  assert.deepEqual([p.week, p.day, p.trimester, p.leftWeeks, p.leftDays], [22, 3, "second", 17, 4]);
  assert.equal(weeksDaysLabel(p), "22 weeks + 3 days"); assert.equal(toGoLabel(p), "17 weeks and 4 days to go");
  const due = pregProgress(T, T);
  assert.deepEqual([due.week, due.day, due.left, due.over], [40, 0, 0, 0]); assert.equal(toGoLabel(due), "Due today"); assert.equal(weeksDaysLabel(due), "40 weeks + 0 days");
  assert.equal(toGoLabel(pregProgress(plus(T, 1), T)), "1 day to go");
  assert.equal(toGoLabel(pregProgress(plus(T, 7), T)), "1 week to go");
  assert.equal(weeksDaysLabel(pregProgress(plus(T, 272), T)), "1 week + 1 day");
});
test("pregProgress: past the due date stays calm for two weeks, then stops", () => {
  const o = pregProgress(plus(T, -3), T);
  assert.deepEqual([o.week, o.day, o.left, o.over, o.trimester], [40, 3, 0, 3, "third"]);
  assert.equal(toGoLabel(o), "3 days past your due date");
  assert.equal(toGoLabel(pregProgress(plus(T, -1), T)), "1 day past your due date");
  assert.equal(pregProgress(plus(T, -14), T).week, 42);
  assert.equal(pregProgress(plus(T, -15), T), null);
});
test("pregProgress: implausible and malformed dates give null; no date is guessed", () => {
  assert.equal(pregProgress(plus(T, 281), T), null);
  assert.equal(pregProgress("2030-01-01", T), null);
  for (const bad of ["", undefined, null, "2027-02-30", "2027-13-01"]) assert.equal(pregProgress(bad, T), null);
  assert.equal(pregProgress(T, ""), null);
  assert.equal(weeksDaysLabel(null), ""); assert.equal(toGoLabel(null), "");
});
test("pregProgress agrees with pregWeekFrom and trimesterOf on every day of a pregnancy, and no clock change shifts a day", () => {
  for (let d = -14; d <= 280; d++) {
    const due = plus(T, d), p = pregProgress(due, T);
    assert.equal(Math.max(1, Math.min(42, p.week)), pregWeekFrom(due, T));
    assert.equal(p.trimester, trimesterOf(p.week)); assert.equal(p.trimester, trimesterName(p.week));
    assert.equal(p.week * 7 + p.day, p.days);
  }
  // Spring and autumn clock changes (US and EU), and a leap day, between today and the due date.
  assert.equal(pregProgress("2026-03-09", "2026-03-07").left, 2);
  assert.equal(pregProgress("2026-11-02", "2026-10-31").left, 2);
  assert.equal(pregProgress("2027-03-29", "2027-03-27").left, 2);
  assert.equal(pregProgress("2028-03-01", "2028-02-28").left, 2);
  assert.equal(pregProgress("2027-03-01", "2027-02-28").left, 1);
});

test("weekNote: every week 0–42 has exactly one note, in bands, with no gaps or overlaps", () => {
  let next = 0;
  for (const [from, to, title, text] of WEEK_NOTES) { assert.equal(from, next); assert.ok(to >= from); assert.ok(title && text); next = to + 1; }
  assert.equal(next, 43);
  for (let w = 0; w <= 42; w++) assert.ok(weekNote(w));
  for (const bad of [-1, 43, 22.5, null, undefined, "22"]) assert.equal(weekNote(bad), null);
  assert.equal(noteSpan(weekNote(22)), "Week 22"); assert.equal(noteSpan(weekNote(24)), "Weeks 23 to 25"); assert.equal(noteSpan(null), "");
});
test("week notes: no fruit, no invented sizes, no promises; the sources are named and are U.S. government pages", () => {
  const all = WEEK_NOTES.map((r) => `${r[2]} ${r[3]}`).join(" ");
  assert.ok(!/\b(papaya|lemon|avocado|banana|mango|melon|watermelon|grape|plum|peach|pumpkin|size of an?)\b/i.test(all));
  assert.ok(!/\b(inch|inches|cm|centimet|ounce|oz|grams?)\b/i.test(all));
  assert.equal((all.match(/pounds|kilograms/g) || []).length, 2, "only the one weight the source gives (weeks 35 to 37)");
  assert.ok(!/\b(will be fine|nothing to worry|guarantee|always|never)\b/i.test(all));
  assert.equal(FETAL_SOURCE_URL, "https://womenshealth.gov/pregnancy/youre-pregnant-now-what/stages-pregnancy");
  for (const part of ["Written by Solia Health", "Office on Women's Health", "National Institute of Child Health and Human Development", "checked on 28 December 2026", "Neither has reviewed or endorsed"]) assert.ok(PREG_COPY.source.includes(part), part);
  assert.ok(!/encyclopedia|medlineplus/i.test(Object.values(PREG_COPY).filter((v) => typeof v === "string").join(" ")));
});
test("clinician register: every week note and the pregnancy copy that gives health guidance is listed", () => {
  const reg = fs.readFileSync(new URL("../../docs/CLINICIAN-REVIEW.md", import.meta.url), "utf8");
  for (const [, , title, text] of WEEK_NOTES) { assert.ok(reg.includes(title), title); assert.ok(reg.includes(text), text); }
  for (const k of ["source", "sourceOpen", "sourceLeaves", "over", "noteFoot", "dueEstimate", "lmpHow", "kickLead", "kickWarn"]) assert.ok(reg.includes(PREG_COPY[k]), k);
  for (const id of ["lgc", "nsb", "stf", "pal"]) assert.ok(reg.includes(GSYM[id]), id);
});
test("the pregnancy library's new symptoms have a colour family, and the reduced-movement line never reassures", () => {
  for (const id of ["lgc", "nsb", "stf", "pal"]) assert.ok(SYM_FAMILY[id], id);
  assert.ok(/call your maternity unit or care team straight away/.test(PREG_COPY.kickWarn));
  assert.ok(/never rely on this counter/.test(PREG_COPY.kickWarn));
});

test("timed kick count: a session from a running count, minutes floored and capped", () => {
  const start = new Date(2026, 11, 21, 9, 5, 0).getTime();
  assert.deepEqual(kickSessionFrom({ start, n: 10 }, start + 23 * 60000 + 59000), { at: "09:05", n: 10, mins: 23 });
  assert.deepEqual(kickSessionFrom({ start, n: 4 }, start + 30000), { at: "09:05", n: 4, mins: 0 });
  assert.equal(kickSessionFrom({ start, n: 12 }, start + 60000).n, 10);
  assert.equal(kickSessionFrom({ start, n: 0 }, start + 60000), null); // nothing counted: nothing saved
  assert.equal(kickSessionFrom(null, start), null);
  assert.equal(kickMinutes({ start, n: 1 }, start - 5000), 0); // the clock went backwards
  assert.equal(kickMinutes({ start, n: 1 }, start + 48 * 3600000), 720);
  assert.equal(PREG_COPY.kickDone({ at: "09:05", n: 10, mins: 23 }), "10 movements in 23 minutes");
  assert.equal(PREG_COPY.kickDone({ at: "09:05", n: 1, mins: 1 }), "1 movement in 1 minute (stopped early)");
  assert.equal(PREG_COPY.kickRunning(3, 12), "3 of 10 · 12 minutes");
});
test("timed kick count: only well-formed sessions are kept, the latest eight", () => {
  const ok = { at: "21:40", n: 10, mins: 35 };
  assert.ok(isKickSession(ok));
  for (const bad of [null, [], "x", { at: "24:00", n: 10, mins: 1 }, { at: "9:05", n: 10, mins: 1 }, { at: "09:05", n: 0, mins: 1 }, { at: "09:05", n: 11, mins: 1 }, { at: "09:05", n: 10, mins: -1 }, { at: "09:05", n: 10, mins: 721 }, { at: "09:05", n: 2.5, mins: 1 }]) assert.ok(!isKickSession(bad));
  assert.deepEqual(cleanKickSessions([ok, { at: "bad" }, { ...ok, extra: 1 }]), [ok, ok]);
  assert.deepEqual(cleanKickSessions(undefined), []);
  const many = Array.from({ length: 12 }, (_, i) => ({ at: `10:${String(i).padStart(2, "0")}`, n: 10, mins: i }));
  const kept = cleanKickSessions(many);
  assert.equal(kept.length, KICK_SESSIONS_MAX); assert.equal(kept[kept.length - 1].mins, 11);
});

/* ---------- kicks save as she taps (2026-12-21) ---------- */
const D = "2026-12-21";
const at9 = new Date(2026, 11, 21, 9, 5, 0).getTime();

test("kicks: each tap adds one to today's tally, seeded from what the day already holds", () => {
  assert.deepEqual(kickAdd(null, D, at9), { day: D, n: 1 });
  assert.deepEqual(kickAdd({ day: D, n: 4 }, D, at9), { day: D, n: 5 });
  // No tally yet, but today's entry has 6 kicks and one timed count: the tally starts from them
  const s = { at: "08:00", n: 10, mins: 12 };
  assert.deepEqual(kickAdd(null, D, at9, { n: 6, sessions: [s] }), { day: D, n: 7, sessions: [s] });
  // A tally from another day is never carried into today
  assert.deepEqual(kickAdd({ day: "2026-12-20", n: 30 }, D, at9), { day: D, n: 1 });
});

test("kicks: undo takes back one tap, never below zero, and steps a running count back too", () => {
  assert.deepEqual(kickUndo({ day: D, n: 3 }, D), { day: D, n: 2 });
  assert.deepEqual(kickUndo({ day: D, n: 0 }, D), { day: D, n: 0 });
  assert.deepEqual(kickUndo(null, D), { day: D, n: 0 });
  assert.deepEqual(kickUndo({ day: D, n: 3, run: { start: at9, n: 2 } }, D), { day: D, n: 2, run: { start: at9, n: 1 } });
  assert.deepEqual(kickUndo({ day: D, n: 3, run: { start: at9, n: 0 } }, D), { day: D, n: 2, run: { start: at9, n: 0 } });
});

test("kicks: a timed count lives in the tally, so it survives closing the app; the tenth tap ends it", () => {
  let t = kickStart({ day: D, n: 2 }, D, at9);
  assert.deepEqual(t, { day: D, n: 2, run: { start: at9, n: 0 } });
  assert.ok(isKickRun(t.run));
  assert.equal(kickStart(t, D, at9 + 5000), t); // already running: left as it is
  // "Closing the app": the tally goes through JSON and comes back the same
  t = JSON.parse(JSON.stringify(t));
  for (let i = 0; i < 9; i++) t = kickAdd(t, D, at9 + (i + 1) * 60000);
  assert.deepEqual(t.run, { start: at9, n: 9 });
  t = kickAdd(t, D, at9 + 14 * 60000 + 30000);
  assert.equal(t.run, undefined);
  assert.equal(t.n, 12);
  assert.deepEqual(t.sessions, [{ at: "09:05", n: 10, mins: 14 }]);
});

test("kicks: stopping early keeps what was counted; stopping with nothing counted keeps nothing", () => {
  const run = { start: at9, n: 3 };
  assert.deepEqual(kickStop({ day: D, n: 3, run }, D, at9 + 4 * 60000), { day: D, n: 3, sessions: [{ at: "09:05", n: 3, mins: 4 }] });
  assert.deepEqual(kickStop({ day: D, n: 0, run: { start: at9, n: 0 } }, D, at9 + 60000), { day: D, n: 0 });
  assert.deepEqual(kickStop({ day: D, n: 5 }, D, at9), { day: D, n: 5 });
  for (const bad of [null, [], { start: 0, n: 1 }, { start: at9, n: 10 }, { start: at9, n: -1 }, { start: "x", n: 1 }, { start: at9, n: 1.5 }]) assert.equal(isKickRun(bad), false);
});

test("kicks: the tally is written into the day's entry without touching the rest of it", () => {
  assert.deepEqual(kickEntry(undefined, { day: D, n: 3 }), { sym: {}, scales: {}, kicks: 3 });
  const entry = { sym: { nau: 2 }, scales: { fatigue: 4 }, kicks: 1, note: "tired", odor: "none" };
  const s = { at: "09:05", n: 10, mins: 14 };
  assert.deepEqual(kickEntry(entry, { day: D, n: 11, sessions: [s] }), { ...entry, kicks: 11, kickSessions: [s] });
  assert.deepEqual(entry.kicks, 1); // the entry passed in is not changed
  // Undo back to none: the count is 0 and no empty list is left behind
  assert.deepEqual(kickEntry({ ...entry, kickSessions: [s] }, { day: D, n: 0 }), { ...entry, kicks: 0 });
});

test("kicks: a tally left from an earlier day goes into that day's entry and never lowers it", () => {
  const log = { "2026-12-20": { sym: { nau: 1 }, scales: {}, kicks: 4 } };
  assert.equal(foldKickTally(log, null, D), log);
  assert.equal(foldKickTally(log, { day: D, n: 9 }, D), log); // today's tally is not folded
  assert.equal(foldKickTally(log, { day: "2026-12-20", n: 0 }, D), log); // nothing in it
  assert.deepEqual(foldKickTally(log, { day: "2026-12-20", n: 9 }, D)["2026-12-20"], { sym: { nau: 1 }, scales: {}, kicks: 9 });
  assert.deepEqual(foldKickTally(log, { day: "2026-12-20", n: 2 }, D)["2026-12-20"].kicks, 4);
  // A day with no entry gets a kick-only one; a count still running that day is not kept
  const s = { at: "21:00", n: 10, mins: 30 };
  assert.deepEqual(foldKickTally({}, { day: "2026-12-19", n: 12, sessions: [s], run: { start: at9, n: 4 } }, D), { "2026-12-19": { sym: {}, scales: {}, kicks: 12, kickSessions: [s] } });
});

test("kicks: the new lines are in the clinician review register", () => {
  const reg = fs.readFileSync(new URL("../../docs/CLINICIAN-REVIEW.md", import.meta.url), "utf8");
  for (const k of ["kickSaved", "kickKeep", "kickUndo"]) assert.ok(reg.includes(PREG_COPY[k]), k);
});

test("a stored kick tally comes back with its timed counts and a count still running", async () => {
  const { cleanKickTally } = await import("./pregnancy.js");
  const run = { start: 1766300000000, n: 3 };
  const sessions = [{ at: "09:15", n: 10, mins: 22 }];
  assert.deepEqual(cleanKickTally({ day: "2026-12-21", n: 14, sessions, run }), { day: "2026-12-21", n: 14, sessions, run });
  assert.deepEqual(cleanKickTally({ day: "2026-12-21", n: 2 }), { day: "2026-12-21", n: 2 });
  assert.deepEqual(cleanKickTally({ day: "2026-12-21", n: 2, sessions: "x", run: { start: "soon", n: 99 } }), { day: "2026-12-21", n: 2 });
  for (const bad of [null, undefined, "x", { day: 5, n: 1 }, { day: "2026-12-21", n: -1 }, { day: "2026-12-21", n: 1.5 }]) assert.equal(cleanKickTally(bad), null);
});
