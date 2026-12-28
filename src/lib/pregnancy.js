/* Pregnancy: the date maths, the week-by-week note and the timed kick count (2026-12-21). Pure: no React, no storage,
   no network. Everything the pregnancy screens say about "where she is" comes from here and from the due date she gave
   (regAnswers.dueDate, on this device and in encrypted backups only); with no due date there is no week, and the
   screens say so instead of inventing one.

   Weeks are counted the clinical way: 40 weeks (280 days) before the due date is week 0 day 0, so "22 weeks + 3 days"
   means 22 full weeks and 3 days have passed. lib/onboarding.js pregWeekFrom gives the same whole week (clamped 1–42).

   The week notes are Solia Health's own short wording of facts on two U.S. government pages, both checked on
   28 December 2026: "Stages of pregnancy" (Office on Women's Health, womenshealth.gov) and "About Pregnancy" (NICHD,
   nichd.nih.gov). They give facts at a few points (weeks 4 to 5, 8, 12, 16, 20, 24, 32, 36 and 37 to 40), so a note
   between two points says "by about week N"; nothing is stated that the pages do not state. The one weight (weeks 35
   to 37) is the Office on Women's Health's figure for 36 weeks. No licensed encyclopedia text is used or cited.
   Listed in docs/CLINICIAN-REVIEW.md "Pregnancy". */

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86400000;
const noon = (iso) => {
  if (!ISO.test(iso || "")) return null;
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const [y, m, day] = iso.split("-").map(Number);
  return d.getFullYear() === y && d.getMonth() + 1 === m && d.getDate() === day ? d : null; // "2026-02-30" is not a date
};
const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => { const x = new Date(d.getTime()); x.setDate(x.getDate() + n); x.setHours(12, 0, 0, 0); return x; };
const daysApart = (a, b) => Math.round((a - b) / DAY); // noon to noon, so a clock change never shifts a day

export const TERM_DAYS = 280;
/* The same window lib/onboarding.js dueDateBounds allows: up to two weeks past the due date, up to 40 weeks ahead. */
const OVER_MAX = 14;

/** The estimated due date from the first day of her last period: that day + 280 days. null when the day is malformed,
    in the future, or so long ago that the due date would be more than two weeks past. */
export function dueFromLmp(lmpIso, todayIso) {
  const lmp = noon(lmpIso), today = noon(todayIso);
  if (!lmp || !today) return null;
  const since = daysApart(today, lmp);
  if (since < 0 || since > TERM_DAYS + OVER_MAX) return null;
  return isoOf(addDays(lmp, TERM_DAYS));
}

/** The last-period date input's bounds: 42 weeks ago to today. */
export function lmpBounds(todayIso) {
  const t = noon(todayIso) || new Date(new Date().setHours(12, 0, 0, 0));
  return { min: isoOf(addDays(t, -(TERM_DAYS + OVER_MAX))), max: isoOf(t) };
}

export const trimesterName = (week) => (week < 13 ? "first" : week < 28 ? "second" : "third");

/** Where she is on a given day, from her due date. null when either date is malformed or the due date is outside the
    allowed window (more than 40 weeks ahead, more than two weeks past).
    { days, week, day, trimester, left, leftWeeks, leftDays, over }: days = full days of pregnancy so far (0–294),
    week + day = days as weeks and days, left = days to the due date (0 once it has passed), over = days past it. */
export function pregProgress(dueIso, todayIso) {
  const due = noon(dueIso), today = noon(todayIso);
  if (!due || !today) return null;
  const d = daysApart(due, today);
  if (d > TERM_DAYS || d < -OVER_MAX) return null;
  const days = TERM_DAYS - d;
  const week = Math.floor(days / 7);
  const left = Math.max(0, d);
  return { days, week, day: days % 7, trimester: trimesterName(week), left, leftWeeks: Math.floor(left / 7), leftDays: left % 7, over: Math.max(0, -d) };
}

const n = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
/** "22 weeks + 3 days" (always both parts, so the line never changes shape). */
export const weeksDaysLabel = (p) => (p ? `${n(p.week, "week")} + ${n(p.day, "day")}` : "");
/** "17 weeks and 4 days to go", "4 days to go", "Due today", or "3 days past your due date". */
export function toGoLabel(p) {
  if (!p) return "";
  if (p.over > 0) return `${n(p.over, "day")} past your due date`;
  if (p.left === 0) return "Due today";
  const parts = [p.leftWeeks > 0 ? n(p.leftWeeks, "week") : "", p.leftDays > 0 ? n(p.leftDays, "day") : ""].filter(Boolean);
  return `${parts.join(" and ")} to go`;
}

export const PREG_COPY = Object.freeze({
  noDueTitle: "Your pregnancy",
  noDue: "Add your due date to see your week. Without it, Solia Health doesn't guess.",
  noDueWhere: "You → Profile → About you → Your pregnancy",
  addDue: "Add my due date",
  trimester: (name) => `${name.charAt(0).toUpperCase()}${name.slice(1)} trimester`,
  over: "A pregnancy can run to 42 weeks. Your care team will plan the next steps with you.",
  thisWeek: "This week",
  noteFoot: "General information about how a pregnancy usually develops. Every pregnancy is different, and your care team knows yours.",
  source: "Written by Solia Health from \u201cStages of pregnancy\u201d (Office on Women's Health, U.S. Department of Health and Human Services) and \u201cAbout Pregnancy\u201d (National Institute of Child Health and Human Development, U.S. National Institutes of Health), both checked on 28 December 2026. Neither has reviewed or endorsed this app.",
  sourceOpen: "Open \u201cStages of pregnancy\u201d on womenshealth.gov",
  sourceLeaves: "Leaves Solia Health and opens womenshealth.gov or nichd.nih.gov in your browser. That site sees the visit; nothing from your log is sent.",
  dueEstimate: "This is an estimate. If your midwife or doctor gives you a date, from a scan for example, use theirs.",
  lmpToggle: "Work it out from my last period",
  lmpLabel: "First day of your last period",
  lmpResult: (date) => `Estimated due date: ${date}`,
  lmpHow: "Counted as 40 weeks (280 days) from that day. Only the due date is kept.",
  lmpBad: "That date doesn't give a due date in range. Check it, or enter your due date above.",
  kickLead: "Some care teams ask you to time how long it takes to feel 10 movements. Count the way your own midwife or doctor showed you.",
  kickWarn: "If your baby's movements slow down, stop or change from their usual pattern, call your maternity unit or care team straight away. Don't wait until tomorrow, and never rely on this counter to tell you that all is well.",
  kickStart: "Time 10 movements",
  kickStop: "Stop timing",
  kickRunning: (count, mins) => `${count} of 10 · ${n(mins, "minute")}`,
  kickHint: "Tap Kick! each time you feel a movement.",
  kickDone: (s) => (s.n >= KICK_TARGET ? `10 movements in ${n(s.mins, "minute")}` : `${n(s.n, "movement")} in ${n(s.mins, "minute")} (stopped early)`),
  kickTimed: "Timed today",
  kickKeep: "Kept with today as you tap.",
  kickSaved: "Every tap is saved on this device as you go. You can come back and add more all day.",
  kickUndo: "Undo last tap",
  kickOpen: "Open the full pregnancy log",
});

export const FETAL_SOURCE_URL = "https://womenshealth.gov/pregnancy/youre-pregnant-now-what/stages-pregnancy";

/* [from week, to week, title, note]. The bands are Solia Health's own, set around the points the source pages give. */
export const WEEK_NOTES = Object.freeze([
  [0, 2, "Before conception", "Pregnancy is counted from the first day of your last period, so the count starts before conception. That is why your week number is higher than the time since you conceived."],
  [3, 3, "Conception", "A sperm and an egg meet, and the fertilized egg travels through the fallopian tube to the uterus."],
  [4, 4, "Settling in", "The fertilized egg settles into the wall of the uterus. It is a cluster of cells that will later form the fetus and the placenta."],
  [5, 5, "The first structures", "The brain and spinal cord have begun to form, the heart is beginning to form, and small buds appear where the arms and legs will be."],
  [6, 7, "Early shapes", "The brain, spinal cord and heart have begun to form, and arm and leg buds have appeared. By about week 8 the heart beats with a regular rhythm."],
  [8, 8, "Arms and legs lengthen", "All the major organs and outer body structures have begun to form. The arms and legs are growing longer, and the heart beats with a regular rhythm."],
  [9, 10, "From embryo to fetus", "From the end of week 8 the embryo is called a fetus. The umbilical cord can be clearly seen, and the major organs have begun to form."],
  [11, 14, "Making a fist", "Nerves and muscles begin to work together, and by about week 12 your baby can make a fist. The eyelids close; they stay closed until about week 28."],
  [15, 18, "Muscle and bone", "Muscle and bone keep forming, and the skeleton becomes more complete. The skin is nearly see-through, and your baby makes sucking motions."],
  [19, 21, "First flutters", "By about week 20 your baby can hear and swallow, and is more active. You may begin to feel movement, perhaps as a slight fluttering."],
  [22, 22, "Movement you can feel", "Your baby is more active, and you may be able to feel movement. The eyebrows, eyelashes and nails have formed."],
  [23, 25, "Storing fat", "The bone marrow begins to make blood cells, taste buds form, and your baby stores fat. The lungs are formed but do not work yet."],
  [26, 26, "Asleep and awake", "Your baby sleeps and wakes regularly, and the startle reflex has developed. The eyelids stay closed until about week 28."],
  [27, 30, "Eyes that open", "The eyelids can open from about week 28. By about week 32 the eyes open and close and sense changes in light."],
  [31, 34, "Growing quickly", "Your baby gains weight quickly. The bones are formed but still soft. The lungs are not fully formed, but practice breathing movements occur."],
  [35, 37, "Filling out", "Body fat increases. At about 36 weeks a typical weight is 6 to 6\u00bd pounds (2.7 to 2.9 kilograms), and babies vary."],
  [38, 40, "Close to the due date", "From 39 weeks a pregnancy is called full term, and your baby's organs are ready to work on their own. Most babies are head down for birth."],
  [41, 42, "Past the due date", "Week 41 is called late term, and 42 weeks or more is called post term. Your care team will talk with you about what happens from here."],
]);

/** The note for a whole week of pregnancy (0–42): { title, text, from, to }, or null outside that range. */
export function weekNote(week) {
  if (!Number.isInteger(week)) return null;
  const row = WEEK_NOTES.find(([from, to]) => week >= from && week <= to);
  return row ? { from: row[0], to: row[1], title: row[2], text: row[3] } : null;
}
/** "Week 22" or "Weeks 23 to 25": the span a note covers. */
export const noteSpan = (note) => (note ? (note.from === note.to ? `Week ${note.from}` : `Weeks ${note.from} to ${note.to}`) : "");

/* The timed kick count: how long it took to feel 10 movements. A session is { at: "HH:MM", n: 1–10, mins: 0–720 }
   (n < 10 when she stopped early). At most KICK_SESSIONS_MAX a day; kept with the day's entry (PregEntry.kickSessions). */
export const KICK_TARGET = 10;
export const KICK_SESSIONS_MAX = 8;
const KICK_MINS_MAX = 720;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Is this a well-formed saved session? */
export const isKickSession = (s) => s !== null && typeof s === "object" && !Array.isArray(s)
  && typeof s.at === "string" && HHMM.test(s.at)
  && Number.isInteger(s.n) && s.n >= 1 && s.n <= KICK_TARGET
  && Number.isInteger(s.mins) && s.mins >= 0 && s.mins <= KICK_MINS_MAX;

/** A clean list of sessions (a new array; malformed ones dropped, at most KICK_SESSIONS_MAX, the latest kept). */
export const cleanKickSessions = (v) => (Array.isArray(v) ? v.filter(isKickSession).map((s) => ({ at: s.at, n: s.n, mins: s.mins })).slice(-KICK_SESSIONS_MAX) : []);

/** Whole minutes a running count has taken so far (0 when the clock went backwards). */
export const kickMinutes = (run, nowMs) => (run && Number.isFinite(run.start) && Number.isFinite(nowMs) ? Math.min(KICK_MINS_MAX, Math.max(0, Math.floor((nowMs - run.start) / 60000))) : 0);

/** The session a running count { start (ms), n } becomes when it ends at nowMs; null when nothing was counted. */
export function kickSessionFrom(run, nowMs) {
  if (!run || !Number.isFinite(run.start) || !Number.isInteger(run.n) || run.n < 1) return null;
  const d = new Date(run.start);
  const at = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return { at, n: Math.min(KICK_TARGET, run.n), mins: kickMinutes(run, nowMs) };
}

/* Kicks save as she taps (2026-12-21). Today's tally { day, n, sessions?, run? } is the day's truth between taps and is
   persisted with the record, so a running timed count ({ start (ms), n: 0–9 }) survives closing the app. The helpers
   below are pure: each returns a new tally. `seed` ({ n, sessions }) is what today's saved entry already holds, used
   when there is no tally for the day yet. */
export const isKickRun = (r) => r !== null && typeof r === "object" && !Array.isArray(r)
  && Number.isFinite(r.start) && r.start > 0 && Number.isInteger(r.n) && r.n >= 0 && r.n < KICK_TARGET;
const tallyFor = (t, day, seed) => {
  if (t && t.day === day) return t;
  const sessions = cleanKickSessions(seed?.sessions);
  return { day, n: Number.isInteger(seed?.n) && seed.n > 0 ? seed.n : 0, ...(sessions.length ? { sessions } : {}) };
};
const withSession = (t, s) => (s ? { ...t, sessions: cleanKickSessions([...(t.sessions || []), s]) } : t);
/** One more movement: the day's count goes up, and so does a running timed count (which ends at KICK_TARGET). */
export function kickAdd(t, day, nowMs, seed = null) {
  const cur = tallyFor(t, day, seed);
  const { run, ...rest } = cur;
  const next = { ...rest, n: cur.n + 1 };
  if (!isKickRun(run)) return next;
  const r = { start: run.start, n: run.n + 1 };
  return r.n >= KICK_TARGET ? withSession(next, kickSessionFrom(r, nowMs)) : { ...next, run: r };
}
/** Take back the last tap (never below 0; a running timed count steps back too). A count that already ended stays. */
export function kickUndo(t, day, seed = null) {
  const cur = tallyFor(t, day, seed);
  if (cur.n <= 0) return cur;
  const next = { ...cur, n: cur.n - 1 };
  if (isKickRun(cur.run) && cur.run.n > 0) next.run = { start: cur.run.start, n: cur.run.n - 1 };
  return next;
}
/** Start timing 10 movements now (a count already running is left as it is). */
export function kickStart(t, day, nowMs, seed = null) {
  const cur = tallyFor(t, day, seed);
  return isKickRun(cur.run) ? cur : { ...cur, run: { start: nowMs, n: 0 } };
}
/** Stop timing: what was counted becomes a session (nothing counted, nothing kept). */
export function kickStop(t, day, nowMs, seed = null) {
  const cur = tallyFor(t, day, seed);
  const { run, ...rest } = cur;
  return isKickRun(run) ? withSession(rest, kickSessionFrom(run, nowMs)) : rest;
}
/** The day's entry with the tally's kicks written into it. With no entry yet, a kick-only entry ({ sym: {}, scales: {} }).
    The rest of an existing entry is untouched. */
export function kickEntry(entry, tally) {
  const base = entry && typeof entry === "object" ? { ...entry } : { sym: {}, scales: {} };
  const sessions = cleanKickSessions(tally?.sessions);
  base.kicks = Number.isInteger(tally?.n) && tally.n > 0 ? tally.n : 0;
  if (sessions.length) base.kickSessions = sessions; else delete base.kickSessions;
  return base;
}
/** A tally left from an earlier day is written into that day's entry (so kicks she never "saved" are still in her log)
    and the log is returned; a tally for today or later, or with nothing in it, changes nothing (the same object back).
    A count still running from that day is not kept: nobody was timing it. */
export function foldKickTally(pregLog, tally, todayIso) {
  const log = pregLog && typeof pregLog === "object" ? pregLog : {};
  if (!tally || typeof tally.day !== "string" || !(tally.day < todayIso)) return log;
  const sessions = cleanKickSessions(tally.sessions);
  if (!(tally.n > 0) && !sessions.length) return log;
  const prev = log[tally.day];
  // Never lower what that day already holds (an older tally can arrive with a restored backup).
  const n = Math.max(Number.isInteger(prev?.kicks) ? prev.kicks : 0, Number.isInteger(tally.n) ? tally.n : 0);
  return { ...log, [tally.day]: kickEntry(prev, { n, sessions: sessions.length ? sessions : prev?.kickSessions }) };
}

/* A stored tally as the app takes it back at start: the day and count, plus the day's timed counts
   and a timed count still running when they are well-formed. Anything else reads as no tally. */
export const cleanKickTally = (v) => {
  if (!v || typeof v !== "object" || typeof v.day !== "string" || !Number.isInteger(v.n) || v.n < 0) return null;
  const out = { day: v.day, n: v.n };
  const sessions = cleanKickSessions(v.sessions);
  if (sessions.length) out.sessions = sessions;
  if (isKickRun(v.run)) out.run = { start: v.run.start, n: v.run.n };
  return out;
};
