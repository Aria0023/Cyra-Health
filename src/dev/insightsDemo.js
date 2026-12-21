/* Illustrative data for "What's affecting me" (docs/plans/pro-insights.md): about seven months of a My Cycle log ending
   on `todayIso`, deterministic (a fixed-seed generator), with patterns a real log might hold: headaches in the days before
   most periods, cramps as a period starts, short nights before headache days, rough nights before low-mood days, and
   heavier flow in the last few cycles. Used by the dev gallery (#/dev/ui), src/lib/affecting.test.mjs and the e2e specs
   (which write it into a test record). Never shipped as anyone's data: the app imports it only in the dev gallery. */
import { addDays, daysBetween } from "../lib/engine.js";

const PSYM_IDS = ["crm", "hda", "blo", "mood", "ten", "acn", "bak", "nau", "cra", "lib", "eng"];

/** { days, moodLog, bodyLog, meds, medLog } for a log ending todayIso. lens: cycle lengths, oldest first. */
export function insightsDemo(todayIso, { lens = [29, 27, 30, 28, 29, 27, 31, 26], seed = 7 } = {}) {
  let s = seed;
  const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296), s / 4294967296);
  const total = lens.reduce((a, b) => a + b, 0);
  const first = addDays(todayIso, -(total + 6)); // the oldest period start
  const starts = [first];
  for (const l of lens) starts.push(addDays(starts[starts.length - 1], l));
  const days = [], moodLog = {}, bodyLog = {}, medLog = {};
  const recentFrom = starts[Math.max(0, starts.length - 4)];
  for (let iso = first; iso <= todayIso; iso = addDays(iso, 1)) {
    let si = 0;
    for (let i = 0; i < starts.length; i++) if (starts[i] <= iso) si = i;
    const cd = daysBetween(starts[si], iso) + 1;
    const next = starts[si + 1] || null;
    const toNext = next ? daysBetween(iso, next) : 99;
    const logged = rnd() < 0.92;
    const sleepH = Math.round((rnd() < 0.2 ? 4.5 + rnd() * 1.4 : 6.5 + rnd() * 2) * 2) / 2;
    const short = sleepH < 6;
    const poor = short ? rnd() < 0.75 : rnd() < 0.12;
    const moved = rnd() < 0.42;
    if (moved) bodyLog[iso] = { ...(bodyLog[iso] || {}), move: [{ id: `w${iso}`, type: "walk", min: 25 }] };
    bodyLog[iso] = { ...(bodyLog[iso] || {}), sleepH };
    if (!logged) continue;
    const period = cd <= 5;
    const sev = (p, hi = 2) => { const r = rnd(); return r < p * 0.4 ? 3 : r < p ? hi : r < p + 0.1 ? 1 : 0; };
    const sym = Object.fromEntries(PSYM_IDS.map((id) => [id, 0]));
    sym.hda = toNext >= 1 && toNext <= 3 ? sev(0.85) : short ? sev(0.4) : sev(0.04);
    sym.crm = cd <= 3 ? sev(0.85) : sev(0.03);
    sym.blo = toNext >= 1 && toNext <= 4 ? sev(0.45) : sev(0.08);
    sym.eng = poor ? sev(0.5) : sev(0.12);
    sym.mood = toNext >= 1 && toNext <= 5 ? sev(0.3) : sev(0.1);
    sym.ten = toNext >= 1 && toNext <= 6 ? sev(0.3) : sev(0.05);
    sym.acn = sev(0.08);
    const heavyNow = iso >= recentFrom;
    const flow = !period ? null : cd === 1 ? "med" : cd === 2 ? (heavyNow ? (rnd() < 0.3 ? "flood" : "heavy") : "med") : cd === 3 ? (heavyNow ? "heavy" : "med") : "light";
    days.push({ date: iso, sym, sleepQ: poor ? "poor" : rnd() < 0.6 ? "good" : "fair", period, flow, scales: { fatigue: 3, pain: period ? 5 : 1, moodq: 6, stress: 4 } });
    if (rnd() < 0.8) moodLog[iso] = { mood: poor ? (rnd() < 0.62 ? 2 : 3) : rnd() < 0.12 ? 2 : rnd() < 0.5 ? 4 : 3, energy: poor ? (rnd() < 0.55 ? 1 : 2) : rnd() < 0.15 ? 1 : 2 };
    if (rnd() < 0.7) medLog[iso] = { 1: rnd() < 0.7 };
  }
  return { days, moodLog, bodyLog, meds: [{ id: 1, name: "Magnesium", kind: "supp", started: addDays(todayIso, -150) }], medLog, starts };
}
