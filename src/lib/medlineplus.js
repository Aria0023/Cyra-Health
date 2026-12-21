/* MedlinePlus health topic summaries (owner-approved 2026-12-21): short summaries written by the U.S. National Library
   of Medicine (NLM) on MedlinePlus.gov health topic pages, which are in the public domain, shipped INSIDE the app bundle.
   Pure data plus lookups: no React, storage or network. Opening a summary sends nothing and works offline; the text is
   in lib/medlineplusData.js, written at build time by scripts/medlineplus-import.mjs from NLM's official health topics
   XML. The app never calls MedlinePlus Connect or any other service about her condition.

   The only way out is the link under each summary, which opens the topic's page on medlineplus.gov in her browser, and
   only when she taps it (lib/links.js openExternal: noopener, noreferrer, nothing added to the address). MedlinePlus then
   sees that visit, like any website.

   Licensing: only NLM-authored health topic summaries. Never A.D.A.M. Medical Encyclopedia text, ASHP drug monographs or
   anything marked copyrighted (the import script refuses them). No MedlinePlus or NLM logo, and nothing that suggests NLM
   endorses Solia Health. Every summary carries the credit, its page address and its date.

   Reached from You → Help & about → Learn ("Health topics from MedlinePlus"), from the matching Learn explainers, and
   under an answer from Ask's written library when her question names a topic. General information only, never a
   diagnosis; free for everyone (information is never Pro). Listed in docs/CLINICIAN-REVIEW.md "MedlinePlus". */
import { MEDLINEPLUS_TOPICS, MEDLINEPLUS_IMPORT } from "./medlineplusData.js";
import { DEV_FLAGS } from "./features.js";

export const MEDLINE_CREDIT = "Source: MedlinePlus.gov, U.S. National Library of Medicine";

export const MEDLINE_COPY = Object.freeze({
  heading: "Health topics from MedlinePlus",
  lead: "Short summaries from the U.S. National Library of Medicine, built into the app. Reading one sends nothing.",
  credit: MEDLINE_CREDIT,
  notEndorsed: "Solia Health isn't affiliated with or endorsed by the National Library of Medicine.",
  updated: (label, date) => `${label || "Last updated"} ${date}`,
  noDate: "Date not added yet",
  foot: "This is general information, not a diagnosis. Your clinician can tell you what it means for you.",
  trimmed: "Shortened here. The full topic is on MedlinePlus.gov.",
  open: "Read the full topic on MedlinePlus.gov",
  leaves: "Leaves Solia Health and opens medlineplus.gov in your browser. MedlinePlus sees that visit; nothing from your log is sent.",
  opensWeb: "leaves Solia Health, opens medlineplus.gov in a new tab",
  opensNative: "leaves Solia Health, opens medlineplus.gov in your browser",
  placeholder: "Placeholder",
  placeholderNote: "Not the real summary yet. The National Library of Medicine's text replaces this when the app is built.",
  more: (title) => `More on ${title} from MedlinePlus`,
  readMore: "Read more from MedlinePlus",
});

/* The topics the app tracks, in a stable order, with the NLM health topic titles the import script looks for (first
   match wins), the Learn explainers they sit under, and the words in an Ask question that bring them up. A topic with
   no MedlinePlus health topic is left out by the import. */
export const MEDLINE_WANTED = Object.freeze([
  { id: "menstruation", titles: ["Menstruation"], learn: ["cycle"], ask: /\bperiods?\b(?! of time)|menstru|irregular/i },
  { id: "periodpain", titles: ["Period Pain", "Dysmenorrhea"], learn: [], ask: /cramp|period pain|painful period|dysmenorrh/i },
  { id: "heavybleeding", titles: ["Heavy Menstrual Bleeding", "Abnormal Uterine Bleeding", "Vaginal Bleeding"], learn: [], ask: /heavy (period|bleed|flow)|menorrhagia|clots|flooding|spotting/i },
  { id: "pms", titles: ["Premenstrual Syndrome"], learn: [], ask: /\bpms\b|\bpmdd\b|premenstrual/i },
  { id: "endometriosis", titles: ["Endometriosis"], learn: [], ask: /endometriosis/i },
  { id: "pcos", titles: ["Polycystic Ovary Syndrome"], learn: ["irregular"], ask: /\bpcos\b|polycystic/i },
  { id: "menopause", titles: ["Menopause"], learn: ["peri"], ask: /menopaus|\bhrt\b|\bmht\b|hormone (replacement )?therapy/i },
  { id: "hotflashes", titles: ["Hot Flashes", "Perimenopause"], learn: ["peri"], ask: /hot flash|night sweat|perimenopaus/i },
  { id: "birthcontrol", titles: ["Birth Control"], learn: [], ask: /birth control|contracept|\biud\b/i },
  { id: "pregnancy", titles: ["Pregnancy"], learn: [], ask: /pregnan|trimester/i },
  { id: "infertility", titles: ["Infertility"], learn: ["fertile"], ask: /infertil|conceive|get pregnant|trying for a baby/i },
  { id: "anemia", titles: ["Iron Deficiency Anemia", "Anemia"], learn: [], ask: /anemi|anaemi|\biron\b/i },
  { id: "insomnia", titles: ["Insomnia"], learn: [], ask: /insomnia|can'?t (fall |get to )?sleep/i },
  { id: "sleepdisorders", titles: ["Sleep Disorders"], learn: [], ask: /\bsleep/i },
  { id: "fibroids", titles: ["Uterine Fibroids"], learn: [], ask: /fibroid/i },
].map((w) => Object.freeze({ ...w, titles: Object.freeze(w.titles), learn: Object.freeze(w.learn) })));
export const MEDLINE_IDS = Object.freeze(MEDLINE_WANTED.map((w) => w.id));

export const MEDLINE_STATE = MEDLINEPLUS_IMPORT.state;
/** Whether placeholder topics are listed: QA builds only (the devGallery flag), never a shipping build. */
export const MEDLINE_PREVIEW = DEV_FLAGS.devGallery === true;

/** The topics a build lists: every imported topic, and placeholders only in a preview (QA) build. */
export const medlineShown = (preview = MEDLINE_PREVIEW, topics = MEDLINEPLUS_TOPICS) => topics.filter((t) => preview || !t.placeholder);
/** The topic for an id among those shown, or null. */
export const medlineOf = (id, preview = MEDLINE_PREVIEW) => medlineShown(preview).find((t) => t.id === id) || null;

/** "2026-03-14" → "March 14, 2026" (no Date parsing, so no time-zone shift). */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function medlineDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
  if (!m || +m[2] < 1 || +m[2] > 12) return null;
  return `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}`;
}
/** The date line under a summary. */
export const medlineDateLine = (t) => (t && medlineDate(t.updated) ? MEDLINE_COPY.updated(t.dateLabel, medlineDate(t.updated)) : MEDLINE_COPY.noDate);

/** A summary's blocks: [{ p: text } | { ul: [text] }]; lines starting "• " are list items, grouped. */
export function medlineBlocks(t) {
  const out = [];
  for (const s of (t && t.summary) || []) {
    if (s.startsWith("• ")) { const last = out[out.length - 1]; if (last && last.ul) last.ul.push(s.slice(2)); else out.push({ ul: [s.slice(2)] }); }
    else out.push({ p: s });
  }
  return out;
}

/** Only https pages on medlineplus.gov may be opened. */
export const medlineUrlOk = (url) => { try { const u = new URL(url); return u.protocol === "https:" && u.hostname === "medlineplus.gov"; } catch { return false; } };

/** You → Learn's list, her stage's topics first (every shown topic is always listed once). */
export function medlineFor({ stage = "periods", ttc = false, meno = false, pcos = false } = {}, preview = MEDLINE_PREVIEW) {
  const first = stage === "preg" ? ["pregnancy", "anemia", "insomnia"]
    : stage === "peri" ? (meno ? ["menopause", "hotflashes", "insomnia", "sleepdisorders"] : ["menopause", "hotflashes", "heavybleeding", "insomnia"])
    : ttc ? ["infertility", "pregnancy", "menstruation"]
    : ["menstruation", "periodpain", "heavybleeding", "pms", "endometriosis"];
  if (pcos && !first.includes("pcos")) first.unshift("pcos");
  const shown = medlineShown(preview);
  const ids = [...first, ...MEDLINE_IDS.filter((id) => !first.includes(id))];
  return ids.map((id) => shown.find((t) => t.id === id)).filter(Boolean);
}

/** The shown topics that sit under a Learn explainer. */
export const medlineForLearn = (learnId, preview = MEDLINE_PREVIEW) => MEDLINE_WANTED.filter((w) => w.learn.includes(learnId)).map((w) => medlineOf(w.id, preview)).filter(Boolean);

/** Up to two shown topics her Ask question names (matched on this device; nothing is sent). */
export function medlineForQuestion(question, preview = MEDLINE_PREVIEW) {
  const q = String(question || "").slice(0, 500);
  if (!q.trim()) return [];
  return MEDLINE_WANTED.filter((w) => w.ask.test(q)).map((w) => medlineOf(w.id, preview)).filter(Boolean).slice(0, 2);
}

/* Words a summary must never contain: a diagnosis or instruction aimed at her. NLM's own text says things like "if you
   have heavy bleeding, talk to your provider", which is fine; these are the statements the app must never make. The import
   script refuses a topic that matches. */
export const MEDLINE_BANNED = /\b(you have (been diagnosed|endometriosis|pcos|polycystic|anemia|fibroids|insomnia|infertility)|this means you have|you (definitely|probably) have|your diagnosis is|diagnosed by (this|the) app|take \d+\s*mg)\b/i;
/* Marks of text that is not NLM's public-domain summary. */
export const MEDLINE_NOT_PD = /A\.D\.A\.M|ASHP|©|copyright|all rights reserved/i;
