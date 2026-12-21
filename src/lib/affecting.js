/* "What's affecting me" (Pro, plan.js `insightsPlus`; owner decision 2026-12-21, docs/plans/pro-insights.md). Deeper
   personal patterns than the free "What you're learning" cards, worked out on this device from her own log.
   Pure: no React, no state, no storage, no network, no Date.now. Nothing here is saved or sent; Patterns and the detailed
   report (lib/detailedReport.js) call affectingModel() on render with the same inputs, so the two always agree.

   Three kinds of item:
   - cycle-timed: a symptom in the 3 days before a period, or in the first 3 days of one, counted PER CYCLE over her last
     6 complete cycles, against her other time in the same cycles (cut into 3-day stretches);
   - next-day links over the last 90 days: nights under 6 hours, rough nights (→ Mind's mood face and energy), movement,
     hot flashes or night sweats (→ the next night), What I'm trying ticks, and the PCOS module's own questions;
   - "What's changed lately": her last 3 complete cycles against the 3 before (symptom days, heavy flow, cycle lengths).

   Statistical honesty (AFFECT_RULES, unit-tested in affecting.test.mjs): minimum samples named; count statements only
   ("in 5 of your last 6 cycles", "6 of 9 days, against 5 of 41"), never a p-value or a score; consistency (most cycles,
   or both halves of the 90 days); and a chance guard across every comparison checked: each candidate's count must sit in
   the far tail of her own other-side rate, under 0.05 ÷ (things checked), so the more that is checked the stronger each
   result must be (a Bonferroni split; the number itself is never shown). "Lined up with", never causes, verdicts or
   grades; no named cycle phase, no fertile window, no safe days.

   Reads: date, sym, sleepQ (through nightOf), period, flow and the import marker of each check-in; moodLog mood and energy; bodyLog sleep
   hours, movement and (PCOS on) chips; meds names and medLog ticks. Never reads a day note, journal, fertility signs
   (cm, opk, bbt), discharge or odour, weight, meal notes or photos, device or glucose readings. */
import { addDays, daysBetween, nightOf, cycleStarts, cycleSpans, median, fmt, isImported } from "./engine.js";
import { bodyDay, moveTotals } from "./bodylog.js";
import { MODULES, MODULE_FRAMING } from "./modules.js";
import { questionSides } from "./patterns.js";
import { ALL_SYM } from "./constants.js";

/* ---------- thresholds ---------- */
export const AFFECT_RULES = Object.freeze({
  // cycle-timed: the last `cycles` complete cycles; a `win`-day window counts for a cycle with `winLogged` logged days
  cycles: 6, win: 3, winLogged: 2, minCycles: 4, minCycleHits: 3, minShare: 0.6, minGap: 0.3, minStretches: 5, cycleSyms: 5,
  // next-day links: the last `days` days; stricter than the free cards (PATTERN_RULES 5 / 4 / 1.3× / 0.2)
  days: 90, minEach: 8, minHits: 5, minRatio: 1.5, minDiff: 0.2, halfMin: 2, level: 2, shortSleep: 6, moveMin: 20, nextSyms: 3, medSyms: 2,
  // what's changed lately: the last `lately` complete cycles against the `lately` before
  lately: 3, lateLogged: 20, lateDiff: 0.15, lateRatio: 1.5, lateSyms: 4, shiftDays: 5, spread: 7, heavyMin: 3,
  // the chance guard: a family-wise budget split across every comparison checked
  alpha: 0.05,
  // how many show before "Show all", and how many the detailed report lists
  shown: 4, reportMax: 5,
});

/* ---------- fixed text ---------- */
export const ASSOC_LINE = "These are associations in your own log, not a diagnosis.";
export const ASSOC_LINE_HER = "These are associations in her own log, not a diagnosis.";
export const NOT_YET = "Not enough information yet.";
export const NOT_YET_REPORT = "Not enough information yet for patterns worth discussing.";
export const NEEDS_LINE = `These need ${AFFECT_RULES.minCycles} logged cycles with check-ins around each period, or ${AFFECT_RULES.minEach} days on each side of a comparison in the last ${AFFECT_RULES.days} days.`;
export const STRAW_LINE = "A spread of 7 days or more between cycles is the clinical marker of the menopause transition (STRAW staging)."; // patterns.js spreadCard, word for word
export const MED_LINE = "Never a suggested dose or change."; // patterns.js trialCards, word for word
export const guardLine = (n) => (n === 1 ? "One thing was checked." : `With ${n} things checked, each one needs a stronger result before it is named, so chance alone is unlikely to put one here.`);
export const HOW_LINES = Object.freeze([
  `Before and during your period: each of your last ${AFFECT_RULES.cycles} complete cycles is counted once. A 3-day window counts when you logged at least ${AFFECT_RULES.winLogged} of its days, and a pattern needs at least ${AFFECT_RULES.minCycles} such cycles, the symptom in ${AFFECT_RULES.minCycleHits} or more of them and in most of them, and clearly more often than at other times in the same cycles.`,
  `Next-day links: the last ${AFFECT_RULES.days} days, at least ${AFFECT_RULES.minEach} days on each side and ${AFFECT_RULES.minHits} days with the outcome, at least ${AFFECT_RULES.minRatio}× as often, and the same way round in both halves of those days.`,
  `What's changed lately: your last ${AFFECT_RULES.lately} complete cycles against the ${AFFECT_RULES.lately} before, with at least ${AFFECT_RULES.lateLogged} logged days in each.`,
  "Worked out on this device from your own log. Nothing is saved or sent.",
]);

/* Safety lines where a pattern touches a red flag (docs/plans/pro-insights.md; new wording is on the clinician-review list). */
export const SAFETY = Object.freeze({
  // patterns.js topCard, word for word
  crm: Object.freeze({ urgency: "visit", text: "Pain that strong, that often, isn't something to just push through — it's worth a proper look (endometriosis takes years to diagnose largely because people are told it's normal)." }),
  // components/BodySignals.jsx, word for word
  flood: Object.freeze({ urgency: "now", text: "Flooding — soaking a pad or tampon hourly, or passing large clots — is a see-someone-now symptom, not something to endure. Heavy bleeding is treatable and can cause anemia if it goes unchecked." }),
  mood: Object.freeze({ urgency: "visit", text: "If low moods last two weeks or more, talk to a clinician. If you are thinking about harming yourself, call or text 988 (US) or your local crisis line." }),
  pal: Object.freeze({ urgency: "today", text: "Heart flutters with chest pain, fainting or trouble breathing need care right away: call your local emergency number (911 in the US)." }),
});

/* The Patterns section's words (components/patterns/AffectingCard.jsx). True of every build: everything is worked out on
   the device and nothing is sent. */
export const AFFECT_COPY = Object.freeze({
  title: "What's affecting me",
  eyebrow: "Deeper patterns",
  locked: "Pro looks deeper into your own log: what tends to come before or with your period, what lines up with the next day, and what's changed over your last few cycles. Worked out on this device.",
  seePro: "See what Pro adds",
  showAll: (n) => `Show all (${n})`,
  showFewer: "Show fewer",
  how: "How these are found",
  checkedNone: "Nothing could be checked yet.",
  framing: MODULE_FRAMING,
});

/* ---------- small helpers ---------- */
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const lc1 = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const cap1 = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const isPlural = (label) => /[^s]s$/i.test(label || "");
const they = (L) => (isPlural(L) ? "they" : "it");
const dayW = (k) => (k === 1 ? "day" : "days");
const listOf = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const EPS = 1e-9;

/** P(X ≥ k) for X ~ Binomial(n, p): how often k or more would turn up by chance at her own other-side rate p. */
export function binomTail(k, n, p) {
  if (k <= 0) return 1;
  if (k > n) return 0;
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  const lp = Math.log(p), lq = Math.log(1 - p);
  let logC = 0; // log C(n, 0)
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    if (i > 0) logC += Math.log(n - i + 1) - Math.log(i);
    if (i >= k) sum += Math.exp(logC + i * lp + (n - i) * lq);
  }
  return Math.min(1, sum);
}
/** Her other-side rate, smoothed so a zero never makes a count look impossible: (hits + ½) / (n + 1), kept in [0.01, 0.99]. */
export const baseRate = (hits, n) => Math.min(0.99, Math.max(0.01, (hits + 0.5) / (n + 1)));
/** The chance guard: a candidate is named only when its tail probability is at most alpha ÷ tested. */
export const passesGuard = (p, tested, rules = AFFECT_RULES) => p <= rules.alpha / Math.max(1, tested) + EPS;

/** One day-pair comparison: { a, b } sides with halves. a = exposed. lag: days from the exposure to the outcome. */
export function pairSides({ from, to, exposure, outcome, lag = 0 }) {
  const a = { n: 0, hits: 0, h: [{ n: 0, hits: 0 }, { n: 0, hits: 0 }] }, b = { n: 0, hits: 0, h: [{ n: 0, hits: 0 }, { n: 0, hits: 0 }] };
  const mid = addDays(from, Math.floor((daysBetween(from, to) + 1) / 2));
  for (let iso = from; iso <= to; iso = addDays(iso, 1)) {
    const ex = exposure(iso);
    if (ex == null) continue;
    const oIso = addDays(iso, lag);
    if (oIso > to) continue;
    const o = outcome(oIso);
    if (o == null) continue;
    const side = ex ? a : b, half = iso < mid ? 0 : 1;
    side.n++; side.h[half].n++;
    if (o) { side.hits++; side.h[half].hits++; }
  }
  return { a, b };
}

/** Judges one day-pair comparison in a direction (hi = the side expected to have more of the outcome). → null when thin;
    { ok, p, strength, consistency } otherwise (ok before the chance guard). */
export function judgePair(hi, lo, rules = AFFECT_RULES) {
  if (hi.n < rules.minEach || lo.n < rules.minEach || hi.hits + lo.hits < rules.minHits) return null;
  const rh = hi.hits / hi.n, rl = lo.hits / lo.n, d = rh - rl;
  const ratio = rl > 0 ? rh / rl : null;
  const big = d >= rules.minDiff - EPS && (ratio == null || ratio >= rules.minRatio - EPS);
  const halves = [0, 1].every((i) => hi.h[i].n >= rules.halfMin && lo.h[i].n >= rules.halfMin && hi.h[i].hits / hi.h[i].n > lo.h[i].hits / lo.h[i].n + EPS);
  return { ok: big && halves, p: binomTail(hi.hits, hi.n, baseRate(lo.hits, lo.n)), strength: d, consistency: halves ? 1 : 0.5 };
}

/* ---------- the model ---------- */
/**
 * entries: her check-ins (any order). ids: her symptom ids (default: every known id she logged). labels: id → label
 * (default ALL_SYM). stage / stageName: the life stage ("periods" | "peri"; stageName "Menopause" turns cycle items off).
 * todayIso. moodLog, bodyLog, meds, medLog, pcosOn.
 * → { items (ranked), shown, tested, thin, needs, enough }.
 */
export function affectingModel({ entries = [], ids = null, labels = ALL_SYM, stage = "periods", stageName = "", todayIso, moodLog = {}, bodyLog = {}, meds = [], medLog = {}, pcosOn = false, rules: over = {} } = {}) {
  const R = { ...AFFECT_RULES, ...over };
  const every = (Array.isArray(entries) ? entries : []).filter((e) => isObj(e) && typeof e.date === "string" && e.date <= todayIso)
    .map((e) => ({ date: e.date, sym: isObj(e.sym) ? e.sym : {}, sleepQ: e.sleepQ, period: e.period, flow: e.flow, src: e.src })) // the only fields read
    .sort((a, b) => a.date.localeCompare(b.date));
  // Days brought in from another app (lib/importHistory.js) carry period days only. They place her cycles (`every`),
  // and are never counted as logged days: not for a symptom, not for flow, not on either side of a comparison.
  const sorted = every.filter((e) => !isImported(e));
  const byDate = new Map(sorted.map((e) => [e.date, e]));
  const labelOf = (id) => (labels && labels[id]) || ALL_SYM[id] || id;
  const pool = (Array.isArray(ids) && ids.length ? ids : Object.keys(ALL_SYM)).filter((id) => Object.prototype.hasOwnProperty.call(labels || ALL_SYM, id) || ALL_SYM[id]);
  const menopause = stageName === "Menopause";
  const peri = stage === "peri" && !menopause;
  const cyclesHere = stage !== "preg" && !menopause;
  const cands = [], obs = [];
  let tested = 0, thinCount = 0;

  // the symptoms tested: the ones on the most days (min = the severity counted; R.level for the windows and day links)
  const topIn = (rows, n, skip = [], min = R.level) => pool.filter((id) => !skip.includes(id))
    .map((id, i) => ({ id, i, c: rows.filter((e) => (e.sym[id] || 0) >= min).length }))
    .filter((o) => o.c > 0).sort((a, b) => b.c - a.c || a.i - b.i).slice(0, n).map((o) => o.id);

  /* ---- 1. cycle-timed ---- */
  const starts = cyclesHere ? cycleStarts(every) : [];
  const spans = cyclesHere ? cycleSpans(starts).filter((s) => s.counted) : [];
  const recentSpans = spans.slice(-R.cycles);
  if (cyclesHere) {
    // a hit is the symptom moderate or strong (R.level) on a logged day of the window, the bar the free cards use
    const symIn = (from, to, id) => { let any = false, n = 0; for (let d = from; d <= to; d = addDays(d, 1)) { const e = byDate.get(d); if (!e) continue; n++; if ((e.sym[id] || 0) >= R.level) any = true; } return { n, any }; };
    const spanRows = sorted.filter((e) => recentSpans.length && e.date >= recentSpans[0].start && e.date < recentSpans[recentSpans.length - 1].next);
    for (const id of topIn(spanRows, R.cycleSyms)) {
      for (const where of ["before", "start"]) {
        const per = [];
        let N = 0, H = 0, strong = 0;
        for (const s of recentSpans) {
          const wFrom = where === "before" ? addDays(s.next, -R.win) : s.start, wTo = where === "before" ? addDays(s.next, -1) : addDays(s.start, R.win - 1);
          const w = symIn(wFrom, wTo, id);
          if (w.n >= R.winLogged) per.push({ on: where === "before" ? s.next : s.start, seen: w.any });
          if (w.any) strong++;
          // her other time in the same cycle: days 4 … (len − 3), in 3-day stretches
          const oFrom = addDays(s.start, R.win), oTo = addDays(s.next, -R.win - 1);
          for (let d = oFrom; addDays(d, R.win - 1) <= oTo; d = addDays(d, R.win)) {
            const o = symIn(d, addDays(d, R.win - 1), id);
            if (o.n >= R.winLogged) { N++; if (o.any) H++; }
          }
        }
        const n = per.length, k = per.filter((x) => x.seen).length;
        if (n < R.minCycles || N < R.minStretches) { thinCount++; continue; }
        tested++;
        const share = k / n, bg = H / N;
        const ok = k >= R.minCycleHits && share >= R.minShare - EPS && share - bg >= R.minGap - EPS;
        if (!ok) continue;
        const L = labelOf(id);
        const win = where === "before" ? "in the 3 days before" : "in the first 3 days of";
        const seen = per.filter((x) => x.seen).map((x) => fmt(x.on)), not = per.filter((x) => !x.seen).map((x) => fmt(x.on));
        const pre = where === "before" ? "before" : "in";
        cands.push({
          key: `cycle:${where}:${id}`, kind: "cycle", ids: [id], topic: where === "before" ? "Before your period" : "As your period starts",
          say: (P) => `${L} (moderate or strong) came ${win} ${P} period in ${k} of ${P} last ${n} cycles.`,
          lines: [
            `At other times in those cycles, ${they(L)} came in ${H} of ${N} three-day stretches.`,
            `Seen ${pre} the periods that started ${listOf(seen)}${not.length ? `; not ${pre} the ones that started ${listOf(not)}` : ""}.`,
          ],
          dots: per.map((x) => ({ label: fmt(x.on), seen: x.seen })),
          p: binomTail(k, n, baseRate(H, N)), strength: share - bg, consistency: share, strong,
        });
      }
    }
  }

  /* ---- 2. next-day links (the last R.days days) ---- */
  const from = addDays(todayIso, -(R.days - 1));
  const win90 = sorted.filter((e) => e.date >= from);
  const mood = isObj(moodLog) ? moodLog : {};
  const symOut = (id) => (iso) => { const e = byDate.get(iso); if (!e || !(id in e.sym)) return null; return (e.sym[id] || 0) >= R.level; };
  const addLink = ({ key, ids: lid, topic, a, b, either = false, text, lines, safety = null }) => {
    const more = judgePair(a, b, R), less = either ? judgePair(b, a, R) : null;
    if (!more && !less) { thinCount++; return; }
    tested += either ? 2 : 1;
    const pick = more && more.ok ? ["more", more] : less && less.ok ? ["fewer", less] : null;
    if (!pick) return;
    const [dir, j] = pick;
    cands.push({ key, kind: "next", ids: lid, topic, say: () => text(dir), lines: lines(dir), p: j.p, strength: j.strength, consistency: j.consistency, safety });
  };
  const nextIds = topIn(win90, R.nextSyms, ["slp"]);
  // nights under R.shortSleep hours (fast-log hours describe the night that ended that morning) → that day's symptoms
  for (const id of nextIds) {
    const L = labelOf(id), lc = lc1(L);
    const { a, b } = pairSides({ from, to: todayIso, exposure: (iso) => { const h = bodyDay(bodyLog, iso).sleepH; return h == null ? null : h < R.shortSleep; }, outcome: symOut(id) });
    addLink({ key: `next:sleepH:${id}`, ids: [id], topic: "Short nights", a, b,
      text: () => `Days after a night under ${R.shortSleep} hours lined up with more ${lc}: ${a.hits} of ${a.n} days, against ${b.hits} of ${b.n} after longer nights.`,
      lines: () => [`${L} moderate or strong on ${a.hits} of ${a.n} ${dayW(a.n)} after a night under ${R.shortSleep} hours, and on ${b.hits} of ${b.n} after a night of ${R.shortSleep} hours or more (sleep hours from your fast log).`] });
  }
  // a rough night → Mind's mood face and energy that day
  const nightSide = (iso) => { const n = nightOf(byDate.get(iso)); return n == null ? null : n === "rough"; };
  {
    const { a, b } = pairSides({ from, to: todayIso, exposure: nightSide, outcome: (iso) => (Number.isInteger(mood[iso]?.mood) ? mood[iso].mood <= 2 : null) });
    addLink({ key: "next:rough:mood", ids: ["moodLow"], topic: "Sleep and mood", a, b, safety: SAFETY.mood,
      text: () => `Days after a rough night lined up with a low mood face more often: ${a.hits} of ${a.n} days, against ${b.hits} of ${b.n} after a good night.`,
      lines: () => ["A low mood face is one of the two lowest on the Mind check-in.", `Mind check-ins on ${a.n} ${dayW(a.n)} after a rough night and ${b.n} after a good night.`] });
  }
  {
    const { a, b } = pairSides({ from, to: todayIso, exposure: nightSide, outcome: (iso) => (Number.isInteger(mood[iso]?.energy) ? mood[iso].energy === 1 : null) });
    addLink({ key: "next:rough:energy", ids: ["energyLow"], topic: "Sleep and energy", a, b,
      text: () => `Days after a rough night lined up with low energy more often: ${a.hits} of ${a.n} days, against ${b.hits} of ${b.n} after a good night.`,
      lines: () => ["Low energy is the lowest energy answer on the Mind check-in."] });
  }
  // 20+ minutes of movement → the next day's symptoms (either way)
  for (const id of nextIds) {
    const L = labelOf(id), lc = lc1(L);
    const { a, b } = pairSides({ from, to: todayIso, lag: 1, exposure: (iso) => { const day = bodyDay(bodyLog, iso); return Object.keys(day).length || byDate.has(iso) ? moveTotals(bodyLog, iso).min >= R.moveMin : null; }, outcome: symOut(id) });
    addLink({ key: `next:move:${id}`, ids: [id], topic: "Movement", a, b, either: true,
      text: (dir) => `Days after ${R.moveMin} minutes or more of movement lined up with ${dir} ${lc}: ${a.hits} of ${a.n} days, against ${b.hits} of ${b.n} after other days.`,
      lines: () => [`${L} moderate or strong the next day on ${a.hits} of ${a.n} ${dayW(a.n)} after ${R.moveMin}+ minutes of movement, and on ${b.hits} of ${b.n} after other days.`] });
  }
  // hot flashes or night sweats → a rough night recorded the next day (perimenopause and menopause)
  if (stage === "peri") {
    for (const id of ["hf", "ns"]) {
      if (!pool.includes(id)) continue;
      const L = labelOf(id), lc = lc1(L);
      const { a, b } = pairSides({ from, to: todayIso, lag: 1, exposure: (iso) => { const e = byDate.get(iso); return e && id in e.sym ? (e.sym[id] || 0) >= R.level : null; }, outcome: nightSide });
      addLink({ key: `next:${id}:night`, ids: [id], topic: `${L} and sleep`, a, b,
        text: () => `Days with moderate or strong ${lc} were followed by a rough night more often: ${a.hits} of ${a.n}, against ${b.hits} of ${b.n} after other days.`,
        lines: () => ["A rough night is the next day's \"Last night\" answer: Rough night, or Sleep disruption moderate or strong."] });
    }
  }
  // What I'm trying: days marked taken against days marked not taken → that day's symptoms (either way)
  const medIds = topIn(win90, R.medSyms);
  for (const m of Array.isArray(meds) ? meds : []) {
    if (!isObj(m) || typeof m.name !== "string" || !m.name.trim()) continue;
    const name = m.name.trim().slice(0, 60);
    for (const id of medIds) {
      const L = labelOf(id), lc = lc1(L);
      const { a, b } = pairSides({ from, to: todayIso, exposure: (iso) => { const v = isObj(medLog) && isObj(medLog[iso]) ? medLog[iso][m.id] : undefined; return v === true ? true : v === false ? false : null; }, outcome: symOut(id) });
      addLink({ key: `next:med:${m.id}:${id}`, ids: [id], topic: `What I'm trying · ${name}`, a, b, either: true,
        text: (dir) => `Days marked ${name} as taken lined up with ${dir} ${lc}: ${a.hits} of ${a.n} days, against ${b.hits} of ${b.n} days marked not taken.`,
        lines: () => [`${L} moderate or strong on ${a.hits} of ${a.n} ${dayW(a.n)} marked taken and ${b.hits} of ${b.n} marked not taken.`, MED_LINE] });
    }
  }
  // the PCOS module's own questions, with the stricter bar and the guard
  if (pcosOn === true && stage !== "preg") {
    const mid = addDays(from, Math.floor(R.days / 2));
    for (const q of MODULES.pcos.patternQuestions) {
      if (q.outcome.kind === "cycleLength") continue;
      const whole = questionSides(q, { entries: sorted, bodyLog, from, to: todayIso, level: R.level });
      const h0 = questionSides(q, { entries: sorted, bodyLog, from, to: addDays(mid, -1), level: R.level });
      const h1 = questionSides(q, { entries: sorted, bodyLog, from: mid, to: todayIso, level: R.level });
      const a = { ...whole.exp, h: [h0.exp, h1.exp] }, b = { ...whole.other, h: [h0.other, h1.other] };
      const less = q.id === "pcos-move-mood";
      const next = q.lag ? " the next day" : "", lo = lc1(q.outcome.label);
      const [hi, lw] = less ? [b, a] : [a, b];
      const j = judgePair(hi, lw, R);
      if (!j) { thinCount++; continue; }
      tested++;
      if (!j.ok) continue;
      cands.push({ key: `next:${q.id}`, kind: "next", ids: q.outcome.kind === "symptoms" ? q.outcome.ids : [q.outcome.id], topic: q.topic,
        say: () => `${q.exposure.label} lined up with ${less ? "fewer" : "more"} ${lo}${next}: ${a.hits} of ${a.n} days, against ${b.hits} of ${b.n} (${lc1(q.exposure.other)}).`,
        lines: [`${q.outcome.label} moderate or strong${next}. From the PCOS module's questions, over the last ${R.days} days.`], p: j.p, strength: j.strength, consistency: j.consistency });
    }
  }

  /* ---- 3. what's changed lately ---- */
  let lately = false;
  if (cyclesHere && spans.length >= 2 * R.lately) {
    lately = true;
    const recent = spans.slice(-R.lately), before = spans.slice(-2 * R.lately, -R.lately);
    const rowsOf = (g) => sorted.filter((e) => e.date >= g[0].start && e.date < g[g.length - 1].next);
    const rR = rowsOf(recent), rB = rowsOf(before);
    if (rR.length >= R.lateLogged && rB.length >= R.lateLogged) {
      for (const id of topIn([...rB, ...rR], R.lateSyms, [], 1)) {
        const L = labelOf(id);
        const k1 = rR.filter((e) => (e.sym[id] || 0) > 0).length, k0 = rB.filter((e) => (e.sym[id] || 0) > 0).length;
        const r1 = k1 / rR.length, r0 = k0 / rB.length;
        tested += 2;
        const up = r1 >= r0;
        const [kh, nh, kl, nl] = up ? [k1, rR.length, k0, rB.length] : [k0, rB.length, k1, rR.length];
        const rh = kh / nh, rl = kl / nl;
        if (rh - rl < R.lateDiff - EPS || (rl > 0 && rh / rl < R.lateRatio - EPS)) continue;
        cands.push({ key: `lately:${id}`, kind: "lately", ids: [id], topic: "What's changed lately",
          say: (P) => `${L} showed up on ${k1} of ${rR.length} logged days in ${P} last ${R.lately} cycles, against ${k0} of ${rB.length} in the ${R.lately} before.`,
          lines: [`${up ? "More" : "Fewer"} days with ${lc1(L)} in your last ${R.lately} complete cycles than in the ${R.lately} before them.`],
          p: binomTail(kh, nh, baseRate(kl, nl)), strength: rh - rl, consistency: 0.8 });
      }
    }
    const heavy = (rows) => rows.filter((e) => e.period && (e.flow === "heavy" || e.flow === "flood")).length;
    const h1 = heavy(rR), h0 = heavy(rB), flood = rR.some((e) => e.period && e.flow === "flood");
    // not while either side holds days brought in from another app: flow there was logged elsewhere, or not at all
    const mixed = every.some((e) => isImported(e) && e.date >= before[0].start && e.date < recent[recent.length - 1].next);
    if (!mixed && h1 >= R.heavyMin && h1 >= h0 + 2) {
      obs.push({ key: "lately:heavy", kind: "lately", ids: ["flow"], topic: "What's changed lately", observation: true, safety: flood ? SAFETY.flood : null,
        say: (P) => `Heavy flow or flooding was logged on ${h1} ${dayW(h1)} in ${P} last ${R.lately} cycles, against ${h0} in the ${R.lately} before.`,
        lines: ["An observation from the flow you logged, not an association."], strength: 0.3, consistency: 1 });
    }
    const lr = recent.map((s) => s.len), lb = before.map((s) => s.len);
    const spreadOf = (l) => Math.max(...l) - Math.min(...l);
    const lens = (l) => `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`;
    if (peri && (spreadOf(lr) >= R.spread || spreadOf(lr) - spreadOf(lb) >= R.shiftDays)) {
      obs.push({ key: "lately:spread", kind: "lately", ids: ["cycle"], topic: "Cycle lengths", observation: true,
        say: (P) => `${cap1(P)} last ${R.lately} cycles ran ${lens(lr)} days, a ${spreadOf(lr)}-day spread; the ${R.lately} before ran ${lens(lb)}, a ${spreadOf(lb)}-day spread.`,
        lines: spreadOf(lr) >= R.spread ? [STRAW_LINE] : ["An observation from your logged period starts."], strength: 0.35, consistency: 1 });
    } else if (Math.abs(median(lr) - median(lb)) >= R.shiftDays) {
      obs.push({ key: "lately:length", kind: "lately", ids: ["cycle"], topic: "Cycle lengths", observation: true,
        say: (P) => `${cap1(P)} last ${R.lately} cycles ran ${lens(lr)} days; the ${R.lately} before ran ${lens(lb)}.`,
        lines: ["An observation from your logged period starts. Every cycle is counted, including ones left out of predictions."], strength: 0.2, consistency: 1 });
    }
  }

  /* ---- the guard, safety lines and ranking ---- */
  const named = cands.filter((c) => passesGuard(c.p, tested, R)).map((c) => ({ ...c, safety: c.safety || safetyOf(c) }));
  const all = [...named, ...obs.map((o) => ({ ...o, safety: o.safety || null }))].map(finish);
  const score = (x) => (x.observation ? (x.safety ? 0.9 : 0.1 + x.strength) : 1 + x.strength * x.consistency);
  all.sort((x, y) => score(y) - score(x) || x.key.localeCompare(y.key));
  const thin = tested === 0 && all.length === 0;
  return { items: all, shown: all.slice(0, R.shown), tested, thinCount, thin, lately, enough: tested > 0 || all.length > 0, needs: NEEDS_LINE };
}

/* A red flag in a named pattern: cramps with moderate-or-strong days, low mood, heart flutters. */
function safetyOf(c) {
  if (c.ids.includes("crm") && (c.kind !== "cycle" || c.strong > 0)) return SAFETY.crm;
  if (c.ids.includes("moodLow")) return SAFETY.mood;
  if (c.ids.includes("pal")) return SAFETY.pal;
  return null;
}
/* An item as the screen and the report use it: the sentence in three voices (her app: "your"; the report: "her"; a
   question she asks: "my"). */
function finish(c) {
  const { say, p, ...rest } = c; // p (the guard's number) never leaves this file
  void p;
  return { ...rest, sentence: say("your"), report: say("her"), first: say("my") };
}

/** The detailed report's section: up to reportMax items in report voice with their count lines. */
export function reportPatterns(model, max = AFFECT_RULES.reportMax) {
  if (!model || !model.items.length) return { items: [], none: NOT_YET_REPORT, note: ASSOC_LINE_HER, guard: model ? guardLine(model.tested) : null };
  return {
    items: model.items.slice(0, max).map((x) => ({ sentence: x.report, lines: x.lines.map((l) => l.replace(/\byour\b/g, "her").replace(/\bYour\b/g, "Her").replace(/\byou\b/g, "she")) })),
    none: null, note: ASSOC_LINE_HER, guard: guardLine(model.tested),
  };
}
/** The question her strongest pattern turns into (detailed report "Questions to ask"). */
export const patternQuestion = (item) => (item ? `In my log, ${lc1(item.first).replace(/\.$/, "")}. What could be behind that?` : null);

/** Every string the section can show (wording tests). */
export function affectingTexts(model) {
  if (!model) return [];
  return [AFFECT_COPY.title, AFFECT_COPY.locked, ASSOC_LINE, NOT_YET, NEEDS_LINE, ...HOW_LINES, guardLine(model.tested),
    ...model.items.flatMap((x) => [x.topic, x.sentence, x.report, x.first, ...x.lines, ...(x.safety ? [x.safety.text] : [])])];
}
