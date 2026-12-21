/* "More about today": the optional day-entry fields that sit beside symptoms and body signals (owner request
   2026-12-21). A pregnancy test result (ptest), sex and protection (sex), the daily pill check (pill), feeling
   unwell (unwell) and her own tags (tags). Pure: no React, no network, no storage; it imports nothing, and
   lib/record.js imports this file to validate the fields.

   What these fields never do: they never enter the day score, insights, predictions, weekly counts (contribute()
   gets { sym, sleepQ, flow }), the partner message (lib/partner.js), Solia's AI or its previewed summary
   (lib/aiSummary.js names every field it reads) or the doctor PDF and email. They stay in the record on the
   device and in her own backups. Guidance only: a positive test is never called a pregnancy, a logged day of sex
   is never read as safe or unsafe, and the pill check says nothing about what to do after a missed pill beyond
   pointing to the leaflet, a pharmacist or a clinician (MORE_BANNED is unit-tested over every sentence). */

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const ids = (list) => list.map(([id]) => id);

/* ---------- option lists (UI choices, not data-viz colours) ---------- */
/** "none" means "Not tested" and is never saved (an absent ptest is "not tested"), as with the ovulation test. */
export const PREG_TEST = Object.freeze([["none", "Not tested"], ["neg", "Negative"], ["pos", "Positive"]]);
export const SEX = Object.freeze([["protected", "Protected"], ["unprotected", "Unprotected"], ["withdrawal", "Withdrawal"]]);
/** The daily pill check. A later reminder can read `pill` on today's entry: absent means not answered yet. */
export const PILL = Object.freeze([["taken", "Taken"], ["late", "Taken late"], ["missed", "Missed"]]);
export const UNWELL = Object.freeze([["cold", "Cold or flu"], ["fever", "Fever"], ["uti", "UTI"], ["stomach", "Stomach bug"], ["injury", "Injury"], ["other", "Something else"]]);
/** Optional kind of visit on an appointment (record.js Appt.kind). */
export const APPT_KINDS = Object.freeze([["obgyn", "OB/GYN"], ["screening", "Cervical screening (Pap)"], ["sti", "STI check"], ["gp", "GP or family doctor"], ["other", "Other"]]);
export const APPT_KIND_IDS = Object.freeze(ids(APPT_KINDS));
export const apptKindLabel = (id) => (APPT_KINDS.find(([k]) => k === id) || [])[1] || "";

export const PTEST_IDS = Object.freeze(ids(PREG_TEST).filter((id) => id !== "none"));
export const SEX_IDS = Object.freeze(ids(SEX));
export const PILL_IDS = Object.freeze(ids(PILL));
export const UNWELL_IDS = Object.freeze(ids(UNWELL));

/* ---------- her own tags ---------- */
export const TAG_MAX = 24; // characters in one tag
export const TAGS_PER_DAY = 6;
export const TAG_SUGGEST = 12; // how many of her earlier tags are offered as chips
/** One tag as saved: '' for anything but a string; line breaks and runs of spaces become one space, trimmed, cut to
    TAG_MAX characters (never in the middle of a surrogate pair). */
export function cleanTag(s) {
  if (typeof s !== "string") return "";
  let t = s.replace(/\s+/g, " ").trim().slice(0, TAG_MAX);
  const last = t.charCodeAt(t.length - 1);
  if (last >= 0xd800 && last <= 0xdbff) t = t.slice(0, -1);
  return t.trim();
}
const sameTag = (a, b) => a.toLowerCase() === b.toLowerCase();
/** A day's tags as saved: clean, distinct (ignoring case), at most TAGS_PER_DAY, in the order given. */
export function cleanTags(v) {
  const out = [];
  if (!Array.isArray(v)) return out;
  for (const x of v) {
    const t = cleanTag(x);
    if (t && !out.some((y) => sameTag(y, t)) && out.length < TAGS_PER_DAY) out.push(t);
  }
  return out;
}
/** Her tags, read from her own days: the distinct tags she has used, most recently used first, at most TAG_SUGGEST.
    There is no separate list to keep: a tag exists because a day carries it, and it fades from the chips once newer
    ones push it out (the days that carry it keep it). */
export function tagsUsed(days) {
  const out = [];
  const sorted = (Array.isArray(days) ? days : []).filter((d) => d && typeof d.date === "string").slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  for (const d of sorted) {
    for (const t of cleanTags(d.tags)) {
      if (out.length >= TAG_SUGGEST) return out;
      if (!out.some((y) => sameTag(y, t))) out.push(t);
    }
  }
  return out;
}

/* ---------- the day-entry fields ---------- */
const cleanUnwell = (v) => (Array.isArray(v) ? UNWELL_IDS.filter((id) => v.includes(id)) : []);
/** { ptest, sex, pill, unwell, tags } from a day entry: each single choice null when missing or not valid, the two
    lists empty when missing. */
export function cleanMore(entry) {
  const e = entry && typeof entry === "object" ? entry : {};
  return {
    ptest: PTEST_IDS.includes(e.ptest) ? e.ptest : null,
    sex: SEX_IDS.includes(e.sex) ? e.sex : null,
    pill: PILL_IDS.includes(e.pill) ? e.pill : null,
    unwell: cleanUnwell(e.unwell),
    tags: cleanTags(e.tags),
  };
}
const WHAT = Object.freeze({
  ptest: "neg or pos", sex: "protected, unprotected or withdrawal", pill: "taken, late or missed",
  unwell: `a list of 1–${UNWELL_IDS.length} distinct ids from ${UNWELL_IDS.join(", ")}`,
  tags: `a list of 1–${TAGS_PER_DAY} distinct tags of 1–${TAG_MAX} characters`,
});
/** What is wrong with these fields on a stored entry: ["<path>.<field>: expected …"]. A field that is absent is fine;
    one that is present must be exactly what the save writes (so an empty list or a null is reported). */
export function moreProblems(d, p, show = (x) => JSON.stringify(x)) {
  const out = [];
  const ok = cleanMore(d);
  for (const k of ["ptest", "sex", "pill"]) if (has(d, k) && d[k] !== undefined && ok[k] === null) out.push(`${p}.${k}: expected ${WHAT[k]}, got ${show(d[k])}`);
  for (const k of ["unwell", "tags"]) {
    if (!has(d, k) || d[k] === undefined) continue;
    if (!Array.isArray(d[k]) || !d[k].length || JSON.stringify(d[k]) !== JSON.stringify(ok[k])) out.push(`${p}.${k}: expected ${WHAT[k]}, got ${show(d[k])}`);
  }
  return out;
}

/* ---------- the check-in form ---------- */
export const MORE_FORM_EMPTY = Object.freeze({ ptest: null, sex: null, pill: null, unwell: Object.freeze([]), tags: Object.freeze([]) });
/** The form for a saved entry. */
export const moreFormFrom = (entry) => cleanMore(entry);
/** For comparing forms (list order doesn't count for unwell; it does for tags, as saved). */
export const moreFormKey = (f) => { const g = cleanMore(f); return [g.ptest, g.sex, g.pill, g.unwell, g.tags]; };
/** Something is set in the group. */
export const moreTouched = (f) => { const g = cleanMore(f); return !!(g.ptest || g.sex || g.pill || g.unwell.length || g.tags.length); };
/** What the save writes on the entry: only the keys that are set. */
export function moreEntryFields(f) {
  const g = cleanMore(f), out = {};
  if (g.ptest) out.ptest = g.ptest;
  if (g.sex) out.sex = g.sex;
  if (g.pill) out.pill = g.pill;
  if (g.unwell.length) out.unwell = g.unwell;
  if (g.tags.length) out.tags = g.tags;
  return out;
}
/** Tick or untick one unwell id (a new list, in UNWELL order). */
export const toggleUnwell = (list, id) => cleanUnwell(cleanUnwell(list).includes(id) ? cleanUnwell(list).filter((x) => x !== id) : [...cleanUnwell(list), id]);
/** Tick or untick one tag on the day: { tags, full } — full is true when the day already holds TAGS_PER_DAY and the
    tag was not added. */
export function toggleTag(list, tag) {
  const cur = cleanTags(list), t = cleanTag(tag);
  if (!t) return { tags: cur, full: false };
  if (cur.some((y) => sameTag(y, t))) return { tags: cur.filter((y) => !sameTag(y, t)), full: false };
  if (cur.length >= TAGS_PER_DAY) return { tags: cur, full: true };
  return { tags: [...cur, t], full: false };
}

/* ---------- birth control in her profile (regAnswers.contra, a label) ---------- */
/** The methods About you offers. Older records hold "IUD" or "Implant/shot" (the earlier, shorter list): they are
    kept as stored and stay selectable until she picks a current one (contraOptions), never rewritten for her. */
export const CONTRA_METHODS = Object.freeze(["None", "Pill", "Hormonal IUD", "Copper IUD", "Implant", "Shot", "Patch", "Ring", "Barrier", "Prefer not to say"]);
export const CONTRA_LEGACY = Object.freeze(["IUD", "Implant/shot"]);
/** The chips to show: the current list, plus her stored older answer (first, so it stays visible and selected). */
export const contraOptions = (value) => (CONTRA_LEGACY.includes(value) ? [value, ...CONTRA_METHODS] : [...CONTRA_METHODS]);
/** The daily pill check is offered while her profile says Pill, or on a day that already holds an answer. */
export const pillShown = (contra, form) => contra === "Pill" || !!cleanMore(form).pill;
/** Sex and protection, feeling unwell and tags are offered outside pregnancy (the pregnancy log is its own form). */
export const moreShown = (stage) => stage === "periods" || stage === "peri";

/* ---------- words ---------- */
const labelOf = (list, id) => (list.find(([k]) => k === id) || [])[1] || "";
export const PTEST_WORDS = Object.freeze({ neg: "negative pregnancy test", pos: "positive pregnancy test" });
export const SEX_WORDS = Object.freeze({ protected: "protected sex", unprotected: "unprotected sex", withdrawal: "sex with withdrawal" });
export const PILL_WORDS = Object.freeze({ taken: "pill taken", late: "pill taken late", missed: "pill missed" });
/** Short parts for a day line (the Calendar day card, the Logs row): [] when nothing is logged. */
export function moreParts(entry) {
  const g = cleanMore(entry), out = [];
  if (g.ptest) out.push(PTEST_WORDS[g.ptest]);
  if (g.pill) out.push(PILL_WORDS[g.pill]);
  if (g.sex) out.push(SEX_WORDS[g.sex]);
  if (g.unwell.length) out.push(`unwell: ${g.unwell.map((id) => labelOf(UNWELL, id).toLowerCase()).join(", ")}`);
  if (g.tags.length) out.push(g.tags.join(", "));
  return out;
}
/** The Logs row's value: the parts joined, sentence case, cut to a short line. "" when nothing is logged. */
export function moreLine(entry) {
  const s = moreParts(entry).join(" · ");
  if (!s) return "";
  const t = s.charAt(0).toUpperCase() + s.slice(1);
  return t.length > 60 ? `${t.slice(0, 58)}…` : t;
}

/** Every fixed sentence this group shows (MORE_BANNED is tested over all of them; the clinical ones are registered
    in docs/CLINICIAN-REVIEW.md under "daymore"). */
export const MORE_COPY = Object.freeze({
  title: "More about today",
  disclosure: "More about today",
  disclosureSub: "sex, feeling unwell, your tags",
  disclosureSubPill: "pill, sex, feeling unwell, your tags",
  sub: "All optional. Tap a choice again to clear it.",
  ptestLab: "Pregnancy test",
  ptestPos: "A positive home test is worth confirming with a clinician, who can also talk through what comes next. Solia doesn't change anything by itself: if you want the pregnancy view, it's under You → Change stage.",
  ptestNeg: "A negative result can come from testing early. If your period stays away, a repeat test in a few days or a word with a clinician can settle it.",
  pillLab: "Today's pill",
  pillMissed: "What to do after a missed pill depends on which pill you take. The leaflet in the pack has the steps for yours, and a pharmacist or clinician can tell you.",
  sexLab: "Sex",
  sexNote: "For your own record. Solia's fertile-window estimate is not contraception, and a logged day is never read as safe or unsafe.",
  unwellLab: "Feeling unwell",
  unwellNote: "Being ill can shift a cycle. Marking it helps you read an odd one later.",
  tagsLab: "Your tags",
  tagsHelp: "Short labels of your own, up to 24 characters, six a day. Tags you've used before appear here.",
  tagAdd: "Add",
  tagPlaceholder: "e.g. travel, night shift",
  tagFull: "Six tags on a day is the limit. Untick one to add another.",
  privacy: "These stay in your record on this device and in your own backups. They are never part of weekly counts, a partner message, Solia's AI or the doctor summary.",
  logsLabel: "More",
  calLabel: "Also logged:",
  brn: "Burning when you pee, especially with needing to go often, is commonly a urinary infection. It usually clears quickly with treatment, so it's worth a call this week. Fever, back or side pain, or blood in your urine mean get seen today.",
  lmp: "Most breast lumps are not cancer, and breasts often feel lumpier before a period. A lump that is new, or still there after your next period, should be checked by a clinician, so book a visit rather than wait.",
});
/** Words these sentences must never use: nothing here diagnoses, promises or advises on dosing. */
export const MORE_BANNED = /\b(you are pregnant|you're pregnant|you are not pregnant|safe day|safe to|can't get pregnant|cannot get pregnant|take two|double dose|emergency contracepti\w*|diagnos\w*|cure[sd]?|guarantee\w*)\b/i;
