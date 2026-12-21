import test from "node:test";
import assert from "node:assert/strict";
import { affectingModel, AFFECT_RULES, binomTail, baseRate, passesGuard, judgePair, pairSides, reportPatterns, patternQuestion, affectingTexts, SAFETY, NOT_YET, NEEDS_LINE, ASSOC_LINE, HOW_LINES, guardLine } from "./affecting.js";
import { addDays } from "./engine.js";
import { insightsDemo } from "../dev/insightsDemo.js";

const TODAY = "2026-12-21";
const IDS = ["crm", "hda", "blo", "mood", "ten", "eng"];

/* A synthetic log: `n` cycles of `len` days ending just before today, every day logged (unless `skip(iso)`), period on
   days 1–4. `hit(cd, toNext, ci)` → severities to add for that day. */
function cyclesLog({ n = 7, len = 28, hit = () => ({}), skip = () => false } = {}) {
  const first = addDays(TODAY, -(n * len) - 2);
  const out = [];
  for (let i = 0; i <= n * len + 2; i++) {
    const iso = addDays(first, i);
    if (iso > TODAY || skip(iso)) continue;
    const ci = Math.floor(i / len), cd = (i % len) + 1, toNext = len - cd + 1;
    const sym = Object.fromEntries(IDS.map((id) => [id, 0]));
    Object.assign(sym, hit(cd, toNext, ci, i));
    out.push({ date: iso, sym, period: cd <= 4, flow: cd <= 4 ? "med" : null, sleepQ: "good" });
  }
  return out;
}
const model = (entries, o = {}) => affectingModel({ entries, ids: IDS, stage: "periods", todayIso: TODAY, ...o });

test("binomTail and baseRate: the chance numbers behind the guard", () => {
  assert.equal(binomTail(0, 5, 0.3), 1);
  assert.equal(binomTail(6, 5, 0.3), 0);
  assert.ok(Math.abs(binomTail(5, 5, 0.5) - 1 / 32) < 1e-12);
  assert.ok(Math.abs(binomTail(1, 2, 0.5) - 0.75) < 1e-12);
  assert.equal(baseRate(0, 9), 0.05);
  assert.equal(baseRate(0, 1000), 0.01, "never treats a zero as impossible");
});

test("the guard: the same result passes alone and fails when many things were checked", () => {
  const p = binomTail(5, 6, baseRate(8, 40)); // 5 of 6 cycles against 8 of 40 other stretches
  assert.equal(passesGuard(p, 1), true);
  assert.equal(passesGuard(p, 10), true);
  assert.equal(passesGuard(p, 500), false);
  assert.equal(passesGuard(0.01, 4), true);
  assert.equal(passesGuard(0.01, 6), false, "0.05 ÷ 6 is under 0.01");
});

test("per-cycle counting: headaches before 5 of the last 6 periods, with the cycles named", () => {
  const entries = cyclesLog({ hit: (cd, toNext, ci) => (toNext <= 2 && ci !== 4 ? { hda: 2 } : {}) });
  const m = model(entries);
  const it = m.items.find((x) => x.key === "cycle:before:hda");
  assert.ok(it, "named");
  assert.equal(it.sentence, "Headaches (moderate or strong) came in the 3 days before your period in 5 of your last 6 cycles.");
  assert.equal(it.report, "Headaches (moderate or strong) came in the 3 days before her period in 5 of her last 6 cycles.");
  assert.match(it.lines[0], /^At other times in those cycles, they came in 0 of \d+ three-day stretches\.$/);
  assert.match(it.lines[1], /^Seen before the periods that started .+; not before the ones that started [A-Z][a-z]{2} \d+\.$/);
  assert.equal(it.dots.length, 6);
  assert.equal(it.dots.filter((d) => d.seen).length, 5);
  assert.equal(patternQuestion(it), "In my log, headaches (moderate or strong) came in the 3 days before my period in 5 of my last 6 cycles. What could be behind that?");
});

test("cycle thresholds: 3 cycles is not enough; a window needs 2 logged days; 2 of 4 is not a pattern", () => {
  // only 3 complete cycles
  const three = model(cyclesLog({ n: 3, hit: (cd, toNext) => (toNext <= 2 ? { hda: 3 } : {}) }));
  assert.equal(three.items.filter((x) => x.kind === "cycle").length, 0);
  assert.ok(three.thinCount > 0);
  // windows with one logged day don't count for their cycle: skip 2 of the 3 days before every period → nothing counted
  const sparse = model(cyclesLog({ hit: (cd, toNext) => (toNext === 1 ? { hda: 2 } : {}), skip: (iso) => { const i = Math.round((Date.parse(iso) - Date.parse(addDays(TODAY, -(7 * 28) - 2))) / 864e5); const toNext = 28 - (i % 28); return toNext === 2 || toNext === 3; } }));
  assert.equal(sparse.items.filter((x) => x.key === "cycle:before:hda").length, 0);
  // in 2 of the last 6 → under the 60% and 3-cycle bar
  const two = model(cyclesLog({ hit: (cd, toNext, ci) => (toNext <= 2 && ci >= 5 ? { hda: 2 } : {}) }));
  assert.equal(two.items.filter((x) => x.key === "cycle:before:hda").length, 0);
  // mild days (severity 1) are not counted
  const mild = model(cyclesLog({ hit: (cd, toNext) => (toNext <= 2 ? { hda: 1 } : {}) }));
  assert.equal(mild.items.filter((x) => x.key === "cycle:before:hda").length, 0);
});

test("a symptom that is there most of the time is not called a before-period pattern", () => {
  const m = model(cyclesLog({ hit: (cd) => (cd % 2 ? { hda: 2 } : {}) }));
  assert.equal(m.items.filter((x) => x.key.startsWith("cycle:") && x.ids.includes("hda")).length, 0);
});

test("the guard at model level: a borderline cycle result shows only when the chance budget is lifted", () => {
  // before the period in 4 of 6 cycles, against a fair amount of the same symptom at other times
  const entries = cyclesLog({ hit: (cd, toNext, ci, i) => (toNext <= 2 && ci % 3 !== 0 ? { hda: 2 } : i % 9 === 0 ? { hda: 2 } : {}) });
  const strict = model(entries), loose = model(entries, { rules: { alpha: 1e6 } });
  assert.ok(loose.items.some((x) => x.key === "cycle:before:hda"), "passes the count rules");
  assert.ok(!strict.items.some((x) => x.key === "cycle:before:hda"), "but not the chance guard");
  assert.ok(strict.tested >= 2);
});

test("thin data: nothing logged says Not enough information yet and what it needs", () => {
  const m = model([]);
  assert.equal(m.thin, true);
  assert.deepEqual(m.items, []);
  assert.equal(m.needs, NEEDS_LINE);
  assert.equal(NOT_YET, "Not enough information yet.");
  assert.match(NEEDS_LINE, /4 logged cycles/);
  assert.match(NEEDS_LINE, /8 days on each side/);
  assert.equal(reportPatterns(m).none, "Not enough information yet for patterns worth discussing.");
});

test("next-day links need 8 days a side, the stricter gap, and the same way round in both halves", () => {
  const side = (n, hits, h0, h1) => ({ n, hits, h: [h0, h1] });
  const ok = judgePair(side(10, 7, { n: 5, hits: 4 }, { n: 5, hits: 3 }), side(30, 4, { n: 15, hits: 2 }, { n: 15, hits: 2 }));
  assert.equal(ok.ok, true);
  assert.equal(judgePair(side(7, 6, { n: 3, hits: 3 }, { n: 4, hits: 3 }), side(30, 3, { n: 15, hits: 1 }, { n: 15, hits: 2 })), null, "7 days is under 8");
  const oneHalf = judgePair(side(10, 6, { n: 5, hits: 5 }, { n: 5, hits: 1 }), side(30, 6, { n: 15, hits: 1 }, { n: 15, hits: 5 }));
  assert.equal(oneHalf.ok, false, "only in the first half: not consistent");
  const small = judgePair(side(20, 8, { n: 10, hits: 4 }, { n: 10, hits: 4 }), side(20, 6, { n: 10, hits: 3 }, { n: 10, hits: 3 }));
  assert.equal(small.ok, false, "0.4 against 0.3 is under 1.5× and 0.2 apart");
  // pairSides keeps the halves and skips unknown days
  const { a, b } = pairSides({ from: "2026-12-01", to: "2026-12-10", exposure: (iso) => (iso === "2026-12-05" ? null : iso < "2026-12-04"), outcome: () => true });
  assert.equal(a.n + b.n, 9);
  assert.equal(a.h[0].n + a.h[1].n, a.n);
});

test("menopause has no cycle or lately items; next-day links still run", () => {
  const d = insightsDemo(TODAY);
  const m = affectingModel({ entries: d.days, stage: "peri", stageName: "Menopause", todayIso: TODAY, moodLog: d.moodLog, bodyLog: d.bodyLog });
  assert.equal(m.items.filter((x) => x.kind === "cycle" || x.kind === "lately").length, 0);
  assert.ok(m.tested > 0);
});

test("never reads day notes, fertility signs, discharge or odour", () => {
  const d = insightsDemo(TODAY);
  const base = affectingModel({ entries: d.days, todayIso: TODAY, moodLog: d.moodLog, bodyLog: d.bodyLog, meds: d.meds, medLog: d.medLog });
  const extra = d.days.map((e, i) => ({ ...e, note: `SECRET NOTE ${i} headaches`, cm: "eggwhite", opk: "pos", bbt: 36.8, disch: "unusual", odor: "strong", bodyOdor: "changed" }));
  const withExtra = affectingModel({ entries: extra, todayIso: TODAY, moodLog: d.moodLog, bodyLog: d.bodyLog, meds: d.meds, medLog: d.medLog });
  assert.deepEqual(withExtra, base);
  assert.ok(!JSON.stringify(withExtra).includes("SECRET"));
});

test("wording: associations only, never causes, verdicts, grades, p-values or safe days", () => {
  const d = insightsDemo(TODAY);
  const m = affectingModel({ entries: d.days, todayIso: TODAY, moodLog: d.moodLog, bodyLog: d.bodyLog, meds: d.meds, medLog: d.medLog });
  const loose = affectingModel({ entries: d.days, todayIso: TODAY, moodLog: d.moodLog, bodyLog: d.bodyLog, meds: d.meds, medLog: d.medLog, pcosOn: true, rules: { alpha: 1e9, minGap: 0, minShare: 0, minCycleHits: 0, minDiff: 0, minRatio: 0 } });
  // the safety lines are reused clinical wording about getting care (one explains why endometriosis is diagnosed late),
  // so they are checked for grades and safe days only; every pattern sentence and line gets the full list
  const safety = new Set(Object.values(SAFETY).map((s) => s.text));
  const texts = [...affectingTexts(m), ...affectingTexts(loose), ASSOC_LINE, ...HOW_LINES, guardLine(1), guardLine(9)].filter((t) => !safety.has(t));
  for (const t of safety) assert.ok(!/\b(safe days?|score|grade|verdict)\b/i.test(t), t);
  assert.ok(loose.items.length > m.items.length, "the loose run covers more sentence shapes");
  const banned = /\b(cause[sd]?|causing|because|trigger(s|ed)?|due to|leads? to|results? in|makes? you|safe days?|you have|score|grade|verdict|significan\w*|p-value|p =|percent|%|ovulat\w*|luteal|follicular|fertile)\b/i;
  for (const t of texts) assert.ok(!banned.test(t), `banned word in: ${t}`);
  for (const x of loose.items) if (!x.observation) assert.match(x.sentence, /lined up with|came in|followed by|showed up on/, x.sentence);
  for (const x of loose.items) assert.match(x.sentence, /\d+ of \d+|\d+ days?|ran \d/, `count-based: ${x.sentence}`);
});

test("the demo log: realistic example items, ranked, top 4 shown", () => {
  const d = insightsDemo(TODAY);
  const m = affectingModel({ entries: d.days, ids: ["crm", "hda", "blo", "mood", "ten", "acn", "bak", "nau", "cra", "lib", "eng"], todayIso: TODAY, moodLog: d.moodLog, bodyLog: d.bodyLog, meds: d.meds, medLog: d.medLog });
  const keys = m.items.map((x) => x.key);
  assert.ok(keys.includes("cycle:start:crm"));
  assert.ok(keys.includes("cycle:before:hda"));
  assert.ok(keys.includes("next:rough:mood"));
  assert.ok(keys.includes("lately:heavy"));
  assert.equal(m.shown.length, Math.min(AFFECT_RULES.shown, m.items.length));
  assert.equal(m.items.find((x) => x.key === "cycle:start:crm").safety, SAFETY.crm);
  assert.equal(m.items.find((x) => x.key === "next:rough:mood").safety, SAFETY.mood);
  assert.equal(m.items.find((x) => x.key === "lately:heavy").safety, SAFETY.flood, "flooding in the last 3 cycles brings the flooding line");
  // associations rank above plain observations without a safety line
  const firstObs = m.items.findIndex((x) => x.observation && !x.safety);
  if (firstObs >= 0) assert.ok(m.items.slice(firstObs).every((x) => x.observation));
  // the report: her voice, same items, the association note
  const r = reportPatterns(m);
  assert.equal(r.items[0].sentence, m.items[0].report);
  assert.equal(r.note, "These are associations in her own log, not a diagnosis.");
  for (const it of r.items) for (const l of it.lines) assert.ok(!/\byour?\b/i.test(l), l);
});

test("perimenopause: a wider cycle spread in the last 3 cycles is named with the STRAW line", () => {
  const lens = [28, 27, 28, 29, 24, 38, 31];
  let iso = addDays(TODAY, -(lens.reduce((a, b) => a + b, 0) + 3));
  const days = [];
  for (const len of lens) { for (let i = 0; i < len; i++) days.push({ date: addDays(iso, i), sym: { hf: 0 }, period: i < 4 }); iso = addDays(iso, len); }
  days.push({ date: iso, sym: { hf: 0 }, period: true });
  const m = affectingModel({ entries: days, ids: ["hf"], stage: "peri", stageName: "Perimenopause", todayIso: TODAY });
  const it = m.items.find((x) => x.key === "lately:spread");
  assert.ok(it);
  assert.equal(it.sentence, "Your last 3 cycles ran 24, 38 and 31 days, a 14-day spread; the 3 before ran 27, 28 and 29, a 2-day spread.");
  assert.match(it.lines[0], /STRAW/);
});
