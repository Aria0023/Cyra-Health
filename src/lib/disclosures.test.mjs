// Local-first L4: every flag-dependent privacy sentence (lib/disclosures.js). With every flag on, each
// builder must return the text the app showed before L4, byte for byte (the literals below are copied
// from the pre-L4 source); with fewer flags, shorter sentences that never mention an absent feature.
// Run: npm run test:unit
import test from "node:test";
import assert from "node:assert/strict";
import { FEATURE_NAMES, parseFeatures, remindersInBuild } from "./features.js";
import {
  andList, oxfordList, deleteAlso, serverSees, consentDeleteFact, consentDetails, filesSentence, WEAR_RESTORE_LINE, restoreFoot, restoreChanges,
  wipeConfirm, wipeMore, LEGACY_WEAR_LINE, intakeHint, startOverText, potsTodayFoot, potsTodayFootUnsaved, potsTodayFoot2, potsHintTail,
  potsNeverSent, potsFixedLine, potsRemindersLine, fertPrivacyLine,
} from "./disclosures.js";

/* 2026-12-17 (docs/plans/email-list-usage.md): "all" now also turns on usage and marketing. The pre-L4 pins below are for every
   flag that existed before them (ALL); ALL_NEW (truly every flag) is pinned in its own test further down. */
const ALL_NEW = parseFeatures("all"), DEF = parseFeatures(undefined), NONE = parseFeatures("none");
const ALL = { ...ALL_NEW, usage: false, marketing: false };
/* The shipping defaults before Task 2 turned wearables on (2026-11-12): the pins below were written for this set; DEF
   (with wearables) is checked against ALL's wearable sentences further down. */
const DEF0 = parseFeatures("ai,webReminders,signin,deviceSync");
/* Task 1 (sign-in required): with the signin flag and a server, bullets 2, 3 and the prefill bullet say there is an account. */
const SIGNIN = {
  anon: "Anonymous Mode keeps your name and email off this device's record. Your account still has the email you signed in with, if the service shared one.",
  keeps: "If you sign in, Solia Health's server keeps your account: how you signed in, your email and your name if the service shares it, and the last day you used your account. It keeps no profile of you: no age, health history or check-ins. If you use Pro's AI, it also counts how many questions and meal photos you sent this month and roughly what they cost, never what they said or showed. If you send feedback from You → Help & about with \"It's OK to reply to me\" on, it keeps that message with your account.",
  memAll: "Signing in with Apple, Google or Facebook, and Oura connect, leave what the service sent there in memory for 5 minutes at most, until this device collects it.",
  mem: "Signing in with Apple, Google or Facebook leaves what the service sent there in memory for 5 minutes at most, until your account is made.",
};

/* ---- the pre-L4 literals (RegisterScreen, DataControls, IntakeScreen, RecordUnavailableScreen, POTS) ---- */
const PRE = {
  serverSees: [
    "An encrypted backup keeps your name, email and other sign-up answers, except your ZIP and age band.",
    "Anonymous Mode skips your name and email entirely.",
    "Solia Health's servers keep no account and no profile of you in either mode: no age, health history or check-ins.",
    "A few optional choices send a little to Solia Health's server, and each one says exactly what before you turn it on.",
    "Two of them keep a little there while they're on. Browser reminders: this browser's push address and its encryption keys, your reminder days, time and time zone, and the last day a reminder went out. Fitbit/Garmin/Whoop sync: new readings, held up to 7 days until this device collects them.",
    "Turning one off erases it from Solia Health's server. If the server can't be reached then, Solia Health keeps asking until it confirms, and Delete everything tells you if anything stays connected.",
    "If you choose to share weekly counts, they're added to anonymous weekly totals that stay on the server.",
    "Sign-in prefill and Oura connect leave your name and email, or your Oura access, there for 5 minutes at most.",
    "Like any app that goes online, our server and its host see your device's internet address and app or browser type when the app connects. Solia Health's own code doesn't keep the address.",
  ],
  consentDeleteFact: "Delete everything from Settings, anytime. It also turns off reminders and disconnects Oura and Fitbit/Garmin/Whoop.",
  consentDetails: [
    "Features that send something: weekly counts, Solia Health's AI and wearable syncs. Each one tells you what it sends before you turn it on.",
    "Taking it out yourself means a doctor summary you open in email or copy, a visit report, POTS report or spreadsheet you save or share, which isn't locked, or a backup file you save, which stays locked with your passphrase.",
    "If Delete everything can't confirm that reminders are off and Oura and Fitbit/Garmin/Whoop are disconnected, Solia Health tells you what did and didn't happen, and keeps your record on this device until you choose.",
    "Deleting can't pull back what already left: anonymous counts you shared stay counted, questions and meal photos already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms, and readings Terra already collected stay under Terra's policy.",
  ],
  // L10 retired leaveDevice (its first paragraph is gone: the live dashboard names each flow and its state instead); its
  // second and third sentences live on as WEAR_RESTORE_LINE and filesSentence, byte-identical.
  wearRestore: "Restoring a backup brings back its wearable connections on this device.",
  filesSentence: "Files you make yourself, like your visit report or a POTS report or spreadsheet, go only where you save or send them. They aren't locked with a passphrase. Your visit report includes findings from a connected watch, ring or health app only while Device findings is ticked on it; no other file you make includes those readings.",
  restoreFoot: "Unlocked on this device with your passphrase. It replaces your record here. Oura and Fitbit/Garmin/Whoop connections in the backup come back unconfirmed until Solia Health checks them through its server; ones only on this device stay connected.",
  restoreChanges: [
    "Your settings are replaced too, except this device's choices about weekly counts, Solia Health's AI, browser reminders and appearance (light or dark, and the style).",
    "If the backup has Oura or Fitbit/Garmin/Whoop connected, that connection comes back on this device marked not confirmed, because it may have been ended since the backup was made. It counts as connected again once Solia Health confirms it through its server: Oura on a Sync that works (checked straight away, and removed from this device if it no longer works), Fitbit/Garmin/Whoop when readings arrive. A Fitbit/Garmin/Whoop connection you ended after the backup can't send readings, so tap Disconnect to remove it. One this device is still waiting to see disconnected isn't restored. A connection this device has now for the same service is replaced, so remove Solia Health in that account if you want it ended.",
    "A connection this device has that the backup doesn't (Oura or Fitbit/Garmin/Whoop) stays connected here and keeps fetching readings through Solia Health's server as before. Tap Disconnect under Wearables on Home if you don't want it.",
    // Added by L5 (cycle flags restored literally), directly before the POTS line, which stays last.
    "Cycles you left out of predictions are restored as the backup has them; a backup made before you left any out uses every cycle again.",
    "A backup made before you turned on POTS tools has no POTS log, so restoring it clears the POTS log on this device.",
  ],
  wipeConfirm: " Every check-in, POTS log, note, appointment and setting goes for good. This also turns off reminders and disconnects Oura and Fitbit/Garmin/Whoop. Solia Health's servers keep no copy of your log, so it can't be recovered unless you saved a backup.",
  wipeMoreWeb: [
    "If Solia Health's server, Oura or Fitbit/Garmin/Whoop can't confirm that, Solia Health tells you what did and didn't end and keeps your record on this device until you choose.",
    "Anonymous counts you already shared stay counted. Questions and meal photos already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms, and readings Terra already collected stay under Terra's policy.",
    "Report files you already saved or shared aren't on this device's record. Delete them wherever you put them.",
  ],
  appleHealth: "Apple Health or Health Connect access stays on until you turn it off in your phone's settings.",
  intakeHint: "Four quick taps. Your answers shape the whole app — one experience, built for where you are. Your answers stay on this device. (If you share weekly counts, your life stage is part of what's shared.)",
  startOver: " This deletes this phone's record for good and turns off reminders, but doesn't disconnect wearables. Solia Health keeps no copy of your record on its servers, so the only way back is an encrypted backup you saved — you can restore one on the next screen.",
  TODAY_FOOT: "Saved on this device as you tap. Solia Health's server never gets your POTS log, and it isn't part of weekly counts.",
  TODAY_FOOT_UNSAVED: {
    memory: "Not being saved: Solia Health couldn't open this browser's storage, so what you log here is lost when you close Solia Health. Solia Health's server never gets your POTS log, and it isn't part of weekly counts.",
    stale: "Solia Health couldn't confirm your latest taps were saved on this device; they may be lost when you close Solia Health. Solia Health's server never gets your POTS log, and it isn't part of weekly counts.",
  },
  TODAY_FOOT_2: "Never part of weekly counts. Solia Health can't diagnose POTS; only a clinician can.",
  HINT_TAIL: "Never part of weekly counts. Solia Health can't diagnose POTS; only a clinician can, and good notes make that visit faster.",
  potsNeverSent: "None of it is part of weekly counts, and none of it is sent to Solia Health's server or Solia Health's AI.",
  FIXED_LINE: "Readings Solia Health gets from a connected watch, ring or health app aren't included in this report or spreadsheet. Heart rates and blood pressures you type in yourself are, even if you read them off a watch.",
  REMINDERS_LINE: "Solia Health doesn't send medicine or drink reminders. The only reminder Solia Health can send is your check-in reminder, if you turned it on. If reminders help you, your phone's clock app can set them.",
};
const REMINDERS_SHORT = "Solia Health doesn't send medicine or drink reminders. If reminders help you, your phone's clock app can set them.";

/** Every builder's output for flags f on one platform, as a flat list of { name, text } (nulls dropped). */
const outputs = (f, native, server = true) => {
  const list = [
    ["serverSees", serverSees(f, server)], ["consentDeleteFact", consentDeleteFact(f, native)], ["consentDetails", consentDetails(f, native)],
    ["wearRestore", f.wearables ? WEAR_RESTORE_LINE : null], ["filesSentence", filesSentence(f)], ["restoreFoot", restoreFoot(f)], ["restoreChanges", restoreChanges(f)],
    ["wipeConfirm", wipeConfirm(f, native)], ["wipeMore", wipeMore(f, native)], ["intakeHint", intakeHint(f)],
    ["startOverText", startOverText(f)], ["potsTodayFoot", potsTodayFoot(f)], ["potsTodayFootUnsaved", Object.values(potsTodayFootUnsaved(f))],
    ["potsTodayFoot2", potsTodayFoot2(f)], ["potsHintTail", potsHintTail(f)], ["potsNeverSent", potsNeverSent(f)],
    ["potsFixedLine", potsFixedLine(f)], ["potsRemindersLine", potsRemindersLine(f, native)], ["fertPrivacyLine", fertPrivacyLine(f)],
  ];
  return list.flatMap(([name, v]) => (Array.isArray(v) ? v : [v]).filter((t) => t != null).map((text) => ({ name, text })));
};

test("disclosures: fertPrivacyLine (L7) has four variants, keyed on the counts and ai flags only", () => {
  const v = (counts, ai) => fertPrivacyLine({ ...NONE, counts, ai });
  assert.equal(v(true, true), "Kept on this device. Never part of weekly counts or sent to Solia Health's AI.");
  assert.equal(v(true, false), "Kept on this device. Never part of weekly counts.");
  assert.equal(v(false, true), "Kept on this device. Never sent to Solia Health's AI.");
  assert.equal(v(false, false), "Kept on this device.");
  assert.equal(fertPrivacyLine(ALL), v(true, true));
  assert.equal(fertPrivacyLine(DEF), v(false, true));
  assert.equal(fertPrivacyLine(NONE), v(false, false));
  // The other flags never change it.
  for (const n of FEATURE_NAMES) if (n !== "counts" && n !== "ai") assert.equal(fertPrivacyLine({ ...ALL, [n]: false }), v(true, true));
});

test("disclosures: list helpers", () => {
  assert.equal(andList([]), ""); assert.equal(andList(["a"]), "a"); assert.equal(andList(["a", "b"]), "a and b"); assert.equal(andList(["a", "b", "c"]), "a, b and c");
  assert.equal(oxfordList(["a"]), "a"); assert.equal(oxfordList(["a", "b"]), "a and b"); assert.equal(oxfordList(["a", "b", "c"]), "a, b, and c");
  assert.equal(deleteAlso(ALL, false), "turns off reminders and disconnects Oura and Fitbit/Garmin/Whoop");
  assert.equal(deleteAlso(DEF0, false), "turns off reminders");
  assert.equal(deleteAlso(DEF, false), "turns off reminders and disconnects Oura and Fitbit/Garmin/Whoop", "Task 2: wearables are on by default");
  assert.equal(deleteAlso(NONE, false), "");
  assert.equal(deleteAlso(NONE, true), "turns off reminders");
});

test("disclosures: with every flag on, web and phone, each builder is the pre-L4 text byte for byte", () => {
  for (const native of [false, true]) {
    // Task 1 changed three serverSees bullets on purpose (sign-in makes an account); the rest stay byte for byte.
    const signed = [PRE.serverSees[0], SIGNIN.anon, SIGNIN.keeps, ...PRE.serverSees.slice(3, 7), SIGNIN.memAll, PRE.serverSees[8]];
    assert.deepEqual(serverSees(ALL), signed);
    assert.deepEqual(serverSees(ALL, true), signed);
    assert.equal(consentDeleteFact(ALL, native), `${PRE.consentDeleteFact} It deletes your Solia Health account too, if you made one.`, "Task 1 adds the account sentence");
    assert.deepEqual(consentDetails(ALL, native), PRE.consentDetails);
    assert.equal(WEAR_RESTORE_LINE, PRE.wearRestore);
    assert.equal(filesSentence(ALL), PRE.filesSentence);
    assert.equal(restoreFoot(ALL), PRE.restoreFoot);
    assert.deepEqual(restoreChanges(ALL), [...PRE.restoreChanges.slice(0, 3), "If you're trying Solia Health as a guest, a restore doesn't restart or extend your guest time: the earlier start, the backup's or this device's, is kept.", PRE.restoreChanges[3], PRE.restoreChanges[4]], "2026-11-16: the guest window's sentence, in builds with sign-in");
    assert.equal(wipeConfirm(ALL, native), PRE.wipeConfirm.replace(" Solia Health's servers keep", " It deletes your Solia Health account too, if you made one. Solia Health's servers keep"), "Task 1 adds the account sentence");
    assert.deepEqual(wipeMore(ALL, native), native ? [PRE.wipeMoreWeb[0], PRE.wipeMoreWeb[1], PRE.appleHealth, PRE.wipeMoreWeb[2]] : PRE.wipeMoreWeb);
    assert.equal(intakeHint(ALL), PRE.intakeHint);
    assert.equal(startOverText(ALL), PRE.startOver);
    assert.equal(potsTodayFoot(ALL), PRE.TODAY_FOOT);
    assert.deepEqual(potsTodayFootUnsaved(ALL), PRE.TODAY_FOOT_UNSAVED);
    assert.equal(potsTodayFoot2(ALL), PRE.TODAY_FOOT_2);
    assert.equal(potsHintTail(ALL), PRE.HINT_TAIL);
    assert.equal(potsNeverSent(ALL), PRE.potsNeverSent);
    assert.equal(potsFixedLine(ALL), PRE.FIXED_LINE);
    assert.equal(potsRemindersLine(ALL, native), PRE.REMINDERS_LINE);
  }
});

test("disclosures: the shipping defaults before Task 2 (ai, webReminders, signin, deviceSync), web and phone", () => {
  const sees = [
    PRE.serverSees[0], SIGNIN.anon, SIGNIN.keeps,
    "A few optional choices send a little to Solia Health's server, and each one says exactly what before you turn it on.",
    "One of them keeps a little there while it's on. Browser reminders: this browser's push address and its encryption keys, your reminder days, time and time zone, and the last day a reminder went out.",
    "Turning it off erases it from Solia Health's server. If the server can't be reached then, Solia Health keeps asking until it confirms.",
    SIGNIN.mem,
    PRE.serverSees[8],
  ];
  assert.deepEqual(serverSees(DEF0, true), sees);
  assert.deepEqual(serverSees(DEF0, false), PRE.serverSees.slice(0, 3), "no server: no optional choice can reach one");
  for (const native of [false, true]) {
    assert.equal(consentDeleteFact(DEF0, native), "Delete everything from Settings, anytime. It also turns off reminders. It deletes your Solia Health account too, if you made one.");
    assert.equal(wipeConfirm(DEF0, native), " Every check-in, POTS log, note, appointment and setting goes for good. This also turns off reminders. It deletes your Solia Health account too, if you made one. Solia Health's servers keep no copy of your log, so it can't be recovered unless you saved a backup.");
  }
  assert.deepEqual(consentDetails(DEF0, false), [
    "A feature that sends something: Solia Health's AI. It tells you what it sends before you turn it on.",
    PRE.consentDetails[1],
    "If Delete everything can't confirm that reminders are off, Solia Health tells you what did and didn't happen, and keeps your record on this device until you choose.",
    "Deleting can't pull back what already left: questions and meal photos already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms.",
  ]);
  assert.deepEqual(consentDetails(DEF0, true), [consentDetails(DEF0, false)[0], PRE.consentDetails[1], consentDetails(DEF0, false)[3]], "phone: a cancel never needs the server");
  assert.equal(filesSentence(DEF0), "Files you make yourself, like your visit report or a POTS report or spreadsheet, go only where you save or send them. They aren't locked with a passphrase.");
  assert.equal(restoreFoot(DEF0), "Unlocked on this device with your passphrase. It replaces your record here.");
  assert.deepEqual(restoreChanges(DEF0), ["Your settings are replaced too, except this device's choices about Solia Health's AI, browser reminders and appearance (light or dark, and the style).", "If you're trying Solia Health as a guest, a restore doesn't restart or extend your guest time: the earlier start, the backup's or this device's, is kept.", PRE.restoreChanges[3], PRE.restoreChanges[4]]);
  assert.deepEqual(wipeMore(DEF0, false), [
    "If Solia Health's server can't confirm that, Solia Health tells you what did and didn't end and keeps your record on this device until you choose.",
    "Questions and meal photos already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms.",
    PRE.wipeMoreWeb[2],
  ]);
  // S3: the default build offers the on-phone sources (deviceSync), so the phone's Apple Health / Health Connect line is here too.
  assert.deepEqual(wipeMore(DEF0, true), ["Questions and meal photos already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms.", PRE.appleHealth, PRE.wipeMoreWeb[2]]);
  assert.equal(intakeHint(DEF0), "Four quick taps. Your answers shape the whole app — one experience, built for where you are. Your answers stay on this device.");
  assert.equal(startOverText(DEF0), " This deletes this phone's record for good and turns off reminders. Solia Health keeps no copy of your record on its servers, so the only way back is an encrypted backup you saved — you can restore one on the next screen.");
  assert.equal(potsTodayFoot(DEF0), "Saved on this device as you tap. Solia Health's server never gets your POTS log.");
  assert.deepEqual(potsTodayFootUnsaved(DEF0), {
    memory: "Not being saved: Solia Health couldn't open this browser's storage, so what you log here is lost when you close Solia Health. Solia Health's server never gets your POTS log.",
    stale: "Solia Health couldn't confirm your latest taps were saved on this device; they may be lost when you close Solia Health. Solia Health's server never gets your POTS log.",
  });
  assert.equal(potsTodayFoot2(DEF0), "Solia Health can't diagnose POTS; only a clinician can.");
  assert.equal(potsHintTail(DEF0), "Solia Health can't diagnose POTS; only a clinician can, and good notes make that visit faster.");
  assert.equal(potsNeverSent(DEF0), "None of it is sent to Solia Health's server or Solia Health's AI.");
  assert.equal(potsFixedLine(DEF0), null);
  assert.equal(potsRemindersLine(DEF0, false), PRE.REMINDERS_LINE);
  assert.equal(potsRemindersLine(DEF0, true), PRE.REMINDERS_LINE);
});

test("disclosures: none — the minimal outputs", () => {
  assert.deepEqual(serverSees(NONE, true), PRE.serverSees.slice(0, 3));
  assert.deepEqual(serverSees(NONE, false), PRE.serverSees.slice(0, 3));
  assert.equal(consentDeleteFact(NONE, false), "Delete everything from Settings, anytime.");
  assert.equal(consentDeleteFact(NONE, true), "Delete everything from Settings, anytime. It also turns off reminders.");
  for (const native of [false, true]) assert.deepEqual(consentDetails(NONE, native), [PRE.consentDetails[1]]);
  assert.equal(filesSentence(NONE), filesSentence(DEF0), "the files sentence depends on wearables only");
  assert.equal(filesSentence(DEF), PRE.filesSentence, "Task 2: the default build has wearables, so the files sentence names them");
  assert.deepEqual(restoreChanges(NONE), ["Your settings are replaced too, except this device's choices about appearance (light or dark, and the style).", PRE.restoreChanges[3], PRE.restoreChanges[4]]);
  assert.equal(wipeConfirm(NONE, false), " Every check-in, POTS log, note, appointment and setting goes for good. Solia Health's servers keep no copy of your log, so it can't be recovered unless you saved a backup.");
  assert.deepEqual(wipeMore(NONE, false), [PRE.wipeMoreWeb[2]]);
  assert.deepEqual(wipeMore(NONE, true), [PRE.wipeMoreWeb[2]]);
  assert.equal(potsNeverSent(NONE), "None of it is sent to Solia Health's server.");
  assert.equal(potsRemindersLine(NONE, false), REMINDERS_SHORT);
  assert.equal(potsRemindersLine(NONE, true), PRE.REMINDERS_LINE, "phones always have check-in reminders");
});

test("disclosures: restoreChanges and serverSees for all, default and none, with and without a server", () => {
  for (const server of [true, false]) {
    assert.deepEqual(serverSees(ALL, server), server ? [PRE.serverSees[0], SIGNIN.anon, SIGNIN.keeps, ...PRE.serverSees.slice(3, 7), SIGNIN.memAll, PRE.serverSees[8]] : PRE.serverSees.slice(0, 3));
    assert.equal(serverSees(DEF, server).length, server ? 8 : 3);
    for (const line of serverSees(ALL, server)) if (server) assert.doesNotMatch(line, /keep no account|prefill/, "a sign-in build never says there's no account");
    assert.deepEqual(serverSees(NONE, server), PRE.serverSees.slice(0, 3));
  }
  // restoreChanges names this device's choices, which a restore keeps whether or not the build has a server.
  assert.equal(restoreChanges(ALL)[0], PRE.restoreChanges[0]);
  assert.equal(restoreChanges(DEF)[0], "Your settings are replaced too, except this device's choices about Solia Health's AI, browser reminders and appearance (light or dark, and the style).");
  assert.equal(restoreChanges(NONE)[0], "Your settings are replaced too, except this device's choices about appearance (light or dark, and the style).");
  assert.equal(restoreChanges.length, 1, "takes only the flags: no server or platform wording");
  // L5: the cycles line is second to last and the POTS line stays last in every configuration (the POTS suites assert it).
  for (let mask = 0; mask < 1 << FEATURE_NAMES.length; mask++) {
    const list = restoreChanges(Object.fromEntries(FEATURE_NAMES.map((n, i) => [n, !!(mask & (1 << i))])));
    assert.equal(list[list.length - 1], PRE.restoreChanges[4]);
    assert.equal(list[list.length - 2], PRE.restoreChanges[3]);
  }
});

test("disclosures: singular forms for one feature", () => {
  const one = parseFeatures("ai");
  assert.equal(serverSees(one)[3], "One optional choice sends a little to Solia Health's server, and it says exactly what before you turn it on.");
  assert.equal(consentDetails(one, false)[0], "A feature that sends something: Solia Health's AI. It tells you what it sends before you turn it on.");
  assert.equal(filesSentence(parseFeatures("wearables")), PRE.filesSentence, "the wearable clause follows the wearables flag alone");
  const rem = parseFeatures("webReminders");
  assert.equal(serverSees(rem)[4], "It keeps a little there while it's on. Browser reminders: this browser's push address and its encryption keys, your reminder days, time and time zone, and the last day a reminder went out.");
  const wear = parseFeatures("wearables");
  assert.equal(serverSees(wear)[5], "Turning it off erases it from Solia Health's server. If the server can't be reached then, Solia Health keeps asking until it confirms, and Delete everything tells you if anything stays connected.");
  assert.ok(serverSees(wear).includes("Oura connect leaves your Oura access there for 5 minutes at most."));
  assert.ok(serverSees(parseFeatures("signin")).includes(SIGNIN.mem));
  assert.equal(consentDetails(wear, false)[2], "If Delete everything can't confirm that Oura and Fitbit/Garmin/Whoop are disconnected, Solia Health tells you what did and didn't happen, and keeps your record on this device until you choose.");
  assert.equal(wipeMore(wear, false)[1], "Readings Terra already collected stay under Terra's policy.");
});

/* A feature that is off is never named. Narrowed where a sentence legitimately uses the word for something else:
   counts matches the feature's names, not the verb ("It counts as connected again", a wearables sentence);
   signin's /Apple/ excludes "Apple Health" (a wearables sentence); web reminders exclude potsRemindersLine (its short
   form says Solia Health sends NO medicine or drink reminders) and startOverText (a phone-only screen, and phones always
   have reminders). LEGACY_WEAR_LINE is a constant for wearables-off builds, not a builder. */
const OFF_RE = {
  wearables: /Oura|Fitbit|Garmin|Whoop|Terra|wearable|watch, ring/,
  deviceSync: /Apple Health|Health Connect/, // passive tracking S3: the on-phone sources' access line follows this flag
  shop: /Shop by need|affiliate|commission/i, // Task C: no disclosure names the shop
  counts: /weekly counts|[Aa]nonymous counts|counts you|weekly totals/,
  ai: /Solia Health's AI|Anthropic/,
  signin: /Sign-in|Apple(?! Health)|Google|Facebook/,
  webReminders: /reminder/i,
  cloudBackup: /cloud/i,
  usage: /usage/i, // 2026-12-17: anonymous usage counts
  marketing: /news/i, // 2026-12-17: the news email list
};
test("disclosures: a feature that is off is never mentioned (each single flag off, each single flag on, web and phone)", () => {
  const configs = [];
  for (const n of FEATURE_NAMES) {
    configs.push({ label: `all but ${n}`, f: { ...ALL_NEW, [n]: false } });
    configs.push({ label: `only ${n}`, f: parseFeatures(n) });
  }
  configs.push({ label: "default", f: DEF }, { label: "none", f: NONE }, { label: "all", f: ALL_NEW }, { label: "marketing without sign-in", f: { ...ALL_NEW, signin: false } });
  for (const { label, f } of configs) {
    for (const native of [false, true]) {
      for (const { name, text } of outputs(f, native)) {
        for (const n of FEATURE_NAMES) {
          if (f[n]) continue;
          if (n === "webReminders" && (remindersInBuild(native, f) || name === "potsRemindersLine" || name === "startOverText")) continue;
          assert.ok(!OFF_RE[n].test(text), `${label}, ${native ? "phone" : "web"}: ${name} names ${n}: ${text}`);
        }
      }
    }
  }
});

test("disclosures: every output is a clean sentence in every configuration", () => {
  const all = [];
  const flagsets = [];
  for (let mask = 0; mask < 1 << FEATURE_NAMES.length; mask++) flagsets.push(Object.fromEntries(FEATURE_NAMES.map((n, i) => [n, !!(mask & (1 << i))])));
  for (const f of flagsets) for (const native of [false, true]) for (const server of [true, false]) all.push(...outputs(f, native, server));
  assert.ok(all.length > 1000);
  for (const { name, text } of all) {
    assert.equal(typeof text, "string", name);
    assert.ok(!/ {2}/.test(text), `${name}: double space: ${text}`);
    assert.ok(!text.includes(" ."), `${name}: " .": ${text}`);
    assert.ok(!text.includes("()"), `${name}: "()": ${text}`);
    assert.ok(!text.includes(", and."), `${name}: ", and.": ${text}`);
    assert.ok(!/^\s*,|,\s*$/.test(text), `${name}: dangling comma: ${text}`);
    assert.ok(/[.)]$/.test(text), `${name}: must end with . or ): ${text}`);
    assert.ok(text.trim().length > 10, `${name}: empty: ${text}`);
  }
  assert.ok(/[.)]$/.test(LEGACY_WEAR_LINE) && !/ {2}/.test(LEGACY_WEAR_LINE));
  assert.equal(LEGACY_WEAR_LINE, "Solia Health can't end a wearable connection from this version. If you connected Oura, Fitbit, Garmin or Whoop to Solia Health before, remove Solia Health in that account's connected apps (it may be listed as Cyra or Heard Health, and Fitbit, Garmin and Whoop may list it as Terra).");
});

/* 2026-12-17 (docs/plans/email-list-usage.md): with usage and marketing on, every list that says what the server keeps, what
   sends, what a restore keeps and what deleting can't pull back names them; nothing else changes. */
const NEWS = {
  keeps: `${SIGNIN.keeps} If you ask for news emails, it keeps your account email on its news list, with the day you agreed, until you turn them off or delete your account.`,
  three: "Three of them keep a little there while they're on. Browser reminders: this browser's push address and its encryption keys, your reminder days, time and time zone, and the last day a reminder went out. Fitbit/Garmin/Whoop sync: new readings, held up to 7 days until this device collects them. News emails: your account email on Solia Health's news list, with the day you agreed.",
  stay: "News emails stay on until the server confirms you turned them off, so if it can't be reached, try again later.",
  usage: "If you choose to share anonymous usage counts, they're added to daily usage totals that stay on the server, with no account or device id.",
};
test("disclosures: usage counts and news emails, with every flag on", () => {
  assert.deepEqual(serverSees(ALL_NEW), [PRE.serverSees[0], SIGNIN.anon, NEWS.keeps, PRE.serverSees[3], NEWS.three, PRE.serverSees[5], NEWS.stay, PRE.serverSees[6], NEWS.usage, SIGNIN.memAll, PRE.serverSees[8]]);
  assert.deepEqual(serverSees(ALL_NEW, false), PRE.serverSees.slice(0, 3), "no server: neither is offered");
  assert.equal(consentDetails(ALL_NEW, false)[0], "Features that send something: weekly counts, anonymous usage counts, Solia Health's AI and wearable syncs. Each one tells you what it sends before you turn it on.");
  assert.equal(consentDetails(ALL_NEW, false)[3], "Deleting can't pull back what already left: anonymous counts you shared stay counted, usage counts already sent stay in the daily totals, questions and meal photos already sent to Solia Health's AI stay with Anthropic for a limited time under its own terms, and readings Terra already collected stay under Terra's policy.");
  assert.equal(restoreChanges(ALL_NEW)[0], "Your settings are replaced too, except this device's choices about weekly counts, anonymous usage counts, Solia Health's AI, browser reminders and appearance (light or dark, and the style).");
  assert.equal(wipeMore(ALL_NEW, false)[1], `Anonymous counts you already shared stay counted. Usage counts already sent stay in the daily totals. ${PRE.wipeMoreWeb[1].replace("Anonymous counts you already shared stay counted. ", "")}`);
  // news alone (with sign-in): it is the one choice that keeps something
  const news = parseFeatures("signin,marketing");
  const ss = serverSees(news);
  assert.ok(ss.includes("A few optional choices send a little to Solia Health's server, and each one says exactly what before you turn it on."));
  assert.ok(ss.includes("One of them keeps a little there while it's on. News emails: your account email on Solia Health's news list, with the day you agreed."));
  assert.ok(ss.includes("Turning news emails off takes your email off the list once the server confirms it; if it can't be reached, they stay on until you try again."));
  assert.ok(!ss.some((l) => /keeps asking/.test(l)), "no retry promise for the news list");
  // usage alone
  assert.deepEqual(serverSees(parseFeatures("usage")).slice(3), ["One optional choice sends a little to Solia Health's server, and it says exactly what before you turn it on.", NEWS.usage, PRE.serverSees[8]]);
  // marketing without sign-in names no news (there is no account to hold it)
  assert.ok(!serverSees(parseFeatures("marketing")).some((l) => /news/i.test(l)));
  // the default build (both off) is unchanged
  assert.ok(!JSON.stringify(outputs(DEF, false)).match(/usage|news/i));
});
