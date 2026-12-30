/* Anonymous usage counts (2026-12-17, docs/plans/email-list-usage.md Feature 2; backend module usage). An OPT-IN, off for
   everyone until she turns on "Share anonymous usage counts" in You → Privacy & your data (record key usageOn, device-only,
   never in a backup), and only in a build with a server and the `usage` flag (lib/features.js, off by default).

   What is sent, at most once a local day, and never on the day the places were opened: POST <server>/api/usage/daily with
   EXACTLY the object usageBody() returns, which is also exactly what the "See exactly what would be sent" sheet shows:
     { v: 1, platform: "ios"|"android"|"web", version: BUILD_STAMP, plan: "free"|"pro", areas: [ids from USAGE_AREAS] }
   areas are the places opened on ONE earlier local day: the five tabs and the You pages in USAGE_AREAS, the Pro sheet,
   the feedback sheet (opened, not sent) and the header's Settings sheet, sorted in USAGE_AREAS order (never in the order
   she opened them). Nothing else, ever: no style, light or dark, language, install age or date, life stage, module, log,
   Home card, Learn or practice, Shop or its categories, AI use, device or source, organization, partner share, account,
   email, token or id. plan is only "free" or "pro" (guest, trial and ended would tell how recently she started).
   The request carries no cookie (credentials "omit"), no sign-in token or other header of ours, no referrer, and isn't
   cached (cache "no-store"); keepalive lets it finish while the app closes. A failure is ignored: those counts are lost.

   Pure: the only import is BUILD_STAMP (lib/about.js, itself import-free), so Node can load it; the caller passes the
   build's facts and her record values. Scheduling lives in App.jsx (flushUsage): from the once-per-launch and the
   became-visible hooks, inside a Web Lock, the send day is written to the record BEFORE the request. Turning the
   switch off is written at once, and the app says "Nothing more will be sent" only once that is stored (2026-12-30). */
import { BUILD_STAMP } from "./about.js";

export const USAGE_PATH = "/api/usage/daily";
/** The only places that can be counted, in the order the body lists them. Tab level and You pages only. */
export const USAGE_AREAS = Object.freeze(["home", "body", "mind", "patterns", "you", "profile", "privacy", "ai", "plan", "app", "help", "pro", "feedback", "settings"]);
export const USAGE_PLATFORMS = Object.freeze(["ios", "android", "web"]);
export const USAGE_PLANS = Object.freeze(["free", "pro"]);
export const USAGE_KEYS = Object.freeze(["v", "platform", "version", "plan", "areas"]);
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (d) => typeof d === "string" && DAY_RE.test(d);

/** The app's plan badge key (lib/planBadge.js: pro | guest | trial | ended | free) → "pro" or "free"; nothing finer. */
export const usagePlan = (key) => (key === "pro" ? "pro" : "free");

/** A list of area ids → the same ids, de-duplicated and in USAGE_AREAS order, or null when any is unknown or too many. */
export function cleanAreas(areas) {
  if (!Array.isArray(areas) || areas.length > USAGE_AREAS.length * 4) return null;
  if (areas.some((a) => !USAGE_AREAS.includes(a))) return null;
  return USAGE_AREAS.filter((a) => areas.includes(a));
}

/** The exact request body, or null when anything is unknown. version is always this build's stamp. */
export function usageBody({ platform, plan, areas } = {}) {
  if (!USAGE_PLATFORMS.includes(platform) || !USAGE_PLANS.includes(plan)) return null;
  const list = cleanAreas(areas);
  if (!list) return null;
  return { v: 1, platform, version: BUILD_STAMP, plan, areas: list };
}

/** The record's usageDays, cleaned: { day, areas, prev: null | { day, areas } } (prev = an earlier day not sent yet). */
export function cleanUsageDays(v) {
  if (!v || typeof v !== "object" || Array.isArray(v) || !isDay(v.day)) return null;
  const areas = cleanAreas(v.areas) || [];
  const p = v.prev;
  const prev = p && typeof p === "object" && isDay(p.day) && p.day < v.day ? { day: p.day, areas: cleanAreas(p.areas) || [] } : null;
  return { day: v.day, areas, prev: prev && prev.areas.length ? prev : null };
}

/** Notes that `id` was opened on `today` (a local YYYY-MM-DD). An id outside USAGE_AREAS changes nothing. A new day
    keeps the last day's places as prev (only the latest unsent day is kept). Returns the same object when nothing changed. */
export function noteArea(days, id, today) {
  if (!USAGE_AREAS.includes(id) || !isDay(today)) return days;
  const cur = cleanUsageDays(days);
  if (cur && cur.day === today) return cur.areas.includes(id) ? days : { ...cur, areas: cleanAreas([...cur.areas, id]) };
  if (cur && cur.day > today) return days; // the clock went back: nothing is noted until it catches up
  const prev = cur && cur.areas.length ? { day: cur.day, areas: cur.areas } : cur?.prev || null;
  return { day: today, areas: [id], prev };
}

/** The places of the latest earlier day that hasn't been sent: { day, areas } or null. */
export function usagePending(days, today) {
  const cur = cleanUsageDays(days);
  if (!cur || !isDay(today)) return null;
  if (cur.day < today) return cur.areas.length ? { day: cur.day, areas: cur.areas } : null;
  return cur.prev;
}

/** Whether a message is due now: her switch on, a pending earlier day, and nothing sent yet today or for that day. */
export function usageDue({ on = false, lastSend = null, today, days } = {}) {
  if (on !== true || !isDay(today) || lastSend === today) return false;
  const p = usagePending(days, today);
  if (!p) return false;
  return !isDay(lastSend) || p.day >= lastSend;
}

/** usageDays once the pending day was sent (or dropped): only today's places stay. */
export function usageAfterSend(days, today) {
  const cur = cleanUsageDays(days);
  if (!cur || cur.day < today) return null;
  return { day: cur.day, areas: cur.areas, prev: null };
}

/** The record with her switch turned on or off. Off also forgets the places noted. */
export const usageSwitched = (rec, on) => (on === true ? { ...rec, usageOn: true } : { ...rec, usageOn: false, usageDays: null });

/** A record about to be saved, made from a copy read or taken earlier: when the switch is off by now (`on`), it is stored
    as off with no places noted, so a save that started before she turned it off can't bring either back. Otherwise the same
    object. */
export const usageKept = (rec, on) => (on !== true && (rec?.usageOn === true || rec?.usageDays) ? usageSwitched(rec, false) : rec);

/** The stored record → { areas, rec } when a message is due (rec = the record to store BEFORE sending), else null. */
export function usageClaim(rec, today) {
  if (!rec || !usageDue({ on: rec.usageOn, lastSend: rec.usageLastSend ?? null, today, days: rec.usageDays })) return null;
  return { areas: usagePending(rec.usageDays, today).areas, rec: { ...rec, usageLastSend: today, usageDays: usageAfterSend(rec.usageDays, today) } };
}

/** What the preview shows: the pending day if there is one, else today's places so far plus `extra` (where she is now). */
export function previewAreas(days, today, extra = []) {
  const p = usagePending(days, today);
  if (p) return p.areas;
  const cur = cleanUsageDays(days);
  const base = cur && cur.day === today ? cur.areas : [];
  return cleanAreas([...base, ...extra.filter((a) => USAGE_AREAS.includes(a))]) || [];
}

/** The preview's plain-words rows, in the body's own order: [key, label, value]. Every key of the body has a row. */
export function usageRows(body) {
  if (!body) return [];
  const L = USAGE_COPY.fields;
  return Object.keys(body).map((k) => [k, L[k] || k, k === "areas" ? (body.areas.length ? body.areas.map((a) => USAGE_COPY.areaNames[a] || a).join(", ") : USAGE_COPY.noAreas) : String(body[k])]);
}

/** Sends one message. → Promise<boolean> (true when the server took it). Never throws. */
export async function sendUsage(body, { base = "", fetchImpl = globalThis.fetch } = {}) {
  if (!body || !base || typeof fetchImpl !== "function") return false;
  try {
    const r = await fetchImpl(`${base}${USAGE_PATH}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", keepalive: true });
    return !!(r && r.ok);
  } catch { return false; }
}

export const USAGE_COPY = Object.freeze({
  title: "Anonymous usage counts",
  name: "Share anonymous usage counts",
  hint: "Off unless you turn it on. Once a day at most: which main screens of Solia Health were opened on the last earlier day you used the app, the app version, web, iOS or Android, and Free or Pro. Nothing you log.",
  previewBtn: "See exactly what would be sent",
  sheetTitle: "What usage counts send",
  sheetLead: "Exactly this, at most once a day, and only while this is on:",
  plainLab: "In plain words",
  exactLab: "Exactly as sent",
  foot: "Nothing else: nothing from your log, no life stage, no style, theme or language, no date, no account, device id or sign-in, so Solia Health can't tell who sent it. Like any request, it shows your device's internet address and app or browser type; Solia Health's code uses the address only in memory, to limit repeated requests, and doesn't keep it.",
  kept: "Solia Health's server adds one to each total for the day it arrives and keeps only those daily totals, for 400 days. It doesn't keep the message itself. Nobody sees a total under 10, other totals are shown rounded to the nearest 5, and any total that could be used to work out a hidden one is hidden too.",
  turnOn: "Turn on",
  notNow: "Not now",
  close: "Close",
  onSaid: "Anonymous usage counts are on. The first one goes out on a later day.",
  offSaid: "Anonymous usage counts are off. Nothing more will be sent.",
  offUnsaved: "Usage counts are off, but Solia Health couldn't save that, so they could turn back on next time. Turn them on, then off again.",
  noAreas: "none yet",
  fields: Object.freeze({ v: "Message format", platform: "Platform (web, ios or android)", version: "App version", plan: "Plan (free or pro)", areas: "Places opened that day" }),
  areaNames: Object.freeze({ home: "Home", body: "Body", mind: "Mind", patterns: "Patterns", you: "You", profile: "Your profile", privacy: "Privacy & your data", ai: "Solia Health's AI", plan: "Plan & account", app: "App settings", help: "Help & about", pro: "The Pro sheet", feedback: "The feedback sheet (opened)", settings: "The Settings sheet" }),
  // the privacy dashboard's row (lib/privacyFlows.js)
  flowName: "Anonymous usage counts",
  flowLine: "Once a day at most, while it's on: which main screens were opened on the last earlier day you used the app, the app version, web, iOS or Android, and Free or Pro. No account, device id, date or anything you log goes with it.",
  flowDetail1: "You see exactly what would be sent before you turn it on, in You → Privacy & your data. The request is sent without a cookie, a sign-in token or a referrer, even when you're signed in.",
  flowDetail2: "Solia Health's server adds one to each total for the day it arrives and keeps only those daily totals, for 400 days. It doesn't keep the message. Nobody sees a total under 10, other totals are shown rounded to the nearest 5, and any total that could be used to work out a hidden one is hidden too.",
  flowDetail3: "Like any request, it shows your device's internet address and app or browser type. Solia Health's own code uses the address only in memory, to limit repeated requests, and doesn't keep it.",
});
