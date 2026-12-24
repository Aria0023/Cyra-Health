/* The Library (2026-12-24, spec §3.5r): topic pages with five parts (Talk, Points, What helps, Tools, Products), a
   folded list of sources and what her own log says about the topic. Pure data and pure lookups: no React, storage or
   network. Everything is bundled with the app and read on the device; opening a topic or searching sends nothing.

   This file is the rules and the words around the topics; the topics themselves are in ./library/ (one file per stage),
   and only the Library page loads them (components/LibraryDoor.jsx), so the app's first file stays small.

   Adding a topic is a data change only: one object in ./library/<stage>.js, its icon and group included.
     id, stages   which life stages list it (STAGES; exactly one life-stage experience, so her stage's topics only)
     module       "pcos": listed only while her PCOS module is on. meno: false: left out in Menopause, which shares
                  Perimenopause's stage but not its cycle
     group        an id from LIBRARY_GROUPS
     title, summary, talk[], points[], helps[{ title, tone, label, body }]
     help         { ask, link }: the line that stays under the parts on every one of them and jumps to seeClinician
     seeClinician { soon[], now[], own } own: how many of a long `now` list are this topic's; the rest go under "Also …"
     log          what its "In your log" block says, or null (topicLog below): one of sym (a symptom id), flow (flow
                  levels), field (a day entry's field) or pcos (signal ids or "any"), with a name and, for a count over
                  the last days instead of her last period, days; or cycles: true; or labs: [lab kinds]
     quick        the three actions under the title [{ icon, label, target }]; the first two are also its row's tags
     tools        [{ tab, icon, tint, title, line, target, stages? }] stages: only offered in those
     learn        Learn explainer ids (lib/learn.js) that go with it
     products     Shop ids (lib/shop.js); the Shop's own data, link and hiding rules decide what shows
     sources      [{ title, org, year, url }], or { ..., ogl: true } for adapted UK public sector information, which is
                  credited with the licence sentence and never names the site it came from (lib/pregWeeks.js has the rule)
     checked      the month the sources were last read
   A target is "log:<symptom id>", "practice:<practice id>", "patterns:<symptom id>", "report" or "open:<place id>" with
   a place from LIBRARY_PLACES; App.jsx opens the real screen for each and library.test.mjs checks that what it names
   exists in every stage the topic is shown in.

   Every health sentence is listed in docs/CLINICIAN-REVIEW.md under "Library" with its sources, awaiting a clinician
   (library.test.mjs fails when one is missing there). */
import { addDays, daysBetween, fmt, isPeriodDay } from "./engine.js";
import { nextShort, WHEEL_COPY } from "./cycleWheel.js";

export const freeze = (v) => { if (v && typeof v === "object" && !Object.isFrozen(v)) { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };

export const STAGES = Object.freeze(["periods", "ttc", "preg", "peri"]);
/** Her stage as the Library words it. Trying to conceive is stage "periods" with its own name in the app. */
export const libraryStage = ({ stage = "periods", ttc = false } = {}) => (stage === "preg" || stage === "peri" ? stage : ttc ? "ttc" : "periods");

/* The groups on the index, in order; a group with no topic for her stage is not drawn. */
export const LIBRARY_GROUPS = freeze([
  { id: "period", title: "Around your period", tint: "body" },
  { id: "bleeding", title: "Bleeding", tint: "mind" },
  { id: "changes", title: "Cycle changes", tint: "you" },
  { id: "fertile", title: "Finding your fertile days", tint: "body" },
  { id: "ready", title: "Getting ready", tint: "mind" },
  { id: "waiting", title: "Waiting and testing", tint: "you" },
  { id: "support", title: "Getting support", tint: "patterns" },
  { id: "early", title: "Early weeks", tint: "body" },
  { id: "comfort", title: "Rest and comfort", tint: "mind" },
  { id: "later", title: "Later pregnancy", tint: "you" },
  { id: "heat", title: "Heat and sleep", tint: "mind" },
  { id: "changing", title: "Your changing cycle", tint: "body" },
  { id: "moodbody", title: "Mood and body", tint: "you" },
  { id: "pcos", title: "Understanding PCOS", tint: "patterns" },
  { id: "pcossigns", title: "Signs and symptoms", tint: "body" },
]);
/* The places a tool can open besides a symptom, a pattern card, a practice and the report. stages: where the place
   exists (Menopause has no cycles page); App.jsx libPlaces has the matching way in for each. */
const CYCLE = ["periods", "ttc", "peri"];
export const LIBRARY_PLACES = freeze({
  flow: { stages: CYCLE }, note: { stages: STAGES }, "symptom-list": { stages: CYCLE },
  fertility: { stages: ["ttc"] }, "ovulation-test": { stages: ["ttc"] }, "pregnancy-test": { stages: ["ttc"] },
  "fertility-summary": { stages: ["ttc"] }, "fertile-reminder": { stages: ["ttc"] }, "period-reminder": { stages: ["periods", "ttc"] },
  calendar: { stages: STAGES }, cycles: { stages: CYCLE, meno: false }, "home-cycle": { stages: CYCLE, meno: false },
  sleep: { stages: STAGES }, move: { stages: STAGES }, mood: { stages: STAGES }, connection: { stages: STAGES },
  visits: { stages: STAGES }, trying: { stages: STAGES }, questions: { stages: CYCLE },
  fatigue: { stages: STAGES }, week: { stages: ["preg"] }, kicks: { stages: ["preg"] },
  "heat-sleep": { stages: ["peri"] },
  pcos: { stages: CYCLE, module: "pcos" }, "test-results": { stages: CYCLE, module: "pcos" }, "cycle-length": { stages: CYCLE, module: "pcos" }, glucose: { stages: CYCLE, module: "pcos" },
});
export const PARTS = freeze([
  { id: "talk", label: "Talk" }, { id: "points", label: "Points" }, { id: "helps", label: "What helps" }, { id: "tools", label: "Tools" }, { id: "products", label: "Products" },
]);

/** Does this topic show for her? key: libraryStage; pcos: her PCOS module is on where it is offered; meno: Menopause. */
export const showsFor = (t, key, { pcos = false, meno = false } = {}) => t.stages.includes(key) && (t.module !== "pcos" || pcos) && !(meno && (t.meno === false || t.module));
/** A topic's tools for her stage; the Glucose card only while it has readings to show. */
export const toolsFor = (topic, key, { readings = false } = {}) => topic.tools.filter((t) => (!t.stages || t.stages.includes(key)) && (t.target !== "open:glucose" || readings));
/** A topic's Shop entries, in its order: only what the Shop lists for her stage and modules (lib/shop.js tags). */
export const productsFor = (topic, items, key, { pcos = false } = {}) => topic.products.map((id) => items.find((i) => i.id === id))
  .filter((i) => i && (!i.stages?.length || i.stages.includes(key)) && (!i.modules?.length || (pcos && i.modules.includes("pcos"))));
/** [{ ...group, topics }] for a list of topics, empty groups left out. */
export const grouped = (topics) => LIBRARY_GROUPS.map((g) => ({ ...g, topics: topics.filter((t) => t.group === g.id) })).filter((g) => g.topics.length);
/** A row's tags: what she can log or try there, then how many products the Shop shows her for it. */
export const tagsOf = (topic, products = 0) => [...topic.quick.slice(0, 2).map((q) => q.label), ...(products ? [products === 1 ? "1 product" : `${products} products`] : [])];
const plain = (s) => String(s || "").trim().toLowerCase();
/** Search as she types: the entries whose title holds every word. An empty box keeps them all. */
export const searchTitles = (list, q) => { const words = plain(q).split(/\s+/).filter(Boolean); return list.filter((e) => { const t = plain(e.title); return words.every((w) => t.includes(w)); }); };

/** "log:crm" → { kind: "log", arg: "crm" }; "open:flow" → { kind: "open", arg: "flow" }; "report" → { kind: "report", arg: null };
    anything else null. */
export function targetOf(target) {
  const m = /^(?:(log|patterns|practice):([a-z0-9_]+)|(report))$/.exec(String(target || ""));
  if (m) return { kind: m[1] || m[3], arg: m[2] || null };
  const o = /^open:([a-z-]+)$/.exec(String(target || ""));
  return o && Object.hasOwn(LIBRARY_PLACES, o[1]) ? { kind: "open", arg: o[1] } : null;
}

/* ---- "In your log": her own entries only, worked out when the page draws, never saved or sent. ---- */
const PERIOD_GAP = 5;   // the engine's rule (cycleStarts): a period day within 5 days of the last one is the same period
const PERIOD_MAX = 30;  // a guard for odd input
/** The last logged period: { start, len } (len: days from its first to its last period day), or null without one. */
export function lastPeriod(sorted, starts) {
  const start = Array.isArray(starts) && starts.length ? starts[starts.length - 1] : null;
  if (!start) return null;
  let len = 1;
  for (const e of sorted) {
    if (!isPeriodDay(e) || e.date <= start) continue;
    const n = daysBetween(start, e.date) + 1;
    if (n - len > PERIOD_GAP || n > PERIOD_MAX) break;
    len = n;
  }
  return { start, len };
}
const daysWord = (n) => `${n} ${n === 1 ? "day" : "days"}`;
/** [1, 2, 3, 5] → "days 1 to 3 and 5"; [2] → "day 2". */
export function dayList(days) {
  const runs = [];
  for (const d of days) { const r = runs[runs.length - 1]; if (r && d === r[1] + 1) r[1] = d; else runs.push([d, d]); }
  const parts = runs.flatMap(([a, b]) => (a === b ? [`${a}`] : b === a + 1 ? [`${a}`, `${b}`] : [`${a} to ${b}`]));
  return `${days.length === 1 ? "day" : "days"} ${parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0]}`;
}
const LC_KEEP = /^[A-Z]{2}/; // "PCOS signals" keeps its capitals mid-sentence
const lower = (name) => (LC_KEEP.test(name) ? name : name.toLowerCase());
const has = (log, e) => (log.sym ? (e.sym?.[log.sym] || 0) > 0 : log.flow ? log.flow.includes(e.flow) : log.field ? !!e[log.field]
  : log.pcos === "any" ? (e.pcos || []).length > 0 : (e.pcos || []).some((id) => log.pcos.includes(id)));
/** What her log says about a topic. Counts and dates of her own entries only: never a verdict, never "all is well".
    In her last period (log without days):
      { state: "none" } no period logged; { state: "clear", len } a period without it; { state: "days", days, len };
      `on` is true while that period may still be going (its last logged day is today or yesterday).
    Over the last log.days days: { state: "clear" | "days", days (1 = the oldest day), len: log.days, recent: true }.
    log.cycles: { state: "none" } | { state: "cycles", lens }. log.labs: { state: "none" } | { state: "labs", n, date }.
    sorted: day entries, oldest first; starts: the logged period starts that count now (lib/engine.js startsNow); lens:
    her counted cycle lengths, oldest first; pcosDays: [{ date, pcos }]; labs: newest first (lib/bodylog.js). */
export function topicLog(topic, { sorted = [], starts = [], todayIso, lens = [], pcosDays = [], labs = [] } = {}) {
  const log = topic.log;
  if (!log) return null;
  const none = { state: "none", days: [], len: 0, on: false };
  if (log.cycles) return lens.length ? { state: "cycles", lens } : none;
  if (log.labs) { const mine = labs.filter((x) => log.labs.includes(x.kind)); return mine.length ? { state: "labs", n: mine.length, date: mine[0].date } : none; }
  if (log.days) {
    const from = addDays(todayIso, 1 - log.days);
    const days = (log.pcos ? pcosDays : sorted).filter((e) => e.date >= from && e.date <= todayIso && has(log, e)).map((e) => daysBetween(from, e.date) + 1);
    return { state: days.length ? "days" : "clear", days, len: log.days, recent: true };
  }
  const p = lastPeriod(sorted, starts);
  if (!p) return none;
  const end = addDays(p.start, p.len - 1);
  const days = sorted.filter((e) => e.date >= p.start && e.date <= end && has(log, e)).map((e) => daysBetween(p.start, e.date) + 1);
  return { state: days.length ? "days" : "clear", days, len: p.len, on: daysBetween(end, todayIso) <= 1 };
}

export const LIBRARY_COPY = Object.freeze({
  title: "Library",
  lead: "Each topic comes with something you can log, try, or take to a visit.",
  entryTitle: "Topics for your stage",
  entryLead: "What it is, what can help, and tools to use with it. Read on this device; opening a topic sends nothing.",
  entryOpen: "Open the Library",
  back: "Back",
  search: "Search topics",
  found: (n) => (n === 1 ? "1 match" : `${n} matches`),
  none: "No topic by that name yet.",
  quiet: "Topics follow your stage. When you're ready, choose what to follow in You → Your profile. There's no rush.",
  explainers: "Explainers",
  explainersLead: "Short answers from Learn.",
  partsLab: "Parts of this topic",
  inLog: "In your log",
  fromLog: "From your log",
  openTopic: "Open topic",
  talkTitle: "What is going on",
  pointsEye: "Key points", pointsTitle: (n) => `${["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven"][n] || n} things to keep`,
  helpsEye: "What can help", helpsTitle: "Rated by the evidence",
  labels: "Labels follow the sources below.",
  seeTitle: "When to see a clinician", seeSoon: "Make an appointment if", seeNow: "Get medical help right away if", seeAlso: "Also call right away if",
  toolsEye: "Tools in Solia Health", toolsTitle: "Put this topic to work",
  productsTitle: "From the Shop",
  noProducts: "No products for this topic. The other parts work on their own.",
  opening: "Opening the Library.",
  failed: "The Library didn't open. Check your connection, then try again.",
  retry: "Try again",
  sources: "Sources",
  checked: (when) => `Sources checked ${when}`,
  foot: "Naming a source does not mean it endorses Solia Health. General information, not medical advice.",
});

const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : `${xs[0]}`);
/** The words of the "In your log" block: { head, text, big, small }. */
export function logWords(topic, v) {
  const log = topic.log, words = (head, text, big = null, small = null) => ({ head, text, big, small });
  if (log.cycles) {
    if (v.state === "none") return words("Nothing here yet", "Log two period starts, and the length of the cycle between them shows here.");
    const n = v.lens.length, long = log.over ? v.lens.filter((x) => x > log.over).length : 0;
    return words(n === 1 ? "Your last cycle" : `Your last ${n} cycles`, `${listed(v.lens)} days${n > 1 ? ", oldest first" : ""}.${long ? ` ${long} ran over ${log.over} days.` : ""}`);
  }
  if (log.labs) {
    if (v.state === "none") return words("Nothing here yet", "Add a fasting glucose or HbA1c result, and its date shows here.");
    return words(v.n === 1 ? "1 test result saved" : `${v.n} test results saved`, `${v.n === 1 ? "It is" : "The newest is"} from ${fmt(v.date)}.`);
  }
  const { name, unit } = log, lc = lower(name), n = v.days.length;
  if (v.recent) {
    return v.state === "clear" ? words("Nothing here yet", `No ${lc} logged in the last ${v.len} days. The days you log show here.`)
      : words(`${name} on ${daysWord(n)}`, `In the last ${v.len} days, from what you logged.`, daysWord(n), `of the last ${v.len}`);
  }
  if (v.state === "none") return words("Nothing here yet", `Log a period and any ${lc}, and the days they came show here.`);
  const which = v.on ? "this period" : "your last period", it = log.one ? "it" : "them";
  if (v.state === "clear") return words(`No ${lc} logged`, `You have not logged ${lc} in ${which}. If ${log.one ? "it comes" : "they come"}, log ${it} and the days show here.`);
  const first = v.days[n - 1] === n;
  return words(
    `${name} on ${dayList(v.days)}`,
    v.on ? `You logged ${it} on ${daysWord(n)} of this period so far.` : n === 1 ? `You logged ${it} on ${first ? "the first day" : "1 day"} of your last period.` : `You logged ${it} on ${first ? "the first " : ""}${n} days of your last period.`,
    daysWord(n), unit,
  );
}
export const NEAR_DAYS = 10; // the card names the next period only when the estimate puts it this close
/** The index's "From your log" card: the first topic her log makes relevant (a symptom in her last period, or in the
    last 30 days), or null. { topic, log, text, today, of }: today / of only with a cycle estimate ("Day 24" of "about 28")
    beside her last period. */
export function fromLog(topics, entries) {
  const { pred = null } = entries;
  for (const topic of topics) {
    const log = topicLog(topic, entries);
    if (!log || log.state !== "days") continue;
    const n = log.days.length, lc = lower(topic.log.name);
    if (log.recent) return { topic, log, text: `You logged ${lc} on ${daysWord(n)} in the last ${log.len} days.`, today: null, of: null };
    const near = pred && (pred.state === "window" || (pred.state !== "later" && pred.daysTo <= NEAR_DAYS));
    const said = `You logged ${lc} on ${daysWord(n)} of ${log.on ? "this period so far" : "your last period"}.`;
    const inCycle = pred && !log.on && pred.cycleDay <= pred.center;
    return { topic, log, text: near ? `${nextShort(pred)}. ${said}` : said, today: inCycle ? pred.cycleDay : null, of: inCycle ? WHEEL_COPY.ofAbout(pred.center) : null };
  }
  return null;
}
