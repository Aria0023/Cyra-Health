import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { reportModel, fileModel, reportTexts, providerPdf, sectionChoices, cellWords, cleanInclude, defaultInclude, rangeFor, rangeFree, rangeLabel, RANGES, FREE_RANGES, SECTIONS, PDF_CAPS, REPORT_COPY, MAP_SYMPTOMS, PDF_LEGEND_MAP, PDF_LEGEND_CURVE, PDF_LEGEND_DOTS, PDF_LEGEND_FLOW, PDF_LEGEND_CAL, PDF_TAG, FLOW_RGB, MAP_RGB, MARKS, MARK_SHAPES, CAL_WEEKS, SUMMARY_MAX, symRgb } from "./providerReport.js";
import { PdfDoc } from "./pdf.js";
import { addDays, insights } from "./engine.js";
import { visitModel } from "./visitReport.js";
import { MORE_COPY } from "./dayMore.js";

const TODAY = "2026-12-21";
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const pages = (bytes) => (Buffer.from(bytes).toString("latin1").match(/\/Type\s*\/Page(?![s])/g) || []).length;
const pdfText = (bytes) => Buffer.from(bytes).toString("latin1");
/* Periods back from TODAY: lens = cycle lengths oldest first; each period is `flows` (flow ids, one per day). The last
   start is the open cycle. Every non-period day is a plain check-in. */
function log(lens, flows = ["med", "heavy", "light"], { openBack = 5, each = () => ({}) } = {}) {
  const starts = [addDays(TODAY, -openBack)];
  for (const l of lens.slice().reverse()) starts.unshift(addDays(starts[0], -l));
  const days = [];
  for (let d = starts[0]; d <= TODAY; d = addDays(d, 1)) {
    const st = starts.filter((s) => s <= d).pop(), k = Math.round((new Date(d) - new Date(st)) / 86400000);
    const e = { date: d, sym: {}, period: k < flows.length, flow: k < flows.length ? flows[k] : null };
    days.push({ ...e, ...each(d, k) });
  }
  return { days, starts };
}
const base = (o = {}) => ({ today: TODAY, months: 3, pro: false, stage: "periods", stageName: "My Cycle", ...o });

test("ranges: 1 and 3 months are free; 6, 12 and All need Pro and fall back to 3 months without it", () => {
  assert.deepEqual([...RANGES], [1, 3, 6, 12, 0]);
  assert.deepEqual([...FREE_RANGES], [1, 3]);
  assert.deepEqual(RANGES.map(rangeFree), [true, true, false, false, false]);
  assert.deepEqual(RANGES.map(rangeLabel), ["1 month", "3 months", "6 months", "12 months", "All"]);
  for (const m of [6, 12, 0, 7, "x"]) assert.equal(rangeFor(m, false), 3);
  for (const m of RANGES) assert.equal(rangeFor(m, true), m);
  const { days } = log([28, 30, 27, 29, 28, 31, 28, 28]);
  assert.equal(reportModel(base({ days, months: 12 })).months, 3);
  assert.equal(reportModel(base({ days, months: 12, pro: true })).months, 12);
  const all = reportModel(base({ days, months: 0, pro: true }));
  assert.equal(all.range.from, days[0].date);
  assert.equal(all.range.all, true);
  assert.equal(all.range.n, days.length);
});

test("figures: typical cycle, variation, typical period, days logged and the range, from the cycles in the range", () => {
  const { days } = log([26, 31, 28]);
  const m = reportModel(base({ days, months: 12, pro: true }));
  const f = Object.fromEntries(m.figures.map((g) => [g.id, g]));
  assert.deepEqual(m.figures.map((g) => g.id), ["typical", "variation", "period", "logged", "range"]);
  assert.equal(f.typical.value, "28"); assert.equal(f.typical.unit, "days");
  assert.equal(f.variation.value, "5"); assert.equal(f.variation.line, "Shortest 26, longest 31 days.");
  assert.equal(f.period.value, "3"); assert.equal(f.period.line, "The same in all 3 cycles.");
  assert.equal(f.logged.value, String(days.length));
  assert.match(f.range.value, /Dec 21, 2026$/);
  assert.equal(m.basis, "Figures stand on the 3 most recent complete cycles in this time.");
});

test("too little data: a figure says what it needs and never shows a number; an empty log is not enough for a file", () => {
  const none = reportModel(base({ days: [] }));
  assert.equal(none.enough, false);
  for (const id of ["typical", "variation", "period"]) { const g = none.figures.find((x) => x.id === id); assert.equal(g.value, null); assert.match(g.line, /^Needs /); }
  assert.equal(none.figures.find((g) => g.id === "logged").value, "0");
  assert.equal(none.basis, null);
  assert.match(none.cycles.none, /^No period start is logged/);
  assert.match(none.symptoms.none, /^No symptom/);
  assert.match(none.bleeding.none, /^No bleeding/);
  assert.match(none.trends.none, /^No sleep hours/);
  assert.equal(pages(providerPdf(none, PdfDoc)), 2);
  // one complete cycle: a typical length, but no variation yet
  const one = reportModel(base({ days: log([29]).days }));
  assert.equal(one.figures.find((g) => g.id === "typical").value, "29");
  assert.equal(one.figures.find((g) => g.id === "variation").value, null);
  assert.equal(one.figures.find((g) => g.id === "variation").line, "Needs two complete cycles to compare.");
  // two starts but no cycle finished inside the log: only the open cycle
  const open = reportModel(base({ days: log([]).days }));
  assert.equal(open.figures.find((g) => g.id === "typical").value, null);
  assert.equal(open.cycles.rows.length, 1);
  assert.equal(open.cycles.rows[0].open, true);
});

test("cycle timeline: one row per cycle with period days, flow, heavy days, left-out, unusual, gaps and imported days", () => {
  const { days, starts } = log([28, 28, 28, 28, 45, 140], ["med", "heavy", "flood", "light"]);
  for (const d of days) if (d.date >= starts[1] && d.date < addDays(starts[1], 6)) d.src = "import";
  const flags = { [starts[2]]: { exclude: true } };
  const m = reportModel(base({ days, months: 0, pro: true, flags }));
  const rows = m.cycles.rows;
  assert.equal(rows.length, 7);
  assert.equal(rows[rows.length - 1].open, true);
  assert.equal(rows[rows.length - 1].len, 6);
  const by = Object.fromEntries(rows.map((r) => [r.start, r]));
  assert.equal(by[starts[0]].periodDays, 4);
  assert.equal(by[starts[0]].heavy, 2);
  assert.deepEqual(by[starts[0]].flow.map((d) => d.level), [3, 4, 5, 2]);
  assert.equal(by[starts[1]].imported, 6);
  assert.match(by[starts[1]].detail.join(" "), /6 days brought in from another app\./);
  assert.equal(by[starts[2]].excluded, true);
  assert.match(by[starts[2]].detail.join(" "), /You left this cycle out of predictions\./);
  assert.equal(by[starts[4]].unusual, "long"); // the engine's own mark, nothing new
  assert.match(by[starts[4]].detail.join(" "), /Marked unusual by the app: longer than your others\./);
  assert.equal(by[starts[5]].counted, false); // a 140-day gap is not a cycle
  assert.match(by[starts[5]].detail.join(" "), /not counted in any figure/);
  assert.equal(rows.filter((r) => r.unusual).length, 1);
  assert.equal(m.cycles.lines.length, rows.length);
  // the range keeps only cycles that touch it
  const three = reportModel(base({ days, months: 1, flags }));
  assert.ok(three.cycles.rows.length <= 2);
});

test("symptom map by cycle day: top symptoms first, strongest level per day, and where each clusters", () => {
  const { days } = log([28, 28, 28], ["med", "med", "light"], { each: (d, k) => ({ sym: { crm: k < 3 ? 3 : 0, hda: k === 13 ? 1 : 0, blo: k === 20 || k === 21 ? 2 : 0 } }) });
  const m = reportModel(base({ days, months: 0, pro: true }));
  const p = m.symptoms;
  assert.equal(p.by, "day");
  assert.equal(p.cols.length, 28);
  assert.deepEqual(p.rows.map((r) => r.id), ["crm", "blo", "hda"]);
  const crm = p.rows[0];
  assert.equal(crm.days, 12); assert.equal(crm.strong, 12);
  assert.deepEqual(crm.cells.slice(0, 4).map((c) => [c.n, c.max]), [[4, 3], [4, 3], [4, 3], [0, 0]]);
  assert.equal(crm.line, "Cramps: logged on 12 days, 12 of them moderate or strong. Most often on cycle days 1, 2, 3.");
  assert.equal(cellWords(p, crm, 0), "Cramps on cycle day 1: logged on 4 days, strongest strong.");
  assert.equal(cellWords(p, crm, 9), "Cramps on cycle day 10: not logged.");
  assert.equal(p.rows[2].cells[13].max, 1);
  // more than six symptoms: six rows, the rest counted
  const many = log([28, 28], ["med"], { each: () => ({ sym: { crm: 1, hda: 1, blo: 1, mood: 1, hf: 1, ns: 1, fog: 2, ach: 1 } }) });
  const mm = reportModel(base({ days: many.days }));
  assert.equal(mm.symptoms.rows.length, MAP_SYMPTOMS);
  assert.equal(mm.symptoms.more, 2);
  assert.equal(mm.symptoms.rows[0].id, "blo"); // the same count everywhere: ties go by name
});

test("no cycles (menopause), or no period start yet: the map runs by week, then by month, and cycle sections are absent", () => {
  const days = [];
  for (let i = 0; i < 200; i++) days.push({ date: addDays(TODAY, -i), sym: { hf: (i % 3) + 1, ns: i % 2 }, period: false, flow: null });
  const meno = reportModel(base({ days, stage: "peri", stageName: "Menopause" }));
  assert.equal(meno.cyclesOn, false);
  assert.deepEqual(meno.sections, ["symptoms", "calendar", "trends", "daily", "labs", "meds", "questions"]);
  assert.equal(meno.symptoms.curves, null); assert.equal(meno.symptoms.curveNeeds, null); assert.deepEqual(meno.calendar.show, { flow: false, starts: false, marks: true });
  assert.equal("cycles" in meno, false); assert.equal("bleeding" in meno, false);
  assert.deepEqual(meno.figures.map((g) => g.id), ["top", "logged", "range"]);
  assert.equal(meno.figures[0].line, "Hot flashes, the symptom logged most often.");
  assert.equal(meno.symptoms.by, "week"); assert.equal(meno.symptoms.cols.length, 13);
  assert.match(cellWords(meno.symptoms, meno.symptoms.rows[0], 12), /^Hot flashes, week of Dec \d+: logged on \d days?, strongest strong\.$/);
  assert.deepEqual(sectionChoices(meno).map((s) => s.id), ["symptoms", "calendar", "trends", "daily", "labs", "meds", "questions", "notes"]);
  const year = reportModel(base({ days, stage: "peri", stageName: "Menopause", months: 12, pro: true }));
  assert.equal(year.symptoms.by, "month");
  assert.ok(year.symptoms.cols.length >= 12 && year.symptoms.cols.length <= 13);
  // a cycle stage with no period logged: by week, and it says why
  const fresh = reportModel(base({ days }));
  assert.equal(fresh.symptoms.by, "week");
  assert.equal(fresh.symptoms.fallback, REPORT_COPY.mapNoStart);
  // pregnancy: no cycle sections either
  assert.equal(reportModel(base({ days, stage: "preg" })).cyclesOn, false);
});

test("bleeding: flow by period day, heavy and flooding days, and spotting away from a period", () => {
  const { days } = log([28, 28, 28], ["heavy", "flood", "med", "light"]);
  const mid = days.find((d) => d.date === addDays(TODAY, -20));
  mid.period = true; mid.flow = "spot";
  const m = reportModel(base({ days, months: 0, pro: true }));
  const c = Object.fromEntries(m.bleeding.counts.map((x) => [x.id, x.n]));
  assert.deepEqual(c, { pdays: 16, heavy: 4, flood: 4, spot: 1, between: 1 });
  assert.deepEqual(m.bleeding.rows.map((r) => [r.day, r.label]), [[1, "Heavy"], [2, "Flooding"], [3, "Medium"], [4, "Light"]]);
  assert.ok(m.bleeding.lines.includes("1 spotting day; 1 of them more than two days from a period day."));
  // spotting is not a period day anywhere in the report
  assert.equal(m.cycles.rows.reduce((a, r) => a + r.spot, 0), 1);
  // period days without a flow level: the chart says what it needs
  const plain = reportModel(base({ days: log([28, 28], [null, null, null]).days.map((d) => ({ ...d, flow: null })) }));
  assert.match(plain.bleeding.flowNone, /needs a flow level/);
  assert.equal(plain.bleeding.noLevel, plain.bleeding.counts[0].n);
});

test("trends: her own values, each on its own scale; device trend charts show on screen and are never in the file", () => {
  const { days } = log([28, 28, 28], ["med"], { each: (d, k) => ({ scales: { pain: k % 6, moodq: 5, stress: (k * 2) % 10 }, bbt: 36.4 + (k % 5) / 10 }) });
  const bodyLog = Object.fromEntries(days.slice(-40).map((d, i) => [d.date, { sleepH: 6 + (i % 4) * 0.5 }]));
  const wear = days.slice(-30).map((d, i) => ({ date: d.date, rhr: 58 + (i % 5), temp: (i % 7) / 10 - 0.3 }));
  const m = reportModel(base({ days, bodyLog, wear, fertOn: true }));
  assert.deepEqual(m.trends.topics.map((t) => t.id), ["sleep", "pain", "moodq", "stress", "bbt", "rhr", "temp"]);
  assert.deepEqual(m.trends.topics.filter((t) => t.device).map((t) => t.id), ["rhr", "temp"]);
  const pain = m.trends.topics.find((t) => t.id === "pain");
  assert.equal(pain.ready, true);
  assert.match(pain.line, /^Pain: \d+ values, from 0 to 5 of 10, average [\d.]+\. First \d, latest \d\.$/);
  const f = fileModel(m);
  assert.equal(f.trends.topics.some((t) => t.device), false);
  assert.ok(f.trends.topics.length <= PDF_CAPS.trends);
  const texts = reportTexts(m).join("\n");
  assert.equal(/Resting heart rate|Night temperature/.test(texts), false);
  assert.equal(/Resting heart rate|Night temperature/.test(pdfText(providerPdf(m, PdfDoc))), false);
  // under three values: no line is drawn, the card says how many a chart needs
  const few = reportModel(base({ days: days.slice(-2).map((d) => ({ ...d, scales: { pain: 4 } })) }));
  assert.equal(few.trends.topics.find((t) => t.id === "pain").ready, false);
  assert.equal(few.trends.topics.find((t) => t.id === "pain").line, "Pain: 2 of the 3 values a chart needs.");
  // no fertility mode: no basal temperature
  assert.equal(reportModel(base({ days })).trends.topics.some((t) => t.id === "bbt"), false);
});

test("choose what's included: a section switched off is absent from the screen model, the file model, the texts and the PDF", () => {
  const { days } = log([28, 28, 28], ["med", "heavy"], { each: (d, k) => ({ sym: { crm: k < 2 ? 2 : 0 }, scales: { pain: k % 4 }, ...(k === 5 ? { note: "E2E-NOTE woke at four" } : {}) }) });
  const meds = [{ id: "m1", name: "Magnesium", kind: "supp", started: "2026-10-01" }];
  const medLog = Object.fromEntries(days.slice(-10).map((d, i) => [d.date, { m1: i % 3 !== 0 }]));
  const questions = ["Could my thyroid be checked?"];
  const args = base({ days, meds, medLog, questions, pro: true });
  // the starting state: notes and the marked-taken counts are off
  assert.deepEqual(defaultInclude(), { symptoms: true, calendar: true, cycles: true, bleeding: true, trends: true, device: true, daily: true, labs: true, meds: true, medChecks: false, questions: true, notes: false, name: false, tables: false, meals: false, monthly: false, ai: false });
  const d0 = reportModel(args);
  assert.deepEqual(d0.sections, ["symptoms", "calendar", "cycles", "bleeding", "trends", "daily", "labs", "meds", "questions"]);
  assert.deepEqual(d0.extras, []);
  assert.equal("notes" in d0, false);
  assert.equal(d0.meds.checks, false);
  assert.equal(/Marked taken/.test(reportTexts(d0).join("\n")), false);
  assert.equal(/E2E-NOTE/.test(reportTexts(d0).join("\n")), false);
  assert.equal(/E2E-NOTE|Marked taken/.test(pdfText(providerPdf(d0, PdfDoc))), false);
  // turned on: both appear, in the screen model and the file
  const on = reportModel({ ...args, include: { notes: true, medChecks: true } });
  assert.equal(on.sections.includes("notes"), true);
  assert.equal(on.notes.rows[0].text, "E2E-NOTE woke at four");
  assert.match(on.meds.rows[0].line, /^Magnesium \(Supplement\), since Oct 1, 2026\. Cramps days: before \d+ of \d+ logged; since \d+ of \d+ logged\. Marked taken or done on 6 of 10 days answered\.$/);
  const t = pdfText(providerPdf(on, PdfDoc));
  assert.ok(t.includes("E2E-NOTE woke at four")); assert.ok(/Marked taken/.test(t)); assert.ok(reportTexts(on).includes("Magnesium (Supplement), since Oct 1, 2026. Cramps days: before 2 of 8 logged; since 6 of 82 logged. Marked taken or done on 6 of 10 days answered."));
  // each section, switched off alone
  const heads = { cycles: "(CYCLE LENGTHS)", symptoms: "(WHERE IN THE CYCLE EACH SYMPTOM SHOWS UP)", calendar: "(DAY BY DAY)", bleeding: "(BLEEDING)", trends: "(TRENDS)", meds: "(MEDICINES AND WHAT SHE IS TRYING)", questions: "(HER QUESTIONS FOR THIS VISIT)", notes: "(HER DAY NOTES)" };
  const allOn = Object.fromEntries(SECTIONS.map((s) => [s.id, true]));
  const full = pdfText(providerPdf(reportModel({ ...args, include: allOn }), PdfDoc));
  for (const h of Object.values(heads)) assert.ok(full.includes(h), `the full file has ${h}`);
  for (const id of Object.keys(heads)) {
    const m = reportModel({ ...args, include: { ...allOn, [id]: false } });
    assert.equal(id in m, false, `${id} is not in the screen model`);
    assert.equal(m.sections.includes(id), false);
    const f = fileModel(m);
    assert.equal(id in f, false, `${id} is not in the file model`);
    assert.equal(pdfText(providerPdf(m, PdfDoc)).includes(heads[id]), false, `${id} is not in the PDF`);
  }
  // without Pro the marked-taken counts cannot be turned on (they are part of the Pro detailed report)
  const free = reportModel({ ...args, pro: false, include: { medChecks: true } });
  assert.equal(free.meds.checks, false);
  assert.equal(sectionChoices(free).some((s) => s.id === "medChecks"), false);
  assert.equal(cleanInclude({ medChecks: true, notes: "yes" }, false).medChecks, false);
  assert.equal(cleanInclude({ notes: "yes" }, true).notes, false); // not a boolean: the starting state
  assert.deepEqual(sectionChoices(d0).filter((s) => s.sensitive).map((s) => s.id), ["medChecks", "notes"]);
});

const lstar = ([r, g, b]) => { const f = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; const Y = 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y; };

test("the PDF: two pages at most, self-reported, dated, with the range and a not-a-diagnosis line on both", () => {
  const { days } = log([27, 29, 31, 26, 28, 30, 28, 27, 29, 28, 30, 27, 28, 29], ["heavy", "flood", "med", "light", "light"], { each: (d, k) => ({ sym: { crm: k < 3 ? 3 : 0, hda: k % 5 === 0 ? 2 : 0, blo: k % 4 === 0 ? 1 : 0, mood: k % 6 === 0 ? 2 : 0, hf: k % 7 === 0 ? 1 : 0, ns: k % 8 === 0 ? 3 : 0, fog: k % 9 === 0 ? 1 : 0 }, scales: { pain: k % 7, moodq: k % 9, stress: k % 5, fatigue: k % 4 }, note: `Note for cycle day ${k + 1}, a longer line of her own words about the day and how it went.` }) });
  const bodyLog = Object.fromEntries(days.map((d, i) => [d.date, { sleepH: 5 + (i % 6) * 0.5 }]));
  const meds = Array.from({ length: 9 }, (_, i) => ({ id: `m${i}`, name: `Medicine ${i + 1}`, kind: "rx", started: addDays(TODAY, -i * 20) }));
  const questions = Array.from({ length: 8 }, (_, i) => `Question ${i + 1}: could this be looked at in more detail at the visit, and what would the next step be?`);
  const m = reportModel(base({ days, months: 0, pro: true, bodyLog, meds, questions, include: Object.fromEntries(SECTIONS.map((s) => [s.id, !s.extra])), fertOn: true }));
  for (const paper of ["a4", "letter"]) {
    const bytes = providerPdf({ ...m, paper }, PdfDoc, "#5B4FC7");
    assert.equal(pages(bytes), 2, `${paper}: two pages`);
    const t = pdfText(bytes);
    assert.ok(t.startsWith("%PDF-1.4"));
    for (const s of ["Solia Health \xb7 Visit report", "Prepared by the patient from her own log. Not a diagnosis.", "(Patient-reported data)", "Page 1 of 2 \xb7 Not a diagnosis", "Page 2 of 2 \xb7 Not a diagnosis", "Generated Dec 21, 2026", "(WHAT THE LOG SHOWS)", "(WHERE IN THE CYCLE EACH SYMPTOM SHOWS UP)", "(CYCLE LENGTHS)", "(USUAL FLOW BY PERIOD DAY)", "(DAY BY DAY)", "(HOW TO READ IT)", "(BLEEDING)", "(TRENDS)", "(HER DAY NOTES)", PDF_LEGEND_DOTS, PDF_LEGEND_FLOW, PDF_LEGEND_CAL, "not shown on this page."]) assert.ok(t.includes(s), `${paper}: ${s}`);
    assert.ok(t.includes(PDF_TAG.replace("·", "\xb7")));
    assert.ok(t.includes(PDF_LEGEND_CURVE.slice(0, 40)));
    // the long log does not fit the calendar: the newest weeks are kept and the rest are counted on the page
    assert.ok(new RegExp(`\\+${m.calendar.more} earlier`).test(t));
    // nothing is drawn below the footer rule or off the page: every text baseline sits inside the page
    const H = paper === "a4" ? 841.89 : 792;
    for (const x of t.matchAll(/ ([\d.]+) ([\d.]+) Td \(/g)) assert.ok(Number(x[2]) > 18 && Number(x[2]) < H - 30, `${paper}: text at y ${x[2]}`);
  }
  const f = fileModel(m);
  assert.equal(f.cycles.rows.length, PDF_CAPS.cycles);
  assert.equal(f.cycles.rows[f.cycles.rows.length - 1].open, true); // the newest are kept
  assert.ok(f.cut.cycles > 0); assert.equal(f.cut.meds, 4); assert.equal(f.cut.questions, 3);
  assert.equal(f.notes.rows.length, PDF_CAPS.notes);
  assert.equal(m.calendar.weeks.length, CAL_WEEKS); assert.ok(m.calendar.more > 0);
  assert.match(m.header.period, / · \d+ days logged of \d+$/);
  // she leaves out everything page 2 holds: one page
  const one = reportModel(base({ days, months: 3, include: { calendar: false, trends: false, bleeding: false, daily: false, labs: false, notes: false } }));
  assert.equal(pages(providerPdf(one, PdfDoc)), 1);
  // the same model gives the same bytes
  assert.deepEqual(providerPdf(m, PdfDoc, "#5B4FC7"), providerPdf(m, PdfDoc, "#5B4FC7"));
});

test("the curves: one per top symptom over the cycle day, cycles laid over one another, the most-logged day marked only when it repeats", () => {
  const { days } = log([28, 28, 28], ["med", "med", "light"], { each: (d, k) => ({ sym: { crm: k < 3 ? 3 : 0, hda: k === 13 ? 1 : 0, blo: k === 20 || k === 21 ? 2 : 0 } }) });
  const m = reportModel(base({ days, months: 0, pro: true }));
  const p = m.symptoms;
  assert.deepEqual(p.curves, { cycles: 3, band: 3, note: REPORT_COPY.curveNote, bandNote: REPORT_COPY.curveBand });
  const [crm, blo] = p.rows;
  assert.equal(crm.curve.pts.length, 28);
  assert.equal(crm.curve.peak, 1); // days 1-3 tie on count and strength: the earliest
  assert.equal(blo.curve.peak, 21);
  assert.ok(crm.curve.pts.every((v) => v >= 0 && v <= 1));
  assert.equal(Math.max(...crm.curve.pts), 1); // four cycles' worth on days 1 and 2 (the open cycle counts too)
  assert.ok(crm.curve.pts[5] === 0 && blo.curve.pts[0] === 0, "flat where nothing was logged");
  assert.ok(blo.curve.pts[20] > blo.curve.pts[18] && blo.curve.pts[19] > 0, "smoothed over the days either side");
  assert.deepEqual(p.rows.map((r) => r.mark), [0, 1, 2]);
  assert.deepEqual(p.rows.map((r) => r.fam), ["pain", "body", "pain"]);
  assert.deepEqual(symRgb(crm), [0xed, 0xa1, 0x00]);
  // logged once on a cycle day in one cycle only: a curve, but no "most-logged day"
  const once = log([28], ["med"], { each: (d) => ({ sym: { hda: d === addDays(TODAY, -20) ? 2 : 0 } }) });
  const o = reportModel(base({ days: once.days }));
  assert.equal(o.symptoms.rows[0].curve.peak, null);
  assert.equal(o.summary.some((t) => /logged most on/.test(t)), false);
  // no complete cycle: squares, with the reason; the PDF draws the map, not the curves
  const open = reportModel(base({ days: log([], ["med"], { each: () => ({ sym: { crm: 1 } }) }).days }));
  assert.equal(open.symptoms.curves, null);
  assert.equal(open.symptoms.curveNeeds, REPORT_COPY.curveNeeds);
  assert.equal("curve" in open.symptoms.rows[0], false);
  const t = pdfText(providerPdf(open, PdfDoc));
  assert.ok(t.includes("(SYMPTOM MAP)")); assert.equal(t.includes("(WHERE IN THE CYCLE"), false);
  assert.ok(t.includes(REPORT_COPY.curveNeeds.slice(0, 50)));
});

test("the calendar: Monday-first weeks, flow, period starts and a shape per symptom, each following her ticks", () => {
  const { days, starts } = log([28, 28, 28], ["med", "heavy", "flood", "light"], { each: (d, k) => ({ sym: { crm: k < 2 ? 3 : 0, hda: k === 10 ? 1 : 0 } }) });
  const spot = days.find((d) => d.date === addDays(TODAY, -20)); spot.period = true; spot.flow = "spot";
  const m = reportModel(base({ days, months: 3 }));
  const c = m.calendar, flat = c.weeks.flatMap((w) => w.days).filter(Boolean);
  assert.equal(flat.length, m.range.n);
  assert.equal(flat[0].iso, m.range.from); assert.equal(flat[flat.length - 1].iso, TODAY);
  for (const w of c.weeks) { assert.equal(w.days.length, 7); w.days.forEach((d, i) => { if (d) assert.equal((new Date(`${d.iso}T12:00:00`).getDay() + 6) % 7, i); }); }
  assert.equal(c.more, 0);
  const by = Object.fromEntries(flat.map((d) => [d.iso, d]));
  const s = starts[starts.length - 2];
  assert.equal(by[s].start, true); assert.equal(by[s].period, true); assert.equal(by[s].level, 3);
  assert.deepEqual(by[s].marks.map((x) => [x.id, x.k, x.sev]), [["crm", 0, 3]]);
  assert.match(by[s].words, /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]{2} \d+: a period started; period day, medium flow; Cramps strong\.$/);
  assert.equal(by[addDays(s, 2)].level, 5); assert.match(by[addDays(s, 2)].words, /period day, flooding\.$/);
  assert.equal(by[spot.date].spot, true); assert.equal(by[spot.date].period, false); assert.match(by[spot.date].words, /: spotting\.$/);
  assert.match(by[addDays(s, 6)].words, /: nothing to draw\.$/);
  assert.equal(flat.filter((d) => d.month).every((d) => /^[A-Z][a-z]{2} \d+$/.test(d.label)), true);
  assert.deepEqual(c.keys.map((k) => [k.id, k.k]), [["crm", 0], ["hda", 1]]);
  assert.equal(c.lines.length, flat.filter((d) => d.any).length);
  assert.ok(MARKS <= MARK_SHAPES.length, "every marked symptom has a shape of its own");
  // her ticks: no Bleeding tick, no flow; no Cycle timeline tick, no start outline; no Symptom patterns tick, no marks
  const off = reportModel(base({ days, months: 3, include: { bleeding: false, cycles: false, symptoms: false } }));
  const oflat = off.calendar.weeks.flatMap((w) => w.days).filter(Boolean);
  assert.equal(oflat.some((d) => d.period || d.spot || d.start || d.marks.length), false);
  assert.equal(off.calendar.none, REPORT_COPY.calNone);
  assert.deepEqual(off.calendar.keys, []);
  // a day she has not logged says so; days from another app keep their period but carry no symptom mark
  const gap = reportModel(base({ days: days.filter((d) => d.date !== addDays(TODAY, -3)).map((d) => (d.date === s ? { ...d, src: "import" } : d)), months: 3 }));
  const g = Object.fromEntries(gap.calendar.weeks.flatMap((w) => w.days).filter(Boolean).map((d) => [d.iso, d]));
  assert.match(g[addDays(TODAY, -3)].words, /: no check-in\.$/);
  assert.equal(g[s].period, true); assert.deepEqual(g[s].marks, []);
  // 12 months: the newest CAL_WEEKS weeks, the rest counted
  const year = reportModel(base({ days: log([28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28]).days, months: 12, pro: true }));
  assert.equal(year.calendar.weeks.length, CAL_WEEKS); assert.ok(year.calendar.more >= 26);
});

test("what the log shows: up to four counts and ranges from the model, none when the data is thin or its section is off", () => {
  const { days } = log([26, 31, 28], ["med", "heavy", "light"], { each: (d, k) => ({ sym: { crm: k < 3 ? 3 : 0, hda: k >= 22 && k < 25 ? 1 : 0, blo: k === 9 ? 1 : 0 } }) });
  const bodyLog = Object.fromEntries(days.slice(-30).map((d, i) => [d.date, { sleepH: 6 + (i % 3) }]));
  const m = reportModel(base({ days, months: 0, pro: true, bodyLog }));
  assert.deepEqual(m.summary, [
    "The 3 most recent complete cycles in this time ran from 26 to 31 days.",
    "Cramps: logged on 12 days, 12 of them moderate or strong; logged most on cycle day 1.",
    "Bleeding: 12 period days logged, 4 heavy and 0 flooding.",
    "Sleep hours: average 7, from 6 to 8, over 30 values.",
  ]);
  assert.ok(m.summary.length <= SUMMARY_MAX);
  // no sleep: the second symptom takes the free line; a symptom on fewer than three days never gets one
  const noSleep = reportModel(base({ days, months: 0, pro: true }));
  assert.equal(noSleep.summary.length, 4);
  assert.equal(noSleep.summary[2], "Headaches: logged on 9 days; logged most on cycle day 23.");
  assert.equal(m.summary.concat(noSleep.summary).some((t) => /Bloating/.test(t)), false);
  // each sentence leaves with its section
  const cut = reportModel(base({ days, months: 0, pro: true, bodyLog, include: { cycles: false, symptoms: false, bleeding: false, trends: false } }));
  assert.deepEqual(cut.summary, []);
  assert.equal(pdfText(providerPdf(cut, PdfDoc)).includes("(WHAT THE LOG SHOWS)"), false);
  // one cycle, equal cycles, and an empty log
  assert.equal(reportModel(base({ days: log([29]).days })).summary[0], "One complete cycle in this time, 29 days long.");
  assert.equal(reportModel(base({ days: log([28, 28]).days })).summary[0], "The 2 most recent complete cycles in this time were all 28 days long.");
  assert.deepEqual(reportModel(base({ days: [] })).summary, []);
  // every sentence is printed in the file
  const t = pdfText(providerPdf(m, PdfDoc));
  for (const line of m.summary) assert.ok(t.includes(line.slice(0, 40)), line);
});

test("colour is never the only cue: flow steps down in lightness, the squares too, and every symptom is named or shaped", () => {
  // flow 2-5 and strength 1-3: each step at least 10 L* darker, so a black-and-white print keeps the order
  const flowL = FLOW_RGB.slice(2).map(lstar), mapL = MAP_RGB.slice(1).map(lstar);
  for (let i = 1; i < flowL.length; i++) assert.ok(flowL[i - 1] - flowL[i] >= 10, `flow ${i + 1} to ${i + 2}: ${flowL[i - 1].toFixed(1)} to ${flowL[i].toFixed(1)}`);
  for (let i = 1; i < mapL.length; i++) assert.ok(mapL[i - 1] - mapL[i] >= 10, `strength ${i} to ${i + 1}`);
  assert.ok(flowL[0] < 95 && flowL[3] > 25, "the lightest flow still shows on white and the darkest still holds a white date");
  assert.deepEqual([...MARK_SHAPES], ["circle", "square", "triangle", "diamond", "triangle down", "cross"]);
  assert.ok(MAP_SYMPTOMS <= MARK_SHAPES.length, "every drawn symptom row has a shape of its own");
  const { days } = log([28, 28, 28], ["light", "med", "heavy", "flood"], { each: (d, k) => ({ sym: { crm: k < 3 ? 3 : 0, hda: k % 5 === 0 ? 2 : 0, blo: k % 4 === 0 ? 1 : 0, mood: k % 6 === 0 ? 2 : 0, hf: k % 7 === 0 ? 1 : 0 } }) });
  const m = reportModel(base({ days, months: 3 }));
  const t = pdfText(providerPdf(m, PdfDoc));
  // each curve row carries its label; each calendar symptom its name in the key; each flow level its words
  for (const r of m.symptoms.rows) assert.ok(t.includes(`(${r.label})`), `the curve for ${r.label} is labelled`);
  for (const k of m.calendar.keys) assert.ok(t.includes(`(${k.label} \xb7 ${k.days} days)`), `the key names ${k.label}`);
  for (const w of ["Period day, light flow", "Period day, medium flow", "Period day, heavy flow", "Period day, flooding", "Period day, flow not logged", "Spotting", "A period started"]) assert.ok(t.includes(`(${w})`), w);
  assert.equal(new Set(m.calendar.keys.map((k) => k.k)).size, m.calendar.keys.length);
  // the fifth symptom has a curve, a label and a shape of its own, and no calendar mark
  assert.equal(m.symptoms.rows.length, 5); assert.equal(m.symptoms.rows[4].mark, null);
  assert.deepEqual(m.symptoms.rows.map((r) => r.shape), [0, 1, 2, 3, 4]); assert.equal(m.calendar.keys.length, MARKS);
  // the file's colours come from the data-viz families and the file ramps, never from a UI palette
  const src = read("./providerReport.js");
  assert.equal(/PALETTES|SCHEME_TOKENS|ORGS\b/.test(src), false);
  assert.match(src, /FAMILIES\.map/);
});

test("wording: no verdicts, no advice, nothing from the private day fields; every sentence is registered for clinician review", () => {
  const src = read("./providerReport.js"), ui = read("../components/ProviderReport.jsx");
  // the same check lib/dayMore.test.mjs runs on every outbound builder
  assert.equal(/dayMore/.test(src), false);
  for (const k of ["ptest", "\\.pill\\b", "\\.sex\\b", "\\.unwell\\b", "\\.tags\\b", "weight", "\\bbmi\\b"]) { assert.equal(new RegExp(k, "i").test(src), false, `the model reads ${k}`); assert.equal(new RegExp(k, "i").test(ui), false, `the card reads ${k}`); }
  for (const bad of [/fetch\(/, /XMLHttpRequest/, /sendBeacon/, /localStorage/, /sessionStorage/, /indexedDB/i]) { assert.equal(bad.test(src), false, `found ${bad}`); assert.equal(bad.test(ui), false, `found ${bad} in the card`); }
  // the day-details promise stays as written, and the card repeats it
  assert.match(MORE_COPY.privacy, /never part of weekly counts, a partner message, Solia's AI or the doctor summary/);
  assert.equal(REPORT_COPY.never, "Never in this report: sex, pregnancy tests, the pill check, your own tags and feeling unwell.");
  const { days } = log([24, 28, 45, 28, 28], ["flood", "heavy", "med"], { each: () => ({ sym: { crm: 3, hf: 2 }, scales: { pain: 9 } }) });
  const m = reportModel(base({ days, months: 0, pro: true, include: Object.fromEntries(SECTIONS.map((s) => [s.id, true])) }));
  const said = [...reportTexts(m), ...m.summary, ...m.sections.flatMap((id) => m[id].lines || []), ...Object.values(REPORT_COPY).filter((v) => typeof v === "string")].join("\n");
  for (const bad of [/\babnormal\b/i, /\bnormal\b/i, /\bshould\b/i, /\bdiagnos(ed|is of)\b/i, /\bimprov/i, /\bworse/i, /\birregular\b/i, /\bhealthy\b/i, /\bconcerning\b/i, /\bsee a doctor\b/i]) assert.equal(bad.test(said), false, `found ${bad}`);
  assert.equal(m.cycles.rows.filter((r) => r.unusual).length, 1);
  assert.equal((reportTexts(m).join("\n").match(/unusual/gi) || []).length, 1, "unusual only where the engine marks a cycle");
  const reg = read("../../docs/CLINICIAN-REVIEW.md");
  for (const [k, v] of Object.entries(REPORT_COPY)) if (typeof v === "string" && !["title", "rangeLab", "includeLab", "summaryLab", "sameAsText", "make", "makeNative", "makeSub", "ready", "downloaded", "failed"].includes(k)) assert.ok(reg.includes(v), `missing from CLINICIAN-REVIEW.md: ${k}`);
  for (const s of [PDF_LEGEND_MAP, PDF_LEGEND_CURVE, PDF_LEGEND_DOTS, PDF_LEGEND_FLOW, PDF_LEGEND_CAL, "The 3 most recent complete cycles in this time ran from 26 to 31 days.", "Open ring = a cycle she left out of predictions.", "Marked unusual by the app: longer than your others.", "Needs two complete cycles to compare.", "Outside 15 to 120 days, so it is not counted in any figure."]) assert.ok(reg.includes(s), `missing from CLINICIAN-REVIEW.md: ${s}`);
});

/* ---------- 2026-12-22: the visit report replaced the Appointment PDF and the Detailed report ---------- */
const IDS = ["crm", "hda", "slp", "mood"];
const carried = (o = {}) => {
  const { days } = log([27, 29, 31, 26, 28], ["heavy", "flood", "med", "light"], { each: (d, k) => ({ sym: { crm: k < 3 ? 3 : 0, hda: k % 5 === 0 ? 2 : 0, slp: k % 4 === 0 ? 2 : 0 }, scales: { pain: k % 7 }, ...(k === 2 ? { note: `Note ${d.date} left work early` } : {}), ...(o.each ? o.each(d, k) : {}) }) });
  const bodyLog = Object.fromEntries(days.map((d, i) => [d.date, { sleepH: 6 + (i % 4) * 0.5, ...(i % 5 === 0 ? { move: [{ id: `v${i}`, kind: "walk", min: 30 }] } : {}) }]));
  const moodLog = Object.fromEntries(days.filter((_, i) => i % 3 === 0).map((d, i) => [d.date, { mood: (i % 5) + 1 }]));
  const labs = [{ id: "a", kind: "fglu", value: 92, unit: "mg/dL", date: "2026-11-02" }, { id: "b", kind: "fglu", value: 97, unit: "mg/dL", date: "2026-08-12" }, { id: "c", kind: "hba1c", value: 5.4, unit: "%", date: "2026-11-02" }];
  const meds = [{ id: "m1", name: "Magnesium", kind: "supp", started: addDays(TODAY, -70) }];
  const visit = visitModel({ days, ins: insights(days, IDS, new Date(`${TODAY}T12:00:00`)), ids: IDS, stage: "periods", stageName: "My Cycle", today: TODAY, mealLines: o.mealLines === undefined ? ["4 meal notes on 3 days (no foods, amounts or calories)."] : o.mealLines, fertilityLines: o.fertilityLines || null, scale: 10 });
  return base({ days, bodyLog, moodLog, labs, meds, visit, name: "Maya", ai: { writeup: "E2E-AI headaches came up on 9 days.", day: "2026-12-14" }, detail: { pcosOn: true, mealsOn: true, symIds: IDS }, questions: ["Could my thyroid be checked?"], ...o.args });
};
const ALL = Object.fromEntries(SECTIONS.map((s) => [s.id, true]));

test("what the free Appointment PDF held is here, free: lab values, sleep, movement and mood, before and since counts, her name only when ticked, picked questions", () => {
  const m = reportModel(carried());
  assert.equal(m.pro, false);
  assert.deepEqual(m.sections, ["symptoms", "calendar", "cycles", "bleeding", "trends", "daily", "labs", "meds", "questions"]);
  assert.deepEqual(m.extras, [], "no extra page unless she ticks one");
  // lab values exactly as typed, newest first, never interpreted
  assert.deepEqual(m.labs.lines, ["Fasting glucose: 92 mg/dL (Nov 2), 97 mg/dL (Aug 12)", "HbA1c: 5.4% (Nov 2)"]);
  assert.equal(m.labs.note, "Values exactly as you typed them, newest first. Not interpreted; no reference ranges.");
  // sleep, movement and mood: "your" on the screen, "her" in the file
  assert.deepEqual(m.daily.rows.map((r) => r[0]), ["Sleep", "Movement", "Mood check-ins"]);
  assert.match(m.daily.rows[0][1], /rough nights? in your check-ins\.$/);
  assert.match(m.daily.file[0][1], /rough nights? in her check-ins\.$/);
  // What I'm trying: the old summary's before / since line rides on the row
  assert.match(m.meds.rows[0].line, /^Magnesium \(Supplement\), since .*\. .*before .*since /);
  assert.equal(m.meds.compared, true);
  assert.ok(m.meds.note.endsWith(REPORT_COPY.treatNote));
  // her name: off unless ticked, and never without one
  assert.equal(m.header.name, null);
  const t0 = pdfText(providerPdf(m, PdfDoc));
  assert.equal(pages(providerPdf(m, PdfDoc)), 2);
  assert.equal(/Maya/.test(t0), false);
  for (const s of ["(SLEEP, MOVEMENT AND MOOD)", "(LAB VALUES SHE TYPED)", "(Not interpreted; no reference ranges.)", "Fasting glucose: 92 mg/dL", "judgement of the treatment"]) assert.ok(t0.includes(s), s);
  const named = reportModel({ ...carried(), include: { name: true } });
  assert.equal(named.header.name, "Maya");
  assert.ok(pdfText(providerPdf(named, PdfDoc)).includes("Maya"));
  assert.equal(reportModel({ ...carried({ args: { name: "" } }), include: { name: true } }).header.name, null);
  assert.equal(sectionChoices(reportModel(carried({ args: { name: "" } }))).some((c) => c.id === "name"), false, "not offered without a saved name");
  // the scripts she picked ride in after her own questions, once each
  const picked = reportModel({ ...carried(), picked: ["If we try something, how will we know?", "Could my thyroid be checked?"] });
  assert.deepEqual(picked.questions.rows, ["Could my thyroid be checked?", "If we try something, how will we know?"]);
  // a log with only lab values or only a medicine can still make the file (the old summary's gate)
  assert.equal(reportModel(base({ labs: [{ id: "a", kind: "fglu", value: 92, unit: "mg/dL", date: "2026-11-02" }] })).enough, true);
  assert.equal(reportModel(base({})).enough, false);
});

test("extra pages: each only when ticked and only where there is something to make it from; the month-by-month pages are Pro", () => {
  const free = reportModel({ ...carried(), include: ALL });
  assert.deepEqual(free.extras, ["tables", "meals", "ai"], "everything the free file had; no Pro pages");
  assert.equal(free.include.monthly, false); assert.equal(free.include.medChecks, false); assert.equal(free.starters, null);
  assert.deepEqual(sectionChoices(free).filter((c) => c.extra).map((c) => c.label), ["Detail pages: 30-day tables and full lists", "My meal notes, as counts", "The AI write-up"]);
  const tf = pdfText(providerPdf(free, PdfDoc));
  assert.ok(pages(providerPdf(free, PdfDoc)) >= 4);
  for (const s of ["Visit report \xb7 more detail", "(TABLES: THE LAST 30 DAYS)", "(Recent cycles)", "(Symptoms, last 30 days)", "(Day score, last 30 days)", "(Every lab value)", "(MEAL NOTES, LAST 30 DAYS)", "4 meal notes on 3 days", "(SOLIA HEALTH'S AI WRITE-UP)", "Written by the AI from the counts she chose to send on Dec 14, 2026", "E2E-AI headaches"]) assert.ok(tf.includes(s), s);
  assert.equal(/MONTH BY MONTH|Patterns worth discussing/.test(tf), false);
  // every page carries the footer with the real page count
  const n = pages(providerPdf(free, PdfDoc));
  for (let i = 1; i <= n; i++) assert.ok(tf.includes(`Page ${i} of ${n} \xb7 Not a diagnosis`), `footer ${i}`);
  // nothing to make a page from: the tick is not offered and a stale tick does nothing
  const bare = reportModel({ ...carried({ mealLines: null, args: { ai: null, visit: null } }), include: ALL });
  assert.deepEqual(bare.extras, []);
  assert.deepEqual(sectionChoices(bare).filter((c) => c.extra), []);
  assert.equal(pages(providerPdf(bare, PdfDoc)), 2);
  // the AI write-up: never without her tick, and the card says so when it is in
  const d0 = reportModel(carried());
  assert.equal(/E2E-AI/.test([...reportTexts(d0), pdfText(providerPdf(d0, PdfDoc))].join("\n")), false);
  assert.ok(reportTexts(free).some((x) => /E2E-AI/.test(x)));
  // Pro: the Detailed report's pages and its starter questions
  const pro = reportModel({ ...carried({ args: { pro: true, months: 6 } }), include: ALL });
  assert.deepEqual(pro.extras, ["tables", "meals", "monthly", "ai"]);
  assert.ok(pro.starters.length >= 1); for (const q of pro.starters) assert.match(q, /\?$/);
  const tp = pdfText(providerPdf(pro, PdfDoc));
  for (const s of ["(MONTH BY MONTH)", "(Days logged)", "(Symptoms by month)", "(Sleep)", "(Patterns worth discussing)", "(PCOS)"]) assert.ok(tp.includes(s), s);
  assert.equal(tp.includes("(POTS)"), false, "POTS only while that module is on");
  // the same model gives the same bytes, and every text baseline sits inside the page
  assert.deepEqual(providerPdf(pro, PdfDoc, "#5B4FC7"), providerPdf(pro, PdfDoc, "#5B4FC7"));
  for (const paper of ["a4", "letter"]) { const H = paper === "a4" ? 841.89 : 792; for (const x of pdfText(providerPdf({ ...pro, paper }, PdfDoc)).matchAll(/ ([\d.]+) ([\d.]+) Td \(/g)) assert.ok(Number(x[2]) > 18 && Number(x[2]) < H - 30, `${paper}: text at y ${x[2]}`); }
});

test("the full lists live in the detail pages: without that tick the file stays two pages and counts what it leaves out", () => {
  const questions = Array.from({ length: 8 }, (_, i) => `Question ${i + 1}: what would the next step be?`);
  const args = carried({ args: { questions } });
  const two = reportModel({ ...args, include: { notes: true } });
  const t2 = pdfText(providerPdf(two, PdfDoc));
  assert.equal(pages(providerPdf(two, PdfDoc)), 2);
  assert.ok(t2.includes("+3 more questions not shown on this page."));
  assert.equal(t2.includes("Question 8"), false);
  assert.equal(reportTexts(two).some((x) => /Question 8/.test(x)), false);
  const full = reportModel({ ...args, include: { notes: true, tables: true } });
  const tfull = pdfText(providerPdf(full, PdfDoc));
  assert.ok(pages(providerPdf(full, PdfDoc)) > 2);
  for (const s of ["+3 more questions on a later page.", "(HER QUESTIONS, CONTINUED)", "Question 8", "(HER DAY NOTES, CONTINUED)"]) assert.ok(tfull.includes(s), s);
  assert.ok(reportTexts(full).some((x) => /Question 8/.test(x)));
});

test("the promises hold with every tick on: nothing from the private day fields, nothing from a device without device input, fertility signs only when passed", () => {
  const priv = (d, k) => ({ sex: "protected", ptest: "pos", pill: "taken", unwell: ["fever"], tags: ["E2E-TAG"], weight: 61 });
  const m = reportModel({ ...carried({ each: priv, args: { pro: true, months: 0, wear: [{ date: TODAY, temp: 36.6, hrv: 40, rhr: 60 }] } }), include: ALL });
  const out = [...reportTexts(m), pdfText(providerPdf(m, PdfDoc))].join("\n");
  for (const bad of [/E2E-TAG/, /pregnancy test/i, /\bpill\b/i, /\bfever\b/i, /protected|unprotected|intercourse|\bsex\b/i, /Temperature rise|luteal|Auto-tracked|skipped nights/i, /DEVICE READINGS|GLUCOSE/]) assert.equal(bad.test(out), false, `found ${bad}`);
  assert.equal(/Fertility signs/.test(out), false, "not Trying to conceive: no fertility lines");
  const ttc = reportModel({ ...carried({ fertilityLines: ["Positive ovulation test on 1 day: Dec 2"] }), include: { tables: true } });
  assert.ok(pdfText(providerPdf(ttc, PdfDoc)).includes("Positive ovulation test on 1 day: Dec 2"));
  // the card: the old cards are gone, and the report's own promises are unchanged
  const screen = read("../screens/ReportScreen.jsx");
  assert.equal(/pdfCard|detailCard|ClinicianPreview|summaryPdf|includeNotes: with/.test(screen), false);
  assert.equal(fs.existsSync(new URL("../components/DetailedReportCard.jsx", import.meta.url)), false);
  assert.equal(fs.existsSync(new URL("../components/ClinicianPreview.jsx", import.meta.url)), false);
  assert.equal(REPORT_COPY.deviceNote, "This chart is on this screen only. What a connected device adds to the PDF is the Device findings part, and only while that is ticked.");
  assert.equal("device" in m, false, "no device input, no Device findings part, whatever is ticked");
  assert.equal(REPORT_COPY.free, "The 1-month and 3-month report is free, always.");
});
