/* The visit report (Patterns → Report, components/ProviderReport.jsx): her log as a headline strip of figures and a few
   charts a clinician can read in half a minute, on screen and as a one-page PDF. Pure: no React, no storage, no network.

   - reportModel() builds everything both surfaces show. A section she leaves out is ABSENT from the model (no key), so
     neither the screen nor the file can draw it.
   - fileModel() is the model the PDF is drawn from: the same sections, minus readings from a connected device (Privacy
     & your data says her files never include those; lib/disclosures.js filesSentence), trimmed to what one page holds.
   - providerPdf() draws that one page with lib/pdf.js: greys for the data marks, so it prints in greyscale without
     losing meaning (length is a bar, strength is a darker box AND a legend, flags are words).

   What is deliberately NOT here: sex, pregnancy tests, the pill check, her own tags and "feeling unwell" (the day-details card
   tells her those are never part of the doctor summary, and that stays true); any verdict. "Unusual" appears
   only where the engine already marks a cycle (engine.js unusualCycles via cycleSummary).

   Free: the 1- and 3-month ranges (the free clinician summary already covers 90 days). Pro (`detailedReport`): 6 and 12
   months, everything, and the marked-taken counts, which are part of the detailed report today. */
import { cycleStarts, cycleSpans, cycleSummary, isPeriodDay, isImported, daysBetween, addDays } from "./engine.js";
import { cycleStats, flowLevel, trendSeries, TREND_MIN } from "./cycleStats.js";
import { ALL_SYM, GSYM } from "./constants.js";
import { kindLabel } from "./trying.js";
import { fmtDay, fmtDayY, fmtRange } from "./potsReport.js";
import { periodRange, monthsIn } from "./detailedReport.js";
import { lifeStage, pdfAccent, SUMMARY_MADE, PATIENT_DATA } from "./clinicianSummary.js";
import { cleanQuestions } from "./visitQuestions.js";

export const REPORT_TITLE = "Solia Health · Visit report";
export const RANGES = Object.freeze([1, 3, 6, 12, 0]); // months; 0 = everything she has logged
export const FREE_RANGES = Object.freeze([1, 3]);
export const DEFAULT_RANGE = 3;
export const rangeLabel = (m) => (m === 0 ? "All" : m === 1 ? "1 month" : `${m} months`);
export const rangeFree = (m) => FREE_RANGES.includes(m);
/** The range she gets: her pick when her plan covers it, else the free default. */
export const rangeFor = (m, pro) => (RANGES.includes(m) && (pro || rangeFree(m)) ? m : DEFAULT_RANGE);

/* The parts she can leave out, in page order. `on` is the starting state; notes start off on every visit. */
export const SECTIONS = Object.freeze([
  Object.freeze({ id: "cycles", label: "Cycle timeline", on: true }),
  Object.freeze({ id: "symptoms", label: "Symptom map", on: true }),
  Object.freeze({ id: "bleeding", label: "Bleeding", on: true }),
  Object.freeze({ id: "trends", label: "Trends", on: true }),
  Object.freeze({ id: "meds", label: "Medicines and what I'm trying", on: true }),
  Object.freeze({ id: "medChecks", label: "Days I marked them taken", on: false, pro: true, sensitive: true }),
  Object.freeze({ id: "questions", label: "My questions for the visit", on: true }),
  Object.freeze({ id: "notes", label: "My day notes", on: false, sensitive: true }),
]);
export const defaultInclude = () => Object.fromEntries(SECTIONS.map((s) => [s.id, s.on]));
/** Her choices as a full map of booleans; anything not a boolean falls back to the starting state. */
export const cleanInclude = (inc, pro = false) => Object.fromEntries(SECTIONS.map((s) => [s.id, (s.pro && !pro) ? false : (inc && typeof inc[s.id] === "boolean" ? inc[s.id] : s.on)]));

export const MAP_SYMPTOMS = 6;   // rows of the symptom map, most-logged first
export const MAP_DAYS_MIN = 28, MAP_DAYS_MAX = 40; // cycle-day columns
export const MAP_COLS_MAX = 26;  // week or month columns
export const CYCLES_SCREEN = 12; // cycle rows on screen, newest kept
export const PDF_CAPS = Object.freeze({ cycles: 7, symptoms: 6, trends: 4, meds: 5, questions: 5, notes: 3 });
export const NOTE_LEN = 280;
export const SEVERITY = Object.freeze(["", "mild", "moderate", "strong"]);

export const REPORT_COPY = Object.freeze({
  title: "Visit report",
  lead: "Your log as a few charts your clinician can read in half a minute. Tap a cycle or a square to see what is behind it.",
  rangeLab: "Time covered",
  proRange: (m) => `${rangeLabel(m)}, with Pro`,
  includeLab: "Choose what's included",
  includeHint: "The sections above are the ones the PDF holds. Anything you switch off is left out of both.",
  offNote: "Off unless you turn it on, every time you open this page.",
  never: "Never in this report: sex, pregnancy tests, the pill check, your own tags and feeling unwell.",
  sameAsText: "The same as text",
  make: "Download visit report", makeNative: "Share visit report…", makeSub: "one page · made on this device",
  privacy: "Made on this device. Nothing is sent to make it, and it leaves your device only if you share the file yourself.",
  deviceNote: "On this screen only. Readings from a connected device are never put in a file.",
  selfReported: "Everything here is what you logged yourself. It describes your log; it is not a diagnosis.",
  ready: "Visit report ready to share", downloaded: "Visit report downloaded", failed: "The report could not be made. Try again.",
  empty: "Nothing logged in this time yet. Log a day and it shows up here.",
  pdfTrim: "The PDF is one page, so it keeps the newest and most-logged rows. Anything it leaves out is counted on the page.",
  mapByDay: "Each square is one cycle day, counted from a logged period start. Its shade is the strongest it was logged on that day; the key shows mild, moderate and strong. No cycle phase is named.",
  mapByTime: (unit) => `Each square is one ${unit}. Its shade is the strongest it was logged in that ${unit}; the key shows mild, moderate and strong.`,
  mapNoStart: "No period start is logged yet, so this is drawn by time, not by cycle day.",
  tlNote: "Each bar is one cycle, from one period start to the next. The small squares are logged period days.",
  bleedNote: "Flow as you logged it, by day of the period. Spotting is counted apart and is not a period day.",
  trendNote: "Each line is its own measure with its own scale, oldest to newest.",
});

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v) => typeof v === "number" && Number.isFinite(v);
const pl = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const symLabel = (id, labels) => (labels && typeof labels[id] === "string" && labels[id]) || ALL_SYM[id] || GSYM[id] || id;
const round1 = (x) => Math.round(x * 10) / 10;

/* ---------- parts ---------- */

function rangeOf(today, months, sorted) {
  if (months !== 0) { const r = periodRange(today, months); return { ...r, all: false }; }
  const from = sorted.length ? sorted[0].date : today;
  return { months: 0, from, to: today, n: daysBetween(from, today) + 1, all: true };
}

function figuresPart({ stats, cyclesOn, logged, range, top, imported }) {
  const out = [];
  if (cyclesOn) {
    out.push(stats.typical != null
      ? { id: "typical", label: "Typical cycle", value: String(stats.typical), unit: stats.typical === 1 ? "day" : "days", line: stats.n === 1 ? "The one complete cycle in this time." : `The middle of ${stats.n} complete cycles.` }
      : { id: "typical", label: "Typical cycle", value: null, line: "Needs one complete cycle: two period starts logged." });
    out.push(stats.spread != null
      ? { id: "variation", label: "Variation", value: String(stats.spread), unit: stats.spread === 1 ? "day" : "days", line: `Shortest ${stats.range[0]}, longest ${stats.range[1]} days.` }
      : { id: "variation", label: "Variation", value: null, line: "Needs two complete cycles to compare." });
    out.push(stats.period.days != null
      ? { id: "period", label: "Typical period", value: String(stats.period.days), unit: stats.period.days === 1 ? "day" : "days", line: stats.period.n < 2 ? "Logged in one complete cycle." : stats.period.range[0] === stats.period.range[1] ? `The same in all ${stats.period.n} cycles.` : `Between ${stats.period.range[0]} and ${stats.period.range[1]} days logged.` }
      : { id: "period", label: "Typical period", value: null, line: "Needs period days logged in a complete cycle." });
  } else {
    out.push(top
      ? { id: "top", label: "Most logged", value: String(top.days), unit: top.days === 1 ? "day" : "days", line: `${top.label}, the symptom logged most often.` }
      : { id: "top", label: "Most logged", value: null, line: "Needs a symptom logged in this time." });
  }
  out.push({ id: "logged", label: "Days logged", value: String(logged), unit: `of ${range.n}`, line: imported ? `Your own check-ins. ${pl(imported, "more day")} came from another app.` : "Days with a check-in of your own." });
  out.push({ id: "range", label: "Range covered", value: fmtRange(range.from, range.to), unit: "", line: range.all ? "Everything in your log." : `The last ${rangeLabel(range.months)}.`, wide: true });
  return out;
}

/* One row per cycle that touches the range, oldest first; the open cycle last. */
function cyclesPart({ sorted, starts, spans, flags, range, today }) {
  const sum = cycleSummary({ starts, cycles: spans }, flags, today);
  const mark = new Map(sum.rows.map((r) => [r.start, r]));
  const rowOf = (start, next, len, counted, open) => {
    const inSpan = sorted.filter((d) => d.date >= start && d.date < next);
    const flow = [];
    let heavy = 0, spot = 0;
    for (const d of inSpan) {
      const day = daysBetween(start, d.date) + 1;
      if (d.period === true && d.flow === "spot") { spot++; continue; }
      if (!isPeriodDay(d)) continue;
      const level = flowLevel(d.flow);
      if (d.flow === "heavy" || d.flow === "flood") heavy++;
      flow.push({ day, level, id: level ? d.flow : null });
    }
    const m = mark.get(start);
    const row = {
      start, next: open ? null : next, len, counted, open,
      excluded: !open && !!m && m.excluded === true, unusual: !open && m ? m.unusual || null : null,
      periodDays: flow.length, flow, heavy, spot, imported: inSpan.filter(isImported).length,
    };
    row.label = open ? `From ${fmtDay(start)}, still open` : `From ${fmtDay(start)}`;
    row.detail = cycleWords(row);
    return row;
  };
  const rows = spans.filter((s) => s.next > range.from).map((s) => rowOf(s.start, s.next, s.len, s.counted, false));
  const last = starts.length ? starts[starts.length - 1] : null;
  if (last && last <= today) rows.push(rowOf(last, addDays(today, 1), daysBetween(last, today) + 1, false, true));
  const shown = rows.slice(-CYCLES_SCREEN);
  const scale = Math.max(28, ...shown.map((r) => r.len));
  return {
    rows: shown, more: rows.length - shown.length, scale,
    none: shown.length ? null : "No period start is logged in this time. Log the first day of a period and the timeline starts.",
    note: REPORT_COPY.tlNote,
    lines: shown.map((r) => r.detail.join(" ")),
  };
}
function cycleWords(r) {
  const out = [];
  out.push(r.open ? `Cycle from ${fmtDayY(r.start)}: day ${r.len} today, still open.` : `Cycle from ${fmtDayY(r.start)} to ${fmtDayY(addDays(r.next, -1))}: ${pl(r.len, "day")}.`);
  if (!r.open && !r.counted) out.push("Outside 15 to 120 days, so it is not counted in any figure.");
  if (r.excluded) out.push("You left this cycle out of predictions.");
  if (r.unusual) out.push(`Marked unusual by the app: ${r.unusual}er than your others.`);
  out.push(r.periodDays ? `${pl(r.periodDays, "period day")} logged${r.heavy ? `, ${r.heavy} heavy or flooding` : ""}.` : "No period day logged.");
  if (r.spot) out.push(`${pl(r.spot, "spotting day")}.`);
  if (r.imported) out.push(`${pl(r.imported, "day")} brought in from another app.`);
  return out;
}

/* Symptoms × cycle day, or × week / month when cycle days do not apply. Own check-ins only. */
function symptomsPart({ own, starts, cyclesOn, range, labels, spans }) {
  const count = new Map(), strongDays = new Map();
  for (const e of own) {
    if (!isObj(e.sym)) continue;
    for (const [id, v] of Object.entries(e.sym)) {
      if (!num(v) || v <= 0) continue;
      count.set(id, (count.get(id) || 0) + 1);
      if (v >= 2) strongDays.set(id, (strongDays.get(id) || 0) + 1);
    }
  }
  const top = [...count.entries()].sort((a, b) => b[1] - a[1] || symLabel(a[0], labels).localeCompare(symLabel(b[0], labels))).slice(0, MAP_SYMPTOMS);
  const byDay = cyclesOn && starts.length > 0;
  let cols, colOf, unit, skipped = 0;
  if (byDay) {
    const lens = spans.filter((s) => s.counted && s.next > range.from).map((s) => s.len);
    const n = Math.min(MAP_DAYS_MAX, Math.max(MAP_DAYS_MIN, ...lens));
    cols = Array.from({ length: n }, (_, i) => ({ key: String(i + 1), label: `Cycle day ${i + 1}`, short: String(i + 1) }));
    colOf = (iso) => { let st = null; for (const s of starts) { if (s <= iso) st = s; else break; } if (!st) return -1; const cd = daysBetween(st, iso) + 1; return cd <= n ? cd - 1 : -2; };
    unit = "cycle day";
  } else if (range.n <= 100) {
    const weeks = Math.ceil(range.n / 7);
    cols = Array.from({ length: weeks }, (_, i) => { const from = addDays(range.from, i * 7); return { key: from, label: `Week of ${fmtDay(from)}`, short: fmtDay(from) }; });
    colOf = (iso) => Math.floor(daysBetween(range.from, iso) / 7);
    unit = "week";
  } else {
    const mons = monthsIn(range.from, range.to).slice(-MAP_COLS_MAX);
    cols = mons.map((m) => ({ key: m.key, label: m.label, short: m.label, from: m.from, to: m.to }));
    colOf = (iso) => cols.findIndex((c) => iso >= c.from && iso <= c.to);
    unit = "month";
  }
  const rows = top.map(([id, days]) => {
    const cells = cols.map(() => ({ n: 0, max: 0 }));
    for (const e of own) {
      const v = isObj(e.sym) ? e.sym[id] : 0;
      if (!num(v) || v <= 0) continue;
      const i = colOf(e.date);
      if (i < 0 || i >= cells.length) { if (i === -2) skipped++; continue; }
      cells[i].n++; cells[i].max = Math.max(cells[i].max, Math.min(3, Math.round(v)));
    }
    const label = symLabel(id, labels), strong = strongDays.get(id) || 0;
    const hit = cells.map((c, i) => ({ ...c, i })).filter((c) => c.n > 0);
    const peak = hit.slice().sort((a, b) => b.n - a.n || b.max - a.max || a.i - b.i).slice(0, 3).sort((a, b) => a.i - b.i);
    const where = !hit.length ? "" : byDay ? ` Most often on cycle ${peak.length === 1 ? "day" : "days"} ${peak.map((c) => cols[c.i].short).join(", ")}.` : ` Most often in the ${unit} of ${peak.map((c) => cols[c.i].short).join(", ")}.`;
    return { id, label, days, strong, cells, line: `${label}: logged on ${pl(days, "day")}${strong ? `, ${strong} of them moderate or strong` : ""}.${where}` };
  });
  return {
    by: byDay ? "day" : unit, unit, cols, rows, more: count.size - rows.length, skipped,
    none: rows.length ? null : "No symptom is logged in this time.",
    note: byDay ? REPORT_COPY.mapByDay : REPORT_COPY.mapByTime(unit), fallback: cyclesOn && !byDay ? REPORT_COPY.mapNoStart : null,
    lines: rows.map((r) => r.line),
  };
}
/** What one square of the symptom map stands for, in words. */
export function cellWords(part, row, i) {
  const c = row.cells[i], col = part.cols[i];
  if (!c || !col) return "";
  const where = part.by === "day" ? `${row.label} on ${col.label.toLowerCase()}` : `${row.label}, ${col.label.replace(/^Week/, "week")}`;
  if (!c.n) return `${where}: not logged.`;
  return `${where}: logged on ${pl(c.n, "day")}, strongest ${SEVERITY[c.max] || "mild"}.`;
}

function bleedingPart({ win, stats, range }) {
  const bleed = win.filter((e) => e.period === true);
  const pdays = bleed.filter(isPeriodDay);
  const heavy = pdays.filter((e) => e.flow === "heavy").length, flood = pdays.filter((e) => e.flow === "flood").length;
  const spots = bleed.filter((e) => e.flow === "spot");
  const pset = new Set(pdays.map((e) => e.date));
  const between = spots.filter((e) => ![-2, -1, 1, 2].some((k) => pset.has(addDays(e.date, k)))).length;
  const noLevel = pdays.filter((e) => flowLevel(e.flow) == null).length;
  const rows = stats.flow.rows.map((r) => ({ day: r.day, level: r.level, label: r.label, n: r.n, of: r.of }));
  const counts = [
    { id: "pdays", label: "Period days", n: pdays.length },
    { id: "heavy", label: "Heavy days", n: heavy },
    { id: "flood", label: "Flooding days", n: flood },
    { id: "spot", label: "Spotting days", n: spots.length },
    { id: "between", label: "Spotting away from a period", n: between },
  ];
  const any = pdays.length + spots.length > 0;
  return {
    rows, periods: stats.flow.periods, counts, noLevel,
    none: any ? null : "No bleeding is logged in this time.",
    flowNone: rows.length ? null : "The flow chart needs a flow level logged on period days in a complete cycle.",
    note: REPORT_COPY.bleedNote,
    lines: !any ? [] : [
      `${pl(pdays.length, "period day")} logged from ${fmtDay(range.from)} to ${fmtDay(range.to)}: ${heavy} heavy, ${flood} flooding.`,
      `${pl(spots.length, "spotting day")}; ${between} of them more than two days from a period day.`,
      ...(noLevel ? [`${pl(noLevel, "period day")} had no flow level.`] : []),
      ...rows.map((r) => `Period day ${r.day}: usually ${r.label.toLowerCase()} (${r.n} of ${pl(r.of, "period")}).`),
    ],
  };
}

const SCALES = Object.freeze([["moodq", "Mood"], ["stress", "Stress"], ["fatigue", "Fatigue"]]);
const DEVICE_TOPICS = Object.freeze(["rhr", "temp"]);
function topicOf(id, label, unit, digits, pts, range) {
  const points = pts.slice().sort((a, b) => a.iso.localeCompare(b.iso));
  const n = points.length, vs = points.map((p) => p.v);
  return { id, label, unit, digits, points, n, ready: n >= TREND_MIN, min: n ? Math.min(...vs) : null, max: n ? Math.max(...vs) : null, avg: n ? vs.reduce((a, v) => a + v, 0) / n : null, first: n ? points[0].v : null, last: n ? points[n - 1].v : null, from: range.from, to: range.to };
}
const fmtV = (t, v) => (v == null ? "" : `${Number(v).toFixed(t.digits)}`.replace(/\.0+$/, ""));
function trendsPart({ sorted, own, bodyLog, wear, fertOn, tempUnit, range, today }) {
  const base = trendSeries({ entries: sorted, bodyLog, wear, todayIso: today, days: range.n, fertOn, tempUnit });
  const scales = SCALES.map(([id, label]) => topicOf(id, label, "of 10", 0, own.filter((e) => isObj(e.scales) && num(e.scales[id]) && e.scales[id] >= 0 && e.scales[id] <= 10).map((e) => ({ iso: e.date, v: e.scales[id] })), range)).filter((t) => t.n > 0);
  const order = ["sleep", "pain", "moodq", "stress", "fatigue", "bbt", "rhr", "temp"];
  const topics = [...base.map((t) => topicOf(t.id, t.label, t.unit, t.digits, t.points, range)), ...scales].map((t) => ({ ...t, device: DEVICE_TOPICS.includes(t.id) })).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  for (const t of topics) {
    t.line = !t.ready ? `${t.label}: ${t.n} of the ${TREND_MIN} values a chart needs.`
      : `${t.label}: ${pl(t.n, "value")}, from ${fmtV(t, t.min)} to ${fmtV(t, t.max)} ${t.unit}, average ${fmtV(t, round1(t.avg))}. First ${fmtV(t, t.first)}, latest ${fmtV(t, t.last)}.`;
    t.summary = t.ready ? `${fmtV(t, t.min)}–${fmtV(t, t.max)} ${t.unit} · average ${fmtV(t, round1(t.avg))}` : `${t.n} of ${TREND_MIN} values`;
  }
  return { topics, none: topics.length ? null : "No sleep hours, pain, mood, stress or temperature values are logged in this time.", note: REPORT_COPY.trendNote, lines: topics.map((t) => t.line) };
}

function medsPart({ meds, medLog, range, checks }) {
  const log = isObj(medLog) ? medLog : {};
  const days = checks ? Object.keys(log).filter((d) => ISO.test(d) && d >= range.from && d <= range.to) : [];
  const rows = [];
  for (const m of Array.isArray(meds) ? meds : []) {
    if (!isObj(m) || typeof m.name !== "string" || !m.name.trim()) continue;
    const name = m.name.trim().slice(0, 60), started = ISO.test(String(m.started)) ? m.started : null;
    const row = { id: m.id, name, kind: kindLabel(m.kind), started };
    let tail = "";
    if (checks) {
      const yes = days.filter((d) => isObj(log[d]) && log[d][m.id] === true).length, no = days.filter((d) => isObj(log[d]) && log[d][m.id] === false).length;
      row.taken = yes; row.notTaken = no;
      tail = yes + no ? ` Marked taken or done on ${yes} of ${pl(yes + no, "day")} answered.` : " No days answered.";
    }
    row.line = `${name} (${row.kind})${started ? `, since ${fmtDayY(started)}` : ""}.${tail}`;
    rows.push(row);
  }
  rows.sort((a, b) => String(b.started || "").localeCompare(String(a.started || "")));
  return { rows, checks: !!checks, none: rows.length ? null : "Nothing listed under What I'm trying.", note: "Names, kinds and start dates as you entered them. Not checked for doses or interactions.", lines: rows.map((r) => r.line) };
}

function notesPart(own) {
  const rows = own.filter((e) => typeof e.note === "string" && e.note.trim()).map((e) => ({ date: e.date, text: e.note.trim().slice(0, NOTE_LEN) })).reverse();
  return { rows, none: rows.length ? null : "No day notes in this time.", lines: rows.map((r) => `${fmtDay(r.date)}: ${r.text}`) };
}

/* ---------- the model ---------- */

/**
 * days: her day entries; today: ISO; months: 1 | 3 | 6 | 12 | 0 (all); pro: her plan covers the detailed report;
 * flags: cycleFlags; meds / medLog; bodyLog; questions: her saved visit questions; wear: wearable rows (skipped nights
 * already left out) or null; include: her choices (cleanInclude); labels: symptom id → her label, when she renamed any.
 */
export function reportModel({ days = [], today, months = DEFAULT_RANGE, pro = false, stage = "periods", stageName = "", flags = {}, meds = [], medLog = {}, bodyLog = {}, questions = [], wear = null, fertOn = false, tempUnit = "C", include = null, labels = null, paper = "a4" } = {}) {
  const sorted = (Array.isArray(days) ? days : []).filter((e) => isObj(e) && typeof e.date === "string" && ISO.test(e.date) && e.date <= today).slice().sort((a, b) => a.date.localeCompare(b.date));
  const m = rangeFor(months, pro);
  const range = rangeOf(today, m, sorted);
  const inc = cleanInclude(include, pro);
  const win = sorted.filter((e) => e.date >= range.from);
  const own = win.filter((e) => !isImported(e));
  const logged = new Set(own.map((e) => e.date)).size, imported = new Set(win.filter(isImported).map((e) => e.date)).size;
  const stageWords = lifeStage(stage, stageName);
  const cyclesOn = stage !== "preg" && stageWords !== "Menopause";
  const starts = cyclesOn ? cycleStarts(sorted) : [];
  const spans = cycleSpans(starts);
  const stats = cycleStats({ sorted, starts, cycles: spans.filter((s) => s.next > range.from), flags });
  const symptoms = symptomsPart({ own, starts, cyclesOn, range, labels, spans });
  const top = symptoms.rows[0] ? { label: symptoms.rows[0].label, days: symptoms.rows[0].days } : null;
  const model = {
    paper, today, range, months: m, pro: !!pro, stage, cyclesOn, logged, imported, include: inc,
    header: {
      title: REPORT_TITLE, stage: stageWords,
      period: `${fmtRange(range.from, range.to)} · ${pl(logged, "day")} logged of ${range.n}`,
      made: SUMMARY_MADE, generated: `Generated ${fmtDayY(today)}`,
    },
    figures: figuresPart({ stats, cyclesOn, logged, range, top, imported }),
    basis: cyclesOn && stats.n ? (stats.n === 1 ? "Figures stand on the one complete cycle in this time." : `Figures stand on the ${stats.n} most recent complete cycles in this time${stats.excluded ? `; ${pl(stats.excluded, "cycle")} you left out ${stats.excluded === 1 ? "is" : "are"} not in them` : ""}.`) : null,
    sections: [],
    files: { pdf: `solia-health-visit-report-${today}.pdf` },
  };
  const add = (id, part) => { model[id] = part; model.sections.push(id); };
  if (inc.cycles && cyclesOn) add("cycles", cyclesPart({ sorted, starts, spans, flags, range, today }));
  if (inc.symptoms) add("symptoms", symptoms);
  if (inc.bleeding && cyclesOn) add("bleeding", bleedingPart({ win, stats, range }));
  if (inc.trends) add("trends", trendsPart({ sorted, own, bodyLog, wear, fertOn, tempUnit, range, today }));
  if (inc.meds) add("meds", medsPart({ meds, medLog, range, checks: inc.medChecks }));
  if (inc.questions) { const qs = cleanQuestions(questions); add("questions", { rows: qs, none: qs.length ? null : "No questions added.", lines: qs.slice() }); }
  if (inc.notes) add("notes", notesPart(own));
  model.enough = logged > 0 || imported > 0;
  return model;
}
/** The sections this stage and plan can offer, for the include toggles: [{ id, label, on, sensitive }]. */
export function sectionChoices(model) {
  return SECTIONS.filter((s) => (model.cyclesOn || (s.id !== "cycles" && s.id !== "bleeding")) && (!s.pro || model.pro)).map((s) => ({ id: s.id, label: s.label, on: model.include[s.id], sensitive: !!s.sensitive }));
}

/**
 * The model the file is drawn from: no device readings, and each list trimmed to what one page holds, with what was
 * left out counted (`cut`). A section missing from `model` stays missing.
 */
export function fileModel(model) {
  const f = { ...model, cut: {} };
  const trim = (id, key, cap, fromEnd = false) => {
    if (!f[id]) return;
    const all = f[id][key];
    f.cut[id] = Math.max(0, all.length - cap) + (f[id].more > 0 ? f[id].more : 0);
    f[id] = { ...f[id], [key]: fromEnd ? all.slice(-cap) : all.slice(0, cap) };
  };
  trim("cycles", "rows", PDF_CAPS.cycles, true);
  trim("symptoms", "rows", PDF_CAPS.symptoms);
  if (f.trends) { const topics = f.trends.topics.filter((t) => !t.device); f.trends = { ...f.trends, topics: topics.filter((t) => t.ready).slice(0, PDF_CAPS.trends), waiting: topics.filter((t) => !t.ready).map((t) => t.line), lines: topics.map((t) => t.line) }; }
  trim("meds", "rows", PDF_CAPS.meds);
  trim("questions", "rows", PDF_CAPS.questions);
  trim("notes", "rows", PDF_CAPS.notes);
  return f;
}

/** Every string the PDF can print (the wording tests, and the "can't be shown in the PDF" check). */
export function reportTexts(model) {
  const f = fileModel(model), out = [f.header.title, f.header.stage, f.header.period, f.header.made, f.header.generated, PATIENT_DATA];
  for (const g of f.figures) out.push(g.label, g.value || "", g.unit || "", g.line);
  if (f.basis) out.push(f.basis);
  for (const id of f.sections) {
    const p = f[id];
    if (p.none) out.push(p.none);
    if (p.note) out.push(p.note);
    if (id === "cycles") for (const r of p.rows) out.push(r.label, ...r.detail);
    if (id === "symptoms") for (const r of p.rows) out.push(r.label, r.line);
    if (id === "bleeding") { out.push(...p.lines); if (p.flowNone) out.push(p.flowNone); }
    if (id === "trends") { for (const t of p.topics) out.push(t.label, t.summary); out.push(...(p.waiting || [])); }
    if (id === "meds") for (const r of p.rows) out.push(r.line);
    if (id === "questions") out.push(...p.rows);
    if (id === "notes") for (const r of p.rows) out.push(r.text);
  }
  return out.filter(Boolean);
}

/* ---------- the one-page PDF ---------- */

const INK = [20, 20, 24], SOFT = [92, 92, 100], HAIR = [190, 190, 196], PALE = [240, 240, 243];
const GREY = Object.freeze([null, [200, 200, 206], [140, 140, 148], [70, 70, 78]]);        // strength 1–3
const FLOWG = Object.freeze([null, null, [196, 196, 202], [150, 150, 158], [96, 96, 104], [36, 36, 42]]); // flow 2–5; 1 (spotting) is an outline
const M = 40;
export const reportFooter = (n, m, today) => `Page ${n} of ${m} · ${PATIENT_DATA} · Generated ${fmtDayY(today)}`;
export const PDF_LEGEND_MAP = "Lighter to darker: mild, moderate, strong (the strongest logged).";
export const PDF_LEGEND_TL = "Bar = cycle length. Dark squares = period days, darker = heavier flow. Outline = flow not logged.";

/** Draws the one page. Returns the bytes. `model` is reportModel()'s; the file is drawn from fileModel(model). */
export function providerPdf(model, PdfDoc, accentHex = null) {
  const f = fileModel(model);
  const accent = pdfAccent(accentHex);
  const doc = new PdfDoc({ paper: f.paper, margin: M, bottom: 46 });
  doc.page();
  const X = M, W = doc.W - 2 * M, B = doc.bottom;
  let y = M + 2;
  const fits = (need) => y + need <= B;
  const clip = (s, w, size, bold = false) => { let t = String(s); const max = Math.max(4, Math.floor(w / (size * (bold ? 0.56 : 0.5)))); if (t.length > max) t = `${t.slice(0, max - 1).trimEnd()}…`; return t; };
  const label = (t, right = "") => {
    y += 11;
    doc.text(X, y, t.toUpperCase(), { size: 7.4, bold: true, rgb: accent, spacing: 0.9 });
    if (right) doc.text(X + W, y, right, { size: 6.6, rgb: SOFT, align: "right" });
    doc.line(X, y + 4, X + W, y + 4, { rgb: HAIR, width: 0.5 });
    y += 14;
  };
  const small = (t, o = {}) => { if (!t || !fits(8)) return; const sz = o.size || 7.2; doc.text(X + (o.indent || 0), y + sz * 0.8, clip(t, W - (o.indent || 0), o.size || 7.2), { size: o.size || 7.2, rgb: o.rgb || SOFT, bold: !!o.bold }); y += sz + 3.4; };
  const cutLine = (id, one, many = `${one}s`) => { if (f.cut[id] > 0) small(`+${f.cut[id]} more ${f.cut[id] === 1 ? one : many} not shown on this page.`); };

  // header
  doc.text(X, y + 8, f.header.title, { size: 15, bold: true, rgb: INK });
  doc.text(X + W, y + 8, f.header.generated, { size: 8, rgb: SOFT, align: "right" });
  y += 22;
  doc.text(X, y, `${f.header.period}  ·  ${f.header.stage}`, { size: 8.6, rgb: INK });
  y += 11;
  doc.text(X, y, f.header.made, { size: 7.8, rgb: SOFT });
  y += 6;
  doc.line(X, y, X + W, y, { rgb: accent, width: 1.2 });
  y += 8;

  // figures strip
  const figs = f.figures, gap = 6;
  const wide = figs.filter((g) => g.wide).length, unitW = (W - gap * (figs.length - 1)) / (figs.length + wide * 0.5);
  let fx = X;
  for (const g of figs) {
    const w = unitW * (g.wide ? 1.5 : 1);
    doc.rect(fx, y, w, 50, { fill: PALE, stroke: HAIR, width: 0.5 });
    doc.text(fx + 6, y + 10, g.label.toUpperCase(), { size: 5.8, bold: true, rgb: SOFT, spacing: 0.5 });
    if (g.value) {
      const size = g.wide ? 9 : 15;
      doc.text(fx + 6, y + (g.wide ? 24 : 27), g.value, { size, bold: true, rgb: INK });
      if (g.unit) doc.text(fx + 8 + g.value.length * size * 0.56, y + 27, g.unit, { size: 7, rgb: SOFT });
      doc.wrap(fx + 6, y + 35.5, w - 10, g.line, { size: 5.6, rgb: SOFT, gap: 1.15 });
    } else {
      doc.text(fx + 6, y + 22, "Not yet", { size: 9, bold: true, rgb: SOFT });
      doc.wrap(fx + 6, y + 31, w - 10, g.line, { size: 5.6, rgb: SOFT, gap: 1.15 });
    }
    fx += w + gap;
  }
  y += 56;
  if (f.basis) { doc.text(X, y + 2, f.basis, { size: 6.8, rgb: SOFT }); y += 8; }

  for (const id of f.sections) {
    const p = f[id];
    if (!fits(34)) { small("More sections did not fit on this page; they are in the app."); break; }
    if (id === "cycles") {
      label("Cycle timeline", "oldest to newest");
      if (p.none) { small(p.none, { rgb: INK, size: 8 }); continue; }
      const lw = 78, rw = 150, bw = W - lw - rw, scale = Math.max(28, ...p.rows.map((r) => r.len)), u = bw / scale;
      for (const r of p.rows) {
        if (!fits(12)) break;
        doc.text(X, y + 6.4, r.open ? `${fmtDay(r.start)} (open)` : fmtDay(r.start), { size: 7.6, rgb: INK });
        const bx = X + lw, len = Math.min(r.len, scale) * u;
        doc.rect(bx, y, len, 8, { fill: r.excluded || (!r.counted && !r.open) ? null : PALE, stroke: HAIR, width: 0.6 });
        if (r.open) doc.line(bx + len, y - 1, bx + len, y + 9, { rgb: SOFT, width: 0.6, dash: [1.5, 1.5] });
        for (const d of r.flow) { if (d.day > scale) continue; const g = d.level && d.level >= 2 ? FLOWG[d.level] : null; doc.rect(bx + (d.day - 1) * u + 0.4, y + 0.8, Math.max(1.6, u - 0.8), 6.4, g ? { fill: g } : { stroke: INK, width: 0.5 }); }
        const flagsTxt = [r.open ? `day ${r.len} today` : `${r.len} d`, r.periodDays ? `${r.periodDays} period d` : "no period day", r.heavy ? `${r.heavy} heavy` : "", r.unusual ? `unusual (${r.unusual})` : "", r.excluded ? "left out" : "", !r.open && !r.counted ? "not counted" : "", r.imported ? "imported days" : ""].filter(Boolean).join(" · ");
        doc.text(bx + bw + 6, y + 6.4, flagsTxt, { size: 6.4, rgb: INK });
        y += 11.5;
      }
      y += 1;
      small(PDF_LEGEND_TL, { size: 6.2 });
      cutLine("cycles", "older cycle");
    } else if (id === "symptoms") {
      label("Symptom map", p.by === "day" ? "by cycle day" : `by ${p.unit}`);
      if (p.none) { small(p.none, { rgb: INK, size: 8 }); continue; }
      const lw = 92, rw = 86, gw = W - lw - rw, n = p.cols.length, u = gw / n;
      // column axis
      const ticks = p.by === "day" ? p.cols.map((c, i) => i).filter((i) => i === 0 || (i + 1) % 7 === 0) : [0, n - 1];
      for (const i of [...new Set(ticks)]) doc.text(X + lw + i * u + u / 2, y, p.cols[i].short, { size: 5.6, rgb: SOFT, align: i === n - 1 && p.by !== "day" ? "right" : "center" });
      y += 4;
      for (const r of p.rows) {
        if (!fits(10)) break;
        doc.text(X, y + 6, r.label.slice(0, 22), { size: 7.6, rgb: INK });
        r.cells.forEach((c, i) => { const cx = X + lw + i * u; if (c.n) doc.rect(cx + 0.3, y, Math.max(1.4, u - 0.6), 7.4, { fill: GREY[c.max] || GREY[1] }); else doc.rect(cx + 0.3, y, Math.max(1.4, u - 0.6), 7.4, { stroke: PALE, width: 0.4 }); });
        doc.text(X + W, y + 6, `${r.days} d${r.strong ? ` · ${r.strong} mod./strong` : ""}`, { size: 6.4, rgb: INK, align: "right" });
        y += 9.6;
      }
      y += 2;
      small(`${PDF_LEGEND_MAP} ${p.by === "day" ? "Counted from each logged period start; no phase is named." : ""}`.trim(), { size: 6.2 });
      if (p.fallback) small(p.fallback, { size: 6.2 });
      cutLine("symptoms", "symptom");
    } else if (id === "bleeding") {
      label("Bleeding", "flow by period day");
      if (p.none) { small(p.none, { rgb: INK, size: 8 }); continue; }
      const top = y, cw = W * 0.42;
      if (p.rows.length) {
        const bh = 30, bw = Math.min(18, (cw - 8) / p.rows.length);
        doc.line(X, top + bh, X + cw, top + bh, { rgb: HAIR, width: 0.5 });
        p.rows.forEach((r, i) => {
          const h = (r.level / 5) * (bh - 2), bx = X + 4 + i * bw;
          doc.rect(bx, top + bh - h, bw - 2.4, h, r.level >= 2 ? { fill: FLOWG[r.level] } : { stroke: INK, width: 0.5 });
          doc.text(bx + (bw - 2.4) / 2, top + bh + 7, String(r.day), { size: 5.8, rgb: SOFT, align: "center" });
        });
        doc.text(X, top + bh + 15, `Usual flow by period day, over ${pl(p.periods, "period")}. Taller and darker = heavier.`, { size: 6.2, rgb: SOFT });
      } else doc.wrap(X, top + 8, cw - 6, p.flowNone, { size: 7, rgb: SOFT, gap: 1.2 });
      let ty = top + 6;
      for (const c of p.counts) { doc.text(X + cw + 14, ty, c.label, { size: 7.6, rgb: INK }); doc.text(X + W, ty, String(c.n), { size: 7.6, bold: true, rgb: INK, align: "right" }); doc.line(X + cw + 14, ty + 2.6, X + W, ty + 2.6, { rgb: PALE, width: 0.5 }); ty += 9.4; }
      y = Math.max(top + 50, ty) + 1;
    } else if (id === "trends") {
      label("Trends", "her own entries · each on its own scale");
      if (!p.topics.length) { small(p.waiting && p.waiting.length ? p.waiting.join(" ") : p.none, { rgb: INK, size: 7.6 }); continue; }
      const n = p.topics.length, tw = (W - 10 * (n - 1)) / n, th = 26;
      p.topics.forEach((t, i) => {
        const tx = X + i * (tw + 10), span = Math.max(1, daysBetween(f.range.from, f.range.to)), lo = t.min, hi = t.max === t.min ? t.min + 1 : t.max;
        doc.text(tx, y, t.label, { size: 7.4, bold: true, rgb: INK });
        doc.rect(tx, y + 4, tw, th, { stroke: PALE, width: 0.5 });
        const pts = t.points.map((q) => [tx + 2 + (Math.max(0, daysBetween(f.range.from, q.iso)) / span) * (tw - 4), y + 4 + th - 3 - ((q.v - lo) / (hi - lo)) * (th - 6)]);
        doc.poly(pts, { rgb: INK, width: 0.9 });
        const lastPt = pts[pts.length - 1];
        doc.dot(lastPt[0], lastPt[1], 1.5, { rgb: INK });
        doc.text(tx, y + th + 12, t.summary, { size: 6.2, rgb: SOFT });
        doc.text(tx, y + th + 19.5, `${pl(t.n, "value")} · latest ${fmtV(t, t.last)}`, { size: 6.2, rgb: SOFT });
      });
      y += th + 25;
      if (p.waiting && p.waiting.length) small(p.waiting.join(" "), { size: 6.2 });
    } else if (id === "meds") {
      label("Medicines and what she is trying", "as she entered them");
      if (p.none) { small(p.none, { rgb: INK, size: 8 }); continue; }
      for (const r of p.rows) { if (!fits(10)) break; small(r.line, { rgb: INK, size: 7.8 }); }
      cutLine("meds", "item");
    } else if (id === "questions") {
      label("Her questions for this visit");
      if (p.none) { small(p.none, { rgb: INK, size: 8 }); continue; }
      p.rows.forEach((q, i) => { if (!fits(12)) return; y = doc.wrap(X, y, W, `${i + 1}. ${q}`, { size: 7.8, rgb: INK, gap: 1.25 }) + 0.5; });
      cutLine("questions", "question");
    } else if (id === "notes") {
      label("Her day notes", "newest first · in her words");
      if (p.none) { small(p.none, { rgb: INK, size: 8 }); continue; }
      for (const r of p.rows) { if (!fits(18)) break; const t = `${fmtDay(r.date)}: ${r.text}`; y = doc.wrap(X, y, W, t.length > 190 ? `${t.slice(0, 189)}…` : t, { size: 7.4, rgb: INK, gap: 1.25 }) + 0.5; }
      cutLine("notes", "note");
    }
  }
  doc.footer((n, m, d) => {
    d.line(M, d.H - 34, d.W - M, d.H - 34, { rgb: HAIR, width: 0.5 });
    d.text(M, d.H - 24, PATIENT_DATA, { size: 7, rgb: SOFT });
    d.text(d.W / 2, d.H - 24, `Page ${n} of ${m} · Not a diagnosis`, { size: 7, rgb: SOFT, align: "center" });
    d.text(d.W - M, d.H - 24, `Generated ${fmtDayY(f.today)}`, { size: 7, rgb: SOFT, align: "right" });
  });
  return doc.bytes();
}
