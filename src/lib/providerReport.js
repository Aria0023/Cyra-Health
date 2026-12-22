/* The visit report (Patterns → Report, components/ProviderReport.jsx): her log as a headline strip of figures and a few
   charts a clinician can read in half a minute, on screen and as a PDF (two pages, plus any extra pages she ticks). Pure: no React, no storage, no network.

   - reportModel() builds everything both surfaces show. A section she leaves out is ABSENT from the model (no key), so
     neither the screen nor the file can draw it.
   - fileModel() is the model the PDF is drawn from: the same sections, trimmed to what the pages hold. Readings from
     a connected device reach the file in ONE place only: the "Device findings" part (lib/deviceFindings.js), and only
     while she leaves that tick on (Privacy & your data says so; lib/disclosures.js filesSentence). The device trend
     charts stay on the screen.
   - providerPdf() draws the file with lib/pdf.js. Page 1: figures, "What the log shows", one curve per symptom over
     the cycle day, cycle lengths, usual flow, her questions and medicines. Page 2: the day-by-day calendar, bleeding
     counts, trends and (if she ticks them) her notes. The file is in soft colour, and nothing depends on the colour:
     each curve is labelled on its own row, each calendar mark has its own SHAPE, flow levels step in lightness and
     are named in the key, so it reads the same from a black-and-white printer (unit-tested).
   - Colours in the file are data-viz colours only: the symptom FAMILIES (lib/constants.js, already validated on
     white) and a file-only flow ramp below. No UI palette is read except the accent rule under the title.

   What is deliberately NOT here: sex, pregnancy tests, the pill check, her own tags and "feeling unwell" (the day-details card
   tells her those are never part of the doctor summary, and that stays true); any verdict. "Unusual" appears
   only where the engine already marks a cycle (engine.js unusualCycles via cycleSummary).

   Free: the 1- and 3-month ranges, and everything the free Appointment PDF held before this report replaced it
   (2026-12-22): her name if she ticks it, lab values she typed, What I'm trying with before and since counts, sleep,
   movement and mood, her questions, and the 30-day tables, meal-note counts and saved AI write-up as extra pages she
   ticks. Pro (`detailedReport`): 6 and 12 months, everything, the marked-taken counts and the month-by-month pages
   (the old Detailed report's tables, patterns worth discussing, PCOS and POTS parts), plus its starter questions.

   Pages 1 and 2 are fixed; extra pages come after them only for a part she ticked.

   Device findings (owner, 2026-12-22; free, like the device connections themselves): offered only when a connected
   device has readings in this time, ON until she switches it off. It prints after page 2: only what crossed a stated
   threshold, then the temperature-rise cycle table and the skipped-nights line the old Appointment PDF carried. With
   the tick off, nothing from a connected device is in the file. */
import { cycleStarts, cycleSpans, cycleSummary, isPeriodDay, isImported, daysBetween, addDays } from "./engine.js";
import { cycleStats, flowLevel, trendSeries, TREND_MIN } from "./cycleStats.js";
import { ALL_SYM, GSYM, FAMILIES, SYM_FAMILY } from "./constants.js";
import { wrapLines, textWidth } from "./pdf.js";
import { kindLabel } from "./trying.js";
import { fmtDay, fmtDayY, fmtRange } from "./potsReport.js";
import { periodRange, monthsIn, detailedModel, PATTERNS_HEAD, PATTERNS_NOTE } from "./detailedReport.js";
import { lifeStage, pdfAccent, SUMMARY_MADE, PATIENT_DATA, treatmentsPart, labsPart, dailyPart, AI_HEAD, aiLine, TREAT_NOTE, NO_LABS, LABS_NOTE_ALL } from "./clinicianSummary.js";
import { cleanQuestions } from "./visitQuestions.js";
import { deviceFindings, DEVICE_TITLE } from "./deviceFindings.js";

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
  Object.freeze({ id: "symptoms", label: "Symptom patterns", on: true }),
  Object.freeze({ id: "calendar", label: "Day-by-day calendar", on: true }),
  Object.freeze({ id: "cycles", label: "Cycle timeline", on: true }),
  Object.freeze({ id: "bleeding", label: "Bleeding", on: true }),
  Object.freeze({ id: "trends", label: "Trends", on: true }),
  // Findings from a connected watch, ring or health app (lib/deviceFindings.js). Offered only when there are readings.
  Object.freeze({ id: "device", label: DEVICE_TITLE, on: true, needs: "device" }),
  Object.freeze({ id: "daily", label: "Sleep, movement and mood", on: true }),
  Object.freeze({ id: "labs", label: "Lab values I typed", on: true }),
  Object.freeze({ id: "meds", label: "Medicines and what I'm trying", on: true }),
  Object.freeze({ id: "medChecks", label: "Days I marked them taken", on: false, pro: true, sensitive: true }),
  Object.freeze({ id: "questions", label: "My questions for the visit", on: true }),
  Object.freeze({ id: "notes", label: "My day notes", on: false, sensitive: true }),
  // Not a section: her first name on the header line. Offered only when she has one saved.
  Object.freeze({ id: "name", label: "My name at the top", on: false, sensitive: true, option: true, needs: "name" }),
  // Extra pages, after pages 1 and 2, each only while it is ticked.
  Object.freeze({ id: "tables", label: "Detail pages: 30-day tables and full lists", on: false, extra: true, needs: "tables" }),
  Object.freeze({ id: "meals", label: "My meal notes, as counts", on: false, sensitive: true, extra: true, needs: "meals" }),
  Object.freeze({ id: "monthly", label: "Month-by-month pages", on: false, pro: true, extra: true, needs: "monthly" }),
  Object.freeze({ id: "ai", label: "The AI write-up", on: false, sensitive: true, extra: true, needs: "ai" }),
]);
export const defaultInclude = () => Object.fromEntries(SECTIONS.map((s) => [s.id, s.on]));
/** Her choices as a full map of booleans; anything not a boolean falls back to the starting state. */
export const cleanInclude = (inc, pro = false) => Object.fromEntries(SECTIONS.map((s) => [s.id, (s.pro && !pro) ? false : (inc && typeof inc[s.id] === "boolean" ? inc[s.id] : s.on)]));

export const MAP_SYMPTOMS = 6;   // rows of the symptom map, most-logged first
export const MAP_DAYS_MIN = 28, MAP_DAYS_MAX = 40; // cycle-day columns
export const MAP_COLS_MAX = 26;  // week or month columns
export const CYCLES_SCREEN = 12; // cycle rows on screen, newest kept
export const MARKS = 4;          // symptoms that get a mark of their own on the calendar, most-logged first
export const MARK_SHAPES = Object.freeze(["circle", "square", "triangle", "diamond", "triangle down", "cross"]); // one per drawn symptom row; the calendar uses the first MARKS
export const CAL_WEEKS = 26;     // calendar rows, newest kept
export const CURVE_PEAK_MIN = 2; // a "most-logged cycle day" needs the symptom on that cycle day at least twice
export const SUMMARY_MAX = 4;    // sentences under "What the log shows"
export const SUMMARY_DAYS_MIN = 3; // a symptom needs this many logged days to get a sentence
export const PDF_CAPS = Object.freeze({ cycles: 12, symptoms: 6, trends: 4, meds: 5, questions: 5, notes: 3, labs: 5, labValues: 3, notesMore: 60 });
export const NOTE_LEN = 280;
export const SEVERITY = Object.freeze(["", "mild", "moderate", "strong"]);

export const REPORT_COPY = Object.freeze({
  title: "Visit report",
  lead: "Your log as a few charts your clinician can read in half a minute. Tap a symptom, a day or a cycle to see what is behind it.",
  summaryLab: "What the log shows",
  summaryNote: "Counts and ranges from your log, in plain words. Nothing here is a finding.",
  curveNote: "Each curve lays the cycles in this time over one another, counted from each logged period start. It is higher where the symptom was logged on more days, and it is smoothed across the days either side. The ring marks the cycle day it was logged on most. No cycle phase is named.",
  curveBand: "The shaded band is your typical period length.",
  curveNeeds: "The curves need one complete cycle in this time: two period starts logged. Until then this is drawn as squares.",
  calNote: "One square per day. A bar under the date is a period day, taller for heavier flow; an outlined square is the day a period started. Each symptom has its own shape, and a bigger shape is a stronger day.",
  calNone: "Nothing is logged in these weeks.",
  rangeLab: "Time covered",
  proRange: (m) => `${rangeLabel(m)}, with Pro`,
  includeLab: "Choose what's included",
  includeHint: "The sections above are the ones the PDF holds. Anything you switch off is left out of both.",
  startersLab: "Suggested from your log",
  startersHint: "Built from your own counts in this time. One you add joins your questions, where you can remove it.",
  starterAdd: "Add to my questions", starterAdded: "In your questions",
  extraLab: "Extra pages",
  extraHint: "Each one you tick adds pages after page 2, and shows above so you can read it first.",
  offNote: "Off unless you turn it on, every time you open this page.",
  never: "Never in this report: sex, pregnancy tests, the pill check, your own tags and feeling unwell.",
  sameAsText: "The same as text",
  make: "Download visit report", makeNative: "Share visit report…", makeSub: "made on this device",
  share: "Share…", shareSub: "the PDF, to Messages, Mail or a portal", shareFailed: "Couldn't open the share sheet. Use Download visit report instead",
  free: "The 1-month and 3-month report is free, always.",
  dailyNote: "Sleep hours and movement from your logs, rough nights from your check-ins, and mood from your Mind check-ins, in this time.",
  labsNote: "Values exactly as you typed them, newest first. Not interpreted; no reference ranges.",
  treatNote: "Before and since counts are what changed in your log around each start date, not a judgement of the treatment.",
  asPrinted: "Shown as it prints. The PDF is written for your clinician, so it says \"she\" and \"her\".",
  nameOn: "Your first name is on the top line of the PDF.",
  aiNote: "Your saved write-up goes on its own page, marked as written by the AI. It is copied from this device; nothing is sent to make the PDF.",
  scoreNote: "Solia Health's 0–100 day score, from her symptom severities and her fatigue, pain and mood ratings. Higher is a better day.",
  privacy: "Made on this device. Nothing is sent to make it, and it leaves your device only if you share the file yourself.",
  deviceNote: "This chart is on this screen only. What a connected device adds to the PDF is the Device findings part, and only while that is ticked.",
  deviceTick: "Adds what crossed a stated threshold in your connected device's readings, the temperature-rise cycle table and your skipped nights, as shown above. Switch it off and no device reading is in the PDF.",
  deviceOwn: "If you'd rather, leave this off and show your clinician the device maker's own app or report instead.",
  devicePage: (n, page) => `Device findings, from a connected consumer device: ${n === 0 ? "none over the stated thresholds" : `${n} listed`}, page ${page}.`,
  selfReported: "Everything here is what you logged yourself. It describes your log; it is not a diagnosis.",
  selfReportedAi: "Apart from the AI write-up, everything here is what you logged yourself. It describes your log; it is not a diagnosis.",
  selfReportedDevice: "Apart from the device findings, everything here is what you logged yourself. It describes your log and your device's readings; it is not a diagnosis.",
  selfReportedBoth: "Apart from the device findings and the AI write-up, everything here is what you logged yourself. It describes your log and your device's readings; it is not a diagnosis.",
  ready: "Visit report ready to share", downloaded: "Visit report downloaded", failed: "The report could not be made. Try again.",
  empty: "Nothing logged in this time yet. Log a day and it shows up here.",
  pdfTrim: "Pages 1 and 2 keep the newest and most-logged rows, and anything they leave out is counted on the page. Tick Detail pages for the full lists; extra pages come after page 2.",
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
const round3 = (x) => Math.round(x * 1000) / 1000;
const FLOW_WORDS = Object.freeze(["", "spotting", "light flow", "medium flow", "heavy flow", "flooding"]);
const WEEKDAYS = Object.freeze(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
const dow = (iso) => new Date(`${iso}T12:00:00`).getDay();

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
function symptomsPart({ own, starts, cyclesOn, range, labels, spans, stats }) {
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
    return { id, label, days, strong, cells, fam: SYM_FAMILY[id] || null, line: `${label}: logged on ${pl(days, "day")}${strong ? `, ${strong} of them moderate or strong` : ""}.${where}` };
  });
  rows.forEach((r, k) => { r.shape = k < MARK_SHAPES.length ? k : null; r.mark = k < MARKS ? k : null; });
  /* The curves: the same cells, read as "how many of her logged days fell on this cycle day", lightly smoothed
     (1-2-1) so one stray day is not a spike. They need a complete cycle; with none the squares are drawn instead. */
  const complete = byDay ? spans.filter((s) => s.counted && s.next > range.from).length : 0;
  const curvesOn = complete >= 1 && rows.length > 0;
  if (curvesOn) {
    const top = Math.max(1, ...rows.flatMap((r) => r.cells.map((c) => c.n)));
    for (const r of rows) {
      const n = r.cells.map((c) => c.n);
      const pts = n.map((v, i) => round3(((i ? n[i - 1] : v) + 2 * v + (i < n.length - 1 ? n[i + 1] : v)) / 4 / top));
      let pk = -1;
      n.forEach((v, i) => { if (v >= CURVE_PEAK_MIN && (pk < 0 || v > n[pk] || (v === n[pk] && r.cells[i].max > r.cells[pk].max))) pk = i; });
      r.curve = { pts, peak: pk < 0 ? null : pk + 1 };
    }
  }
  const band = curvesOn && stats && stats.period.days ? Math.min(cols.length, stats.period.days) : 0;
  return {
    curves: curvesOn ? { cycles: complete, band, note: REPORT_COPY.curveNote, bandNote: band ? REPORT_COPY.curveBand : null } : null,
    curveNeeds: byDay && !curvesOn && rows.length > 0 ? REPORT_COPY.curveNeeds : null,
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

/* The calendar: Monday-first weeks over the range, newest CAL_WEEKS kept. What a day shows follows her ticks: flow
   shading with Bleeding, the period-start outline with the Cycle timeline, symptom marks with Symptom patterns. */
function calendarPart({ win, starts, range, symRows, show }) {
  const byDate = new Map();
  for (const e of win) { const had = byDate.get(e.date); if (!had || isImported(had)) byDate.set(e.date, e); }
  const startSet = new Set(starts);
  const marked = symRows.filter((r) => r.mark != null);
  const off = (dow(range.from) + 6) % 7, all = Math.ceil((off + range.n) / 7), first = Math.max(0, all - CAL_WEEKS);
  const weeks = [], lines = [];
  let drawn = 0;
  for (let w = first; w < all; w++) {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const idx = w * 7 + i - off;
      if (idx < 0 || idx >= range.n) { days.push(null); continue; }
      const iso = addDays(range.from, idx), e = byDate.get(iso) || null, dom = Number(iso.slice(8));
      const period = show.flow && !!e && isPeriodDay(e), spot = show.flow && !!e && e.period === true && e.flow === "spot";
      const level = period ? flowLevel(e.flow) : null;
      const start = show.starts && startSet.has(iso);
      const marks = show.marks && e && !isImported(e) && isObj(e.sym) ? marked.map((r) => ({ k: r.mark, id: r.id, fam: r.fam, label: r.label, sev: num(e.sym[r.id]) && e.sym[r.id] > 0 ? Math.min(3, Math.max(1, Math.round(e.sym[r.id]))) : 0 })).filter((m) => m.sev > 0) : [];
      const bits = [];
      if (start) bits.push("a period started");
      if (period) bits.push(level && level >= 2 ? `period day, ${FLOW_WORDS[level]}` : "period day, flow not logged");
      if (spot) bits.push("spotting");
      for (const m of marks) bits.push(`${m.label} ${SEVERITY[m.sev]}`);
      const any = bits.length > 0;
      const d = { iso, dom, label: dom === 1 || !drawn ? fmtDay(iso) : String(dom), month: dom === 1 || !drawn, logged: !!e, period, level, spot, start, marks, any, words: `${WEEKDAYS[dow(iso)]}, ${fmtDay(iso)}: ${any ? bits.join("; ") : e ? "nothing to draw" : "no check-in"}.` };
      drawn++;
      if (any) lines.push(d.words);
      days.push(d);
    }
    weeks.push({ key: addDays(range.from, w * 7 - off), days });
  }
  return {
    weeks, more: first, show, keys: show.marks ? marked.map((r) => ({ k: r.mark, id: r.id, fam: r.fam, label: r.label, days: r.days })) : [],
    none: lines.length ? null : REPORT_COPY.calNone, note: REPORT_COPY.calNote, lines,
  };
}

/* Up to SUMMARY_MAX plain sentences, each one a count or a range already in the model. A sentence whose section she
   switched off, or whose data is too thin, is not written. */
function summaryPart({ model, stats }) {
  const cyc = [], sym = [], rest = [];
  if (model.cycles && stats.n >= 1) cyc.push(stats.n === 1 ? `One complete cycle in this time, ${pl(stats.typical, "day")} long.` : stats.range[0] === stats.range[1] ? `The ${stats.n} most recent complete cycles in this time were all ${pl(stats.range[0], "day")} long.` : `The ${stats.n} most recent complete cycles in this time ran from ${stats.range[0]} to ${stats.range[1]} days.`);
  if (model.symptoms) for (const r of model.symptoms.rows.filter((x) => x.days >= SUMMARY_DAYS_MIN).slice(0, 2)) sym.push(`${r.label}: logged on ${pl(r.days, "day")}${r.strong ? `, ${r.strong} of them moderate or strong` : ""}${r.curve && r.curve.peak ? `; logged most on cycle day ${r.curve.peak}` : ""}.`);
  if (model.bleeding && !model.bleeding.none) { const c = Object.fromEntries(model.bleeding.counts.map((x) => [x.id, x.n])); if (c.pdays > 0) rest.push(`Bleeding: ${pl(c.pdays, "period day")} logged, ${c.heavy} heavy and ${c.flood} flooding.`); }
  if (model.trends) { const t = model.trends.topics.find((x) => x.id === "sleep" && x.ready); if (t) rest.push(`Sleep hours: average ${fmtV(t, round1(t.avg))}, from ${fmtV(t, t.min)} to ${fmtV(t, t.max)}, over ${pl(t.n, "value")}.`); }
  const out = [...cyc, ...sym.slice(0, 1), ...rest];
  if (out.length < SUMMARY_MAX && sym[1]) out.splice(cyc.length + 1, 0, sym[1]);
  return out.slice(0, SUMMARY_MAX);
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

function medsPart({ meds, medLog, range, checks, treats = null }) {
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
    const tr = treats && started ? treats.find((t) => t.id === m.id && t.started === started && t.name === name) : null;
    row.compare = tr ? tr.line : null;
    row.line = `${name} (${row.kind})${started ? `, since ${fmtDayY(started)}` : ""}.${row.compare ? ` ${row.compare}` : ""}${tail}`;
    rows.push(row);
  }
  rows.sort((a, b) => String(b.started || "").localeCompare(String(a.started || "")));
  const compared = rows.some((r) => r.compare);
  return { rows, checks: !!checks, compared, none: rows.length ? null : "Nothing listed under What I'm trying.", note: `Names, kinds and start dates as you entered them. Not checked for doses or interactions.${compared ? ` ${REPORT_COPY.treatNote}` : ""}`, lines: rows.map((r) => r.line) };
}

/* Sleep, movement and mood over the range (lib/clinicianSummary.js dailyPart, the free summary's own sentences): `rows`
   speak to her on the screen, `file` is the same in the third person for the page. */
function dailyRows({ own, range, today, bodyLog, moodLog }) {
  const mk = (d) => [["Sleep", d.sleep], ["Movement", d.move], ["Mood check-ins", d.mood]];
  const rows = mk(dailyPart(own, range.from, today, bodyLog, moodLog, "your"));
  return { rows, file: mk(dailyPart(own, range.from, today, bodyLog, moodLog, "her")), none: null, note: REPORT_COPY.dailyNote, lines: rows.map(([k, v]) => `${k}: ${v}`) };
}
/* Lab values she typed, every test newest first (lib/clinicianSummary.js labsPart). Never interpreted. */
function labsRows(labs, today) {
  const rows = labsPart(labs, today);
  return { rows, none: rows.length ? null : NO_LABS, note: REPORT_COPY.labsNote, lines: rows.map((t) => `${t.label}: ${t.values.map((v) => v.cell).join(", ")}`) };
}

/* ---------- the extra pages: blocks of plain items the screen and the file both draw ----------
   An item is { t: "sub" | "para" | "note" | "list" | "table", ... }. Everything here is in the file's voice ("she"). */
const tbl = (title, tb, widths = null) => ({ t: "table", title, head: tb.head, rows: tb.rows, widths });
const blockTexts = (b) => [b.title, ...b.items.flatMap((it) => (it.t === "table" ? [it.title, ...it.head, ...it.rows.flat()] : it.t === "list" ? it.rows.flatMap((r) => [r.text, ...(r.sub || [])]) : [it.text]))].filter((x) => typeof x === "string" && x);

/* The old Appointment PDF's detailed pages (lib/visitReport.js visitModel, the last 30 days): recent cycles, symptoms
   against the 30 days before, the day-score sentence, fertility signs when they are on for her, then every lab value.
   With it ticked, the questions and day notes that pages 1 and 2 had no room for continue on these pages too. */
function tablesBlock({ visit, labs, cyclesOn }) {
  const items = [];
  if (cyclesOn && visit.cycles.rows.length) {
    items.push(tbl("Recent cycles", { head: visit.cycles.head, rows: visit.cycles.rows.map((r) => r.cells) }, [0.24, 0.2, 0.2, 0.36]));
    if (visit.cycles.spreadLine) items.push({ t: "note", text: visit.cycles.spreadLine });
  }
  const sy = visit.symptoms;
  items.push({ t: "sub", text: "Symptoms, last 30 days" });
  if (sy.none) items.push({ t: "para", text: sy.none });
  else {
    items.push({ t: "note", text: sy.lead }, tbl(null, { head: sy.head, rows: sy.rows.map((r) => r.cells) }));
    if (sy.more) items.push({ t: "note", text: sy.more });
    if (sy.noCompare) items.push({ t: "note", text: sy.noCompare });
  }
  items.push({ t: "sub", text: "Day score, last 30 days" }, { t: "para", text: visit.trend.sentence }, { t: "note", text: REPORT_COPY.scoreNote });
  if (visit.fertility) { items.push({ t: "sub", text: "Fertility signs, last 30 days" }); for (const l of visit.fertility) items.push({ t: "para", text: l }); if (visit.fertilityFoot) items.push({ t: "note", text: visit.fertilityFoot }); }
  if (labs.length) {
    items.push({ t: "sub", text: "Every lab value" }, tbl(null, { head: ["Test", "Value", "Date"], rows: labs.flatMap((t) => t.values.map((v) => [t.label, v.text, fmtDayY(v.date)])) }, [0.4, 0.3, 0.3]), { t: "note", text: LABS_NOTE_ALL });
  }
  return { title: "Tables: the last 30 days", right: fmtRange(visit.from, visit.to), items };
}
/* The old Detailed report's pages (Pro, lib/detailedReport.js detailedModel): month-by-month tables, the patterns worth
   discussing, and the PCOS and POTS parts while those are on. Its medicines table is not repeated: medicines are on
   page 1, and the marked-taken counts stay behind their own tick. */
function monthlyBlock(dm) {
  const items = [{ t: "note", text: dm.cover.values }];
  const T = (title, tb, widths = null) => { if (!tb || !tb.rows || !tb.rows.length) return false; items.push(tbl(title, tb, widths)); if (tb.note) items.push({ t: "note", text: tb.note }); return true; };
  const part = (title, tb, none) => { if (!T(title, tb) && none) items.push({ t: "sub", text: title }, { t: "para", text: none }); };
  T("Days logged", dm.cover.byMonth, [0.34, 0.33, 0.33]);
  items.push({ t: "note", text: dm.cover.monthNote });
  if (dm.symptoms.none) items.push({ t: "sub", text: "Symptoms by month" }, { t: "para", text: dm.symptoms.none }); else T("Symptoms by month", dm.symptoms.byMonth);
  const d = dm.daily;
  part("Sleep", d.sleep, d.sleepNone);
  part("Mood check-ins", d.mood, d.moodNone);
  part("Movement", d.move, d.moveNone);
  if (d.meals !== undefined) part("Energy after meals", d.meals, d.mealsNone);
  if (dm.patterns) {
    const pt = dm.patterns;
    items.push({ t: "sub", text: PATTERNS_HEAD }, { t: "note", text: PATTERNS_NOTE });
    if (pt.none) items.push({ t: "para", text: pt.none }); else items.push({ t: "list", rows: pt.items.map((x) => ({ text: x.sentence, sub: x.lines })) });
    items.push({ t: "para", text: pt.note });
    if (pt.guard) items.push({ t: "note", text: pt.guard });
  }
  if (dm.pcos) {
    const pc = dm.pcos;
    items.push({ t: "sub", text: "PCOS" }, { t: "note", text: pc.framing });
    for (const l of pc.cycleLines) items.push({ t: "para", text: l });
    T("PCOS symptoms", pc.symptoms, [0.5, 0.25, 0.25]);
    T("Insulin-resistance signals", pc.signals, [0.6, 0.4]);
    if (!T("Lab values and waist measures", pc.labs, [0.4, 0.3, 0.3])) items.push({ t: "sub", text: "Lab values and waist measures" }, { t: "para", text: pc.labs.none });
  }
  if (dm.pots) {
    items.push({ t: "sub", text: "POTS" });
    if (dm.pots.none) items.push({ t: "para", text: dm.pots.none }); else for (const l of dm.pots.lines) items.push({ t: "para", text: l });
    if (dm.pots.note) items.push({ t: "note", text: dm.pots.note });
    if (!dm.pots.none && dm.pots.rows.length) items.push(tbl(null, { head: dm.pots.head, rows: dm.pots.rows }, [0.13, 0.11, 0.11, 0.11, 0.11, 0.11, 0.1, 0.12, 0.1]));
  }
  return { title: "Month by month", right: dm.header.period, items };
}

function notesPart(own) {
  const rows = own.filter((e) => typeof e.note === "string" && e.note.trim()).map((e) => ({ date: e.date, text: e.note.trim().slice(0, NOTE_LEN) })).reverse();
  return { rows, none: rows.length ? null : "No day notes in this time.", lines: rows.map((r) => `${fmtDay(r.date)}: ${r.text}`) };
}

/* ---------- the model ---------- */

/**
 * days: her day entries; today: ISO; months: 1 | 3 | 6 | 12 | 0 (all); pro: her plan covers the detailed report;
 * flags: cycleFlags; meds / medLog; bodyLog; questions: her saved visit questions; wear: wearable rows (skipped nights
 * already left out) or null, for the on-screen trend charts; device: { nightly, table, skips } from lib/signals.js
 * (autoTracked.js signalsFor) or null, for the Device findings part; include: her choices (cleanInclude); labels: symptom id → her label, when she renamed any.
 */
export function reportModel({ days = [], today, months = DEFAULT_RANGE, pro = false, stage = "periods", stageName = "", flags = {}, meds = [], medLog = {}, bodyLog = {}, questions = [], wear = null, fertOn = false, tempUnit = "C", include = null, labels = null, paper = "a4",
  name = "", labs = [], moodLog = {}, picked = [], visit = null, ai = null, detail = null, device = null } = {}) {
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
  const symptoms = symptomsPart({ own, starts, cyclesOn, range, labels, spans, stats });
  const top = symptoms.rows[0] ? { label: symptoms.rows[0].label, days: symptoms.rows[0].days } : null;
  const cleanName = String(name || "").trim().slice(0, 60);
  const aiOk = isObj(ai) && typeof ai.writeup === "string" && ai.writeup.trim() ? { writeup: ai.writeup.trim(), day: ISO.test(String(ai.day)) ? ai.day : null } : null;
  const dt = isObj(detail) ? detail : {};
  const pcosOn = dt.pcosOn === true && stage !== "preg";
  const labRows = labsRows(labs, today);
  // The old Detailed report's model, for its starter questions and (when ticked) its month-by-month pages. Pro only.
  const monthlyOk = !!pro && stage !== "preg";
  const dm = monthlyOk ? detailedModel({ days, stage, stageName, today, months: m === 0 ? ([1, 3, 6].find((k) => periodRange(today, k).from <= range.from) || 12) : m, cycleFlags: flags, meds, medLog, bodyLog, moodLog, labs, mealsOn: dt.mealsOn === true, pcosOn, pots: dt.pots || null, symIds: dt.symIds || null, questions: [], paper }) : null;
  const devicePart = isObj(device) ? deviceFindings({ nightly: device.nightly, table: device.table, skips: device.skips, range, cyclesOn, today }) : null;
  const avail = { device: !!devicePart, name: !!cleanName, tables: isObj(visit), meals: isObj(visit) && Array.isArray(visit.meals) && visit.meals.length > 0, monthly: monthlyOk, ai: !!aiOk };
  for (const sdef of SECTIONS) if (sdef.needs && !avail[sdef.needs]) inc[sdef.id] = false;
  const model = {
    paper, today, range, months: m, pro: !!pro, stage, cyclesOn, logged, imported, include: inc, avail,
    // Pro: questions suggested from her own counts (lib/detailedReport.js starterQuestions). On screen only, until she adds one.
    starters: dm ? dm.starters.map((q) => cleanQuestions([q])[0]).filter(Boolean) : null,
    header: {
      title: REPORT_TITLE, stage: `${stageWords}${pcosOn ? " · PCOS module on" : ""}`, name: inc.name ? cleanName : null,
      period: `${fmtRange(range.from, range.to)} · ${pl(logged, "day")} logged of ${range.n}`,
      made: SUMMARY_MADE, generated: `Generated ${fmtDayY(today)}`,
    },
    figures: figuresPart({ stats, cyclesOn, logged, range, top, imported }),
    basis: cyclesOn && stats.n ? (stats.n === 1 ? "Figures stand on the one complete cycle in this time." : `Figures stand on the ${stats.n} most recent complete cycles in this time${stats.excluded ? `; ${pl(stats.excluded, "cycle")} you left out ${stats.excluded === 1 ? "is" : "are"} not in them` : ""}.`) : null,
    sections: [],
    files: { pdf: `solia-health-visit-report-${today}.pdf` },
  };
  const add = (id, part) => { model[id] = part; model.sections.push(id); };
  if (inc.symptoms) add("symptoms", symptoms);
  if (inc.calendar) add("calendar", calendarPart({ win, starts, range, symRows: symptoms.rows, show: { flow: cyclesOn && inc.bleeding, starts: cyclesOn && inc.cycles, marks: inc.symptoms } }));
  if (inc.cycles && cyclesOn) add("cycles", cyclesPart({ sorted, starts, spans, flags, range, today }));
  if (inc.bleeding && cyclesOn) add("bleeding", bleedingPart({ win, stats, range }));
  if (inc.trends) add("trends", trendsPart({ sorted, own, bodyLog, wear, fertOn, tempUnit, range, today }));
  if (inc.device) add("device", devicePart);
  if (inc.daily) add("daily", dailyRows({ own, range, today, bodyLog, moodLog }));
  if (inc.labs) add("labs", labRows);
  if (inc.meds) add("meds", medsPart({ meds, medLog, range, checks: inc.medChecks, treats: treatmentsPart(meds, sorted, starts, symptoms.rows[0] || null, today, cyclesOn) }));
  // Her own questions first, then the suggested ones she added on the Report screen ("Add to email and PDF").
  const qs = cleanQuestions(questions);
  for (const q of (Array.isArray(picked) ? picked : []).map((x) => String(x ?? "").trim()).filter(Boolean)) if (!qs.includes(q)) qs.push(q);
  if (inc.questions) add("questions", { rows: qs, none: qs.length ? null : "No questions added.", lines: qs.slice() });
  if (inc.notes) add("notes", notesPart(own));
  model.summary = summaryPart({ model, stats });
  // The extra pages, in page order, each only while ticked (and only where there is something to make it from).
  model.extras = [];
  const extra = (id, block) => { model[id] = { ...block, lines: blockTexts(block).slice(1) }; model.extras.push(id); };
  if (inc.tables) extra("tables", tablesBlock({ visit, labs: labRows.rows, cyclesOn }));
  if (inc.meals) extra("meals", { title: "Meal notes, last 30 days", right: "counts only", items: visit.meals.map((l) => ({ t: "para", text: String(l) })) });
  if (inc.monthly) extra("monthly", monthlyBlock(dm));
  if (inc.ai) extra("ai", { title: AI_HEAD, newPage: true, items: [{ t: "note", text: aiLine(aiOk.day) }, { t: "para", text: aiOk.writeup }] });
  model.enough = logged > 0 || imported > 0 || labRows.rows.length > 0 || (Array.isArray(meds) && meds.some((x) => isObj(x) && typeof x.name === "string" && x.name.trim()));
  return model;
}
/** The sections this stage and plan can offer, for the include toggles: [{ id, label, on, sensitive }]. */
export function sectionChoices(model) {
  return SECTIONS.filter((s) => (model.cyclesOn || (s.id !== "cycles" && s.id !== "bleeding")) && (!s.pro || model.pro) && (!s.needs || model.avail[s.needs])).map((s) => ({ id: s.id, label: s.label, on: model.include[s.id], sensitive: !!s.sensitive, extra: !!s.extra, pro: !!s.pro }));
}

/**
 * The model the file is drawn from: no device trend charts (device readings print only in the Device findings part,
 * while it is ticked), and each list trimmed to what its two pages hold, with what was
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
  if (f.questions) { const all = f.questions.rows; f.questions = { ...f.questions, rows: all.slice(0, PDF_CAPS.questions), over: all.slice(PDF_CAPS.questions) }; f.cut.questions = f.questions.over.length; }
  if (f.notes) {
    // Notes past page 2's few continue on an extra page (the old detailed pages printed every note she ticked in).
    const all = model.notes.rows, over = all.slice(PDF_CAPS.notes, PDF_CAPS.notes + PDF_CAPS.notesMore);
    f.notes = { ...f.notes, rows: all.slice(0, PDF_CAPS.notes), over, lost: Math.max(0, all.length - PDF_CAPS.notes - over.length) };
    f.cut.notes = 0;
  }
  if (f.labs) {
    const rows = f.labs.rows.slice(0, PDF_CAPS.labs).map((t) => ({ ...t, shown: t.values.slice(0, PDF_CAPS.labValues), moreVals: Math.max(0, t.values.length - PDF_CAPS.labValues) }));
    f.cut.labs = f.labs.rows.length - rows.length;
    f.labs = { ...f.labs, rows, clipped: f.cut.labs > 0 || rows.some((t) => t.moreVals > 0) };
  }
  return f;
}

/** Every string the PDF can print (the wording tests, and the "can't be shown in the PDF" check). */
export function reportTexts(model) {
  const f = fileModel(model), out = [f.header.title, f.header.stage, f.header.period, f.header.made, f.header.generated, PATIENT_DATA];
  for (const g of f.figures) out.push(g.label, g.value || "", g.unit || "", g.line);
  if (f.basis) out.push(f.basis);
  out.push(...f.summary);
  for (const id of f.sections) {
    const p = f[id];
    if (p.none) out.push(p.none);
    if (p.note) out.push(p.note);
    if (id === "cycles") for (const r of p.rows) out.push(r.label, ...r.detail);
    if (id === "symptoms") { for (const r of p.rows) out.push(r.label, r.line); if (p.curveNeeds) out.push(p.curveNeeds); }
    if (id === "calendar") { for (const w of p.weeks) for (const d of w.days) if (d && d.month) out.push(d.label); for (const k of p.keys) out.push(k.label); }
    if (id === "bleeding") { out.push(...p.lines); if (p.flowNone) out.push(p.flowNone); }
    if (id === "trends") { for (const t of p.topics) out.push(t.label, t.summary); out.push(...(p.waiting || [])); }
    if (id === "meds") for (const r of p.rows) out.push(r.line);
    if (id === "questions") out.push(...p.rows, ...(f.extras.includes("tables") ? p.over : []));
    if (id === "notes") for (const r of [...p.rows, ...(f.extras.includes("tables") ? p.over : [])]) out.push(r.text);
    if (id === "daily") for (const [k, v] of p.file) out.push(k, v);
    if (id === "labs") for (const t of model.labs.rows) out.push(t.label, ...t.values.map((v) => v.cell));
    if (id === "device") out.push(...blockTexts(p), REPORT_COPY.devicePage(p.findings.length, 3));
  }
  if (f.header.name) out.push(f.header.name);
  for (const id of f.extras) out.push(...blockTexts(f[id]));
  return out.filter(Boolean);
}

/* ---------- the PDF: pages 1 and 2, then any extra pages ---------- */

const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const INK = [29, 26, 51], SOFT = [87, 82, 111], HAIR = [217, 213, 234], PALE = [250, 249, 255], WHITE = [255, 255, 255];
/* File-only data-viz colours (never a UI palette). FLOW_RGB: flow 2–5, light to dark, each step a clear drop in
   lightness so the levels still differ in greyscale (unit-tested); spotting and "no level" are outlines. */
export const FLOW_RGB = Object.freeze([null, null, [251, 227, 236], [241, 182, 205], [217, 119, 159], [150, 45, 95]]);
const FLOW_EDGE = [201, 106, 147];
export const MAP_RGB = Object.freeze([null, [214, 208, 247], [140, 125, 224], [60, 46, 140]]); // strength 1–3, the fallback squares
const FAM_RGB = Object.freeze(Object.fromEntries(FAMILIES.map((x) => [x.id, hexRgb(x.color)])));
const NO_FAM = [85, 70, 184];
/** The file colour of a symptom row: its family's validated data-viz colour. */
export const symRgb = (row) => (row && FAM_RGB[row.fam]) || NO_FAM;
const TILES = Object.freeze([[241, 238, 255], [253, 238, 244], [255, 245, 226], [233, 247, 241], [237, 241, 255]]); // page furniture, not data
const SUMMARY_FILL = [247, 245, 255];
const M = 40;
export const reportFooter = (n, m, today) => `Page ${n} of ${m} · ${PATIENT_DATA} · Generated ${fmtDayY(today)}`;
export const PDF_TAG = "PATIENT-REPORTED · NOT A DIAGNOSIS";
export const PDF_LEGEND_MAP = "Lighter to darker: mild, moderate, strong (the strongest logged).";
export const PDF_LEGEND_CURVE = "Cycles laid over one another, counted from each logged period start. Higher = logged on more days (smoothed). Ring = the cycle day it was logged on most.";
export const PDF_LEGEND_DOTS = "Each dot is one complete cycle. The bar spans the shortest to the longest.";
export const PDF_LEGEND_FLOW = "Taller and darker = heavier.";
export const PDF_LEGEND_CAL = "A bigger mark is a stronger day.";
export const PDF_PAGE2 = "Day by day";

/** Draws the file (two pages; one when she leaves out everything page 2 holds; more when she ticks extra pages). Returns the bytes.
    It is drawn twice: once at the smallest sizes to see how much of each page is left, then again with the
    diagrams grown into that room (never past it), so a short log does not leave a third of the page empty and
    a long one is not pushed off it. */
export function providerPdf(model, PdfDoc, accentHex = null) {
  const f = fileModel(model);
  const a = drawPdf(f, PdfDoc, accentHex, {});
  const B = a.doc.bottom, g = {};
  const s1 = Math.max(0, B - a.end1 - 10);
  if (s1 > 6) {
    const p = f.sections.includes("symptoms") ? f.symptoms : null, n = p && !p.none ? p.rows.length : 0;
    let left = s1;
    if (n && p.curves) { g.rh = Math.min(20, (left * 0.72) / n); left -= g.rh * n; }
    else if (n) { g.sq = Math.min(8, (left * 0.5) / n); left -= g.sq * n; }
    if (f.sections.includes("cycles") || f.sections.includes("bleeding")) { g.bh = Math.min(30, left * 0.9); left -= g.bh; }
    g.gap = Math.min(8, left / 3);
  }
  const s2 = a.end2 == null ? 0 : Math.max(0, B - a.end2 - 10);
  if (s2 > 6) {
    let left = s2;
    const wk = f.sections.includes("calendar") ? f.calendar.weeks.length : 0;
    if (f.sections.includes("trends") && f.trends.topics.length) { g.th = Math.min(46, left * (wk ? 0.3 : 0.8)); left -= g.th; }
    if (wk) g.cal = Math.min(16, (left * 0.9) / wk);
  }
  return Object.keys(g).length ? drawPdf(f, PdfDoc, accentHex, g).doc.bytes() : a.doc.bytes();
}
function drawPdf(f, PdfDoc, accentHex, g) {
  const gRh = g.rh || 0, gSq = g.sq || 0, gBh = g.bh || 0, gGap = g.gap || 0, gTh = g.th || 0, gCal = g.cal || 0;
  const accent = pdfAccent(accentHex);
  const doc = new PdfDoc({ paper: f.paper, margin: M, bottom: 46 });
  doc.page();
  const X = M, W = doc.W - 2 * M, B = doc.bottom;
  let y = M + 2;
  const has = (id) => f.sections.includes(id);
  const has2 = (id) => f.extras.includes(id);
  const fits = (need) => y + need <= B;
  const p2 = has("calendar") || has("trends") || has("notes") || has("daily") || has("labs") || (has("bleeding") && !f.bleeding.none);
  const clip = (s, w, size, bold = false) => { let t = String(s); while (t.length > 4 && textWidth(t, size, bold) > w) t = `${t.slice(0, -2).trimEnd()}…`; return t; };
  /* A section heading at (x, yy) across w; returns the y its body starts at. */
  const headAt = (x, w, yy, t, right = "") => {
    doc.text(x, yy + 10, t.toUpperCase(), { size: 7.4, bold: true, rgb: accent, spacing: 0.9 });
    if (right) doc.text(x + w, yy + 10, clip(right, w - textWidth(t.toUpperCase(), 7.4, true) - t.length * 0.9 - 10, 6.4), { size: 6.4, rgb: SOFT, align: "right" });
    doc.line(x, yy + 14, x + w, yy + 14, { rgb: HAIR, width: 0.6 });
    return yy + 23;
  };
  const head = (t, right = "") => { y = headAt(X, W, y, t, right); };
  const small = (t, o = {}) => { if (!t || !fits(8)) return; const sz = o.size || 7; doc.text(X + (o.indent || 0), y + sz * 0.8, clip(t, W - (o.indent || 0), sz, !!o.bold), { size: sz, rgb: o.rgb || SOFT, bold: !!o.bold }); y += sz + 3.4; };
  const cutLine = (id, one, many = `${one}s`) => { if (f.cut[id] > 0) small(`+${f.cut[id]} more ${f.cut[id] === 1 ? one : many} not shown on this page.`, { size: 6.4 }); };
  /* One symptom mark: circle, square, triangle, diamond, triangle down or cross (MARK_SHAPES), in the symptom's
     colour with a white edge. */
  const mark = (k, cx, cy, r, rgb) => {
    const o = { fill: rgb, stroke: WHITE, width: 0.5 };
    if (k === 1) doc.rect(cx - r * 0.86, cy - r * 0.86, r * 1.72, r * 1.72, o);
    else if (k === 2) doc.shape([[cx, cy - r * 1.1], [cx + r * 1.05, cy + r * 0.85], [cx - r * 1.05, cy + r * 0.85]], o);
    else if (k === 3) doc.shape([[cx, cy - r * 1.2], [cx + r * 1.2, cy], [cx, cy + r * 1.2], [cx - r * 1.2, cy]], o);
    else if (k === 4) doc.shape([[cx - r * 1.05, cy - r * 0.85], [cx + r * 1.05, cy - r * 0.85], [cx, cy + r * 1.1]], o);
    else if (k === 5) { const a = r * 1.1, b = r * 0.38; doc.shape([[cx - b, cy - a], [cx + b, cy - a], [cx + b, cy - b], [cx + a, cy - b], [cx + a, cy + b], [cx + b, cy + b], [cx + b, cy + a], [cx - b, cy + a], [cx - b, cy + b], [cx - a, cy + b], [cx - a, cy - b], [cx - b, cy - b]], o); }
    else doc.circle(cx, cy, r, o);
  };

  // ---- page 1: header ----
  doc.text(X, y + 10, f.header.title, { size: 16, bold: true, rgb: INK });
  const tagW = textWidth(PDF_TAG, 6.2, true) + 0.6 * (PDF_TAG.length - 1) + 16;
  doc.rrect(X + W - tagW, y - 1, tagW, 14, 7, { stroke: accent, width: 0.8 });
  doc.text(X + W - tagW / 2, y + 8.2, PDF_TAG, { size: 6.2, bold: true, rgb: accent, align: "center", spacing: 0.6 });
  y += 24;
  doc.text(X, y, clip(`${f.header.name ? `${f.header.name}  ·  ` : ""}${f.header.period}  ·  ${f.header.stage}`, W - textWidth(f.header.generated, 7.6) - 12, 8.6), { size: 8.6, rgb: INK });
  doc.text(X + W, y, f.header.generated, { size: 7.6, rgb: SOFT, align: "right" });
  y += 10.5;
  doc.text(X, y, f.header.made, { size: 7.4, rgb: SOFT });
  y += 6;
  doc.line(X, y, X + W, y, { rgb: accent, width: 1.3 });
  y += 9;

  // ---- figure tiles ----
  const figs = f.figures, gap = 6;
  const wide = figs.filter((g) => g.wide).length, unitW = (W - gap * (figs.length - 1)) / (figs.length + wide * 0.5);
  let fx = X;
  figs.forEach((g, i) => {
    const w = unitW * (g.wide ? 1.5 : 1);
    doc.rrect(fx, y, w, 52, 7, { fill: TILES[i % TILES.length], stroke: HAIR, width: 0.5 });
    doc.text(fx + 7, y + 11, g.label.toUpperCase(), { size: 5.8, bold: true, rgb: SOFT, spacing: 0.5 });
    if (g.value) {
      const size = g.wide ? 9 : 16;
      doc.text(fx + 7, y + (g.wide ? 25 : 28.5), g.value, { size, bold: true, rgb: INK });
      if (g.unit) doc.text(fx + 9.5 + textWidth(g.value, size, true), y + 28.5, g.unit, { size: 7, rgb: SOFT });
      doc.wrap(fx + 7, y + 37.5, w - 11, g.line, { size: 5.6, rgb: SOFT, gap: 1.15 });
    } else {
      doc.text(fx + 7, y + 23, "Not yet", { size: 9, bold: true, rgb: SOFT });
      doc.wrap(fx + 7, y + 32, w - 11, g.line, { size: 5.6, rgb: SOFT, gap: 1.15 });
    }
    fx += w + gap;
  });
  y += 58;
  if (f.basis) { doc.text(X, y + 2, f.basis, { size: 6.6, rgb: SOFT }); y += 9; }

  // ---- what the log shows ----
  if (f.summary.length) {
    const sz = 8, lh = sz * 1.3, wrapped = f.summary.map((s) => wrapLines(s, W - 34, sz));
    const h = 21 + wrapped.reduce((a, l) => a + l.length, 0) * lh + (wrapped.length - 1) * 1.6 + 5;
    y += 2;
    doc.rrect(X, y, W, h, 7, { fill: SUMMARY_FILL });
    doc.rect(X, y + 5, 3, h - 10, { fill: accent });
    doc.text(X + 13, y + 12.5, REPORT_COPY.summaryLab.toUpperCase(), { size: 6.2, bold: true, rgb: SOFT, spacing: 0.7 });
    let ty = y + 24;
    for (const s of f.summary) { doc.circle(X + 16, ty - 2.6, 1.3, { fill: INK }); ty = doc.wrap(X + 22, ty, W - 34, s, { size: sz, rgb: INK, gap: 1.3 }) + 1.6; }
    y += h + 2;
  }
  // Device findings print after page 2; page 1 says so, so a reader of page 1 alone knows they exist.
  if (has("device") && !f.device.thin) { doc.text(X, y + 5, REPORT_COPY.devicePage(f.device.findings.length, p2 ? 3 : 2), { size: 6.6, bold: f.device.findings.length > 0, rgb: f.device.findings.length > 0 ? INK : SOFT }); y += 9; }

  // ---- symptoms: curves, or the squares when there is no complete cycle (and for Menopause) ----
  if (has("symptoms")) {
    const p = f.symptoms;
    if (p.none) { head("Symptom patterns"); small(p.none, { rgb: INK, size: 8 }); }
    else if (p.curves) {
      head("Where in the cycle each symptom shows up", "by cycle day");
      const lw = 122, rw = 78, pw = W - lw - rw, n = p.cols.length, rh = 31 + gRh, px = X + lw;
      const cxOf = (i) => px + (n === 1 ? pw / 2 : (i * pw) / (n - 1));
      const top = y;
      if (p.curves.band > 0) {
        doc.rrect(cxOf(0) - 3, top + 4, cxOf(p.curves.band - 1) - cxOf(0) + 6, p.rows.length * rh - 1, 3, { fill: FLOW_RGB[2] });
        doc.text((cxOf(0) + cxOf(p.curves.band - 1)) / 2, top + 2, "period", { size: 5.8, bold: true, rgb: FLOW_RGB[5], align: "center" });
      }
      p.rows.forEach((r, k) => {
        const ry = top + 4 + k * rh, base = ry + rh - 4, hgt = rh - 9, rgb = symRgb(r);
        if (r.shape != null) mark(r.shape, X + 4, ry + 9, 2.4, rgb);
        doc.text(X + 11, ry + 11.5, clip(r.label, lw - 16, 7.8, true), { size: 7.8, bold: true, rgb: INK });
        doc.text(X + 11, ry + 20, `${pl(r.days, "day")}${r.strong ? ` · ${r.strong} mod./strong` : ""}`, { size: 6.2, rgb: SOFT });
        const pts = r.curve.pts.map((v, i) => [cxOf(i), base - Math.min(1, v) * hgt]);
        const line = [["M", pts[0][0], pts[0][1]]];
        for (let i = 1; i < pts.length; i++) { const mx = (pts[i - 1][0] + pts[i][0]) / 2; line.push(["C", mx, pts[i - 1][1], mx, pts[i][1], pts[i][0], pts[i][1]]); }
        doc.path([...line, ["L", pts[pts.length - 1][0], base], ["L", pts[0][0], base], ["Z"]], { fill: rgb, alpha: 0.2 });
        doc.line(px, base, px + pw, base, { rgb: HAIR, width: 0.5 });
        doc.path(line, { stroke: rgb, width: 1.3 });
        if (r.curve.peak) {
          const q = pts[r.curve.peak - 1];
          doc.circle(q[0], q[1], 2.6, { fill: WHITE, stroke: rgb, width: 1.3 });
          doc.text(X + W, ry + 14, `most on day ${r.curve.peak}`, { size: 6.8, bold: true, rgb: INK, align: "right" });
        }
      });
      y = top + 4 + p.rows.length * rh + 1;
      for (let i = 0; i < n; i++) if (i === 0 || (i + 1) % 7 === 0) doc.text(cxOf(i), y + 6, `day ${i + 1}`, { size: 5.8, rgb: SOFT, align: "center" });
      y += 10;
      small(PDF_LEGEND_CURVE, { size: 6.2 });
      cutLine("symptoms", "symptom");
    } else {
      head("Symptom map", p.by === "day" ? "by cycle day" : `by ${p.unit}`);
      const lw = 104, rw = 86, gw = W - lw - rw, n = p.cols.length, u = gw / n;
      const ticks = p.by === "day" ? p.cols.map((c, i) => i).filter((i) => i === 0 || (i + 1) % 7 === 0) : [0, n - 1];
      for (const i of [...new Set(ticks)]) doc.text(X + lw + i * u + u / 2, y, p.cols[i].short, { size: 5.6, rgb: SOFT, align: i === n - 1 && p.by !== "day" ? "right" : "center" });
      y += 4;
      for (const r of p.rows) {
        if (!fits(11 + gSq)) break;
        const mid = gSq / 2;
        if (r.shape != null) mark(r.shape, X + 4, y + 4.2 + mid, 2.4, symRgb(r));
        doc.text(X + 11, y + 6.6 + mid, clip(r.label, lw - 14, 7.6), { size: 7.6, rgb: INK });
        r.cells.forEach((c, i) => { const cx = X + lw + i * u; doc.rrect(cx + 0.3, y, Math.max(1.4, u - 0.6), 8.4 + gSq, 1.5, c.n ? { fill: MAP_RGB[c.max] || MAP_RGB[1] } : { stroke: HAIR, width: 0.4 }); });
        doc.text(X + W, y + 6.6 + mid, `${r.days} d${r.strong ? ` · ${r.strong} mod./strong` : ""}`, { size: 6.4, rgb: INK, align: "right" });
        y += 11 + gSq;
      }
      y += 2;
      small(`${PDF_LEGEND_MAP} ${p.by === "day" ? "Counted from each logged period start; no phase is named." : ""}`.trim(), { size: 6.2 });
      if (p.fallback) small(p.fallback, { size: 6.2 });
      if (p.curveNeeds) small(p.curveNeeds, { size: 6.2 });
      cutLine("symptoms", "symptom");
    }
  }

  // ---- cycle lengths | usual flow by period day ----
  const colGap = 20, half = (W - colGap) / 2;
  if (has("cycles") || has("bleeding")) {
    y += gGap;
    const top = y;
    let yl = top, yr = top;
    if (has("cycles")) {
      const p = f.cycles;
      yl = headAt(X, half, top, "Cycle lengths", "complete cycles");
      const done = p.rows.filter((r) => !r.open && r.counted);
      if (!done.length) { doc.wrap(X, yl + 6, half, p.none || "Needs one complete cycle: two period starts logged.", { size: 7.2, rgb: SOFT, gap: 1.25 }); yl += 26; }
      else {
        const lens = done.map((r) => r.len), lo0 = Math.min(...lens), hi0 = Math.max(...lens), lo = Math.min(21, lo0 - 2), hi = Math.max(35, hi0 + 2);
        const ax = (v) => X + 8 + ((v - lo) / (hi - lo)) * (half - 16), ay = yl + 30 + gBh * 0.7;
        doc.line(X + 8, ay, X + half - 8, ay, { rgb: HAIR, width: 1.4 });
        if (hi0 > lo0) doc.rrect(ax(lo0), ay - 4 - Math.min(1.6, gBh / 16), ax(hi0) - ax(lo0), 8 + Math.min(3.2, gBh / 8), 4, { fill: MAP_RGB[1] });
        const seen = new Map();
        const dr = 3.2 + Math.min(1.6, gBh / 16), ds = dr * 2;
        for (const r of done) { const k = seen.get(r.len) || 0; seen.set(r.len, k + 1); if (k < 4) doc.circle(ax(r.len), ay - k * ds, dr, r.excluded ? { fill: WHITE, stroke: MAP_RGB[3], width: 1 } : { fill: MAP_RGB[3], stroke: WHITE, width: 0.7 }); }
        let lastX = -99;
        for (const v of [...seen.keys()].sort((a, b) => a - b)) { const k = Math.min(4, seen.get(v)); const lx = ax(v); if (lx - lastX < 11) continue; doc.text(lx, ay - dr - 3.8 - (k - 1) * ds, String(v), { size: 6.8, bold: true, rgb: INK, align: "center" }); lastX = lx; }
        for (const v of [lo, Math.round((lo + hi) / 2), hi]) doc.text(ax(v), ay + 12, `${v} d`, { size: 5.8, rgb: SOFT, align: "center" });
        yl = ay + 17;
        const flags = [done.some((r) => r.excluded) ? "Open ring = a cycle she left out of predictions." : "", done.some((r) => r.unusual) ? `${pl(done.filter((r) => r.unusual).length, "cycle")} marked unusual by the app.` : ""].filter(Boolean).join(" ");
        doc.text(X, yl + 5, PDF_LEGEND_DOTS, { size: 6.2, rgb: SOFT }); yl += 8.6;
        if (flags) { doc.text(X, yl + 5, clip(flags, half, 6.2), { size: 6.2, rgb: SOFT }); yl += 8.6; }
        const open = p.rows.find((r) => r.open);
        if (open) { doc.text(X, yl + 5, `Open cycle: day ${open.len} on ${fmtDay(f.today)}.`, { size: 6.2, rgb: SOFT }); yl += 8.6; }
        if (f.cut.cycles > 0) { doc.text(X, yl + 5, `+${f.cut.cycles} older ${f.cut.cycles === 1 ? "cycle" : "cycles"} not shown on this page.`, { size: 6.2, rgb: SOFT }); yl += 8.6; }
      }
    }
    if (has("bleeding")) {
      const p = f.bleeding, bx0 = has("cycles") ? X + half + colGap : X;
      yr = headAt(bx0, half, top, "Usual flow by period day", p.rows.length ? `over ${pl(p.periods, "period")}` : "");
      if (p.none) { doc.text(bx0, yr + 6, p.none, { size: 7.6, rgb: INK }); yr += 14; }
      else if (!p.rows.length) { yr = doc.wrap(bx0, yr + 6, half, p.flowNone, { size: 7.2, rgb: SOFT, gap: 1.25 }) + 2; }
      else {
        const bh = 30 + gBh, bw = Math.min(34 + gBh * 0.4, (half - 8) / p.rows.length);
        doc.line(bx0, yr + bh + 8, bx0 + half, yr + bh + 8, { rgb: HAIR, width: 0.5 });
        p.rows.forEach((r, i) => {
          const h = (r.level / 5) * bh, bx = bx0 + 4 + i * bw, w = bw - 4;
          doc.rrect(bx, yr + 8 + bh - h, w, h, 2.5, r.level >= 2 ? { fill: FLOW_RGB[r.level] } : { stroke: FLOW_EDGE, width: 0.7, dash: [1.5, 1.5] });
          doc.text(bx + w / 2, yr + 8 + bh - h - 2.5, clip(r.label, bw + 2, 5.4), { size: 5.4, rgb: INK, align: "center" });
          doc.text(bx + w / 2, yr + bh + 15.5, `day ${r.day}`, { size: 5.8, rgb: SOFT, align: "center" });
        });
        yr += bh + 20;
        doc.text(bx0, yr + 5, PDF_LEGEND_FLOW, { size: 6.2, rgb: SOFT }); yr += 8.6;
      }
    }
    y = Math.max(yl, yr) + 3;
  }

  // ---- her questions | medicines ----
  if (has("questions") || has("meds")) {
    y += gGap;
    const top = y, both = has("questions") && has("meds");
    let yl = top, yr = top;
    const listCol = (x, w, yy, title, right, p, rows, numbered, id, one, max = 3, foot = null) => {
      let cy = headAt(x, w, yy, title, right);
      if (p.none) { doc.text(x, cy + 5, p.none, { size: 7.8, rgb: INK }); return cy + 13; }
      rows.forEach((t, i) => { if (cy + 12 > B) return; const lines = wrapLines(numbered ? `${i + 1}. ${t}` : t, w, 7.6).slice(0, max); for (const l of lines) { if (cy + 10 > B) break; doc.text(x, cy + 5.6, l, { size: 7.6, rgb: INK }); cy += 9.6; } cy += 1.4; });
      if (f.cut[id] > 0 && cy + 9 <= B) { doc.text(x, cy + 5, `+${f.cut[id]} more ${f.cut[id] === 1 ? one : `${one}s`} ${id === "questions" && has2("tables") ? "on a later page" : "not shown on this page"}.`, { size: 6.4, rgb: SOFT }); cy += 9; }
      if (foot) for (const l of wrapLines(foot, w, 6.2)) { if (cy + 9 > B) break; doc.text(x, cy + 5, l, { size: 6.2, rgb: SOFT }); cy += 7.6; }
      return cy;
    };
    const wq = both ? half : W;
    if (has("questions")) yl = listCol(X, wq, top, "Her questions for this visit", "in her words", f.questions, f.questions.rows, true, "questions", "question");
    if (has("meds")) yr = listCol(both ? X + half + colGap : X, wq, top, "Medicines and what she is trying", "as she entered them", f.meds, f.meds.rows.map((r) => r.line), false, "meds", "item", 5, f.meds.compared ? TREAT_NOTE : null);
    y = Math.max(yl, yr) + 2;
  }

  // ---- page 2: the calendar, bleeding counts, trends, notes ----
  const end1 = y;
  let end2 = null;
  /* Sleep, movement and mood | lab values she typed: two columns on page 2, their lines wrapped here so the calendar
     above can leave exactly the room they need. */
  const dlBoth = has("daily") && has("labs"), dlW = dlBoth ? half : W;
  const dailyLines = has("daily") ? f.daily.file.flatMap(([k, v]) => wrapLines(`${k}: ${v}`, dlW, 7.4).slice(0, 2)) : [];
  const labLines = !has("labs") ? [] : f.labs.none ? [f.labs.none] : [
    ...f.labs.rows.flatMap((t) => wrapLines(`${t.label}: ${t.shown.map((v) => v.cell).join(", ")}${t.moreVals ? ` (+${t.moreVals} older)` : ""}`, dlW, 7.4).slice(0, 2)),
    ...(f.cut.labs > 0 ? [`+${f.cut.labs} more ${f.cut.labs === 1 ? "test" : "tests"} ${has2("tables") ? "on a later page" : "not shown on this page"}.`] : []),
  ];
  const dlH = has("daily") || has("labs") ? 23 + Math.max(dailyLines.length, labLines.length) * 9.4 + 13 : 0;
  if (p2) {
    doc.page();
    y = M + 2;
    doc.text(X, y + 9, `${f.header.title} · ${PDF_PAGE2.toLowerCase()}`, { size: 11.5, bold: true, rgb: INK });
    doc.text(X + W, y + 9, f.header.period, { size: 7.6, rgb: SOFT, align: "right" });
    y += 15;
    doc.line(X, y, X + W, y, { rgb: accent, width: 1.3 });
    y += 5;
    const counts = (x, w, yy) => {
      let cy = headAt(x, w, yy, "Bleeding", "days logged");
      for (const c of f.bleeding.counts) { doc.text(x, cy + 5, c.label, { size: 7.4, rgb: INK }); doc.text(x + w, cy + 5, String(c.n), { size: 7.4, bold: true, rgb: INK, align: "right" }); doc.line(x, cy + 8, x + w, cy + 8, { rgb: HAIR, width: 0.4 }); cy += 10.4; }
      if (f.bleeding.noLevel) { doc.text(x, cy + 5, clip(`${pl(f.bleeding.noLevel, "period day")} had no flow level.`, w, 6.2), { size: 6.2, rgb: SOFT }); cy += 9; }
      return cy;
    };
    const bleedOn = has("bleeding") && !f.bleeding.none;
    if (has("calendar")) {
      const p = f.calendar, calW = Math.round(W * 0.66), keyX = X + calW + 18, keyW = W - calW - 18;
      const reserve = (has("trends") ? 78 + gTh : 0) + (has("notes") ? 74 : 0) + dlH;
      const top = y;
      y = headAt(X, calW, top, PDF_PAGE2, "one square per day");
      const lab = 34, cw = (calW - lab) / 7, rows = p.weeks.length;
      const rh = Math.max(12.5, Math.min(24 + gCal, (B - y - 12 - reserve) / Math.max(1, rows)));
      ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach((t, i) => doc.text(X + lab + i * cw + cw / 2, y + 5, t, { size: 5.8, bold: true, rgb: SOFT, align: "center" }));
      y += 8;
      p.weeks.forEach((wk, wi) => {
        const ry = y + wi * rh, firstDay = wk.days.find(Boolean);
        if (firstDay) doc.text(X, ry + rh / 2 + 2, fmtDay(firstDay.iso), { size: 5.8, rgb: SOFT });
        wk.days.forEach((d, i) => {
          if (!d) return;
          const cx = X + lab + i * cw + 0.8, cy = ry + 0.8, w = cw - 1.6, h = rh - 1.6;
          const lvl = d.period ? d.level || 0 : 0;
          doc.rrect(cx, cy, w, h, 3, { fill: lvl >= 2 ? FLOW_RGB[lvl] : d.logged ? PALE : WHITE, stroke: d.start ? INK : d.period && lvl < 2 ? FLOW_EDGE : HAIR, width: d.start ? 1.3 : d.period && lvl < 2 ? 0.9 : 0.5 });
          if (d.spot) doc.rrect(cx + 1.6, cy + 1.6, w - 3.2, h - 3.2, 2, { stroke: FLOW_EDGE, width: 0.6, dash: [1.2, 1.4] });
          doc.text(cx + 3, cy + h / 2 + 2.1, d.month ? d.label : String(d.dom), { size: 5.9, bold: d.month, rgb: lvl === 5 ? WHITE : INK });
          d.marks.slice().reverse().forEach((mk, j) => mark(mk.k, cx + w - 4.4 - j * 6.3, cy + h / 2, [0, 1.5, 2, 2.6][mk.sev], symRgb(mk)));
        });
      });
      const calEnd = y + rows * rh + 3;
      // the key, beside the calendar
      let ky = headAt(keyX, keyW, top, "How to read it");
      const keyRow = (draw, t) => { draw(keyX, ky); doc.text(keyX + 22, ky + 6.4, clip(t, keyW - 22, 6.8), { size: 6.8, rgb: INK }); ky += 11.5; };
      if (p.show.flow) {
        for (const lvl of [2, 3, 4, 5]) keyRow((x, yy) => doc.rrect(x, yy, 16, 8.4, 2.5, { fill: FLOW_RGB[lvl], stroke: HAIR, width: 0.4 }), `Period day, ${FLOW_WORDS[lvl]}`);
        keyRow((x, yy) => doc.rrect(x, yy, 16, 8.4, 2.5, { stroke: FLOW_EDGE, width: 0.9 }), "Period day, flow not logged");
        keyRow((x, yy) => doc.rrect(x + 1.6, yy + 1.4, 12.8, 5.6, 2, { stroke: FLOW_EDGE, width: 0.6, dash: [1.2, 1.4] }), "Spotting");
      }
      if (p.show.starts) keyRow((x, yy) => doc.rrect(x, yy, 16, 8.4, 2.5, { stroke: INK, width: 1.3 }), "A period started");
      keyRow((x, yy) => doc.rrect(x, yy, 16, 8.4, 2.5, { fill: PALE, stroke: HAIR, width: 0.5 }), "A day with a check-in");
      if (p.keys.length) {
        ky += 3;
        for (const k of p.keys) keyRow((x, yy) => mark(k.k, x + 8, yy + 4.2, 2.6, symRgb(k)), `${k.label} · ${pl(k.days, "day")}`);
        doc.text(keyX, ky + 5.6, PDF_LEGEND_CAL, { size: 6.2, rgb: SOFT }); ky += 10;
      }
      if (p.more > 0) { for (const l of wrapLines(`+${p.more} earlier ${p.more === 1 ? "week" : "weeks"} not shown on this page.`, keyW, 6.2)) { doc.text(keyX, ky + 5.6, l, { size: 6.2, rgb: SOFT }); ky += 8; } }
      if (p.none) { for (const l of wrapLines(p.none, keyW, 6.8)) { doc.text(keyX, ky + 5.6, l, { size: 6.8, rgb: INK }); ky += 9; } }
      if (bleedOn) ky = counts(keyX, keyW, ky + 4);
      y = Math.max(calEnd, ky + 3);
    } else if (bleedOn) y = counts(X, half, y) + 3;

    if (has("trends") && fits(40)) {
      const p = f.trends;
      head("Trends", "her own entries · each on its own scale");
      if (!p.topics.length) small(p.waiting && p.waiting.length ? p.waiting.join(" ") : p.none, { rgb: INK, size: 7.6 });
      else {
        const n = p.topics.length, tw = (W - 12 * (n - 1)) / n, th = 26 + gTh;
        p.topics.forEach((t, i) => {
          const tx = X + i * (tw + 12), span = Math.max(1, daysBetween(f.range.from, f.range.to)), lo = t.min, hi = t.max === t.min ? t.min + 1 : t.max;
          const py = (v) => y + 4 + th - 3 - ((v - lo) / (hi - lo)) * (th - 6);
          doc.text(tx, y, t.label, { size: 7.4, bold: true, rgb: INK });
          doc.rrect(tx, y + 4, tw, th, 3, { fill: PALE, stroke: HAIR, width: 0.5 });
          doc.line(tx + 2, py(t.avg), tx + tw - 2, py(t.avg), { rgb: SOFT, width: 0.5, dash: [2, 2.5] });
          const pts = t.points.map((q) => [tx + 2 + (Math.max(0, daysBetween(f.range.from, q.iso)) / span) * (tw - 4), py(q.v)]);
          doc.poly(pts, { rgb: MAP_RGB[3], width: 0.9 });
          const lastPt = pts[pts.length - 1];
          doc.dot(lastPt[0], lastPt[1], 1.5, { rgb: MAP_RGB[3] });
          doc.text(tx, y + th + 12, clip(t.summary, tw, 6.2), { size: 6.2, rgb: SOFT });
          doc.text(tx, y + th + 19.5, `${pl(t.n, "value")} · latest ${fmtV(t, t.last)} · dashed = average`, { size: 6.2, rgb: SOFT });
        });
        y += th + 25;
        if (p.waiting && p.waiting.length) small(p.waiting.join(" "), { size: 6.2 });
      }
    }
    if (dlH && fits(dlH - 8)) {
      const top = y;
      const col = (x, title, right, lines, foot) => {
        let cy = headAt(x, dlW, top, title, right);
        for (const l of lines) { doc.text(x, cy + 5.4, l, { size: 7.4, rgb: INK }); cy += 9.4; }
        if (foot) { doc.text(x, cy + 5.6, clip(foot, dlW, 6.2), { size: 6.2, rgb: SOFT }); cy += 9; }
        return cy;
      };
      let yl = top, yr = top;
      if (has("daily")) yl = col(X, "Sleep, movement and mood", "in this time", dailyLines, null);
      if (has("labs")) yr = col(dlBoth ? X + half + colGap : X, "Lab values she typed", "newest first", labLines, f.labs.none ? null : "Not interpreted; no reference ranges.");
      y = Math.max(yl, yr) + 4;
    }
    if (has("notes") && fits(30)) {
      const p = f.notes;
      head("Her day notes", "newest first · in her words");
      if (p.none) small(p.none, { rgb: INK, size: 8 });
      else {
        for (const r of p.rows) { if (!fits(18)) break; const t = `${fmtDay(r.date)}: ${r.text}`; y = doc.wrap(X, y + 5, W, t.length > 190 ? `${t.slice(0, 189)}…` : t, { size: 7.4, rgb: INK, gap: 1.25 }) - 4; }
        y += 4;
        if (p.over.length) small(`+${p.over.length + p.lost} more ${p.over.length + p.lost === 1 ? "note" : "notes"} ${has2("tables") ? "on a later page" : "not shown on this page"}.`, { size: 6.4 });
      }
    }
    end2 = y;
  }

  // ---- extra pages: only the parts she ticked, flowing on from a fresh page ----
  const blocks = f.extras.map((id) => f[id]);
  // The full lists live in the detail pages, as they did in the old Appointment PDF: without that tick the file stays
  // two pages and pages 1 and 2 count what they leave out.
  const full = has2("tables");
  if (full && f.notes && f.notes.over && f.notes.over.length) blocks.unshift({ title: "Her day notes, continued", right: "newest first · in her words", items: [...f.notes.over.map((r) => ({ t: "para", text: `${fmtDay(r.date)}: ${r.text}` })), ...(f.notes.lost > 0 ? [{ t: "note", text: `+${f.notes.lost} older ${f.notes.lost === 1 ? "note" : "notes"} not shown.` }] : [])] });
  if (full && f.questions && f.questions.over.length) blocks.unshift({ title: "Her questions, continued", right: "in her words", items: [{ t: "list", start: PDF_CAPS.questions, rows: f.questions.over.map((q) => ({ text: q })) }] });
  // Device findings lead the pages after page 2 (only while ticked; fileModel has no device part otherwise).
  if (has("device")) blocks.unshift(f.device);
  if (blocks.length) {
    const fresh = () => {
      doc.page();
      y = M + 2;
      doc.text(X, y + 9, `${f.header.title} · more detail`, { size: 11.5, bold: true, rgb: INK });
      doc.text(X + W, y + 9, f.header.period, { size: 7.6, rgb: SOFT, align: "right" });
      y += 15;
      doc.line(X, y, X + W, y, { rgb: accent, width: 1.3 });
      y += 5;
    };
    const room = (need) => { const before = doc.pages.length; y = doc.ensure(y, need); if (doc.pages.length !== before) y = doc.top + 6; };
    const para = (t, o = {}) => { if (!t) return; room(14); y = doc.wrap(X + (o.indent || 0), y + 6, W - (o.indent || 0), t, { size: o.size || 8, rgb: o.rgb || INK, bold: !!o.bold, gap: 1.3 }) - 4; };
    fresh();
    blocks.forEach((b, bi) => {
      if (bi > 0 && b.newPage) fresh(); else if (bi > 0) { y += 8; room(70); }
      head(b.title, b.right || "");
      y -= 6;
      for (const it of b.items) {
        if (it.t === "sub") { y += 5; room(40); doc.text(X, y + 7, it.text, { size: 8.4, bold: true, rgb: INK }); y += 10; }
        else if (it.t === "para") para(it.text);
        else if (it.t === "note") para(it.text, { size: 6.8, rgb: SOFT });
        else if (it.t === "list") it.rows.forEach((r, i) => { room(24); doc.text(X, y + 6, `${i + 1 + (it.start || 0)}.`, { size: 8, bold: true, rgb: accent }); para(r.text, { indent: 14, bold: !!r.sub }); for (const l of r.sub || []) para(l, { indent: 14, size: 7.2, rgb: SOFT }); y += 1; });
        else if (it.t === "table") {
          if (it.title) { y += 5; room(48); doc.text(X, y + 7, it.title, { size: 8.4, bold: true, rgb: INK }); y += 10; }
          const n = it.head.length, ws = it.widths && it.widths.length === n ? it.widths : it.head.map((_, i) => (i === 0 ? 0.26 : 0.74 / Math.max(1, n - 1)));
          y = doc.table(X, y + 3, it.head.map((h, i) => ({ label: h, w: ws[i] * W })), it.rows, { size: n > 9 ? 6.6 : 7.4, pad: 2.4, headFill: PALE, rule: HAIR }) + 2;
        }
      }
    });
  }
  doc.footer((n, m, d) => {
    d.line(M, d.H - 34, d.W - M, d.H - 34, { rgb: HAIR, width: 0.5 });
    d.text(M, d.H - 24, PATIENT_DATA, { size: 7, rgb: SOFT });
    d.text(d.W / 2, d.H - 24, `Page ${n} of ${m} · Not a diagnosis`, { size: 7, rgb: SOFT, align: "center" });
    d.text(d.W - M, d.H - 24, `Generated ${fmtDayY(f.today)}`, { size: 7, rgb: SOFT, align: "right" });
  });
  return { doc, end1, end2 };
}
