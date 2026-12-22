/* The privacy dashboard's "What can leave this device" list (local-first L10, brief item 6): one row per flow this
   build can use, with its real current state. Pure: the states are derived from the build's feature flags
   (lib/features.js), plan.can("cloudBackup") (lib/plan.js), whether a server is configured, the platform and her
   settings, all passed in by App.jsx. Nothing here reads storage or the network. A flow this build cannot use
   gets state "na" and is not rendered at all (decisions D2 and D3: a feature that is off leaves no trace). */

import { TAP_COPY } from "./shopTaps.js";
import { FEEDBACK_COPY } from "./feedback.js";
import { USAGE_COPY } from "./usage.js";

export const FLOW_IDS = Object.freeze(["reminders", "counts", "usage", "ai", "aiWeekly", "aiChat", "aiMeals", "wearables", "shopTaps", "feedback", "files", "cloud"]);

/**
 * @typedef {Object} FlowRow
 * @property {"reminders"|"counts"|"usage"|"ai"|"aiWeekly"|"aiChat"|"aiMeals"|"wearables"|"shopTaps"|"feedback"|"files"|"cloud"} id
 * @property {string} name
 * @property {"on"|"off"|"you"|"send"|"na"} state on: sending as configured; off: available, not sending; you: only when she makes one; send: only when she sends one; na: not in this build.
 * @property {null|"pending"|"unsupported"|"terraOff"|"demo"} note
 */

/** Rows in FLOW_IDS order. c = { native, server, flags:{wearables,counts,ai,webReminders,cloudBackup,signin}, planCloud,
    reminderSupport, reminders:{enabled,status,pending}, research, askAI, aiPlan:{weekly,chat,meals}, aiPrefs:{weekly,chat,meals}, wearLive, terraOff, demoWear }.
    Calm R8: aiWeekly and aiChat (Cyra's weekly write-up and chat) exist only with the ai flag, a server and a plan that
    includes them (aiPlan, from lib/plan.js); "on" while her switch is on (each send still waits for her Send). */
export function flowRows(c = {}) {
  const f = c.flags || {};
  const rem = c.reminders || {};
  const remOn = !!rem.enabled && rem.status === "on";
  const rows = [];
  // reminders: the phone shows them itself (every build); a browser needs webReminders and a server
  if (c.native) rows.push({ id: "reminders", name: FLOW_COPY.names.remindersPhone, state: remOn ? "on" : "off", note: null });
  else if (f.webReminders && c.server) {
    if (c.reminderSupport === "none" || rem.status === "unsupported") rows.push({ id: "reminders", name: FLOW_COPY.names.remindersWeb, state: "off", note: "unsupported" });
    else rows.push({ id: "reminders", name: FLOW_COPY.names.remindersWeb, state: remOn ? "on" : "off", note: Array.isArray(rem.pending) && rem.pending.length ? "pending" : null });
  } else rows.push({ id: "reminders", name: FLOW_COPY.names.remindersWeb, state: "na", note: null });
  rows.push({ id: "counts", name: FLOW_COPY.names.counts, state: f.counts && c.server ? (c.research ? "on" : "off") : "na", note: null });
  // 2026-12-17 (lib/usage.js): anonymous usage counts — the usage flag and a server; "on" while her switch (c.usageOn) is on.
  rows.push({ id: "usage", name: FLOW_COPY.names.usage, state: f.usage && c.server ? (c.usageOn === true ? "on" : "off") : "na", note: null });
  rows.push({ id: "ai", name: FLOW_COPY.names.ai, state: f.ai && c.server ? (c.askAI ? "on" : "off") : "na", note: null });
  const ap = c.aiPlan || {}, apr = c.aiPrefs || {};
  rows.push({ id: "aiWeekly", name: FLOW_COPY.names.aiWeekly, state: f.ai && c.server && ap.weekly === true ? (apr.weekly === true ? "on" : "off") : "na", note: null });
  rows.push({ id: "aiChat", name: FLOW_COPY.names.aiChat, state: f.ai && c.server && ap.chat === true ? (apr.chat === true ? "on" : "off") : "na", note: null });
  // 2026-11-19 (lib/mealPhoto.js): Meal photos — the ai flag, a server and a plan and life stage that offer it
  // (aiPlan.meals); "on" while her switch is on (each photo still waits for her Send).
  rows.push({ id: "aiMeals", name: FLOW_COPY.names.aiMeals, state: f.ai && c.server && ap.meals === true ? (apr.meals === true ? "on" : "off") : "na", note: null });
  if (f.wearables && c.demoWear) rows.push({ id: "wearables", name: FLOW_COPY.names.wearables, state: "off", note: "demo" });
  else if (f.wearables && c.server) rows.push({ id: "wearables", name: FLOW_COPY.names.wearables, state: (c.wearLive || 0) + (c.terraOff || 0) > 0 ? "on" : "off", note: (c.terraOff || 0) > 0 ? "terraOff" : null });
  else rows.push({ id: "wearables", name: FLOW_COPY.names.wearables, state: "na", note: null });
  // 2026-11-19 (lib/shopTaps.js): the anonymous shop tap count — needs the shop flag and a server. Since 2026-11-25 OFF
  // unless she turned it on on this device (c.shopTapsOn). The one row with its own switch (components/PrivacyFlows.jsx).
  rows.push({ id: "shopTaps", name: FLOW_COPY.names.shopTaps, state: f.shop && c.server ? (c.shopTapsOn === true ? "on" : "off") : "na", note: null });
  // 2026-11-19 (lib/feedback.js): feedback she types and sends from You → Help & about — any build with a server; never on its own.
  rows.push({ id: "feedback", name: FLOW_COPY.names.feedback, state: c.server ? "send" : "na", note: null });
  rows.push({ id: "files", name: FLOW_COPY.names.files, state: "you", note: null });
  // Calm R9: the optional account's encrypted backup — needs the flag, a server and the plan; "on" while signed in here.
  rows.push({ id: "cloud", name: FLOW_COPY.names.cloud, state: f.cloudBackup && c.server && c.planCloud ? (c.cloudOn === true ? "on" : "off") : "na", note: null });
  return rows;
}

/** "Other connections Cyra makes": "web" (the app's own files), "server" (any build with a server) and "signin" (only
    with the signin flag and a server). */
export function otherConnections({ native = false, server = false, flags = {} } = {}) {
  const out = [];
  if (!native) out.push("web");
  // 2026-11-19: every build with a server has at least one server flow, the feedback sheet in You → Help & about (lib/feedback.js).
  if (server) out.push("server");
  // 2026-12-17 (lib/marketing.js): with the marketing flag the account line also names the news list ("signinNews").
  if (server && flags.signin) out.push(flags.marketing ? "signinNews" : "signin");
  return out;
}

export const FLOW_COPY = Object.freeze({
  label: "What can leave this device",
  intro: "What this version of Solia Health can send, and when. Nothing about your health leaves this device unless a row below says On, or you take it out yourself as a backup, file or summary, or type it into feedback you send.",
  shopTapsOffSaid: "Shop taps are no longer counted from this device.",
  shopTapsOnSaid: "Shop taps are now counted anonymously from this device.",
  states: Object.freeze({ on: "On", off: "Off", you: "When you make one", send: FEEDBACK_COPY.flowState }),
  names: Object.freeze({ remindersWeb: "Browser reminders", remindersPhone: "Reminders", counts: "Weekly counts", usage: USAGE_COPY.flowName, ai: "Ask Solia Health's AI", aiWeekly: "Solia Health's weekly write-up", aiChat: "Chat about your log", aiMeals: "Meal photos", wearables: "Wearable connections", shopTaps: TAP_COPY.name, feedback: FEEDBACK_COPY.flowName, files: "Backups and files you make", cloud: "Cloud backup" }),
  /* 2026-11-25 (docs/plans/critique-fixes.md Task 4): the rows whose line had more than two sentences show ONE plain
     sentence (what goes, to whom, whether it is kept); the full line, word for word, opens first under the row's Details. */
  short: Object.freeze({
    aiWeekly: "When you ask for one, a summary of your last 8 weeks (no dates, notes or name) goes through Solia Health's server to Anthropic, which keeps it for a limited time.",
    aiChat: "Each message you send, with your last few chat messages and the same summary, goes through Solia Health's server to Anthropic, which keeps it for a limited time.",
    aiMeals: "Each photo you choose to send, with nothing from your log, goes through Solia Health's server to Anthropic, which keeps it for a limited time.",
    feedback: "Only when you press Send: your message, the app's version, platform and language, and your email only if you allow a reply, go to Solia Health's server, which keeps them for 365 days.",
  }),
  lines: Object.freeze({
    remindersWeb: "This browser's push address, and the days, time and time zone you chose, go to Solia Health's server. Nothing about your health.",
    remindersPhone: "Your phone shows them itself. Nothing is sent.",
    counts: "Your life-stage group and yes/no flags for a few symptoms, each at most once a week. No dates, values or name.",
    ai: "Only a question you type, and only when Solia Health's written library can't answer it (part of Pro). It goes through Solia Health's server to Anthropic, which keeps it for a limited time; while you're signed in, your sign-in goes with it so it counts toward your monthly AI allowance.",
    aiWeekly: "When you ask for one: a summary of your last 8 weeks (counts, averages and cycle lengths; no dates, notes or anything that names you). You see exactly what will be sent first. It goes through Solia Health's server to Anthropic, which keeps it for a limited time.",
    aiChat: "Each message you send: your question, your last few chat messages and the same summary. You see exactly what will be sent first. It goes through Solia Health's server to Anthropic, which keeps it for a limited time.",
    aiMeals: "Each photo you choose to send from Meal notes, made smaller on this device first, with nothing from your log. You see exactly what will be sent first. It goes through Solia Health's server to Anthropic, which keeps it for a limited time. Solia Health's server doesn't keep the photo or the answer.",
    wearables: "This device sends its Oura sign-in, or its Fitbit, Garmin or Whoop connection key, to Solia Health's server, which brings your readings back without saving them to disk. Terra, which connects Fitbit, Garmin and Whoop, keeps its own copy.",
    usage: USAGE_COPY.flowLine,
    shopTaps: TAP_COPY.line,
    feedback: FEEDBACK_COPY.flowLine,
    files: "They go only where you save or send them. Solia Health's servers don't receive them.",
    cloud: "While you're signed in to your account: your log, encrypted on this device first, after each change. Solia Health's server can't read it and never gets your email or passphrase.",
  }),
  notes: Object.freeze({
    pending: "Solia Health's server hasn't confirmed it erased this browser's reminder address yet. Solia Health keeps asking while it's open and each time you open it.",
    unsupported: "This browser can't show reminders, so nothing is sent.",
    terraOff: "A Fitbit, Garmin or Whoop disconnect isn't confirmed yet. Solia Health keeps asking until Solia Health's server confirms it.",
    demo: "This demo build shows illustrative readings. Nothing is sent.",
  }),
  details: Object.freeze({
    phoneReminders1: "Solia Health asks this phone to show one check-in reminder on the days and at the time you chose. No server is involved. Cycle reminders you turn on (period, fertile window, pill) are set on this phone the same way.",
    phoneReminders2: "The reminder only says \"Time for your 30-second check-in.\" or, while a wearable has synced in the last 36 hours, \"Confirm today (10 s)\".",
    countsRead: "Whether or not you share, Solia Health loads last week's totals once each time it opens. That request carries nothing about you except, like any request, your device's internet address and app or browser type.",
    aiWhere: "Turn it on or off on the Ask tab.",
    summaryFields: "The summary holds your life stage; how many days you checked in; your recent cycle lengths and today's cycle day; how many days each logged symptom came up, by cycle day; sleep hours and rough nights; movement per week; mood check-ins and feeling tags as counts; PCOS signals as counts if the PCOS module is on; if Meal notes is on, how many days had each kind of meal and how often your energy was steady, dipped or crashed after a meal (counts only, never a meal or a food); your experiment's ticked days; and, only if you tick \"Include lab values\", your latest lab values rounded and without dates.",
    summaryNever: "It never holds a date, a note, your journal, anything you typed elsewhere, your name, email, ZIP or age band, fertility signs, weight, your POTS log or wearable readings. Solia Health's server keeps none of it.",
    mealsKept: "Only the foods, portion words and calorie ranges you save are kept, in that meal note on this device and in your backups. Solia Health keeps no copy of the photo.",
    mealsWhere: "Turn it on or off in You → Solia Health's AI. Turning it off stops photos; estimates you saved stay in your meal notes until you remove them.",
    aiTwoWhere: "Turn it on or off in You → Solia Health's AI. Turning it off clears what it kept on this device.",
    wearWhere: "Connect or disconnect under Wearables on Home.",
    cloudHolds: "Solia Health's server keeps your encrypted backup, a one-way hash of your email, a hash of a key made from your passphrase, and when the backup was last changed and its size. It's deleted a year after the last back-up.",
    cloudLost: "A lost passphrase can't be recovered, and nobody can open the backup without it.",
    cloudWhere: "Create an account, sign in or out, or delete it in You → Plan & account. Signing out keeps your log on this device; deleting the account deletes the backup from Solia Health's server.",
    backupLocked: "An encrypted backup is locked with your passphrase on this device before it becomes a file. Without the passphrase it can't be opened.",
    summary: "The doctor summary on the Report tab goes only where you take it: a draft in your email app, your clipboard, the share sheet or a printout. Those apps may keep a copy under their own terms.",
  }),
  otherLabel: "Other connections Solia Health makes",
  other: Object.freeze({
    web: "Solia Health's app files come from Solia Health's website when you open or update it online. Like any request, that shows your device's internet address and browser type, and nothing about your health.",
    server: "Any request to Solia Health's server shows your device's internet address and app or browser type. Solia Health's own code doesn't keep the address.",
    signin: "Your Solia Health account: when you sign in, Solia Health's server keeps how you signed in, your email and your name if the service shared it, when you made the account and the last day you used your account (a date, not a time; the app tells the server the account is in use when it opens). Never your health log. Apple, Google or Facebook learns that you signed in to Solia Health. Sign out or delete the account in You → Plan & account.",
    signinNews: "Your Solia Health account: when you sign in, Solia Health's server keeps how you signed in, your email and your name if the service shared it, when you made the account and the last day you used your account (a date, not a time; the app tells the server the account is in use when it opens). Never your health log. If you ask for news emails, it also keeps your account email on its news list, with the day you agreed, until you turn them off or delete the account. Apple, Google or Facebook learns that you signed in to Solia Health. Sign out, turn news emails off or delete the account in You → Plan & account.",
  }),
  detailsLabel: "Details",
});
