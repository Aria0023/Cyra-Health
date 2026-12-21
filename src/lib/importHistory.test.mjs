/* Bring your history (lib/importHistory.js, docs/plans/import-history.md).
   EVERY FIXTURE IN THIS FILE IS SYNTHETIC: built by hand from the formats the plan documents (open-source readers of
   Clue and Flo exports), with made-up dates. None is, or was derived from, a real person's export. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseImport, planImport, applyImport, undoImport, entryOf, dayOf, IMPORT_LIMITS, CSV_TEMPLATE, IMPORT_SRC } from "./importHistory.js";
import { insights, predict, dayScore, isImported, isPeriodDay, addDays, cycleStarts } from "./engine.js";
import { affectingModel } from "./affecting.js";
import { periodSummary } from "./insights.js";
import { validateRecord } from "./record.js";
import { buildSummary } from "./aiSummary.js";

const TODAY = "2026-12-21";
const parse = (v) => parseImport(typeof v === "string" ? v : JSON.stringify(v), { todayIso: TODAY });
const dates = (r) => r.days.map((d) => d.date);

/* ---------- synthetic fixtures ---------- */
// Clue, current export (measurements.json): an array of { type, id, date, value }.
const CLUE = [
  { type: "period", id: "a1", date: "2026-09-01", value: { option: "medium" } },
  { type: "period", id: "a2", date: "2026-09-02", value: { option: "heavy" } },
  { type: "period", id: "a3", date: "2026-09-03", value: { option: "very_heavy" } },
  { type: "period", id: "a4", date: "2026-09-04", value: { option: "light" } },
  { type: "spotting", id: "a5", date: "2026-09-05", value: { option: "red" } },
  { type: "period", id: "b1", date: "2026-09-29", value: [{ option: "medium" }] }, // one reader takes value as a list
  { type: "period", id: "b2", date: "2026-09-30", value: { option: "some_new_level" } },
  { type: "pain", id: "c1", date: "2026-09-01", value: [{ option: "period_cramps" }, { option: "headache" }] },
  { type: "pain", id: "c2", date: "2026-09-02", value: [{ option: "period_cramps" }] },
  { type: "feelings", id: "c3", date: "2026-09-02", value: [{ option: "sad" }] },
  { type: "notes", id: "c4", date: "2026-09-02", value: { text: "SECRET free text that must never come in" } },
  { type: "bbt", id: "c5", date: "2026-09-10", value: { celsius: 36.5, excluded: false } },
  { type: "period", id: "d1", date: "2027-01-05", value: { option: "light" } }, // after today
  { type: "period", id: "d2", date: "1985-01-05", value: { option: "light" } }, // before 1990
  { type: "period", id: "d3", date: "2026-02-30", value: { option: "light" } }, // not a day
  { type: "period", id: "d4", date: "2026-09-01", value: { option: "light" } }, // the same day twice: the first stays
];
// Clue, older Android backup (.cluedata): { data: [{ day, period, … }] }.
const CLUE_OLD = { data: [
  { day: "2019-03-04T00:00:00Z", period: "heavy", pain: ["cramps"] },
  { day: "2019-03-05T00:00:00Z", period: "medium" },
  { day: "2019-03-06T00:00:00Z", period: "light", mood: ["happy"] },
  { day: "2019-03-07T00:00:00Z", period: "spotting" },
  { day: "2019-03-20T00:00:00Z", pain: ["headache"] },
  { day: "2019-04-01T00:00:00Z", period: "something_else" },
], settings: { period_length: 4 } };
// Flo (the JSON its support sends): operationalData.cycles[] with period start and end dates.
const FLO = { operationalData: {
  cycles: [
    { id: "c1", period_start_date: "2026-08-03 00:00:00.0", period_end_date: "2026-08-07 00:00:00.0", period_intensity: "{\"0\": 2, \"1\": 3}", pregnant: false },
    { id: "c2", period_start_date: "2026-08-31", period_end_date: "2026-09-03" },
    { id: "c3", period_start_date: "2026-09-28", period_end_date: null },
    { id: "long", period_start_date: "2026-10-26", period_end_date: "2026-12-10" },
    { id: "back", period_start_date: "2026-11-20", period_end_date: "2026-11-10" },
    { id: "bad", period_start_date: null },
    { id: "edge", period_start_date: "2026-12-20", period_end_date: "2026-12-24" }, // runs past today
  ],
  notes: [{ text: "SECRET", date: "2026-08-03" }],
  point_events_manual_v2: [{ category: "Symptom", subcategory: "DrawingPain", date: "2026-08-03" }],
} };

/* ---------- dates ---------- */
test("dayOf: the day as written, real calendar days only, never shifted through a time zone", () => {
  assert.equal(dayOf("2021-03-04"), "2021-03-04");
  assert.equal(dayOf("2021-03-04T23:30:00Z"), "2021-03-04");
  assert.equal(dayOf("2021-03-04T00:00:00-11:00"), "2021-03-04");
  assert.equal(dayOf("2021-03-04 00:00:00.0"), "2021-03-04");
  assert.equal(dayOf("2021/03/04"), "2021-03-04");
  assert.equal(dayOf(" 2021.03.04 "), "2021-03-04");
  for (const bad of ["2021-02-30", "2021-13-01", "04/03/2021", "3 March 2021", "2021-03-041", "20210304", "", null, undefined, 20210304, {}, []]) assert.equal(dayOf(bad), null, String(bad));
});

/* ---------- Clue ---------- */
test("Clue export (synthetic): period days with their flow, spotting, and everything else counted and left out", () => {
  const r = parse(CLUE);
  assert.equal(r.ok, true);
  assert.equal(r.source, "clue");
  assert.deepEqual(r.days, [
    { date: "2026-09-01", period: true, flow: "med" },
    { date: "2026-09-02", period: true, flow: "heavy" },
    { date: "2026-09-03", period: true, flow: "heavy" }, // very_heavy comes in as heavy, never as Flooding
    { date: "2026-09-04", period: true, flow: "light" },
    { date: "2026-09-05", period: false, flow: "spot" },
    { date: "2026-09-29", period: true, flow: "med" },
    { date: "2026-09-30", period: true, flow: null },
  ]);
  assert.equal(r.adjusted, 1);
  assert.equal(r.noLevel, 1);
  assert.equal(r.flowRead, true);
  assert.deepEqual({ ...r.skipped, kinds: null }, { badDate: 1, future: 1, tooOld: 1, duplicate: 1, other: 5, kinds: null, longPeriod: 0, notBleeding: 0 });
  assert.deepEqual(r.skipped.kinds, ["pain", "bbt", "feelings", "notes"]);
  assert.ok(!JSON.stringify(r).includes("SECRET"), "no free text from the file is kept");
  assert.ok(!JSON.stringify(r).includes("cramps"), "no symptom is brought in");
});
test("Clue: a period day beats spotting on the same date, whichever comes first", () => {
  const a = parse([{ type: "spotting", date: "2026-05-01" }, { type: "period", date: "2026-05-01", value: { option: "light" } }]);
  const b = parse([{ type: "period", date: "2026-05-01", value: { option: "light" } }, { type: "spotting", date: "2026-05-01" }]);
  assert.deepEqual(a.days, [{ date: "2026-05-01", period: true, flow: "light" }]);
  assert.deepEqual(b.days, a.days);
});
test("Clue: a file with entries but no period days is recognised and says so", () => {
  assert.deepEqual(parse([{ type: "pain", date: "2026-05-01", value: [{ option: "headache" }] }]), { ok: false, reason: "none", source: "clue" });
});
test("older Clue backup (synthetic): day and period as plain strings; an unknown value is never guessed", () => {
  const r = parse(CLUE_OLD);
  assert.equal(r.source, "clue-old");
  assert.deepEqual(r.days, [
    { date: "2019-03-04", period: true, flow: "heavy" },
    { date: "2019-03-05", period: true, flow: "med" },
    { date: "2019-03-06", period: true, flow: "light" },
    { date: "2019-03-07", period: false, flow: "spot" },
  ]);
  assert.equal(r.skipped.notBleeding, 1);
  assert.equal(r.skipped.other, 3);
  assert.deepEqual(r.skipped.kinds, ["pain", "mood"]);
});

/* ---------- Flo ---------- */
test("Flo export (synthetic): every day from a period's start to its end; no flow level, symptoms or notes", () => {
  const r = parse(FLO);
  assert.equal(r.source, "flo");
  assert.deepEqual(dates(r), ["2026-08-03", "2026-08-04", "2026-08-05", "2026-08-06", "2026-08-07", "2026-08-31", "2026-09-01", "2026-09-02", "2026-09-03", "2026-09-28", "2026-12-20", "2026-12-21"]);
  assert.ok(r.days.every((d) => d.period === true && d.flow === null));
  assert.equal(r.flowRead, false);
  assert.equal(r.skipped.longPeriod, 1);
  assert.equal(r.skipped.badDate, 2); // no start, and an end before its start
  assert.equal(r.skipped.future, 3); // Dec 22–24
  assert.ok(!JSON.stringify(r).includes("SECRET"));
});
test("Flo: an object without operationalData.cycles is not taken for a Flo file", () => {
  assert.equal(parse({ operationalData: { cycles: "x" } }).reason, "unknown");
  assert.equal(parse({ cycles: [{ period_start_date: "2026-01-01", period_end_date: "2026-01-03" }] }).reason, "unknown");
  assert.deepEqual(parse({ operationalData: { cycles: [] } }), { ok: false, reason: "none", source: "flo" });
});

/* ---------- CSV ---------- */
test("CSV: a date column and an optional flow column", () => {
  const r = parse("date,flow\n2026-10-01,medium\n2026-10-02,Heavy\n2026-10-03,light\n2026-10-04,\n2026-10-05,spotting\n2026-10-06,none\n2026-10-07,gushing\n03/10/2026,light\n");
  assert.equal(r.source, "csv");
  assert.deepEqual(r.days, [
    { date: "2026-10-01", period: true, flow: "med" },
    { date: "2026-10-02", period: true, flow: "heavy" },
    { date: "2026-10-03", period: true, flow: "light" },
    { date: "2026-10-04", period: true, flow: null },
    { date: "2026-10-05", period: false, flow: "spot" },
    { date: "2026-10-07", period: true, flow: null },
  ]);
  assert.equal(r.skipped.notBleeding, 1);
  assert.equal(r.skipped.badDate, 1);
  assert.equal(r.noLevel, 1);
});
test("CSV: semicolons or tabs, a byte order mark, Windows line ends, quotes, other columns, no header, dates only", () => {
  assert.deepEqual(dates(parse("\uFEFF\"Date\";\"Notes\";\"Flow\"\r\n\"2026-10-01\";\"SECRET\";\"light\"\r\n\"2026-10-02\";\"\";\"\"\r\n")), ["2026-10-01", "2026-10-02"]);
  assert.ok(!JSON.stringify(parse("date;notes\n2026-10-01;SECRET\n")).includes("SECRET"));
  assert.deepEqual(parse("day\tbleeding\n2026/10/01\t3\n").days, [{ date: "2026-10-01", period: true, flow: "heavy" }]);
  assert.deepEqual(parse("2026-10-01,light\n2026-10-02,medium").days, [{ date: "2026-10-01", period: true, flow: "light" }, { date: "2026-10-02", period: true, flow: "med" }]);
  assert.deepEqual(dates(parse("2026-10-01\n2026-10-02\n\n2026-10-02\n")), ["2026-10-01", "2026-10-02"]);
});
test("the CSV template the app hands out reads back cleanly", () => {
  const r = parse(CSV_TEMPLATE);
  assert.equal(r.ok, true);
  assert.equal(r.days.length, 5);
  assert.deepEqual(r.skipped, { badDate: 0, future: 0, tooOld: 0, duplicate: 0, other: 0, kinds: [], longPeriod: 0, notBleeding: 0 });
});

/* ---------- strange files ---------- */
test("a file that isn't recognised never throws and never yields days", () => {
  const cases = {
    empty: ["", "   \n ", "\uFEFF"],
    zip: ["PK\u0003\u0004\u0014\u0000rest-of-a-zip", "PK\u0005\u0006"],
    unknown: ["{not json", "[1,2,3]", "[]", "{}", "null", "[null, \"x\", {\"a\":1}]", "{\"data\":[1,2]}", "{\"data\":{\"day\":\"2020-01-01\"}}", "<html><body>hello</body></html>",
      "%PDF-1.7 binary \u0000\u0001\u0002", "name,age\nAda,36\n", "just some words", "{\"__proto__\":{\"polluted\":true},\"constructor\":1}", "[{\"type\":\"period\"}]", "{\"operationalData\":null}"],
  };
  for (const [reason, list] of Object.entries(cases)) for (const text of list) assert.deepEqual(parse(text), { ok: false, reason }, JSON.stringify(text));
  for (const v of [null, undefined, 7, {}, [], new Uint8Array(4)]) assert.deepEqual(parseImport(v, { todayIso: TODAY }), { ok: false, reason: "unknown" });
  assert.deepEqual(parseImport("date\n2026-01-01", {}), { ok: false, reason: "unknown" });
  assert.equal({}.polluted, undefined);
});
test("strange shapes inside a known format are skipped, not fatal", () => {
  const r = parse([null, 4, "x", [], { type: 7, date: "2026-01-01" }, { type: "period" }, { type: "period", date: 20260101, value: null }, { type: "period", date: "2026-03-03", value: { option: { deep: [1] } } }, { type: "x".repeat(500), date: "2026-01-01" }, { type: "<script>", date: "2026-01-01" }]);
  assert.deepEqual(r.days, [{ date: "2026-03-03", period: true, flow: null }]);
  assert.equal(r.skipped.badDate, 2);
  assert.deepEqual(r.skipped.kinds, [], "a kind name that isn't a plain word is counted but never shown");
  assert.equal(parse({ data: [null, 3, { day: "2020-01-01", period: 3 }, { day: "2020-01-02", period: "light" }] }).days.length, 1);
  assert.equal(parse({ operationalData: { cycles: [null, 5, "x", { period_start_date: "2026-01-01", period_end_date: "2026-01-02" }] } }).days.length, 2);
});
test("limits: file size, the number of days, the date range", () => {
  assert.deepEqual(parseImport("x".repeat(IMPORT_LIMITS.maxBytes + 1), { todayIso: TODAY }), { ok: false, reason: "too-big" });
  const many = ["date"]; for (let i = 0; i <= IMPORT_LIMITS.maxDays; i++) many.push(addDays("1995-01-01", i));
  assert.deepEqual(parse(many.join("\n")), { ok: false, reason: "too-big" });
  const ok = parse(many.slice(0, IMPORT_LIMITS.maxDays + 1).join("\n"));
  assert.equal(ok.days.length, IMPORT_LIMITS.maxDays);
  const edge = parse(`date\n1989-12-31\n1990-01-01\n${TODAY}\n${addDays(TODAY, 1)}`);
  assert.deepEqual(dates(edge), ["1990-01-01", TODAY]);
  assert.deepEqual([edge.skipped.tooOld, edge.skipped.future], [1, 1]);
});

/* ---------- preview, merge, undo ---------- */
const mine = () => [
  { date: "2026-09-02", sym: { crm: 3 }, period: true, flow: "flood", sleepQ: "poor", note: "mine" }, // she logged this day herself
  { date: "2026-09-29", sym: { hda: 1 }, period: false, flow: null, sleepQ: "good" },                  // a check-in with no period
  { date: "2026-12-01", sym: {}, period: false, flow: null, sleepQ: "fair" },
];
test("the preview: what was found, what would be added, what overlaps", () => {
  const p = planImport(parse(CLUE), mine());
  assert.deepEqual(p.found, { periods: 2, periodDays: 6, spotDays: 1, from: "2026-09-01", to: "2026-09-30" });
  assert.equal(p.overlap, 2);
  assert.deepEqual(p.add.map((e) => e.date), ["2026-09-01", "2026-09-03", "2026-09-04", "2026-09-05", "2026-09-30"]);
  assert.deepEqual(p.add[0], { date: "2026-09-01", sym: {}, period: true, flow: "med", src: "import" });
  assert.deepEqual(planImport({ ok: false, reason: "unknown" }, mine()), { found: { periods: 0, periodDays: 0, spotDays: 0, from: null, to: null }, add: [], overlap: 0 });
  assert.equal(planImport(parse(CLUE), null).overlap, 0);
});
test("adding: her own entries win and are never changed; nothing is mutated; the result is sorted and valid", () => {
  const before = mine(), frozen = JSON.stringify(before);
  const p = planImport(parse(CLUE), before);
  const r = applyImport(before, p.add);
  assert.equal(JSON.stringify(before), frozen, "the input log is untouched");
  assert.equal(r.added.length, 5);
  assert.equal(r.days.length, 8);
  assert.deepEqual(r.days.map((d) => d.date), [...r.days.map((d) => d.date)].sort());
  for (const m of before) assert.equal(r.days.find((d) => d.date === m.date), m, `${m.date} is the very same entry`);
  assert.deepEqual(validateRecord({ v: 1, phase: "app", days: r.days }), []);
  // a day logged between the preview and the tap still wins
  const late = [...before, { date: "2026-09-01", sym: { crm: 1 }, period: true, flow: "light", sleepQ: "good" }];
  const r2 = applyImport(late, p.add);
  assert.equal(r2.added.length, 4);
  assert.equal(r2.days.find((d) => d.date === "2026-09-01").flow, "light");
  // importing the same file again adds nothing
  const again = applyImport(r.days, planImport(parse(CLUE), r.days).add);
  assert.equal(again.added.length, 0);
  assert.equal(again.days, r.days);
  // junk in the list to add is ignored
  assert.equal(applyImport(before, [null, 3, { date: "nope" }, { date: "2026-13-40" }, { date: "2026-01-01T00:00:00Z" }]).added.length, 0);
  assert.deepEqual(applyImport(null, [{ date: "2026-01-01", period: true, flow: "bogus-but-kept-out-by-validate" }]).added.length, 1);
});
test("undo: removes exactly the days that import added; a day she changed since is kept", () => {
  const before = mine();
  const r = applyImport(before, planImport(parse(CLUE), before).add);
  const u = undoImport(r.days, r.added);
  assert.deepEqual(u.days, before);
  assert.deepEqual([u.removed, u.kept], [5, 0]);
  // she edited one of the imported days (the check-in form saves it as her own entry, without the marker)
  const edited = r.days.map((d) => (d.date === "2026-09-03" ? { date: d.date, sleepQ: "fair", period: true, scales: {}, flow: "heavy", disch: null, odor: null, bodyOdor: null, sym: { crm: 2 } } : d));
  const u2 = undoImport(edited, r.added);
  assert.deepEqual([u2.removed, u2.kept], [4, 1]);
  assert.ok(u2.days.some((d) => d.date === "2026-09-03" && d.sym.crm === 2));
  // an earlier import's days are not this import's to undo
  const first = applyImport([], planImport(parse(FLO), []).add);
  const second = applyImport(first.days, planImport(parse(CLUE), first.days).add);
  const u3 = undoImport(second.days, second.added);
  assert.deepEqual(u3.days, first.days);
  assert.deepEqual(undoImport(before, null), { days: before, removed: 0, kept: 0 });
  assert.deepEqual(undoImport(null, r.added).days, []);
});
test("the record accepts the marker and reports any other value", () => {
  assert.deepEqual(validateRecord({ v: 1, phase: "app", days: [entryOf({ date: "2026-01-01", period: true, flow: null })] }), []);
  assert.deepEqual(validateRecord({ v: 1, phase: "app", days: [{ date: "2026-01-01", sym: {}, src: "clue" }] }), ['days[0].src: expected "import" or nothing, got "clue"']);
  assert.equal(IMPORT_SRC, "import");
});

/* ---------- imported days in the rest of the app ---------- */
// Eight 28-day cycles of period days only, as an import leaves them; the last period started 10 days before today.
const importedLog = () => {
  const out = [];
  for (let c = 0; c < 8; c++) for (let k = 0; k < 4; k++) out.push(entryOf({ date: addDays(TODAY, -10 - 28 * c + k), period: true, flow: "med" }));
  return applyImport([], out).days;
};
test("imported period days feed cycles and predictions like logged ones", () => {
  const days = importedLog();
  assert.ok(days.every((d) => isImported(d) && isPeriodDay(d)));
  const ins = insights(days, ["crm", "hda"], new Date(TODAY + "T12:00:00"));
  assert.equal(ins.starts.length, 8);
  assert.deepEqual(ins.lens, [28, 28, 28, 28, 28, 28]);
  const p = predict(ins, null, { today: TODAY, stage: "periods" });
  assert.ok(p, "a prediction from imported history alone");
  assert.equal(p.avgLen, 28);
  assert.equal(p.nextIso, addDays(TODAY, 18));
  assert.equal(cycleStarts(days).length, 8);
});
test("imported days are never counted as check-ins: no day reading, no logged-day counts, no symptom patterns", () => {
  const days = importedLog();
  const ins = insights(days, ["crm", "hda"], new Date(TODAY + "T12:00:00"));
  assert.equal(ins.checkins.length, 0);
  assert.equal(ins.last30.length, 0);
  assert.equal(ins.sorted.length, 32);
  assert.equal(dayScore(days[0], ["crm"]), null);
  assert.equal(dayScore({ date: "2026-01-01", sym: {} }, ["crm"]), 0.95, "a day she logged still has a reading");
  const ps = periodSummary(days, ["crm"], { crm: "Cramps" }, TODAY, 30);
  assert.deepEqual([ps.logged, ps.score], [0, null]);
  const sum = buildSummary({ stage: "periods", stageName: "My Cycle", entries: days, todayIso: TODAY });
  assert.equal(sum.daysLogged, 0);
  assert.ok(sum.cycles.lengthsInDays.length >= 6, "cycle lengths still come from the imported starts");
});
test("What's affecting me: history from another app sets the cycles but is never a 'logged day without the symptom'", () => {
  // The last 3 cycles are her own check-ins with cramps on most days; the 5 before are imported period days.
  const imported = importedLog().filter((d) => d.date < addDays(TODAY, -10 - 28 * 2));
  const own = [];
  for (let i = 0; i <= 10 + 28 * 2; i++) {
    const iso = addDays(TODAY, -i), cd = ((10 + 28 * 2 - i) % 28) + 1;
    own.push({ date: iso, sym: { crm: 2, hda: 0 }, period: cd <= 4, flow: cd <= 4 ? "heavy" : null, sleepQ: "good" });
  }
  const model = (entries) => affectingModel({ entries, ids: ["crm", "hda"], stage: "periods", todayIso: TODAY });
  const m = model([...imported, ...own]);
  assert.deepEqual(m.items.filter((x) => x.key.startsWith("lately:") && x.key !== "lately:length").map((x) => x.key), [], "no 'more cramps lately' and no 'heavier lately' against days she never logged");
  // the same days WITHOUT the marker would have claimed a change: the marker is what prevents it
  const unmarked = imported.map((d) => ({ date: d.date, sym: d.sym, period: d.period, flow: d.flow }));
  const filler = []; // make the earlier cycles look fully logged with no symptoms
  for (let i = 10 + 28 * 2 + 1; i <= 10 + 28 * 7; i++) { const iso = addDays(TODAY, -i); if (!unmarked.some((d) => d.date === iso)) filler.push({ date: iso, sym: { crm: 0, hda: 0 }, period: false, flow: null, sleepQ: "good" }); }
  const naive = model([...unmarked, ...filler, ...own]);
  assert.ok(naive.items.some((x) => x.key === "lately:crm" || x.key === "lately:heavy"), "sanity: an unmarked history does produce the claim");
  const marked = model([...imported, ...filler.map((d) => ({ ...d, src: "import" })), ...own]);
  assert.deepEqual(marked.items.filter((x) => x.key === "lately:crm" || x.key === "lately:heavy"), []);
});

/* ---------- on the device only ---------- */
test("the reader and its screen make no request and keep nothing but the record", () => {
  for (const f of ["importHistory.js", "../components/ImportHistory.jsx"]) {
    const src = readFileSync(new URL(f, import.meta.url), "utf8");
    for (const bad of ["fetch(", "XMLHttpRequest", "sendBeacon", "WebSocket", "EventSource", "localStorage", "sessionStorage", "indexedDB", "../lib/api", "./api.js", "http://", "https://"]) assert.ok(!src.includes(bad), `${f} must not use ${bad}`);
  }
  const ui = readFileSync(new URL("../components/ImportHistory.jsx", import.meta.url), "utf8");
  assert.ok(ui.includes("new FileReader()") && ui.includes('type="file"'));
});
