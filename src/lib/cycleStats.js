/* Cycle statistics and trends (spec §6.2b). Pure: everything here is worked out from the on-device record on
   render, never saved or sent.

   cycleStats(): the three figures on Body → Cycles and the flow-by-period-day chart, all over the SAME cycles the
   prediction uses (lib/engine.js plan(): the last up-to-6 counted cycles she has not left out), so a number here never
   disagrees with the Calendar. Days brought in from another app (src: "import") count: they are period days.

   trendSeries(): one small series per topic the record already holds but no screen charted (sleep hours, the Pain
   scale, basal temperature, and a connected wearable's resting heart rate and night temperature). Weight is never
   charted (spec §3.5b), so it is not a topic here and there is no BMI. */
import { cycleSpans, cycleStarts, isExcluded, isImported, isPeriodDay, median, daysBetween, addDays, CYCLE_MIN } from "./engine.js";
import { FLOW } from "./constants.js";

export const STATS_CYCLES = 6;      // the same window as the prediction
export const FLOW_DAYS_MAX = 10;    // the chart never runs past day 10 of a period
export const TREND_DAYS = 60;       // the trends window, the same as the 60-day chart
export const TREND_MIN = 3;         // a topic is charted from 3 values

const FLOW_IDS = FLOW.map(([id]) => id);
const FLOW_LABEL = Object.fromEntries(FLOW);
/** 1 (Spotting) … 5 (Flooding); null for a day with no flow level (for example a period day from another app). */
export const flowLevel = (id) => { const i = FLOW_IDS.indexOf(id); return i < 0 ? null : i + 1; };
const num = (x) => typeof x === "number" && Number.isFinite(x);
const round1 = (x) => Math.round(x * 10) / 10;
/* A median of whole numbers can land on .5; a level is one of the five, so a tie goes to the heavier one. */
const midLevel = (levels) => Math.min(FLOW_IDS.length, Math.max(1, Math.floor(median(levels) + 0.5)));

/**
 * { n, lens, typical, spread, range, period: { n, days, range }, flow: { periods, rows }, excluded }
 *  n        how many cycles the figures stand on (0–6): counted (15–120 days) and not left out of predictions.
 *  typical  the median length, rounded (null with no cycle); spread: longest minus shortest (null under 2 cycles).
 *  period   the median count of logged period days in those cycles (spotting is not a period day, as everywhere).
 *  flow     rows: one per period day 1…10 that at least half of the periods with a flow level reached:
 *           { day, n, of, level, id, label }; periods: how many of the cycles had any flow level logged.
 *  excluded how many counted cycles she left out (they are not in any figure).
 * sorted: day entries oldest first (ins.sorted); starts / cycles: ins.starts / ins.cycles when already worked out.
 */
export function cycleStats({ sorted = [], starts = null, cycles = null, flags = {} } = {}) {
  const st = starts || cycleStarts(sorted);
  const counted = (cycles || cycleSpans(st)).filter((s) => s.counted);
  const kept = counted.filter((s) => !isExcluded(s.start, flags)).slice(-STATS_CYCLES);
  const lens = kept.map((s) => s.len);
  const perCycle = kept.map((s) => {
    const inSpan = sorted.filter((d) => d && d.date >= s.start && d.date < s.next);
    const bleed = inSpan.filter(isPeriodDay);
    // flow by day: bleeding days (period or spotting) with a level, counted from the start, inside the first FLOW_DAYS_MAX days
    const byDay = new Map();
    for (const d of inSpan) {
      const k = daysBetween(s.start, d.date) + 1;
      const lv = d.period ? flowLevel(d.flow) : null;
      if (lv != null && k >= 1 && k <= FLOW_DAYS_MAX && k < CYCLE_MIN) byDay.set(k, lv);
    }
    return { days: bleed.length, byDay };
  });
  const pds = perCycle.map((c) => c.days).filter((n) => n > 0);
  const withFlow = perCycle.filter((c) => c.byDay.size > 0);
  const rows = [];
  for (let day = 1; day <= FLOW_DAYS_MAX; day++) {
    const levels = withFlow.map((c) => c.byDay.get(day)).filter((v) => v != null);
    if (!levels.length || levels.length * 2 < withFlow.length) continue;
    const level = midLevel(levels), id = FLOW_IDS[level - 1];
    rows.push({ day, n: levels.length, of: withFlow.length, level, id, label: FLOW_LABEL[id] });
  }
  return {
    n: kept.length, lens,
    typical: lens.length ? Math.round(median(lens)) : null,
    spread: lens.length >= 2 ? Math.max(...lens) - Math.min(...lens) : null,
    range: lens.length ? [Math.min(...lens), Math.max(...lens)] : null,
    period: { n: pds.length, days: pds.length ? Math.round(median(pds)) : null, range: pds.length ? [Math.min(...pds), Math.max(...pds)] : null },
    flow: { periods: withFlow.length, rows },
    excluded: counted.filter((s) => isExcluded(s.start, flags)).length,
  };
}

const cyclesWord = (n) => (n === 1 ? "cycle" : "cycles");
/** "Based on your last 4 cycles." — the one basis line the card and the text alternatives share. */
export const basisWords = (n) => (n === 1 ? "Based on your one finished cycle." : `Based on your last ${n} ${cyclesWord(n)}.`);
/** The flow chart as one sentence per day, the chart's text alternative. */
export const flowWords = (flow) => flow.rows.map((r) => `Day ${r.day}: usually ${r.label.toLowerCase()} (${r.n} of ${r.of} ${r.of === 1 ? "period" : "periods"}).`);
/** The period-length line (once the Appointment PDF's; lib/clinicianSummary.js) (null when no period day sits in a kept cycle). */
export const periodLine = (s) => (!s || s.period.days == null ? null
  : s.period.n >= 2 ? `Period length: typically ${s.period.days} ${s.period.days === 1 ? "day" : "days"} logged (range ${s.period.range[0]}–${s.period.range[1]}, over ${s.period.n} cycles).`
    : `Period length: ${s.period.days} ${s.period.days === 1 ? "day" : "days"} logged in one complete cycle.`);

/* ---------- trends ---------- */
const BBT_MIN = 34, BBT_MAX = 40; // °C, the same bounds as lib/fertility.js
const toF = (c) => (c * 9) / 5 + 32;

/**
 * The topics with at least one value in the last `days` days, in a fixed order:
 * [{ id, label, unit, points: [{ iso, v }], n, ready, min, max, avg, first, last, digits }]
 *  ready: n >= TREND_MIN (a chart); under that the card says how many more it needs.
 * entries: her day entries (imported days carry no scale, so they are left out); bodyLog; fertOn + tempUnit ("C" | "F")
 * for basal temperature; wear: wearable rows [{ date, rhr, temp }] with skipped nights already left out, or null.
 */
export function trendSeries({ entries = [], bodyLog = {}, wear = null, todayIso, days = TREND_DAYS, fertOn = false, tempUnit = "C" } = {}) {
  const from = addDays(todayIso, -(days - 1));
  const inWin = (iso) => typeof iso === "string" && iso >= from && iso <= todayIso;
  const own = (Array.isArray(entries) ? entries : []).filter((e) => e && inWin(e.date) && !isImported(e));
  const F = tempUnit === "F";
  const topics = [
    { id: "sleep", label: "Sleep hours", unit: "h", digits: 1,
      points: Object.entries(bodyLog && typeof bodyLog === "object" ? bodyLog : {}).filter(([iso, b]) => inWin(iso) && b && num(b.sleepH) && b.sleepH >= 0 && b.sleepH <= 16).map(([iso, b]) => ({ iso, v: b.sleepH })) },
    { id: "pain", label: "Pain", unit: "of 10", digits: 0,
      points: own.filter((e) => e.scales && num(e.scales.pain) && e.scales.pain >= 0 && e.scales.pain <= 10).map((e) => ({ iso: e.date, v: e.scales.pain })) },
    ...(fertOn ? [{ id: "bbt", label: "Basal temperature", unit: F ? "°F" : "°C", digits: 2,
      points: own.filter((e) => num(e.bbt) && e.bbt >= BBT_MIN && e.bbt <= BBT_MAX).map((e) => ({ iso: e.date, v: Number((F ? toF(e.bbt) : e.bbt).toFixed(2)) })) }] : []),
    ...(Array.isArray(wear) ? [
      { id: "rhr", label: "Resting heart rate", unit: "bpm", digits: 0, points: wear.filter((m) => m && inWin(m.date) && num(m.rhr) && m.rhr > 0).map((m) => ({ iso: m.date, v: Math.round(m.rhr) })) },
      { id: "temp", label: "Night temperature", unit: "°C from your usual", digits: 2, points: wear.filter((m) => m && inWin(m.date) && num(m.temp)).map((m) => ({ iso: m.date, v: Number(m.temp.toFixed(2)) })) },
    ] : []),
  ];
  return topics.map((t) => {
    // one value per day (the last one wins), oldest first
    const pts = [...new Map(t.points.map((p) => [p.iso, p])).values()].sort((a, b) => a.iso.localeCompare(b.iso));
    const vs = pts.map((p) => p.v);
    const avg = vs.length ? vs.reduce((a, v) => a + v, 0) / vs.length : null;
    return { ...t, points: pts, n: pts.length, ready: pts.length >= TREND_MIN, from, to: todayIso,
      min: vs.length ? Math.min(...vs) : null, max: vs.length ? Math.max(...vs) : null,
      avg: avg == null ? null : t.digits === 0 ? round1(avg) : Number(avg.toFixed(t.digits)),
      first: pts.length ? pts[0] : null, last: pts.length ? pts[pts.length - 1] : null };
  }).filter((t) => t.n > 0);
}

const fmtV = (t, v) => `${t.digits ? Number(v.toFixed(t.digits)) : v} ${t.unit}`;
/** A topic in words (the chart's text alternative): what was logged, the range and the average. Never a judgement. */
export function trendWords(t) {
  if (!t.ready) return `${t.label}: ${t.n} of the ${TREND_MIN} values a chart needs.`;
  return `${t.label}: ${t.n} values in the last ${TREND_DAYS} days, from ${fmtV(t, t.min)} to ${fmtV(t, t.max)}, average ${fmtV(t, t.avg)}.`;
}
export const trendValue = fmtV;

/* Every sentence the two cards say (kept beside the numbers they describe; registered in docs/CLINICIAN-REVIEW.md). */
export const STATS_COPY = Object.freeze({
  eyebrow: "Your numbers", title: "Cycle statistics",
  typical: "Typical cycle", spread: "Variation", period: "Typical period",
  days: (n) => (n === 1 ? "day" : "days"),
  spreadSub: "between your shortest and longest",
  periodSub: "logged as period days",
  none: "Your statistics appear once one cycle is finished: log the first day of two periods.",
  one: "One finished cycle so far. Variation appears after a second one.",
  noPeriod: "Not enough period days logged yet.",
  leftOut: (n) => `${n} ${n === 1 ? "cycle" : "cycles"} you left out of predictions ${n === 1 ? "is" : "are"} not counted here.`,
  how: "How these are worked out",
  howBody: [
    "The typical cycle and typical period are medians: the middle value, so one odd cycle does not pull them.",
    "They use the same cycles as your predictions: your last six finished cycles of 15 to 120 days, minus any you left out.",
    "A period day is a day you logged bleeding heavier than spotting. Days brought in from another app count too.",
    "These describe your own log. They are not a diagnosis and not a forecast.",
  ],
  flowTitle: "Flow through your period",
  flowSub: (n) => (n === 1 ? "The flow you logged on each day of one period." : `The flow you usually log on each day, across ${n} periods.`),
  flowNone: "Log a flow level on your period days and the usual shape of your period appears here.",
  flowText: "The same as text",
  trendsEyebrow: "Over time", trendsTitle: "Your trends",
  trendsSub: "The last 60 days, from your own log. A picture of what you logged, not a score.",
  trendsPick: "Choose a trend",
  trendsSoon: (t) => `${t.label} needs ${TREND_MIN - t.n} more ${TREND_MIN - t.n === 1 ? "value" : "values"} before a chart appears.`,
  trendsNumbers: "The numbers behind this chart",
  wearNote: "From your connected device, read on this device.",
});
