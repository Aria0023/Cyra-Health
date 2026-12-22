import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { deviceFindings, DEVICE, OWN, DEVICE_SOURCE, DEVICE_QUIET, DEVICE_LISTED, DEVICE_SLEEP_NOTE, DEVICE_COPY_ALL } from "./deviceFindings.js";
import { buildNightly, cycleTable } from "./signals.js";
import { reportModel, fileModel, reportTexts, providerPdf, sectionChoices, defaultInclude, REPORT_COPY } from "./providerReport.js";
import { PdfDoc } from "./pdf.js";
import { addDays } from "./engine.js";
import { filesSentence } from "./disclosures.js";

const TODAY = "2026-12-21";
const range = { from: addDays(TODAY, -89), to: TODAY };
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const pdfText = (bytes) => Buffer.from(bytes).toString("latin1");
const pages = (bytes) => (pdfText(bytes).match(/\/Type\s*\/Page(?![s])/g) || []).length;
/* n nights ending today: a steady device, with whatever `each` overrides. */
const rows = (n, each = () => ({})) => Array.from({ length: n }, (_, i) => { const k = n - 1 - i; return { date: addDays(TODAY, -k), sourceId: "oura", rhr: 58 + (i % 3), hrv: 44 + (i % 4), sleep: 78 + (i % 5), temp: ((i % 5) - 2) / 20, ...each(i, k) }; });
const texts = (p) => p.items.filter((it) => it.t !== "table").map((it) => it.text);

test("thresholds are the named constants, and only the four metrics the record holds are read", () => {
  assert.deepEqual({ ...DEVICE }, { minNights: 7, rhrHigh: 100, rhrLow: 50 });
  assert.deepEqual({ ...OWN }, { minNights: 14, sd: 2, count: 3 });
  const src = read("./deviceFindings.js");
  for (const bad of [/spo2/i, /respir/i, /glucose/i, /fetch\(/, /localStorage/, /Date\.now/]) assert.equal(bad.test(src.replace(/\/\*[\s\S]*?\*\//g, "")), false, `found ${bad}`);
});

test("no readings in the range: no part at all; a few nights: one line that says why nothing is listed", () => {
  assert.equal(deviceFindings({ nightly: buildNightly([]), range }), null);
  assert.equal(deviceFindings({ nightly: buildNightly(rows(5).map((r) => ({ ...r, date: addDays(r.date, -200) }))), range }), null);
  const thin = deviceFindings({ nightly: buildNightly(rows(5, () => ({ rhr: 120 }))), range });
  assert.equal(thin.thin, true);
  assert.deepEqual(thin.findings, []);
  assert.deepEqual(texts(thin), [DEVICE_SOURCE, "Device readings on 5 nights in this time. 7 nights are needed before anything is listed."]);
});

test("nothing over a threshold: one line says so, and the thresholds that were checked are listed", () => {
  const p = deviceFindings({ nightly: buildNightly(rows(60)), range });
  assert.equal(p.quiet, true);
  assert.deepEqual(p.findings, []);
  assert.deepEqual(texts(p), [
    DEVICE_SOURCE,
    `Device readings on 60 nights in this time. ${DEVICE_QUIET}`,
    "Checked: resting heart rate above 100 or below 50 bpm on any night; resting heart rate more than 2 standard deviations above her own average on 3 or more nights; HRV more than 2 standard deviations below her own average on 3 or more nights; the device's sleep measure (0–100) more than 2 standard deviations below her own average on 3 or more nights; night temperature more than 1.0 °C above the average of her other nights.",
    DEVICE_SLEEP_NOTE,
  ]);
});

test("a reference threshold: nights above 100 or below 50 bpm are counted, with the extreme and its day", () => {
  const hi = deviceFindings({ nightly: buildNightly(rows(40, (i) => (i === 10 || i === 30 ? { rhr: 104 + i / 10 } : {}))), range });
  assert.deepEqual(hi.findings.map((f) => [f.id, f.kind]), [["rhr-high", "threshold"]]);
  assert.equal(hi.findings[0].text, `Resting heart rate above 100 bpm on 2 of 40 nights (highest 107 bpm, Dec 12).`);
  assert.ok(texts(hi).includes(`Device readings on 40 nights in this time. ${DEVICE_LISTED}`));
  const lo = deviceFindings({ nightly: buildNightly(rows(40, (i) => (i === 39 ? { rhr: 46 } : {}))), range });
  assert.equal(lo.findings.find((f) => f.id === "rhr-low").text, "Resting heart rate below 50 bpm on 1 of 40 nights (lowest 46 bpm, Dec 21).");
  // exactly 100 and exactly 50 are not over
  assert.deepEqual(deviceFindings({ nightly: buildNightly(rows(40, (i) => (i === 3 ? { rhr: 100 } : i === 4 ? { rhr: 50 } : {}))), range }).findings.filter((f) => f.kind === "threshold"), []);
});

test("her own range: more than 2 standard deviations from her own average, on 3 or more nights, and only with 14 nights", () => {
  const each = (i) => (i % 13 === 5 ? { rhr: 82, hrv: 18, sleep: 41 } : {});
  const p = deviceFindings({ nightly: buildNightly(rows(60, each)), range });
  assert.deepEqual(p.findings.map((f) => f.id), ["rhr-own", "hrv-own", "sleep-own"]);
  assert.match(p.findings[0].text, /^Resting heart rate more than 2 standard deviations above her own average for this time \(6\d bpm\) on 5 of 60 nights \(highest 82 bpm, [A-Z][a-z]{2} \d+\)\.$/);
  assert.match(p.findings[1].text, /^HRV more than 2 standard deviations below her own average for this time \(4\d ms\) on 5 of 60 nights \(lowest 18 ms, /);
  assert.match(p.findings[2].text, /^The device's sleep measure \(0–100\) more than 2 standard deviations below her own average for this time \(7\d\) on 5 of 60 nights \(lowest 41, /);
  // two nights are not three
  assert.deepEqual(deviceFindings({ nightly: buildNightly(rows(60, (i) => (i === 5 || i === 40 ? { rhr: 82 } : {}))), range }).findings, []);
  // under 14 nights: the own-average checks wait, and the part says which
  const few = deviceFindings({ nightly: buildNightly(rows(10)), range });
  assert.ok(texts(few).some((t) => t === "Not checked yet: Resting heart rate (10 nights; the own-average check needs 14); HRV (10 nights; the own-average check needs 14); The device's sleep measure (0–100) (10 nights; the own-average check needs 14)."));
});

test("night temperature: nights the fever-like rule leaves out are counted; a skipped night is in nothing, and its reason is never printed", () => {
  const data = rows(40, (i) => (i === 20 ? { temp: 1.6 } : i === 21 ? { rhr: 130 } : {}));
  const p = deviceFindings({ nightly: buildNightly(data), range });
  assert.equal(p.findings.find((f) => f.id === "temp-high").text, "Night temperature more than 1.0 °C above the average of her other nights on 1 of 40 nights (highest +1.6 °C from the device's baseline, Dec 2). Those nights are left out of the temperature-rise test.");
  assert.ok(p.findings.some((f) => f.id === "rhr-high"));
  const skips = { [data[21].date]: "fever", [data[20].date]: "alcohol", "2020-01-01": "travel" };
  const s = deviceFindings({ nightly: buildNightly(data, { skips }), skips, range });
  assert.deepEqual(s.findings, []);
  assert.equal(s.nights, 38);
  assert.equal(texts(s).at(-1), "Nights she marked as not usable in this time: 2. They are left out of everything here.");
  assert.equal(/fever|alcohol|illness|travel/i.test(texts(s).join("\n")), false);
});

test("the temperature-rise cycle table comes back, for the cycles that touch the range, only when a cycle has temperature nights", () => {
  const cycles = [{ start: addDays(TODAY, -200), next: addDays(TODAY, -172) }, { start: addDays(TODAY, -62), next: addDays(TODAY, -34) }, { start: addDays(TODAY, -34), next: addDays(TODAY, -6) }, { start: addDays(TODAY, -6), next: null }];
  const data = rows(70, (i, k) => ({ temp: k >= 6 && k < 20 ? 0.35 : k >= 34 && k < 48 ? 0.35 : -0.05 }));
  const nightly = buildNightly(data);
  const days = [{ date: addDays(TODAY, -34), period: true, flow: "med" }, { date: addDays(TODAY, -33), period: true, flow: "light" }];
  const table = cycleTable(cycles, nightly.temp, days);
  const p = deviceFindings({ nightly, table, range, today: TODAY });
  assert.deepEqual(p.cycles.head, ["Cycle start", "Length", "Bleeding days", "Temperature rise", "Luteal length"]);
  assert.deepEqual(p.cycles.rows.map((r) => r[0]), ["Dec 15", "Nov 17", "Oct 20"], "newest first; the cycle that ended before the range is not listed");
  assert.deepEqual(p.cycles.rows[0].slice(1, 3), ["day 7 so far", "0"]);
  assert.deepEqual(p.cycles.rows[1], ["Nov 17", "28 d", "2", "seen, day 16", "13 d"]);
  assert.ok(texts(p).some((t) => /^Temperature rise: three nights in a row at least 0\.2 °C above the six before/.test(t)));
  // no cycles in this stage, or no temperature nights: no table
  assert.equal(deviceFindings({ nightly, table, range, cyclesOn: false }).cycles, null);
  assert.equal(deviceFindings({ nightly: buildNightly(data.map((r) => ({ ...r, temp: null }))), table: cycleTable(cycles, [], days), range }).cycles, null);
});

/* ---------- in the visit report ---------- */
const logDays = () => { const out = []; for (let k = 120; k >= 0; k--) { const cd = (120 - k) % 28; out.push({ date: addDays(TODAY, -k), period: cd < 4, flow: cd < 4 ? "med" : null, sym: { crm: cd < 3 ? 2 : 0 } }); } return out.map((d) => (d.period ? d : { date: d.date, sym: d.sym })); };
const args = (o = {}) => ({ today: TODAY, months: 3, pro: false, stage: "periods", stageName: "My Cycle", days: logDays(), ...o });
const dev = (data, skips = {}) => ({ nightly: buildNightly(data, { skips }), table: [], skips });

test("visit report: Device findings is offered only with device readings in the range, starts on, and is free", () => {
  assert.equal(defaultInclude().device, true);
  const none = reportModel(args());
  assert.equal(none.avail.device, false);
  assert.equal(sectionChoices(none).some((s) => s.id === "device"), false);
  assert.equal(none.sections.includes("device"), false);
  const m = reportModel(args({ device: dev(rows(40, (i) => (i === 7 ? { rhr: 111 } : {}))) }));
  assert.equal(m.pro, false);
  assert.deepEqual(sectionChoices(m).find((s) => s.id === "device"), { id: "device", label: "Device findings", on: true, sensitive: false, extra: false, pro: false });
  assert.deepEqual(m.sections.slice(m.sections.indexOf("trends"), m.sections.indexOf("trends") + 2), ["trends", "device"]);
  assert.equal(m.device.findings.length, 1);
});

test("visit report: with the tick on the findings print after page 2 and page 1 points to them; with it off, no device reading is in the file", () => {
  const device = dev(rows(40, (i) => (i === 7 ? { rhr: 111 } : {})));
  const wear = rows(40).map(({ date, rhr, temp }) => ({ date, rhr, temp }));
  const on = reportModel(args({ device, wear }));
  const bytes = providerPdf(on, PdfDoc), t = pdfText(bytes);
  assert.equal(pages(bytes), 3);
  for (const s of ["(DEVICE FINDINGS)", "Resting heart rate above 100 bpm on 1 of 40 nights \\(highest 111 bpm, Nov 19\\).", "(Device findings, from a connected consumer device: 1 listed, page 3.)", "It is not a medical device"]) assert.ok(t.includes(s), s);
  assert.ok(reportTexts(on).includes("Resting heart rate above 100 bpm on 1 of 40 nights (highest 111 bpm, Nov 19)."));
  // what the card shows is what prints: the screen part and the file part are the same object
  assert.equal(fileModel(on).device, on.device);
  // the device trend charts stay on the screen either way
  assert.equal(fileModel(on).trends.topics.some((x) => x.device), false);
  const off = reportModel(args({ device, wear, include: { device: false } }));
  assert.equal("device" in off, false);
  const offBytes = providerPdf(off, PdfDoc), ot = pdfText(offBytes);
  assert.equal(pages(offBytes), 2);
  for (const bad of [/DEVICE FINDINGS/, /Device findings/, /Resting heart rate/i, /bpm/, /HRV/, /Night temperature/, /Temperature rise/, /not usable/]) { assert.equal(bad.test(ot), false, `found ${bad} in the file`); assert.equal(bad.test(reportTexts(off).join("\n")), false, `found ${bad} in the texts`); }
  // nothing notable: the page still says the readings were there and none crossed a threshold
  const quiet = reportModel(args({ device: dev(rows(40)) }));
  const qt = pdfText(providerPdf(quiet, PdfDoc));
  assert.ok(qt.includes("(Device findings, from a connected consumer device: none over the stated thresholds, page 3.)"));
  assert.ok(qt.includes("Device readings on 40 nights in this time. None crossed the thresholds listed below."));
});

test("wording: counts against stated thresholds only, no condition named, and every sentence registered; the privacy sentences say what the build does", () => {
  const each = (i) => (i % 13 === 5 ? { rhr: 112, hrv: 18, sleep: 41 } : i === 2 ? { temp: 1.7 } : i === 3 ? { rhr: 44 } : {});
  const p = deviceFindings({ nightly: buildNightly(rows(60, each)), range });
  const said = [...texts(p), ...DEVICE_COPY_ALL, REPORT_COPY.deviceTick, REPORT_COPY.deviceOwn, REPORT_COPY.deviceNote, REPORT_COPY.selfReportedDevice, REPORT_COPY.selfReportedBoth].join("\n");
  for (const bad of [/tachycardi/i, /bradycardi/i, /\babnormal\b/i, /\bnormal\b/i, /\bfever\b/i, /\bshould\b/i, /\bhealthy\b/i, /\bconcerning\b/i, /\birregular\b/i, /\bdiagnos(ed|is of)\b/i, /\bOura\b/, /\bFitbit\b/, /\bGarmin\b/]) assert.equal(bad.test(said), false, `found ${bad}`);
  const reg = read("../../docs/CLINICIAN-REVIEW.md");
  for (const s of [...DEVICE_COPY_ALL, REPORT_COPY.deviceTick, REPORT_COPY.deviceOwn, REPORT_COPY.deviceNote, REPORT_COPY.selfReportedDevice, REPORT_COPY.selfReportedBoth, "Resting heart rate above 100 bpm on", "Resting heart rate below 50 bpm on", "more than 2 standard deviations", "Night temperature more than 1.0 °C above the average of her other nights", "Nights she marked as not usable in this time:", "Kusumoto", "American Heart Association"]) assert.ok(reg.includes(s), `missing from CLINICIAN-REVIEW.md: ${s}`);
  assert.equal(REPORT_COPY.deviceTick, "Adds what crossed a stated threshold in your connected device's readings, the temperature-rise cycle table and your skipped nights, as shown above. Switch it off and no device reading is in the PDF.");
  assert.equal(REPORT_COPY.never, "Never in this report: sex, pregnancy tests, the pill check, your own tags and feeling unwell.");
  assert.equal(filesSentence({ wearables: true }), "Files you make yourself, like your visit report or a POTS report or spreadsheet, go only where you save or send them. They aren't locked with a passphrase. Your visit report includes findings from a connected watch, ring or health app only while Device findings is ticked on it; no other file you make includes those readings.");
  // the old sentence is gone from everything that ships
  for (const f of ["./providerReport.js", "./disclosures.js", "../components/ProviderReport.jsx", "../App.jsx"]) assert.equal(/never put in a file|never include readings Solia Health gets/.test(read(f)), false, f);
});
