import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PRENATAL } from "./constants.js";
import { RULES } from "./record.js";
import {
  ROADMAP, ROADMAP_IDS, roadmapItem, KIND_LABEL, windowDates, rangeLabel, dayLabel, timeLabel, planEntry, itemState, setPlan, clearPlan, setAppt,
  upcomingAppts, pastAppts, skippedAppts, buildIcs, foldLine, icsName, calendarEvent, planReminders, PLAN_NOTIFY, PLAN_COPY, DISCREET_TITLE, DISCREET_WINDOW, isTime,
} from "./schedule.js";

const DUE = "2027-06-01"; // week 0 day 0 = 2026-08-25
const item = (id) => roadmapItem(id);

test("every roadmap item has a unique id and a known kind", () => {
  assert.equal(ROADMAP.length, PRENATAL.flatMap((g) => g.items).length);
  assert.equal(new Set(ROADMAP_IDS).size, ROADMAP.length);
  for (const m of ROADMAP) { assert.match(m.id, /^[a-z0-9-]+$/); assert.ok(KIND_LABEL[m.kind], m.id); }
});

test("windowDates: the usual weeks as her own dates, both ends included", () => {
  assert.deepEqual(windowDates(item("anatomy-scan"), DUE), { from: "2026-12-29", to: "2027-02-01" }); // weeks 18–22
  assert.deepEqual(windowDates(item("rhogam"), DUE), { from: "2027-03-09", to: "2027-03-15" }); // week 28: that whole week
  assert.equal(windowDates(item("folate-vaccines"), DUE), null); // any week: no dates
  assert.equal(windowDates(item("postpartum-visit"), DUE), null); // after birth: the day isn't known
  assert.equal(windowDates(item("anatomy-scan"), ""), null);
  assert.equal(windowDates(item("anatomy-scan"), "2027-02-30"), null);
});
test("windowDates across a leap day and a clock change keeps whole days", () => {
  const w = windowDates(item("first-visit"), "2028-10-01"); // week 0 = 2027-12-26; weeks 8–10 span 29 Feb 2028
  assert.deepEqual(w, { from: "2028-02-20", to: "2028-03-11" });
  const us = windowDates(item("glucose-screen"), "2027-06-01"); // weeks 24–28, over the March clock change
  assert.deepEqual(us, { from: "2027-02-09", to: "2027-03-15" });
});

test("labels: date ranges, a day and a time", () => {
  assert.equal(rangeLabel("2027-03-03", "2027-03-31"), "3\u201331 March");
  assert.equal(rangeLabel("2027-02-24", "2027-03-09"), "24 February \u2013 9 March");
  assert.equal(rangeLabel("2026-12-28", "2027-01-03"), "28 December 2026 \u2013 3 January 2027");
  assert.equal(rangeLabel("2027-03-03", "2027-03-03"), "3 March");
  assert.equal(rangeLabel("x", "2027-03-03"), "");
  assert.equal(dayLabel("2027-03-03"), "3 March 2027");
  assert.equal(timeLabel("14:30"), "2:30 pm"); assert.equal(timeLabel("00:05"), "12:05 am"); assert.equal(timeLabel("12:00"), "12:00 pm"); assert.equal(timeLabel("25:00"), "");
  assert.ok(isTime("09:00") && !isTime("9:00") && !isTime("24:00"));
});

test("itemState: her own mark first; nothing is ever marked done for her", () => {
  const m = item("anatomy-scan"); // weeks 18–22
  assert.equal(itemState(m, 10, null), "later");
  assert.equal(itemState(m, 14, null), "soon");
  assert.equal(itemState(m, 20, null), "now");
  assert.equal(itemState(m, 30, null), "open"); // past its window and unmarked: never "done"
  assert.equal(itemState(m, null, null), "later"); // no due date
  assert.equal(itemState(m, 30, { date: "2027-01-10", status: "done" }), "done");
  assert.equal(itemState(m, 20, { date: "2027-01-10", status: "skip" }), "skip");
  assert.equal(itemState(m, 10, { date: "2027-01-10" }), "sched");
  assert.equal(itemState(m, null, { date: "2027-01-10", status: "done" }), "done");
});

test("setPlan / clearPlan: one entry per item, each change replaces the last, and every result is a valid record value", () => {
  const opts = { todayIso: "2027-01-05", newId: 77 };
  let a = setPlan([], "anatomy-scan", { status: "sched", date: "2027-01-12", time: "14:30" }, opts);
  assert.deepEqual(a, [{ id: 77, date: "2027-01-12", who: "", note: "Anatomy scan", plan: "anatomy-scan", time: "14:30" }]);
  assert.deepEqual(RULES.appts(a, "appts"), []);
  a = setPlan(a, "anatomy-scan", { status: "done", date: "2027-01-12" }, opts);
  assert.equal(a.length, 1); assert.equal(a[0].status, "done"); assert.equal(a[0].id, 77); assert.ok(!("time" in a[0]));
  assert.deepEqual(RULES.appts(a, "appts"), []);
  a = setPlan(a, "anatomy-scan", { status: "skip" }, opts);
  assert.equal(a[0].status, "skip"); assert.equal(a[0].date, "2027-01-05"); // the day she skipped it
  assert.deepEqual(RULES.appts(a, "appts"), []);
  assert.deepEqual(clearPlan(a, "anatomy-scan"), []); // a skip is reversible
  // Other appointments are left alone, and a bad request changes nothing
  const mine = [{ id: 1, date: "2027-02-01", who: "Dr Lee", note: "" }];
  const b = setPlan(mine, "tdap", { status: "sched", date: "2027-03-20" }, opts);
  assert.equal(b.length, 2); assert.deepEqual(b[0], mine[0]);
  assert.equal(setPlan(mine, "not-an-item", { status: "done", date: "2027-01-01" }, opts), mine);
  assert.equal(setPlan(mine, "tdap", { status: "sched", date: "2027-02-30" }, opts), mine);
  assert.equal(setPlan(mine, "tdap", { status: "sched", date: "2027-03-20", time: "7pm" }, opts)[1].time, undefined);
  assert.equal(planEntry(b, "tdap").date, "2027-03-20"); assert.equal(planEntry(b, "rsv"), null);
});

test("setAppt and the lists: done and skipped leave Upcoming; skipped is never Past; older records still read", () => {
  const appts = [{ id: 1, date: "2027-01-20", who: "Dr Lee", note: "" }, { id: 2, date: "2027-01-10", who: "", note: "" }, { id: 3, date: "2026-12-01", who: "", note: "ok" }];
  const today = "2027-01-05";
  assert.deepEqual(upcomingAppts(appts, today).map((a) => a.id), [2, 1]);
  assert.deepEqual(pastAppts(appts, today).map((a) => a.id), [3]);
  let x = setAppt(appts, 2, { status: "done", date: "2027-01-05" });
  assert.deepEqual(upcomingAppts(x, today).map((a) => a.id), [1]); assert.deepEqual(pastAppts(x, today).map((a) => a.id), [2, 3]);
  x = setAppt(x, 1, { status: "skip" });
  assert.deepEqual(upcomingAppts(x, today), []); assert.deepEqual(skippedAppts(x).map((a) => a.id), [1]); assert.ok(!pastAppts(x, today).some((a) => a.id === 1));
  x = setAppt(x, 1, { status: null }); // put back
  assert.deepEqual(upcomingAppts(x, today).map((a) => a.id), [1]); assert.ok(!("status" in x.find((a) => a.id === 1)));
  x = setAppt(x, 1, { date: "2027-01-22", time: "09:15" });
  assert.equal(x.find((a) => a.id === 1).time, "09:15"); assert.deepEqual(RULES.appts(x, "appts"), []);
  assert.equal(setAppt(x, 1, { time: null }).find((a) => a.id === 1).time, undefined);
  // a roadmap skip doesn't show in the appointment list's "Set aside"
  assert.deepEqual(skippedAppts(setPlan([], "tdap", { status: "skip" }, { todayIso: today })), []);
});

test("record validation: status, time and plan are optional and checked", () => {
  const ok = { date: "2027-01-01", who: "", note: "" };
  assert.deepEqual(RULES.appts([ok], "appts"), []); // an older record
  assert.equal(RULES.appts([{ ...ok, status: "maybe" }], "appts").length, 1);
  assert.equal(RULES.appts([{ ...ok, time: "9am" }], "appts").length, 1);
  assert.equal(RULES.appts([{ ...ok, plan: "made-up" }], "appts").length, 1);
  assert.deepEqual(RULES.planRemind(undefined, "planRemind"), []); assert.deepEqual(RULES.planRemind(true, "planRemind"), []);
  assert.equal(RULES.planRemind("yes", "planRemind").length, 1);
});

test("buildIcs: an all-day event, escaped text, CRLF lines, and the day after as the end", () => {
  const ics = buildIcs({ uid: "appt-1", title: "Scan; with Dr Lee, 2pm\nbring notes \\ card", date: "2027-02-28", stampMs: Date.UTC(2027, 0, 5, 8, 9, 10) });
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n") && ics.endsWith("END:VCALENDAR\r\n"));
  assert.ok(!/[^\r]\n/.test(ics), "every line ends CRLF");
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20270228\r\nDTEND;VALUE=DATE:20270301\r\n"));
  assert.ok(ics.includes("DTSTAMP:20270105T080910Z"));
  assert.ok(ics.includes("SUMMARY:Scan\\; with Dr Lee\\, 2pm\\nbring notes \\\\ card"));
  assert.ok(ics.includes("UID:appt-1@solia-health.app"));
  assert.ok(ics.includes("BEGIN:VALARM") && ics.includes("TRIGGER:-PT15H"));
});
test("buildIcs: a timed event is written without a time zone, so it stays at that clock time across a clock change", () => {
  const ics = buildIcs({ uid: "a", title: "Appointment", date: "2027-03-14", time: "14:30", stampMs: 0 }); // the US clock-change day
  assert.ok(ics.includes("DTSTART:20270314T143000\r\nDTEND:20270314T153000\r\n"));
  assert.ok(!/DTSTART[^\r]*Z\r/.test(ics) && !ics.includes("TZID"));
  assert.ok(ics.includes("TRIGGER:-P1D"));
  assert.ok(buildIcs({ uid: "a", title: "x", date: "2027-03-14", time: "23:30", stampMs: 0 }).includes("DTEND:20270314T235900"));
});
test("buildIcs: a window runs several days, has no alarm when asked, and bad input gives null", () => {
  const ics = buildIcs({ uid: "w", title: "Reminder", date: "2026-12-29", endDate: "2027-02-01", alarm: false, stampMs: 0 });
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20261229\r\nDTEND;VALUE=DATE:20270202\r\n")); assert.ok(!ics.includes("VALARM"));
  assert.equal(buildIcs({ uid: "w", title: "x", date: "2027-02-30", stampMs: 0 }), null);
  assert.equal(buildIcs({ uid: "w", title: "x", date: "2027-02-20" }), null);
  assert.equal(buildIcs({ uid: "w", date: "2027-02-20", stampMs: 0 }).includes(`SUMMARY:${DISCREET_TITLE}`), true);
});
test("foldLine: no line over 75 bytes, never splitting a character", () => {
  const long = `SUMMARY:${"é".repeat(60)}`; // 128 bytes
  const folded = foldLine(long).split("\r\n");
  assert.ok(folded.length > 1);
  for (const l of folded) assert.ok(new TextEncoder().encode(l).length <= 75);
  assert.equal(folded.map((l, i) => (i ? l.slice(1) : l)).join(""), long);
  assert.equal(foldLine("SUMMARY:short"), "SUMMARY:short");
});

test("calendarEvent: discreet unless she asks for the real name; a window when nothing is scheduled", () => {
  const entry = { id: 5, date: "2027-01-12", time: "14:30", who: "", note: "Anatomy scan", plan: "anatomy-scan" };
  assert.deepEqual(calendarEvent({ entry, item: item("anatomy-scan"), dueIso: DUE }), { uid: calendarEvent({ entry, item: item("anatomy-scan"), dueIso: DUE }).uid, title: "Appointment", date: "2027-01-12", time: "14:30" });
  assert.equal(calendarEvent({ entry, item: item("anatomy-scan"), named: true }).title, "Anatomy scan");
  assert.equal(calendarEvent({ entry: { id: 9, date: "2027-01-12", who: "Dr Lee", note: "" }, named: true }).title, "Dr Lee");
  assert.equal(calendarEvent({ entry: { id: 9, date: "2027-01-12", who: "", note: "" }, named: true }).title, "Appointment");
  assert.ok(!/anatomy|scan/i.test(calendarEvent({ entry, item: item("anatomy-scan"), dueIso: DUE }).uid), "the id never carries the item name");
  const w = calendarEvent({ item: item("anatomy-scan"), dueIso: DUE });
  assert.ok(!/anatomy|scan/i.test(w.uid));
  assert.deepEqual(w, { uid: w.uid, title: DISCREET_WINDOW, date: "2026-12-29", endDate: "2027-02-01", alarm: false });
  assert.equal(calendarEvent({ item: item("anatomy-scan"), dueIso: DUE, named: true }).title, "Anatomy scan (usual window)");
  assert.equal(calendarEvent({ item: item("anatomy-scan"), dueIso: "" }), null);
  assert.equal(icsName("2027-01-12"), "solia-health-calendar-2027-01-12.ics");
});

test("planReminders: off sends nothing; the day before a scheduled thing; never for done or skipped", () => {
  const now = new Date(2027, 0, 5, 10, 0).getTime();
  const appts = [{ id: 1, date: "2027-01-20", who: "", note: "" }, { id: 2, date: "2027-01-22", who: "", note: "", status: "done" }, { id: 3, date: "2027-01-25", who: "", note: "", status: "skip" }, { id: 4, date: "2027-01-06", who: "", note: "" }];
  assert.deepEqual(planReminders({ on: false, appts, nowMs: now }), []);
  const r = planReminders({ on: true, appts, stage: "periods", hm: [9, 0], nowMs: now });
  assert.deepEqual(r, [{ id: PLAN_NOTIFY.baseId, atMs: new Date(2027, 0, 19, 9, 0).getTime(), body: PLAN_NOTIFY.sched }]); // id 4's reminder time (5 Jan 09:00) has passed
  assert.equal(new Date(planReminders({ on: true, appts: [appts[0]], nowMs: now })[0].atMs).getHours(), 18); // no reminder time set: 18:00
});
test("planReminders: roadmap items she hasn't marked remind when their time opens and before it passes; marked ones never", () => {
  const now = new Date(2026, 11, 20, 10, 0).getTime(); // before the anatomy scan window (29 Dec – 1 Feb)
  const all = planReminders({ on: true, appts: [], dueIso: DUE, stage: "preg", hm: [9, 0], nowMs: now });
  assert.equal(all.length, PLAN_NOTIFY.max);
  assert.deepEqual(all.map((x) => x.id), all.map((_, i) => PLAN_NOTIFY.baseId + i));
  assert.ok(all.every((x, i) => x.atMs > now && (i === 0 || x.atMs > all[i - 1].atMs)));
  assert.equal(all[0].atMs, new Date(2026, 11, 29, 9, 0).getTime()); assert.equal(all[0].body, PLAN_NOTIFY.opens);
  assert.ok(all.some((x) => x.atMs === new Date(2027, 0, 29, 9, 0).getTime() && x.body === PLAN_NOTIFY.closing)); // 3 days before 1 Feb
  const skipped = setPlan([], "anatomy-scan", { status: "skip" }, { todayIso: "2026-12-20" });
  const after = planReminders({ on: true, appts: skipped, dueIso: DUE, stage: "preg", hm: [9, 0], nowMs: now });
  assert.ok(!after.some((x) => x.atMs === new Date(2026, 11, 29, 9, 0).getTime()));
  // Not in pregnancy, or with no due date: no roadmap reminders at all
  assert.deepEqual(planReminders({ on: true, appts: [], dueIso: DUE, stage: "periods", nowMs: now }), []);
  assert.deepEqual(planReminders({ on: true, appts: [], dueIso: "", stage: "preg", nowMs: now }), []);
});
test("the words on a notification and the default calendar title never name what it is", () => {
  const names = [...ROADMAP.map((m) => m.label), "scan", "vaccine", "pregnan", "visit", "test", "period"];
  for (const body of [PLAN_NOTIFY.sched, PLAN_NOTIFY.opens, PLAN_NOTIFY.closing, PLAN_NOTIFY.title, DISCREET_TITLE, DISCREET_WINDOW]) for (const n of names) assert.ok(!body.toLowerCase().includes(n.toLowerCase()), `${body} / ${n}`);
});

test("the copy is calm, defers to her care team, and is listed for clinician review", () => {
  assert.match(PLAN_COPY.wins, /care team's schedule wins/);
  assert.ok(!/overdue|late|missed|you should|must/i.test(PLAN_COPY.open));
  assert.match(PLAN_COPY.whereNote, /not medical advice/);
  const reg = fs.readFileSync(new URL("../../docs/CLINICIAN-REVIEW.md", import.meta.url), "utf8");
  for (const k of ["wins", "open", "wherePlain", "whereNote", "remindHow"]) assert.ok(reg.includes(PLAN_COPY[k]), k);
});
test("no outbound builder reads the plan fields, and the calendar and reminder code makes no request", () => {
  const src = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8");
  assert.ok(!/fetch\(|apiFetch|apiPost|XMLHttpRequest|sendBeacon/.test(src("./schedule.js")));
  for (const f of ["./aiSummary.js", "./partner.js", "./clinicianSummary.js", "./visitReport.js", "./detailedReport.js"]) assert.ok(!/\bappts\b|planRemind/.test(src(f)), f);
});
