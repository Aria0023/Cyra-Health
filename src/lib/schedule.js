/* Things with a date she plans around (2026-12-21): the pregnancy care roadmap (constants.js PRENATAL) and her
   appointments (record.js Appt), handled the same way. Pure: no React, no storage, no network.

   One model. Whatever she marks is an Appt in the record's `appts` list, on this device and in her encrypted backups only:
     - scheduled: { date, time? }            (an appointment is scheduled as soon as it has a date)
     - done:      { date, status: "done" }   (the day it happened)
     - skipped:   { date, status: "skip" }   (the day she set it aside; reversible)
   A roadmap item's entry carries `plan: <the item's id>`; at most one entry per item. Nothing is ever marked for her:
   an item with no entry is "later", "coming up", "in its window" or "not marked" by the week alone.

   Phone calendar: buildIcs makes a standard .ics file on the device, which she hands to her own calendar through the
   share sheet (lib/files.js saveFile). The event's name is "Appointment" unless she asks for the real one, because
   calendars sync to cloud accounts and shared family calendars. The app sends nothing anywhere.

   Reminders (phone only, off until she turns them on): planReminders picks what lib/notifications.js schedules on the
   phone. Their words never name the item. Done and skipped items never remind. */

import { PRENATAL, prenatalWhen } from "./constants.js";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const noon = (iso) => {
  if (!ISO.test(iso || "")) return null;
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const [y, m, day] = iso.split("-").map(Number);
  return d.getFullYear() === y && d.getMonth() + 1 === m && d.getDate() === day ? d : null;
};
const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (iso, n) => { const d = noon(iso); if (!d) return null; d.setDate(d.getDate() + n); d.setHours(12, 0, 0, 0); return isoOf(d); };

export const isTime = (v) => typeof v === "string" && HHMM.test(v);
export const PLAN_STATUSES = Object.freeze(["done", "skip"]);
export const TERM_DAYS = 280;

/* ---------- the roadmap ---------- */

/** Every roadmap item, in order. */
export const ROADMAP = Object.freeze(PRENATAL.flatMap((g) => g.items));
export const ROADMAP_IDS = Object.freeze(ROADMAP.map((m) => m.id));
export const roadmapItem = (id) => ROADMAP.find((m) => m.id === id) || null;

/* What kind of thing each item is: the small label on its card, and whether a date and a calendar entry make sense.
   "habit" (daily kick awareness) has nothing to book. */
export const KIND_LABEL = Object.freeze({ visit: "Visit", scan: "Scan", test: "Test", vaccine: "Vaccine", vitamin: "Vitamins and vaccines", habit: "Daily habit" });

/** The calendar days an item's usual window falls on for her: { from, to } (YYYY-MM-DD), from her due date.
    null with no (or a malformed) due date, and for items with no fixed weeks ("any week", after birth). */
export function windowDates(item, dueIso) {
  if (!item || !noon(dueIso) || item.from < 1 || item.to > 42) return null;
  const start = addDays(dueIso, -TERM_DAYS);
  return { from: addDays(start, item.from * 7), to: addDays(start, item.to * 7 + 6) };
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const dayMonth = (iso) => { const [, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]}`; };
/** "3–31 March", "24 February – 9 March", "28 December 2026 – 3 January 2027" or one day "3 March". */
export function rangeLabel(fromIso, toIso) {
  if (!noon(fromIso) || !noon(toIso)) return "";
  if (fromIso === toIso) return dayMonth(fromIso);
  const [fy, fm, fd] = fromIso.split("-").map(Number), [ty, tm, td] = toIso.split("-").map(Number);
  if (fy !== ty) return `${dayMonth(fromIso)} ${fy} \u2013 ${dayMonth(toIso)} ${ty}`;
  if (fm === tm) return `${fd}\u2013${td} ${MONTHS[tm - 1]}`;
  return `${dayMonth(fromIso)} \u2013 ${dayMonth(toIso)}`;
}
/** A single day, written out: "3 March 2027". */
export const dayLabel = (iso) => (noon(iso) ? `${dayMonth(iso)} ${iso.slice(0, 4)}` : "");
/** "14:30" → "2:30 pm". */
export const timeLabel = (hhmm) => { if (!isTime(hhmm)) return ""; const [h, m] = hhmm.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };

/** Her entry for a roadmap item (the latest, should an older record hold two), or null. */
export const planEntry = (appts, id) => (Array.isArray(appts) ? appts.filter((a) => a && a.plan === id).slice(-1)[0] || null : null);

/** What an entry says: "done" | "skip" | "sched" | null (no entry). */
export const entryStatus = (a) => (!a ? null : a.status === "done" ? "done" : a.status === "skip" ? "skip" : "sched");

/** A roadmap item's state: her own mark first, else where the week puts it.
    "done" | "skip" | "sched" | "now" (in its window) | "soon" (opens within 4 weeks) | "open" (its usual window has
    passed and she hasn't marked it) | "later". week null (no due date): "later" unless she marked it. */
export function itemState(item, week, entry) {
  const s = entryStatus(entry);
  if (s) return s;
  if (week == null) return "later";
  if (week >= item.from && week <= item.to) return "now";
  if (week > item.to) return "open";
  return item.from - week <= 4 ? "soon" : "later";
}

/* ---------- changing an entry (each returns a new appts list) ---------- */

const clean = (a) => { const o = { ...a }; for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === null) delete o[k]; return o; };
const without = (appts, id) => (Array.isArray(appts) ? appts : []).filter((a) => !(a && a.plan === id));

/** Mark a roadmap item. status: "done" | "skip" | "sched". date: required for done and sched (skip keeps the day she
    skipped it). Returns the list unchanged when the id or date is not usable. newId: the new entry's id. */
export function setPlan(appts, id, { status, date, time }, { todayIso, newId } = {}) {
  const item = roadmapItem(id);
  const list = Array.isArray(appts) ? appts : [];
  const day = status === "skip" ? (noon(todayIso) ? todayIso : null) : (noon(date) ? date : null);
  if (!item || !day || !["done", "skip", "sched"].includes(status)) return list;
  const prev = planEntry(list, id);
  const next = clean({
    id: prev?.id ?? newId ?? `plan-${id}`, date: day, who: prev?.who || "", note: prev?.note || item.label, plan: id,
    status: status === "sched" ? undefined : status,
    time: status === "sched" && isTime(time) ? time : undefined,
  });
  return [...without(list, id), next];
}
/** Take her mark off a roadmap item (also how a skip is undone). */
export const clearPlan = (appts, id) => without(appts, id);

/** Change one appointment by its id: { status?: "done" | "skip" | null, date?, time?: "HH:MM" | null }. */
export function setAppt(appts, apptId, patch) {
  return (Array.isArray(appts) ? appts : []).map((a) => {
    if (!a || a.id !== apptId) return a;
    const o = { ...a };
    if ("status" in patch) o.status = PLAN_STATUSES.includes(patch.status) ? patch.status : undefined;
    if ("date" in patch && noon(patch.date)) o.date = patch.date;
    if ("time" in patch) o.time = isTime(patch.time) ? patch.time : undefined;
    if (o.status) o.time = undefined; // a time belongs to something still ahead
    return clean(o);
  });
}

/** Still ahead: not done, not skipped, today or later; soonest first. */
export const upcomingAppts = (appts, todayIso) => (Array.isArray(appts) ? appts : []).filter((a) => a && !a.status && a.date >= todayIso).sort((a, b) => a.date.localeCompare(b.date) || (a.time || "").localeCompare(b.time || ""));
/** Behind her: done, or its day has passed; never the skipped ones; latest first. */
export const pastAppts = (appts, todayIso) => (Array.isArray(appts) ? appts : []).filter((a) => a && a.status !== "skip" && (a.status === "done" || a.date < todayIso)).sort((a, b) => b.date.localeCompare(a.date));
/** Skipped appointments that are not roadmap items (those show on the roadmap), latest first. */
export const skippedAppts = (appts) => (Array.isArray(appts) ? appts : []).filter((a) => a && a.status === "skip" && !a.plan).sort((a, b) => b.date.localeCompare(a.date));

/* ---------- phone calendar (.ics) ---------- */

export const DISCREET_TITLE = "Appointment";
export const DISCREET_WINDOW = "Reminder";
const esc = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
const bytes = (s) => new TextEncoder().encode(s).length;
/* RFC 5545 §3.1: lines of at most 75 octets; a longer one continues on the next line after one space. Never splits
   inside a character. */
export function foldLine(line) {
  if (bytes(line) <= 75) return line;
  const out = []; let cur = "";
  for (const ch of line) {
    if (bytes(cur + ch) > (out.length ? 74 : 75)) { out.push(cur); cur = ch; } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n ");
}
const compact = (iso) => iso.replace(/-/g, "");
const stamp = (ms) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, "0"); return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`; };

/* The event id in the file must stay the same for the same item (so adding it again replaces the old entry) but must
   not carry the item's name: a discreet entry would otherwise still say "tdap" in a field most calendars hide. */
const opaque = (s) => { let h = 0x811c9dc5; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return `e${h.toString(16).padStart(8, "0")}`; };

/** One calendar event as an .ics file's text, or null when the date is not a real day.
    - date only: an all-day event (endDate makes it run several days, both days included).
    - date + time: an hour-long event at that clock time. The time is written without a time zone ("floating"), so it
      stays 14:30 on her calendar wherever her phone is and across a clock change.
    alarm: a reminder from her own calendar the day before.
    uid: stable per item, so adding the same thing again replaces the old entry in most calendars. */
export function buildIcs({ uid, title, date, time, endDate, note = "", alarm = true, stampMs }) {
  if (!noon(date) || !Number.isFinite(stampMs)) return null;
  const end = endDate && noon(endDate) && endDate >= date ? endDate : date;
  const timed = isTime(time) && end === date;
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Solia Health//Plan//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${esc(uid)}@solia-health.app`, `DTSTAMP:${stamp(stampMs)}`];
  if (timed) {
    const [h, m] = time.split(":").map(Number);
    const endH = h + 1; // 23:xx runs to the last minute of the day rather than into tomorrow
    lines.push(`DTSTART:${compact(date)}T${time.replace(":", "")}00`, `DTEND:${compact(date)}T${endH > 23 ? "2359" : `${String(endH).padStart(2, "0")}${String(m).padStart(2, "0")}`}00`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${compact(date)}`, `DTEND;VALUE=DATE:${compact(addDays(end, 1))}`); // DTEND is the day after the last day
  }
  lines.push(`SUMMARY:${esc(title || DISCREET_TITLE)}`);
  if (note) lines.push(`DESCRIPTION:${esc(note)}`);
  lines.push("TRANSP:TRANSPARENT");
  if (alarm) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title || DISCREET_TITLE)}`, timed ? "TRIGGER:-P1D" : "TRIGGER:-PT15H", "END:VALARM"); // all-day: 9:00 the day before
  lines.push("END:VEVENT", "END:VCALENDAR");
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}
/** The file's name. Says nothing about what the event is. */
export const icsName = (date) => `solia-health-calendar-${date}.ics`;

/** The calendar event for an entry she scheduled (or for an item's window when there is no entry).
    named: she asked for the real name. → the buildIcs arguments (without stampMs), or null. */
export function calendarEvent({ entry = null, item = null, dueIso = "", named = false }) {
  const real = entry ? (entry.who || (item ? item.label : "") || (entry.plan ? roadmapItem(entry.plan)?.label : "") || entry.note || "") : item ? item.label : "";
  if (entry && noon(entry.date)) return { uid: opaque(`appt-${entry.plan || entry.id}`), title: named && real ? real : DISCREET_TITLE, date: entry.date, time: entry.time };
  const w = windowDates(item, dueIso);
  if (!w) return null;
  return { uid: opaque(`window-${item.id}`), title: named ? `${item.label} (usual window)` : DISCREET_WINDOW, date: w.from, endDate: w.to, alarm: false };
}

/* ---------- reminders (phone) ---------- */

export const PLAN_NOTIFY = Object.freeze({
  baseId: 3000, max: 12, title: "Solia Health",
  sched: "You have something planned for tomorrow.",
  opens: "Something on your care roadmap is coming into its usual time.",
  closing: "Something on your care roadmap hasn't been marked yet.",
});
const DEFAULT_AT = [18, 0];
const at = (iso, [h, m]) => { const d = noon(iso); d.setHours(h, m, 0, 0); return d.getTime(); };

/** What the phone should schedule: at most PLAN_NOTIFY.max of { id, atMs, body }, soonest first, all in the future.
    - an entry still ahead (not done, not skipped): the day before, at her reminder time;
    - a roadmap item she hasn't marked at all: the day its usual window opens, and 3 days before it closes (not for
      the daily habit, which has nothing to close).
    hm: [hour, minute] of her check-in reminder; 18:00 when she has none. stage "preg" for the roadmap part. */
export function planReminders({ on = false, appts = [], dueIso = "", stage = null, hm = null, nowMs }) {
  if (!on || !Number.isFinite(nowMs)) return [];
  const time = Array.isArray(hm) && hm.length === 2 ? hm : DEFAULT_AT;
  const out = [];
  for (const a of Array.isArray(appts) ? appts : []) {
    if (!a || a.status || !noon(a.date)) continue;
    out.push({ atMs: at(addDays(a.date, -1), time), body: PLAN_NOTIFY.sched });
  }
  if (stage === "preg" && noon(dueIso)) {
    for (const item of ROADMAP) {
      if (planEntry(appts, item.id)) continue;
      const w = windowDates(item, dueIso);
      if (!w) continue;
      out.push({ atMs: at(w.from, time), body: PLAN_NOTIFY.opens });
      if (item.kind !== "habit" && addDays(w.to, -3) > w.from) out.push({ atMs: at(addDays(w.to, -3), time), body: PLAN_NOTIFY.closing });
    }
  }
  const seen = new Set();
  return out.filter((r) => r.atMs > nowMs && !seen.has(r.atMs) && seen.add(r.atMs)) // one notification per moment, never two at once
    .sort((x, y) => x.atMs - y.atMs).slice(0, PLAN_NOTIFY.max).map((r, i) => ({ id: PLAN_NOTIFY.baseId + i, ...r }));
}

/* ---------- words ---------- */

export const PLAN_COPY = Object.freeze({
  state: Object.freeze({ done: "done", skip: "skipped", sched: "scheduled", now: "in window", soon: "coming up", open: "not marked", later: "later" }),
  usual: (item) => `Usual time: ${prenatalWhen(item).charAt(0).toLowerCase()}${prenatalWhen(item).slice(1)}`,
  forYou: (label) => `For you, that is ${label}.`,
  noDates: "Add your due date in You \u2192 Profile to see these weeks as dates.",
  wins: "Your care team's schedule wins. If they give you a different date, use theirs.",
  open: "Its usual time has passed and it isn't marked. If it happened, mark it done. If it isn't for you, skip it. If you're not sure, ask your care team at your next visit.",
  doneOn: (d) => `Done on ${d}`,
  schedOn: (d, t) => `Scheduled for ${d}${t ? ` at ${t}` : ""}`,
  skipped: "Skipped. You can bring it back any time.",
  markDone: "Mark done", schedule: "Schedule", skip: "Skip, not for me", undo: "Clear my mark", bringBack: "Bring it back",
  dateDone: "Day it was done", dateSched: "Day", time: "Time (optional)", save: "Save",
  calendar: "Add to my calendar", calendarWindow: "Add the usual window to my calendar",
  calName: "Use its real name in my calendar",
  calWhy: "Your calendar may sync to a cloud account or a shared family calendar, so the entry is called \u201cAppointment\u201d unless you tick this. Solia Health sends nothing; the file goes only where you put it.",
  calDone: "Calendar file ready. Open it to add it to your calendar.",
  calShared: "Sent to your share sheet.",
  where: "Where to get it",
  wherePlain: "From a pharmacy, or ask your care team which one suits you.",
  whereShop: "See prenatal vitamins in the Shop",
  whereNote: "A place to buy is not medical advice. Check with your care team before starting any supplement.",
  remindTitle: "Reminders for your plan",
  remindLab: "Remind me on this phone",
  remindHow: "The day before anything you schedule, and when something on your roadmap comes into its usual time or is about to pass unmarked. The words on your screen never say what it is. Done and skipped items never remind.",
  remindWeb: "Reminders for these are in the phone app. Here, use \u201cAdd to my calendar\u201d.",
  remindApptTitle: "Appointment reminders",
  remindApptHow: "The day before anything you schedule, at your check-in reminder time. The words on your screen never say what it is. Done and set-aside entries never remind.",
  remindBlocked: "Notifications are off for Solia Health, so reminders can't be set. You can allow them in this phone's Settings.",
  remindOn: "Reminders on.",
  remindOff: "Reminders off.",
  apptDone: "It happened", apptSkip: "It didn't happen", apptBack: "Put it back",
  apptSkippedHead: "Set aside",
});
