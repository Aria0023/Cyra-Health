/* Check-in reminders — one at most, never a second nudge, never SMS. Off until the person
   turns them on. (Her other opt-in reminders are further down: confirm-night, partner, plan and cycle.)
   Phone build: local notifications scheduled ON THE DEVICE (Capacitor
   "LocalNotifications"); no server involved. Web build: Web Push — the backend
   keeps the browser's push subscription (its address and encryption keys) plus the
   reminder days, nudge time and time zone (no name, no health data) and sends a
   generic reminder at the chosen time.
   Off / "When I feel like it" / "Never remind me": on the phone every pending
   notification is cancelled. On the web the browser's push subscription is cancelled
   FIRST (App.jsx also saves the off switch on the device before any request), then the
   server is asked to delete its row. An address the server doesn't confirm (offline,
   server down, an error answer) is returned as `pending`: App.jsx keeps it on this device
   and sends the DELETE again at launch, when the browser comes back online or Cyra comes
   back on screen, and on a timer while Cyra is open, until the server confirms.
   Delete everything works differently (see wipe() in App.jsx): it asks the server first,
   and if that isn't confirmed nothing is deleted. "Delete on this device anyway" cancels
   the browser subscription but erases the record, so the server keeps the row until the
   push service reports the address gone (DataControls says so).
   Calls run one at a time, in order (a newer call never races an older one), and an "off"
   makes any subscribe still waiting in line give up before it registers anything. */
import { API_BASE, apiFetch, apiPost } from "./api.js";
import { isNative, LocalNotifications } from "./native.js";
import { whenActive, WORKER_URL } from "./pwa.js";
import { CONFIRM_ID, CONFIRM_ACTION_TYPE, CONFIRM_ACTIONS, CONFIRM_TITLE, CONFIRM_TEXT, CONFIRM_AT, confirmDueAt } from "./confirmNight.js";
import { PARTNER_NOTIFY } from "./partner.js";
import { PLAN_NOTIFY } from "./schedule.js";
import { CYCLE_NOTIFY, CYCLE_NOTIFY_IDS } from "./cycleReminders.js";

const PLAN_IDS = Array.from({ length: PLAN_NOTIFY.max }, (_, i) => PLAN_NOTIFY.baseId + i);
const isPlanId = (id) => id >= PLAN_NOTIFY.baseId && id < PLAN_NOTIFY.baseId + PLAN_NOTIFY.max;

export const NUDGE_TIME = { morning: [9, 0], midday: [12, 30], evening: [19, 0] };
/** The phone reminder's body. Passive tracking S2: while a source synced in the last 36 h App.jsx passes lib/autoTracked.js
    CONFIRM_BODY ("Confirm today (10 s)") instead; the web push stays the server's plain reminder. */
export const REMINDER_BODY = "Time for your 30-second check-in.";
const DAYS = { daily: [1, 2, 3, 4, 5, 6, 7], weekdays: [2, 3, 4, 5, 6], "3x": [2, 4, 6], weekly: [2], me: [] }; // Capacitor weekday: 1 = Sunday
const REMINDER_IDS = [1000, 1001, 1002, 1003, 1004, 1005, 1006, 1007]; // 1000 + weekday; 1000 never used, cancelled anyway
/* Passive tracking S3 (plan §2.6): the one morning "Last night synced. Looks right?" notification on the phone. Its id, action type
   and words live in lib/confirmNight.js (pure), re-exported here for the callers that already import this file. */
export { CONFIRM_ID, CONFIRM_ACTION_TYPE, CONFIRM_ACTIONS, CONFIRM_TITLE, CONFIRM_TEXT, CONFIRM_AT, confirmDueAt };
const native = () => (isNative() ? LocalNotifications : null);
const webSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export const wantsReminders = (cadence, nudge) => DAYS[cadence]?.length > 0 && nudge in NUDGE_TIME;

/** "native" | "web" | "none" — what this device can do. */
export function support() { return native() ? "native" : webSupported() ? "web" : "none"; }

/** Current permission state, without asking: "granted" | "denied" | "default" | "prompt" | "unsupported". */
export async function permission() {
  const ln = native();
  if (ln) { try { return (await ln.checkPermissions()).display; } catch { return "default"; } }
  if (webSupported()) return Notification.permission;
  return "unsupported";
}

/* What the server last accepted from this page: { endpoint, cadence, nudge, tz }. When
   nothing changed, re-applying reminders sends nothing (in-memory, like a React ref). */
let lastSynced = null;
const tzNow = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

const okEndpoint = (e) => typeof e === "string" && /^https:\/\//.test(e) && e.length <= 2048;
/** Ask Cyra's server to forget these push addresses. Resolves { left, refused }: the ones it
    couldn't confirm, and whether any of those got an answer from the server (an error status)
    rather than no answer at all. */
export async function forgetOnServerWhy(endpoints, { timeoutMs = 15000 } = {}) {
  if (!API_BASE) return { left: [], refused: false };
  const left = []; let refused = false;
  for (const endpoint of [...new Set(endpoints)].filter(okEndpoint)) {
    try { await apiPost("/api/push/subscribe", { endpoint }, { method: "DELETE", timeoutMs }); } catch (e) { left.push(endpoint); if (e?.status) refused = true; }
  }
  return { left, refused };
}
/** Ask Cyra's server to forget these push addresses. Resolves the ones it couldn't confirm. */
export async function forgetOnServer(endpoints, opts) { return (await forgetOnServerWhy(endpoints, opts)).left; }

/** Every push address this browser holds for Cyra right now. */
async function liveSubscriptions() {
  if (!webSupported()) return [];
  const regs = await navigator.serviceWorker.getRegistrations().catch(() => []);
  const subs = [];
  for (const reg of regs) { const sub = await reg.pushManager.getSubscription().catch(() => null); if (sub) subs.push(sub); }
  return subs;
}
/** The addresses a Delete everything must have the server forget (no browser change). */
export async function knownEndpoints(known = []) { return [...new Set([...(await liveSubscriptions()).map((s) => s.endpoint), ...known])].filter(okEndpoint); }
/** Cancel this browser's push subscriptions right away (no server call). Resolves their addresses. */
export async function unsubscribeBrowser() {
  lastSynced = null;
  const subs = await liveSubscriptions();
  for (const sub of subs) await sub.unsubscribe().catch(() => {});
  return subs.map((s) => s.endpoint).filter(okEndpoint);
}

/** Cancel every reminder this app set up. Never registers anything new.
    known: push addresses this device used before (kept by App.jsx), deleted on the server too.
    server:false skips the server (Delete everything already did that step).
    all:true (Delete everything) also cancels the confirm-night notification, which a reminder change otherwise leaves alone. */
async function cancelAll({ timeoutMs = 15000, known = [], server = true, all = false } = {}) {
  const ln = native();
  if (ln) {
    const pending = await ln.getPending().catch(() => ({ notifications: [] }));
    // The confirm-night, partner-update, plan and cycle (period, fertile window, pill) notifications are their own switches: a reminder change leaves them alone.
    const ids = new Set([...REMINDER_IDS, ...(pending.notifications || []).map((n) => n.id).filter((id) => all || (id !== CONFIRM_ID && id !== PARTNER_NOTIFY.id && !isPlanId(id) && !CYCLE_NOTIFY_IDS.includes(id)))]);
    if (all) { ids.add(CONFIRM_ID); ids.add(PARTNER_NOTIFY.id); partnerSeen = null; for (const id of PLAN_IDS) ids.add(id); planSeen = null; for (const id of CYCLE_NOTIFY_IDS) ids.add(id); cycleSeen = null; }
    await ln.cancel({ notifications: [...ids].map((id) => ({ id })) });
    return { active: false, pending: [] };
  }
  // The browser side goes first, whatever the server will say: no reminder can be shown after this.
  const live = await unsubscribeBrowser();
  const left = server ? await forgetOnServer([...live, ...known], { timeoutMs }) : [];
  return { active: false, pending: left };
}

/** Apply the user's cadence + nudge.
    Returns { active, endpoint?, pending } | { active:false, blocked:true, denied } | { unavailable:true } (server has no push: 503,
    or this build has no server) | { error:true } (any other server answer; worker:true when this browser's service worker
    never became active, so nothing was asked of the server) | { unsupported:true }.
    pending: push addresses the server couldn't be told to forget yet (web only).
    Throws only when the server can't be reached at all, or on the phone when scheduling fails.
    prompt:false never shows a permission prompt (used at launch): without permission it reports blocked. */
let chain = Promise.resolve();
let offs = 0; // bumped by every "off": a subscribe queued before it gives up
export function syncReminders(settings, opts = {}) {
  const off = !wantsReminders(settings.cadence, settings.nudge);
  if (off && opts.all) confirmSeen = null;
  if (off) offs++;
  const mine = offs;
  const run = chain.then(() => (!off && mine !== offs ? { active: false, superseded: true } : syncNow(settings, opts)));
  chain = run.catch(() => {});
  return run;
}
async function syncNow({ cadence, nudge, body = REMINDER_BODY, confirm = false }, { prompt = true, timeoutMs, known = [], server = true, all = false } = {}) {
  if (!wantsReminders(cadence, nudge)) return cancelAll({ timeoutMs, known, server, all });
  const ln = native();
  if (ln) {
    await cancelAll(); // the old schedule goes first, whatever happens next
    const perm = prompt ? await ln.requestPermissions() : await ln.checkPermissions();
    if (perm.display !== "granted") return { active: false, blocked: true, denied: perm.display === "denied" };
    const [hour, minute] = NUDGE_TIME[nudge];
    // Inexact on purpose: a gentle check-in may land a few minutes late, whereas exact (the plugin's default) makes Android 12+ open the "Alarms & reminders" settings screen.
    // allowWhileIdle (Android only; iOS ignores both options) lets each weekday's first alarm fire during Doze. The plugin re-arms later weeks
    // without it, so those can be held back in Doze until the app next opens and runs this again (App.jsx re-applies reminders after loading).
    await ln.schedule({ notifications: DAYS[cadence].map((weekday) => ({ id: 1000 + weekday, title: "Solia Health", body: body || REMINDER_BODY, schedule: { on: { weekday, hour, minute }, allowWhileIdle: true }, isExactNotification: false })) });
    return { active: true };
  }
  if (!webSupported()) return { active: false, unsupported: true };
  if (!API_BASE) return { active: false, unavailable: true };
  const perm = prompt ? await Notification.requestPermission() : Notification.permission;
  if (perm !== "granted") return { active: false, blocked: true, denied: perm === "denied" };
  const reg = await navigator.serviceWorker.register(WORKER_URL);
  // The worker now keeps Cyra's files for offline use before it starts; until it is active the
  // browser can't subscribe — Settings says "Couldn't set up reminders just now".
  if (!(await whenActive(reg))) return { active: false, error: true, worker: true };
  const existing = await reg.pushManager.getSubscription();
  const tz = tzNow();
  const confirmFlag = !!confirm;
  if (existing && lastSynced && lastSynced.endpoint === existing.endpoint && lastSynced.cadence === cadence && lastSynced.nudge === nudge && lastSynced.tz === tz && lastSynced.confirm === confirmFlag) return { active: true, endpoint: existing.endpoint, pending: await forgetOnServer(known.filter((e) => e !== existing.endpoint), { timeoutMs }) };
  const r = await apiFetch("/api/push/vapid");
  if (r.status === 503) return { active: false, unavailable: true };
  if (!r.ok) return { active: false, error: true };
  const { publicKey } = await r.json();
  const sub = existing || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(publicKey) });
  let out;
  // Passive tracking S3: `confirm` (true while a wearable synced in the last 36 h) asks the server for the confirm-night
  // payload instead of the plain reminder; the server keeps the flag beside the cadence, nothing else (plan §2.6).
  try { out = await apiPost("/api/push/subscribe", { subscription: sub.toJSON ? sub.toJSON() : sub, cadence, nudge, tz, ...(confirmFlag ? { confirm: true } : {}) }); }
  catch (e) { if (e?.status === 503) return { active: false, unavailable: true }; if (e?.status) return { active: false, error: true }; throw e; }
  lastSynced = { endpoint: sub.endpoint, cadence, nudge, tz, confirm: confirmFlag };
  // An older address of this device (a browser that replaced its subscription) is forgotten too.
  const pending = await forgetOnServer(known.filter((e) => e !== sub.endpoint), { timeoutMs });
  return { active: !!out.active, endpoint: sub.endpoint, pending };
}

/* ---------- Passive tracking S3: the phone's confirm-night notification ---------- */
let confirmSeen = null; // the schedule this app last set: { day, at }, so re-applying it sends nothing
/** Registers the action type once (phone). Resolves false where there is no plugin. */
export async function registerConfirmActions() {
  const ln = native();
  if (!ln) return false;
  try { await ln.registerActionTypes({ types: [{ id: CONFIRM_ACTION_TYPE, actions: CONFIRM_ACTIONS.map((a) => ({ id: a.id, title: a.title })) }] }); return true; } catch { return false; }
}
/** Schedules (or cancels, with atMs null) the one confirm notification for `day` (the wake day it is about). Resolves what it did. */
export async function scheduleConfirm({ day, atMs }) {
  const ln = native();
  if (!ln) return { scheduled: false };
  if (atMs == null) {
    if (confirmSeen) { await ln.cancel({ notifications: [{ id: CONFIRM_ID }] }).catch(() => {}); confirmSeen = null; }
    return { scheduled: false };
  }
  if (confirmSeen && confirmSeen.day === day && confirmSeen.at === atMs) return { scheduled: true, same: true };
  const perm = await ln.checkPermissions().catch(() => ({ display: "denied" }));
  if (perm.display !== "granted") return { scheduled: false, blocked: true };
  await ln.cancel({ notifications: [{ id: CONFIRM_ID }] }).catch(() => {});
  await ln.schedule({ notifications: [{ id: CONFIRM_ID, title: CONFIRM_TITLE, body: CONFIRM_TEXT, actionTypeId: CONFIRM_ACTION_TYPE, extra: { day, at: atMs }, schedule: { at: new Date(atMs), allowWhileIdle: true }, isExactNotification: false }] });
  confirmSeen = { day, at: atMs };
  return { scheduled: true };
}
/** Listens for the notification's actions (phone): cb({ actionId: "ok" | "open" | "tap", day, at }). Resolves a remove() function. */
export async function onConfirmAction(cb) {
  const ln = native();
  if (!ln) return () => {};
  const h = await ln.addListener("localNotificationActionPerformed", (ev) => {
    const n = ev && ev.notification;
    if (!n || n.id !== CONFIRM_ID) return;
    const extra = n.extra || {};
    cb({ actionId: ev.actionId === "ok" || ev.actionId === "open" ? ev.actionId : "tap", day: typeof extra.day === "string" ? extra.day : null, at: typeof extra.at === "number" ? extra.at : null });
  });
  return () => { try { h.remove(); } catch { /* gone */ } };
}

/* ---------- Share with a partner: the optional "send an update before my period" reminder (phone only) ---------- */
let partnerSeen = null; // the time this app last scheduled, so re-applying the same one does nothing
/** Schedules the one partner-update notification at atMs (lib/partner.js partnerReminderAt), or cancels it (atMs null).
    Its words say nothing about her body. Phone only; resolves { scheduled, blocked? }. prompt: ask for permission. */
export async function schedulePartnerReminder(atMs, { prompt = false } = {}) {
  const ln = native();
  if (!ln) return { scheduled: false, unsupported: true };
  if (atMs == null) {
    await ln.cancel({ notifications: [{ id: PARTNER_NOTIFY.id }] }).catch(() => {});
    partnerSeen = null;
    return { scheduled: false };
  }
  if (partnerSeen === atMs) return { scheduled: true, same: true };
  const perm = await (prompt ? ln.requestPermissions() : ln.checkPermissions()).catch(() => ({ display: "denied" }));
  if (perm.display !== "granted") return { scheduled: false, blocked: true };
  await ln.cancel({ notifications: [{ id: PARTNER_NOTIFY.id }] }).catch(() => {});
  await ln.schedule({ notifications: [{ id: PARTNER_NOTIFY.id, title: PARTNER_NOTIFY.title, body: PARTNER_NOTIFY.body, schedule: { at: new Date(atMs), allowWhileIdle: true }, isExactNotification: false }] });
  partnerSeen = atMs;
  return { scheduled: true };
}

/* ---------- Plan reminders (lib/schedule.js planReminders): scheduled things and the care roadmap (phone only) ---------- */
let planSeen = null; // what this app last scheduled, so re-applying the same list does nothing
/** Replaces the plan notifications with `list` ([{ id, atMs, body }], from planReminders; empty cancels them all).
    Their words never name an item. Phone only; resolves { scheduled, blocked? }. prompt: ask for permission. */
export async function schedulePlanReminders(list, { prompt = false } = {}) {
  const ln = native();
  if (!ln) return { scheduled: false, unsupported: true };
  const items = (Array.isArray(list) ? list : []).filter((r) => r && isPlanId(r.id) && Number.isFinite(r.atMs));
  const key = JSON.stringify(items.map((r) => [r.id, r.atMs, r.body]));
  if (!items.length) {
    if (planSeen !== "[]") await ln.cancel({ notifications: PLAN_IDS.map((id) => ({ id })) }).catch(() => {});
    planSeen = "[]";
    return { scheduled: false };
  }
  if (planSeen === key) return { scheduled: true, same: true };
  const perm = await (prompt ? ln.requestPermissions() : ln.checkPermissions()).catch(() => ({ display: "denied" }));
  if (perm.display !== "granted") return { scheduled: false, blocked: true };
  await ln.cancel({ notifications: PLAN_IDS.map((id) => ({ id })) }).catch(() => {});
  await ln.schedule({ notifications: items.map((r) => ({ id: r.id, title: PLAN_NOTIFY.title, body: r.body, schedule: { at: new Date(r.atMs), allowWhileIdle: true }, isExactNotification: false })) });
  planSeen = key;
  return { scheduled: true };
}
/* ---------- Cycle reminders (lib/cycleReminders.js): period coming, fertile window, daily pill (phone only) ---------- */
let cycleSeen = null; // what this app last scheduled, so re-applying the same plan does nothing
/** Replaces the cycle notifications with `plan` ({ once: [{ id, atMs, body }], daily: { id, hour, minute, body } | null },
    from cycleReminders; an empty plan cancels them all). Scheduled by the phone itself; no server. The words are
    "A note from Solia." unless she chose detail. Phone only; resolves { scheduled, blocked? }. prompt: ask for permission. */
export async function scheduleCycleReminders(plan, { prompt = false } = {}) {
  const ln = native();
  if (!ln) return { scheduled: false, unsupported: true };
  const once = (plan && Array.isArray(plan.once) ? plan.once : []).filter((r) => r && CYCLE_NOTIFY_IDS.includes(r.id) && Number.isFinite(r.atMs));
  const daily = plan && plan.daily && CYCLE_NOTIFY_IDS.includes(plan.daily.id) ? plan.daily : null;
  const key = JSON.stringify([once.map((r) => [r.id, r.atMs, r.body]), daily && [daily.id, daily.hour, daily.minute, daily.body]]);
  const cancel = () => ln.cancel({ notifications: CYCLE_NOTIFY_IDS.map((id) => ({ id })) }).catch(() => {});
  if (!once.length && !daily) {
    if (cycleSeen !== "none") await cancel();
    cycleSeen = "none";
    return { scheduled: false };
  }
  if (cycleSeen === key) return { scheduled: true, same: true };
  const perm = await (prompt ? ln.requestPermissions() : ln.checkPermissions()).catch(() => ({ display: "denied" }));
  if (perm.display !== "granted") return { scheduled: false, blocked: true };
  await cancel();
  // Inexact, like every other reminder here (exact alarms make Android 12+ open a settings screen); see syncNow.
  await ln.schedule({ notifications: [
    ...once.map((r) => ({ id: r.id, title: CYCLE_NOTIFY.title, body: r.body, schedule: { at: new Date(r.atMs), allowWhileIdle: true }, isExactNotification: false })),
    ...(daily ? [{ id: daily.id, title: CYCLE_NOTIFY.title, body: daily.body, schedule: { on: { hour: daily.hour, minute: daily.minute }, allowWhileIdle: true }, isExactNotification: false }] : []),
  ] });
  cycleSeen = key;
  return { scheduled: true };
}
/** Asks for notification permission (phone). Resolves true when it is granted. */
export async function askNotifyPermission() {
  const ln = native();
  if (!ln) return false;
  try { return (await ln.requestPermissions()).display === "granted"; } catch { return false; }
}

function toKey(b64u) { const pad = "=".repeat((4 - (b64u.length % 4)) % 4); const raw = atob((b64u + pad).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); }
