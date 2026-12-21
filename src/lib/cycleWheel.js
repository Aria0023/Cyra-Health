/* The cycle wheel on Home (2026-12-21): the model behind components/CycleWheel.jsx. Pure: no React, no storage, no
   network. One slot per day of the current cycle, from the first day of her last period to the last day her next
   period is likely to start (the engine's range), or to today if she is past that range. Everything drawn comes from
   what she logged and from predict() (lib/engine.js): the likely-start range and the estimated fertile window are the
   same days the Calendar marks. With no prediction there is no wheel (Home keeps its plain ring and says why). */
import { addDays, daysBetween, isPeriodDay, isImported, fmtRange, basisLine } from "./engine.js";
import { fmtDate } from "./i18n.js";

/* The longest wheel drawn. The engine never predicts past 120 days, so this is only a guard for odd input. */
export const WHEEL_MAX = 130;
const FLOW_WORDS = { light: "light flow", med: "medium flow", heavy: "heavy flow", flood: "flooding" };
const n = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

export const WHEEL_COPY = Object.freeze({
  name: "Your cycle, day by day",
  sliderLabel: "Cycle day. Use the arrow keys to move through the days.",
  legendPeriod: "Period logged",
  legendFertile: "Estimated fertile window",
  legendPredicted: "Next period likely to start",
  legendToday: "Today",
  legendLogged: "A day you logged",
  prev: "Earlier day",
  next: "Later day",
  backToday: "Back to today",
  openDay: "Open this day in Calendar",
  asText: "The same as text",
  estimate: "These are estimates, not a guarantee. Not contraception.",
  nothingToday: "Nothing logged yet today",
  expected: (days, half) => `Period expected in about ${n(days, "day")} (±${half})`,
  window: "Period likely any day now",
  later: "Later than your usual range",
  predictedDay: "Your next period is likely to start around here (an estimate)",
  fertileDay: "In your estimated fertile window",
  nothingLogged: "Nothing logged",
  nothingYet: "Nothing predicted for this day",
  logged: "Logged",
  spotting: "Spotting logged",
});

/** What the centre says about the next period: "Period expected in about 6 days (±2)" | "Period likely any day now" |
    "Later than your usual range". Only from a prediction the engine made. */
export function nextEventLine(pred) {
  if (!pred) return "";
  if (pred.state === "window") return WHEEL_COPY.window;
  if (pred.state === "later") return WHEEL_COPY.later;
  return WHEEL_COPY.expected(Math.max(1, pred.daysTo), pred.half);
}

/** The wheel: null without a prediction, else
    { len, today (1-based), days: [{ n, iso, today, future, entry, period, spot, flow, imported, logged, predicted, fertile }],
      periodDays, fertile: [fromN, toN] | null, predicted: [fromN, toN], next }.
    days[n - 1] is cycle day n. `days` (her log) may be in any order. */
export function wheelModel({ pred, days = [], todayIso }) {
  if (!pred || !pred.lastStart || !todayIso) return null;
  const start = pred.lastStart;
  const today = daysBetween(start, todayIso) + 1;
  if (!(today >= 1)) return null;
  const len = Math.min(WHEEL_MAX, Math.max(today, daysBetween(start, pred.toIso) + 1));
  const byDate = new Map((Array.isArray(days) ? days : []).map((d) => [d.date, d]));
  const out = [];
  for (let i = 0; i < len; i++) {
    const iso = addDays(start, i);
    const e = byDate.get(iso) || null;
    const period = isPeriodDay(e);
    out.push({
      n: i + 1, iso, today: iso === todayIso, future: iso > todayIso,
      period, spot: !!e && !!e.period && e.flow === "spot", flow: period ? e.flow || null : null, imported: !!e && isImported(e),
      logged: !!e,
      predicted: iso >= pred.fromIso && iso <= pred.toIso,
      fertile: iso >= pred.fertileFromIso && iso <= pred.fertileToIso,
    });
  }
  const span = (key) => { const hit = out.filter((d) => d[key]); return hit.length ? [hit[0].n, hit[hit.length - 1].n] : null; };
  return { len, today: Math.min(today, len), days: out, periodDays: out.filter((d) => d.period).map((d) => d.n), fertile: span("fertile"), predicted: span("predicted"), next: nextEventLine(pred) };
}

/** What a slot is drawn as: a logged period day wins, then the likely-start range, then the fertile window (the
    Calendar's order). "plain" otherwise. */
export const dayKind = (d) => (d.period ? "period" : d.predicted ? "predicted" : d.fertile ? "fertile" : "plain");

/** The short name of a day for the slider: "Day 14, Tuesday, March 3" (", today" on today). */
export const dayName = (d) => `Day ${d.n}, ${fmtDate(d.iso, { weekday: "long", month: "long", day: "numeric" })}${d.today ? ", today" : ""}`;
/** The date under the centre number when another day is selected: "Tue, Mar 3". */
export const dayDate = (d) => fmtDate(d.iso, { weekday: "short", month: "short", day: "numeric" });

/** What that day holds, in words: what she logged, then what is estimated for it. Never a prediction the engine did not make. */
export function dayDetail(d) {
  const parts = [];
  if (d.period) parts.push(`${WHEEL_COPY.legendPeriod}${FLOW_WORDS[d.flow] ? `, ${FLOW_WORDS[d.flow]}` : ""}${d.imported ? " (brought in from another app)" : ""}`);
  else if (d.spot) parts.push(WHEEL_COPY.spotting);
  else if (d.logged) parts.push(WHEEL_COPY.logged);
  if (!d.period && d.predicted) parts.push(WHEEL_COPY.predictedDay);
  if (!d.period && d.fertile) parts.push(WHEEL_COPY.fertileDay);
  if (!parts.length) parts.push(d.future ? WHEEL_COPY.nothingYet : d.today ? WHEEL_COPY.nothingToday : WHEEL_COPY.nothingLogged);
  return parts.join(". ") + ".";
}

/* Runs of consecutive day numbers: [1,2,3,7] → "days 1 to 3 and day 7". */
function runs(nums) {
  const out = [];
  for (const x of nums) { const last = out[out.length - 1]; if (last && x === last[1] + 1) last[1] = x; else out.push([x, x]); }
  const words = out.map(([a, b]) => (a === b ? `day ${a}` : `days ${a} to ${b}`));
  return words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}` : words[0] || "";
}

/** Everything the picture says, as lines of text (the "same as text" list and the hidden summary). */
export function wheelLines(model, pred) {
  if (!model || !pred) return [];
  const iso = (k) => model.days[k - 1].iso;
  const lines = [`Today is day ${model.today} of this cycle${pred.phase ? `, ${pred.phase} phase` : ""}. The wheel shows ${n(model.len, "day")}.`];
  lines.push(model.periodDays.length ? `Period logged on ${runs(model.periodDays)}.` : "No period day logged in this cycle yet.");
  if (model.fertile) lines.push(`${WHEEL_COPY.legendFertile}: ${fmtRange(iso(model.fertile[0]), iso(model.fertile[1]))} (${runs(range(model.fertile))}).`);
  if (model.predicted) lines.push(`${WHEEL_COPY.legendPredicted}: ${fmtRange(pred.fromIso, pred.toIso)} (${runs(range(model.predicted))}). ${model.next}.`);
  else lines.push(`${model.next}.`);
  const loggedN = model.days.filter((d) => d.logged).length;
  lines.push(`${n(loggedN, "day")} logged in this cycle. ${basisLine(pred)}.`);
  lines.push(WHEEL_COPY.estimate);
  return lines;
}
const range = ([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Moving the selection: a key name → the new day number (clamped to 1…len), or null when the key is not one of ours. */
export function wheelKey(key, sel, len) {
  const to = { ArrowRight: sel + 1, ArrowUp: sel + 1, ArrowLeft: sel - 1, ArrowDown: sel - 1, PageUp: sel + 7, PageDown: sel - 7, Home: 1, End: len }[key];
  return to == null ? null : Math.max(1, Math.min(len, to));
}

/** A tap or drag at (x, y) in a square of `size` px → the day number under it, or null in the middle (the centre text)
    or outside the wheel. Day 1 starts at 12 o'clock and the days run clockwise. `band` is how far from the ring's
    radius still counts (a generous touch band, since one day's slice is narrow). */
export function wheelHit(x, y, size, len, radius, band = 26) {
  const c = size / 2, dx = x - c, dy = y - c;
  const dist = Math.hypot(dx, dy);
  if (dist < radius - band || dist > radius + band) return null;
  let a = Math.atan2(dx, -dy); // 0 at 12 o'clock, clockwise
  if (a < 0) a += 2 * Math.PI;
  return Math.max(1, Math.min(len, Math.floor((a / (2 * Math.PI)) * len) + 1));
}
