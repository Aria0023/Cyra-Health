/* lib/dayMore.js: the "More about today" fields (pregnancy test, pill check, sex, feeling unwell, her tags), the
   wider birth-control list and appointment kinds. Run: node --test src/lib/dayMore.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  PREG_TEST, SEX, PILL, UNWELL, APPT_KINDS, APPT_KIND_IDS, apptKindLabel, TAG_MAX, TAGS_PER_DAY, TAG_SUGGEST,
  cleanTag, cleanTags, tagsUsed, cleanMore, moreProblems, MORE_FORM_EMPTY, moreFormFrom, moreFormKey, moreTouched,
  moreEntryFields, toggleUnwell, toggleTag, CONTRA_METHODS, CONTRA_LEGACY, contraOptions, pillShown, moreShown,
  moreParts, moreLine, MORE_COPY, MORE_BANNED,
} from "./dayMore.js";
import { CONTRA } from "./onboarding.js";
import { RULES, upsertDay } from "./record.js";
import { logRows } from "./bodylog.js";
import { XSYM, SYM, PSYM, GSYM, ALL_SYM, SYM_FAMILY, SCORE_SCALE } from "./constants.js";
import { borrowable, trackedIds, chipLayout, addSym, EXTRA_IDS } from "./daylog.js";

const read = (rel) => fs.readFileSync(new URL(rel, import.meta.url), "utf8");
const day = (extra) => ({ date: "2026-12-01", sym: {}, ...extra });

test("option lists: ids are fixed (stored on entries), 'none' is never a stored pregnancy-test value", () => {
  assert.deepEqual(PREG_TEST.map(([id]) => id), ["none", "neg", "pos"]);
  assert.deepEqual(SEX.map(([id]) => id), ["protected", "unprotected", "withdrawal"]);
  assert.deepEqual(PILL.map(([id]) => id), ["taken", "late", "missed"]);
  assert.deepEqual(UNWELL.map(([id]) => id), ["cold", "fever", "uti", "stomach", "injury", "other"]);
  assert.deepEqual(APPT_KIND_IDS, ["obgyn", "screening", "sti", "gp", "other"]);
  assert.equal(apptKindLabel("sti"), "STI check"); assert.equal(apptKindLabel("x"), ""); assert.equal(apptKindLabel(undefined), "");
  assert.equal(cleanMore({ ptest: "none" }).ptest, null);
  assert.equal(APPT_KINDS.length, 5);
});

test("cleanMore / moreEntryFields: only valid values are kept, and only set keys are written", () => {
  assert.deepEqual(cleanMore(null), { ptest: null, sex: null, pill: null, unwell: [], tags: [] });
  assert.deepEqual(cleanMore({ ptest: "maybe", sex: 1, pill: "Taken", unwell: "cold", tags: "x" }), { ptest: null, sex: null, pill: null, unwell: [], tags: [] });
  assert.deepEqual(moreEntryFields(MORE_FORM_EMPTY), {});
  assert.deepEqual(moreEntryFields({ ptest: "pos", sex: "withdrawal", pill: "late", unwell: ["uti", "cold", "nope", "cold"], tags: [" Travel ", "travel", "night  shift"] }),
    { ptest: "pos", sex: "withdrawal", pill: "late", unwell: ["cold", "uti"], tags: ["Travel", "night shift"] });
  assert.deepEqual(moreFormFrom(day({ pill: "missed" })), { ptest: null, sex: null, pill: "missed", unwell: [], tags: [] });
  assert.equal(moreTouched(MORE_FORM_EMPTY), false); assert.equal(moreTouched({ tags: ["a"] }), true); assert.equal(moreTouched({ unwell: ["fever"] }), true);
  assert.equal(JSON.stringify(moreFormKey({ unwell: ["uti", "cold"] })), JSON.stringify(moreFormKey({ unwell: ["cold", "uti"] })));
  assert.notEqual(JSON.stringify(moreFormKey({ sex: "protected" })), JSON.stringify(moreFormKey({})));
});

test("tags: cleaned, length-limited, distinct ignoring case, six a day; her list is read from her own days", () => {
  assert.equal(cleanTag("  a \n b  "), "a b"); assert.equal(cleanTag(7), ""); assert.equal(cleanTag("x".repeat(40)).length, TAG_MAX);
  assert.equal(cleanTag("x".repeat(TAG_MAX - 1) + "😀").length, TAG_MAX - 1, "never half an emoji");
  assert.equal(cleanTags(["a", "b", "c", "d", "e", "f", "g"]).length, TAGS_PER_DAY);
  assert.deepEqual(toggleTag(["a"], "A"), { tags: [], full: false });
  assert.deepEqual(toggleTag(["a"], " b "), { tags: ["a", "b"], full: false });
  assert.deepEqual(toggleTag(["a", "b", "c", "d", "e", "f"], "g"), { tags: ["a", "b", "c", "d", "e", "f"], full: true });
  assert.deepEqual(toggleTag(["a"], "   "), { tags: ["a"], full: false });
  assert.deepEqual(toggleUnwell(["uti"], "cold"), ["cold", "uti"]); assert.deepEqual(toggleUnwell(["uti"], "uti"), []); assert.deepEqual(toggleUnwell(["uti"], "zz"), ["uti"]);
  const days = [day({ date: "2026-11-01", tags: ["old", "Travel"] }), day({ date: "2026-12-02", tags: ["travel", "shift"] }), day({ date: "2026-11-20" })];
  assert.deepEqual(tagsUsed(days), ["travel", "shift", "old"]);
  assert.deepEqual(tagsUsed(null), []);
  const many = Array.from({ length: 20 }, (_, i) => day({ date: `2026-10-${String(i + 1).padStart(2, "0")}`, tags: [`t${i}`] }));
  assert.equal(tagsUsed(many).length, TAG_SUGGEST); assert.equal(tagsUsed(many)[0], "t19");
});

test("record: the fields validate when written by the save, are reported when malformed, and travel in backups", () => {
  const good = day({ ptest: "neg", pill: "taken", sex: "protected", unwell: ["cold", "fever"], tags: ["travel"] });
  assert.deepEqual(RULES.days([good], "days"), []);
  assert.deepEqual(RULES.days([day({})], "days"), [], "all five are optional");
  for (const bad of [{ ptest: "none" }, { ptest: null }, { pill: "yes" }, { sex: "none" }, { unwell: [] }, { unwell: ["uti", "cold"] }, { unwell: ["flu"] }, { unwell: "cold" }, { tags: [] }, { tags: ["a", "A"] }, { tags: [" a"] }, { tags: ["x".repeat(25)] }, { tags: [1] }]) {
    assert.equal(RULES.days([day(bad)], "days").length, 1, JSON.stringify(bad));
    assert.equal(moreProblems(day(bad), "d").length, 1, JSON.stringify(bad));
  }
  const days = upsertDay([], { ...good, ...moreEntryFields(good) });
  assert.deepEqual(days[0].tags, ["travel"]);
  assert.deepEqual(RULES.appts([{ id: 1, date: "2026-12-30", who: "", note: "", kind: "screening" }, { id: 2, date: "2026-12-31", who: "Dr A", note: "" }], "appts"), []);
  assert.equal(RULES.appts([{ id: 1, date: "2026-12-30", who: "", note: "", kind: "dentist" }], "appts").length, 1);
});

test("Logs row and day line: shown only when the day holds one of them, never in pregnancy; plain words", () => {
  assert.deepEqual(moreParts(day({})), []); assert.equal(moreLine(day({})), "");
  const e = day({ ptest: "pos", pill: "late", sex: "unprotected", unwell: ["uti"], tags: ["travel"] });
  assert.deepEqual(moreParts(e), ["positive pregnancy test", "pill taken late", "unprotected sex", "unwell: uti", "travel"]);
  assert.ok(moreLine(e).startsWith("Positive pregnancy test")); assert.ok(moreLine(e).length <= 60);
  assert.equal(logRows({ entry: day({}) }).some((r) => r.id === "more"), false);
  const row = logRows({ entry: day({ sex: "protected" }) }).find((r) => r.id === "more");
  assert.deepEqual([row.label, row.value, row.logged], ["More", "Protected sex", true]);
  assert.equal(logRows({ preg: true, entry: day({ sex: "protected" }) }).some((r) => r.id === "more"), false);
  const ids = logRows({ entry: day({ sex: "protected", note: "n" }) }).map((r) => r.id);
  assert.ok(ids.indexOf("more") < ids.indexOf("note"));
});

test("birth control: the wider list, older answers kept as stored and still selectable, the pill check follows the profile", () => {
  assert.deepEqual(CONTRA, [...CONTRA_METHODS], "onboarding.js CONTRA is the same list");
  for (const m of ["Hormonal IUD", "Copper IUD", "Implant", "Shot", "Patch", "Ring"]) assert.ok(CONTRA_METHODS.includes(m), m);
  assert.deepEqual(CONTRA_LEGACY, ["IUD", "Implant/shot"]);
  for (const old of CONTRA_LEGACY) { assert.equal(contraOptions(old)[0], old); assert.equal(contraOptions(old).length, CONTRA_METHODS.length + 1); assert.ok(!CONTRA_METHODS.includes(old)); }
  assert.deepEqual(contraOptions("Pill"), [...CONTRA_METHODS]); assert.deepEqual(contraOptions(null), [...CONTRA_METHODS]);
  assert.equal(pillShown("Pill", MORE_FORM_EMPTY), true);
  assert.equal(pillShown("Ring", MORE_FORM_EMPTY), false); assert.equal(pillShown(null, null), false);
  assert.equal(pillShown("Ring", { pill: "missed" }), true, "a day that already holds an answer keeps the row");
  assert.equal(moreShown("periods"), true); assert.equal(moreShown("peri"), true); assert.equal(moreShown("preg"), false); assert.equal(moreShown(null), false);
});

test("extra symptoms: in no default list and no score scale; addable in the cycle and perimenopause stages only", () => {
  assert.deepEqual(Object.keys(XSYM), ["ovp", "urg", "brn", "lmp"]); assert.deepEqual([...EXTRA_IDS], Object.keys(XSYM));
  for (const id of EXTRA_IDS) { assert.ok(!(id in SYM) && !(id in PSYM) && !(id in GSYM), id); assert.equal(ALL_SYM[id], XSYM[id]); assert.ok(SYM_FAMILY[id], `${id} has a family`); }
  assert.deepEqual(SCORE_SCALE, { peri: 12, periods: 10, preg: 8 });
  for (const st of ["periods", "peri"]) {
    assert.deepEqual(chipLayout(st, {}).first, Object.keys(st === "periods" ? PSYM : SYM), "nobody's default chips change");
    assert.deepEqual(chipLayout(st, {}).more, []);
    for (const id of EXTRA_IDS) assert.ok(borrowable(st).includes(id));
    const prefs = addSym({}, st, "ovp");
    assert.ok(trackedIds(st, prefs).includes("ovp")); assert.equal(chipLayout(st, prefs).first.slice(-1)[0], "ovp");
  }
  assert.deepEqual(borrowable("preg"), []);
});

test("copy: nothing diagnoses, promises or doses; the clinical sentences are registered for review", () => {
  for (const [k, s] of Object.entries(MORE_COPY)) assert.equal(MORE_BANNED.test(s), false, k);
  assert.match(MORE_COPY.pillMissed, /leaflet/); assert.match(MORE_COPY.pillMissed, /pharmacist or clinician/);
  assert.match(MORE_COPY.sexNote, /not contraception/);
  assert.match(MORE_COPY.ptestPos, /Change stage/);
  const review = read("../../docs/CLINICIAN-REVIEW.md");
  for (const k of ["ptestPos", "ptestNeg", "pillMissed", "sexNote", "unwellNote", "brn", "lmp"]) assert.ok(review.includes(MORE_COPY[k]), `${k} is in docs/CLINICIAN-REVIEW.md`);
});

test("private by design: no network or storage here, and no outbound builder reads these fields", () => {
  const src = read("./dayMore.js");
  for (const bad of [/fetch\(/, /XMLHttpRequest/, /sendBeacon/, /localStorage/, /sessionStorage/, /indexedDB/i, /^import /m]) assert.equal(bad.test(src), false, `found ${bad}`);
  // The partner message, the AI summary and chat, weekly counts and the doctor summaries name every field they read.
  for (const f of ["partner.js", "aiSummary.js", "aiClient.js", "pulse.js", "clinicianSummary.js", "detailedReport.js", "visitReport.js", "providerReport.js"]) {
    const code = read(`./${f}`);
    assert.equal(/dayMore/.test(code), false, `${f} imports dayMore`);
    // (.tags is not checked: the Mind check-in has its own feeling tags, a different field on a different log.)
    for (const k of ["ptest", "\\.pill\\b", "\\.sex\\b", "\\.unwell\\b"]) assert.equal(new RegExp(k).test(code), false, `${f} reads ${k}`);
  }
  // Today's save hands contribute() exactly { sym, sleepQ, flow }.
  assert.match(read("../screens/TodayScreen.jsx"), /contribute\(\{ sym: quickCard \? \{\} : flagged, sleepQ: sleepQ \|\| "fair", flow \}, target\)/);
});
