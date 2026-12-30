/* The Library (spec §3.5r): topics are complete, honest and registered for review; every target is real; her stage's topics
   only; and "In your log" counts what she logged and nothing else. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LIBRARY_GROUPS, LIBRARY_COPY, LIBRARY_PLACES, PARTS, STAGES, libraryStage, grouped, tagsOf, searchTitles, targetOf, toolsFor, productsFor, lastPeriod, dayList, topicLog, logWords, fromLog } from "./library.js";
import { LIBRARY, topicOf, topicsFor } from "./library/topics.js";
import { learnOf } from "./learn.js";
import { LAB_KINDS, PCOS_DAY_IDS } from "./bodylog.js";
import { chipLayout } from "./daylog.js";
import { SHOP_ITEMS } from "./shop.js";
import { PRACTICES } from "./mind.js";
import { FLOW, GSYM, PSYM, SYM } from "./constants.js";
import { addDays, cycleStarts } from "./engine.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.resolve(here, p), "utf8");
const review = read("../../docs/CLINICIAN-REVIEW.md").split("## Library (")[1]?.split("\n## ")[0] || "";
const health = (t) => [t.summary, ...t.talk, ...t.points, ...t.helps.flatMap((h) => [h.title, h.label, h.body]), t.help.ask, ...t.seeClinician.soon, ...t.seeClinician.now];
const words = (t) => [t.title, ...health(t), t.help.link, ...t.quick.map((q) => q.label), ...t.tools.flatMap((x) => [x.tab, x.title, x.line])];

test("every topic is whole, frozen and has a unique id", () => {
  assert.equal(new Set(LIBRARY.map((t) => t.id)).size, LIBRARY.length);
  for (const t of LIBRARY) {
    assert.ok(Object.isFrozen(t) && Object.isFrozen(t.helps[0]) && Object.isFrozen(t.seeClinician.now), t.id);
    assert.ok(t.stages.length && t.stages.every((s) => STAGES.includes(s)), `${t.id}: stages`);
    assert.ok(LIBRARY_GROUPS.some((g) => g.id === t.group), `${t.id}: group`);
    assert.ok(t.module === undefined || t.module === "pcos", `${t.id}: module`);
    assert.ok(t.tools.length >= 2 && t.learn.every((id) => learnOf(id)), `${t.id}: tools and explainers`);
    assert.equal(new Set(t.sources.map((s) => s.title + s.org)).size, t.sources.length, `${t.id}: a source once`);
    const { now, own } = t.seeClinician;
    assert.ok(now.length <= 9 ? own === undefined || own < now.length : own >= 2 && own < now.length, `${t.id}: a long right-away list is split, own signs first`);
    for (const k of ["talk", "points", "helps", "tools", "sources"]) assert.ok(t[k].length >= 1, `${t.id}: ${k}`);
    assert.ok(t.seeClinician.soon.length && t.seeClinician.now.length, `${t.id}: when to see a clinician`);
    assert.equal(t.quick.length, 3, `${t.id}: three actions`);
    assert.match(t.checked, /^[A-Z][a-z]+ 20\d\d$/);
    for (const h of t.helps) assert.ok(["strong", "mixed", "comfort", "clinical"].includes(h.tone), `${t.id}: ${h.title}`);
    for (const s of t.sources) assert.ok(s.title && s.org && /(20\d\d|^no page date shown)$/.test(s.year) && !("ogl" in s) && /^https:\/\/[^?#]+$/.test(s.url), `${t.id}: source ${s.title}`);
  }
  assert.deepEqual(PARTS.map((p) => p.label), ["Talk", "Points", "What helps", "Tools", "Products"]);
});

/* Every (stage, menopause) a topic can be shown in. */
const shownIn = (t) => t.stages.flatMap((k) => (k === "peri" && !t.module && t.meno !== false ? [[k, false], [k, true]] : [[k, false]]));
const symOf = { periods: PSYM, ttc: PSYM, preg: GSYM, peri: SYM };
/* What each place is on screen: [file, marker]. The way in is App.jsx libPlaces; e2e/library-tools.spec.mjs follows them. */
const PLACE_IS = {
  flow: ["../components/BodySignals.jsx", 'id="bodypanel"'], note: ["../components/DayNote.jsx", "day-note"], "symptom-list": ["../screens/TodayScreen.jsx", 'aria-controls="sym-sheet"'],
  fertility: ["../components/FertilitySigns.jsx", "fertsigns"], "ovulation-test": ["../components/FertilitySigns.jsx", "fert-opk-lab"], "pregnancy-test": ["../components/DayMore.jsx", "ptestrow"],
  "fertility-summary": ["../components/FertilitySummary.jsx", "fertsum"], "fertile-reminder": ["../components/CycleReminders.jsx", 'id="cr-fertile"'], "period-reminder": ["../components/CycleReminders.jsx", 'id="cr-period"'],
  calendar: ["../screens/CalendarScreen.jsx", "<h1"], cycles: ["../screens/CyclesScreen.jsx", "<h1"], "home-cycle": ["../components/CycleWheel.jsx", "cw-dial"],
  sleep: ["../components/BodySheets.jsx", 'id="sleep-sheet"'], move: ["../components/BodySheets.jsx", 'id="move-sheet"'], mood: ["../screens/MindTodayScreen.jsx", "moodbtn"], connection: ["../screens/ConnectScreen.jsx", "connect.connection"],
  visits: ["../screens/HomeScreen.jsx", 'id="home-appts"'], trying: ["../screens/HomeScreen.jsx", 'id="home-meds"'], questions: ["../screens/ReportScreen.jsx", 'id="q-new"'],
  fatigue: ["./constants.js", 'label: "Fatigue"'], week: ["../components/PregWeekCard.jsx", "pwtitle"], kicks: ["../components/KickCounter.jsx", 'id="kick-sheet"'],
  "heat-sleep": ["./patterns.js", "key: `sleep:${x.id}`"], pcos: ["../components/BodySheets.jsx", 'id="pcos-sheet"'], "test-results": ["../components/BodySheets.jsx", "labkinds"],
  "cycle-length": ["./modules.js", 'id: "pcos-cycle-length"'], glucose: ["../components/GlucoseCard.jsx", 'id="body-glucose"'],
};

test("every target names something that exists, in every stage the topic is shown in", () => {
  for (const t of LIBRARY) {
    for (const [stage, meno] of shownIn(t)) {
      const at = `${t.id} in ${stage}${meno ? " (menopause)" : ""}`, tools = toolsFor(t, stage);
      assert.ok(tools.length >= 2, `${at}: two tools or more`);
      for (const x of [...t.quick, ...tools]) {
        const g = targetOf(x.target);
        assert.ok(g, `${at}: ${x.target}`);
        if (g.kind === "log" || g.kind === "patterns") {
          assert.ok(symOf[stage][g.arg], `${at}: symptom ${g.arg}`);
          const { first, more } = chipLayout(stage === "ttc" ? "periods" : stage, {});
          assert.ok([...first, ...more].includes(g.arg), `${at}: ${g.arg} is on the check-in`);
        }
        if (g.kind === "practice") assert.ok(PRACTICES.some((p) => p.id === g.arg), `${at}: practice ${g.arg}`);
        if (g.kind === "open") {
          const p = LIBRARY_PLACES[g.arg];
          assert.ok(p.stages.includes(stage) && (!meno || p.meno !== false) && (!p.module || p.module === t.module), `${at}: ${g.arg} exists there`);
        }
        if (stage === "preg") assert.ok(!["patterns", "report"].includes(g.kind) && !["cycles", "questions", "heat-sleep"].includes(g.arg), `${at}: pregnancy has no ${x.target}`);
      }
    }
    if (t.log?.sym) for (const k of t.stages) assert.equal(symOf[k][t.log.sym], t.log.name, t.id);
    if (t.log?.flow) assert.ok(t.log.flow.every((id) => FLOW.some(([v]) => v === id)), t.id);
    if (t.log?.labs) assert.ok(t.log.labs.every((id) => LAB_KINDS[id]), t.id);
    if (Array.isArray(t.log?.pcos)) assert.ok(t.log.pcos.every((id) => PCOS_DAY_IDS.includes(id)), t.id);
    if (t.stages.includes("preg")) assert.deepEqual(t.products, [], `${t.id}: no products in pregnancy topics`);
    for (const id of t.products) assert.ok(SHOP_ITEMS.some((i) => i.id === id), `${t.id}: product ${id}`);
  }
  assert.equal(topicOf("your-babys-movements").log, null, "a count must never look like reassurance");
  assert.ok(!topicOf("irregular-cycles").products.includes("quest-thyroid"));
  const slow = PRACTICES.find((p) => p.id === "slow");
  assert.equal(slow.minutes ?? slow.min, 3, "the slow breathing line says three minutes");
  for (const bad of ["", null, "https://x.test", "log:", "report:x", "open:crm", "open:", "open:toString", "open:constructor"]) assert.equal(targetOf(bad), null);
});

test("every place has one way in (App.jsx libPlaces) and is on its screen", () => {
  const block = read("../App.jsx").split("const libPlaces = {")[1].split("\n  };")[0];
  const ways = [...block.matchAll(/^ {4}"?([a-z-]+)"?: \(\) =>/gm)].map((m) => m[1]);
  assert.deepEqual([...ways].sort(), Object.keys(LIBRARY_PLACES).sort());
  assert.deepEqual(Object.keys(PLACE_IS).sort(), Object.keys(LIBRARY_PLACES).sort());
  for (const [id, [file, mark]] of Object.entries(PLACE_IS)) assert.ok(read(file).includes(mark), `${id}: ${mark} in ${file}`);
  const used = new Set(LIBRARY.flatMap((t) => [...t.quick, ...t.tools]).map((x) => targetOf(x.target)).filter((g) => g.kind === "open").map((g) => g.arg));
  assert.deepEqual(Object.keys(LIBRARY_PLACES).filter((id) => !used.has(id)), [], "no place without a topic");
});

test("plain US words: no em dash, no review or endorsement claim, no brand of the UK source", () => {
  for (const s of [...LIBRARY.flatMap(words), ...LIBRARY.flatMap((t) => t.sources.flatMap((x) => [x.title, x.org])), ...Object.values(LIBRARY_COPY).filter((v) => typeof v === "string")]) {
    assert.doesNotMatch(s, /—|medically reviewed|\bNHS\b|Open Government|public sector|\bdrafts?\b|guarantee|\d ?(mg|mcg)\b/i, s);
    // these words only where they are meant plainly: a tissue sample, and saying there is no cure
    if (/\bsample\b/i.test(s)) assert.match(s, /tissue sample/, s);
    if (/\bcure/i.test(s)) assert.match(s, /cannot be cured|no cure/, s);
  }
  for (const s of LIBRARY.flatMap(words)) assert.doesNotMatch(s, /diarrhoea|gynaec|oestrogen/i, s); // a journal keeps its own name
  for (const f of ["library.js", "library/periods.js", "library/ttc.js", "library/preg.js", "library/peri.js", "library/pcos.js", "library/topics.js"]) assert.doesNotMatch(read(f), /\/ency\/|medically reviewed|nhs\.uk/i, f);
  assert.doesNotMatch(review, /https?:\/\/\S*\/ency\//);
  assert.match(LIBRARY_COPY.foot, /does not mean it endorses Solia Health.*not medical advice/);
});

test("every topic sentence and source is registered in docs/CLINICIAN-REVIEW.md, in the Library section", () => {
  assert.ok(review.length > 500, "the Library section exists");
  assert.equal(LIBRARY.length, 26);
  assert.match(review, /### Read first/);
  for (const t of LIBRARY) {
    const part = review.split(`### library.${t.id} (`)[1]?.split("\n### ")[0];
    assert.ok(part, `CLINICIAN-REVIEW has library.${t.id}`);
    for (const s of health(t)) assert.ok(part.includes(s), `library.${t.id} registered: ${s}`);
    for (const s of t.sources) assert.ok(part.includes(s.url || s.title), `library.${t.id} source: ${s.title}`);
    assert.ok(part.includes("Awaiting clinician sign-off"), `library.${t.id}: status`);
  }
});

test("one life stage: her stage's topics only", () => {
  assert.equal(libraryStage({ stage: "periods" }), "periods");
  assert.equal(libraryStage({ stage: "periods", ttc: true }), "ttc");
  assert.equal(libraryStage({ stage: "peri" }), "peri");
  assert.equal(libraryStage({ stage: "preg", ttc: true }), "preg");
  for (const k of STAGES) for (const t of topicsFor(k)) assert.ok(t.stages.includes(k));
  const n = (k, who) => topicsFor(k, who).length;
  assert.deepEqual([n("periods"), n("ttc"), n("preg"), n("peri"), n("peri", { meno: true })], [6, 5, 5, 5, 3]);
  assert.deepEqual([n("periods", { pcos: true }), n("ttc", { pcos: true }), n("preg", { pcos: true }), n("peri", { pcos: true }), n("peri", { pcos: true, meno: true })], [11, 10, 5, 10, 3]);
  for (const k of STAGES) assert.ok(topicsFor(k).every((t) => !t.module), "PCOS topics only with the module on");
  assert.ok(topicsFor("peri", { meno: true }).every((t) => !/perimenopause/i.test(t.title)));
  assert.deepEqual(topicsFor("cramps"), []); assert.deepEqual(topicOf("cramps").stages, ["periods"]);
  for (const t of LIBRARY) assert.ok(t.stages.length === 1 || t.module === "pcos", `${t.id}: one stage`);
  for (const k of STAGES) { const g = grouped(topicsFor(k)).length; assert.ok(g >= 2 && g <= 4, `${k}: ${g} groups`); }
  for (const g of LIBRARY_GROUPS) assert.ok(LIBRARY.some((t) => t.group === g.id), `${g.id}: a group with topics`);
  assert.deepEqual(grouped([]), []);
  assert.equal(grouped(topicsFor("periods"))[0].title, "Around your period");
  assert.equal(topicOf("nope"), null);
});

test("products: only what the Shop tags for her stage and modules", () => {
  const ids = (id, k, who) => productsFor(topicOf(id), SHOP_ITEMS, k, who).map((i) => i.id);
  assert.deepEqual(ids("cramps", "periods"), ["heat-wrap", "period-underwear"]);
  assert.deepEqual(ids("changing-periods-in-perimenopause", "peri"), []);
  assert.deepEqual(ids("pcos-long-gaps", "periods", { pcos: true }), []);
  assert.deepEqual(ids("pcos-long-gaps", "ttc", { pcos: true }), ["pregnancy-test"]);
  assert.deepEqual(ids("pcos-blood-sugar", "periods", { pcos: true }), ["labcorp-a1c"]);
  assert.deepEqual(ids("pcos-blood-sugar", "periods"), []);
});

test("the Glucose card is offered only while it has readings", () => {
  const has = (readings) => toolsFor(topicOf("pcos-blood-sugar"), "periods", { readings }).some((t) => t.target === "open:glucose");
  assert.equal(has(false), false); assert.equal(has(true), true);
});

test("search and tags", () => {
  const all = topicsFor("periods");
  assert.equal(searchTitles(all, "").length, all.length);
  assert.equal(searchTitles(all, "  CRAMP ").length, 1);
  assert.equal(searchTitles(all, "cramps period").length, 1);
  assert.equal(searchTitles(topicsFor("preg"), "sleep").length, 1);
  assert.equal(searchTitles(all, "hot flashes").length, 0);
  assert.deepEqual(tagsOf(all[0], 2), ["Log cramps", "Slow breathing", "2 products"]);
  assert.deepEqual(tagsOf(all[0], 1).slice(-1), ["1 product"]);
  assert.deepEqual(tagsOf(all[0], 0), ["Log cramps", "Slow breathing"]);
});

const T = topicOf("cramps"), S = "2026-10-01";
const day = (n, crm = 0, period = true) => ({ date: addDays(S, n - 1), period, sym: crm ? { crm } : {} });
const view = (entries, todayIso) => ({ sorted: entries, starts: cycleStarts(entries), todayIso });

test("the last period runs from its start to its last period day", () => {
  const e = [day(1), day(2), day(4), day(5, 0, false), day(20, 0, false)];
  assert.deepEqual(lastPeriod(e, cycleStarts(e)), { start: S, len: 4 });
  assert.equal(lastPeriod(e, []), null);
});

test("In your log: only the days she logged, in her last period only", () => {
  const log = [day(-27, 3), day(1, 2), day(2, 1), day(3, 3), day(4), day(9, 2, false)];
  const v = topicLog(T, view(log, addDays(S, 23)));
  assert.deepEqual(v, { state: "days", days: [1, 2, 3], len: 4, on: false });
  assert.deepEqual(logWords(T, v), { head: "Cramps on days 1 to 3", text: "You logged them on the first 3 days of your last period.", big: "3 days", small: "with cramps" });
  const some = topicLog(T, view([day(1), day(2, 1), day(4, 1)], addDays(S, 23)));
  assert.equal(logWords(T, some).head, "Cramps on days 2 and 4");
  assert.equal(logWords(T, some).text, "You logged them on 2 days of your last period.");
  const now = topicLog(T, view([day(1, 1), day(2)], addDays(S, 1)));
  assert.equal(now.on, true);
  assert.equal(logWords(T, now).text, "You logged them on 1 day of this period so far.");
});

test("In your log: empty states never invent a number", () => {
  const none = topicLog(T, view([], S)), clear = topicLog(T, view([day(1), day(2)], addDays(S, 20)));
  assert.equal(none.state, "none"); assert.equal(clear.state, "clear");
  for (const v of [none, clear]) { const w = logWords(T, v); assert.equal(w.big, null); assert.doesNotMatch(w.head + w.text, /\d/); }
  assert.equal(fromLog([T], view([], S)), null);
  assert.equal(fromLog([T], view([day(1)], S)), null);
});

test("In your log, the other kinds: counts, lengths and dates, in plain words", () => {
  const today = addDays(S, 40), on = (n, more) => ({ date: addDays(S, n), period: false, sym: {}, ...more });
  const w = (id, e) => { const t = topicOf(id), v = topicLog(t, { todayIso: today, ...e }); return { v, ...logWords(t, v) }; };
  const nau = w("morning-sickness", { sorted: [on(5, { sym: { nau: 2 } }), on(30, { sym: { nau: 1 } }), on(40, { sym: { nau: 3 } }), on(41, { sym: { nau: 1 } })] });
  assert.deepEqual([nau.v.days, nau.head, nau.text, nau.big], [[20, 30], "Nausea on 2 days", "In the last 30 days, from what you logged.", "2 days"]);
  const flow = w("heavy-periods", { sorted: [on(20, { period: true, flow: "heavy" }), on(21, { period: true, flow: "flood" }), on(22, { period: true, flow: "light" })], starts: [addDays(S, 20)] });
  assert.equal(flow.head, "Heavy flow on days 1 and 2"); assert.equal(flow.text, "You logged it on the first 2 days of your last period.");
  assert.equal(w("spotting-between-periods", { sorted: [on(39, { flow: "spot" })] }).head, "Spotting on 1 day");
  assert.equal(w("using-ovulation-tests", { sorted: [on(39, { opk: "neg" })] }).head, "Ovulation tests on 1 day");
  const cyc = w("irregular-cycles", { lens: [28, 41, 30] });
  assert.deepEqual([cyc.head, cyc.text], ["Your last 3 cycles", "28, 41 and 30 days, oldest first."]);
  assert.equal(w("pcos-long-gaps", { lens: [28, 41, 30] }).text, "28, 41 and 30 days, oldest first. 1 ran over 35 days.");
  assert.equal(w("pcos-long-gaps", { lens: [30] }).text, "30 days.");
  assert.equal(w("pcos-basics", { pcosDays: [{ date: today, pcos: ["hls"] }, { date: S, pcos: ["hls"] }] }).head, "PCOS signals on 1 day");
  assert.equal(w("pcos-hair-and-acne", { pcosDays: [{ date: today, pcos: ["hls"] }] }).v.state, "clear");
  const labs = w("pcos-tests", { labs: [{ kind: "hba1c", value: 5.6, date: "2026-10-03" }, { kind: "waist", value: 80, date: "2026-10-09" }] });
  assert.equal(labs.head, "1 test result saved"); assert.match(labs.text, /^It is from Oct 3\.$/);
  // nothing logged: never a verdict, never a figure about her
  for (const t of LIBRARY.filter((x) => x.log)) {
    const v = topicLog(t, { todayIso: today }), x = logWords(t, v);
    assert.ok(["none", "clear"].includes(v.state) && x.big === null, t.id);
    assert.match(x.head, /^Nothing here yet$/, t.id);
    assert.doesNotMatch(x.text, /\b(good|fine|normal|healthy|great|well)\b/i, t.id);
  }
  // the index card
  const lead = fromLog(topicsFor("preg"), { todayIso: today, sorted: [on(39, { sym: { bak: 1 } })] });
  assert.equal(lead.topic.id, "back-pain-in-pregnancy"); assert.equal(lead.text, "You logged back pain on 1 day in the last 30 days."); assert.equal(lead.today, null);
});

test("dayList joins runs in words", () => {
  assert.equal(dayList([2]), "day 2");
  assert.equal(dayList([1, 2]), "days 1 and 2");
  assert.equal(dayList([1, 2, 3, 5]), "days 1 to 3 and 5");
  assert.equal(dayList([1, 3, 5, 6, 7]), "days 1, 3 and 5 to 7");
});

test("From your log: the next period is named only when it is near; never the fertile window", () => {
  const e = [day(1, 2), day(2, 1), day(3)], base = view(e, addDays(S, 23));
  const pred = { cycleDay: 24, center: 28, daysTo: 5, state: "expected" };
  const near = fromLog([T], { ...base, pred });
  assert.match(near.text, /^Period in about 5 days\. You logged cramps on 2 days of your last period\.$/);
  assert.equal(near.today, 24); assert.match(near.of, /28/);
  assert.equal(fromLog([T], { ...base, pred: { ...pred, cycleDay: 9, daysTo: 20 } }).text, "You logged cramps on 2 days of your last period.");
  const bare = fromLog([T], base);
  assert.equal(bare.today, null);
  for (const n of [near, bare]) assert.doesNotMatch(n.text, /fertil|ovulat/i);
});

test("the Library has no network, storage or counting of its own", () => {
  for (const f of ["library.js", "library/topics.js", "../components/Library.jsx", "../components/LibraryDoor.jsx"]) assert.doesNotMatch(read(f), /\bfetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|noteArea|sendShopTap/, f);
});
