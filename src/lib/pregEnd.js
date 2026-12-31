/* "My pregnancy has ended" (2026-12-24, spec §3.5q). Pure: no React, no storage, no network, no clock (callers pass
   todayIso). A leaf: it imports nothing, so lib/record.js can use its cleaner.

   The record key `pregEnd` is null or { cuts, open }:
   - cuts: the days a pregnancy ended (the date she gave, else the day she told the app), oldest first. lib/engine.js never
     counts a cycle across one and never predicts from a period on or before the last one.
   - open: the latest one while it can still be undone, or null: { at, ended, chosen, hidden, was }.
       at: the day she told the app. ended: the date she gave, or "". chosen: she has picked what to follow next (until
       then Home stays quiet). hidden: she took the row off her profile. was: the answers undo puts back.
     A new pregnancy closes it (open: null) and keeps the cuts.
   The app never asks how a pregnancy ended: the answer would change nothing it does. Nothing here is in the AI summary, the
   partner message, a report, a count, a shop tap or a link; it is in her record and in her encrypted backups. */

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isDay = (v) => {
  if (typeof v !== "string" || !ISO.test(v)) return false;
  const d = new Date(`${v}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};
export const CUTS_MAX = 20;
const text = (v) => (typeof v === "string" ? v.slice(0, 40) : null);
const cleanWas = (w) => ({ dueDate: isObj(w) && isDay(w.dueDate) ? w.dueDate : "", preg: isObj(w) ? text(w.preg) : null, stage: isObj(w) ? text(w.stage) : null, stages: isObj(w) && Array.isArray(w.stages) ? w.stages.filter((x) => typeof x === "string").slice(0, 8).map((x) => x.slice(0, 40)) : [] });

/** The stored value, cleaned: null, or { cuts, open }. */
export function cleanPregEnd(v) {
  if (!isObj(v)) return null;
  const cuts = [...new Set((Array.isArray(v.cuts) ? v.cuts : []).filter(isDay))].sort().slice(-CUTS_MAX);
  const o = v.open;
  const open = isObj(o) && isDay(o.at) && cuts.length ? { at: o.at, ended: isDay(o.ended) && o.ended <= o.at ? o.ended : "", chosen: o.chosen === true, hidden: o.hidden === true, was: cleanWas(o.was) } : null;
  return cuts.length ? { cuts, open } : null;
}
const NONE = Object.freeze([]);
export const cutsOf = (p) => (p && Array.isArray(p.cuts) ? p.cuts : NONE);
export const cutDay = (open) => open.ended || open.at;
/** The dates she may give: up to 300 days back, today at the latest. */
export function endedBounds(todayIso) {
  const d = new Date(`${todayIso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 300);
  return { min: d.toISOString().slice(0, 10), max: todayIso };
}

/** She confirmed. Returns { pregEnd, stage, stageName, answers }: what to save. `answers` is regAnswers without the due
    date and without "currently pregnant". The stage is My Cycle until she chooses, and Home stays quiet meanwhile. */
export function endPregnancy({ pregEnd = null, answers = null, ended = "", todayIso }) {
  const b = endedBounds(todayIso);
  const day = isDay(ended) && ended >= b.min && ended <= b.max ? ended : "";
  const a = isObj(answers) ? answers : null;
  const was = cleanWas(a);
  const cuts = [...new Set([...cutsOf(pregEnd), day || todayIso])].sort().slice(-CUTS_MAX);
  return {
    pregEnd: { cuts, open: { at: todayIso, ended: day, chosen: false, hidden: false, was } },
    stage: "periods", stageName: "My Cycle",
    answers: a && { ...a, dueDate: "", preg: a.preg === "Currently" ? null : a.preg ?? null, stage: a.stage === "Pregnant" ? null : a.stage ?? null, stages: Array.isArray(a.stages) ? a.stages.filter((s) => s !== "Pregnant") : [] },
  };
}
/** Undo: Pregnancy again, with the due date and answers she had. What she logged since then is untouched. */
export function undoEnd({ pregEnd, answers = null }) {
  const open = pregEnd && pregEnd.open;
  if (!open) return null;
  const cuts = cutsOf(pregEnd).filter((c) => c !== cutDay(open));
  const w = open.was, a = isObj(answers) ? answers : null;
  return { pregEnd: cuts.length ? { cuts, open: null } : null, stage: "preg", stageName: "Pregnancy", answers: a && { ...a, dueDate: w.dueDate, preg: w.preg, stage: w.stage, stages: w.stages } };
}
/** She picked what to follow next. */
export const markChosen = (p) => (p && p.open && !p.open.chosen ? { ...p, open: { ...p.open, chosen: true } } : p);
/** She took the row off her profile (undo goes with it; the cuts stay). */
export const hideEnd = (p) => (p && p.open ? { ...p, open: { ...p.open, hidden: true } } : p);
/** A new pregnancy: the earlier one can no longer be undone; no cycle is ever counted across it. */
export const closeEnd = (p) => (p && p.open ? { ...p, open: null } : p);

/** Ended, and she has not said what to follow next. */
export const isQuiet = (p, stage) => stage !== "preg" && !!(p && p.open && !p.open.chosen);
/** Pregnancy and fertility products stay out of the Shop after an ending, until she is trying to conceive or pregnant. */
export const shopQuiet = (p, { stage, ttc = false } = {}) => stage !== "preg" && !ttc && !!(p && p.open);
export const QUIET_CATEGORIES = Object.freeze(["fertility", "pregnancy"]);
/** { categories, allow } without those two needs. items: the catalogue; allow: an employer's allow-list, or null. */
export function quietShop({ categories, items, allow = null }) {
  const out = (i) => QUIET_CATEGORIES.includes(i.category) || (i.also || []).some((c) => QUIET_CATEGORIES.includes(c));
  return { categories: categories.filter((c) => !QUIET_CATEGORIES.includes(c.id)), allow: items.filter((i) => !out(i) && (!allow || allow.includes(i.id))).map((i) => i.id) };
}
/** Appointments shown outside Pregnancy: hers, without the pregnancy care roadmap's entries (kept in the record). */
export const apptsFor = (appts, stage) => (stage === "preg" ? appts : (Array.isArray(appts) ? appts : []).filter((a) => a && !a.plan));

/** AI texts saved before the ending are kept on the device but not shown or sent again; undo brings them back. */
export const setAside = (m) => (m ? { ...m, old: true } : m);
export const bringBack = (m) => { if (!m || !m.old) return m; const { old, ...rest } = m; return rest; }; // eslint-disable-line no-unused-vars

/** What she logged in pregnancy, newest first: [{ day, parts: [text] }]. labels: the pregnancy symptom names. */
export function pregEntries(pregLog, labels = {}) {
  return Object.keys(isObj(pregLog) ? pregLog : {}).filter(isDay).sort().reverse().map((day) => {
    const e = isObj(pregLog[day]) ? pregLog[day] : {};
    const parts = Object.entries(isObj(e.sym) ? e.sym : {}).filter(([k, v]) => v > 0 && labels[k]).map(([k]) => labels[k]);
    if (e.kicks > 0) parts.push(`${e.kicks} ${e.kicks === 1 ? "kick" : "kicks"}`);
    if (typeof e.note === "string" && e.note.trim()) parts.push(e.note.trim());
    return { day, parts: parts.length ? parts : [END_COPY.checkedIn] };
  });
}

/* Every sentence she sees. The care and support wording is ours, checked against the pages named in
   docs/CLINICIAN-REVIEW.md ("My pregnancy has ended") on 2026-12-30, all U.S. government. The UK lines have no such page
   behind them and are kept for safety; the register lists them for the physician. */
export const END_COPY = Object.freeze({
  row: "My pregnancy has ended",
  rowHint: "Turns off weeks, sizes and your due date.",
  title: "My pregnancy has ended",
  lead: "This turns off pregnancy tracking. You don't need to give a reason, and you can undo it.",
  private: "It stays on this device, and in an encrypted backup if you save one.",
  stopsHead: "What stops now",
  stops: Object.freeze(["Weeks, sizes and your due date", "Kick counts and pregnancy milestones", "Pregnancy reminders on this phone", "Pregnancy and fertility products in the Shop"]),
  keptHead: "What is kept",
  kept: "Nothing you logged is deleted. It moves out of sight, into this part of your profile.",
  keptAppts: "Appointments you added yourself stay under Home. Pregnancy checkups from the roadmap are hidden.",
  calendar: "If you added dates to your phone's own calendar, they stay there until you remove them.",
  dateLab: "The date it ended (optional)",
  dateHint: "Leave it empty if you'd rather not say. Solia Health then uses today.",
  confirm: "Turn off pregnancy tracking",
  cancel: "Cancel",
  done: "Pregnancy tracking is off",
  nextHead: "What should Solia Health follow now?",
  nextLead: "There's no rush. You can choose later in You → Your profile.",
  cycle: "My Cycle", cycleSub: "Periods and how you feel",
  peri: "Perimenopause", periSub: "Changing cycles, sleep and hot flashes",
  later: "Not now", laterSub: "Log how you feel, or nothing at all",
  more: "Other choices",
  period: "Predictions stay off until you log a new period. Bleeding in the first weeks may not be a period. If you log it, choose Spotting so it isn't counted as one.",
  afterRow: "Since my pregnancy ended",
  afterHint: "What you logged, support, and undo.",
  notChosen: "Not chosen yet",
  notChosenHint: "Choose what to follow whenever you like. There's no rush.",
  choose: "Choose what to follow",
  entries: "What you logged in pregnancy",
  noEntries: "You didn't log any days in pregnancy.",
  checkedIn: "Check-in",
  undo: "Undo: turn pregnancy tracking back on",
  undoHint: "Your due date and weeks come back. Anything you logged since then is kept.",
  hide: "Take this off my profile",
  hideHint: "Your entries stay in your record and backups, but this page and undo go away.",
  saidUndo: "Pregnancy tracking is back on",
  saidHide: "Taken off your profile",
  saidChosen: (name) => `${name} is on`,
  saidLater: "Okay. Choose whenever you like.",
  homeQuiet: "Here when you want it", homeQuietNote: "Log how you feel, or nothing at all.",
  homeWaiting: "No predictions for now", homeWaitingNote: "They start again after you log a new period.",
  calWaiting: "No predictions for now. They start again after you log a new period. Earlier periods aren't used.",
  careNow: "Get medical help right away for very heavy bleeding, severe pain, chest pain, trouble breathing, or if you feel faint.",
  careHead: "When to get medical help",
  careEmergency: "Call your local emergency number (911 in the US, 999 in the UK) if you have:",
  careEmergencyList: Object.freeze(["Very heavy bleeding, such as soaking through a pad in an hour or less", "Bleeding with severe belly pain, or pain in your shoulder", "Fainting, or feeling like you will", "Chest pain or trouble breathing", "Thoughts of harming yourself, and you're in danger now"]),
  careTeam: "Contact your doctor, midwife or clinic right away if you have:",
  careTeamList: Object.freeze(["A fever, or discharge that smells bad", "Bleeding that gets heavier instead of lighter, or doesn't stop", "Pain, swelling, warmth or redness in one leg", "A bad or lasting headache, changes in your vision, or vomiting", "Pain that keeps going or gets worse, or anything else that worries you"]),
  careUk: "In the UK you can also call 111 for urgent advice.",
  careFoot: "This is general information, not a diagnosis. Your care team knows you, so ask them about anything here.",
  talkHead: "Someone to talk to",
  talkLead: "Sadness and low mood can follow the end of any pregnancy. If they don't lift, or they make daily life hard, tell your care team.",
  lossHead: "If you have had a loss",
  lossLead: "These services support people after pregnancy or baby loss.",
  elsewhere: "Outside the US and UK, ask your doctor or midwife for a local support line. In an emergency, call your local emergency number.",
  source: "Sources, all U.S. government: the Office on Women's Health (“Recovering from birth”, “Pregnancy loss”, “Period problems”), the National Institute of Child Health and Human Development (“Pregnancy Loss”), the National Institute of Mental Health (“Perinatal Depression”), and MedlinePlus health topics from the National Library of Medicine.",
  sourceNote: "The wording is our own, and these offices have not reviewed or endorsed this app.",
});
/** Phone lines, US first, then UK; where each number was checked is in docs/CLINICIAN-REVIEW.md ("My pregnancy has ended").
    The maternal hotline is in both lists: NICHD names it among its pregnancy loss resources. */
const MATERNAL = Object.freeze({ id: "mmh", name: "National Maternal Mental Health Hotline", where: "US, call or text, for support during and after pregnancy", show: "1-833-852-6262", href: "tel:+18338526262" });
export const TALK_LINES = Object.freeze([
  Object.freeze({ id: "988", name: "988 Suicide & Crisis Lifeline", where: "US, call or text", show: "988", href: "tel:988" }),
  MATERNAL,
  Object.freeze({ id: "sam", name: "Samaritans", where: "UK, day or night", show: "116 123", href: "tel:116123" }),
  Object.freeze({ id: "shout", name: "Shout", where: "UK, text the word SHOUT", show: "85258", href: "sms:85258" }),
]);
export const LOSS_LINES = Object.freeze([
  MATERNAL,
  Object.freeze({ id: "muk", name: "Miscarriage UK", where: "UK helpline", show: "0303 003 6464", href: "tel:03030036464" }),
  Object.freeze({ id: "tommys", name: "Tommy's", where: "UK, for anyone affected by baby loss", show: "0800 0147 800", href: "tel:08000147800" }),
]);
/** Two of the pages the care wording rests on, under the credit. */
export const CARE_LINKS = Object.freeze([
  Object.freeze({ id: "birth", label: "Recovering from birth, on womenshealth.gov", url: "https://womenshealth.gov/pregnancy/childbirth-and-beyond/recovering-birth" }),
  Object.freeze({ id: "loss", label: "Care after a pregnancy loss, on nichd.nih.gov", url: "https://www.nichd.nih.gov/health/topics/pregnancyloss/conditioninfo/diagnosed" }),
]);
export const LOSS_LINKS = Object.freeze([
  Object.freeze({ id: "us", label: "US support after a pregnancy loss, listed on nichd.nih.gov", url: "https://www.nichd.nih.gov/health/topics/pregnancyloss/more_information/resources" }),
  Object.freeze({ id: "mis", label: "Miscarriage, on MedlinePlus.gov", url: "https://medlineplus.gov/miscarriage.html" }),
  Object.freeze({ id: "still", label: "Stillbirth, on MedlinePlus.gov", url: "https://medlineplus.gov/stillbirth.html" }),
]);
