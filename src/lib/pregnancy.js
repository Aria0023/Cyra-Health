/* Pregnancy: the date maths, the week-by-week note and the timed kick count (2026-12-21). Pure: no React, no storage,
   no network. Everything the pregnancy screens say about "where she is" comes from here and from the due date she gave
   (regAnswers.dueDate, on this device and in encrypted backups only); with no due date there is no week, and the
   screens say so instead of inventing one.

   Weeks are counted the clinical way: 40 weeks (280 days) before the due date is week 0 day 0, so "22 weeks + 3 days"
   means 22 full weeks and 3 days have passed. lib/onboarding.js pregWeekFrom gives the same whole week (clamped 1–42).

   The week notes are Solia Health's own short wording of the facts in the MedlinePlus Medical Encyclopedia article
   "Fetal development" (medlineplus.gov/ency/article/002398.htm, reviewed 18 August 2025), in that article's own week
   bands. None of the article's text is copied, nothing is stated that the article does not state, and no size or
   weight is given except the one the article gives. Listed in docs/CLINICIAN-REVIEW.md "Pregnancy". */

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
  source: "Written by Solia Health from the MedlinePlus Medical Encyclopedia article \u201cFetal development\u201d (U.S. National Library of Medicine site; article reviewed 18 August 2025).",
  sourceOpen: "Open the article on MedlinePlus.gov",
  sourceLeaves: "Leaves Solia Health and opens medlineplus.gov in your browser. MedlinePlus sees that visit; nothing from your log is sent.",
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

export const FETAL_SOURCE_URL = "https://medlineplus.gov/ency/article/002398.htm";

/* [from week, to week, title, note]. The bands are the source article's own. */
export const WEEK_NOTES = Object.freeze([
  [0, 2, "Before conception", "Pregnancy is counted from the first day of your last period, so in these first two weeks you are not pregnant yet. An egg is usually released around the end of the second week."],
  [3, 3, "Conception", "A sperm and an egg meet in the fallopian tube. The fertilized egg divides into a ball of cells as it travels toward the uterus."],
  [4, 4, "Settling in", "The ball of cells reaches the uterus and attaches to its lining, which is thick and ready to nourish it."],
  [5, 5, "The major systems begin", "This is the start of the embryonic period, when all the major systems and structures develop. The brain, spinal cord and heart begin to form."],
  [6, 7, "A regular heartbeat", "Arm and leg buds start to grow, and the eyes and ears begin to form. The heart keeps growing and now beats at a regular rhythm."],
  [8, 8, "Arms and legs lengthen", "The arms and legs have grown longer, and the hands and feet begin to form. The lungs start to form."],
  [9, 9, "Elbows and toes", "The arms grow and elbows develop, and the toes can be seen. All of the essential organs have begun to grow."],
  [10, 10, "From embryo to fetus", "The facial features become more distinct and the outer ears take shape. At the end of this week the embryo is called a fetus, the name used until birth."],
  [11, 14, "A well-formed face", "The face is well formed and the eyelids close; they stay closed until about week 28. Nails appear on the fingers and toes, and your baby can make a fist."],
  [15, 18, "Moving and stretching", "Muscle and bone keep developing, and the bones become harder. Your baby begins to move and stretch, and makes sucking motions."],
  [19, 21, "First flutters", "Your baby can hear and is more active. You may feel a fluttering low in your abdomen: the first movements you can feel, called quickening."],
  [22, 22, "Movement you can feel", "Eyebrows and lashes appear, and your baby is more active as the muscles develop. You can feel your baby moving."],
  [23, 25, "Storing fat", "The bone marrow begins to make blood cells, the lower airways of the lungs develop, and your baby begins to store fat."],
  [26, 26, "Startling at sounds", "All parts of the eyes are developed, and your baby may startle at loud noises. Air sacs form in the lungs, which are not yet ready to work outside the womb."],
  [27, 30, "A fast-growing brain", "The brain grows rapidly, and the nervous system can now control some body functions. The eyelids can open and close."],
  [31, 34, "Growing quickly", "Your baby grows quickly and gains a lot of fat. The bones are fully developed but still soft, and the lungs are not yet fully mature."],
  [35, 37, "Filling out", "Your baby weighs about 5\u00bd pounds (2.5 kilograms) and keeps gaining weight. Sleeping patterns are definite, and the heart and blood vessels are complete."],
  [38, 40, "Any day now", "The fine body hair is mostly gone and the head hair is thicker. By week 40 your baby could be born any day."],
  [41, 42, "Past the due date", "A normal pregnancy lasts anywhere from 37 to 42 weeks. Your care team will talk with you about what happens from here."],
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
