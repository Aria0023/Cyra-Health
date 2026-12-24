/* The Library (2026-12-24, spec §3.5r): topic pages with five parts (Talk, Points, What helps, Tools, Products), a
   folded list of sources and what her own log says about the topic. Pure data and pure lookups: no React, storage or
   network. Everything is bundled with the app and read on the device; opening a topic or searching sends nothing.

   Adding a topic is a data change only: one frozen object in LIBRARY below, its icon and tint included.
     id, stages   which life stages list it (STAGES; exactly one life-stage experience, so her stage's topics only)
     group        an id from LIBRARY_GROUPS
     title, summary, talk[], points[], helps[{ title, tone, label, body }]
     help         { ask, link }: the line that stays under the parts on every one of them and jumps to seeClinician
     seeClinician { soon[], now[] }
     log          { sym, name, unit } the symptom id its "In your log" block counts (lib/constants.js), or null
     quick        the three actions under the title [{ icon, label, target }]; the first two are also its row's tags
     tools        [{ tab, icon, tint, title, line, target }]
     products     Shop ids (lib/shop.js); the Shop's own data, link and hiding rules decide what shows
     sources      [{ title, org, year, url }], or { ..., ogl: true } for adapted UK public sector information, which is
                  credited with the licence sentence and never names the site it came from (lib/pregWeeks.js has the rule)
     checked      the month the sources were last read
   A target is "log:<symptom id>", "practice:<practice id>", "patterns:<symptom id>" or "report"; App.jsx opens the real
   screen for each and library.test.mjs checks that what it names exists.

   Every health sentence is listed in docs/CLINICIAN-REVIEW.md under "Library" with its sources, awaiting a clinician
   (library.test.mjs fails when one is missing there). */
import { addDays, daysBetween, isPeriodDay } from "./engine.js";
import { nextShort, WHEEL_COPY } from "./cycleWheel.js";

const freeze = (v) => { if (v && typeof v === "object" && !Object.isFrozen(v)) { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };

export const STAGES = Object.freeze(["periods", "ttc", "preg", "peri"]);
/** Her stage as the Library words it. Trying to conceive is stage "periods" with its own name in the app. */
export const libraryStage = ({ stage = "periods", ttc = false } = {}) => (stage === "preg" || stage === "peri" ? stage : ttc ? "ttc" : "periods");

/* The groups on the index, in order; a group with no topic for her stage is not drawn. */
export const LIBRARY_GROUPS = freeze([
  { id: "period", title: "Around your period", tint: "body" },
]);
export const PARTS = freeze([
  { id: "talk", label: "Talk" }, { id: "points", label: "Points" }, { id: "helps", label: "What helps" }, { id: "tools", label: "Tools" }, { id: "products", label: "Products" },
]);

export const LIBRARY = freeze([
  {
    id: "cramps", stages: ["periods"], group: "period", icon: "pulse",
    title: "Period cramps",
    summary: "Why they happen, what can ease them, and how your own log can help.",
    talk: [
      "Cramps are a throbbing or aching pain low in the belly. The pain can reach the back and thighs. Some people also have nausea, diarrhea, or a headache.",
      "They come from the uterus. It makes chemicals called prostaglandins, and these make its muscle tighten and relax. Making too many of them is the usual cause of cramps.",
      "The pain may begin a day or two before bleeding, or as it starts. Prostaglandin levels are high on the first day, then fall. That is why cramps tend to fade after a few days.",
      "Cramps often begin in the early years of having periods. For many people they ease with age.",
      "Sometimes a condition such as endometriosis or fibroids is the cause. That pain often starts later in life and gets worse over time.",
    ],
    points: [
      "Some pain with a period is common.",
      "Pain that keeps you from your usual day is worth a visit to a clinician.",
      "Heat, movement, and good sleep are simple things to try.",
      "Cramps and PMS are different. PMS often starts a week or two before a period.",
      "Pain that keeps getting worse, or comes when you have no period, should be checked.",
    ],
    helps: [
      { title: "Heat on the lower belly", tone: "mixed", label: "Some evidence", body: "Try a heating pad, a hot water bottle, or a warm bath. Reviews of studies found less pain with heat, but the studies had limits. Wrap a hot water bottle in a towel. Never fall asleep with a heating pad on." },
      { title: "Regular movement", tone: "mixed", label: "Some evidence", body: "Walking, biking, and swimming are all options. In studies, pain eased over several weeks of regular exercise." },
      { title: "Anti-inflammatory pain relievers", tone: "clinical", label: "Usual first treatment", body: "Ibuprofen and naproxen lower the amount of prostaglandins your body makes. Do not take them if you have asthma, ulcers or other stomach problems, a bleeding problem, liver disease, or an aspirin allergy. If you are not sure, ask a clinician first." },
      { title: "Ways to relax", tone: "comfort", label: "Not rated yet", body: "Meditation or yoga can make the pain easier to cope with." },
      { title: "Treatment from a clinician", tone: "clinical", label: "Ask a clinician", body: "If home care is not enough, options include hormonal birth control and prescription pain relievers." },
    ],
    help: { ask: "Severe or sudden pain?", link: "See when to get help" },
    seeClinician: {
      soon: [
        "Pain relievers and home care do not help, or pain stops your usual activities.",
        "Your periods become heavier, more painful, or irregular.",
        "You are over 25 and have severe cramps for the first time.",
        "You bleed between periods, or have pain during sex or when you use the bathroom.",
      ],
      now: [
        "You have a fever with pelvic pain.",
        "You have sudden or severe pain, especially if your period is more than a week late and you have been sexually active.",
      ],
    },
    log: { sym: "crm", name: "Cramps", unit: "with cramps" },
    quick: [
      { icon: "pulse", label: "Log cramps", target: "log:crm" },
      { icon: "breath", label: "Slow breathing", target: "practice:slow" },
      { icon: "clipboard", label: "Visit report", target: "report" },
    ],
    tools: [
      { tab: "Body", icon: "pulse", tint: "body", title: "Log cramps and flow", line: "Note them today, or add a day you missed.", target: "log:crm" },
      { tab: "Patterns", icon: "patterns", tint: "patterns", title: "Cramps by cycle day", line: "Once you have logged two period starts, see if they bunch up on certain days.", target: "patterns:crm" },
      { tab: "Mind", icon: "breath", tint: "mind", title: "Slow breathing", line: "Three minutes. In for 4, out for 6.", target: "practice:slow" },
      { tab: "Patterns, Report", icon: "clipboard", tint: "you", title: "Visit report", line: "Take your log to an appointment as a few clear charts.", target: "report" },
    ],
    products: ["heat-wrap", "period-underwear"],
    sources: [
      { title: "Dysmenorrhea: Painful Periods", org: "American College of Obstetricians and Gynecologists", year: "reviewed 2022", url: "https://www.acog.org/womens-health/faqs/dysmenorrhea-painful-periods" },
      { title: "Heat therapy for primary dysmenorrhea", org: "Jo and Lee, Scientific Reports", year: "2018", url: "https://pubmed.ncbi.nlm.nih.gov/30389956/" },
      { title: "Self-care and lifestyle interventions in primary dysmenorrhea", org: "Armour and others, BMC Complementary and Alternative Medicine", year: "2019", url: "https://pubmed.ncbi.nlm.nih.gov/30654775/" },
      { title: "Exercise interventions for primary dysmenorrhea", org: "Zheng and others, BMC Women's Health", year: "2024", url: "https://pubmed.ncbi.nlm.nih.gov/39550537/" },
      { title: "Period Pain", org: "MedlinePlus (U.S. National Library of Medicine)", year: "updated 2024", url: "https://medlineplus.gov/periodpain.html" },
      { title: "Period pain", org: "UK public sector information", year: "reviewed 2026", ogl: true },
      { title: "Dysmenorrhea", org: "Yale Medicine", year: "2024", url: "https://www.yalemedicine.org/conditions/dysmenorrhea" },
    ],
    checked: "December 2026",
  },
]);

export const topicOf = (id) => LIBRARY.find((t) => t.id === id) || null;
/** The topics for one stage (libraryStage), in the order above. */
export const topicsFor = (key) => LIBRARY.filter((t) => t.stages.includes(key));
/** [{ ...group, topics }] for a list of topics, empty groups left out. */
export const grouped = (topics) => LIBRARY_GROUPS.map((g) => ({ ...g, topics: topics.filter((t) => t.group === g.id) })).filter((g) => g.topics.length);
/** A row's tags: what she can log or try there, then how many products the Shop shows her for it. */
export const tagsOf = (topic, products = 0) => [...topic.quick.slice(0, 2).map((q) => q.label), ...(products ? [products === 1 ? "1 product" : `${products} products`] : [])];
const plain = (s) => String(s || "").trim().toLowerCase();
/** Search as she types: the entries whose title holds every word. An empty box keeps them all. */
export const searchTitles = (list, q) => { const words = plain(q).split(/\s+/).filter(Boolean); return list.filter((e) => { const t = plain(e.title); return words.every((w) => t.includes(w)); }); };

/** "log:crm" → { kind: "log", arg: "crm" }; "report" → { kind: "report", arg: null }; anything else null. */
export function targetOf(target) {
  const m = /^(?:(log|patterns|practice):([a-z0-9_]+)|(report))$/.exec(String(target || ""));
  return m ? { kind: m[1] || m[3], arg: m[2] || null } : null;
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
/** What her log says about a topic's symptom in her last period:
    { state: "none" } no period logged; { state: "clear", len } a period without it; { state: "days", days, len }.
    `on` is true while that period may still be going (its last logged day is today or yesterday).
    sorted: day entries, oldest first; starts: the logged period starts that count now (lib/engine.js startsNow). */
export function topicLog(topic, { sorted = [], starts = [], todayIso } = {}) {
  if (!topic.log) return null;
  const p = lastPeriod(sorted, starts);
  if (!p) return { state: "none", days: [], len: 0, on: false };
  const end = addDays(p.start, p.len - 1);
  const days = sorted.filter((e) => e.date >= p.start && e.date <= end && (e.sym?.[topic.log.sym] || 0) > 0).map((e) => daysBetween(p.start, e.date) + 1);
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
  soon: "More topics are on the way.",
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
  seeTitle: "When to see a clinician", seeSoon: "Make an appointment if", seeNow: "Get medical help right away if",
  toolsEye: "Tools in Solia Health", toolsTitle: "Put this topic to work",
  productsTitle: "From the Shop",
  sources: "Sources",
  checked: (when) => `Sources checked ${when}`,
  foot: "Naming a source does not mean it endorses Solia Health. General information, not medical advice.",
});

/** The words of the "In your log" block: { head, text, big, small }. */
export function logWords(topic, v) {
  const { name, unit } = topic.log, lc = name.toLowerCase();
  if (v.state === "none") return { head: "Nothing here yet", text: `Log a period and any ${lc}, and the days they came show here.`, big: null, small: null };
  const which = v.on ? "this period" : "your last period";
  if (v.state === "clear") return { head: `No ${lc} logged`, text: `You have not logged ${lc} in ${which}. If they come, log them and the days show here.`, big: null, small: null };
  const n = v.days.length, first = v.days[n - 1] === n;
  return {
    head: `${name} on ${dayList(v.days)}`,
    text: v.on ? `You logged them on ${daysWord(n)} of this period so far.` : n === 1 ? `You logged them on ${first ? "the first day" : "1 day"} of your last period.` : `You logged them on ${first ? "the first " : ""}${n} days of your last period.`,
    big: daysWord(n), small: unit,
  };
}
export const NEAR_DAYS = 10; // the card names the next period only when the estimate puts it this close
/** The index's "From your log" card: the first topic her last period's log makes relevant, or null.
    { topic, log, text, today, of }: today / of only with a cycle estimate ("Day 24" of "about 28"). */
export function fromLog(topics, { sorted, starts, todayIso, pred = null }) {
  for (const topic of topics) {
    const log = topicLog(topic, { sorted, starts, todayIso });
    if (!log || log.state !== "days") continue;
    const near = pred && (pred.state === "window" || (pred.state !== "later" && pred.daysTo <= NEAR_DAYS));
    const n = log.days.length, lc = topic.log.name.toLowerCase();
    const said = `You logged ${lc} on ${daysWord(n)} of ${log.on ? "this period so far" : "your last period"}.`;
    const inCycle = pred && !log.on && pred.cycleDay <= pred.center;
    return { topic, log, text: near ? `${nextShort(pred)}. ${said}` : said, today: inCycle ? pred.cycleDay : null, of: inCycle ? WHEEL_COPY.ofAbout(pred.center) : null };
  }
  return null;
}
