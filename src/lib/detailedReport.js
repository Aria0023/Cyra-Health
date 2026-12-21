/* The detailed report (Pro, plan.js `detailedReport`; owner decision 2026-12-03: part of Pro, never a separate charge).
   A multi-page PDF for an appointment, made entirely on this device from her own log over a period she picks (the last
   1, 3, 6 or 12 months; 3 by default). The free one-page Appointment PDF (lib/clinicianSummary.js, lib/visitReport.js)
   is untouched and stays free.

   Pure: no React, no storage, no network, no Date.now; it never imports pdf.js (the caller passes PdfDoc, as the free
   report does), so the same input gives the same bytes. It reuses the free report's pieces: the life-stage words, the
   cycle-day groups and fixed lines of clinicianSummary.js, record.js cyclesFrom (the one cycle definition), the
   date helpers of potsReport.js, bodylog.js mealCounts and the PdfDoc writer.

   detailedModel() builds the model; detailedPdf() draws it; detailedTexts() lists every string the file can print (the
   wording tests and the "can't be shown in the PDF" check).

   What goes in: her day entries in the period (period days, symptoms, sleep words), her What I'm trying list and its
   daily ticks, sleep hours / movement / (Meal notes on) energy after meals from the fast log, Mind's mood check-ins,
   and the PCOS and POTS parts only while that module is on.
   Device and glucose-app readings: the model can summarise both (`wear`, `glucose`; unit-tested), but App.jsx passes
   NEITHER, because Privacy & your data promises that files she makes "never include readings Solia Health gets from a
   connected watch, ring or health app" (lib/disclosures.js filesSentence). Until the owner changes that sentence, the
   shipped file has no such section (docs/PRIVACY-AUDIT.md "Detailed report"; pinned by detailedReport.test.mjs). Her
   name, day notes, journal, Connect log, registration answers, weight and meal photos are never inputs. Her saved
   weekly write-up goes in only when the caller passes it (the screen's tick, off on every visit): it is text already on
   her device, and nothing is sent to make the file.

   Rules (docs/CLINICIAN-REVIEW.md "Detailed report"): counts and values as she entered them, never a verdict; no
   diagnosis, no interpretation, no reference ranges, no targets; no "better" or "worse" (a month's numbers stand beside
   the next month's and that is all); the questions are questions, never advice. Symptoms are grouped by cycle day
   counted from each logged period start; no cycle phase is named, because a log alone does not show when ovulation happened.
   Charts use the data-viz soft ramp (constants.js SOFT_RAMP, never a UI palette colour): two steps far apart in
   lightness, and every bar carries its number, so a greyscale print reads the same. */
import { cycleStarts, isExcluded, isRoughNight, isImported, daysBetween, addDays, hex2rgb } from "./engine.js";
import { ALL_SYM, GSYM, SOFT_RAMP } from "./constants.js";
import { cleanBodyLog, cleanLabs, labText, LAB_KINDS, mealCounts, pcosLabel } from "./bodylog.js";
import { cleanMoodLog, MOODS } from "./mind.js";
import { kindLabel } from "./trying.js";
import { fmtDay, fmtDayY, fmtRange, RATING_WORD, symName } from "./potsReport.js";
import { isLockedPots, dayTotals, fmtFluid } from "./pots.js";
import { cleanGlucoseLog, fmtGlucose } from "./glucose.js";
import { cyclesFrom } from "./record.js";
import { MODULES, MODULE_FRAMING } from "./modules.js";
import { fmtDate } from "./i18n.js";
import { CD_BUCKETS, LONG_CYCLE, SUMMARY_MADE, PATIENT_DATA, NO_QUESTIONS, AI_HEAD, aiLine, pdfAccent, lifeStage } from "./clinicianSummary.js";
import { cleanQuestions, QUESTIONS_MAX, QUESTION_LEN } from "./visitQuestions.js";
import { affectingModel, reportPatterns, patternQuestion } from "./affecting.js";

/* ---------- fixed text ---------- */
export const DETAILED_TITLE = "Solia Health · Detailed report";
export const PERIODS = Object.freeze([1, 3, 6, 12]);
export const DEFAULT_PERIOD = 3;
export const periodLabel = (m) => (m === 1 ? "Last month" : `Last ${m} months`);
export const VALUES_LINE = "Counts and values are as she entered them. Solia Health does not interpret them: no diagnosis, no reference ranges and no targets.";
export const MONTH_NOTE = "By calendar month. The first and last months can be part months, so read each count beside that month's days logged.";
export const NO_CYCLES_HERE = "Cycles are not tracked in this life stage.";
export const CYCLE_DAY_NOTE = "Grouped by cycle day, counted from each logged period start. No cycle phase is named, because a log alone does not show when ovulation happened.";
export const CYCLE_CHART_NOTE = "Each bar is one complete cycle, by its start date: the whole bar is its length in days, the darker part the period days logged in it. A cycle she left out of predictions is still shown.";
export const SYM_CHART_NOTE = "The whole bar is the days a symptom was logged; the darker part is the days it was moderate or strong.";
export const MEDS_NOTE = "Names, kinds and start dates exactly as she entered them. Solia Health does not check doses, interactions or whether anything is working.";
export const DEVICE_NOTE = "Nightly readings from her connected device, averaged by month on her device. Nights she marked as not usable are left out. Not interpreted; no reference ranges.";
export const GLUCOSE_NOTE = "Readings from her glucose app, as read on her device. Not interpreted; no target range.";
export const PCOS_LAB_NOTE = MODULES.pcos.reportSections.find((s) => s.id === "pcos-signals").note; // "Values as entered; Solia Health does not interpret lab results."
export const POTS_NOTE = "Standing-test readings, drinks, salt and POTS medicines are in her separate POTS report.";
export const QUESTIONS_HEAD = "Questions to ask";
export const QUESTIONS_NOTE = "Her own questions for this visit. Any that Solia Health suggested came from the counts in this report, and she chose to keep them.";
export const detailedFooter = `${PATIENT_DATA} · Observations, not a diagnosis.`;
/** The last question every starter list ends with (the Report screen's own, word for word). */
export const Q_FOLLOW_UP = "If we try something, how will we know in a few months whether it's working?";
export const STARTERS_MAX = 6;
/* "Patterns worth discussing" (Pro "What's affecting me", lib/affecting.js; 2026-12-21, docs/plans/pro-insights.md): the
   same items, rules and wording as the Patterns tab, in report voice. */
export const PATTERNS_HEAD = "Patterns worth discussing";
export const PATTERNS_NOTE = "Found on her device with the same rules as What's affecting me in the app: her last 6 complete cycles and the last 90 days of her log, whatever period this report covers. Counts only.";
/* Rule-based questions (docs/plans/pro-insights.md "Questions to ask"). Each tail is wording the app already uses on the
   device (lib/askLibrary.js `ask` lines, the Report screen's scripts); the count lead-ins are on the clinician-review list. */
export const Q_ENDO = (n) => `I logged cramps as moderate or strong on ${n} days in this period. Could it be endometriosis, and how would we check?`;
export const Q_HEAVY = (n) => `I logged heavy flow or flooding on ${plural(n, "day")} in this period. Could we check a blood count and iron, and which treatment options fit my situation?`;
export const Q_PERI = (lo, hi) => `My cycles have ranged from ${lo} to ${hi} days. Could I be in perimenopause, and what does that mean for me?`;
export const Q_HRT = "Am I a candidate for hormone therapy? If not, what non-hormonal options would you consider?";
export const Q_CBTI = (n, sweats) => `I marked ${n} rough nights in this period. Could I be referred for CBT-I${sweats ? ", and are my night sweats part of why I'm not sleeping" : ""}?`;
/** The thresholds for the rule-based questions. */
export const ASK_RULES = Object.freeze({ crampsStrong: 6, heavyDays: 3, spread: 7, hfDays: 8, roughNights: 8, sweatsDays: 3 });

/* The Report screen's "Detailed report" card (components/DetailedReportCard.jsx). Every sentence is true of every build:
   the file is drawn on the device by detailedPdf(), nothing is requested or sent to make it, and it leaves only through
   lib/files.js (a browser download or the phone's share sheet) on her own tap. */
export const DETAILED_COPY = Object.freeze({
  title: "Detailed report",
  lead: "A longer PDF for your appointment: your cycles, symptoms, sleep, mood, movement and what you're taking, month by month. Made on this device from your own log.",
  locked: "A longer PDF for your appointment, covering up to 12 months, made on this device. It's part of Pro. The one-page Appointment PDF above stays free.",
  seePro: "See Pro",
  periodLab: "Period to cover",
  periodOpt: (m) => (m === 1 ? "1 month" : `${m} months`),
  questionsLab: "Questions to ask",
  questionsHint: "Starter questions drawn from the counts in your log. Change, remove or add your own before you make the PDF. They're questions for your clinician, not advice, and your changes here aren't saved.",
  questionLab: (n) => `Question ${n}`,
  remove: "Remove",
  removeSaid: (n) => `Remove question ${n}`,
  add: "Add a question",
  reset: "Start again from the suggestions",
  full: `That's ${QUESTIONS_MAX} questions, as many as the page holds. Remove one to add another.`,
  writeUp: "Include my latest weekly write-up",
  writeUpOn: "Your saved write-up goes on its own page, marked as written by the AI. It's copied from this device; nothing is sent to make the PDF.",
  writeUpOff: "Your saved weekly write-up stays out of the PDF unless this is ticked.",
  make: "Make detailed PDF",
  makeSub: "made on this device",
  privacy: "Made on this device. Nothing is sent to make it, and it leaves your device only if you share the file yourself.",
  inIt: "What's in it",
  values: "Counts and values are as you entered them. Solia Health does not interpret them: no diagnosis, no reference ranges and no targets.",
  ready: "Detailed PDF ready. Choose where to send it",
  downloaded: "Detailed PDF downloaded. It's in your browser's downloads",
  failed: "Couldn't make the PDF",
});

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const r1 = (n) => Math.round(n * 10) / 10;
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const dash = "–";
const numOr = (v, f = String) => (v == null ? dash : f(v));

/* ---------- the period ---------- */
/** The period: the `months` calendar months ending today ("Sep 4 – Dec 3" for 3 months on Dec 3). months is one of
    PERIODS (anything else reads as DEFAULT_PERIOD). → { months, from, to, n } (n = calendar days, both ends counted). */
export function periodRange(today, months = DEFAULT_PERIOD) {
  const m = PERIODS.includes(months) ? months : DEFAULT_PERIOD;
  const [y, mo, d] = today.split("-").map(Number);
  const first = new Date(y, mo - 1 - m, 1, 12);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12).getDate(); // days in the target month
  const back = `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
  const from = addDays(back, 1);
  return { months: m, from, to: today, n: daysBetween(from, today) + 1 };
}
/** The calendar months the period touches, oldest first: [{ key: "2026-09", label: "Sep '26", from, to, days }]
    (from / to clipped to the period). The year shows on the first month and on every January. */
export function monthsIn(from, to) {
  const out = [];
  let [y, m] = from.split("-").map(Number);
  for (let i = 0; i < 40; i++) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    if (key > to.slice(0, 7)) break;
    const first = `${key}-01`, end = `${key}-${String(new Date(y, m, 0, 12).getDate()).padStart(2, "0")}`;
    const a = first < from ? from : first, b = end > to ? to : end;
    const name = fmtDate(first, { month: "short" });
    out.push({ key, label: !out.length || m === 1 ? `${name} '${String(y).slice(2)}` : name, from: a, to: b, days: daysBetween(a, b) + 1 });
    m += 1; if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

/* ---------- sections ---------- */
function cyclesPart(sorted, range, cycleFlags, here, menopause) {
  const inP = (iso) => iso >= range.from && iso <= range.to;
  if (!here) {
    const bleed = menopause ? sorted.filter((e) => inP(e.date) && e.period === true).length : 0;
    return { shown: false, line: NO_CYCLES_HERE, bleedLine: bleed ? `Bleeding was logged on ${plural(bleed, "day")} in this period.` : null, rows: [], chart: [], lines: [] };
  }
  const all = cyclesFrom(sorted);
  const list = all.filter((c) => inP(c.start));
  const rows = list.map((c) => {
    const ongoing = c.next == null;
    const excluded = !ongoing && c.counted && isExcluded(c.start, cycleFlags || {});
    const notes = [];
    if (ongoing) notes.push("Still running");
    if (excluded) notes.push("Left out of predictions");
    if (!ongoing && !c.counted) notes.push(`Not counted as a cycle: ${c.length < 15 ? "under 15 days" : "over 120 days"}`);
    if (!ongoing && c.counted && c.length > LONG_CYCLE) notes.push(`Longer than ${LONG_CYCLE} days`);
    return { start: c.start, length: ongoing ? null : c.length, counted: !ongoing && c.counted, periodDays: c.periodDays, excluded, ongoing,
      cells: [fmtDayY(c.start), ongoing ? `day ${Math.max(1, daysBetween(c.start, range.to) + 1)} so far` : `${c.length} days`, String(c.periodDays), notes.join("; ")] };
  });
  const done = rows.filter((r) => r.counted);
  const lens = done.map((r) => r.length), pds = done.map((r) => r.periodDays);
  const lines = [];
  if (!all.length) lines.push("No period start logged in Solia Health.");
  else if (!rows.length) lines.push("No period start logged in this period.");
  else if (!lens.length) lines.push("No complete cycle started in this period.");
  else if (lens.length === 1) lines.push(`One complete cycle started in this period: ${lens[0]} days, with ${plural(pds[0], "period day")} logged.`);
  else {
    const lo = Math.min(...lens), hi = Math.max(...lens);
    lines.push(`${lens.length} complete cycles started in this period: shortest ${lo} days, longest ${hi} days, average ${Math.round(avg(lens))} days (${hi - lo}-day spread).`);
    lines.push(`Period days logged in each: ${Math.min(...pds)} to ${Math.max(...pds)}, average ${r1(avg(pds))}.`);
  }
  const nEx = done.filter((r) => r.excluded).length;
  if (nEx) lines.push(`${nEx} left out of predictions by her; every cycle is counted here.`);
  const gaps = rows.filter((r) => !r.ongoing && !r.counted).length;
  if (gaps) lines.push(`${plural(gaps, "gap")} under 15 or over 120 days not counted as ${gaps === 1 ? "a cycle" : "cycles"}.`);
  return {
    shown: true, line: null, bleedLine: null, rows, lines, head: ["Start", "Length", "Period days logged", "Note"],
    chart: done.slice(-12).map((r) => ({ label: fmtDay(r.start), value: r.length, inner: r.periodDays, text: String(r.length), innerText: String(r.periodDays) })),
    stats: lens.length ? { n: lens.length, min: Math.min(...lens), max: Math.max(...lens), avg: Math.round(avg(lens)), spread: Math.max(...lens) - Math.min(...lens), long: lens.filter((l) => l > LONG_CYCLE).length } : null,
    longestGap: rows.filter((r) => !r.ongoing).length ? Math.max(...rows.filter((r) => !r.ongoing).map((r) => r.length)) : null,
  };
}

export const SYM_ROWS = 8;
function symptomsPart(win, labels, starts, here, months) {
  const cdOf = (iso) => { let s = null; for (const st of starts) { if (st <= iso) s = st; else break; } if (!s) return null; const n = daysBetween(s, iso) + 1; return n >= 1 && n <= 120 ? n : null; };
  const bOf = (iso) => { const cd = cdOf(iso); return cd == null ? -1 : CD_BUCKETS.findIndex(([a, b]) => cd >= a && cd <= b); };
  const mOf = (iso) => months.findIndex((m) => iso >= m.from && iso <= m.to);
  const byCycle = here && starts.length > 0;
  const loggedM = months.map(() => 0), loggedB = CD_BUCKETS.map(() => 0);
  const map = new Map();
  for (const e of win) {
    const mi = mOf(e.date), bi = byCycle ? bOf(e.date) : -1;
    if (mi >= 0) loggedM[mi]++;
    if (bi >= 0) loggedB[bi]++;
    if (!isObj(e.sym)) continue;
    for (const [id, sev] of Object.entries(e.sym)) {
      if (!Object.prototype.hasOwnProperty.call(labels, id) || !(sev > 0)) continue;
      const row = map.get(id) || { id, label: labels[id], days: 0, strong: 0, months: months.map(() => 0), buckets: CD_BUCKETS.map(() => 0) };
      row.days++; if (sev >= 2) row.strong++;
      if (mi >= 0) row.months[mi]++;
      if (bi >= 0) row.buckets[bi]++;
      map.set(id, row);
    }
  }
  const order = Object.keys(labels);
  const all = [...map.values()].sort((a, b) => b.days - a.days || order.indexOf(a.id) - order.indexOf(b.id));
  const rows = all.slice(0, SYM_ROWS), rest = all.slice(SYM_ROWS);
  const n = win.length;
  const inBuckets = loggedB.reduce((a, b) => a + b, 0);
  return {
    rows, logged: n,
    none: n === 0 ? "Nothing logged in this period." : rows.length === 0 ? "No symptoms logged in this period." : null,
    more: rest.length ? `Also logged: ${rest.map((r) => `${r.label} (${plural(r.days, "day")})`).join(", ")}.` : null,
    top: { head: ["Symptom", `Days (of ${n} logged)`, "Moderate or strong"], rows: rows.map((r) => [r.label, String(r.days), String(r.strong)]) },
    byMonth: { head: ["Days with it", ...months.map((m) => m.label)], rows: [["Days logged", ...loggedM.map(String)], ...rows.map((r) => [r.label, ...r.months.map(String)])] },
    byCycle: byCycle && inBuckets > 0 ? { head: ["Days with it", ...CD_BUCKETS.map((b) => b[2].replace(/^cycle /, "").replace(/^d/, "D"))], rows: [["Days logged", ...loggedB.map(String)], ...rows.map((r) => [r.label, ...r.buckets.map(String)])], note: CYCLE_DAY_NOTE } : null,
    chart: rows.slice(0, 6).map((r) => ({ label: r.label, value: r.days, inner: r.strong, text: `${plural(r.days, "day")}${r.strong ? `, ${r.strong} moderate or strong` : ""}` })),
  };
}

function dailyPart(win, months, bodyLog, moodLog, mealsOn) {
  const body = cleanBodyLog(bodyLog), mood = cleanMoodLog(moodLog);
  const inM = (m) => (d) => d >= m.from && d <= m.to;
  const sleep = [], move = [], moodRows = [], meals = [];
  for (const m of months) {
    const dates = Object.keys(body).filter(inM(m));
    const hrs = dates.map((d) => body[d].sleepH).filter((h) => h != null);
    const rough = win.filter((e) => inM(m)(e.date) && isRoughNight(e)).length;
    sleep.push({ month: m.label, nights: hrs.length, avg: hrs.length ? r1(avg(hrs)) : null, rough });
    const mv = dates.flatMap((d) => body[d].move || []);
    move.push({ month: m.label, sessions: mv.length, min: mv.reduce((a, x) => a + x.min, 0), days: dates.filter((d) => (body[d].move || []).length > 0).length });
    const ms = Object.keys(mood).filter(inM(m)).map((d) => mood[d].mood).filter((v) => Number.isInteger(v));
    moodRows.push({ month: m.label, n: ms.length, counts: MOODS.map((x) => ms.filter((v) => v === x.v).length) });
    if (mealsOn) { const c = mealCounts(body, m.from, m.to); meals.push({ month: m.label, notes: c.notes, days: c.days, ...c.energyAfter }); }
  }
  const any = (rows, f) => rows.some(f);
  const sleepAny = any(sleep, (r) => r.nights > 0 || r.rough > 0), moveAny = any(move, (r) => r.sessions > 0), moodAny = any(moodRows, (r) => r.n > 0), mealAny = any(meals, (r) => r.notes > 0);
  return {
    sleep: sleepAny ? { head: ["Month", "Nights with hours", "Average hours", "Rough nights (check-ins)"], rows: sleep.map((r) => [r.month, String(r.nights), numOr(r.avg, (v) => `${v} h`), String(r.rough)]),
      chart: sleep.some((r) => r.avg != null) ? sleep.map((r) => ({ label: r.month, value: r.avg, text: r.avg == null ? dash : `${r.avg} h` })) : null } : null,
    sleepNone: sleepAny ? null : "No sleep hours or rough nights logged in this period.",
    mood: moodAny ? { head: ["Month", "Check-ins", ...MOODS.map((x) => x.label)], rows: moodRows.map((r) => [r.month, String(r.n), ...r.counts.map(String)]) } : null,
    moodNone: moodAny ? null : "No mood check-ins in this period.",
    move: moveAny ? { head: ["Month", "Sessions", "Minutes", "Days with movement"], rows: move.map((r) => [r.month, String(r.sessions), String(r.min), String(r.days)]),
      chart: move.map((r) => ({ label: r.month, value: r.min, text: `${r.min} min` })) } : null,
    moveNone: moveAny ? null : "No movement sessions logged in this period.",
    meals: mealsOn ? (mealAny ? { head: ["Month", "Meal notes", "Steady after", "Dipped after", "Crashed after"], rows: meals.map((r) => [r.month, String(r.notes), String(r.steady), String(r.dipped), String(r.crashed)]) } : null) : undefined,
    mealsNone: mealsOn && !mealAny ? "No meal notes in this period." : null,
  };
}

function medsPart(meds, medLog, range) {
  const log = isObj(medLog) ? medLog : {};
  const days = Object.keys(log).filter((d) => ISO.test(d) && d >= range.from && d <= range.to);
  const rows = [];
  for (const m of Array.isArray(meds) ? meds : []) {
    if (!isObj(m) || typeof m.name !== "string" || !m.name.trim()) continue;
    const yes = days.filter((d) => isObj(log[d]) && log[d][m.id] === true).length, no = days.filter((d) => isObj(log[d]) && log[d][m.id] === false).length;
    const started = ISO.test(String(m.started)) ? m.started : null;
    rows.push({ id: m.id, name: m.name.trim().slice(0, 60), started, cells: [m.name.trim().slice(0, 60), kindLabel(m.kind), started ? fmtDayY(started) : dash, yes + no ? `${yes} of ${plural(yes + no, "day")} answered` : "No days answered"] });
  }
  rows.sort((a, b) => String(b.started || "").localeCompare(String(a.started || "")));
  return { rows, head: ["Name", "Kind", "Started", "Marked taken or done, this period"], none: rows.length ? null : "Nothing listed under What I'm trying.", note: MEDS_NOTE };
}

const DEVICE_COLS = [["rhr", "Resting heart rate (bpm)"], ["hrv", "HRV (ms)"], ["sleep", "Sleep score"]];
function devicePart(wear, months, range) {
  if (!isObj(wear) || !isObj(wear.nightly)) return null;
  const pick = (k) => (Array.isArray(wear.nightly[k]) ? wear.nightly[k] : []).filter((n) => isObj(n) && n.valid !== false && typeof n.day === "string" && n.day >= range.from && n.day <= range.to && Number.isFinite(n.value));
  const lists = { temp: pick("temp"), rhr: pick("rhr"), hrv: pick("hrv"), sleep: pick("sleep") };
  const nights = new Set(Object.values(lists).flatMap((l) => l.map((n) => n.day)));
  const names = (Array.isArray(wear.names) ? wear.names : []).map((s) => String(s || "").trim()).filter(Boolean);
  const source = names.length ? `Source: ${names.join(", ")}.` : null;
  if (!nights.size) return { rows: [], head: [], none: "No nightly readings in this period.", note: null, source };
  const rows = months.map((m) => {
    const inM = (n) => n.day >= m.from && n.day <= m.to;
    const count = [...nights].filter((d) => d >= m.from && d <= m.to).length;
    return [m.label, String(count), ...DEVICE_COLS.map(([k]) => { const vs = lists[k].filter(inM).map((n) => n.value); return vs.length ? String(Math.round(avg(vs))) : dash; }), String(lists.temp.filter(inM).length)];
  });
  return { rows, head: ["Month", "Nights read", ...DEVICE_COLS.map(([, l]) => l), "Temperature nights"], none: null, note: DEVICE_NOTE, source };
}

const P = MODULES.pcos;
function pcosPart(win, bodyLog, labs, cycles, range) {
  const body = cleanBodyLog(bodyLog);
  const chipDays = (id) => Object.keys(body).filter((d) => d >= range.from && d <= range.to && (body[d].pcos || []).includes(id)).length;
  const symDays = (id) => win.filter((e) => isObj(e.sym) && e.sym[id] > 0).length;
  const strong = (id) => win.filter((e) => isObj(e.sym) && e.sym[id] >= 2).length;
  const sym = P.symptoms.filter((s) => s.kind !== "marker").map((s) => (s.shared ? [s.label, String(symDays(s.id)), String(strong(s.id))] : [pcosLabel(s.id), String(chipDays(s.id)), dash]));
  const signals = [
    ...P.signals.filter((s) => s.kind === "chip" || s.kind === "note").map((s) => [s.label, String(s.shared ? Math.max(symDays(s.id), chipDays(s.id)) : chipDays(s.id))]),
    ...P.symptoms.filter((s) => s.kind === "marker").map((s) => [s.label, String(chipDays(s.id))]),
  ];
  const vals = cleanLabs(labs).filter((x) => x.date >= range.from && x.date <= range.to);
  const cyc = [];
  if (cycles.shown && cycles.stats) cyc.push(`Cycles longer than ${P.cycle.longDays} days: ${cycles.stats.long} of ${plural(cycles.stats.n, "complete cycle")} that started in this period.`);
  else if (cycles.shown) cyc.push("No complete cycle started in this period.");
  if (cycles.shown && cycles.longestGap != null) cyc.push(`Longest gap between period starts: ${cycles.longestGap} days.`);
  return {
    cycleLines: cyc,
    symptoms: { head: ["PCOS symptom", "Days logged", "Moderate or strong"], rows: sym, note: "Counts only. A dash means that item is logged as a yes or no chip, with no severity." },
    signals: { head: ["Insulin-resistance signal", "Days logged"], rows: signals },
    labs: { head: ["Test", "Value", "Date"], rows: vals.map((x) => [LAB_KINDS[x.kind].label, labText(x), fmtDayY(x.date)]), none: vals.length ? null : "No lab values or waist measures typed in for this period.", note: PCOS_LAB_NOTE },
    framing: MODULE_FRAMING,
  };
}

function potsPart(pots, months, range) {
  if (!isObj(pots) || pots.on !== true || isLockedPots(pots)) return null;
  const days = Object.keys(isObj(pots.days) ? pots.days : {}).filter((d) => ISO.test(d) && d >= range.from && d <= range.to).sort();
  const tests = (Array.isArray(pots.tests) ? pots.tests : []).filter((t) => isObj(t) && t.status !== "running" && typeof t.date === "string" && t.date >= range.from && t.date <= range.to);
  if (!days.length && !tests.length) return { rows: [], head: [], none: "Nothing logged in POTS tools in this period.", lines: [], note: POTS_NOTE };
  const rows = months.map((m) => {
    const ds = days.filter((d) => d >= m.from && d <= m.to).map((d) => pots.days[d] || {});
    const rate = (k) => ds.filter((d) => d.rating === k).length;
    const eps = (k) => ds.filter((d) => (Array.isArray(d.eps) ? d.eps : []).some((e) => isObj(e) && e.faint === k)).length;
    return [m.label, String(ds.length), ...[1, 2, 3, 4].map((k) => String(rate(k))), String(eps("yes")), String(eps("almost")), String(tests.filter((t) => t.date >= m.from && t.date <= m.to).length)];
  });
  const symCount = new Map();
  for (const d of days) for (const [id, sev] of Object.entries(isObj(pots.days[d].sym) ? pots.days[d].sym : {})) if (sev > 0) symCount.set(id, (symCount.get(id) || 0) + 1);
  const top = [...symCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
  const fl = days.map((d) => dayTotals(pots, d).fluidMl).filter((v) => v != null);
  const lines = [];
  if (top.length) lines.push(`Most frequent POTS symptoms: ${top.map(([id, n]) => `${symName(pots, id)} (${plural(n, "day")})`).join(", ")}.`);
  if (fl.length) lines.push(`Fluids: about ${fmtFluid(avg(fl), pots.settings && pots.settings.units)} a day on the ${plural(fl.length, "day")} with drinks logged.`);
  return { rows, head: ["Month", "Days logged", ...[1, 2, 3, 4].map((k) => `${RATING_WORD[k]} days`), "Fainted (days)", "Almost fainted (days)", "Standing tests"], none: null, lines, note: POTS_NOTE };
}

function glucosePart(glucose, unit, months, range) {
  const g = cleanGlucoseLog(glucose);
  if (!g.apps.length) return null;
  const keys = Object.keys(g.days).filter((d) => d >= range.from && d <= range.to);
  if (!keys.length) return { rows: [], head: [], none: "No glucose readings in this period.", note: null };
  const rows = months.map((m) => {
    const ds = keys.filter((d) => d >= m.from && d <= m.to).map((d) => g.days[d]);
    if (!ds.length) return [m.label, "0", "0", dash, dash, dash];
    return [m.label, String(ds.length), String(ds.reduce((a, d) => a + d.n, 0)), fmtGlucose(Math.min(...ds.map((d) => d.min)), unit), fmtGlucose(Math.max(...ds.map((d) => d.max)), unit), fmtGlucose(avg(ds.map((d) => d.mean)), unit)];
  });
  return { rows, head: ["Month", "Days with readings", "Readings", "Lowest", "Highest", "Average of daily averages"], none: null, note: GLUCOSE_NOTE };
}

/* ---------- "Questions to ask": starters drawn from the counts, each a question, never advice ---------- */
/** The starter questions for a model's sections (at most STARTERS_MAX, the last always Q_FOLLOW_UP). She can edit,
    remove or replace every one before the file is made; nothing here says what a count means. */
/** The topics a "What's affecting me" item is about, in the terms of the rule-based questions above it: cramps (Q_ENDO),
    heavy flow (Q_HEAVY), cycle lengths (Q_PERI), hot flashes (Q_HRT), sleep and night sweats (Q_CBTI). */
export function patternTopics(item) {
  const ids = item && Array.isArray(item.ids) ? item.ids : [], key = item && typeof item.key === "string" ? item.key : "";
  const t = new Set();
  if (ids.includes("crm")) t.add("cramps");
  if (ids.includes("flow")) t.add("heavy");
  if (ids.includes("cycle")) t.add("cycle");
  if (ids.includes("hf")) t.add("flashes");
  if (ids.includes("ns")) t.add("sweats");
  if (ids.includes("slp") || key.startsWith("next:rough:") || key.startsWith("next:sleepH:") || key.endsWith(":night")) t.add("sleep");
  return t;
}
/** Her strongest pattern whose topic no earlier question in the list already asks about, or null. */
export function patternPick(items, covered) {
  for (const it of Array.isArray(items) ? items : []) if (![...patternTopics(it)].some((x) => covered.has(x))) return it;
  return null;
}

export function starterQuestions({ range, symptoms, cycles, daily, meds, pcos, glucose, signals = null, peri = false, affect = null }) {
  const out = [];
  const covered = new Set();
  const sg = signals || { crmStrong: 0, heavy: 0, flood: 0, hfDays: 0, nsDays: 0 };
  const R = ASK_RULES;
  // red flags first: heavy flow, then pain that limits days
  if (sg.heavy >= R.heavyDays || sg.flood > 0) { out.push(Q_HEAVY(sg.heavy)); covered.add("heavy"); }
  if (sg.crmStrong >= R.crampsStrong) { out.push(Q_ENDO(sg.crmStrong)); covered.add("cramps"); }
  const top = symptoms.rows[0];
  const range2 = cycles.shown && cycles.stats && cycles.stats.n >= 2 && cycles.stats.spread > 0;
  if (peri && range2 && cycles.stats.spread >= R.spread) { out.push(Q_PERI(cycles.stats.min, cycles.stats.max)); covered.add("cycle"); }
  if (peri && sg.hfDays >= R.hfDays) { out.push(Q_HRT); covered.add("flashes"); }
  const rough = daily.sleepRough;
  if (rough >= R.roughNights) {
    const sweats = sg.nsDays >= R.sweatsDays;
    out.push(Q_CBTI(rough, sweats)); covered.add("sleep"); if (sweats) covered.add("sweats");
  }
  // her strongest pattern as a question, unless its topic is already asked above: then the next strongest that isn't
  const pq = affect && affect.items.length ? patternQuestion(patternPick(affect.items, covered)) : null;
  if (pq) out.push(pq);
  if (top) out.push(`I logged ${top.label.toLowerCase()} on ${top.days} of the ${plural(symptoms.logged, "day")} I logged between ${fmtDay(range.from)} and ${fmtDayY(range.to)}. What could be behind it?`);
  if (range2 && !(peri && cycles.stats.spread >= R.spread)) out.push(`My cycles in this period ranged from ${cycles.stats.min} to ${cycles.stats.max} days. What do you make of that range?`);
  if (pcos && cycles.shown && cycles.stats && cycles.stats.long > 0) out.push(`${cycles.stats.n === 1 ? "My one complete cycle" : `${cycles.stats.long} of my ${cycles.stats.n} complete cycles`} in this period ${cycles.stats.long === 1 ? "was" : "were"} longer than ${P.cycle.longDays} days. What does that mean for me?`);
  if (rough >= 3 && rough < R.roughNights) out.push(`I marked ${rough} rough nights in this period. Could we talk about my sleep?`);
  if (meds.rows.length) out.push(`This report lists ${meds.rows.length === 1 ? "one thing" : `${meds.rows.length} things`} I'm taking or trying. Could we go through ${meds.rows.length === 1 ? "it" : "them"} together?`);
  if (glucose && !glucose.none) out.push("This report has a summary of the readings from my glucose app. Is there anything in them you'd want to look at?");
  return [...out.slice(0, STARTERS_MAX - 1), Q_FOLLOW_UP];
}

/* ---------- the model ---------- */
/**
 * days: her day entries. stage / stageName. today (YYYY-MM-DD). months: 1 | 3 | 6 | 12. cycleFlags. meds + medLog (What
 * I'm trying). bodyLog, moodLog, labs. mealsOn: Meal notes is on. pcosOn: the PCOS module is on. pots: her POTS record
 * (read only while it is on and unlocked). glucose: her glucoseLog (read only while a glucose app is connected) and
 * glucoseUnit. wear: { nightly: lib/signals.js buildNightly() lists, names: [source names] } while a device is
 * connected, else null. questions: the list she edited on the screen, or null to use the starters. writeUp: her saved
 * weekly write-up ({ writeup, day }) only when she ticked it, else null.
 */
export function detailedModel({ days = [], stage = "periods", stageName = "", today, months = DEFAULT_PERIOD, cycleFlags = {}, meds = [], medLog = {}, bodyLog = {}, moodLog = {}, labs = [], mealsOn = false, pcosOn = false, pots = null, glucose = null, glucoseUnit = "mg/dL", wear = null, questions = null, writeUp = null, paper = "a4", symIds = null } = {}) {
  const range = periodRange(today, months);
  const sorted = (Array.isArray(days) ? days : []).filter((e) => isObj(e) && typeof e.date === "string" && ISO.test(e.date) && e.date <= today).slice().sort((a, b) => a.date.localeCompare(b.date));
  const win = sorted.filter((e) => e.date >= range.from && !isImported(e)); // her check-ins; days brought in from another app count for cycles only
  const logged = new Set(win.map((e) => e.date)).size;
  const stageWords = lifeStage(stage, stageName);
  const menopause = stageWords === "Menopause";
  const here = stage !== "preg" && !menopause;
  const mons = monthsIn(range.from, range.to);
  const cycles = cyclesPart(sorted, range, cycleFlags, here, menopause);
  const starts = here ? cycleStarts(sorted) : [];
  const symptoms = symptomsPart(win, stage === "preg" ? GSYM : ALL_SYM, starts, here, mons);
  const daily = dailyPart(win, mons, bodyLog, moodLog, mealsOn === true && stage !== "preg");
  daily.sleepRough = win.filter(isRoughNight).length;
  const medsP = medsPart(meds, medLog, range);
  const device = devicePart(wear, mons, range);
  const pcos = pcosOn === true && stage !== "preg" ? pcosPart(win, bodyLog, labs, cycles, range) : null;
  const potsP = potsPart(pots, mons, range);
  const gluc = glucosePart(glucose, glucoseUnit === "mmol/L" ? "mmol/L" : "mg/dL", mons, range);
  // What's affecting me (Pro): the same model as the Patterns tab, never in Pregnancy (no Patterns there)
  const affect = stage === "preg" ? null : affectingModel({ entries: sorted, ids: symIds, stage, stageName: stageWords === "Menopause" ? "Menopause" : stageName, todayIso: today, moodLog, bodyLog, meds, medLog, pcosOn: pcosOn === true });
  const patterns = affect ? reportPatterns(affect) : null;
  const cnt = (f) => win.filter(f).length;
  const signals = {
    crmStrong: here ? cnt((e) => isObj(e.sym) && e.sym.crm >= 2) : 0,
    heavy: here ? cnt((e) => e.period === true && (e.flow === "heavy" || e.flow === "flood")) : 0,
    flood: here ? cnt((e) => e.period === true && e.flow === "flood") : 0,
    hfDays: cnt((e) => isObj(e.sym) && e.sym.hf > 0), nsDays: cnt((e) => isObj(e.sym) && e.sym.ns > 0),
  };
  const starters = starterQuestions({ range, symptoms, cycles, daily, meds: medsP, pcos, glucose: gluc, signals, peri: stage === "peri" && here, affect });
  const qs = cleanQuestions(Array.isArray(questions) ? questions : starters);
  const ai = isObj(writeUp) && typeof writeUp.writeup === "string" && writeUp.writeup.trim() ? { writeup: writeUp.writeup.trim(), day: ISO.test(String(writeUp.day)) ? writeUp.day : null } : null;
  const loggedBy = mons.map((m) => [m.label, String(new Set(win.filter((e) => e.date >= m.from && e.date <= m.to).map((e) => e.date)).size), String(m.days)]);
  const contents = ["Cycles", "Symptoms", "Sleep, mood and movement" + (daily.meals !== undefined ? ", and energy after meals" : ""), "Medicines and supplements",
    ...(patterns ? [PATTERNS_HEAD] : []), ...(device ? ["Device readings"] : []), ...(pcos ? ["PCOS"] : []), ...(potsP ? ["POTS"] : []), ...(gluc ? ["Glucose"] : []), QUESTIONS_HEAD, ...(ai ? [AI_HEAD] : [])];
  return {
    paper, today, range, months: mons, stage, logged,
    header: {
      title: DETAILED_TITLE,
      stage: `${stageWords}${stage === "preg" ? "" : ` · PCOS module ${pcosOn === true ? "on" : "off"}`}`,
      period: `${fmtRange(range.from, range.to)} · ${periodLabel(range.months).toLowerCase()}`,
      logged: `${plural(logged, "day")} logged of ${range.n}`,
      made: SUMMARY_MADE,
    },
    cover: { byMonth: { head: ["Month", "Days logged", "Days in this period"], rows: loggedBy }, contents, values: VALUES_LINE, monthNote: MONTH_NOTE },
    cycles, symptoms, daily, meds: medsP, patterns, device, pcos, pots: potsP, glucose: gluc,
    starters, questions: qs, ai,
    enough: logged > 0 || medsP.rows.length > 0 || cycles.rows.length > 0,
    files: { pdf: `solia-health-detailed-${today}.pdf` },
  };
}

/** Every string the PDF can print (for the wording tests and the "can't be shown in the PDF" check). */
export function detailedTexts(model) {
  if (!model) return [];
  const t = (x) => (x ? [...(x.head || []), ...(x.rows || []).flat(), x.note, x.none, x.source] : []);
  const d = model.daily;
  return [
    model.header.title, model.header.stage, model.header.period, model.header.logged, model.header.made,
    ...t(model.cover.byMonth), ...model.cover.contents, model.cover.values, model.cover.monthNote, "In this report",
    "Cycles", model.cycles.line, model.cycles.bleedLine, ...(model.cycles.head || []), ...model.cycles.rows.flatMap((r) => r.cells), ...model.cycles.lines, CYCLE_CHART_NOTE, ...model.cycles.chart.map((c) => c.label),
    "Symptoms", "Most frequent", "By month", "By cycle day", model.symptoms.none, model.symptoms.more, ...t(model.symptoms.top), ...t(model.symptoms.byMonth), ...t(model.symptoms.byCycle), SYM_CHART_NOTE, ...model.symptoms.chart.flatMap((c) => [c.label, c.text]),
    "Sleep, mood and movement", "Sleep", "Mood check-ins", "Movement", "Energy after meals", "Average hours slept on nights with hours", "Minutes of movement",
    ...t(d.sleep), d.sleepNone, ...t(d.mood), d.moodNone, ...t(d.move), d.moveNone, ...t(d.meals), d.mealsNone, ...(d.sleep && d.sleep.chart ? d.sleep.chart.map((c) => c.text) : []), ...(d.move ? d.move.chart.map((c) => c.text) : []),
    "Medicines and supplements", ...model.meds.head, ...model.meds.rows.flatMap((r) => r.cells), model.meds.none, model.meds.note,
    ...(model.patterns ? [PATTERNS_HEAD, PATTERNS_NOTE, model.patterns.note, model.patterns.none, model.patterns.guard, ...model.patterns.items.flatMap((x) => [x.sentence, ...x.lines])] : []),
    ...(model.device ? ["Device readings", ...t(model.device)] : []),
    ...(model.pcos ? ["PCOS", "Insulin-resistance signals", "Lab values and waist measures", ...model.pcos.cycleLines, ...t(model.pcos.symptoms), ...t(model.pcos.signals), ...t(model.pcos.labs), model.pcos.framing] : []),
    ...(model.pots ? ["POTS", ...t(model.pots), ...model.pots.lines] : []),
    ...(model.glucose ? ["Glucose", ...t(model.glucose)] : []),
    QUESTIONS_HEAD, QUESTIONS_NOTE, NO_QUESTIONS, ...model.questions,
    ...(model.ai ? [AI_HEAD, aiLine(model.ai.day), model.ai.writeup] : []),
    detailedFooter, `Generated ${fmtDayY(model.today)}`,
  ].filter((x) => typeof x === "string" && x);
}

/* ---------- PDF ---------- */
// Chrome is greys plus the page accent (her stage colour darkened to AA on white, the free report's pdfAccent); the
// chart marks are the data-viz soft ramp: a light step and a dark step, each bar with its number beside it.
const INK = [28, 28, 30], SOFT = [88, 88, 92], HAIR = [200, 200, 204], GRID = [228, 228, 232];
const M = 46;
const BAR = hex2rgb(SOFT_RAMP.light[0]), BAR_DARK = hex2rgb(SOFT_RAMP.light[3]);

/* Upright bars, one per item ({ label, value|null, text, inner?, innerText? }): the value sits above its bar and the
   label under it, so the chart reads without colour. Returns the y under the chart. */
function drawBars(doc, x, y, w, h, items, { max = null, legend = null } = {}) {
  const top = y + 12, base = y + h - 14;
  const hi = max || Math.max(1, ...items.map((i) => i.value || 0));
  const slot = Math.min(96, w / Math.max(1, items.length)), bw = Math.min(34, slot * 0.6);
  doc.line(x, base, x + w, base, { rgb: HAIR, width: 0.6 });
  items.forEach((it, i) => {
    const cx = x + slot * i + slot / 2;
    if (it.value != null && it.value > 0) {
      const bh = Math.max(1.5, (it.value / hi) * (base - top));
      doc.rect(cx - bw / 2, base - bh, bw, bh, { fill: BAR, stroke: BAR_DARK, width: 0.5 });
      if (it.inner != null && it.inner > 0) {
        const ih = Math.min(bh, Math.max(1.5, (it.inner / hi) * (base - top)));
        doc.rect(cx - bw / 2, base - ih, bw, ih, { fill: BAR_DARK });
        if (it.innerText && ih >= 8) doc.text(cx, base - ih / 2 + 2.4, it.innerText, { size: 6.6, bold: true, rgb: [255, 255, 255], align: "center" });
      }
      doc.text(cx, base - bh - 3, it.text, { size: 7, bold: true, rgb: INK, align: "center" });
    } else doc.text(cx, base - 3, it.text || dash, { size: 7, rgb: SOFT, align: "center" });
    doc.text(cx, base + 9, it.label, { size: 6.6, rgb: SOFT, align: "center" });
  });
  let yy = y + h + 2;
  if (legend) yy = doc.wrap(x, yy + 6, w, legend, { size: 7.2, rgb: SOFT });
  return yy;
}
/* Lying bars, one row per item ({ label, value, inner, text }): label, bar, then the words. */
function drawRows(doc, x, y, w, items, { max = null } = {}) {
  const hi = max || Math.max(1, ...items.map((i) => i.value || 0));
  const lw = 118, tw = 150, bw = w - lw - tw - 12;
  let yy = y;
  for (const it of items) {
    doc.text(x, yy + 7, it.label, { size: 8, rgb: INK });
    doc.rect(x + lw, yy, bw, 9, { fill: GRID });
    const len = Math.max(1.5, (it.value / hi) * bw);
    doc.rect(x + lw, yy, len, 9, { fill: BAR, stroke: BAR_DARK, width: 0.5 });
    if (it.inner > 0) doc.rect(x + lw, yy, Math.max(1.5, (it.inner / hi) * bw), 9, { fill: BAR_DARK });
    doc.text(x + lw + bw + 8, yy + 7, it.text, { size: 7.6, rgb: INK });
    yy += 15;
  }
  return yy;
}

/** The PDF for `model`, drawn with `PdfDoc` (lib/pdf.js, passed in by the caller). accentHex: her stage palette's
    primary (chrome only: section labels and the header rule), darkened to AA on white. → Uint8Array. */
export function detailedPdf(model, PdfDoc, accentHex = null) {
  const accent = pdfAccent(accentHex);
  const doc = new PdfDoc({ paper: model.paper, margin: M, bottom: 44 });
  const X = M, W = doc.W - 2 * M;
  let y = 0;
  const header = () => {
    doc.page();
    y = M + 2;
    doc.text(X, y + 8, model.header.title, { size: 15, bold: true, rgb: INK });
    y += 24;
    doc.text(X, y, `${model.header.period}  ·  ${model.header.stage}`, { size: 8.8, rgb: INK });
    y += 12;
    doc.text(X, y, `${model.header.logged}  ·  ${model.header.made}`, { size: 8, rgb: SOFT });
    y += 6;
    doc.line(X, y, X + W, y, { rgb: accent, width: 1.2 });
    y += 4;
  };
  const room = (need) => { const before = doc.pages.length; y = doc.ensure(y, need); if (doc.pages.length !== before) y = doc.top + 8; };
  const label = (t, need = 60) => {
    y += 14; room(need);
    doc.text(X, y, t.toUpperCase(), { size: 7.6, bold: true, rgb: accent, spacing: 0.9 });
    doc.line(X, y + 4, X + W, y + 4, { rgb: HAIR, width: 0.5 });
    y += 17;
  };
  const sub = (t, need = 40) => { y += 6; room(need); doc.text(X, y, t, { size: 9, bold: true, rgb: INK }); y += 12; };
  const para = (t, o = {}) => { if (!t) return; y = doc.wrap(X, y, W, t, { size: o.size || 8.6, rgb: o.rgb || INK, bold: !!o.bold, gap: 1.35 }); };
  const note = (t) => para(t, { size: 7.4, rgb: SOFT });
  const table = (tb, widths, size = 8) => {
    if (!tb || !tb.rows.length) return;
    const ws = widths || tb.head.map((_, i) => (i === 0 ? 0.28 : 0.72 / (tb.head.length - 1)));
    y = doc.table(X, y - 6, tb.head.map((h, i) => ({ label: h, w: ws[i] * W })), tb.rows, { size, pad: 2.6 }) + 12;
  };
  const chart = (h, draw) => { room(h + 22); y = draw(y) + 8; };

  // ----- cover -----
  header();
  label("In this report", 40);
  para(model.cover.contents.map((c, i) => `${i + 1}. ${c}`).join("   "));
  y += 4;
  para(model.cover.values);
  label("Days logged", 60);
  note(model.cover.monthNote); y += 6;
  table(model.cover.byMonth, [0.34, 0.33, 0.33]);

  // ----- cycles -----
  const c = model.cycles;
  label("Cycles", 70);
  if (!c.shown) { para(c.line); para(c.bleedLine); }
  else {
    for (const l of c.lines) para(l);
    if (c.chart.length >= 2) { y += 2; chart(112, (yy) => drawBars(doc, X, yy, W, 112, c.chart, { legend: CYCLE_CHART_NOTE })); }
    if (c.rows.length) { y += 6; table({ head: c.head, rows: c.rows.map((r) => r.cells) }, [0.24, 0.2, 0.2, 0.36]); }
  }

  // ----- symptoms -----
  const s = model.symptoms;
  label("Symptoms", s.none ? 60 : 300);
  if (s.none) para(s.none);
  else {
    sub("Most frequent");
    y += 2;
    y = drawRows(doc, X, y, W, s.chart) + 8;
    note(SYM_CHART_NOTE);
    if (s.more) { y += 2; note(s.more); }
    y += 8;
    table(s.top, [0.5, 0.25, 0.25]);
    sub("By month", 70);
    note(MONTH_NOTE); y += 6;
    table(s.byMonth, null, model.months.length > 8 ? 7 : 8);
    if (s.byCycle) {
      sub("By cycle day", 70);
      note(s.byCycle.note); y += 6;
      table(s.byCycle);
    }
  }

  // ----- sleep, mood, movement, energy after meals -----
  const d = model.daily;
  label("Sleep, mood and movement", 150);
  sub("Sleep");
  if (d.sleep) {
    table(d.sleep);
    if (d.sleep.chart) chart(92, (yy) => drawBars(doc, X, yy, W, 92, d.sleep.chart, { legend: "Average hours slept on nights with hours" }));
  } else para(d.sleepNone);
  sub("Mood check-ins");
  if (d.mood) table(d.mood, [0.16, 0.14, 0.14, 0.14, 0.14, 0.14, 0.14]); else para(d.moodNone);
  sub("Movement", 60);
  if (d.move) {
    table(d.move);
    chart(92, (yy) => drawBars(doc, X, yy, W, 92, d.move.chart, { legend: "Minutes of movement" }));
  } else para(d.moveNone);
  if (d.meals !== undefined) {
    sub("Energy after meals", 60);
    if (d.meals) table(d.meals); else para(d.mealsNone);
  }

  // ----- medicines and supplements -----
  label("Medicines and supplements", 70);
  if (model.meds.rows.length) { note(model.meds.note); y += 6; table({ head: model.meds.head, rows: model.meds.rows.map((r) => r.cells) }, [0.34, 0.16, 0.18, 0.32]); }
  else para(model.meds.none);

  // ----- patterns worth discussing (Pro "What's affecting me", the same items as the Patterns tab) -----
  if (model.patterns) {
    const pt = model.patterns;
    label(PATTERNS_HEAD, 90);
    note(PATTERNS_NOTE); y += 4;
    if (pt.none) para(pt.none);
    pt.items.forEach((it, i) => {
      room(46);
      y += 4;
      doc.text(X, y, `${i + 1}.`, { size: 8.8, bold: true, rgb: accent });
      y = doc.wrap(X + 14, y, W - 14, it.sentence, { size: 8.8, bold: true, rgb: INK, gap: 1.35 });
      for (const l of it.lines) y = doc.wrap(X + 14, y, W - 14, l, { size: 7.8, rgb: SOFT, gap: 1.35 });
    });
    y += 4;
    para(pt.note, { size: 8.2, bold: true });
    if (pt.guard) note(pt.guard);
  }

  // ----- device readings -----
  if (model.device) {
    label("Device readings", 70);
    para(model.device.source, { size: 8 });
    if (model.device.none) para(model.device.none);
    else { note(model.device.note); y += 6; table(model.device, [0.16, 0.14, 0.2, 0.16, 0.16, 0.18]); }
  }

  // ----- modules -----
  if (model.pcos) {
    const p = model.pcos;
    label("PCOS", 240);
    note(p.framing); y += 4;
    for (const l of p.cycleLines) para(l);
    y += 4; note(p.symptoms.note); y += 6;
    table(p.symptoms, [0.5, 0.25, 0.25]);
    sub("Insulin-resistance signals", 60);
    y += 2; table(p.signals, [0.6, 0.4]);
    sub("Lab values and waist measures", 50);
    note(p.labs.note);
    if (p.labs.rows.length) { y += 6; table(p.labs, [0.4, 0.3, 0.3]); } else para(p.labs.none);
  }
  if (model.pots) {
    label("POTS", 70);
    if (model.pots.none) para(model.pots.none);
    else { for (const l of model.pots.lines) para(l); }
    note(model.pots.note);
    if (!model.pots.none) { y += 6; table(model.pots, [0.13, 0.11, 0.11, 0.11, 0.11, 0.11, 0.1, 0.12, 0.1], 7.6); }
  }
  if (model.glucose) {
    label("Glucose", 70);
    if (model.glucose.none) para(model.glucose.none);
    else { note(model.glucose.note); y += 6; table(model.glucose, [0.15, 0.17, 0.14, 0.16, 0.16, 0.22]); }
  }

  // ----- questions to ask -----
  doc.page(); y = doc.top + 2;
  label(QUESTIONS_HEAD, 60);
  note(QUESTIONS_NOTE);
  y += 10;
  if (!model.questions.length) para(NO_QUESTIONS, { rgb: SOFT });
  model.questions.forEach((q, i) => {
    room(40);
    doc.text(X, y, `${i + 1}.`, { size: 10.5, bold: true, rgb: accent });
    y = doc.wrap(X + 18, y, W - 18, q, { size: 10.5, rgb: INK, gap: 1.4 });
    doc.line(X + 18, y - 4, X + W, y - 4, { rgb: GRID, width: 0.5 });
    y += 14;
  });

  // ----- her saved weekly write-up, only when she ticked it -----
  if (model.ai) {
    doc.page(); y = doc.top + 2;
    label(AI_HEAD, 60);
    note(aiLine(model.ai.day));
    y += 8;
    y = doc.wrap(X, y, W, model.ai.writeup, { size: 9, rgb: INK, gap: 1.4 });
  }

  doc.footer((n, m, dd) => {
    dd.line(M, dd.H - 30, dd.W - M, dd.H - 30, { rgb: HAIR, width: 0.4 });
    dd.text(M, dd.H - 20, detailedFooter, { size: 7, rgb: SOFT });
    dd.text(dd.W / 2, dd.H - 20, `Page ${n} of ${m}`, { size: 7, align: "center", rgb: SOFT });
    dd.text(dd.W - M, dd.H - 20, `Generated ${fmtDayY(model.today)}`, { size: 7, align: "right", rgb: SOFT });
  });
  return doc.bytes();
}

export { QUESTIONS_MAX, QUESTION_LEN };
