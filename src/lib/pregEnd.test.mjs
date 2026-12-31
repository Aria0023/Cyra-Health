/* "My pregnancy has ended" (lib/pregEnd.js, spec §3.5q). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as P from "./pregEnd.js";
import { insights, predict, whyNoPrediction, cycleSummary, addDays } from "./engine.js";
import { heroModel } from "./home.js";
import { buildSummary, checkSummary, chatBody, summaryLines } from "./aiSummary.js";
import { summaryModel } from "./clinicianSummary.js";
import { reportModel } from "./providerReport.js";
import { cyclesFrom, PERSISTED, NOT_IN_BACKUP, DEVICE_ONLY } from "./record.js";
import { planReminders, ROADMAP_IDS } from "./schedule.js";
import { shareMessage, PARTNER_IDS } from "./partner.js";
import { tapBody } from "./shopTaps.js";
import { shopCategories, SHOP_ITEMS } from "./shop.js";
import { cleanAiChat, cleanAiWeekly } from "./aiFeatures.js";

const T = "2026-12-24";
const answers = { stage: "Pregnant", stages: ["Pregnant"], preg: "Currently", dueDate: "2027-05-10", cycleLen: "24–31 days", lastPeriod: "2026-08-03", goals: ["Sleep better"] };
const period = (start, n = 4) => Array.from({ length: n }, (_, i) => ({ date: addDays(start, i), period: true, flow: "med", sym: {}, scales: {} }));
const before = [...period("2026-06-08"), ...period("2026-07-06"), ...period("2026-08-03")];
const ins = (days, cuts) => insights(days, [], new Date(`${T}T12:00:00`), { cuts });
const opt = { stage: "periods", today: T };

test("ending: quiet My Cycle, the due date and 'currently pregnant' cleared, everything else kept", () => {
  const r = P.endPregnancy({ answers, ended: "2026-12-10", todayIso: T });
  assert.deepEqual([r.stage, r.stageName], ["periods", "My Cycle"]);
  assert.deepEqual(r.pregEnd.cuts, ["2026-12-10"]);
  assert.equal(r.answers.dueDate, ""); assert.equal(r.answers.preg, null); assert.equal(r.answers.stage, null); assert.deepEqual(r.answers.stages, []);
  assert.deepEqual(r.answers.goals, answers.goals);
  assert.ok(P.isQuiet(r.pregEnd, "periods")); assert.ok(!P.isQuiet(P.markChosen(r.pregEnd), "periods"));
  assert.deepEqual(P.cleanPregEnd(r.pregEnd), r.pregEnd);
  // no date, a future date or a very old one: today
  for (const ended of ["", "2027-01-01", "2020-01-01", "x"]) assert.deepEqual(P.endPregnancy({ answers, ended, todayIso: T }).pregEnd.cuts, [T]);
  assert.equal(P.endPregnancy({ answers: null, todayIso: T }).answers, null);
});

test("undo puts the due date and answers back and drops only this ending", () => {
  const first = P.closeEnd(P.endPregnancy({ answers, ended: "2026-03-01", todayIso: "2026-03-02" }).pregEnd);
  const r = P.endPregnancy({ pregEnd: first, answers, todayIso: T });
  const u = P.undoEnd({ pregEnd: P.hideEnd(r.pregEnd), answers: { ...r.answers, goals: ["Feel calmer"] } });
  assert.deepEqual([u.stage, u.stageName], ["preg", "Pregnancy"]);
  assert.deepEqual(u.answers, { ...answers, goals: ["Feel calmer"] });
  assert.deepEqual(u.pregEnd, { cuts: ["2026-03-01"], open: null });
  assert.equal(P.undoEnd({ pregEnd: P.endPregnancy({ answers, todayIso: T }).pregEnd }).pregEnd, null);
  assert.equal(P.undoEnd({ pregEnd: first }), null);
});

test("no prediction, cycle day or lateness from periods before the ending, nor from the sign-up answer", () => {
  const cuts = ["2026-12-10"];
  for (const i of [ins(before, cuts), ins([], cuts)]) {
    assert.equal(predict(i, answers, opt), null);
    assert.deepEqual(whyNoPrediction(i, answers, opt), { kind: "waiting" });
    assert.deepEqual(whyNoPrediction(i, answers, { ...opt, stage: "peri" }), { kind: "waiting" });
  }
  assert.equal(cycleSummary(ins(before, cuts), {}, T).current, null);
  assert.equal(ins(before, cuts).cycles.length, 2, "earlier cycles are kept in her history");
  // a new period: predictions start from it, and the pregnancy is never counted as a cycle
  const after = ins([...before, ...period("2026-12-20")], cuts);
  assert.deepEqual(after.cycles.map((c) => c.start), ["2026-06-08", "2026-07-06"]);
  const p = predict(after, answers, opt);
  assert.equal(p.cycleDay, 5); assert.notEqual(p.state, "later"); assert.notEqual(p.basis, "logged");
  // with no ending, nothing changes
  assert.equal(whyNoPrediction(ins(before, []), answers, opt).kind, "long");
  assert.deepEqual(cyclesFrom(before, cuts).filter((c) => c.next == null), []);
});

test("Home: a still line; never a wheel, a period prompt or a peri link", () => {
  for (const [ctx, line] of [[{ quiet: true }, P.END_COPY.homeQuiet], [{ predWhy: { kind: "waiting" } }, P.END_COPY.homeWaiting]]) {
    const h = heroModel({ stage: "periods", todayIso: T, ...ctx });
    assert.deepEqual([h.kind, h.line, h.action, h.plain], ["calm", line, null, true]);
  }
});

test("the AI summary says nothing about it and has no cycle day from before", () => {
  const s = buildSummary({ stage: "periods", stageName: "My Cycle", entries: before, todayIso: T, cuts: ["2026-08-20"] });
  assert.deepEqual(checkSummary(s), []);
  assert.doesNotMatch(JSON.stringify(s) + JSON.stringify(summaryLines(s)), /pregnan|ended|loss|2026/i);
  assert.ok(!s.cycles || s.cycles.currentCycleDay == null);
  // texts from before are set aside: kept, never sent as history
  const old = cleanAiChat([{ role: "me", text: "baby?" }].map(P.setAside));
  assert.equal(old[0].old, true);
  assert.deepEqual(chatBody({ summary: s, question: "q", history: old }).history, []);
  assert.deepEqual(P.bringBack(old[0]), { role: "me", text: "baby?" });
  assert.equal(cleanAiWeekly(P.setAside({ writeup: "w", ask: null, day: T })).old, true);
  assert.equal(P.setAside(null), null);
});

test("reports: no running cycle across it and no word about it", () => {
  const cuts = ["2026-08-20"];
  const sum = summaryModel({ days: before, today: T, cuts });
  assert.equal(sum.cycles.current, null);
  const rep = reportModel({ days: before, today: T, months: 6, cuts });
  assert.doesNotMatch(JSON.stringify(rep), /pregnancy (has )?ended|still open/i);
});

test("the partner message and a Shop tap carry nothing about it", () => {
  assert.doesNotMatch(JSON.stringify(shareMessage({ pick: PARTNER_IDS, pred: null })), /pregnan|ended/i);
  assert.deepEqual(Object.keys(tapBody("prenatal") || {}), ["productId"]);
});

test("reminders: none of the roadmap's are left; her own appointment's stays", () => {
  const appts = [{ id: 1, plan: ROADMAP_IDS[0], date: "2027-01-10" }, { id: 2, date: "2027-01-20", who: "Dr A" }];
  const now = Date.parse(`${T}T12:00:00`);
  assert.ok(planReminders({ on: true, appts, dueIso: "2027-05-10", stage: "preg", nowMs: now }).length > 2);
  const left = planReminders({ on: true, appts: P.apptsFor(appts, "periods"), dueIso: "", stage: "periods", nowMs: now });
  assert.equal(left.length, 1);
  assert.equal(P.apptsFor(appts, "preg"), appts);
});

test("Shop: no pregnancy or fertility products until she is trying to conceive or pregnant", () => {
  const { pregEnd } = P.endPregnancy({ answers, todayIso: T });
  assert.ok(P.shopQuiet(P.hideEnd(P.markChosen(pregEnd)), { stage: "periods" }));
  assert.ok(!P.shopQuiet(pregEnd, { stage: "periods", ttc: true })); assert.ok(!P.shopQuiet(pregEnd, { stage: "preg" })); assert.ok(!P.shopQuiet(null, { stage: "periods" }));
  const q = P.quietShop({ categories: shopCategories({}), items: SHOP_ITEMS });
  assert.ok(!q.categories.some((c) => P.QUIET_CATEGORIES.includes(c.id)));
  assert.ok(!q.allow.includes("prenatal") && !q.allow.includes("pregnancy-test") && q.allow.length > 3);
  assert.deepEqual(P.quietShop({ categories: [], items: SHOP_ITEMS, allow: ["prenatal"] }).allow, []);
});

test("the record: in backups, cleaned, junk refused", () => {
  assert.ok(PERSISTED.includes("pregEnd")); assert.ok(!NOT_IN_BACKUP.includes("pregEnd") && !DEVICE_ONLY.includes("pregEnd"));
  for (const v of [null, 1, [], {}, { cuts: [] }, { cuts: ["nope"], open: {} }]) assert.equal(P.cleanPregEnd(v), null);
  assert.deepEqual(P.cleanPregEnd({ cuts: ["2026-12-10", "2026-02-30", "2026-01-01"], open: { at: "x" } }), { cuts: ["2026-01-01", "2026-12-10"], open: null });
});

test("her entries, in words", () => {
  const rows = P.pregEntries({ "2026-12-01": { sym: { nau: 2, hb: 0 }, kicks: 1, note: " slept " }, "2026-12-03": { sym: {}, kicks: 12 }, "2026-12-02": {} }, { nau: "Nausea", hb: "Heartburn" });
  assert.deepEqual(rows, [{ day: "2026-12-03", parts: ["12 kicks"] }, { day: "2026-12-02", parts: ["Check-in"] }, { day: "2026-12-01", parts: ["Nausea", "1 kick", "slept"] }]);
});

test("copy: neutral, never steering to trying again, no named health service, and every line is registered for review", () => {
  const flat = (v) => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(flat) : typeof v === "function" ? [] : v && typeof v === "object" ? Object.values(v).flatMap(flat) : []);
  const lines = flat(P.END_COPY);
  const reg = fs.readFileSync(new URL("../../docs/CLINICIAN-REVIEW.md", import.meta.url), "utf8");
  for (const l of lines) {
    assert.doesNotMatch(l, /sorry|congrat|miscarr|try again|trying to conceive|\bNHS\b|safe days|!/i, l);
    if (l !== P.END_COPY.lossLead) assert.doesNotMatch(l, /\bbaby\b/i, l); // only inside the closed "If you have had a loss"
    assert.ok(reg.includes(l), `missing from CLINICIAN-REVIEW.md: ${l}`);
  }
  for (const l of [...P.TALK_LINES, ...P.LOSS_LINES]) { assert.ok(reg.includes(l.show) && reg.includes(l.name)); assert.equal(l.href.replace(/\D/g, ""), l.show.replace(/\D/g, "")); }
});

test("help lines: each names its country, US first, and the numbers are the ones checked (2026-12-31)", () => {
  for (const lines of [P.TALK_LINES, P.LOSS_LINES]) {
    const at = lines.map((l) => l.where.split(/[ ,]/)[0]);
    assert.deepEqual([...new Set(at)], ["US", "UK"]);
    assert.deepEqual(at, [...at].sort().reverse(), "every US line comes before the UK ones");
    assert.equal(new Set(lines.map((l) => l.id)).size, lines.length);
    for (const l of lines) { assert.match(l.href, /^(tel:\+?|sms:)\d+$/); assert.doesNotMatch(l.name + l.where, /!|\bNHS\b|endorse|partner/i); }
  }
  assert.deepEqual(P.TALK_LINES.map((l) => l.href), ["tel:988", "tel:+18338526262", "tel:116123", "sms:85258"]);
  assert.deepEqual(P.LOSS_LINES.map((l) => l.href), ["tel:+18338526262", "tel:03030036464", "tel:08000147800"]);
  // everywhere else: no number and no other country named, and the emergency sentence still gives both numbers
  assert.match(P.END_COPY.elsewhere, /^Outside the US and UK, .*local support line\. .*local emergency number\.$/);
  assert.doesNotMatch(P.END_COPY.elsewhere, /\d|!/);
  assert.match(P.END_COPY.careEmergency, /your local emergency number \(911 in the US, 999 in the UK\)/);
});

test("sources: U.S. government pages only, credited without a licence line (2026-12-30)", () => {
  for (const l of [P.END_COPY.source, P.END_COPY.sourceNote]) assert.doesNotMatch(l, /licen[cs]e|public sector/i);
  assert.match(P.END_COPY.source, /Office on Women's Health.*National Institute of Child Health.*MedlinePlus/);
  for (const l of [...P.CARE_LINKS, ...P.LOSS_LINKS]) {
    const u = new URL(l.url);
    assert.ok(["womenshealth.gov", "www.nichd.nih.gov", "medlineplus.gov"].includes(u.hostname), l.url);
    assert.ok(!u.pathname.startsWith("/ency/") && !u.search, l.url);
    assert.ok(l.label.toLowerCase().includes(u.hostname.replace(/^www\./, "")), l.label);
  }
});
