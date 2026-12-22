/* Every privacy sentence whose truth depends on the build's feature flags (local-first L4,
   lib/features.js) lives here, built from the flags it names, so the app can never say something
   about a feature this build doesn't have. Each builder takes the flags object `f` explicitly (and,
   where the wording depends on the platform, `native`), so the unit tests can pin every
   configuration: with every flag on (VITE_FEATURES=all) each one returns the exact text the app
   showed before L4, byte for byte; otherwise a shorter, grammatical, literally true variant, never a
   dangling sentence or an empty list (disclosures.test.mjs).
   Rule for later slices: a new sentence that names a flagged feature is added here as a builder (or
   a constant) with its tests, never as a flag condition inlined in a screen's copy.
   Pure: imports only remindersInBuild from ./features.js (itself import-free), so Node can load it.
   Calm R9 (the optional account): a build that offers an account (accountsInBuild: the cloudBackup flag AND a server)
   lets her keep an encrypted copy of her record on Cyra's server. Every sentence that says Cyra's server never gets,
   keeps or receives her log takes an explicit `accounts` argument (default false, so every pre-R9 call and pin is
   unchanged) and, when it is true, names that one exception: the encrypted account backup she makes herself. */
import { remindersInBuild } from "./features.js";

/** Whether this build offers the optional account (encrypted backup to Cyra's server): the cloudBackup flag and a server. */
export const accountsInBuild = (f, server) => !!(f && f.cloudBackup) && !!server;
/** The exception clause the server sentences carry in an accounts build. */
export const ACCOUNT_EXCEPT = "except locked inside your encrypted account backup, if you make one";

/** 'a', 'a and b', 'a, b and c'. */
export const andList = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
/** 'a', 'a and b', 'a, b, and c'. */
export const oxfordList = (a) => (a.length < 3 ? a.join(" and ") : `${a.slice(0, -1).join(", ")}, and ${a[a.length - 1]}`);
const on = (list) => list.filter(Boolean);

/** What Delete everything also does, or "" when nothing: "turns off reminders and disconnects Oura and Fitbit/Garmin/Whoop". */
export const deleteAlso = (f, native) => on([remindersInBuild(native, f) && "turns off reminders", f.wearables && "disconnects Oura and Fitbit/Garmin/Whoop"]).join(" and ");

/* 2026-12-17 (docs/plans/email-list-usage.md): the news list (marketing flag, with sign-in) and anonymous usage counts (usage flag). */
export const NEWS_KEEPS = "If you ask for news emails, it keeps your account email on its news list, with the day you agreed, until you turn them off or delete your account.";
const NEWS_ITEM = "News emails: your account email on Solia Health's news list, with the day you agreed.";
const NUM = ["", "One", "Two", "Three"];

/* ---------- registration, step 1: "What Cyra's server sees" ---------- */
/** The bullets. With no server (VITE_API_BASE unset) no optional choice can reach one, so only the
    three that hold in every build remain. */
export function serverSees(f, server = true, accounts = false) {
  // Task 1: a build with sign-in and a server has accounts, so "no account" can't be said there.
  const signin = !!f.signin && !!server;
  const out = [
    "An encrypted backup keeps your name, email and other sign-up answers, except your ZIP and age band.",
    signin ? "Anonymous Mode keeps your name and email off this device's record. Your account still has the email you signed in with, if the service shared one." : "Anonymous Mode skips your name and email entirely.",
    signin
      ? `If you sign in, Solia Health's server keeps your account: how you signed in, your email and your name if the service shares it, and the last day you used your account. It keeps no profile of you: no age, health history or check-ins. If you use Pro's AI, it also counts how many questions and meal photos you sent this month and roughly what they cost, never what they said or showed. If you send feedback from You → Help & about with "It's OK to reply to me" on, it keeps that message with your account.${f.marketing ? ` ${NEWS_KEEPS}` : ""}${accounts ? " If you also make the optional backup account, it keeps your encrypted backup, which it can't read, and a one-way hash of that email." : ""}`
      : accounts && server
      ? "Solia Health's servers keep no profile of you in either mode: no age, health history or check-ins. If you later make the optional account, they keep only your encrypted backup, which they can't read, and a one-way hash of your email."
      : "Solia Health's servers keep no account and no profile of you in either mode: no age, health history or check-ins.",
  ];
  if (!server) return out;
  const news = !!f.marketing && signin;
  const n = [f.counts, f.ai, f.webReminders, f.wearables, f.signin, f.usage, news].filter(Boolean).length;
  if (n >= 2) out.push("A few optional choices send a little to Solia Health's server, and each one says exactly what before you turn it on.");
  else if (n === 1) out.push("One optional choice sends a little to Solia Health's server, and it says exactly what before you turn it on.");
  const keep = on([
    f.webReminders && "Browser reminders: this browser's push address and its encryption keys, your reminder days, time and time zone, and the last day a reminder went out.",
    f.wearables && "Fitbit/Garmin/Whoop sync: new readings, held up to 7 days until this device collects them.",
  ]);
  if (news) {
    // News emails also keep a little while they're on; turning them off doesn't retry by itself, so that is said apart.
    const all = [...keep, NEWS_ITEM];
    out.push(all.length === 1 ? `${n >= 2 ? "One of them keeps" : "It keeps"} a little there while it's on. ${all[0]}` : `${NUM[all.length]} of them keep a little there while they're on. ${all.join(" ")}`);
    if (keep.length) out.push(`Turning one off erases it from Solia Health's server. If the server can't be reached then, Solia Health keeps asking until it confirms${f.wearables ? ", and Delete everything tells you if anything stays connected." : "."}`);
    out.push(keep.length ? "News emails stay on until the server confirms you turned them off, so if it can't be reached, try again later." : "Turning news emails off takes your email off the list once the server confirms it; if it can't be reached, they stay on until you try again.");
  } else if (keep.length === 2) {
    out.push(`Two of them keep a little there while they're on. ${keep.join(" ")}`);
    out.push("Turning one off erases it from Solia Health's server. If the server can't be reached then, Solia Health keeps asking until it confirms, and Delete everything tells you if anything stays connected.");
  } else if (keep.length === 1) {
    out.push(`${n >= 2 ? "One of them keeps" : "It keeps"} a little there while it's on. ${keep[0]}`);
    out.push(`Turning it off erases it from Solia Health's server. If the server can't be reached then, Solia Health keeps asking until it confirms${f.wearables ? ", and Delete everything tells you if anything stays connected." : "."}`);
  }
  if (f.counts) out.push("If you choose to share weekly counts, they're added to anonymous weekly totals that stay on the server.");
  if (f.usage) out.push("If you choose to share anonymous usage counts, they're added to daily usage totals that stay on the server, with no account or device id.");
  if (f.signin && f.wearables) out.push("Signing in with Apple, Google or Facebook, and Oura connect, leave what the service sent there in memory for 5 minutes at most, until this device collects it.");
  else if (f.signin) out.push("Signing in with Apple, Google or Facebook leaves what the service sent there in memory for 5 minutes at most, until your account is made.");
  else if (f.wearables) out.push("Oura connect leaves your Oura access there for 5 minutes at most.");
  if (n >= 1) out.push("Like any app that goes online, our server and its host see your device's internet address and app or browser type when the app connects. Solia Health's own code doesn't keep the address.");
  return out;
}

/* ---------- registration, consent step ---------- */
/** The fifth fact on the consent card. */
/** Task 1: Delete everything also deletes her Solia Health account (App.jsx wipe), in a build that offers sign-in. */
export const ACCOUNT_DELETE_LINE = "It deletes your Solia Health account too, if you made one.";
export function consentDeleteFact(f, native) {
  const also = deleteAlso(f, native);
  return `Delete everything from Settings, anytime.${also ? ` It also ${also}.` : ""}${f.signin ? ` ${ACCOUNT_DELETE_LINE}` : ""}`;
}

/** "The details" under the consent card (nulls dropped). */
export function consentDetails(f, native) {
  const send = on([f.counts && "weekly counts", f.usage && "anonymous usage counts", f.ai && "Solia Health's AI", f.wearables && "wearable syncs"]);
  const li1 = send.length >= 2 ? `Features that send something: ${andList(send)}. Each one tells you what it sends before you turn it on.`
    : send.length === 1 ? `A feature that sends something: ${send[0]}. It tells you what it sends before you turn it on.` : null;
  const li2 = "Taking it out yourself means a doctor summary you open in email or copy, a visit report, POTS report or spreadsheet you save or share, which isn't locked, or a backup file you save, which stays locked with your passphrase.";
  const li3 = f.wearables && f.webReminders ? "If Delete everything can't confirm that reminders are off and Oura and Fitbit/Garmin/Whoop are disconnected, Solia Health tells you what did and didn't happen, and keeps your record on this device until you choose."
    : f.wearables ? "If Delete everything can't confirm that Oura and Fitbit/Garmin/Whoop are disconnected, Solia Health tells you what did and didn't happen, and keeps your record on this device until you choose."
    : f.webReminders && !native ? "If Delete everything can't confirm that reminders are off, Solia Health tells you what did and didn't happen, and keeps your record on this device until you choose."
    : null;
  const gone = on([f.counts && "anonymous counts you shared stay counted", f.usage && "usage counts already sent stay in the daily totals", f.ai && "questions and meal photos already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms", f.wearables && "readings Terra already collected stay under Terra's policy"]);
  const li4 = gone.length ? `Deleting can't pull back what already left: ${oxfordList(gone)}.` : null;
  return on([li1, li2, li3, li4]);
}

/* ---------- Settings → Privacy & your data (L10: the "Backups and files you make" row and the wearables row) ---------- */
/** The files sentence in the "Backups and files you make" row's Details (its wearable clause only where a watch, ring or health app can be connected). */
export const filesSentence = (f) => `Files you make yourself, like your visit report or a POTS report or spreadsheet, go only where you save or send them. They aren't locked with a passphrase.${f.wearables ? " Your visit report includes findings from a connected watch, ring or health app only while Device findings is ticked on it; no other file you make includes those readings." : ""}`;

/** The "Wearable connections" row's Details (so only where the wearables flag is on, the one configuration with wearable connections). */
export const WEAR_RESTORE_LINE = "Restoring a backup brings back its wearable connections on this device.";

/** The line under the Restore button (Settings and the splash). */
export const restoreFoot = (f) => `Unlocked on this device with your passphrase. It replaces your record here.${f.wearables ? " Oura and Fitbit/Garmin/Whoop connections in the backup come back unconfirmed until Solia Health checks them through its server; ones only on this device stay connected." : ""}`;

/** The guest window (lib/guest.js): said in builds with sign-in; a conditional sentence, so true where no guest window is offered too. */
export const GUEST_RESTORE_LINE = "If you're trying Solia Health as a guest, a restore doesn't restart or extend your guest time: the earlier start, the backup's or this device's, is kept.";

/** "What a restore changes". This device's choices are kept whatever the server: they are settings on this device. */
export function restoreChanges(f) {
  const keep = on([f.counts && "weekly counts", f.usage && "anonymous usage counts", f.ai && "Solia Health's AI", f.webReminders && "browser reminders", "appearance (light or dark, and the style)"]);
  return on([
    `Your settings are replaced too, except this device's choices about ${andList(keep)}.`,
    f.wearables && "If the backup has Oura or Fitbit/Garmin/Whoop connected, that connection comes back on this device marked not confirmed, because it may have been ended since the backup was made. It counts as connected again once Solia Health confirms it through its server: Oura on a Sync that works (checked straight away, and removed from this device if it no longer works), Fitbit/Garmin/Whoop when readings arrive. A Fitbit/Garmin/Whoop connection you ended after the backup can't send readings, so tap Disconnect to remove it. One this device is still waiting to see disconnected isn't restored. A connection this device has now for the same service is replaced, so remove Solia Health in that account if you want it ended.",
    f.wearables && "A connection this device has that the backup doesn't (Oura or Fitbit/Garmin/Whoop) stays connected here and keeps fetching readings through Solia Health's server as before. Tap Disconnect under Wearables on Home if you don't want it.",
    // 2026-11-16 (lib/guest.js): the guest window's start is the one date a restore doesn't simply replace (App.jsx applyRestore keeps the earlier one).
    f.signin && GUEST_RESTORE_LINE,
    // L5: her "Don't use" choices are part of the record and restored literally (App.jsx importBackup, cleanCycleFlags).
    "Cycles you left out of predictions are restored as the backup has them; a backup made before you left any out uses every cycle again.",
    "A backup made before you turned on POTS tools has no POTS log, so restoring it clears the POTS log on this device.",
  ]);
}

/** After "<b>Delete everything on this device?</b>" (so it starts with a space). */
export function wipeConfirm(f, native, accounts = false) {
  const also = deleteAlso(f, native);
  const tail = accounts
    ? " Solia Health's servers keep no readable copy of your log. An encrypted account backup, if you made one, stays on Solia Health's server until you delete the account or it expires; otherwise your log can't be recovered unless you saved a backup."
    : " Solia Health's servers keep no copy of your log, so it can't be recovered unless you saved a backup.";
  return ` Every check-in, POTS log, note, appointment and setting goes for good.${also ? ` This also ${also}.` : ""}${f.signin ? ` ${ACCOUNT_DELETE_LINE}` : ""}${tail}`;
}

/** The storage line's last sentence in Privacy & your data. */
export const storeCopyLine = (accounts = false) => (accounts ? "Solia Health's servers keep no readable copy: only your encrypted account backup, if you make one." : "Solia Health's servers don't keep a copy.");

/** "More about deleting" (DataControls appends its offline-copy and this-week items after these). */
export function wipeMore(f, native) {
  const li1 = f.wearables ? "If Solia Health's server, Oura or Fitbit/Garmin/Whoop can't confirm that, Solia Health tells you what did and didn't end and keeps your record on this device until you choose."
    : f.webReminders && !native ? "If Solia Health's server can't confirm that, Solia Health tells you what did and didn't end and keeps your record on this device until you choose."
    : null;
  const tail = f.ai && f.wearables ? "Questions and meal photos already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms, and readings Terra already collected stay under Terra's policy."
    : f.ai ? "Questions and meal photos already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms."
    : f.wearables ? "Readings Terra already collected stay under Terra's policy."
    : null;
  const li2 = on([f.counts && "Anonymous counts you already shared stay counted.", f.usage && "Usage counts already sent stay in the daily totals.", tail]).join(" ") || null;
  // Passive tracking S3: the on-phone sources are offered by deviceSync (lib/wearables.js SOURCES), so this line follows that flag.
  const li3 = native && f.deviceSync ? "Apple Health or Health Connect access stays on until you turn it off in your phone's settings." : null;
  return on([li1, li2, li3, "Report files you already saved or shared aren't on this device's record. Delete them wherever you put them."]);
}

/** Shown on Delete everything only in a build without wearables whose record still holds a real
    Oura / Fitbit·Garmin·Whoop connection (or an unconfirmed disconnect) from an earlier build or a
    restored backup: this build doesn't ask Cyra's server to end it. */
export const LEGACY_WEAR_LINE = "Solia Health can't end a wearable connection from this version. If you connected Oura, Fitbit, Garmin or Whoop to Solia Health before, remove Solia Health in that account's connected apps (it may be listed as Cyra or Heard Health, and Fitbit, Garmin and Whoop may list it as Terra).";

/* ---------- stage intake, Start over (phone) ---------- */
export const intakeHint = (f) => `Four quick taps. Your answers shape the whole app — one experience, built for where you are. Your answers stay on this device.${f.counts ? " (If you share weekly counts, your life stage is part of what's shared.)" : ""}`;

/** After "<b>Start over on this phone?</b>" (phone only, so reminders always exist). */
export const startOverText = (f, accounts = false) => ` This deletes this phone's record for good and turns off reminders${f.wearables ? ", but doesn't disconnect wearables" : ""}. ${accounts
  ? "Solia Health keeps no readable copy of your record on its servers, so the only way back is an encrypted backup you saved or your account's encrypted backup — you can restore a saved one on the next screen."
  : "Solia Health keeps no copy of your record on its servers, so the only way back is an encrypted backup you saved — you can restore one on the next screen."}`;

/* ---------- POTS tools (the components keep their exported names, computed from these) ---------- */
const potsEnd = (f, accounts) => `${accounts ? `, ${ACCOUNT_EXCEPT}` : ""}${f.counts ? ", and it isn't part of weekly counts." : "."}`;
export const potsTodayFoot = (f, accounts = false) => `Saved on this device as you tap. Solia Health's server never gets your POTS log${potsEnd(f, accounts)}`;
export const potsTodayFootUnsaved = (f, accounts = false) => ({
  memory: `Not being saved: Solia Health couldn't open this browser's storage, so what you log here is lost when you close Solia Health. Solia Health's server never gets your POTS log${potsEnd(f, accounts)}`,
  stale: `Solia Health couldn't confirm your latest taps were saved on this device; they may be lost when you close Solia Health. Solia Health's server never gets your POTS log${potsEnd(f, accounts)}`,
});
export const potsTodayFoot2 = (f) => `${f.counts ? "Never part of weekly counts. " : ""}Solia Health can't diagnose POTS; only a clinician can.`;
export const potsHintTail = (f) => `${f.counts ? "Never part of weekly counts. " : ""}Solia Health can't diagnose POTS; only a clinician can, and good notes make that visit faster.`;
export const potsNeverSent = (f, accounts = false) => {
  const s = f.counts && f.ai ? "None of it is part of weekly counts, and none of it is sent to Solia Health's server or Solia Health's AI."
    : f.counts ? "None of it is part of weekly counts, and none of it is sent to Solia Health's server."
    : f.ai ? "None of it is sent to Solia Health's server or Solia Health's AI."
    : "None of it is sent to Solia Health's server.";
  return accounts ? `${s.slice(0, -1)}, ${ACCOUNT_EXCEPT}.` : s;
};

/* ---------- the splash, the lock screen and the registration consent card (calm R9) ---------- */
/** The splash promise's second item. Task 1: in a build with sign-in (signin flag and a server) she signs in, so "no
    account" can't be said; the line says what the account holds instead. 2026-11-15 (owner: accounts are required):
    never "No account needed"; a build without sign-in says sign-in isn't switched on yet. */
export const splashAccountLine = (accounts = false, signin = false) => (signin
  ? "You sign in with Apple, Google, Facebook or email. Your account holds how you sign in, never your health log."
  : accounts
  ? "An account is optional and only keeps an encrypted backup, and your name and email are optional too."
  : "Accounts are on the way: sign-in isn't switched on in this version yet. Your name and email are optional.");
/** The consent card's backup fact. */
export const consentBackupFact = (accounts = false) => `A backup is a file you keep, locked with a passphrase only you know. Solia Health never receives the file or the passphrase, so we can't read it or recover a lost passphrase.${accounts ? " The optional account keeps the same kind of encrypted backup on Solia Health's server; Solia Health can't read it or recover that passphrase either." : ""}`;
/** The report's watch/ring sentence: only where a watch, ring or health app can be connected at all. */
export const potsFixedLine = (f) => (f.wearables ? "Readings Solia Health gets from a connected watch, ring or health app aren't included in this report or spreadsheet. Heart rates and blood pressures you type in yourself are, even if you read them off a watch." : null);
export const potsRemindersLine = (f, native) => (remindersInBuild(native, f)
  ? "Solia Health doesn't send medicine or drink reminders. The only reminder Solia Health can send is your check-in reminder, if you turned it on. If reminders help you, your phone's clock app can set them."
  : "Solia Health doesn't send medicine or drink reminders. If reminders help you, your phone's clock app can set them.");

/* ---------- fertility signs (L7, decision D6) ---------- */
/** The privacy line under Today's Fertility signs group and in Settings' "Track fertility signs" row. Each clause only
    where this build has the feature it names; all are true in every build (the fields live only in the day entries:
    contribute() gets { sym, sleepQ, flow } and the AI request body is { question }). */
export const fertPrivacyLine = (f) => (f.counts && f.ai ? "Kept on this device. Never part of weekly counts or sent to Solia Health's AI."
  : f.counts ? "Kept on this device. Never part of weekly counts."
  : f.ai ? "Kept on this device. Never sent to Solia Health's AI."
  : "Kept on this device.");
