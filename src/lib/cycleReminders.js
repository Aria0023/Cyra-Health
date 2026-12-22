/* Cycle reminders (owner request 2026-12-22; spec §3.5o): three optional reminders, each off until she turns it on
   in You → Check-ins and reminders.
     period   a few days before the first likely day of her next period;
     fertile  a few days before her estimated fertile window begins (My Cycle and Trying to Conceive only);
     pill     every day at her time, while About you says Pill (the same rule as the daily pill check).
   Pure: this file decides WHAT is due and WHEN from the prediction the app already shows (engine.js predict()); it
   never predicts anything itself. lib/notifications.js hands the result to the phone's own scheduler
   (LocalNotifications); the web app has no closed-app reminder (a web push would have to send a date to a server), so
   there the same reminders are notes on Home when she opens Solia (homeNotes), which the phone shows as well.
   Privacy: nothing here is sent anywhere. The words on the lock screen say nothing about her body ("A note from
   Solia.") unless she ticks "Show what it's about on the lock screen".
   Never pregnancy, never after menopause (predict() gives no prediction there); the fertile reminder is never worded
   as safe or unsafe and always carries "not contraception". */
import { addDays, daysBetween, fmt, periodHead } from "./engine.js";

export const CYCLE_KINDS = Object.freeze(["period", "fertile", "pill"]);
export const PERIOD_AHEAD = Object.freeze([1, 2, 3, 5]);
export const FERTILE_AHEAD = Object.freeze([1, 2, 3]);
export const DEFAULT_TIME = "09:00";
export const CYCLE_REMIND_DEFAULT = Object.freeze({
  period: Object.freeze({ on: false, days: 2, time: DEFAULT_TIME }),
  fertile: Object.freeze({ on: false, days: 1, time: DEFAULT_TIME }),
  pill: Object.freeze({ on: false, time: DEFAULT_TIME }),
  detail: false,
});
/** Notification ids on the phone: one period, one fertile, one repeating pill. */
export const CYCLE_NOTIFY = Object.freeze({ period: 4000, fertile: 4001, pill: 4020, title: "Solia Health", discreet: "A note from Solia." });
export const CYCLE_NOTIFY_IDS = Object.freeze([CYCLE_NOTIFY.period, CYCLE_NOTIFY.fertile, CYCLE_NOTIFY.pill]);

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isTime = (v) => typeof v === "string" && TIME.test(v);
const hm = (t) => (isTime(t) ? t.split(":").map(Number) : [9, 0]);
const at = (iso, t) => { const [h, m] = hm(t); const d = new Date(iso + "T12:00:00"); d.setHours(h, m, 0, 0); return d.getTime(); };
const plural = (n) => (n === 1 ? "1 day" : `${n} days`);

/** A stored value made safe: unknown shapes fall back to the defaults (everything off). */
export function cleanCycleRemind(v) {
  const o = v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const D = CYCLE_REMIND_DEFAULT;
  const one = (k, ahead) => {
    const s = o[k] && typeof o[k] === "object" ? o[k] : {};
    const out = { on: s.on === true, time: isTime(s.time) ? s.time : D[k].time };
    if (ahead) out.days = ahead.includes(s.days) ? s.days : D[k].days;
    return out;
  };
  const p = one("period", PERIOD_AHEAD), f = one("fertile", FERTILE_AHEAD), pill = one("pill", null);
  return { period: { on: p.on, days: p.days, time: p.time }, fertile: { on: f.on, days: f.days, time: f.time }, pill, detail: o.detail === true };
}

/** Which of the three exist for her: { period, fertile, pill }. `hasPred`: predict() gives a prediction today. */
export function cycleRemindOffered({ stage, isMeno = false, contra = null } = {}) {
  const cyc = (stage === "periods" || stage === "peri") && !isMeno;
  return { period: cyc, fertile: stage === "periods", pill: cyc && contra === "Pill" };
}

/** The words. `short` goes on the lock screen only when she ticked the detail box; Home uses `note`. */
export const CYCLE_REMIND_COPY = Object.freeze({
  group: "Cycle reminders",
  intro: "Three optional reminders. Each is off until you turn it on.",
  period: "Period coming", periodSub: "A few days before the first likely day of your next period.",
  fertile: "Fertile window", fertileSub: "Before your estimated fertile window begins. An estimate, not contraception.",
  pill: "Daily pill", pillSub: "Every day at the time you choose. Shown because About you says Pill.",
  time: "Time", ahead: "How long before",
  aheadOpt: (n) => (n === 1 ? "1 day before" : `${n} days before`),
  detail: "Show what it's about on the lock screen",
  detailSub: "Off: the reminder only says \"A note from Solia.\" On: it says what it is about, and anyone who sees your screen can read it.",
  phone: "Solia asks this phone to show these. They are worked out and kept on this phone; no server is involved. Period and fertile-window reminders are set again each time you open Solia, from the dates it shows you.",
  web: "In a browser these appear as notes on Home when you open Solia. A reminder while Solia is closed would mean sending a date to a server, so the browser version doesn't have one. The phone app does, without a server.",
  noPred: "Solia has no period estimate right now, so there is nothing to time yet. It starts once there is one.",
  on: "Reminder on", off: "Reminder off", blocked: "Notifications are off for Solia on this phone, so the reminder will only show on Home. You can allow them in your phone's settings.",
  notesTitle: "Reminders",
  pillNote: "Today's pill isn't marked yet.", pillGo: "Open today's check-in",
  fertileNote: (iso) => `Your estimated fertile window begins around ${fmt(iso)}. An estimate, not contraception.`,
  short: Object.freeze({
    period: (n) => `Your period is likely in about ${plural(n)}. An estimate.`,
    fertile: (n) => `Your estimated fertile window begins in about ${plural(n)}. An estimate, not contraception.`,
    pill: "Time for today's pill.",
  }),
});

/** What the phone should schedule: { once: [{ id, kind, atMs, body }], daily: { id, hour, minute, body } | null }.
    once holds only moments still in the future. Dates come from `pred` (predict()); without one there is nothing
    for period or fertile. */
export function cycleReminders({ prefs, pred = null, stage = null, isMeno = false, contra = null, nowMs } = {}) {
  const p = cleanCycleRemind(prefs);
  const offered = cycleRemindOffered({ stage, isMeno, contra });
  const say = (kind, n) => (p.detail ? (kind === "pill" ? CYCLE_REMIND_COPY.short.pill : CYCLE_REMIND_COPY.short[kind](n)) : CYCLE_NOTIFY.discreet);
  const once = [];
  if (pred && Number.isFinite(nowMs)) {
    if (offered.period && p.period.on && pred.state === "upcoming" && pred.fromIso) {
      const atMs = at(addDays(pred.fromIso, -p.period.days), p.period.time);
      if (atMs > nowMs) once.push({ id: CYCLE_NOTIFY.period, kind: "period", atMs, body: say("period", p.period.days) });
    }
    if (offered.fertile && p.fertile.on && pred.fertileFromIso) {
      const atMs = at(addDays(pred.fertileFromIso, -p.fertile.days), p.fertile.time);
      if (atMs > nowMs) once.push({ id: CYCLE_NOTIFY.fertile, kind: "fertile", atMs, body: say("fertile", p.fertile.days) });
    }
  }
  const [hour, minute] = hm(p.pill.time);
  const daily = offered.pill && p.pill.on ? { id: CYCLE_NOTIFY.pill, hour, minute, body: say("pill") } : null;
  return { once, daily };
}

/** The notes Home shows today: [{ kind, text, action? }]. In the app she sees the detail (she opened it herself).
    period: from `days` before the first likely day until that day; fertile: from `days` before the window begins
    until it begins; pill: from her time today until today's pill check has an answer. nowHm: "HH:MM" local. */
export function homeNotes({ prefs, pred = null, stage = null, isMeno = false, contra = null, todayIso, pillToday = null, nowHm = "00:00" } = {}) {
  const p = cleanCycleRemind(prefs);
  const offered = cycleRemindOffered({ stage, isMeno, contra });
  const out = [];
  if (pred && typeof todayIso === "string") {
    if (offered.period && p.period.on && pred.state === "upcoming" && pred.fromIso) {
      const left = daysBetween(todayIso, pred.fromIso);
      if (left > 0 && left <= p.period.days) out.push({ kind: "period", text: `${periodHead(pred)}.` });
    }
    if (offered.fertile && p.fertile.on && pred.fertileFromIso) {
      const left = daysBetween(todayIso, pred.fertileFromIso);
      if (left > 0 && left <= p.fertile.days) out.push({ kind: "fertile", text: CYCLE_REMIND_COPY.fertileNote(pred.fertileFromIso) });
    }
  }
  if (offered.pill && p.pill.on && !pillToday && isTime(nowHm) && nowHm >= p.pill.time) out.push({ kind: "pill", text: CYCLE_REMIND_COPY.pillNote, action: "checkin" });
  return out;
}

/** Record rule (lib/record.js RULES.cycleRemind): absent, or exactly what cleanCycleRemind would keep. */
export const validateCycleRemind = (v, p, show = JSON.stringify) => (v === undefined || JSON.stringify(v) === JSON.stringify(cleanCycleRemind(v)) ? [] : [`${p}: expected { period: { on, days, time }, fertile: { on, days, time }, pill: { on, time }, detail }, got ${show(v)}`]);
