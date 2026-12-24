/* The Library (spec §3.5r): topics are complete, honest and registered for review; every target is real; her stage's topics
   only; and "In your log" counts what she logged and nothing else. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LIBRARY, LIBRARY_GROUPS, LIBRARY_COPY, PARTS, STAGES, libraryStage, topicOf, topicsFor, grouped, tagsOf, searchTitles, targetOf, lastPeriod, dayList, topicLog, logWords, fromLog } from "./library.js";
import { SHOP_ITEMS } from "./shop.js";
import { PRACTICES } from "./mind.js";
import { PSYM } from "./constants.js";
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
    for (const k of ["talk", "points", "helps", "tools", "sources"]) assert.ok(t[k].length >= 1, `${t.id}: ${k}`);
    assert.ok(t.seeClinician.soon.length && t.seeClinician.now.length, `${t.id}: when to see a clinician`);
    assert.equal(t.quick.length, 3, `${t.id}: three actions`);
    assert.match(t.checked, /^[A-Z][a-z]+ 20\d\d$/);
    for (const h of t.helps) assert.ok(["strong", "mixed", "comfort", "clinical"].includes(h.tone), `${t.id}: ${h.title}`);
    for (const s of t.sources) assert.ok(s.title && s.org && /20\d\d$/.test(s.year) && (s.ogl ? !s.url : /^https:\/\/[^?#]+$/.test(s.url)), `${t.id}: source ${s.title}`);
  }
  assert.deepEqual(PARTS.map((p) => p.label), ["Talk", "Points", "What helps", "Tools", "Products"]);
});

test("every target names something that exists", () => {
  for (const t of LIBRARY) {
    for (const x of [...t.quick, ...t.tools]) {
      const g = targetOf(x.target);
      assert.ok(g, `${t.id}: ${x.target}`);
      if (g.kind === "log" || g.kind === "patterns") assert.ok(PSYM[g.arg], `${t.id}: symptom ${g.arg}`);
      if (g.kind === "practice") assert.ok(PRACTICES.some((p) => p.id === g.arg), `${t.id}: practice ${g.arg}`);
    }
    if (t.log) assert.equal(PSYM[t.log.sym], t.log.name);
    for (const id of t.products) assert.ok(SHOP_ITEMS.some((i) => i.id === id), `${t.id}: product ${id}`);
  }
  const slow = PRACTICES.find((p) => p.id === "slow");
  assert.equal(slow.minutes ?? slow.min, 3, "the slow breathing line says three minutes");
  for (const bad of ["", null, "https://x.test", "log:", "report:x", "open:crm"]) assert.equal(targetOf(bad), null);
});

test("plain US words: no em dash, no review or endorsement claim, no brand of the UK source", () => {
  for (const s of [...LIBRARY.flatMap(words), ...LIBRARY.flatMap((t) => t.sources.flatMap((x) => [x.title, x.org])), ...Object.values(LIBRARY_COPY).filter((v) => typeof v === "string")]) {
    assert.doesNotMatch(s, /—|medically reviewed|\bNHS\b|\bdrafts?\b|\bsample\b|\bcure|guarantee|diarrhoea|gynaec/i, s);
  }
  assert.match(LIBRARY_COPY.foot, /does not mean it endorses Solia Health.*not medical advice/);
});

test("every topic sentence and source is registered in docs/CLINICIAN-REVIEW.md, in the Library section", () => {
  assert.ok(review.length > 500, "the Library section exists");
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
  assert.deepEqual(topicsFor("periods").map((t) => t.id), ["cramps"]);
  assert.deepEqual(topicsFor("ttc"), []);
  assert.deepEqual(grouped([]), []);
  assert.equal(grouped(topicsFor("periods"))[0].title, "Around your period");
  assert.equal(topicOf("nope"), null);
});

test("search and tags", () => {
  const all = topicsFor("periods");
  assert.equal(searchTitles(all, "").length, all.length);
  assert.equal(searchTitles(all, "  CRAMP ").length, 1);
  assert.equal(searchTitles(all, "cramps period").length, 1);
  assert.equal(searchTitles(all, "sleep").length, 0);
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
  for (const f of ["library.js", "../components/Library.jsx"]) assert.doesNotMatch(read(f), /\bfetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|noteArea|sendShopTap/, f);
});
