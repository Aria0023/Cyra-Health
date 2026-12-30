import { planBadge, badgeLines } from "./lib/planBadge.js";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

/* ================================================================
   CYRA HEALTH — reference implementation
   Life stages: My Cycle · Pregnancy · Peri/Meno — exactly one per user.
   The health record (daily logs with their optional notes, her symptom list per stage, journal, intimacy log,
   trials, appointments, wearable rows once collected) lives in this component's state and is saved only
   on this device (IndexedDB or the app sandbox; lib/storage.js).
   Fertility signs on day entries (L7: cervical mucus, ovulation tests, basal temperature; lib/fertility.js) are part
   of those check-ins: they leave only inside the encrypted backup or the text she sends herself (the doctor email),
   never in weekly counts or a request to Cyra's AI. What can leave the
   device depends first on the features this build offers (VITE_FEATURES, lib/features.js;
   the default build offers only Ask Cyra's AI and web reminders, and makes no request at
   launch), then on her opt-in. Each flow, tagged with its flag, is disclosed where it is
   turned on (lib/disclosures.js holds the flag-dependent sentences):
   - [counts] with no health data: the stage-less read of last week's anonymous counts
     (GET /api/pulse) once per launch — IP address and user agent, like any request;
   - [counts] opt-in "Share anonymous weekly counts": life stage group + yes/no event flags,
     at most once a day, on a later day than the check-in (lib/pulse.js); the server
     keeps them only as weekly totals;
   - [ai] opt-in "Also ask Cyra's AI": only the typed question, and only when the
     on-device library has no answer (lib/askLibrary.js, runAsk below);
   - [wearables] opt-in Oura / Fitbit · Garmin · Whoop connections (lib/wearables.js): Oura
     readings pass through the server on each sync and are not kept; Fitbit/Garmin/
     Whoop readings wait in server memory (never on disk) for up to 7 days until this
     device collects them, and Terra keeps its own copy under its policy; the device
     sends its Oura tokens / Terra mailbox key in request bodies;
   - [webReminders] web reminders: the browser's push subscription (address and keys), reminder
     days, time and time zone (plus the last day a reminder went out, so there is never a
     second one) (lib/notifications.js); phone reminders are scheduled on the phone in every build;
   - [signin] Apple / Google / Facebook prefill of the name and email on step 1 (startSocial below);
   - only when she starts it: the encrypted backup file (lib/backup.js's file transport: a
     download, or the phone's share sheet), the doctor-summary email draft (mailto) and the
     copied summary text (ReportScreen). The encrypted backup file goes only where she saves it;
   - [cloudBackup] (calm R9; with a server and Pro) only if she makes the optional account: her record, encrypted on this
     device (backupCopy(snapshot()) under the account's key), to /api/backup/account with a hash of her email and a write
     token derived from her passphrase (lib/account.js); never the email, the passphrase or the key;
   - user-started file exports (the visit report from the Report, solia-health-visit-report-{date}.pdf, and
     the POTS report PDF/CSV, lib/files.js): a web download, or the
     phone share sheet via a plaintext file in the app cache that is deleted after sharing and
     swept at launch and wipe. No network. The POTS summary email draft and copied summary
     text work like the doctor summary (components/pots/PotsReport.jsx);
   - nothing for the app lock (L10, D4): the PIN hash, salt, settings and passkey id stay in a
     device-only slot (lib/storage.js) outside the record and WebAuthn runs on the device
     (lib/lock.js). Settings → Privacy & your data lists every flow above with its live state
     (lib/privacyFlows.js, components/PrivacyFlows.jsx).
   A flag never deletes or changes what is recorded: a record from a build with more features
   keeps its wearable rows and connections, queues and choices, and this build just doesn't show,
   send or contact them (a queued weekly-counts tally is never sent; with webReminders off, a web
   push subscription left on is cancelled and its address forgotten at launch, which is clean-up).
   The web build's service worker (public/sw.js) shows reminders and keeps Cyra's own app files
   for offline use; it fetches only those files from the site that serves Cyra and never stores
   health data or any server answer (spec A14.1, lib/pwa.js).
   Backend requests use ./lib/api.js (fetch), except the sign-in [signin], Oura and Terra
   [wearables] connection windows. These are browser navigations to `${API_BASE}/api/oauth/:id/start`,
   `${API_BASE}/api/integrations/oura/start` and the Terra widget URL that
   /api/integrations/terra/session returns, and each one ends on a backend callback or
   done page (startSocial below; lib/wearables.js). A build without VITE_API_BASE makes
   neither kind. No Anthropic call and no API key exist in client code.

   This file owns ALL state and derived data (useState / useMemo only).
   Screens live in ./screens, one file per screen; shared pieces in
   ./components; constants and pure engine functions in ./lib.
   The saved record's shape, version and key lists live in ./lib/record.js; entitlements in ./lib/plan.js.
   ================================================================ */

import { SYMS, GSYM, ALL_SYM, ENERGY_ID, SCORE_SCALE, stagePalettes, SYM_FAMILY, PRENATAL, vizVars, rampOf } from "./lib/constants.js";
import { seed, fmt, addDays, routeIntake, insights, predict, whyNoPrediction, cycleSummary, cleanCycleFlags, toggleExclude, periodHead, basisLine, symBurden, scoreLabel, dayScore, isPeriodDay, isImported, trimesterOf, foldQuick, scoreRgb, scoreColorOf, inkOn } from "./lib/engine.js";
import { DEFAULT_APPEARANCE, DEFAULT_STYLE, SYSTEM_DARK_QUERY, cleanAppearance, cleanStyle, resolveScheme, paletteFor, paletteVars, applyDocumentScheme } from "./lib/appearance.js";
import { API_BASE, hasServer } from "./lib/api.js";
import { DEMO_WEARABLES, VIA_SERVER, SOURCES, SOURCES_HERE, SERVER_IDS, connectSource, syncSource, disconnectSource, drainTerra, disconnectHelp } from "./lib/wearables.js";
import { makeAdapters, mergeSourceRows as mergeRows, cleanNightSkips, cleanConfirmations, cleanTrackStats, cleanSourceExtras, noteSource, skipNight, unskipNight, confirmDay, isConfirmed, noteConfirmation, setPreferred, dropSourceRows, liveSources } from "./lib/sources.js";
import { signalsFor, autoCardModel, skipLabel, CONFIRM_BODY, sourceRows, preferRows, howGoing } from "./lib/autoTracked.js";
import { confirmDueAt } from "./lib/confirmNight.js";
import AutoTrackedCard from "./components/AutoTrackedCard.jsx";
import DataSourcesCard from "./components/DataSourcesCard.jsx";
import { LearnContext, LearnSheet, LearnCard } from "./components/Learn.jsx";
import { LibraryPageDoor, LibraryEntryCard, loadLibrary } from "./components/LibraryDoor.jsx";
import { libraryStage, targetOf } from "./lib/library.js";
import { PartnerCard, PartnerSheet } from "./components/PartnerShare.jsx";
import { HelpCard, FeedbackSheet } from "./components/Feedback.jsx";
import { helpItems, sendFeedback, SUPPORT_EMAIL, FEEDBACK_COPY } from "./lib/feedback.js";
import { BUILD_STAMP, PLAN_COPY } from "./lib/about.js";
import { learnFor, learnFirst, learnOf } from "./lib/learn.js";
import { medlineFor } from "./lib/medlineplus.js";
import { cleanPartnerShare, partnerReminderAt, PARTNER_COPY } from "./lib/partner.js";
import { shareText, saveFile } from "./lib/files.js";
import { DevicesSheet, DevicesHomeCard } from "./components/Devices.jsx";
import { deviceRows, homeDevicesCard, cleanDevicesHint, deviceHowTo, terraShown, DEVICE_COPY } from "./lib/devices.js";
import { fetchServerSources, connectGlucose } from "./lib/wearables.js";
import { cleanGlucoseLog, summarize as glucoseDays, mergeGlucose, glucoseCard, demoReadings } from "./lib/glucose.js";
import GlucoseCard from "./components/GlucoseCard.jsx";
import { eventsForDay, fetchPulse, pickStage, queueEvents, queueDue, flushQueue, pruneQueue, mergeQueues, localDay, weekKey } from "./lib/pulse.js";
import { answerLocally, RED_FLAGS } from "./lib/askLibrary.js";
import { storage } from "./lib/storage.js";
import { PERSISTED, DEVICE_ONLY, DEVICE_PREFS, NOT_IN_BACKUP, RECORD, RECORD_VERSION, migrate, backupCopy, entryFor, phaseOf, saveDelay } from "./lib/record.js";
import { trackedIds, cleanSymPrefs, cleanNote } from "./lib/daylog.js";
import { periodSummary, patternFindings, homePick, recapFrom } from "./lib/insights.js";
import { encryptBackup, decryptBackup, fileTransport, backupFileName, backupKey, encryptWithKey, openBackup, decryptWithKey } from "./lib/backup.js";
import { ACCOUNTS_HERE, cloudAccountsFor } from "./lib/cloudBackup.js";
import { ACCOUNT_ERRORS, credentialsFor, cleanCloudAccount, mergeCloudAccount, nextCloudAccount, normEmail, contentSum, NO_ACCOUNT, ACCOUNT_COPY } from "./lib/account.js";
import { AccountSheet } from "./components/AccountParts.jsx";
import SignInStep, { SignInGate, GuestCreateSheet } from "./components/SignInStep.jsx";
import DataControls from "./components/DataControls.jsx";
import { signinMode, signinInBuild, gateNeeded, sessionFrom, cleanSignin, firstNameOf, whoLine, SIGNIN_COPY, REQUIRE_SIGNIN } from "./lib/signin.js";
import { accountsConfig, emailStart, emailVerify, providerFinish, signOutServer, deleteAccountServer, accountSeen } from "./lib/signinClient.js";
import { FEATURES, DEV_FLAGS, feature, remindersInBuild } from "./lib/features.js";
import { fertPrivacyLine, deleteAlso } from "./lib/disclosures.js";
import { cleanLock, hashPin, checkPin, newLock, afterFail, afterSuccess, awayMs, shouldLock, passkeyAvailable, createPasskey, verifyPasskey, forgotPinRecord, GRACE_MS, LOCK_COPY } from "./lib/lock.js";
import { flowRows, FLOW_COPY } from "./lib/privacyFlows.js";
import { MORE_FORM_EMPTY, moreFormFrom, moreFormKey, moreTouched, moreShown, pillShown, tagsUsed } from "./lib/dayMore.js";
import DayMore, { PregTestRow } from "./components/DayMore.jsx";
import { fertShown, isTTC, cleanFertPrefs, restoredFertPrefs, defaultTempUnit, FERT_FORM_EMPTY, fertFormFrom, fertFormKey, fertTouched, fertRead, fertWindow, fertSummary, fertSummaryLines, bbtShiftSentence, fertEmailLine, cleanFert, FERT_COPY } from "./lib/fertility.js";
import { cleanModules, setModuleOn, isModuleOn, modulesFor } from "./lib/modules.js";
import { cutsOf, cleanPregEnd, endPregnancy, undoEnd, markChosen, hideEnd, closeEnd, isQuiet, shopQuiet, quietShop, apptsFor, setAside, bringBack, END_COPY } from "./lib/pregEnd.js";
import { PregEndSheet } from "./components/PregnancyEnd.jsx";
import { cleanHomeTiles, homeTiles as tilesFor, pcosCycleCand, lastPeriodDay, heroModel, TILE_CATALOG, PREG_TILES, tileLogged, bodySteps, mindSteps, smallStep, PCOS_SIGNAL_IDS, EMPTY_LINE, dateEyebrow } from "./lib/home.js";
import { visitModel, paperForLocale } from "./lib/visitReport.js";
import { cleanQuestions, addQuestion } from "./lib/visitQuestions.js";
import { shelfKind } from "./lib/trying.js";
import { cycleTimeline, bodyRing, mindRing, ringInputs, sleepCards, cycleCards, pcosCards, trialCards, spreadCard, topCard, rankCards, usualOf, wearCards } from "./lib/patterns.js";
import { cleanExperiments, settle, startExperiment, skipWeek, markDay, runningOn, experimentStep, reviewWeek, weekCounts, countWords, weekSignals, pickExperiment, experimentFollowUp, lastFinished, experimentOf } from "./lib/experiments.js";
import { PLAN, can, exportsLeft, noteExport, planFor, aiWaitsForPayment } from "./lib/plan.js";
import { cleanMoodLog, cleanPracticeLog, cleanPracticeFavs, setMoodDay, toggleFeeling, addRun, setHelped, runsOn, toggleFav, nextPractice, practiceOf, moodByCycle, stripSentence, moodStrip, STRIP_MIN } from "./lib/mind.js";
import { syncReminders, wantsReminders, forgetOnServer, forgetOnServerWhy, knownEndpoints, unsubscribeBrowser, support as reminderSupport, registerConfirmActions, scheduleConfirm, onConfirmAction, schedulePartnerReminder, schedulePlanReminders, scheduleCycleReminders, askNotifyPermission, NUDGE_TIME } from "./lib/notifications.js";
import { cycleReminders, homeNotes, cleanCycleRemind, cycleRemindOffered, CYCLE_REMIND_DEFAULT, CYCLE_REMIND_COPY } from "./lib/cycleReminders.js";
import { CycleRemindersBody, CycleNotesCard } from "./components/CycleReminders.jsx";
import { isNative, hasPlugin, Haptics, Purchases, platform, appReturnUrl, newAppVerifier, waitForAppUrl, App as CapApp, Filesystem, Directory, Encoding, Share } from "./lib/native.js";
import { POTS_EMPTY, freshEmpty, cleanPots, isLockedPots, mergePots, samePots, newEpoch, eraseLog, turnOn, turnOff, resetPregClearance, localeUnits, dayTotals, markOffered, markStaleRunning, logDose, addIntake, intakeToast, asksSodium, removeItem as removePotsItem, setSettings as setPotsSettings, newId as newPotsId, nowHHMM } from "./lib/pots.js";
import { intakeText as potsIntakeText, ampm as potsAmpm } from "./components/pots/ui.js";
import { canLog, canImportHistory, cleanTrialStart, trialLine, trialDaysLeft } from "./lib/trial.js";
import { GUEST_HOURS, GUEST_COPY, canTryFirst, cleanGuestTime, cleanGuestNote, guestState, guestEndsAt, guestDeadline, guestStory, guestNoteNew, guestNear, nextGuestSeen, restoredGuestStart } from "./lib/guest.js";
import { SAVED_LINE } from "./lib/saved.js";
import { cleanGuide, hintFor, markSeen, replayGuide, gettingStarted } from "./lib/guide.js";
import { pregProgress, cleanKickSessions, kickAdd, kickUndo, kickStart, kickStop, kickEntry, foldKickTally, cleanKickTally } from "./lib/pregnancy.js";
import { REG_STAGE, STAGE_LABELS, ANSWER_BLANK, pruneForStage, pregWeekFrom, pcosModuleFrom, goalsForStages } from "./lib/onboarding.js";
import { registerWorker, whenActive, hasShellCache, checkForUpdate, applyUpdate, clearShellCaches, displayStandalone, currentInstallMode, listenForInstall, promptInstall, cleanInstallHint, mergeInstallHint, showInstallHint, offersInstall } from "./lib/pwa.js";

const DEMO_SEED = import.meta.env.VITE_DEMO_SEED === "true";
// The encrypted backup's file transport (lib/backup.js): a download in a browser, the share sheet on a phone.
const backupFile = fileTransport({ isNative, Filesystem, Directory, Encoding, Share });
// A stable empty list for what a build without a feature passes down (PotsPatterns' memo doesn't recompute).
const NO_ROWS = Object.freeze([]);
/* The plan (lib/plan.js): Pro only from a store purchase or the proDev QA flag. PLAN_NOW is the launch plan (before the
   store answers); the live plan inside the app is planFor(DEV_FLAGS, proOwnedNow). */
const PLAN_NOW = planFor(DEV_FLAGS, proOwned());
/* The app store (lib/purchase.js; owner decision D4): RevenueCat on a phone build that bundles it and has the platform's
   public SDK key; on the web, none. Nothing about her is ever given to it. */
const STORE = (() => {
  const plat = isNative() ? platform() : "web";
  const apiKey = plat === "ios" ? import.meta.env.VITE_REVENUECAT_IOS_KEY : plat === "android" ? import.meta.env.VITE_REVENUECAT_ANDROID_KEY : "";
  return storeFor({ platform: plat, plugin: plat !== "web" && hasPlugin("Purchases") ? Purchases : null, apiKey: apiKey || "" });
})();
/* The free week (lib/trial.js, owner decision 2026-11-12): the gate is on only where she can pay (a connected store) or
   in a QA build with the dev flag trialGate. Nobody is locked out of logging with no way to subscribe. */
const TRIAL_GATE = STORE.available || DEV_FLAGS.trialGate === true;
/* The optional account (calm R9, lib/account.js): its transport for this plan. Fail-closed: without the cloudBackup flag,
   a server and Pro (plan.can("cloudBackup")) every call is refused before any request. */
/* The account gate reads the live plan through planRef (set from planLive after each render). */
const planRef = { current: PLAN_NOW };
const ACCOUNTS = cloudAccountsFor(() => planRef.current);
const CLOUD_DEBOUNCE_MS = 8000; // the automatic back-up waits this long after the last saved change
const recordSig = (o) => JSON.stringify(RECORD.map((k) => o?.[k] ?? null));
const ZERO_SCALES = { fatigue: 0, pain: 0, moodq: 0, stress: 0 };
/* Push addresses Cyra's server still has to forget (every one is retried until confirmed). */
const cleanPending = (v) => (Array.isArray(v) ? [...new Set(v.filter((e) => typeof e === "string" && /^https:\/\//.test(e) && e.length <= 2048))].slice(0, 100) : []);
/* Fitbit/Garmin/Whoop disconnects Cyra's server couldn't confirm: { key } (or { ref } from an
   older version), kept on this device and asked again until the server confirms. */
const offId = (x) => x.key || x.ref;
const cleanTerraOff = (v) => {
  if (!Array.isArray(v)) return [];
  const ok = v.filter((x) => x && ((typeof x.key === "string" && /^[A-Za-z0-9_-]{43,128}$/.test(x.key)) || (typeof x.ref === "string" && /^[0-9a-f]{32}$/.test(x.ref))))
    .map((x) => (typeof x.key === "string" && x.key ? { key: x.key } : { ref: x.ref }));
  return ok.filter((x, i) => ok.findIndex((y) => offId(y) === offId(x)) === i).slice(0, 20);
};
import Shell from "./components/Shell.jsx";
import ScoreMeter from "./components/ScoreMeter.jsx";
import ScaleSection from "./components/ScaleSection.jsx";
import BodySignals from "./components/BodySignals.jsx";
import FertilitySigns from "./components/FertilitySigns.jsx";
import QuickCheckin from "./components/QuickCheckin.jsx";
import SettingsSheet from "./components/SettingsSheet.jsx";
import Icon from "./components/Icon.jsx";
import { UpdateRow } from "./components/Pwa.jsx";
import { reduceMotion } from "./lib/motion.js";
import SplashScreen from "./screens/SplashScreen.jsx";
import LockScreen from "./screens/LockScreen.jsx";
import RecordUnavailableScreen from "./screens/RecordUnavailableScreen.jsx";
import RegisterScreen from "./screens/RegisterScreen.jsx";
import { applyImport, undoImport } from "./lib/importHistory.js";
import IntakeScreen from "./screens/IntakeScreen.jsx";
import HomeScreen from "./screens/HomeScreen.jsx";
import { windowDays } from "./components/PatternCharts.jsx";
import HomePatterns from "./components/HomePatterns.jsx";
import TodayScreen from "./screens/TodayScreen.jsx";
import CalendarScreen from "./screens/CalendarScreen.jsx";
import PatternsScreen from "./screens/PatternsScreen.jsx";
import ReportScreen from "./screens/ReportScreen.jsx";
import AffectingCard from "./components/patterns/AffectingCard.jsx";
import { affectingModel } from "./lib/affecting.js";
import { reportModel } from "./lib/providerReport.js";
import ProviderReport from "./components/ProviderReport.jsx";
import { ShopContext, ShopEntryCard, ShopPage, ShopLink, ShopCoach } from "./components/Shop.jsx";
import SHOP_IMAGES from "./config/shop-images.json";
import SHOP_REVIEWED from "./config/shop-reviewed.json";
import { shopCategories, cleanShopHint, SHOP_PAGE_COPY } from "./lib/shop.js";
import { cleanShopCatalog, catalogDue, shopFor } from "./lib/shopCatalog.js";
import { fetchShopCatalog, SHOP_LIVE } from "./lib/shopLive.js";
import { sendShopTap, tapsOn } from "./lib/shopTaps.js";
import { shopHero, cleanShopSaved, toggleSaved, HERO_COPY } from "./lib/shopPhase.js";
import { noteArea, usageAfterSend, usageBody, usageClaim, usageKept, usageSwitched, usagePlan, sendUsage, cleanUsageDays, previewAreas, USAGE_COPY } from "./lib/usage.js";
import { getNews, putNews, sessionHasEmail, keepNewsAsk, newsAskOnLoad, wantsNews, NEWS_COPY } from "./lib/marketing.js";
import AFFILIATES from "./config/affiliates.json";
import YouScreen from "./screens/YouScreen.jsx";
import CyclesScreen from "./screens/CyclesScreen.jsx";
import { cycleStats, trendSeries } from "./lib/cycleStats.js";
import LogSheet from "./components/LogSheet.jsx";
import { wheelModel, wheelLines } from "./lib/cycleWheel.js";
import { KickSheet } from "./components/KickCounter.jsx";
import BodyLog from "./components/BodyLog.jsx";
import { SleepSheet, MoveSheet, MedsSheet, WeightSheet, PcosSheet, fmtDay as shortDay } from "./components/BodySheets.jsx";
import { cleanBodyLog, cleanLabs, cleanBodyPrefs, unitsOf, bodyDay, setSleepH, addMove, removeMove, togglePcos, setWeight, addLab, removeLab, moveTotals, logRows, periodDayOf, hoursText } from "./lib/bodylog.js";
import { NavPill } from "./components/ui/index.js";
import { localTabs, localItems, localPractice } from "./locales/index.js";
import { cleanLocale, setLocale, resolveLocale, applyDocumentLocale, getLocale, pickerShown, availableLocales } from "./lib/i18n.js";
import { TABS, viewsOf, tabOf, viewForTab, parseRoute, routeOf, logItemsFor, segmentOf } from "./lib/routes.js";
import { isYouPage, youRowId, pageOfSection, youPageOf } from "./lib/youMenu.js";
import { voiceSupported } from "./lib/voice.js";
import AskScreen from "./screens/AskScreen.jsx";
import MindTodayScreen from "./screens/MindTodayScreen.jsx";
import PracticesScreen from "./screens/PracticesScreen.jsx";
import JourneyScreen from "./screens/JourneyScreen.jsx";
import PracticeSheet from "./components/mind/PracticeSheet.jsx";
import ProSheet from "./components/ProSheet.jsx";
import { cleanProChip } from "./lib/plans.js";
import { AiSendSheet, WriteUpCard, ChatCard, AskSoliaCard, WriteUpHomeCard } from "./components/ai/AiParts.jsx";
import { buildSummary, checkSummary, summaryLines, weeklyBody, chatBody } from "./lib/aiSummary.js";
import { cleanAiPrefs, cleanAiChat, cleanAiWeekly, aiOffer, AI_COPY, askCard, ASK_COPY } from "./lib/aiFeatures.js";
import { aiStatus, aiSend, askEvidence, aiUsage, askAi } from "./lib/aiClient.js";
import EvidenceCard from "./components/ai/EvidenceCard.jsx";
import { evidenceBody, evidenceOffer, cleanSources, EVIDENCE_COPY } from "./lib/evidence.js";
import { storeFor, restorePurchases, proOwned, startStore, linkAccount, unlinkAccount } from "./lib/purchase.js";
import { cleanPromoCache, cleanPromoHidden, promosDue, promoFor, promoStageOf, isNewUser } from "./lib/promos.js";
import { fetchPromos, PROMOS_LIVE } from "./lib/promoLive.js";
import { webPriceLine } from "./lib/pricing.js";
import { bootAppConfig, keepAppConfig, webRefs } from "./lib/appConfig.js";
import { fetchAppConfig } from "./lib/appConfigLive.js";
import { orgView, cleanOrgRecord, orgFromSearch, ORG_COPY, ORG_STAGES } from "./lib/org.js";
import { joinOrg, peekOrg, leaveOrg } from "./lib/orgLive.js";
import { OrgCard, OrgCodeField, OrgJoinSheet } from "./components/OrgJoin.jsx";
import ConnectScreen from "./screens/ConnectScreen.jsx";
import PregTodayScreen from "./screens/PregTodayScreen.jsx";
import PregCalendarScreen from "./screens/PregCalendarScreen.jsx";
import MilestonesScreen from "./screens/MilestonesScreen.jsx";
import { upcomingAppts, pastAppts, buildIcs, icsName, planReminders, PLAN_COPY as SCHED_COPY } from "./lib/schedule.js";
import PotsScreen from "./screens/PotsScreen.jsx";
import PotsToday from "./components/pots/PotsToday.jsx";
import PotsSettings from "./components/pots/PotsSettings.jsx";
import PotsHome, { PotsOffer } from "./components/pots/PotsHome.jsx";
import GoalSheet from "./components/pots/GoalSheet.jsx";
import { MedSetup } from "./components/pots/MedEditor.jsx";
import { StandRunner, StandSection } from "./components/pots/StandTest.jsx";
import MovePlan from "./components/pots/MovePlan.jsx";
import { SessionRunner } from "./components/pots/MoveSession.jsx";
import PotsReport from "./components/pots/PotsReport.jsx";
import PotsPatterns from "./components/pots/PotsPatterns.jsx";
import { fmtDate } from "./lib/i18n.js";

/* Stage card -> life-stage experience (spec §4.3): REG_STAGE now lives in lib/onboarding.js (L11), the one routing and
   step map. finishReg routes with it; RegisterScreen colours each card's swatch and the chrome preview (regPal) from
   stagePalettes(REG_STAGE[label], STAGE_LABELS[label])[0] (Menopause & beyond wears the soft teal first, calm R1). Exactly one experience per user. */

export default function CyraDemo() {
  /* The organization she joined on this device (2026-11-25, upgrade-enterprise Task 3, lib/org.js; record key org,
     device-only): its public config, or null for Solia Health's own look. orgOffer: the one a ?org= link named, not joined yet. */
  const [org, setOrg] = useState(null);
  const [orgOffer, setOrgOffer] = useState(null);
  const orgId = org ? org.slug : "cyra";
  /* The owner's app settings (2026-11-25, upgrade-enterprise Task 2, lib/appConfig.js): the copy this device kept, then the
     one downloaded at start (a build with a server only). Not her data and never in her record. */
  const [appCfg, setAppCfg] = useState(bootAppConfig);
  const styleTouched = useRef(false); // she picked a style or palette herself: the owner's defaults for new people stop applying
  const [palIdx, setPalIdx] = useState(() => { const d = bootAppConfig()?.defaultPalette ?? 0; return { peri: d, preg: d, periods: d }; });
  const [phase, setPhase] = useState("splash"); // splash -> register (3–4 steps) -> app
  const [showTable, setShowTable] = useState(false);
  const [conn, setConn] = useState({ closeness: 5, desire: 5, friction: 2, load: 5 });
  const [intimacy, setIntimacy] = useState(null);
  const [after, setAfter] = useState(null);
  const [relationship, setRelationship] = useState(null);
  /* The free week's write guard (lib/trial.js). After the free week, without Pro, the health-log setters below refuse a
     change and open "Your free week is over" instead. Loading, restoring, cross-tab adoption and Delete everything use
     the raw setters (the `setters` map), so nothing she already logged is ever touched, hidden or blocked from export. */
  const [trialStart, setTrialStart] = useState(null);
  const [trialSheet, setTrialSheet] = useState(false);
  const logOkRef = useRef(true);
  const blockedAt = useRef(0); // a refused save also silences the toast its caller would show ("Added", "Saved")
  const guardLog = (set) => (v) => { if (logOkRef.current) { set(v); return true; } blockedAt.current = Date.now(); setTrialSheet(true); return false; };
  const [connLog, setConnLogRaw] = useState({});
  const setConnLog = useMemo(() => guardLog(setConnLogRaw), []);
  const [cadence, setCadence] = useState("daily");
  const [quietHours, setQuietHours] = useState("evening");
  const [showSettings, setShowSettings] = useState(false);
  const settingsBtnRef = useRef(null); // the header button a closed sheet hands focus back to (UI S1)
  const [quickMode, setQuickMode] = useState(true);
  const [expanded, setExpanded] = useState(false); // Today: "more detail" opened the full form for this visit (UI state only, never saved; quickMode is the preference)
  const [meds, setMedsRaw] = useState([]);
  const setMeds = useMemo(() => guardLog(setMedsRaw), []);
  const [medLog, setMedLogRaw] = useState({});
  const setMedLog = useMemo(() => guardLog(setMedLogRaw), []);
  const [newMed, setNewMed] = useState({ name: "", kind: "supp", started: localDay() });
  const [showMeds, setShowMeds] = useState(false);
  const [appts, setApptsRaw] = useState([]);
  const setAppts = useMemo(() => guardLog(setApptsRaw), []);
  const [newAppt, setNewAppt] = useState({ date: "", who: "", note: "", kind: null });
  const [showAppts, setShowAppts] = useState(false);
  const [planRemind, setPlanRemind] = useState(false); // lib/schedule.js: phone reminders for scheduled things and the care roadmap (record; off until she turns it on)
  const [cycleRemind, setCycleRemind] = useState(CYCLE_REMIND_DEFAULT); // lib/cycleReminders.js: period, fertile-window and pill reminders (record; each off until she turns it on)
  const [journal, setJournalRaw] = useState({});
  const setJournal = useMemo(() => guardLog(setJournalRaw), []);
  const [jDraft, setJDraft] = useState("");
  const [showJournal, setShowJournal] = useState(false);
  const [showRecap, setShowRecap] = useState(false);
  const [socialBusy, setSocialBusy] = useState(null);
  const [wearSources, setWearSources] = useState({});
  const [terraOff, setTerraOff] = useState([]); // unconfirmed Fitbit/Garmin/Whoop disconnects, asked again until confirmed
  const [wearData, setWearData] = useState([]);
  // Passive tracking S1 (lib/sources.js): her "Skip this night" reasons and "Looks right" taps (record, in backups) and this device's confirm counts (device-only, never in a backup).
  const [nightSkips, setNightSkips] = useState({});
  const [confirmations, setConfirmations] = useState({});
  const [trackStats, setTrackStats] = useState(() => cleanTrackStats(null));
  const [showWear, setShowWear] = useState(false);
  const [regStep, setRegStep] = useState(0);
  const [regTouched, setRegTouched] = useState({});
  // Registration (L11, lib/onboarding.js): phase-first, 3–4 steps — Stage, Device, Cycle or Pregnancy (skipped for
  // Menopause & beyond), Consent. Only the stage, a typical cycle length (cycle stages) and the consent box are
  // required; the other answers below are asked only in Settings → About you and stay empty here.
  // Registration answers are stored on this device. The only ones that ever reach a server
  // are opt-ins: with "Remind me" in a web browser (builds with webReminders), the reminder days,
  // time and time zone go to Cyra's server for web push; with weekly counts on (builds with
  // counts), the life-stage group goes out with the tallies; sign-in prefill (builds with signin)
  // puts the provider's name and email in server memory for at most 5 minutes. They also leave inside any encrypted backup she exports (the ZIP and age
  // band are left out). There is no Cyra account, so there is no password; name and email are
  // optional and are kept nowhere, not even on this device, in Anonymous Mode.
  const [reg, setReg] = useState({
    name: "", email: "", anon: false, age: null, zip: "",
    stage: null, stages: [], pcos: null, cycleLen: null, cycleReg: null, lastPeriod: "", dueDate: "",
    preg: null, births: null, contra: null,
    conditions: [], familyHx: [], meds: null,
    goals: [], sleep: null, activity: null,
    // Nothing is pre-ticked. notifOptin: reminders are off until she ticks "Remind me".
    // research: the "Share anonymous weekly counts" consent (also in Settings afterwards).
    notifOptin: false, research: false, terms: false,
  });
  const [acct, setAcct] = useState({ name: "", email: "", anon: false });
  const [research, setResearch] = useState(false); // "Share anonymous weekly counts" — see lib/pulse.js
  const [pulseQueue, setPulseQueue] = useState(null); // { day, stage, events } waiting on this device for a later launch
  const [pulseSent, setPulseSent] = useState(null); // { week, keys: ["stage|event"] } already sent this ISO week
  const [pulseLastSend, setPulseLastSend] = useState(null); // local day this browser / app install last sent a tally: at most one a day
  const [pulseRev, setPulseRev] = useState(0); // version of the sharing state above, so a stale tab can't roll it back
  const [askAI, setAskAI] = useState(false); // "Also ask Cyra's AI when the library has no answer" — off until she turns it on
  /* Cyra's weekly write-up and chat (calm R8, lib/aiFeatures.js, lib/aiSummary.js): her two switches and "Include lab
     values" (device-only consents, both off by default), the chat and the last write-up (device-only, never in a backup).
     aiState (the server check), aiSendOpen (the "What Cyra will send" sheet), aiBusy, aiNote and online are UI only. */
  const [aiPrefs, setAiPrefs] = useState(() => cleanAiPrefs(null));
  const [aiChat, setAiChat] = useState([]);
  const [aiWeekly, setAiWeekly] = useState(null);
  const [aiState, setAiState] = useState(null); // null | "checking" | "ready" | "unset" | "offline" | "error"
  const [aiSendOpen, setAiSendOpen] = useState(null); // { kind: "weekly" | "chat", body, lines, then? } | null
  const [aiBusy, setAiBusy] = useState(null); // "weekly" | "chat" | null
  const [aiNote, setAiNote] = useState({ weekly: null, chat: null });
  /* Ask with evidence (Pro, Task 3): the last answer, a note, busy, and the "What Solia Health will send" sheet. UI only:
     the answer is not saved anywhere (it leaves with the screen). */
  const [evOut, setEvOut] = useState(null);
  const [evNote, setEvNote] = useState(null);
  const [evBusy, setEvBusy] = useState(false);
  const [evSendOpen, setEvSendOpen] = useState(null); // { body, lines }
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine !== false);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  const [lastBackupAt, setLastBackupAt] = useState(null); // local day this device last made an encrypted backup (device-only, never in the file)
  /* The app lock (L10, decision D4; lib/lock.js). lockCfg is this device's app lock, read from its own device-only slot
     (lib/storage.js) after the record; never in the record, the autosave, other tabs' adoption or a backup. It is
     null (no lock), a LockCfg, or { unreadable: true } when the slot couldn't be read (the lock screen then offers
     Try again and the Forgot options). locked: the lock screen is showing. passkeyOk: a user-verifying platform
     authenticator exists (probed only while a lock exists). initialRestore: the splash opens its restore form after
     a forgotten-PIN restore that emptied the device but couldn't write the backup (#restore). */
  const [lockCfg, setLockCfg] = useState(null);
  const [locked, setLocked] = useState(false);
  const [passkeyOk, setPasskeyOk] = useState(false);
  const [initialRestore, setInitialRestore] = useState(false);
  const hidden = useRef(null);        // { at, mono, graced } while the app is hidden
  const graceUntil = useRef(0);       // until when a hide is a hand-off Cyra started (holdLock)
  const passkeyAbort = useRef(null);  // the passkey prompt under way on the lock screen
  const forgotBackup = useRef(null);  // the decrypted backup held in memory only between "Open my backup" and the restore
  const restoredNote = useRef(null);  // "restored" | "rem" | "failed": what to say once hydrated, from the #restored / #restore hash
  const lockHooks = useRef({ hide: () => {}, show: () => {} });
  /* Installable web app (spec A14.1, lib/pwa.js). installHint is persisted (device-only, never in
     a backup, only ever gets stronger: null → "dismissed" → "installed"); the rest is UI only. */
  const [installMode, setInstallMode] = useState("none"); // "none" | "prompt" | "ios" | "standalone"
  const [installHint, setInstallHint] = useState(null);
  const [updateReady, setUpdateReady] = useState(false); // an updated worker is waiting: the header shows "A new version of Cyra is ready · Reload"
  const [offlineReady, setOfflineReady] = useState(false); // the worker is active and its cyra-shell-* cache exists: Your data says so
  const [settingsFocus, setSettingsFocus] = useState(null); // null | "install": Settings opens on its Install group (Home's iOS tip)
  const [stage, setStage] = useState(null);
  const [stageName, setStageName] = useState("");
  const [ob, setOb] = useState({ step: 0, preg: null, age: null, per: null, vms: null });
  const [obBusy, setObBusy] = useState(false);
  const [welcome, setWelcome] = useState("");
  const [appTab, setAppTab] = useState("patterns");
  const [days, setDaysRaw] = useState(() => (DEMO_SEED ? seed() : []));
  const setDays = useMemo(() => guardLog(setDaysRaw), []);
  /* Bring your history (2026-12-21, lib/importHistory.js): period days from another app's export, read on this device.
     Free for everyone, so it uses the raw setter (the free week's guard is for logging, and this never changes a day she
     logged). lastImport is this session's undo: the entries the last import added; it is never saved. */
  const [lastImport, setLastImport] = useState(null);
  const importOkRef = useRef(true);
  const addHistory = (add) => { if (!importOkRef.current) return 0; const r = applyImport(days, add); if (r.added.length) { setDaysRaw(r.days); setLastImport(r.added); } return r.added.length; };
  const undoHistory = () => { const r = undoImport(days, lastImport); if (r.removed) setDaysRaw(r.days); setLastImport(null); return r; };
  const historyProps = { days, onApply: addHistory, onUndo: undoHistory, lastCount: lastImport ? lastImport.length : 0 };
  const [draft, setDraft] = useState({});
  const [dayNote, setDayNote] = useState(""); // the check-in form's day note (L6), saved on the entry as note
  const [sleepQ, setSleepQ] = useState(null);
  const [kicks, setKicks] = useState(0);
  const [kickTally, setKickTally] = useState(null); // { day, n, sessions?, run? }: today's kick count, timed counts and a timed count in progress (lib/pregnancy.js); saved as she taps
  const [pregTab, setPregTab] = useState("home");
  const [pregLog, setPregLogRaw] = useState({});
  const setPregLog = useMemo(() => guardLog(setPregLogRaw), []);
  const kickGate = useMemo(() => guardLog(() => {}), []); // starting a timed kick count is logging too
  const [pregSel, setPregSel] = useState(null);
  const [scales, setScales] = useState({ fatigue: 0, pain: 0, moodq: 0, stress: 0 });
  const [flow, setFlow] = useState(null);
  const [disch, setDisch] = useState(null);
  const [odor, setOdor] = useState(null);
  const [bodyOdor, setBodyOdor] = useState(null);
  const [showBody, setShowBody] = useState(false);
  const [askQ, setAskQ] = useState("");
  const [askBusy, setAskBusy] = useState(false);
  const [askOut, setAskOut] = useState(null);
  const [selDay, setSelDay] = useState(null);
  const [editDate, setEditDate] = useState(null);
  const [editPeriod, setEditPeriod] = useState(false);
  const [toast, setToast] = useState("");
  /* Navigation (calm R2, lib/routes.js): appTab / pregTab hold the view; the five tabs and their segments derive from it.
     logOpen: the "+" log sheet (UI only). youSection: a part of the You page to bring into view ("care" from an old
     #/care link). */
  const [logOpen, setLogOpen] = useState(false);
  const [youSection, setYouSection] = useState(null);
  const [repaint, setRepaint] = useState(false); // true for --t-slow after a palette change: chrome colours crossfade together
  /* Appearance (L2, spec §8.4): her choice (persisted, a DEVICE_PREFS key), the device's own light/dark
     setting (matchMedia, followed live) and whether a print is under way (always light). */
  const [appearance, setAppearance] = useState(DEFAULT_APPEARANCE);
  const [uiStyle, setUiStyle] = useState(() => cleanStyle(bootAppConfig()?.defaultStyle || DEFAULT_STYLE)); // Solia: Soft or Mono, a device preference like appearance (lib/appearance.js STYLES)
  const [uiLocale, setUiLocale] = useState(null); // calm R10: null = follow this device's language (lib/i18n.js)
  const [systemDark, setSystemDark] = useState(() => typeof matchMedia === "function" && matchMedia(SYSTEM_DARK_QUERY).matches);
  const [printing, setPrinting] = useState(false);
  const scheme = resolveScheme(appearance, systemDark, printing);
  const [hydrated, setHydrated] = useState(false);
  const [recordUnavailable, setRecordUnavailable] = useState(false); // phone: the record exists but can't be read right now
  const [recordLocked, setRecordLocked] = useState(false); // iOS: unreadable because the phone is locked (file protection)
  const [storageDriver, setStorageDriver] = useState(null); // where the record really is, for Settings → Your data (null until probed)
  const [holdWeek, setHoldWeek] = useState(null); // the week-only hold (lib/storage.js), so Delete everything can say it stays
  const [regAnswers, setRegAnswers] = useState(null); // registration answers (no name or email in Anonymous Mode)
  // Cycles she left out of predictions, { [startIso]: { exclude: true } }; part of the record and of backups (L5).
  const [cycleFlags, setCycleFlags] = useState({});
  // Her symptom list per stage id, { periods?, peri?, preg? } × { order, hidden, added } (lib/daylog.js); part of the record and of backups (L6).
  const [symPrefs, setSymPrefs] = useState({});
  /* Fertility signs (L7, decision D6; lib/fertility.js): fertSigns = { on, unit } is part of the record and of backups
     (on null = the stage default: on for Trying to conceive, off for My Cycle); fert is the check-in form's group
     (form state, saved on the day entry as cm / opk / bbt). Shown only in stage periods (fertShown), never sent anywhere. */
  const [fertSigns, setFertSigns] = useState({ on: null, unit: null });
  /* Condition modules (calm R1, lib/modules.js): { pcos?: { on, since } }, part of the record and of backups, never sent
     anywhere. POTS stays in `pots` (isModuleOn reads pots.on). No screen reads it yet: R2/R4/R7 surface PCOS. */
  const [modules, setModules] = useState({});
  /* Home v2 (calm R3, lib/home.js): homeTiles = her Quick log tiles (null = Cyra's default set; 2–4 ids), part of the
     record and of backups (no health data). homeStepSkip = { day, id } when she said "Not today" to the small step:
     this device only, never in a backup file. */
  const [homeTiles, setHomeTiles] = useState(null);
  const [homeStepSkip, setHomeStepSkip] = useState(null);
  /* Finding her way around (lib/guide.js): which one-time tips she has seen, Getting started hidden, and the day of a
     "Show me around again". Device-only, never in a backup. tip is the tip on screen now (UI only). */
  const [guide, setGuide] = useState(() => cleanGuide(null));
  const [tip, setTip] = useState(null);
  /* The fast log's second half (calm R4, lib/bodylog.js): hours slept, movement, PCOS day chips and an optional weight
     by day; dated values she types; her units and the weight switch. Record keys, in backups, never sent anywhere.
     bodySheet: which logger sheet is open, { kind: "sleep"|"move"|"meds"|"pcos"|"weight", day } (UI only). */
  const [bodyLog, setBodyLogRaw] = useState({});
  const setBodyLog = useMemo(() => guardLog(setBodyLogRaw), []);
  const [labs, setLabsRaw] = useState([]);
  const setLabs = useMemo(() => guardLog(setLabsRaw), []);
  // Her own "Questions for my visit" for the visit report (lib/visitQuestions.js): record, in backups.
  const [visitQuestions, setVisitQuestionsRaw] = useState([]);
  const setVisitQuestions = useMemo(() => guardLog(setVisitQuestionsRaw), []);
  const [bodyPrefs, setBodyPrefs] = useState(() => cleanBodyPrefs(null));
  const [bodySheet, setBodySheet] = useState(null);
  /* Mind (calm R5, lib/mind.js): the mood check-in by day, the practices she ran (with "Which one helped?"), her
     favourite practices (record keys, in backups) and this phone's vibration choice (device-only). practiceOpen and
     proOpen are UI only. */
  const [moodLog, setMoodLogRaw] = useState({});
  const setMoodLog = useMemo(() => guardLog(setMoodLogRaw), []);
  const [practiceLog, setPracticeLog] = useState([]);
  const [practiceFavs, setPracticeFavs] = useState([]);
  const [practiceHaptics, setPracticeHaptics] = useState(false);
  const [practiceVoice, setPracticeVoice] = useState(false); // Task 3: the voice guide, remembered on this device
  /* Home's Ask Solia card (2026-11-19, lib/aiFeatures.js askCard): askCardOff is true once she hides it on this device
     (device-only, never in a backup; You brings it back). askSeed (UI only) is the question she typed there, handed once
     to the chat or evidence card's own box: { kind: "chat" | "evidence", text, n }. It is typed in, never sent. */
  const [askCardOff, setAskCardOff] = useState(false);
  /* Home's "More for today" (2026-11-25, docs/plans/critique-fixes.md Task 2): true while that folded group is open on this
     device (device-only, never in a backup); it starts folded. */
  const [homeMore, setHomeMore] = useState(false);
  const [askSeed, setAskSeed] = useState(null);
  const [shopTapsOff, setShopTapsOff] = useState(false); // 2026-11-19: the old opt-out key; kept so older records load, no longer read (2026-11-25)
  /* Anonymous usage counts (2026-12-17, lib/usage.js): her switch (opt-in), the last send day and the places opened. All
     device-only and never in a backup; nothing is noted or sent unless the usage flag, a server and her switch are on. */
  const USAGE_LIVE = FEATURES.usage && hasServer();
  const [usageOn, setUsageOn] = useState(false);
  const [usageLastSend, setUsageLastSend] = useState(null);
  const [usageDays, setUsageDays] = useState(null);
  const usageOnRef = useRef(usageOn); usageOnRef.current = usageOn;
  const usageTurnedOn = useRef(false); // turned on in this tab and not stored by the autosave yet: only then may it replace a stored "off"
  // News emails (2026-12-17, lib/marketing.js): the sign-in step's unticked box, kept only until the sign-in it was ticked for.
  const [newsAsk, setNewsAsk] = useState(false);
  const newsAskRef = useRef(newsAsk); newsAskRef.current = newsAsk;
  const [shopTapsOn, setShopTapsOn] = useState(false); // 2026-11-25 (lib/shopTaps.js, critique-fixes Task 3): "Count my shop taps anonymously" turned ON on this device (opt-in)
  const [practiceOpen, setPracticeOpen] = useState(null); // { id, need } | null
  const [proOpen, setProOpen] = useState(false);
  /* Whether the store says Pro is active (device-only, UI state; re-asked at every launch, never in a backup). */
  const [proOwnedNow, setProOwnedNow] = useState(false);
  // 2026-12-20: whether that Pro is PAID (not a store free trial yet): AI is for paying customers only (lib/plan.js
  // AI_FEATURES, lib/purchase.js paidPro). False until the store answers, like proOwnedNow.
  const [proPaidNow, setProPaidNow] = useState(false);
  /* For a free Pro grant made in the partner portal (portal subscriptions Task 3): its end date, else null (UI state). */
  const [proUntilNow, setProUntilNow] = useState(null);
  const takeStore = (r) => { if (r && r.ok) { setProOwnedNow(r.owned); setProPaidNow(r.owned && r.paid === true); setProUntilNow(r.owned ? r.until || null : null); } };
  useEffect(() => { let live = true; startStore(STORE).then((r) => { if (live) takeStore(r); }); return () => { live = false; }; }, []);
  const planLive = planFor(DEV_FLAGS, proOwnedNow, proPaidNow);
  useEffect(() => { planRef.current = planLive; }, [planLive]);
  /* The optional account (calm R9): cloudAccount { rev, acct } is device-only and never in any backup (it holds the
     backup key and write token; lib/account.js). cloudSync, acctSheet and acctChoice are UI only. */
  const [cloudAccount, setCloudAccount] = useState(NO_ACCOUNT);
  /* Sign-in (Task 1, lib/signin.js): signin is this device's session with her Solia Health account (device-only, never in
     a backup); signinCfg is what the server said it offers (null until asked, "offline" when it couldn't be reached). */
  const [signin, setSignin] = useState(null);
  // Monthly AI allowance (backend ai/usage.js): { evidence|chat|weekly: { used, limit } } as the server last said. Memory
  // only. Each limit is the count for her plan; a spend budget can end the month sooner, so the app says "Up to".
  const [aiLeft, setAiLeft] = useState({});
  // Once per sign-in, in the app (not during registration) and only with Pro's AI: ask the server how much of this
  // month's allowance is left (GET with her session token, no body).
  const aiPlan = can("aiEvidence", planLive) || can("aiChat", planLive) || can("aiPatternReports", planLive);
  useEffect(() => {
    const token = signin?.token;
    if (!token || phase !== "app" || !aiPlan || !FEATURES.ai || !hasServer()) { setAiLeft({}); return undefined; }
    let live = true;
    aiUsage(token).then((u) => { if (live && u) setAiLeft({ evidence: u.evidence, chat: u.chat, weekly: u.weekly }); });
    return () => { live = false; };
  }, [signin?.token, phase, aiPlan]);
  const signinRef = useRef(null); signinRef.current = signin;
  const signedOutHere = useRef(false); // this tab signed out or deleted the account: another tab's copy must not come back
  const [signinCfg, setSigninCfg] = useState(null);
  /* Connect your devices (Task 2, lib/devices.js): devicesHint is "hidden" once she taps Not now on Home's card (device-only);
     devicesOpen is the sheet (UI only); serverSources is what the server said it can connect (asked when the list shows). */
  const [devicesHint, setDevicesHint] = useState(null);
  /* Plans (2026-11-15): proChip was the local day Home last showed "Pro · 7-day free trial" (device-only, never in a
     backup). Home no longer shows that note (2026-11-25, critique-fixes Task 1: the header's plan badge is the one place
     for the plan); the key is kept, unchanged, so records written before still load and validate. */
  const [proChip, setProChip] = useState(null);
  /* The guest window (2026-11-16, lib/guest.js): guestStart is when she first tapped "Try it first" (her record and
     encrypted backups; null once she has signed in here); guestSeen is the latest time this device has seen while she
     was a guest (device-only: a clock moved back never extends the window); guestNote is the local day Home last showed
     the guest line (device-only) and guestNoteNow whether it shows in this visit (UI only). guestClock is the time the
     window is judged at: read when the record loads and each time the app comes back to the front, so the sign-in
     screen appears the next time she opens the app, never in the middle of something. createOpen is the "Create your
     account" sheet a guest opens from Home or You (UI only). */
  const [guestStart, setGuestStart] = useState(null);
  const [guestSeen, setGuestSeen] = useState(null);
  const [guestNote, setGuestNote] = useState(null);
  const [guestNoteNow, setGuestNoteNow] = useState(false);
  const [guestClock, setGuestClock] = useState(() => Date.now());
  const [createOpen, setCreateOpen] = useState(false);
  const SIGNIN_BUILD = signinInBuild(FEATURES, hasServer());
  // News emails (2026-12-17, lib/marketing.js): only with the marketing flag, a server and sign-in.
  const NEWS_LIVE = SIGNIN_BUILD && FEATURES.marketing === true;
  // Unticking forgets any choice kept for a web redirect at once (lib/marketing.js).
  const newsBox = NEWS_LIVE ? { on: newsAsk, set: (v) => { setNewsAsk(v); if (v !== true) keepNewsAsk(false); } } : null;
  const signMode = signinMode({ build: FEATURES.signin, server: hasServer(), config: signinCfg });
  const guest = guestState({ mode: signMode, signedIn: !!signin, start: guestStart, now: guestClock, seen: guestSeen });
  const guestWhen = guestStart ? guestDeadline(guestEndsAt(guestStart)) : "";
  const guestStoryNow = guestStory({ hours: GUEST_HOURS, trialGate: TRIAL_GATE });
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [serverSources, setServerSources] = useState(null);
  /* Task A (2026-11-14): Share with a partner. partnerShare { pick, remind } is her ticks and the reminder switch (record, in
     backups; lib/partner.js); partnerOpen and learnOpen (an explainer id from lib/learn.js) are UI only. */
  const [partnerShare, setPartnerShare] = useState(() => cleanPartnerShare(null));
  const [partnerOpen, setPartnerOpen] = useState(false);
  const [feedbackKind, setFeedbackKind] = useState(null); // 2026-11-19 (lib/feedback.js): "feedback" | "problem" while the sheet is open
  const [learnOpen, setLearnOpen] = useState(null);
  /* Task B: blood glucose read on the phone from Apple Health / Health Connect (lib/glucose.js glucoseLog: which apps she
     connected, when it last synced, one summary per day; record, in backups). */
  const [glucoseLog, setGlucoseLog] = useState(() => cleanGlucoseLog(null));
  /* Shop by need (Task C; its own page since 2026-11-15, plans-shop-page Task 3): shopPage is null or { cat } while the
     page is open under the current tab (UI only). shopFrom is the control that opened it, where Back returns focus. */
  const [shopPage, setShopPage] = useState(null);
  const shopFrom = useRef(null);
  /* The Library (2026-12-24, lib/library.js): null, or { topic, tab } while its index or a topic is open over the current
     tab (UI only: never saved, sent or put in the address). patOpen: the pattern card a topic's tool asked for. */
  const [libPage, setLibPage] = useState(null);
  const patOpen = useRef(null);
  // The Library's topics are their own file of this app: fetched once for everyone after the first screen, never on her tap.
  useEffect(() => { if (!stage) return undefined; const id = setTimeout(() => { loadLibrary().catch(() => {}); }, 1500); return () => clearTimeout(id); }, [!stage]); // eslint-disable-line react-hooks/exhaustive-deps
  /* The live Shop catalog (2026-11-15, partner portal Task 3, lib/shopCatalog.js): in a build with a server and the shop
     flag, the published catalog is downloaded when the Shop page opens and at most once a day otherwise, with one plain
     GET that carries nothing about her (lib/shopLive.js). shopCatalog is the cleaned copy and when it came (device-only,
     never in a backup); null = the bundled catalog. A server answer that fails the cleaner drops the copy (bundled
     again); no answer at all keeps it. */
  const [shopCatalog, setShopCatalog] = useState(null);
  /* Promotions (2026-11-15, portal subscriptions Task 3, lib/promos.js): the live list is downloaded with one plain GET that
     carries nothing about her (lib/promoLive.js), when the Pro sheet or You opens and at most once a day; whether one is
     for her is decided here on the device. promos (the list and when) and promoHidden (ids she hid) are device-only. */
  const [promos, setPromos] = useState(null);
  const [promoHidden, setPromoHidden] = useState([]);
  const promoFetching = useRef(false);
  const refreshPromos = async () => {
    if (!PROMOS_LIVE || promoFetching.current) return;
    promoFetching.current = true;
    try {
      const r = await fetchPromos();
      if (r.ok) setPromos({ at: new Date().toISOString(), list: r.list });
      else if (r.invalid) setPromos(null);
    } finally { promoFetching.current = false; }
  };
  const hidePromo = (id) => setPromoHidden((h) => cleanPromoHidden([...h, id]));
  const shopFetching = useRef(false);
  const refreshShop = async () => {
    if (!SHOP_LIVE || shopFetching.current) return;
    shopFetching.current = true;
    try {
      const r = await fetchShopCatalog();
      if (r.ok) setShopCatalog({ at: new Date().toISOString(), data: r.data });
      else if (r.invalid) setShopCatalog(null);
    } finally { shopFetching.current = false; }
  };
  /* The Shop's entry points (2026-11-19, docs/plans/visible-features.md Task 2): shopHint is the device-only { home, coach }
     (lib/shop.js cleanShopHint; never in a backup): coach is true once this device showed the one-time "New: Shop by
     need" hint under the header's pill. coachNow is whether the hint shows in this visit (UI only). */
  const [shopHint, setShopHint] = useState(() => cleanShopHint(null));
  const [pregEnd, setPregEnd] = useState(null); // lib/pregEnd.js: a pregnancy that ended (record, in backups; never sent)
  const [endStep, setEndStep] = useState(null); // its sheet: null | "confirm" | "next" | "after"
  const [leftPreg, setLeftPreg] = useState(false); // "change" was tapped in Pregnancy: the stage questions offer the same way out
  const [shopSaved, setShopSaved] = useState([]); // lib/shopPhase.js: the products she saved with the heart (record, in backups; never sent)
  const [coachNow, setCoachNow] = useState(false);
  const shopBtnRef = useRef(null);
  const openShop = (cat = null) => {
    setCoachNow(false);
    const a = document.activeElement;
    shopFrom.current = a && a !== document.body && !a.closest?.("[role=dialog]") ? a : null;
    setDevicesOpen(false); setShowSettings(false); setLogOpen(false); setPotsOpen(false);
    setShopPage({ cat: cat || null, at: Date.now() });
    refreshShop();
  };
  const [cloudSync, setCloudSync] = useState({ state: "idle", conflict: null, error: null });
  const [acctSheet, setAcctSheet] = useState(null); // "create" | "signin" | null
  const [acctChoice, setAcctChoice] = useState(null); // { saved, acct } while a sign-in waits for "Use the backup / Keep this device's log"
  /* Patterns (calm R6, lib/experiments.js): the weekly review's experiment — the one running, the week whose offer she
     skipped and the ones she finished (record key, in backups). */
  const [experiments, setExperimentsRaw] = useState(() => cleanExperiments(null));
  const setExperiments = useMemo(() => guardLog(setExperimentsRaw), []);
  const [exportLog, setExportLog] = useState(null); // { month: "YYYY-MM", n }: visit reports made this month. Written only while plan.js sets a monthly limit (none today), so the shipping app keeps no count; device-only, never in a backup file.
  const [fert, setFert] = useState(FERT_FORM_EMPTY);
  // "More about today" (lib/dayMore.js): the form's pregnancy test, pill check, sex, feeling unwell and tags.
  const [more, setMore] = useState(MORE_FORM_EMPTY);
  const fertOn = fertShown(stage, stageName, fertSigns.on);
  const ttc = isTTC(stage, stageName);
  const tempUnit = fertSigns.unit || defaultTempUnit(typeof navigator !== "undefined" ? navigator.language : "");
  const setTempUnit = (u) => setFertSigns((p) => ({ ...p, unit: u }));
  const [reminders, setReminders] = useState({ enabled: false, status: "off", endpoint: null, pending: [], rev: 0 }); // status: off | on | blocked (+denied) | unavailable | error | unsupported; pending: push addresses the server still has to forget
  /* POTS add-on (lib/pots.js, spec A13): one persisted key, part of the on-device record, never
     sent anywhere and never part of weekly counts. An older record without it keeps this
     default, which is "off". A `pots` written by a newer build is kept untouched and shown
     read-only (isLockedPots). Every POTS write goes through a functional updater with a
     lib/pots.js action, each of which leaves a locked record unchanged. */
  const [pots, setPots] = useState(POTS_EMPTY);
  // Her own POTS logging goes through the guard; the add-on's system updates (load, merge, turn on or off) keep setPots.
  const setPotsLog = useMemo(() => guardLog(setPots), []);
  const [potsSec, setPotsSec] = useState("today"); // the POTS tools page's section (UI only, not saved)
  const [potsOpen, setPotsOpen] = useState(false); // POTS tools open as a page under the current tab (UI only)
  const [potsHomeLast, setPotsHomeLast] = useState(null); // Home "POTS today": the dose ("Took it") or drink ("+ Add") it just logged, for its Undo row (UI only)
  const [potsDate, setPotsDate] = useState(null); // POTS → Today's logging day while fixing up an earlier one; null = today (UI only, so every launch starts on today)
  const potsBase = useRef(null); // the `pots` this tab last saved or took from storage: the base of the 3-way merge (mergePots)
  /* The standing test or session running in this tab (UI only, never saved): while it is set the
     runner takes over the page (see the render below). { kind: "test", id, phase, phaseStart,
     standAt, done: [checkpoint keys handled], interrupt, ... } (components/pots/StandTest.jsx), or
     { kind: "session", id, day, phase, phaseStart, plan, paused, pausedMs, ... }
     (components/pots/MoveSession.jsx). */
  const [potsRun, setPotsRun] = useState(null);
  const lockRef = useRef({}); lockRef.current = { cfg: lockCfg, locked, running: !!potsRun };
  /* One-shot focus request for a POTS section ("stand" | "move" | null): set when a test or
     session ends, or by Today's "Start a stand test", and cleared by the section once it has
     moved focus to its heading, so a later chip tap to that section leaves focus on the chip. */
  const [potsFocus, setPotsFocus] = useState(null);
  const potsFocused = () => setPotsFocus(null);
  const wipingRef = useRef(false); // Delete everything / Start over in progress: nothing may be saved any more
  const saveTimer = useRef(null);  // the pending autosave, cancelled by a wipe
  const pendingSave = useRef(null); // that autosave's write, run at once when the app is hidden or closed (flushSave)
  const saveSince = useRef(0);      // when the oldest change not yet written was made: steady tapping (a kick count) can't put the write off for long
  const lastSig = useRef(null);     // the record this tab last saved or took over from another tab
  const skipSig = useRef(null);     // a record just taken over from another tab, not to be written back
  const lastSave = useRef(null);    // the latest save's promise (settleSaves waits for it before an update reload)
  const updating = useRef(false);   // Reload for an update is under way
  const cancelSave = () => { clearTimeout(saveTimer.current); pendingSave.current = null; };
  // Resolves when that write is done (Promise.resolve() when nothing is pending); the pagehide and visibility callers ignore it.
  const flushSave = () => { const run = pendingSave.current; if (!run) return Promise.resolve(); clearTimeout(saveTimer.current); pendingSave.current = null; return run(); };
  const settleSaves = async () => { await flushSave(); try { await lastSave.current; } catch { /* reported by the save itself */ } };

  const orgUi = orgView(org);
  const stagePal = stage && orgId === "cyra" ? stagePalettes(stage, stageName)[palIdx[stage]] : null;
  // Registration: from the moment she picks a stage card, the chrome wears that stage's first palette
  // (the same one finishReg lands on), so the choice shows before the app does. UI palette only.
  const regPal = orgId === "cyra" && phase === "register" && reg.stage ? stagePalettes(REG_STAGE[reg.stage], STAGE_LABELS[reg.stage])[0] : null;
  // The seven UI tokens for the scheme on screen (each palette's light values or its `dark` object).
  const t = { ...paletteFor(orgUi.theme, scheme), ...(stagePal ? paletteFor(stagePal, scheme) : regPal ? paletteFor(regPal, scheme) : {}) };
  /* The tracked list (L6): her stage's library plus what she added from the other one, hidden ones included
     (lib/daylog.js trackedIds). Every insight, chart, calendar card, report row and the doctor email runs on it,
     so a hidden chip still counts. */
  const symIds = useMemo(() => (stage === "periods" || stage === "peri" ? trackedIds(stage, symPrefs) : SYMS), [stage, symPrefs]);
  const symMap = useMemo(() => Object.fromEntries(symIds.map((id) => [id, ALL_SYM[id]])), [symIds]);
  const endCuts = cutsOf(pregEnd);
  const ins = useMemo(() => insights(days, symIds, new Date(), { cuts: endCuts }), [days, symIds, endCuts]);
  const endQuiet = isQuiet(pregEnd, stage);
  // Set aside when a pregnancy ended: kept on this device, not shown, never sent again.
  const aiChatNow = useMemo(() => aiChat.filter((m) => !m.old), [aiChat]);
  const aiWeeklyNow = aiWeekly?.old ? null : aiWeekly;
  /* This device's calendar day, never the UTC date. Kept as state so the whole app moves to the
     new day together: at local midnight (a timer, checked at least once a minute, since timers
     pause while a device sleeps) and whenever the app comes back (visible, focused, resumed or
     restored), so nothing logged after midnight is filed under the day before. */
  const [todayIso, setTodayIso] = useState(() => localDay());
  // The free week: today counts as day one until the start is known; the start is set once she is in the app.
  const logOk = canLog({ gateOn: TRIAL_GATE, owned: proOwnedNow, startIso: trialStart || todayIso, todayIso });
  logOkRef.current = logOk;
  /* Bring your history locks with the logging once the free week is over (2026-12-22); registration is never locked. */
  const importOk = canImportHistory({ gateOn: TRIAL_GATE, owned: proOwnedNow, startIso: trialStart || todayIso, todayIso, entitled: can("historyImport", planFor({}, proOwnedNow, proPaidNow)) }); // the bought plan: like the logging lock, the dev unlock (proDev) does not open it
  importOkRef.current = importOk || phase !== "app";
  const planNow = planBadge({ owned: proOwnedNow, guest, gateOn: TRIAL_GATE, startIso: trialStart || todayIso, todayIso, test: DEV_FLAGS.proPreview === true });
  const planKeyRef = useRef(planNow.key); planKeyRef.current = planNow.key; // usage counts send only "free" or "pro" (lib/usage.js usagePlan)
  const trialNow = trialLine({ gateOn: TRIAL_GATE, owned: proOwnedNow, startIso: trialStart || todayIso, todayIso });
  // The free week starts the first day she is in the app with a stage (a new registration, or the first launch of this
  // version for someone already registered). It is kept in her record, so a restored backup keeps its start.
  useEffect(() => { if (hydrated && phase === "app" && stage != null && !trialStart) setTrialStart(todayIso); }, [hydrated, phase, stage, trialStart, todayIso]);
  // The Shop catalog's background refresh: at most once a day, once she is in the app (refreshShop above; nothing about her).
  useEffect(() => { if (SHOP_LIVE && hydrated && phase === "app" && stage != null && catalogDue(shopCatalog)) refreshShop(); }, [hydrated, phase, stage]); // eslint-disable-line react-hooks/exhaustive-deps
  // 2026-11-19 (docs/plans/tracking-reports.md Task 2): while she is signed in, tell the server once per launch that the
  // account is in use (the server notes today's date on the account, at most once a day). Her sign-in token and nothing
  // else; the answer isn't used. A guest, or a build without sign-in or a server, sends nothing.
  const seenSent = useRef(false);
  useEffect(() => {
    if (seenSent.current || !hydrated || phase !== "app" || !signin?.token || !hasServer() || !feature("signin")) return;
    seenSent.current = true;
    accountSeen(signin.token);
  }, [hydrated, phase, signin]);
  const syncDay = () => { const now = localDay(); setTodayIso((cur) => (cur === now ? cur : now)); return now; };
  const isMeno = phaseOf(stage, stageName) === "meno";
  /* Summaries and links in her log (L8, lib/insights.js): worked out here on render from the on-device record, never
     saved or sent. month: the last 30 calendar days against the 30 before (Home's monthly recap, from the pregnancy log
     in pregnancy; calm R6 took the This week / This month summary off Patterns because it spoke in day scores). found: the sleep links and cycle-day clusters
     Patterns shows; keysBefore: what qualified 7 days ago, so Home's Today's insight can lead with what is new. */
  const weekAgo = addDays(todayIso, -7);
  const month = useMemo(() => (stage === "preg"
    ? periodSummary(Object.keys(pregLog).sort().map((k) => ({ date: k, ...pregLog[k] })), Object.keys(GSYM), GSYM, todayIso, 30, SCORE_SCALE.preg)
    : periodSummary(ins.sorted, symIds, symMap, todayIso, 30, SCORE_SCALE[stage])), [ins, stage, symIds, symMap, pregLog, todayIso]);
  const found = useMemo(() => (stage === "preg" ? null : patternFindings({ sorted: ins.sorted, ids: symIds, labels: symMap, starts: isMeno ? [] : ins.starts, cycles: !isMeno, todayIso, energyId: ENERGY_ID })), [ins, stage, symIds, symMap, isMeno, todayIso]);
  const keysBefore = useMemo(() => {
    if (stage === "preg") return new Set();
    const then = ins.sorted.filter((d) => d.date <= weekAgo);
    const f = patternFindings({ sorted: then, ids: symIds, labels: symMap, starts: isMeno ? [] : ins.starts.filter((d) => d <= weekAgo), cycles: !isMeno, todayIso: weekAgo, energyId: ENERGY_ID });
    const keys = new Set([...f.sleep, ...f.cycle].map((x) => x.key));
    if (stage === "peri" && insights(then, symIds, new Date(weekAgo + "T12:00:00"), { cuts: endCuts }).variability >= 7) keys.add("var");
    return keys;
  }, [ins, stage, symIds, symMap, isMeno, weekAgo, endCuts]);
  /* Predictions (L5, spec §6.2): the median of her last up-to-6 kept cycles (the ones she didn't mark "Don't use"),
     a likely-start range, and an honest reason when there is none. Until two cycles are kept they start from the
     registration answers (last period, usual length). No period prediction in pregnancy or menopause. */
  const prior = stage === "preg" ? null : regAnswers;
  const predOpts = { flags: cycleFlags, stage, isMeno, today: todayIso };
  const pred = useMemo(() => predict(ins, prior, predOpts), [ins, regAnswers, stage, isMeno, cycleFlags, todayIso]); // eslint-disable-line
  const predWhy = useMemo(() => (pred ? null : whyNoPrediction(ins, prior, predOpts)), [pred, ins, regAnswers, stage, isMeno, cycleFlags, todayIso]); // eslint-disable-line
  // Home's cycle wheel (lib/cycleWheel.js): only for a cycle the engine predicts (not pregnancy, not menopause).
  const homeWheel = stage !== "preg" && !isMeno && pred ? wheelModel({ pred, days, todayIso }) : null;
  // "Your cycles" on the Calendar and the labelled clinical lists (Patterns, Report).
  const cyc = useMemo(() => cycleSummary(ins, cycleFlags, todayIso, pred?.usedStarts || []), [ins, cycleFlags, todayIso, pred]);
  // Her tap on "Don't use" (Calendar → Your cycles). Cyra only suggests; nothing else changes cycleFlags.
  const setCycleUse = (start, exclude) => {
    setCycleFlags((f) => toggleExclude(f, start, exclude));
    ping(exclude ? `Cycle from ${fmt(start)} left out of predictions. Your Report still counts it.` : `Cycle from ${fmt(start)} is used for predictions again.`);
  };
  /* Pregnancy week (L11): from the due date she gave (Pregnancy step or Settings → About you), read from regAnswers on
     this device; without one, the fixed week every build has shown so far. */
  const dueIso = stage === "preg" && regAnswers?.dueDate && pregWeekFrom(regAnswers.dueDate, todayIso) != null ? regAnswers.dueDate : null;
  const pregWeek = dueIso ? pregWeekFrom(dueIso, todayIso) : null; // no due date: no week (2026-12-21; nothing is guessed)
  const pregNow = dueIso ? pregProgress(dueIso, todayIso) : null; // weeks + days, trimester, days to go (lib/pregnancy.js)
  const tri = pregWeek != null ? trimesterOf(pregWeek) : ""; // "first" | "second" | "third", for the Home greeting and week bar
  const dueDate = dueIso ? fmtDate(new Date(dueIso + "T12:00:00"), { month: "long", day: "numeric" }) : "";
  const toastTimer = useRef(null);
  /* A toast stays long enough to be read: 2.6s for a short one, then 1s + 35ms per character (a 70-character
     sentence shows for 3.5s, 180 characters for 7.3s), capped at 8s: the web-live suite waits 10s for a toast
     to clear and the native suite reads the toast about 4s after a 70-character one appears. */
  const setFertOn = (on) => { setFertSigns((p) => ({ ...p, on })); ping(on ? FERT_COPY.toastOn : FERT_COPY.toastOff); };
  const ping = (m) => { if (Date.now() - blockedAt.current < 1500) return; clearTimeout(toastTimer.current); setToast(m); const ms = Math.min(8000, Math.max(2600, 1000 + m.length * 35)); toastTimer.current = setTimeout(() => setToast(""), ms); };
  /* ---------- the app lock: show, hide, grace (L10) ----------
     holdLock: a hand-off Cyra starts itself (backup share, file picker, passkey prompt, a Report or POTS share) hides
     the page for a moment; the hide inside GRACE_MS is graced and locks only after GRACE_MAX_MS away (lib/lock.js).
     lockNow drops the toast and the palette sheet; the Settings sheet keeps showSettings and remounts after the
     unlock (its typed passphrase or PIN is dropped with it). unlock cancels a passkey prompt still open. */
  const holdLock = () => { graceUntil.current = Date.now() + GRACE_MS; };
  const lockNow = () => { clearTimeout(toastTimer.current); setToast(""); setLocked(true); };
  const unlock = () => { passkeyAbort.current?.abort(); setLocked(false); };
  const tellLock = () => { try { channel.current?.postMessage({ type: "lock" }); } catch { /* single tab */ } };
  // Another tab changed the lock: take the slot's value (an off lock there opens this tab too).
  const reloadLock = () => storage.loadLock().then((raw) => { const c = cleanLock(raw); setLockCfg(c); if (!c) setLocked(false); }, () => {});
  const reloadLockRef = useRef(reloadLock); reloadLockRef.current = reloadLock;
  /* hide / show: called from the visibility, pagehide / pageshow and app-state listeners below (through lockHooks, as
     that effect runs once). "Immediately" locks on the hide itself, so the lock screen is up before she comes back;
     the other choices measure the time away on show. Nothing locks while a POTS stand test or movement session runs
     or while Delete everything is under way. */
  const hide = () => {
    if (hidden.current) return;
    const now = Date.now();
    hidden.current = { at: now, mono: performance.now(), graced: now <= graceUntil.current };
    const { cfg, locked: isLocked, running } = lockRef.current;
    if (cfg && !cfg.unreadable && !isLocked && !running && !hidden.current.graced && cfg.after === 0 && !wipingRef.current) lockNow();
  };
  const show = () => {
    const h = hidden.current; hidden.current = null;
    if (!h) return;
    const { cfg, locked: isLocked, running } = lockRef.current;
    if (!cfg || cfg.unreadable || isLocked || wipingRef.current) return;
    if (shouldLock({ afterSec: cfg.after, awayMs: awayMs({ hiddenAt: h.at, now: Date.now(), hiddenMono: h.mono, nowMono: performance.now() }), graced: h.graced, running })) lockNow();
  };
  lockHooks.current = { hide, show };
  // Milestones → Appointments bridge (UI M1, spec A4/A10): a now/soon roadmap item prefills the add-appointment note
  // and opens Home with the Appointments panel out; the person picks the date. `when` is the item's eyebrow text.

  /* The doctor email: everything in it comes from one window — the last 30 calendar days —
     and the denominator is the number of days she actually logged in it. */
  // Her first name for files she makes (the visit report's header when she ticks it, the POTS report's opt-in): never in Anonymous Mode.
  const firstName = acct.anon ? "" : (acct.name || "").trim();
  /* The last-30-days model (lib/visitReport.js, L9; once the Appointment PDF's detailed pages, now the Report screen's
     comparison numbers and the visit report's "Detail pages"): the same insights, symptom ids and score scale as the screen,
     her picked questions, day notes only with includeNotes, and L7's fertility sentences only for Trying to conceive
     with signs on (the same rule as the Report's finding and the email line). Nothing else is an input. */
  const buildVisit = ({ questions = [], includeNotes = false, includeName = false } = {}) => {
    let fertilityLines = null;
    if (ttc && fertOn) {
      const sum = fertSummary(ins.sorted, { from: addDays(todayIso, -29), to: todayIso });
      fertilityLines = sum.logged ? [...fertSummaryLines(sum).map((l) => l.text), ...(sum.bbt.shift ? [bbtShiftSentence(sum.bbt.shift, tempUnit)] : [])] : null;
    }
    return visitModel({ days, ins, ids: symIds, stage, stageName, name: includeName === true ? firstName : "", today: todayIso, questions, includeNotes, cycleFlags, fertilityLines, paper: paperForLocale(typeof navigator !== "undefined" ? navigator.language : "en-US"), scale: SCORE_SCALE[stage] });
  };
  /* The visit report's model (lib/providerReport.js): THE doctor report since 2026-12-22, when it replaced the free
     Appointment PDF and the Pro Detailed report. Figures and charts over the time she picks, for the screen and its PDF,
     plus what those two files held: her first name only when she ticks it (never in Anonymous Mode), lab values she
     typed, Mind's mood check-ins, the scripts she picked on the Report, the 30-day tables (buildVisit), her saved AI write-up only when she ticks it, and for Pro
     the month-by-month pages with the PCOS and POTS parts only while that module is on (POTS also unlocked).
     `wear` feeds the on-screen Trends charts only (fileModel() drops them before the file is drawn). `device` (the
     nightly lists, the temperature-rise cycle table and her skipped nights, from `signals`) feeds the Device findings
     part (owner, 2026-12-22): in the file only while she leaves that tick on, which is what Privacy & your data says
     (lib/disclosures.js filesSentence). glucoseLog is not an input. Built and drawn on the device; nothing here is sent. */
  const buildReport = ({ months, include = null, picked = null } = {}) => reportModel({
    days, today: todayIso, months, pro: can("detailedReport", planLive), stage, stageName, flags: cycleFlags, meds, medLog, bodyLog,
    questions: visitQuestions, picked: picked || [], fertOn, tempUnit, include, labels: symMap,
    name: firstName, labs, moodLog, visit: buildVisit(),
    ai: offer.weekly && aiPrefs.weekly && aiWeeklyNow?.writeup ? aiWeeklyNow : null, cuts: endCuts,
    detail: { pcosOn: pcosHere, pots: pots?.on === true && !isLockedPots(pots) ? pots : null, symIds },
    wear: wearOn && wearData.length ? wearData.filter((m) => m && typeof nightSkips[m.date] !== "string") : null,
    device: signals ? { nightly: signals.nightly, table: signals.table, skips: nightSkips } : null,
    paper: paperForLocale(typeof navigator !== "undefined" ? navigator.language : "en-US"),
  });
  // PDFs left this month (null = unlimited, the shipping plan) and the tally after one more (null while unlimited: nothing stored).
  const pdfNow = new Date(todayIso + "T12:00:00");
  const pdfLeft = exportsLeft(exportLog, { now: pdfNow });
  const onPdfMade = () => { const next = noteExport(exportLog, { now: pdfNow }); if (next) setExportLog(next); };
  // questions: scripts she picked on the Report ("Add to email and PDF"), listed before the sign-off.
  const buildEmail = (questions = []) => {
    const subject = `Symptom summary ahead of my appointment${acct.name ? ` — ${acct.name}` : ""}`;
    const n = ins.last30.length;
    let fertLine = null;
    const lines = [
      `Hi — ahead of my appointment, a brief summary of the last 30 days (I logged ${n} of them in ${orgUi.title || orgUi.name}):`,
      ``,
      ...ins.counts.filter((c) => c.days > 0).slice(0, 4).map((c) => `• ${c.label}: ${c.days} of ${n} logged days (${c.strong} moderate-to-strong)`),
      ...(ins.lens30.length >= 1 ? [``, `• Cycle length${ins.lens30.length > 1 ? "s" : ""} in these 30 days: ${ins.lens30.join(", ")} days${ins.variability30 != null ? ` (${ins.variability30}-day spread)` : ""}`] : []),
      // Trying to conceive with fertility signs shown (L7): one line, from the same 30 days, only when something was logged.
      ...(ttc && fertOn && (fertLine = fertEmailLine(fertSummary(ins.sorted, { from: addDays(todayIso, -29), to: todayIso }))) ? [``, fertLine] : []),
      ...(stage === "peri" && ins.hfMult30 ? [`• In my log, hot flashes were moderate or strong ${ins.hfMult30.toFixed(1)}x as often after a rough night`] : []),
      ...(questions.length ? [``, `Questions I'd like to cover:`, ...questions.map((q, i) => `${i + 1}. ${q}`)] : []),
      ``,
      `Happy to share the full day-by-day log at the visit. Thank you!`,
    ];
    return { subject, body: lines.join("\n") };
  };

  /* ---------- Ask Cyra: plain-language evidence Q&A ----------
     The written library answers on this device first (red flags included) and nothing is
     sent. Only when she has turned on "Also ask Cyra's AI" AND the library has no answer
     does the question go to Cyra's backend, which forwards the text verbatim to
     Anthropic. The request body is { question } alone — no stage, name or entry log —
     though whatever she typed goes as typed, and like any request it carries the device's
     IP address and user agent. 2026-12-21: the AI fallback is paying Pro only (plan aiAsk;
     backend ai/usage.js kind "ask"): signed in, the request carries her session token so the
     server counts it against her month (20, within her plan's spend budget); the body is
     unchanged. Without paid Pro, Ask offers the Pro sheet instead and nothing is sent. A build
     without the ai flag (or without a server) never offers it: Ask then answers from the
     library only. */
  const aiAvailable = FEATURES.ai && !!API_BASE;
  const askAiPro = can("aiAsk", planLive);
  // q: a question string (a Patterns "Ask about this →" or a starter) or the Ask button's click event
  // (then the textarea's text); ai overrides the saved "Also ask Cyra's AI" choice for this one call.
  const runAsk = async (q, { ai } = {}) => {
    const question = (typeof q === "string" ? q : askQ).trim().slice(0, 500);
    const useAI = ai ?? askAI;
    if (!question) return ping("Type a question first");
    const local = answerLocally(question);
    if (local.matched || !useAI || !aiAvailable || !askAiPro) {
      setAskOut({ source: "library", question, ...local, offerAI: !local.matched && !useAI && aiAvailable && askAiPro });
      return;
    }
    if (guest === "in") { setAskOut({ source: "error", question, answer: GUEST_COPY.ai, source_note: null, ask_your_doctor: null, urgent: false }); return; } // a guest has no account; nothing is sent
    setAskBusy(true); setAskOut(null);
    const r = await askAi({ question }, signinRef.current?.token || null);
    if (r.ok) {
      const out = r.data || {};
      // degraded: the server did ask Solia Health's AI, but no AI answer came back (refusal, timeout, error)
      setAskOut({ source: out.provider === "rules" ? (out.degraded ? "server-library-attempted" : "server-library") : "ai", question, answer: out.answer, source_note: out.source_note || null, ask_your_doctor: out.ask_your_doctor || null, urgent: !!out.urgent });
    } else {
      const answer = r.why === "pro" ? AI_COPY.proPaid : r.why === "signin" ? AI_COPY.signin : r.why === "limit" ? (r.budget ? AI_COPY.limitBudget(r.resetsOn) : AI_COPY.limitAsk(r.limit, r.resetsOn)) : r.why === "busy" ? "Too many questions in a minute — try again shortly." : r.why === "short" ? "Please type a slightly longer question." : "No answer came back from Solia Health's AI. Check your connection and try again, or write the question down and bring it to your next visit.";
      setAskOut({ source: "error", question, answer, source_note: null, ask_your_doctor: null, urgent: false });
    }
    setAskBusy(false);
  };

  /* ---------- day score: 0 (rough) .. 1 (great) ---------- */
  const draftIds = stage === "preg" ? Object.keys(GSYM) : symIds;
  /* The day-score divisor (spec §6.3): the stage's library size when the score was defined, so neither Low energy
     nor her list rescales a past day (lib/constants.js SCORE_SCALE). */
  const scoreScale = SCORE_SCALE[stage];
  const scoreDay = (e, ids) => dayScore(e, ids, scoreScale);
  // Quick answers (q1-q3) count as the hero symptoms they are saved as, so the live meter agrees with the day's saved score.
  const liveDraft = stage === "preg" ? draft : foldQuick(draft, stage);
  const liveBurden = Math.min(1,
    symBurden(liveDraft, draftIds, scoreScale) * 0.5 +
    (scales.fatigue / 10) * 0.2 +
    (scales.pain / 10) * 0.2 +
    ((10 - scales.moodq) / 10) * 0.1
  );
  const liveScore = 1 - liveBurden; // 1 = great day
  /* Honest meter: nothing reads as scored until something is logged. Computed from the same form state the
     score and the save use (symptom chips, quick answers, sleep, scales, body signals, kicks). */
  const touched = draftIds.some((id) => (draft[id] || 0) > 0) || ["q1", "q2", "q3"].some((k) => draft[k] != null) || !!sleepQ
    || Object.values(scales).some((v) => v > 0) || !!flow || !!disch || !!odor || !!bodyOdor || kicks > 0 || fertTouched(fert) || moreTouched(more);
  /* Data-viz ramp: saturated and readable, independent of UI chrome colors; its dark steps on a dark card
     (lib/constants.js rampOf). Score fill and the ink on it come from lib/engine.js. */
  const ramp = () => rampOf(stage, scheme);
  const scoreColor = (s) => scoreColorOf(s, ramp());
  // Ink for text drawn on a score fill (calendar digits, the day card's score pill): black or white, >= 4.5:1.
  const scoreInk = (s) => inkOn(scoreRgb(s, ramp()));

  /* ======================= HOME ======================= */
  const goTab = (t2) => (stage === "preg" ? setPregTab(t2) : setAppTab(t2));
  const entryOn = (iso) => (stage === "preg" ? pregLog[iso] : entryFor(days, iso));
  const scoreOn = (iso) => { const e = entryOn(iso); return e ? scoreDay(e, stage === "preg" ? Object.keys(GSYM) : symIds) : null; };
  // Today's status lines: whether today is already in the record and whether yesterday is missing (computed on render, never stored).
  const savedToday = stage === "preg" ? !!pregLog[todayIso] : days.some((d) => d.date === todayIso);
  const yesterdayIso = (() => { const d = new Date(todayIso + "T12:00:00"); d.setDate(d.getDate() - 1); return localDay(d); })();
  const yesterdayLogged = !!entryOn(yesterdayIso);

  /* ---------- the check-in form (Today) ----------
     The form always opens on what is saved for the day it edits, so saving again updates
     that entry instead of replacing it with a blank form: today's entry at launch, when the
     day changes and when the stage changes; a Calendar day while it is being edited (today's
     unsaved form is put aside and comes back afterwards). Today's kick count is also kept on
     the device between taps (kickTally), so a relaunch never shows fewer kicks. */
  const formFrom = (e, tally = 0) => ({
    draft: e ? { ...(e.sym || {}) } : {}, sleepQ: e?.sleepQ ?? null, scales: { ...ZERO_SCALES, ...(e?.scales || {}) },
    flow: e?.flow ?? null, disch: e?.disch ?? null, odor: e?.odor ?? null, bodyOdor: e?.bodyOdor ?? null, kicks: Math.max(e?.kicks || 0, tally),
    note: cleanNote(e?.note), fert: fertFormFrom(e, tempUnit), more: moreFormFrom(e),
  });
  const formFor = (iso) => formFrom(entryOn(iso), stage === "preg" && iso === todayIso && kickTally?.day === iso ? kickTally.n || 0 : 0);
  // A form's contents for comparing (unset symptoms, key order and the quick-answer bookkeeping
  // __q, which a saved quick check-in keeps in the form, don't count; an unanswered sleep
  // question saves as "fair"; the day note compares trimmed, as it is saved).
  const formKey = (f) => JSON.stringify([Object.entries(f.draft || {}).filter(([k, v]) => v && k !== "__q").sort(), f.sleepQ || "fair", Object.entries(f.scales || {}).sort(), f.flow ?? null, f.disch ?? null, f.odor ?? null, f.bodyOdor ?? null, f.kicks || 0, (f.note || "").trim(), fertFormKey(f.fert, tempUnit), moreFormKey(f.more)]);
  const applyForm = (f) => { setDraft(f.draft); setSleepQ(f.sleepQ); setScales(f.scales); setFlow(f.flow); setDisch(f.disch); setOdor(f.odor); setBodyOdor(f.bodyOdor); setKicks(f.kicks); setDayNote(f.note || ""); setFert(f.fert || FERT_FORM_EMPTY); setMore(f.more || MORE_FORM_EMPTY); };
  const editSnap = useRef(null); // today's form, put aside while another day is edited
  const formStage = useRef(null);
  const formDay = useRef(null); // the day the open form was loaded for
  const [formRev, setFormRev] = useState(0); // bumped when the record is replaced (backup restored, another tab saved)
  useEffect(() => {
    if (!hydrated || !stage) return;
    const f = formFor(todayIso);
    setExpanded(false); // a new day (or stage, or a restored record) opens Today in the chosen mode again
    const sameStage = formStage.current === stage; formStage.current = stage;
    const prevDay = formDay.current; formDay.current = todayIso;
    if (editDate && sameStage) { editSnap.current = f; return; } // an edit stays open; today's form comes back after it
    // Midnight (or a resume next morning) with a check-in half filled in: it stays open as an
    // edit of the day it was started on, so saving files it there, and nothing she picked is wiped.
    if (sameStage && prevDay && prevDay < todayIso && formKey({ draft, sleepQ, scales, flow, disch, odor, bodyOdor, kicks, note: dayNote, fert, more }) !== formKey(formFor(prevDay))) {
      editSnap.current = f; setEditPeriod(stage !== "preg" && isPeriodDay(entryOn(prevDay))); setEditDate(prevDay); return;
    }
    editSnap.current = null; setEditDate(null); applyForm(f);
  }, [hydrated, todayIso, stage, formRev]); // eslint-disable-line
  useEffect(() => { setExpanded(false); }, [quickMode]); // choosing a mode in Settings ends a per-visit expansion
  const startEdit = (iso) => {
    if (!editDate) editSnap.current = { draft, sleepQ, scales, flow, disch, odor, bodyOdor, kicks, note: dayNote, fert, more };
    applyForm(formFor(iso));
    setEditPeriod(stage !== "preg" && isPeriodDay(entryOn(iso)));
    setEditDate(iso); goTab("today");
  };
  // saved: the entry just saved for editDate (if that was today, the form now shows it).
  const endEdit = (saved) => {
    if (!editDate) return;
    const back = saved && editDate === todayIso ? formFrom(saved) : editSnap.current || formFor(todayIso);
    editSnap.current = null; setEditDate(null); applyForm(back);
  };
  const curTab = stage === "preg" ? pregTab : appTab;
  // Promotions: downloaded when the Pro sheet or You opens, at most once a day (refreshPromos above; nothing about her).
  const promoMoment = proOpen || trialSheet || curTab === "youplan"; // the plan card is on You → Plan & account
  // The one promotion for her, decided on this device from her own record: her stage, and "new" = her record's first date
  // (the free week's start, or an earlier logged day) within the last 14 days. Nobody with Pro sees one.
  const firstDay = days.reduce((m, d) => (d && typeof d.date === "string" && d.date < m && !isImported(d) ? d.date : m), trialStart || todayIso); // history brought in from another app doesn't make her an old user
  const promoNow = PROMOS_LIVE && promos ? promoFor(promos.list, { platform: isNative() ? platform() : "web", stage: promoStageOf({ stage, ttc, meno: isMeno }), isNew: isNewUser(firstDay, todayIso), nowMs: Date.now(), hidden: promoHidden, owned: proOwnedNow }) : null;
  useEffect(() => { if (PROMOS_LIVE && hydrated && phase === "app" && promoMoment && promosDue(promos)) refreshPromos(); }, [hydrated, phase, promoMoment]); // eslint-disable-line react-hooks/exhaustive-deps
  // Signed in: RevenueCat is told her opaque account id (never her email), so a free Pro grant reaches her; signed out
  // (or the account deleted): logOut, back to an anonymous id (lib/purchase.js linkAccount / unlinkAccount).
  const linkedTo = useRef(null);
  const signinId = signin && signin.id ? signin.id : null;
  useEffect(() => {
    if (!STORE.available || !hydrated) return;
    if (signinId && linkedTo.current !== signinId) { linkedTo.current = signinId; linkAccount(STORE, signinId).then(takeStore); }
    else if (!signinId && linkedTo.current) { linkedTo.current = null; unlinkAccount(STORE).then((r) => { if (r.ok) { setProOwnedNow(r.owned); setProPaidNow(false); setProUntilNow(null); if (r.owned) startStore(STORE).then(takeStore); } }); }
  }, [signinId, hydrated]);
  // A view's one-time tip (lib/guide.js): shown the first time she opens it, and counted as seen right away, so it never
  // comes back unless she asks (You → Show me around again). "Got it" just closes it.
  useEffect(() => {
    if (!hydrated || phase !== "app" || stage == null) return;
    const h = hintFor(guide, curTab);
    setTip(h ? { view: curTab, text: h } : null);
    if (h) setGuide((g) => markSeen(g, curTab));
  }, [hydrated, phase, stage, curTab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (editDate && curTab !== "today") endEdit(); }, [curTab]); // eslint-disable-line -- leaving Today ends an edit
  /* The one-time "New: Shop by need" hint: the first time this device lands on Home with the shop on, and not beside a
     screen tip. Counted as shown right away (shopHint.coach, device-only), so it never comes back; it leaves when she
     taps Got it, opens the shop or leaves Home. */
  useEffect(() => {
    if (!hydrated || phase !== "app" || !stage || !FEATURES.shop) return;
    if (curTab !== "home") { setCoachNow(false); return; }
    if (shopHint.coach || hintFor(guide, "home")) return;
    setShopHint((h) => ({ ...cleanShopHint(h), coach: true })); setCoachNow(true);
  }, [hydrated, phase, stage, curTab]); // eslint-disable-line react-hooks/exhaustive-deps
  /* The guest window (lib/guest.js). The clock is read when the record has loaded and whenever the app comes back to the
     front; while she is a guest the latest time seen is kept (it only moves forward). Home's guest line shows on the
     first Home visit of a day once the window is nearly up (its last 12 hours, 2026-11-25), and goes when she hides it or creates her account; You → Plan & account always says it. */
  useEffect(() => {
    if (!hydrated) return undefined;
    const tick = () => { if (document.visibilityState !== "hidden") setGuestClock(Date.now()); };
    tick();
    document.addEventListener("visibilitychange", tick); window.addEventListener("pageshow", tick);
    return () => { document.removeEventListener("visibilitychange", tick); window.removeEventListener("pageshow", tick); };
  }, [hydrated]);
  useEffect(() => {
    if (!hydrated || phase !== "app" || !guestStart || signin) return;
    setGuestSeen((cur) => { const next = nextGuestSeen(cur, guestClock); return next === cur ? cur : next; });
  }, [hydrated, phase, guestStart, signin, guestClock]);
  useEffect(() => {
    if (!hydrated || phase !== "app" || !stage || curTab !== "home" || guest !== "in") return;
    if (!guestNear({ start: guestStart, now: guestClock, seen: guestSeen })) return; // 2026-11-25: only once it is nearly up
    if (guestNoteNew({ shownDay: guestNote, todayIso })) { setGuestNote(todayIso); setGuestNoteNow(true); }
  }, [hydrated, phase, stage, curTab, todayIso, guest, guestClock]); // eslint-disable-line react-hooks/exhaustive-deps
  /* ---------- navigation (calm R2) ----------
     One view at a time (appTab / pregTab, unchanged ids), shown under one of five tabs (lib/routes.js). A tab remembers
     the view she last had open in it. Switching from the nav (or a segment, or the log sheet) closes the POTS page;
     a tab switch then moves focus to the new view's heading (its h1) and the page to the top. */
  const navOpts = { preg: stage === "preg", meno: isMeno };
  const curNavTab = tabOf(curTab, navOpts) || "home";
  const lastByTab = useRef({});
  useEffect(() => { lastByTab.current[curNavTab] = curTab; }, [curTab, curNavTab]);
  /* Anonymous usage counts (2026-12-17, lib/usage.js): while her switch is on, the places open now are noted for today:
     the tab (never its segments or views), the You page, the Pro sheet, the feedback sheet and the header's Settings sheet.
     noteArea drops anything outside USAGE_AREAS (Devices & reminders, the Shop, Learn, POTS...). Nothing is noted while off. */
  const usageHere = [curNavTab, isYouPage(curTab) ? youPageOf(curTab)?.id : null, proOpen ? "pro" : null, feedbackKind ? "feedback" : null, showSettings ? "settings" : null].filter(Boolean);
  useEffect(() => {
    if (!USAGE_LIVE || !usageOn || !usageOnRef.current || !hydrated || phase !== "app" || !stage || wipingRef.current) return;
    setUsageDays((d) => usageHere.reduce((n, a) => noteArea(n, a, todayIso), d));
  }, [usageOn, hydrated, phase, stage, todayIso, usageHere.join(",")]); // eslint-disable-line
  // A view this experience doesn't have (Cycles after a change to Menopause & beyond, say) falls back to Home.
  useEffect(() => { if (stage && !tabOf(curTab, navOpts)) goTab("home"); }, [stage, stageName, curTab]); // eslint-disable-line
  const focusHead = useRef(false);
  const pendingFocus = useRef(null); // selectors for the log sheet's target control, tried in order after the view renders
  const showView = (v, { head = true } = {}) => { setPotsOpen(false); setShopPage(null); setLibPage(null); patOpen.current = null; focusHead.current = head; goTab(v); };
  const showViewRef = useRef(showView); showViewRef.current = showView; // the notification handlers below call the latest one
  const selectTab = (t) => showView(viewForTab(t, lastByTab.current, navOpts));
  useEffect(() => {
    if (!focusHead.current && !pendingFocus.current) return;
    const head = focusHead.current, want = pendingFocus.current;
    focusHead.current = false; pendingFocus.current = null;
    // Two frames: a disclosure the log sheet opened (Body signals, What I'm trying) renders its panel first.
    let id2 = 0;
    const id = requestAnimationFrame(() => { id2 = requestAnimationFrame(() => {
      // An entry { click } is a control that opens the logger itself (the day note's "Add a note" focuses its field).
      const hit = want ? want.map((q) => (typeof q === "string" ? document.querySelector(q) : document.querySelector(q.click))).find(Boolean) : null;
      const target = hit && want.find((q) => typeof q !== "string" && document.querySelector(q.click) === hit) ? (hit.click(), null) : hit;
      if (hit && !target) return;
      if (target && target.tabIndex < 0 && !target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1"); // a card or heading, not a control
      if (target) { target.scrollIntoView?.({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" }); target.focus({ preventScroll: true }); return; }
      if (!head) return;
      const h = document.querySelector(".viewpanel h1");
      if (!h) return;
      if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
      window.scrollTo({ top: 0, behavior: "auto" });
      h.focus({ preventScroll: true });
    }); });
    return () => { cancelAnimationFrame(id); cancelAnimationFrame(id2); };
  }, [appTab, pregTab, potsOpen, logOpen]); // eslint-disable-line
  /* A card on one of You's pages, brought into view (lib/youMenu.js pageOfSection says which page holds it). */
  const openYouSection = (id) => { setYouSection(id); showView(pageOfSection(id) || "you", { head: false }); };
  const dueJump = useRef(false);
  const openDueDate = () => { dueJump.current = true; openYouSection("you-about"); };
  useEffect(() => {
    if (!youSection || curTab !== (pageOfSection(youSection) || "you")) return;
    const id = requestAnimationFrame(() => {
      const el = document.getElementById(youSection); if (el) { el.scrollIntoView?.({ block: "start" }); el.focus?.({ preventScroll: true }); }
      /* "Add my due date" (pregnancy Home and Body): open the folded groups the field sits in ("Your answers", then
         "Your pregnancy") through their own toggle buttons, then put the cursor in the field. */
      if (dueJump.current) {
        dueJump.current = false;
        const inp = el?.querySelector("[data-due]");
        if (inp) {
          const panels = []; for (let p = inp.closest(".bodypanel"); p; p = p.parentElement?.closest(".bodypanel")) panels.unshift(p);
          for (const p of panels) if (p.hidden) [...document.querySelectorAll("button[aria-controls]")].find((b) => b.getAttribute("aria-controls") === p.id)?.click();
          requestAnimationFrame(() => { inp.scrollIntoView?.({ block: "center" }); inp.focus?.({ preventScroll: true }); });
        }
      }
      setYouSection(null);
    });
    return () => cancelAnimationFrame(id);
  }, [youSection, curTab]);
  /* Calm R7: the header's sliders button on the You tab opens You → Devices & reminders at its Check-ins card (the sheet
     is not drawn on You; settingsSheet above), so the old "open settings" gesture keeps working from every tab. */
  useEffect(() => {
    if (showSettings && stage && curNavTab === "you") { setShowSettings(false); openYouSection("you-checkins"); }
  }, [showSettings, stage, curNavTab]); // eslint-disable-line react-hooks/exhaustive-deps
  /* You's pages and the address bar (2026-11-19, lib/youMenu.js, lib/routes.js SUBPAGES). Opening a page from the menu
     adds a history entry at #/you/<slug>, so the browser's Back returns to the menu (focus on the row she came from)
     and a link to the page works. Page to page (Privacy & your data → Solia Health's AI) replaces the entry, so Back is
     always the menu. Leaving a page any other way (a tab, the "You" link on a page opened by a link) clears the hash. */
  const curTabRef = useRef(curTab); curTabRef.current = curTab;
  const youPrev = useRef(null);
  const youBacking = useRef(false);
  const youHash = () => { const r = parseRoute(window.location.hash, { preg: stage === "preg", meno: isMeno }); return r && isYouPage(r.view) ? r.view : null; };
  useEffect(() => {
    const prev = youPrev.current; youPrev.current = curTab;
    if (!stage || phase !== "app") return;
    const at = youHash();
    try {
      if (isYouPage(curTab)) {
        if (at === curTab) return; // opened by its link, or by the browser's Forward
        const url = window.location.pathname + window.location.search + routeOf(curTab, { preg: stage === "preg", meno: isMeno });
        if (isYouPage(prev) && at === prev) history.replaceState(history.state, "", url);
        else history.pushState({ ...(history.state || {}), youPushed: true }, "", url);
      } else if (isYouPage(prev) && at) {
        if (youBacking.current) { youBacking.current = false; return; } // backYou's history.back() is about to move the address itself
        const { youPushed: _gone, ...rest } = history.state || {};
        history.replaceState(rest, "", window.location.pathname + window.location.search);
      }
    } catch { /* no history here: the pages still open and close */ }
  }, [curTab, stage, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onPop = () => {
      const cur = curTabRef.current;
      if (!isYouPage(cur) || youHash()) return; // another You page: the hashchange handler below opens it
      pendingFocus.current = [`#${youRowId(cur)}`, ".viewpanel main h1"];
      showViewRef.current("you", { head: false });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [stage, isMeno]); // eslint-disable-line react-hooks/exhaustive-deps
  /* The "You" link at the top of a page: back to the menu, focus on the row that opened it. */
  const backYou = () => {
    const cur = curTabRef.current;
    pendingFocus.current = [`#${youRowId(cur)}`, ".viewpanel main h1"];
    const pushed = !!(history.state && history.state.youPushed) && youHash() === cur;
    if (pushed) youBacking.current = true;
    showView("you", { head: false });
    if (pushed) { try { history.back(); } catch { youBacking.current = false; } }
  };
  /* Deep links (spec §3): #/body/calendar, #/patterns/report, … and the old tab names (#/today, #/report, #/care, …)
     open the view they name once she is in the app; the hash is then cleared, so a reload opens Home as before. Other
     hashes (#restored, #oauth=…, #/dev/ui) are not routes and are left alone. */
  useEffect(() => {
    if (!stage || phase !== "app") return;
    const apply = () => {
      const r = parseRoute(window.location.hash, { preg: stage === "preg", meno: isMeno });
      if (!r) return;
      // One of You's pages keeps its hash while it is open (the effect above looks after it); every other link is cleared.
      if (!(r.view && isYouPage(r.view))) { try { history.replaceState(history.state, "", window.location.pathname + window.location.search); } catch { /* keep the hash */ } }
      if (r.page === "shop") { if (FEATURES.shop) openShop(r.category); return; } // #/shop[/<need>], and the old #/care, #/shelf
      if (isYouPage(r.view) && curTabRef.current === r.view) return; // already there (the address was just set for it)
      showView(r.view);
      if (r.section) setYouSection(r.section);
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, [stage, phase, isMeno]); // eslint-disable-line
  // After an unlock, focus lands on the selected tab (an open sheet focuses its own title when it remounts).
  const wasLocked = useRef(false);
  useEffect(() => {
    if (locked) { wasLocked.current = true; return; }
    if (!wasLocked.current) return;
    wasLocked.current = false;
    const id = requestAnimationFrame(() => { if (!showSettings) document.querySelector(".navtab.on")?.focus(); });
    return () => cancelAnimationFrame(id);
  }, [locked]); // eslint-disable-line
  const regPalFirst = useRef(true);
  // The stage card tap recolours the registration chrome the same way (UI O1). A layout effect, so .repaint
  // lands before the browser paints the new colours: it is what lets the page background fade (styles.js).
  useLayoutEffect(() => {
    if (regPalFirst.current) { regPalFirst.current = false; return; }
    if (phase !== "register") return;
    setRepaint(true); const t = setTimeout(() => setRepaint(false), 400); return () => clearTimeout(t);
  }, [reg.stage]);
  /* A palette tap, an Appearance tap or a flip of the device's light/dark setting (while Appearance is System)
     crossfades the page and the chrome (cards, CTA, tabs) over --t-slow; chart colours are inline and do not
     transition. It is set from the tap itself, in the same render as the new colours, never from an effect on
     palIdx: hydrate, a restore and a cross-tab adopt replace palIdx and the appearance too, and those just switch
     (as does printing), so a launch in a chosen scheme that differs from the device's never fades across. */
  const repaintTimer = useRef(null);
  const flashRepaint = () => { clearTimeout(repaintTimer.current); setRepaint(true); repaintTimer.current = setTimeout(() => setRepaint(false), 400); };
  const choosePalette = (upd) => { styleTouched.current = true; setPalIdx(upd); flashRepaint(); };
  const chooseAppearance = (v) => { const next = cleanAppearance(v); if (next === appearance) return; setAppearance(next); flashRepaint(); };
  const chooseStyle = (v) => { styleTouched.current = true; const next = cleanStyle(v); if (next === uiStyle) return; setUiStyle(next); flashRepaint(); };
  /* Downloading the owner's app settings once at start (one plain GET, nothing about her; lib/appConfigLive.js). A new
     person who hasn't registered or picked a style yet starts with the owner's default style and palette; everyone else
     keeps her own. featuresOff applies from the next start (lib/features.js). Any failure keeps the kept copy. */
  const stageNow = useRef(null); stageNow.current = stage;
  useEffect(() => {
    let on = true;
    fetchAppConfig().then((r) => {
      if (!on) return;
      if (r.ok) {
        setAppCfg(r.cfg); keepAppConfig(r.cfg);
        if (stageNow.current == null && !styleTouched.current) {
          if (r.cfg.defaultStyle) setUiStyle(cleanStyle(r.cfg.defaultStyle));
          if (r.cfg.defaultPalette != null) { const d = r.cfg.defaultPalette; setPalIdx({ peri: d, preg: d, periods: d }); }
        }
      } else if (r.invalid) { setAppCfg(null); keepAppConfig(null); }
    });
    return () => { on = false; };
  }, []);
  /* Organizations (2026-11-25, upgrade-enterprise Task 3; lib/org.js, lib/orgLive.js). Joining sends only the slug or the
     code, with her sign-in only when she is signed in (her account then notes the organization). A joined organization
     limits the registration's stage cards to its stages: a card she had picked that it doesn't offer is unpicked. */
  const orgWhy = (why) => (why === "code" ? ORG_COPY.badCode : why === "unknown" ? ORG_COPY.badLink : why === "server" ? ORG_COPY.noServer : ORG_COPY.offline);
  const applyOrg = (cfg) => {
    setOrg(cfg);
    /* Aura (the default since 2026-12-20) paints its own colours over the organization's; Soft wears them. On joining,
       a device still on the default that hasn't picked a look in this session moves to Soft so the clinic's colours show. */
    if (!styleTouched.current) setUiStyle((cur) => (cleanStyle(cur) === DEFAULT_STYLE ? "soft" : cur));
    const ok = cfg.stages.map((x) => ORG_STAGES[x]);
    setReg((r) => { const stages = (r.stages || []).filter((l) => ok.includes(l)); return { ...r, stages, stage: r.stage && ok.includes(r.stage) ? r.stage : stages[0] || null }; });
    ping(ORG_COPY.joined(cfg.name));
  };
  const joinByCode = async (code) => { const r = await joinOrg({ code }, signinRef.current?.token || null); if (!r.ok) return orgWhy(r.why); applyOrg(r.cfg); return null; };
  const joinOffered = async () => { const o = orgOffer; if (!o) return null; const r = await joinOrg({ slug: o.slug }, signinRef.current?.token || null); if (!r.ok) return orgWhy(r.why); setOrgOffer(null); applyOrg(r.cfg); return null; };
  const leaveOrgNow = () => {
    leaveOrg(signinRef.current?.token || null); setOrg(null);
    /* "Solia Health's own look is back": the Soft that joining put on (applyOrg) returns to the default, unless she picked a look herself in this session. */
    if (!styleTouched.current) setUiStyle((cur) => (cleanStyle(cur) === "soft" ? DEFAULT_STYLE : cur));
    ping(ORG_COPY.left);
  };
  // A ?org=<slug> link: its public config is asked for (nothing is counted), the link is taken out of the address bar,
  // and "Join <name>?" opens. Nothing is joined until she presses Join.
  useEffect(() => {
    const slug = orgFromSearch(typeof window !== "undefined" ? window.location.search : "");
    if (!slug) return;
    try { const u = new URL(window.location.href); u.searchParams.delete("org"); window.history.replaceState(window.history.state, "", `${u.pathname}${u.search}${u.hash}`); } catch { /* the address stays as it was */ }
    peekOrg(slug).then((r) => { if (r.ok) setOrgOffer(r.cfg); else ping(orgWhy(r.why)); });
  }, []);
  const appearanceRef = useRef(appearance); appearanceRef.current = appearance;
  /* The device's setting is followed live (System). Printing always renders the light palette: beforeprint
     (and matchMedia("print"), which also covers print previews) flips it with flushSync, so the page the
     browser snapshots is already light; afterprint flips it back. styles.js keeps a monochrome fallback for a
     print neither event reaches. */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sys = typeof matchMedia === "function" ? matchMedia(SYSTEM_DARK_QUERY) : null;
    const pr = typeof matchMedia === "function" ? matchMedia("print") : null;
    const onSys = (e) => { setSystemDark(!!e.matches); if (appearanceRef.current === "system") flashRepaint(); };
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    const onPrint = (e) => (e.matches ? before() : after());
    sys?.addEventListener?.("change", onSys);
    pr?.addEventListener?.("change", onPrint);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      sys?.removeEventListener?.("change", onSys); pr?.removeEventListener?.("change", onPrint);
      window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after);
      clearTimeout(repaintTimer.current);
    };
  }, []); // eslint-disable-line

  /* ---------- POTS add-on: the switch and its one tab ----------
     Settings → Add-ons turns it on and off; it never changes the life stage, and changing stage
     keeps the log and the switch. It is an add-on, not a tab: while it is on, Home shows a "POTS
     today" card, and POTS tools open as a page under whichever tab she is on, with a Back button
     (a newer build's record that is switched on shows that page read-only). */
  const potsTab = pots?.on === true;
  // Turned off here, in another tab or by a restore: never leave her on a page that's gone.
  useEffect(() => { if (!potsTab && potsOpen) setPotsOpen(false); }, [potsTab, potsOpen]);
  const potsOn = () => {
    setPots((p) => turnOn(p, { day: todayIso, simple: quickMode, units: localeUnits() }));
    ping("POTS tools on. Open them from the POTS today card on Home");
  };
  // "Hide POTS tools (keep my POTS log)", or "Hide it and erase my POTS log" (a new epoch, so
  // no other open tab can merge the erased entries back).
  const potsOff = ({ erase = false } = {}) => {
    setPots((p) => turnOff(erase ? eraseLog(p) : p)); setPotsHomeLast(null);
    ping(erase ? "POTS log erased and POTS tools hidden" : "POTS tools hidden. Your POTS log is kept");
  };
  /* Home: the "POTS today" card while it's on (totals from dayTotals; "Today's insight" is never
     replaced; her usual drink logs in one tap through the same addIntake and intakeToast as the
     page, and a drink button that still has to ask its sodium opens the page instead), or, once, the offer card for someone who ticked "POTS or dysautonomia" at
     registration (owner decision D2). The offer never turns POTS on by itself, and answering it
     (either button) means it never comes back; it isn't shown to someone who has ever turned
     POTS on. The registration answer is read here, on screen, and nowhere else. */
  const potsOk = !isLockedPots(pots);
  // A record replaced mid-test by one this build can't read (another tab restored it) ends the run.
  useEffect(() => { if (potsRun && !potsOk) setPotsRun(null); }, [potsRun, potsOk]);
  const potsTotals = useMemo(() => dayTotals(pots, todayIso), [pots, todayIso]);
  // Home's Undo row shows only while that dose is still in the log: an erase, a restore, a
  // removal in Today's log or in another tab (or another tab having logged that dose first)
  // takes the row away, so it never offers to undo something that isn't there.
  const potsHomeLive = potsHomeLast && potsHomeLast.day === todayIso && ((((pots.days || {})[potsHomeLast.day] || {})[potsHomeLast.kind === "intake" ? "intake" : "doses"]) || []).some((x) => x && x.id === potsHomeLast.id) ? potsHomeLast : null;
  // POTS → Report reads the day's check-in only for the "also in check-in" lines, and only
  // while "Cycle or pregnancy details" is ticked (lib/potsReport.js). It never gets
  // registration answers or wearable readings.
  // A lookup built once per log change (the first entry for a date wins, as days.find did), so
  // Patterns and the report read a long log in one pass instead of searching it day by day.
  const potsCheckin = useMemo(() => {
    if (stage === "preg") return (iso) => pregLog[iso];
    const by = new Map();
    for (const d of days) if (d && !by.has(d.date)) by.set(d.date, d);
    return (iso) => by.get(iso);
  }, [stage, days, pregLog]);
  // POTS → Patterns compares watch and ring readings on screen only (never in a POTS file); HRV
  // only when exactly one source is connected (lib/potsPatterns.js). Cycle days and cycle groups
  // use the period starts her check-ins logged (ins.starts), in a cycle stage only.
  const potsWearConnected = useMemo(() => Object.entries(wearSources).filter(([, v]) => v && !v.pending && !v.demo).map(([k]) => k), [wearSources]);
  const potsCyc = useMemo(() => ({ starts: ins.startsNow, stageName }), [ins, stageName]);
  const potsOffer = potsOk && !pots.on && !pots.since && !pots.offered && Array.isArray(regAnswers?.conditions) && regAnswers.conditions.includes("POTS or dysautonomia");
  const openPots = (simple = false) => { if (simple) setPots((p) => setPotsSettings(p, { simple: true })); setPotsSec("today"); setPotsDate(null); setShopPage(null); setLibPage(null); setPotsOpen(true); };
  const openStandTest = () => { setPotsSec("stand"); setShopPage(null); setPotsOpen(true); };
  /* Every change of stage INTO Pregnancy asks the prenatal team's exercise answer again: a "yes"
     given before this pregnancy, or in an earlier one, never carries over. The answer is cleared
     by her own stage actions, never by what the record says the stage was: when she taps
     "<stageName> · change" (written to disk together with the empty stage, so a reload at the
     stage chooser can't bring it back) and again whenever she or registration picks Pregnancy.
     Loading, restoring or adopting a record isn't a change of stage, so a restore stays literal
     (D4) and another tab's fresh answer is never cleared here. */
  const chooseStage = (s) => { if (s === "preg") { setPots(resetPregClearance); setPregEnd(closeEnd); } else setPregEnd(markChosen); setLeftPreg(false); setStage(s); };
  /* "My pregnancy has ended" (lib/pregEnd.js, spec §3.5q). Always hers to do, also after the free week. A count still
     running and today's kicks go into the pregnancy log first, so nothing is lost; nothing is deleted. The reminders
     follow the stage: planReminders below schedules none of the roadmap's, which cancels them on the phone. */
  const endPregNow = (ended) => {
    const r = endPregnancy({ pregEnd, answers: regAnswers, ended, todayIso });
    if (kickTally) {
      const t = kickTally.day === todayIso ? kickStop(kickTally, todayIso, Date.now(), kickSeed) : null;
      setPregLogRaw((l) => (t ? (t.n > 0 || (t.sessions || []).length || l[todayIso] ? { ...l, [todayIso]: kickEntry(l[todayIso], t) } : l) : foldKickTally(l, kickTally, todayIso)));
      setKickTally(null);
    }
    setKicks(0); setDraft({}); setEditDate(null);
    setPots(resetPregClearance);
    setAppTab(stage === "preg" && isYouPage(pregTab) ? pregTab : "home"); setPregTab("home");
    setPregEnd(r.pregEnd); setRegAnswers(r.answers); setStage(r.stage); setStageName(r.stageName); setWelcome(""); setLeftPreg(false);
    setFertSigns((p) => ({ ...p, on: null }));
    setAiChat((c) => c.map(setAside)); setAiWeekly(setAside); setAiNote((n) => ({ ...n, weekly: null, chat: null }));
    setEndStep("next");
  };
  const undoPregEnd = () => {
    const r = undoEnd({ pregEnd, answers: regAnswers });
    if (!r) return;
    setPregTab(isYouPage(appTab) ? appTab : "home"); setDraft({}); setEditDate(null);
    setPregEnd(r.pregEnd); setRegAnswers(r.answers); setStage(r.stage); setStageName(r.stageName); setWelcome("");
    setAiChat((c) => c.map(bringBack)); setAiWeekly(bringBack);
    setEndStep(null); ping(END_COPY.saidUndo); toHeadAfterEnd();
  };
  const toHeadAfterEnd = () => { requestAnimationFrame(() => requestAnimationFrame(() => { if (document.activeElement && document.activeElement !== document.body) return; const h = document.querySelector("#you-pregend button, .viewpanel main h1, main h1"); if (h) { if (!h.matches("button")) h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); } })); };
  const chooseAfterEnd = (s, name) => { if (name !== stageName) setFertSigns((p) => ({ ...p, on: null })); setStage(s); setStageName(name); setPregEnd(markChosen); setEndStep(null); ping(END_COPY.saidChosen(name)); toHeadAfterEnd(); };
  const closeEndSheet = () => { setEndStep(null); toHeadAfterEnd(); };
  /* Kicks save as she taps (2026-12-21): each tap, undo and timed count is written to today's tally AND to today's
     entry in the pregnancy log at once, with no "Save today"; a timed count in progress lives in the tally (run), so
     it survives closing the app. Editing a past day still changes only that day's form until she saves it. After the
     free week without Pro the guarded setter refuses and the plans sheet explains (guardLog). */
  const kickNow = kickTally?.day === todayIso ? kickTally : null;
  const kickSeed = { n: pregLog[todayIso]?.kicks || 0, sessions: pregLog[todayIso]?.kickSessions };
  const kicksToday = kickNow ? kickNow.n : kickSeed.n;
  const kickRun = kickNow?.run || null;
  const kickSessions = cleanKickSessions(kickNow ? kickNow.sessions : kickSeed.sessions);
  const commitKicks = (next) => {
    // An entry is created only once there is something to keep (a count started and nothing tapped writes no entry).
    const keep = next.n > 0 || (next.sessions || []).length > 0 || !!pregLog[todayIso];
    if (keep) { if (setPregLog((l) => ({ ...l, [todayIso]: kickEntry(l[todayIso], next) })) === false) return; } else if (kickGate() === false) return;
    setKickTally(next);
    if (editDate) { if (editSnap.current) editSnap.current = { ...editSnap.current, kicks: next.n }; } else setKicks(next.n);
  };
  const addKickToday = () => commitKicks(kickAdd(kickTally, todayIso, Date.now(), kickSeed));
  const undoKickToday = () => commitKicks(kickUndo(kickTally, todayIso, kickSeed));
  const startKickRun = () => commitKicks(kickStart(kickTally, todayIso, Date.now(), kickSeed));
  const stopKickRun = () => commitKicks(kickStop(kickTally, todayIso, Date.now(), kickSeed));
  // In the pregnancy log: today's taps save at once; a past day being edited changes its form only.
  const addKick = () => (editDate ? setKicks(kicks + 1) : addKickToday());
  const undoKick = () => (editDate ? setKicks(Math.max(0, kicks - 1)) : undoKickToday());
  // A tally left from an earlier day (an older version kept kicks there until "Save today") goes into that day's entry.
  useEffect(() => {
    if (!kickTally || !(kickTally.day < todayIso)) return;
    if (stage === "preg") setPregLogRaw((l) => foldKickTally(l, kickTally, todayIso));
    setKickTally(null);
  }, [kickTally, todayIso, stage]);
  // A bleeding flow picked while editing a day marks it a period day (the switch can undo it).
  const pickFlow = (v) => { setFlow(v); if (editDate && v && v !== "spot") setEditPeriod(true); };

  /* Pulse ("You're not alone"): last closed week's anonymous counts, read ONCE per launch
     with no stage in the request; this device picks its own stage's numbers locally, so
     changing stage never asks again. A count shows only once k contributions are in.
     Sharing (opt-in, research === true): a check-in only queues yes/no flags on this
     device (saving that day again replaces them). Nothing is sent at check-in time; a
     launch on a later day sends at most one tally a day (enforced across tabs with a Web
     Lock and a stored send day), with no token or account; like any request it carries
     the IP address and user agent (see lib/pulse.js and flushPulse below).
     Every tab agrees on the sharing state (research, queue, what was sent, the send day):
     a consent change or a send bumps pulseRev and is told to the other tabs, and before
     each save a tab adopts a newer stored version. Turning sharing off is written to the
     device at once (inside the same Web Lock as a send) before it is confirmed, a send
     re-reads that stored switch and sends nothing once it is off, and a send never turns a
     stored "off" back on. */
  const [pulseAll, setPulseAll] = useState(null);
  // A build without the counts flag never reads or sends counts (Home then has no pulse section).
  const [pulseStatus, setPulseStatus] = useState(FEATURES.counts && API_BASE ? "loading" : "unavailable");
  const pulseRead = useRef(false);
  useEffect(() => {
    if (!FEATURES.counts || !stage || pulseRead.current || !API_BASE) return;
    pulseRead.current = true;
    fetchPulse().then((j) => { setPulseAll(j); setPulseStatus("ok"); }, () => setPulseStatus("offline"));
  }, [stage]);
  const pulse = useMemo(() => ({ items: stage ? pickStage(pulseAll, stage) : [], k: pulseAll?.k, status: pulseStatus }), [pulseAll, pulseStatus, stage]);
  const researchRef = useRef(research); researchRef.current = research;
  const pulseRevRef = useRef(pulseRev); pulseRevRef.current = pulseRev;
  // A check-in saved (again): its flags replace whatever that day's earlier save queued. An
  // edit of an earlier day (Calendar) can only take back flags still waiting for that day.
  const contribute = (events, dateIso = todayIso) => {
    if (!FEATURES.counts || !researchRef.current || !stage) return;
    const past = dateIso !== todayIso; // an earlier day's phase isn't known here, so it never yields mood_dip
    setPulseQueue((q) => queueEvents(q, pulseSent, stage, past ? events.filter((e) => e !== "mood_dip") : events, new Date(), { day: past ? dateIso : null }));
  };
  const nextRev = (other = 0) => Math.max(Date.now(), pulseRevRef.current + 1, other + 1);
  const adoptPulse = (p) => {
    const on = !!p.research;
    researchRef.current = on; pulseRevRef.current = p.pulseRev || 0;
    setResearch(on); setPulseQueue(on ? pruneQueue(p.pulseQueue, p.pulseSent) : null); setPulseSent(p.pulseSent ?? null);
    setPulseLastSend(p.pulseLastSend ?? null); setPulseRev(p.pulseRev || 0);
  };
  const tellPulse = (p) => { try { channel.current?.postMessage({ type: "pulse", ...p }); } catch { /* single tab */ } };
  const setSharing = async (on) => {
    const p = { research: !!on, pulseQueue: on ? pulseQueue : null, pulseSent, pulseLastSend, pulseRev: nextRev() };
    adoptPulse(p); tellPulse(p); // every tab stops (or starts) queuing at once
    if (on) { ping("Weekly counts on — flags from your check-ins go out on a later day, at most once a day"); return; }
    // Off is confirmed only once it is stored on this device, so no later launch can send.
    cancelSave();
    const write = async () => {
      const latest = await storage.load().catch(() => null);
      const base = latest && latest.v === RECORD_VERSION ? latest : snapshot();
      const rev = Math.max(p.pulseRev, (base.pulseRev || 0) + 1);
      await storage.save(usageKept({ ...base, research: false, pulseQueue: null, pulseRev: rev, savedAt: new Date().toISOString() }, usageOnRef.current));
      return rev;
    };
    try {
      const locks = typeof navigator !== "undefined" ? navigator.locks : null;
      const rev = !isNative() && locks?.request ? await locks.request("cyra-pulse-flush", write) : await write();
      if (rev !== p.pulseRev) { const q = { ...p, pulseRev: rev }; adoptPulse(q); tellPulse(q); }
      setStorageDriver(storage.driver());
      ping("Stopped sharing weekly counts. Nothing more will be sent.");
    } catch {
      setStorageDriver(storage.driver());
      ping("Sharing is off, but Solia Health couldn't save that, so it could turn back on next time — tap Turn on, then off again.");
    }
  };
  /* A stored sharing state newer than this tab's (another tab turned sharing off, or sent
     a tally) wins over what this tab is about to save. */
  const mergePulse = (snap, stored) => {
    if (!stored || stored.v !== RECORD_VERSION || !((stored.pulseRev || 0) > (snap.pulseRev || 0))) return snap;
    const on = !!stored.research, sent = stored.pulseSent ?? null;
    const queue = on ? mergeQueues(pruneQueue(snap.pulseQueue, sent), pruneQueue(stored.pulseQueue, sent)) : null;
    return { ...snap, research: on, pulseQueue: queue, pulseSent: sent, pulseLastSend: stored.pulseLastSend ?? null, pulseRev: stored.pulseRev };
  };

  // One stage per queue: when the stage changes (or is being chosen again), the old stage's
  // unsent flags are dropped in every tab, never sent.
  useEffect(() => {
    if (!hydrated || !pulseQueue || pulseQueue.stage === stage) return;
    const p = { research, pulseQueue: null, pulseSent, pulseLastSend, pulseRev: nextRev() };
    adoptPulse(p); tellPulse(p);
  }, [stage, hydrated]); // eslint-disable-line

  /* Monthly recap (L8): the last 30 calendar days against the 30 before, at least 10 logged on each side — the same
     numbers as Patterns "This month" (month above; lib/insights.js recapFrom). */
  const recap = recapFrom(month);

  /* Medication effects: 14 days before start vs 14 after, needs ≥5 logged each side. Only
     today and later days can still be logged, so a side that can no longer reach 5 says so
     (stuck) instead of counting down. */
  const medEffects = meds.map((m) => {
    const start = new Date(m.started + "T12:00:00");
    const before = [], afterArr = [];
    let openBefore = 0, openAfter = 0;
    for (let i = 1; i <= 14; i++) {
      const b = new Date(start); b.setDate(b.getDate() - i); const ib = localDay(b), sb = scoreOn(ib); if (sb != null) before.push(sb); else if (ib >= todayIso) openBefore++;
      const a = new Date(start); a.setDate(a.getDate() + i - 1); const ia = localDay(a), sa = scoreOn(ia); if (sa != null) afterArr.push(sa); else if (ia >= todayIso) openAfter++;
    }
    if (before.length < 5 || afterArr.length < 5) {
      const needBefore = Math.max(0, 5 - before.length), needAfter = Math.max(0, 5 - afterArr.length);
      return { ...m, ready: false, haveBefore: before.length, haveAfter: afterArr.length, needBefore, needAfter, stuckBefore: needBefore > openBefore, stuckAfter: needAfter > openAfter };
    }
    const av = (arr) => Math.round((arr.reduce((x, y) => x + y, 0) / arr.length) * 100);
    return { ...m, ready: true, before: av(before), after: av(afterArr) };
  });

  /* ---- Wearables: Apple Watch / Oura / Terra. DEMO rows (build flag only) come from the demo adapter's deterministic
     fixtures (lib/signalsFixtures.js), shaped by stage and every row marked demo; production ingests real HealthKit /
     Health Connect readings on the phone and Oura/Terra through the integrations hub. ---- */
  const [wearBusy, setWearBusy] = useState(null);
  const [wearConfirm, setWearConfirm] = useState(null); // a server-mediated source whose disclosure card is open
  // The adapter seam (passive tracking S1, lib/sources.js): every re-sync reads through it; the demo adapter shapes its rows to her stage.
  const adapters = useMemo(() => makeAdapters({ sync: syncSource, platform: isNative() ? platform() : "web", demo: { stage, isMeno } }), [stage, isMeno]);
  // Passive tracking S3: whether this build offers any source at all (lib/wearables.js SOURCES: the on-phone source behind
  // deviceSync, Oura and Fitbit/Garmin/Whoop behind wearables). The server-only flows below keep checking FEATURES.wearables.
  const wearOn = SOURCES_HERE;
  const restoredOuraGone = "The Oura connection in the backup no longer works, so it was removed from this device. Tap Connect to reconnect; if Solia Health (or Cyra or Heard Health) still shows in your Oura account's connected apps, you can remove it there.";
  const connectWear = async (id, label, { confirmed = false } = {}) => {
    if (!wearOn || wearBusy) return;
    if (DEMO_WEARABLES) { // illustrative data, build-flag only; the UI says so
      if (wearSources[id]) return ping(`Demo mode — ${label} is already showing illustrative data`);
      if (wearData.length) return ping("Demo mode — no device connected; nothing was added");
      const nowMs = Date.now();
      setWearSources((s) => ({ ...s, [id]: { connectedAt: nowMs, lastSync: nowMs, demo: true } }));
      adapters.demo.read({ fromIso: addDays(todayIso, -89), toIso: todayIso, sourceId: id, starts: ins.starts }).then((r) => setWearData((d) => mergeRows(d, r.rows)));
      return ping(`Demo mode — ${label} isn't really connected; showing 90 days of illustrative data`);
    }
    const existing = wearSources[id];
    if (existing && existing.paused) { ping(`${label} is paused — resume it in You → Devices & reminders to sync again.`); return; }
    // Oura and Terra go through Cyra's server: say exactly what that means before every first connect.
    if (!existing && VIA_SERVER.has(id) && !confirmed && API_BASE) { setWearConfirm(id); return; }
    setWearConfirm(null);
    setWearBusy(id);
    try {
      // No await before connectSource: on the web its sign-in popup must open inside this tap.
      // A re-sync goes through the adapter seam (lib/sources.js); a first connect through lib/wearables.js connectSource (OAuth windows).
      const result = existing ? await adapters[id].read({ fromIso: addDays(todayIso, -29), toIso: todayIso, state: existing }) : await connectSource(id, { onStatus: ping, onPending: (st) => setWearSources((s) => ({ ...s, [id]: st })) });
      const nowMs = Date.now();
      setWearSources((s) => ({ ...s, [id]: cleanSourceExtras({ ...(existing || {}), ...result.state, ...(result.rows.length || !existing ? { lastSync: nowMs } : {}) }) }));
      if (!existing) setTrackStats((t) => noteSource(t, todayIso));
      setWearData((d) => mergeRows(d, result.rows));
      const n = result.rows.length;
      let msg = n ? `${label}: ${n} day${n === 1 ? "" : "s"} imported.` : existing ? `${label}: no new readings found.`
        : id === "terra" ? `${label} connected — no readings yet. They come in when you open Solia Health or tap Sync.` : `${label} connected — no readings yet. Tap Sync to check again.`;
      if (result.notice) msg = `${msg} ${result.notice}`;
      ping(msg);
    } catch (e) {
      if (e?.code === "OURA_EXPIRED") setWearSources(({ oura, ...rest }) => rest); // Connect comes back
      ping(e?.code === "OURA_EXPIRED" && existing?.restored ? restoredOuraGone : e.message || `Couldn't connect ${label}`);
    } finally {
      setWearBusy(null);
    }
  };
  /* Disconnect a server-mediated source: Cyra's server ends it at Oura / Terra first, and
     only then is it removed here. When this device holds nothing that could end it
     (NO_KEY), only the local entry is removed and the person is told to remove Cyra in
     that account. Terra: readings waiting on Cyra's server are collected first, because the
     server empties the mailbox as soon as a disconnect is asked for. Readings already
     imported stay in the record on this device. A Terra disconnect Cyra's server couldn't
     confirm is kept in terraOff and asked again until it confirms (retryTerraOff). */
  const disconnectWear = async (id, label) => {
    const st = wearSources[id];
    if (!wearOn || wearBusy || !st) return;
    setWearBusy(`${id}:off`);
    try {
      if (id === "terra" && st.key) { try { const rows = await drainTerra(st.key); if (rows.length) setWearData((d) => mergeRows(d, rows)); } catch { /* nothing collected */ } }
      await disconnectSource(id, st);
      setWearSources(({ [id]: _gone, ...rest }) => rest);
      ping(`${label} disconnected. Readings already imported stay on this device.`);
    } catch (e) {
      if (e?.code === "NO_KEY") { // nothing on this device could end it: say so, and stop showing it as connected
        setWearSources(({ [id]: _gone, ...rest }) => rest);
        ping(`${label} connection removed from this device. Readings already imported stay on this device. ${e.message}.`);
      } else if (id === "terra") { // kept on this device and asked again until Cyra's server confirms (retryTerraOff)
        setTerraOff((p) => cleanTerraOff([...p, st]));
        setWearSources(({ terra: _gone, ...rest }) => rest);
        ping(`Couldn't confirm the disconnect yet — ${label} may still be connected, so Solia Health will keep asking.`);
      } else ping(`Couldn't confirm the disconnect — ${label} may still be connected. Try again, or ${disconnectHelp(id)}.`);
    } finally {
      setWearBusy(null);
    }
  };
  /* An unconfirmed Fitbit/Garmin/Whoop disconnect is asked again at launch, when the device
     comes back online or Cyra comes back on screen, and on a timer while one is left, until
     Cyra's server confirms. Readings are not collected for it any more (the disconnect
     empties the server mailbox). */
  const terraOffRef = useRef(terraOff); terraOffRef.current = terraOff;
  const terraOffBusy = useRef(false);
  const retryTerraOff = async () => {
    const list = cleanTerraOff(terraOffRef.current);
    if (!FEATURES.wearables || !list.length || !API_BASE || wipingRef.current || terraOffBusy.current) return;
    terraOffBusy.current = true;
    try {
      const done = [];
      for (const st of list) {
        if (wipingRef.current) break;
        try { await disconnectSource("terra", st, { timeoutMs: 10000 }); done.push(offId(st)); } catch { /* asked again later */ }
      }
      if (done.length && !wipingRef.current) {
        setTerraOff((p) => cleanTerraOff(p).filter((x) => !done.includes(offId(x))));
        ping("Fitbit · Garmin · Whoop: Solia Health's server confirmed the disconnect. Readings already imported stay on this device.");
      }
    } finally { terraOffBusy.current = false; }
  };
  // While a disconnect is unconfirmed: try again on a timer (30 s, doubling to 15 min).
  const terraOffLeft = terraOff.length > 0;
  useEffect(() => {
    if (!FEATURES.wearables || !terraOffLeft || !API_BASE || !hydrated) return;
    let delay = 30_000, t = null, stop = false;
    const tick = async () => { if (stop) return; await retryTerraOff(); delay = Math.min(delay * 2, 15 * 60_000); if (!stop) t = setTimeout(tick, delay); };
    t = setTimeout(tick, delay);
    return () => { stop = true; clearTimeout(t); };
  }, [terraOffLeft, hydrated]); // eslint-disable-line
  /* Terra readings wait on Cyra's server until this device collects them, so collect them
     on launch and whenever the app comes back to the foreground (at most once a minute). */
  const wearSourcesRef = useRef(wearSources); wearSourcesRef.current = wearSources;
  const lastDrain = useRef(0);
  const drainTerraNow = async () => {
    const st = wearSourcesRef.current.terra;
    if (!FEATURES.wearables || !st?.key || !API_BASE || DEMO_WEARABLES || wipingRef.current || Date.now() - lastDrain.current < 60_000) return;
    lastDrain.current = Date.now();
    try {
      const { rows, state } = await syncSource("terra", st);
      if (wipingRef.current) return;
      if (rows.length) { setWearData((d) => mergeRows(d, rows)); ping(`Fitbit · Garmin · Whoop: ${rows.length} day${rows.length === 1 ? "" : "s"} imported`); }
      if (state !== st) setWearSources((s) => (s.terra ? { ...s, terra: state } : s));
    } catch { /* collected next time */ }
  };
  /* Wearable rows can lack any field (no watch worn, no sleep tracked): a missing value is
     "no reading", never 0, so averages and thresholds only look at real readings. */
  const has = (v) => typeof v === "number" && Number.isFinite(v);
  const wAvg = (k) => { const vals = wearData.map((m) => m[k]).filter(has); return vals.length ? Math.round((vals.reduce((a, v) => a + v, 0) / vals.length) * (k === "temp" ? 100 : 1)) / (k === "temp" ? 100 : 1) : null; };

  /* ---- Passive tracking S2 (lib/autoTracked.js, lib/signals.js): the nights as words, the cycle markers, the PDF table
     and the Home card, all worked out here on render from the rows already on this device; nothing is fetched or sent.
     Her taps write three record keys only: confirmations (Looks right: when, how long the card had been up, from the app),
     nightSkips (Skip this night) and trackStats (device-only counts). A Looks right NEVER writes a day entry. ---- */
  const signals = useMemo(() => (wearOn && wearData.length ? signalsFor({ rows: wearData, sources: wearSources, skips: nightSkips, days, demo: DEMO_WEARABLES, cuts: endCuts }) : null), [wearOn, wearData, wearSources, nightSkips, days, endCuts]);
  const autoModel = useMemo(() => (signals ? autoCardModel({ signals, rows: wearData, sources: wearSources, skips: nightSkips, confirmations, todayIso, nowMs: Date.now(), demo: DEMO_WEARABLES, platform: isNative() ? platform() : "web" }) : null), [signals, wearData, wearSources, nightSkips, confirmations, todayIso]);
  const autoSynced = !!autoModel; // a source synced in the last 36 h (or the demo build): the phone reminder says "Confirm today (10 s)" (plan §2.5)
  const autoSyncedRef = useRef(autoSynced); autoSyncedRef.current = autoSynced;
  const confirmNight = (day, { took = null, via = "app" } = {}) => {
    if (isConfirmed(confirmations, day)) return;
    setConfirmations((c) => confirmDay(c, day, { at: new Date().toISOString(), took, via }));
    setTrackStats((st) => noteConfirmation(st, { day, took }));
    ping(`Looks right — noted for ${fmt(day)}. Nothing was added to your log.`);
  };
  const skipNightFor = (day, reason) => { setNightSkips((sk) => skipNight(sk, day, reason)); ping(`${fmt(day)} skipped: ${skipLabel(reason).toLowerCase()}. That night stays out of your baselines and the rise test.`); };
  const unskipNightFor = (day) => { setNightSkips((sk) => unskipNight(sk, day)); ping(`${fmt(day)} counts again.`); };
  const confirmNightRef = useRef(confirmNight); confirmNightRef.current = confirmNight;
  /* ---- Passive tracking S3: You → Devices & reminders → Data sources (plan §2.4). Pause keeps the connection and stops syncing; Disconnect ends it
     (the server sources through disconnectWear, the on-phone and demo ones here) and, with "Delete readings too" (the default),
     drops that source's rows from this device; the preferred source per metric is her choice; the demo switch exists in
     demo builds only. trackStats.sourceSince is cleared when no real source is left. ---- */
  const platformNow = isNative() ? platform() : "web";
  const demoOn = DEMO_WEARABLES && Object.values(wearSources).some((v) => v && v.demo);
  const sourcesModel = useMemo(() => ({
    rows: sourceRows({ offered: SOURCES, sources: wearSources, rows: wearData, platform: platformNow }),
    prefer: preferRows({ sources: wearSources, rows: wearData }),
    going: howGoing(trackStats, todayIso),
    demo: DEMO_WEARABLES && SOURCES_HERE ? { on: demoOn } : null,
    web: !isNative(),
  }), [wearSources, wearData, trackStats, todayIso, platformNow, demoOn]);
  const pauseSource = (id, paused) => {
    setWearSources((s) => (s[id] ? { ...s, [id]: cleanSourceExtras({ ...s[id], paused }) } : s));
    ping(paused ? "Paused. Nothing is read or synced until you resume; what is already here still shows." : "Resumed. The next sync reads again.");
  };
  const disconnectAny = async (id, label, { deleteRows = true } = {}) => {
    const st = wearSources[id];
    if (!st || wearBusy) return;
    if (SERVER_IDS.includes(id) && !st.demo && FEATURES.wearables && API_BASE) await disconnectWear(id, label); // Cyra's server ends it first, as the Home door does
    else { setWearSources(({ [id]: _gone, ...rest }) => rest); ping(`${label} disconnected.${deleteRows ? " Its readings were removed from this device." : " Readings already read stay on this device."}`); }
    if (deleteRows) setWearData((d) => dropSourceRows(d, id));
    const left = liveSources(Object.fromEntries(Object.entries(wearSources).filter(([k]) => k !== id)));
    if (!left.length) setTrackStats((t) => noteSource(t, null));
  };
  // Task 2: the one device list. A row's own "Where it goes" is the disclosure, so a first connect starts on this tap.
  const devRows = deviceRows({ native: isNative(), platform: platformNow, flags: FEATURES, server: hasServer(), serverSources, wearSources, terraOff: terraOff.length, glucose: glucoseLog, demo: DEMO_WEARABLES, nowMs: Date.now() });
  /* Task B: Dexcom / FreeStyle Libre through Apple Health or Health Connect. Connect asks the phone for read access to
     blood glucose and reads 14 days on the phone; the demo build adds illustrative readings instead. Disconnect stops
     reading for that row; what was read stays on this device. Nothing is sent anywhere. */
  const syncGlucose = async (app = null, { quiet = false } = {}) => {
    if (wearBusy) return;
    const name = app === "libre" ? "FreeStyle Libre" : app === "dexcom" ? "Dexcom" : "Glucose";
    if (DEMO_WEARABLES) {
      const days = glucoseDays(demoReadings(addDays(todayIso, -13), todayIso));
      const nowMs = Date.now();
      setGlucoseLog((g) => mergeGlucose({ ...g, apps: app ? [...g.apps, app] : g.apps, connectedAt: g.connectedAt || nowMs, lastSync: nowMs, demo: true }, days));
      if (!quiet) ping(`Demo mode — ${name} isn't really connected; showing 14 days of illustrative readings`);
      return;
    }
    setWearBusy("glucose");
    try {
      const days = glucoseDays(await connectGlucose({ days: 14 }));
      const nowMs = Date.now();
      setGlucoseLog((g) => mergeGlucose({ ...g, apps: app ? [...g.apps, app] : g.apps, connectedAt: g.connectedAt || nowMs, lastSync: nowMs, demo: false }, days));
      const n = Object.keys(days).length;
      if (!quiet) ping(n ? `${name}: ${n} day${n === 1 ? "" : "s"} of glucose readings read on this phone.` : `${name} connected — no glucose readings yet. Check that ${name} shares with ${platformNow === "android" ? "Health Connect" : "Apple Health"}.`);
    } catch (e) { if (!quiet) ping(e.message || `Couldn't connect ${name}`); }
    finally { setWearBusy(null); }
  };
  const disconnectGlucose = (app) => {
    setGlucoseLog((g) => { const apps = g.apps.filter((a) => a !== app); return cleanGlucoseLog({ ...g, apps, ...(apps.length ? {} : { connectedAt: null }) }); });
    ping(`${app === "libre" ? "FreeStyle Libre" : "Dexcom"} disconnected. Readings already read stay on this device.`);
  };
  const glucoseOn = glucoseLog.apps.length > 0;
  // On the phone, a connected glucose source re-reads once at launch (quietly), on the phone only.
  const glucoseSynced = useRef(false);
  useEffect(() => {
    if (!hydrated || !glucoseOn || glucoseSynced.current || !isNative() || DEMO_WEARABLES) return;
    glucoseSynced.current = true; syncGlucose(null, { quiet: true });
  }, [hydrated, glucoseOn]); // eslint-disable-line
  const devList = { rows: devRows, busy: wearBusy, demo: DEMO_WEARABLES, howto: deviceHowTo({ native: isNative(), platform: platformNow, flags: FEATURES }),
    onConnect: (r) => (r.glucose ? syncGlucose(r.id) : connectWear(r.source, r.name, { confirmed: true })),
    onDisconnect: (r) => (r.glucose ? disconnectGlucose(r.id) : disconnectAny(r.source, r.name, { deleteRows: false })) };
  const askServerSources = () => { if (FEATURES.wearables && hasServer() && !DEMO_WEARABLES && serverSources == null) fetchServerSources().then(setServerSources); };
  const openDevices = () => { askServerSources(); setDevicesOpen(true); };
  // Home's Wearables panel lists the Fitbit · Garmin · Whoop row only where it can do something (lib/devices.js terraShown).
  useEffect(() => { if (showWear) askServerSources(); }, [showWear]); // eslint-disable-line react-hooks/exhaustive-deps
  const terraRow = terraShown({ server: hasServer(), serverSources, wearSources, demo: DEMO_WEARABLES, terraOff: terraOff.length });
  const preferSource = (metric, id) => { setWearSources((s) => setPreferred(s, metric, id)); ping(`${label2(metric)} now comes from ${sourcesModel.rows.find((r) => r.id === id)?.name || id} when both have it.`); };
  const label2 = (metric) => ({ temp: "Temperature", rhr: "Resting HR", hrv: "HRV", sleep: "Sleep" })[metric] || metric;
  const setDemo = (on) => {
    if (!DEMO_WEARABLES) return;
    if (on) { const first = SOURCES[0]; if (first) connectWear(first.id, first.name); return; }
    setWearSources((s) => Object.fromEntries(Object.entries(s).filter(([, v]) => !(v && v.demo))));
    setWearData((d) => d.filter((r) => !(r && r.demo)));
    ping("Demo readings removed from this device.");
  };
  /* ---- Passive tracking S3: confirm from the notification (plan §2.6) ----
     Phone: the action type is registered once; the one notification is scheduled for 07:00 local only when a sync landed before
     07:00 and the night is not confirmed yet (lib/confirmNight.js confirmDueAt), and cancelled otherwise; its Looks right writes the
     confirmation with via "notification" without opening a screen, Open opens Home. Web: the service worker posts
     { type: "confirm-night", day } to this page, or opens #/confirm/<day>, which writes it on load. Users without a source
     never get either: the schedule needs a synced source, the push flag follows the same 36 h window. */
  useEffect(() => {
    if (!isNative() || !hydrated) return;
    registerConfirmActions().catch(() => {});
    let off = () => {};
    onConfirmAction(({ actionId, day, at }) => {
      const d = day || localDay();
      if (actionId === "ok") confirmNightRef.current(d, { via: "notification", took: at ? Math.max(0, Date.now() - at) : null });
      else showViewRef.current("home");
    }).then((fn) => { off = fn; }).catch(() => {});
    return () => off();
  }, [hydrated]);
  useEffect(() => {
    if (!isNative() || !hydrated) return;
    const st = autoModel ? wearSources[autoModel.sourceId] : null;
    const lastSync = st ? (typeof st.lastSync === "number" ? st.lastSync : typeof st.connectedAt === "number" ? st.connectedAt : null) : null;
    const atMs = autoModel && autoModel.fresh && !autoModel.demo ? confirmDueAt({ nowMs: Date.now(), lastSyncMs: lastSync, confirmed: autoModel.confirmed }) : null;
    scheduleConfirm({ day: autoModel ? autoModel.day : todayIso, atMs }).catch(() => {});
  }, [hydrated, autoModel, todayIso]); // eslint-disable-line
  /* Task A: "Send an update before my period" (phone only): the one local notification 2 days before the likely start, at
     18:00, re-set whenever the prediction moves; off (or no prediction) cancels it. Its words say nothing about her body. */
  const partnerShown = (stage === "periods" || (stage === "peri" && !isMeno));
  const partnerAt = partnerShown && partnerShare.remind ? partnerReminderAt(pred) : null;
  useEffect(() => {
    if (!isNative() || !hydrated) return;
    schedulePartnerReminder(partnerAt).catch(() => {});
  }, [hydrated, partnerAt]);
  /* lib/schedule.js: plan reminders (phone only, off until she turns them on): the day before anything scheduled and, in
     pregnancy, when an unmarked roadmap item's usual time opens or is about to pass. Re-set whenever the list changes;
     off cancels them. Their words never name the item. */
  const planList = useMemo(() => planReminders({ on: planRemind, appts: apptsFor(appts, stage), dueIso: stage === "preg" ? dueIso : "", stage, hm: NUDGE_TIME[quietHours] || null, nowMs: Date.now() }), [planRemind, appts, dueIso, stage, quietHours, todayIso]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!isNative() || !hydrated) return;
    schedulePlanReminders(planList).catch(() => {});
  }, [hydrated, planList]);
  const setPlanReminders = (on) => {
    if (!on) { setPlanRemind(false); ping(SCHED_COPY.remindOff); return; }
    if (!isNative()) return;
    setPlanRemind(true);
    // Her tap turns it on: ask for notification permission now, and say so plainly if it isn't given.
    const list = planReminders({ on: true, appts: apptsFor(appts, stage), dueIso: stage === "preg" ? dueIso : "", stage, hm: NUDGE_TIME[quietHours] || null, nowMs: Date.now() });
    (list.length ? schedulePlanReminders(list, { prompt: true }) : askNotifyPermission().then((ok) => ({ blocked: !ok })))
      .then((r) => { if (r.blocked) { setPlanRemind(false); ping(SCHED_COPY.remindBlocked); } else ping(SCHED_COPY.remindOn); }).catch(() => {});
  };
  /* Cycle reminders (lib/cycleReminders.js, spec §3.5o): the phone schedules them itself from the prediction on screen; they
     are set again whenever the prediction, her settings or the day changes. The web app only shows the notes on Home. */
  const cycleOffered = useMemo(() => cycleRemindOffered({ stage, isMeno, contra: regAnswers?.contra }), [stage, isMeno, regAnswers]);
  const cyclePlan = useMemo(() => cycleReminders({ prefs: cycleRemind, pred, stage, isMeno, contra: regAnswers?.contra, nowMs: Date.now() }), [cycleRemind, pred, stage, isMeno, regAnswers, todayIso]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!hydrated || !isNative()) return;
    scheduleCycleReminders(cyclePlan).catch(() => {});
  }, [hydrated, cyclePlan]);
  const changeCycleRemind = (next, turnedOn) => {
    const clean = cleanCycleRemind(next);
    setCycleRemind(clean);
    if (!turnedOn) return;
    if (!isNative()) { ping(CYCLE_REMIND_COPY.on); return; }
    // Her tap turns one on: ask for notification permission now, and say so plainly if it isn't given (the Home note still shows).
    const plan = cycleReminders({ prefs: clean, pred, stage, isMeno, contra: regAnswers?.contra, nowMs: Date.now() });
    (plan.once.length || plan.daily ? scheduleCycleReminders(plan, { prompt: true }) : askNotifyPermission().then((ok) => ({ blocked: !ok })))
      .then((r) => ping(r.blocked ? CYCLE_REMIND_COPY.blocked : CYCLE_REMIND_COPY.on)).catch(() => {});
  };
  /* lib/schedule.js: "Add to my calendar". The .ics file is made on this device and handed to the share sheet (phone)
     or downloaded (web); she chooses where it goes, and nothing is sent by the app. */
  const addToCalendar = async (ev) => {
    const data = ev ? buildIcs({ ...ev, stampMs: Date.now() }) : null;
    if (!data) { ping("Couldn't make the calendar file"); return; }
    holdLock(); // the share sheet / download hides the page for a moment: not a reason to lock
    try {
      const out = await saveFile({ name: icsName(ev.date), data, mime: "text/calendar", title: "Calendar entry" });
      if (out !== "cancelled") ping(out === "shared" ? SCHED_COPY.calShared : SCHED_COPY.calDone);
    } catch (e) { ping(e.message || "Couldn't make the calendar file"); }
  };
  const setPartnerPrefs = (next) => {
    const clean = cleanPartnerShare(next);
    if (clean.remind && !partnerShare.remind && isNative()) {
      // Her tap turns it on: ask for notification permission now, and say so plainly if it isn't given.
      schedulePartnerReminder(partnerReminderAt(pred), { prompt: true }).then((r) => { if (r.blocked) { setPartnerShare((p) => ({ ...p, remind: false })); ping("Notifications are off for Solia Health, so the reminder can't be set. You can allow them in this phone's Settings."); } else ping("Reminder on. It comes 2 days before your next period is likely."); }).catch(() => {});
    }
    setPartnerShare(clean);
  };
  const sharePartner = async (text) => {
    try {
      const r = await shareText({ title: PARTNER_COPY.title, text });
      if (r === "shared") ping(PARTNER_COPY.shared);
      else if (r === "copied") ping(PARTNER_COPY.copied);
      else if (r === "blocked") ping("Sharing and copying are blocked here. Select the message and copy it yourself.");
    } catch (e) { ping(e.message || "Couldn't share just now"); }
  };
  const openLearn = useCallback((id) => setLearnOpen(id), []);
  useEffect(() => {
    if (isNative() || typeof navigator === "undefined" || !navigator.serviceWorker) return;
    const on = (e) => { const d = e && e.data; if (d && d.type === "confirm-night") confirmNightRef.current(typeof d.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.day) ? d.day : localDay(), { via: "notification" }); };
    navigator.serviceWorker.addEventListener("message", on);
    return () => navigator.serviceWorker.removeEventListener("message", on);
  }, []);
  useEffect(() => {
    if (!hydrated || phase !== "app" || !stage) return;
    const apply = () => {
      const m = /^#\/confirm\/(\d{4}-\d{2}-\d{2})$/.exec(window.location.hash || "");
      if (!m) return;
      try { history.replaceState(history.state, "", window.location.pathname + window.location.search); } catch { /* keep the hash */ }
      confirmNightRef.current(m[1], { via: "notification" });
      showViewRef.current("home");
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, [hydrated, phase, stage]);

  // A build without the wearables flag keeps the rows (and backups carry them) but shows nothing from them.
  const wearInsights = (() => {
    if (!wearOn || !wearData.length) return [];
    const out = [];
    const sorted = [...wearData].sort((a, b) => a.date.localeCompare(b.date));
    if (stage === "periods") {
      // Passive tracking S2: the rise read comes from lib/signals.js (the three-over-six rule on the running cycle), worded as
      // guidance: "a rise consistent with ovulation", never a confirmation, never contraception.
      const curStart = signals && signals.cycles.length ? signals.cycles[signals.cycles.length - 1].start : null;
      const ov = curStart ? signals.ovulations[curStart] : null;
      if (ov && ov.status === "rise-seen") out.push({ num: `Day ${ov.day}`, text: `A temperature rise consistent with ovulation began on cycle day ${ov.day} (${fmt(ov.date)}): three nights in a row at least 0.2 °C above the six before, from your own nightly readings. An observation after the fact, the way basal-temperature charting works; it can't predict next month.`, advice: stageName === "Trying to Conceive" ? "If you're trying to conceive, the days most often fertile were the ~5 before and the day of that rise." : null, urgency: "self" });
      else if (pred && pred.cycleDay < pred.avgLen - 14) out.push({ num: `Day ${pred.cycleDay}`, text: `No sustained temperature rise yet this cycle — which fits: based on your usual ${pred.avgLen}-day cycle, a rise would be expected around day ${pred.avgLen - 14}. Solia Health will say so once one holds for three nights.`, urgency: "self", advice: stageName === "Trying to Conceive" ? `Your estimated fertile window opens around day ${Math.max(1, pred.fertileDay)} — a temperature rise shows only afterwards, so pair it with other signs if timing matters.` : null });
      const lut = sorted.filter((s) => has(s.temp) && s.temp >= 0.2), fol = sorted.filter((s) => has(s.temp) && s.temp < 0.12);
      if (lut.length >= 4 && fol.length >= 4) {
        const av = (a, k) => { const v = a.map((y) => y[k]).filter(has); return v.length >= 4 ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : null; };
        const [rf, rl, hf, hl] = [av(fol, "rhr"), av(lut, "rhr"), av(fol, "hrv"), av(lut, "hrv")];
        if (rf != null && rl != null && hf != null && hl != null) out.push({ num: `${rf}→${rl}`, text: `Resting heart rate runs about ${rl - rf} bpm higher in the second half of your cycle, and HRV dips ${hf - hl} ms. That's your body's normal luteal signature — useful context for why some weeks feel heavier.` });
      }
    }
    if (stage === "peri" && !isMeno) {
      const hot = wearData.filter((m) => has(m.temp) && has(m.sleep) && m.temp >= 0.3 && m.sleep < 60).length;
      const nsLogged = ins.counts.find((x) => x.id === "ns")?.days || 0;
      out.push({ num: `${hot}`, text: `${hot} of the last 30 nights showed a temperature spike with broken sleep — the wearable signature of night sweats${nsLogged ? `, and it lines up with the ${nsLogged} you logged` : ""}. Two independent signals telling the same story is exactly what a clinician wants to see.`, urgency: hot >= 8 ? "visit" : "self", advice: hot >= 8 ? "Night sweats this frequent are very treatable — bring this count to your doctor." : "Keep both the wearable and your check-ins going; agreement between them makes your record much stronger." });
    }
    if (isMeno && wAvg("rhr") != null) {
      const spikes = wearData.filter((m) => has(m.temp) && m.temp >= 0.3).length;
      out.push({ num: `${wAvg("rhr")}`, text: `Resting heart rate averaged ${wAvg("rhr")} bpm on a steady temperature baseline (${spikes} spike night${spikes === 1 ? "" : "s"} in 30). After menopause there's no cycle to track — so the useful signals shift to heart health and sleep. A rising resting heart rate over months, or a new run of night spikes, is worth noting.`, urgency: spikes >= 6 ? "visit" : "self", advice: spikes >= 6 ? "A new pattern of night-time temperature spikes after menopause is worth mentioning at your next visit." : "Post-menopause, cardiovascular risk rises — ask about a lipid panel and blood-pressure check if you haven't lately." });
    }
    if (stage === "preg" && wAvg("rhr") != null) out.push({ num: `${wAvg("rhr")}`, text: `Resting heart rate averaged ${wAvg("rhr")} bpm. It normally climbs 10–20 bpm across pregnancy as blood volume rises — a gradual rise is expected; a sudden jump, or a racing heart at rest, is a tell-your-provider signal.`, urgency: "self", advice: (wAvg("sleep") != null ? "Sleep score averaged " + wAvg("sleep") + " — s" : "S") + "ide-sleeping with pillow support has real evidence behind it in later pregnancy." });
    return out;
  })();

  /* ---- Milestones: clinical + usage. A pure function of a days array (the record it is given,
     not the state), so a save can be compared before and after; `milestones` is today's. ---- */
  const milestonesFor = (daysArr) => {
    const di = daysArr === days ? ins : insights(daysArr, symIds, new Date(), { cuts: endCuts });
    const ms = [];
    const total = stage === "preg" ? Object.keys(pregLog).length : di.checkins.length; // her own check-ins (days brought in from another app aren't tracking milestones)
    ms.push({ done: total >= 7, label: "First week tracked" });
    ms.push({ done: total >= 30, label: "A full month of data" });
    if (stage === "periods") {
      ms.push({ done: di.lens.length >= 1, label: "First full cycle logged" });
      ms.push({ done: di.lens.length >= 3, label: "3 cycles — predictions sharpen" });
      if (wearOn && wearData.length) ms.push({ done: !!(signals && Object.values(signals.ovulations).some((o) => o.status === "rise-seen")), label: "Temperature rise seen in a cycle" });
    }
    if (stage === "peri") {
      const lastP = di.startsNow[di.startsNow.length - 1];
      const monthsSince = lastP ? Math.floor((Date.now() - new Date(lastP + "T12:00:00")) / (30.44 * 86400000)) : null;
      ms.push({ done: di.variability != null && di.variability >= 7, label: "Cycles varying by 7+ days — a sign of the transition" });
      ms.push({ done: monthsSince != null && monthsSince >= 12, label: `12 months without a period — menopause${monthsSince != null ? ` · ${Math.min(12, monthsSince)} of 12` : ""}`, progress: monthsSince != null ? Math.min(1, monthsSince / 12) : 0 });
    }
    if (stage === "preg" && pregWeek != null) { ms.push({ done: pregWeek >= 13, label: "Second trimester" }); ms.push({ done: pregWeek >= 22, label: "Anatomy scan window" }); ms.push({ done: pregWeek >= 28, label: "Third trimester" }); }
    if (wearOn) ms.push({ done: Object.values(wearSources).some((w) => w && !w.pending), label: "Wearable connected" });
    ms.push({ done: meds.length > 0, label: "Trying something new — a med, supplement or habit" });
    ms.push({ done: appts.some((a) => a.note && !a.plan), label: "First visit written up" });
    return ms;
  };
  const milestones = milestonesFor(days);
  /* The one milestone moment: right after a save that flips a milestone, Home pops that dot and the
     toast names it, for 2 seconds. Transient state only: never stored, never set on hydration or
     restore, so it cannot replay. */
  const [justReached, setJustReached] = useState(null);
  const reachedTimer = useRef(null);
  useEffect(() => () => clearTimeout(reachedTimer.current), []);
  /* The day just saved: for 1.2 s after a save of today, the patterns card pops that day's dot once (UI state only,
     set by the save handler alone, never on hydration or restore, never stored). */
  const [justSaved, setJustSaved] = useState(null);
  const savedTimer = useRef(null);
  useEffect(() => () => clearTimeout(savedTimer.current), []);
  const onSaved = (nextDays, savedIso = null) => {
    if (savedIso) { setJustSaved(savedIso); clearTimeout(savedTimer.current); savedTimer.current = setTimeout(() => setJustSaved(null), 1200); }
    // The welcome line (Today, under the h1) is for the first visit only: the first save clears it.
    if (welcome) setWelcome("");
    const before = milestonesFor(days), after = milestonesFor(nextDays);
    const fresh = after.find((m) => m.done && !before.find((b) => b.label === m.label)?.done);
    if (!fresh) return;
    setJustReached({ label: fresh.label, at: Date.now() });
    ping(`Milestone reached: ${fresh.label}`);
    clearTimeout(reachedTimer.current);
    reachedTimer.current = setTimeout(() => setJustReached(null), 2000);
  };

  /* The peri variability marker counts every cycle (D5); when she left some out of predictions it says so (L5). One named
     expression so a later insight can carry the same sentence. */
  const countsEveryCycle = cyc.excludedCount > 0 ? ` This counts every cycle, including ${cyc.excludedCount === 1 ? "the one" : `the ${cyc.excludedCount}`} you left out of predictions.` : "";
  const pcosHere = stage !== "preg" && modulesFor(stage, stageName).some((m) => m.id === "pcos") && isModuleOn({ modules }, "pcos");
  const pcosCand = pcosHere && !isMeno ? pcosCycleCand({ on: true, lens: ins.lens }) : null;
  const homeInsight = (() => {
    if (stage === "preg") {
      if (pregWeek == null) return { num: "Wk –", text: "Add your due date in You → Profile to see your week and what's next on your care roadmap." };
      const next = PRENATAL.flatMap((g) => g.items).find((m) => m.from >= pregWeek && m.from <= 42); // from the same schedule Milestones draws (UI M1)
      return { num: `Wk ${pregWeek}`, text: next ? `Next up on your care roadmap: ${next.label} around week ${next.from}.` : "You're in the home stretch — weekly visits from here." };
    }
    // Honest first run: before 3 check-ins the card counts the gap and names what unlocks it.
    // calm R3: no countdown to a first insight; the calm empty state instead.
    if (ins.checkins.length < 3) return { empty: true, text: EMPTY_LINE };
    /* L8: the strongest new finding (one that qualifies today but didn't 7 days ago), else a daily rotation through the
       three strongest (lib/insights.js homePick). The perimenopause variability marker ranks first (tier 0). */
    const cands = [
      ...(stage === "peri" && ins.variability != null && ins.variability >= 7 ? [{ key: "var", tier: 0, strength: ins.variability, num: `${ins.variability}d`, homeText: `Your cycles are varying by ${ins.variability} days — the clearest marker of the transition. Worth raising at your next visit.${countsEveryCycle}`, fam: null }] : []),
      ...(found ? [...found.sleep, ...found.cycle] : []),
      // calm R3: the PCOS module's cycle-length question joins the pool once two cycles are counted (lib/home.js).
      ...(pcosCand ? [pcosCand] : []),
    ];
    // It rotates with the others rather than always leading as "new" (its answer changes only when a cycle ends).
    const pick = homePick(cands, pcosCand ? new Set([...keysBefore, pcosCand.key]) : keysBefore, todayIso);
    if (pick) return { num: pick.homeNum || pick.num, text: pick.homeText, fam: pick.fam };
    const top = ins.counts.find((x) => x.days > 0);
    if (top) return { num: `${top.days} days`, text: `${top.label} showed up most this month — ${top.days} of 30 days.`, fam: SYM_FAMILY[top.id] || "body" };
    return { empty: true, text: EMPTY_LINE };
  })();

  // lib/schedule.js: done and skipped entries are no longer "upcoming"; a skipped one is never "past".
  // Outside Pregnancy the care roadmap's entries stay in the record but are never listed (lib/pregEnd.js apptsFor).
  const shownAppts = apptsFor(appts, stage);
  const upcoming = upcomingAppts(shownAppts, todayIso);
  const past = pastAppts(shownAppts, todayIso);
  const daysUntil = (iso) => Math.round((new Date(iso + "T12:00:00") - new Date(todayIso + "T12:00:00")) / 86400000);
  const nextUp = [];
  // Trying to conceive with fertility signs shown (L7): the estimated fertile window leads Coming up while it is still ahead or under way.
  const fertHead = ttc && fertOn ? fertWindow(pred, todayIso) : null;
  if (fertHead) nextUp.push({ k: "fertile", text: fertHead, sub: FERT_COPY.winSub, action: () => goTab("cal") });
  if (stage === "preg" && pregNow) nextUp.push({ k: "due", text: pregNow.over > 0 ? "Past your due date" : pregNow.left === 0 ? "Due today" : pregNow.leftWeeks > 0 ? `Due in about ${pregNow.leftWeeks} week${pregNow.leftWeeks === 1 ? "" : "s"}` : `Due in ${pregNow.left} day${pregNow.left === 1 ? "" : "s"}`, sub: dueDate });
  // The likely-start range (L5): "Period likely Oct 26 – Nov 1" over what it rests on; later than the range; or a gap too long to predict across.
  else if (pred) nextUp.push(pred.state === "later" ? { k: "late", text: periodHead(pred), sub: `Your range ended ${fmt(pred.toIso)} · ${stage === "peri" ? "Irregularity is data too" : "Normal variation happens"} · Calendar →`, action: () => goTab("cal") } : { k: "period", text: periodHead(pred), sub: `${basisLine(pred)} · Calendar →`, action: () => goTab("cal") });
  else if (predWhy?.kind === "long") nextUp.push({ k: "late", text: `No period on record for ${predWhy.days} days`, sub: `${stage === "peri" ? "Long gaps are common in perimenopause" : "Over 120 days, so Solia Health won't guess"} · Calendar →`, action: () => goTab("cal") });
  if (upcoming[0]) nextUp.push({ k: "appt", text: `Appointment${upcoming[0].who ? ` with ${upcoming[0].who}` : ""} in ${daysUntil(upcoming[0].date)} day${daysUntil(upcoming[0].date) === 1 ? "" : "s"}`, sub: daysUntil(upcoming[0].date) <= 7 && stage !== "preg" ? "Prep your report →" : fmt(upcoming[0].date), action: daysUntil(upcoming[0].date) <= 7 && stage !== "preg" ? () => goTab("report") : null }); // pregnancy has no Report tab

  // The palette (UI) and data-viz custom properties, inline on .cy; data-scheme picks the dark token rule (Shell).
  const style = { ...paletteVars(t), ...vizVars(scheme, stage) };
  const shell = { style, scheme, uiStyle: cleanStyle(uiStyle) }; // a withdrawn style (Bloom) kept in an old record reads as Soft

  /* ---------- agentic intake routing (lib/engine.js routeIntake) ---------- */
  const finishOnboarding = async () => {
    setObBusy(true);
    // Routing runs on this device only: the intake answers (pregnancy, periods, hot
    // flashes, age band) are health data and are never stored or sent; the spec's stage map
    // is deterministic. The resulting stage reaches Cyra's server only inside the opt-in
    // weekly counts (builds with counts; lib/pulse.js); the counts read itself sends no stage. Otherwise it
    // leaves the device only when she moves it herself: inside an encrypted backup she
    // exports, and implied by the doctor-email text she chooses to send, or in a POTS report
    // or spreadsheet she exports, only when she leaves 'Cycle or pregnancy details' ticked.
    const route = routeIntake(ob);
    // A new stage label starts fertility signs at that stage's default again (L7); re-running into the same one keeps her choice.
    if (route.label !== stageName) setFertSigns((p) => ({ ...p, on: null }));
    chooseStage(route.stage); setStageName(route.label); setWelcome(route.welcome);
    setDraft({}); setAppTab("home"); setPregTab("home"); setObBusy(false);
  };

  /* ---------- on-device persistence ---------- */
  const setters = { pregEnd: (v) => setPregEnd(cleanPregEnd(v)), palIdx: setPalIdx, relationship: setRelationship, connLog: setConnLogRaw, cadence: setCadence, quietHours: setQuietHours, quickMode: setQuickMode, meds: setMedsRaw, medLog: setMedLogRaw, appts: setApptsRaw, planRemind: setPlanRemind, cycleRemind: (v) => setCycleRemind(cleanCycleRemind(v)), journal: setJournalRaw, wearSources: setWearSources, wearData: setWearData, acct: setAcct, research: setResearch, stage: setStage, stageName: setStageName, welcome: setWelcome, days: setDaysRaw, pregLog: setPregLogRaw, pulseQueue: setPulseQueue, pulseSent: setPulseSent, pulseLastSend: setPulseLastSend, pulseRev: setPulseRev, askAI: setAskAI, regAnswers: setRegAnswers, kickTally: (v) => setKickTally(cleanKickTally(v)), terraOff: (v) => setTerraOff(cleanTerraOff(v)), lastBackupAt: (v) => setLastBackupAt(typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null), reminders: (v) => { const rev = Number.isFinite(v?.rev) ? v.rev : 0; adoptedRemRev.current = rev; setReminders({ enabled: !!v?.enabled, status: "off", endpoint: typeof v?.endpoint === "string" ? v.endpoint : null, pending: cleanPending(v?.pending), rev }); }, pots: (v) => setPots(cleanPots(v)), installHint: (v) => setInstallHint((cur) => mergeInstallHint(cleanInstallHint(v), cur)), appearance: (v) => setAppearance(cleanAppearance(v)), uiStyle: (v) => setUiStyle(cleanStyle(v)), visitQuestions: (v) => setVisitQuestionsRaw(cleanQuestions(v)), uiLocale: (v) => setUiLocale(cleanLocale(v)), cycleFlags: (v) => setCycleFlags(cleanCycleFlags(v)), symPrefs: (v) => setSymPrefs(cleanSymPrefs(v)), fertSigns: (v) => setFertSigns(cleanFertPrefs(v)), modules: (v) => setModules(cleanModules(v)), homeTiles: (v) => setHomeTiles(cleanHomeTiles(v)), bodyLog: (v) => setBodyLogRaw(cleanBodyLog(v)), labs: (v) => setLabsRaw(cleanLabs(v)), bodyPrefs: (v) => setBodyPrefs(cleanBodyPrefs(v)), moodLog: (v) => setMoodLogRaw(cleanMoodLog(v)), practiceLog: (v) => setPracticeLog(cleanPracticeLog(v)), practiceFavs: (v) => setPracticeFavs(cleanPracticeFavs(v)), practiceHaptics: (v) => setPracticeHaptics(v === true), experiments: (v) => setExperimentsRaw(cleanExperiments(v)), aiPrefs: (v) => setAiPrefs(cleanAiPrefs(v)), aiChat: (v) => setAiChat(cleanAiChat(v)), aiWeekly: (v) => setAiWeekly(cleanAiWeekly(v)), cloudAccount: (v) => setCloudAccount(cleanCloudAccount(v)), homeStepSkip: (v) => setHomeStepSkip(v && typeof v.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.day) && typeof v.id === "string" ? { day: v.day, id: v.id } : null), exportLog: (v) => setExportLog(v && typeof v.month === "string" && /^\d{4}-\d{2}$/.test(v.month) && Number.isInteger(v.n) && v.n >= 0 ? { month: v.month, n: v.n } : null), nightSkips: (v) => setNightSkips(cleanNightSkips(v)), confirmations: (v) => setConfirmations(cleanConfirmations(v)), trackStats: (v) => setTrackStats(cleanTrackStats(v)), signin: (v) => setSignin((cur) => cur || cleanSignin(v)), devicesHint: (v) => setDevicesHint(cleanDevicesHint(v)), practiceVoice: (v) => setPracticeVoice(v === true), shopTapsOff: (v) => setShopTapsOff(v === true), shopTapsOn: (v) => setShopTapsOn(v === true), usageOn: (v) => setUsageOn(v === true), usageLastSend: (v) => setUsageLastSend(typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null), usageDays: (v) => setUsageDays(cleanUsageDays(v)), askCardOff: (v) => setAskCardOff(v === true), shopHint: (v) => setShopHint(cleanShopHint(v)), shopSaved: (v) => setShopSaved(cleanShopSaved(v)), trialStart: (v) => setTrialStart(cleanTrialStart(v)), guide: (v) => setGuide(cleanGuide(v)), partnerShare: (v) => setPartnerShare(cleanPartnerShare(v)), glucoseLog: (v) => setGlucoseLog(cleanGlucoseLog(v)), proChip: (v) => setProChip(cleanProChip(v)), shopCatalog: (v) => setShopCatalog(cleanShopCatalog(v)), promos: (v) => setPromos(cleanPromoCache(v)), promoHidden: (v) => setPromoHidden(cleanPromoHidden(v)), guestStart: (v) => setGuestStart(cleanGuestTime(v)), guestSeen: (v) => setGuestSeen(cleanGuestTime(v)), guestNote: (v) => setGuestNote(cleanGuestNote(v)), homeMore: (v) => setHomeMore(v === true), org: (v) => setOrg(cleanOrgRecord(v)) };
  const values = { pregEnd, palIdx, relationship, connLog, cadence, quietHours, quickMode, meds, medLog, appts, planRemind, cycleRemind, journal, wearSources, wearData, acct, research, stage, stageName, welcome, days, pregLog, pulseQueue, pulseSent, pulseLastSend, pulseRev, askAI, regAnswers, reminders, terraOff, kickTally, pots, lastBackupAt, installHint, appearance, cycleFlags, symPrefs, fertSigns, exportLog, modules, homeTiles, homeStepSkip, bodyLog, labs, bodyPrefs, moodLog, practiceLog, practiceFavs, practiceHaptics, experiments, aiPrefs, aiChat, aiWeekly, cloudAccount, uiLocale, uiStyle, visitQuestions, nightSkips, confirmations, trackStats, signin, devicesHint, practiceVoice, shopTapsOff, askCardOff, shopHint, trialStart, guide, partnerShare, glucoseLog, proChip, shopCatalog, promos, promoHidden, guestStart, guestSeen, guestNote, homeMore, shopTapsOn, org, usageOn, usageLastSend, usageDays, shopSaved };
  const valuesRef = useRef(values); valuesRef.current = values;
  const stored = (k) => (k === "reminders" ? { enabled: !!reminders.enabled, endpoint: reminders.endpoint || null, pending: cleanPending(reminders.pending), rev: reminders.rev || 0 } : values[k]);
  const snapshot = () => ({ v: RECORD_VERSION, savedAt: new Date().toISOString(), phase: "app", ...Object.fromEntries(PERSISTED.map((k) => [k, stored(k)])) });
  // A saved record always opens the app — also one saved while she was choosing a stage
  // again (stage null: the intake shows, with Settings and Delete everything one tap away).
  const applySaved = (saved, { skip = [] } = {}) => {
    for (const k of PERSISTED) if (!skip.includes(k) && k in saved && saved[k] !== undefined) setters[k](saved[k]);
    setPhase("app"); setAppTab("home"); setPregTab("home");
  };
  // A record that exists but can't be read (phone only) keeps hydrated false, so nothing
  // is saved over it; RecordUnavailableScreen offers Try again.
  const hydrate = () => storage.load().then(
    async (saved) => {
      let lock = null; // this device's app lock, read only after the record (and only when there is one)
      try {
        if (saved && saved.v === RECORD_VERSION && saved.phase === "app") {
          // A record with no `pots` at all was last saved by a build from before POTS (a tab left
          // open across the deploy): this build always writes it. The web keeps a second copy of
          // the POTS log that such a build never touches (lib/storage.js POTS_KEY); it is taken
          // back here, and the autosave that follows writes it into the record again.
          if (!("pots" in saved)) { const copy = await storage.loadPotsCopy(); if (copy && typeof copy === "object") saved = { ...saved, pots: copy }; }
          applySaved(saved); potsBase.current = saved.pots === undefined ? null : cleanPots(saved.pots);
          // A stand test left "running" with no activity for 30 minutes was interrupted (the app
          // closed mid-test): it keeps every reading it saved and is offered as Keep it / Discard.
          // Only here, at launch: a cross-tab adopt never marks another window's live test.
          setPots((p) => markStaleRunning(p, Date.now()));
          try { lock = cleanLock(await storage.loadLock()); } catch { lock = { unreadable: true }; }
        }
      }
      // One batch: the first render after hydration is already locked, so the record never paints behind the lock.
      finally { setLockCfg(lock); setLocked(!!lock); setRecordUnavailable(false); setHydrated(true); }
    },
    (e) => { setRecordLocked(!!e?.locked); setRecordUnavailable(true); },
  );
  /* At every start, before and whether or not the record loads: (phone) delete a backup copy
     an interrupted share left in the cache — no share can be under way in a freshly started
     app — and drop a week-only hold whose week is over. */
  /* ---------- the app lock's API (L10): every write goes to the device-only slot, then this tab's state, then the
     other tabs ("lock" message → reloadLock). verifyPin is the one PIN check: the lock screen and every current-PIN
     field in Settings share it, and so the same persisted back-off (lib/lock.js afterFail). ---------- */
  const latestLock = async () => cleanLock(await storage.loadLock());
  const writeLock = async (next) => { await storage.saveLock(next); setLockCfg(next); tellLock(); };
  const verifyPin = async (pin) => {
    if (wipingRef.current) return { ok: false };
    let cur;
    try { cur = await latestLock(); } catch { return { ok: false, error: "read" }; }
    if (!cur) { setLockCfg(null); setLocked(false); return { ok: true }; } // another tab turned the lock off
    const now = Date.now();
    if (cur.waitUntil > now) return { ok: false, fails: cur.fails, waitUntil: cur.waitUntil };
    const ok = await checkPin(pin, cur.pin);
    const next = ok ? afterSuccess(cur) : afterFail(cur, now);
    if (next !== cur) { try { await storage.saveLock(next); } catch { /* the back-off still applies in this tab */ } tellLock(); }
    setLockCfg(next);
    return { ok, fails: next.fails, waitUntil: next.waitUntil };
  };
  const onLockPin = async (pin) => { const r = await verifyPin(pin); if (r.ok) unlock(); return r; };
  const setPin = async (pin) => { await writeLock(newLock(await hashPin(pin), { after: 0 })); ping(LOCK_COPY.toastOn); };
  const changePin = async (pin) => { const cur = (await latestLock()) || lockRef.current.cfg; await writeLock({ ...cur, pin: await hashPin(pin), fails: 0, waitUntil: 0 }); ping(LOCK_COPY.toastChanged); };
  const turnOffLock = async () => { const had = !!lockRef.current.cfg?.cred; await storage.clearLock(); setLockCfg(null); tellLock(); ping(LOCK_COPY.toastOff + (had ? LOCK_COPY.toastOffCred : "")); };
  const setLockAfter = async (sec) => { const cur = (await latestLock()) || lockRef.current.cfg; if (cur) await writeLock({ ...cur, after: sec }); };
  // The passkey is made inside her tap: createPasskey asks the authenticator before its first await.
  const passkeyOn = async () => {
    holdLock();
    const { id } = await createPasskey();
    const cur = (await latestLock()) || lockRef.current.cfg;
    try { await writeLock({ ...cur, cred: { id } }); } catch (e) { const err = e instanceof Error ? e : new Error("save"); err.code = "save"; throw err; }
    ping(LOCK_COPY.toastBioOn);
  };
  const passkeyOff = async () => { const cur = (await latestLock()) || lockRef.current.cfg; await writeLock({ ...cur, cred: null }); ping(LOCK_COPY.toastBioOff); };
  const unlockWithPasskey = async () => {
    const cfg = lockRef.current.cfg;
    if (!cfg?.cred) return { ok: false, error: "none" };
    holdLock(); passkeyAbort.current?.abort();
    const ac = new AbortController(); passkeyAbort.current = ac;
    try { const ok = await verifyPasskey(cfg.cred.id, { signal: ac.signal }); if (ok) unlock(); return { ok, error: ok ? null : "failed" }; }
    catch (e) { return { ok: false, error: e?.code || "failed" }; }
  };
  const retryLockRead = async () => { try { const c = cleanLock(await storage.loadLock()); setLockCfg(c); if (!c) setLocked(false); } catch { setLockCfg({ unreadable: true }); } };
  // Whether this device can offer a passkey: probed only while a lock exists (never in a harness run, which sets none).
  const hasLock = !!lockCfg && !lockCfg.unreadable;
  useEffect(() => { if (!hasLock) return; let on = true; passkeyAvailable({ native: isNative() }).then((ok) => { if (on) setPasskeyOk(ok); }); return () => { on = false; }; }, [hasLock]);
  // Phone: a lock file left by a failed lock-file delete after a record delete must not lock a new record.
  const clearStaleLock = () => { if (isNative()) storage.loadLock().then((v) => { if (v != null) storage.clearLock(); }, () => storage.clearLock()); };
  useEffect(() => {
    hydrate(); storage.probe().then(setStorageDriver);
    if (isNative()) sweepBackupCache().catch(() => { /* best effort */ });
    storage.dropStaleHold(weekKey()).then(() => storage.getHold()).then(setHoldWeek, () => {});
  }, []); // eslint-disable-line
  useEffect(() => {
    if (!hydrated || phase !== "app" || wipingRef.current) return;
    const snap = snapshot();
    // What this tab just took over from another tab is already stored: don't write it back.
    const adopted = !!skipSig.current && recordSig(snap) === skipSig.current;
    skipSig.current = null;
    if (adopted) return;
    const run = async () => {
      saveSince.current = 0;
      if (wipingRef.current) return;
      let out = snap;
      if (!isNative()) { // a browser can have several tabs: a newer sharing state stored by another one wins
        const latest = await storage.load().catch(() => null);
        if (wipingRef.current) return;
        out = mergePulse(snap, latest);
        if (out !== snap) adoptPulse(out);
        const rem = mergeReminders(out.reminders, latest?.reminders);
        if (rem !== out.reminders) { out = { ...out, reminders: rem }; adoptReminders(rem); }
        // The install tip: a stronger stored hint (another tab hid it, or Cyra was installed) wins, so a stale tab can't bring it back.
        const ih = mergeInstallHint(out.installHint, latest?.installHint);
        if (ih !== out.installHint) { out = { ...out, installHint: ih }; setInstallHint(ih); }
        // POTS: another tab's newer epoch (an erase or a restore there) wins wholesale; within
        // one epoch both tabs' entries are kept and a removal or a cleared value stays removed
        // (a 3-way merge against what this tab last saved or adopted, lib/pots.js mergePots).
        // A POTS tap made here while storage.load() was pending is already in state but not in
        // this snapshot: rebase it onto the merge (3-way, this snapshot as the base) instead of
        // overwriting it; the autosave that tap scheduled then saves it.
        // The account (calm R9): another tab's newer sign-in, sign-out or back-up wins (higher rev), so a stale tab can't undo it.
        const ca = mergeCloudAccount(out.cloudAccount, latest?.cloudAccount);
        if (ca.rev !== cleanCloudAccount(out.cloudAccount).rev) { out = { ...out, cloudAccount: ca }; setCloudAccount(ca); }
        // Sign-in (Task 1): a session another tab made is kept, so a tab opened before it can't sign her out by saving.
        const si = cleanSignin(latest?.signin);
        if (!out.signin && si && !signedOutHere.current) { out = { ...out, signin: si }; setSignin(si); }
        // Usage counts (2026-12-17): a later send day another tab stored wins, so a stale tab can't make a second send possible.
        if (typeof latest?.usageLastSend === "string" && (!out.usageLastSend || latest.usageLastSend > out.usageLastSend)) { const ud = usageAfterSend(out.usageDays, latest.usageLastSend); out = { ...out, usageLastSend: latest.usageLastSend, usageDays: ud }; setUsageLastSend(latest.usageLastSend); setUsageDays(ud); }
        // Her usage-counts switch: a stored "off" (another tab turned it off) wins, unless she has just turned it on here.
        if (latest?.v === RECORD_VERSION && latest.usageOn !== true && out.usageOn && !usageTurnedOn.current) { usageOnRef.current = false; setUsageOn(false); setUsageDays(null); }
        const pm = mergePots(latest && latest.v === RECORD_VERSION ? latest.pots : undefined, out.pots, potsBase.current);
        if (!samePots(pm, out.pots)) { const mine = out.pots; out = { ...out, pots: pm }; setPots((cur) => (cur === mine ? pm : mergePots(pm, cur, mine))); }
      }
      out = usageKept(out, usageOnRef.current); // turned off since this snapshot was taken
      const p = storage.save(out).then(() => {
        if (out.usageOn) usageTurnedOn.current = false;
        potsBase.current = out.pots;
        setStorageDriver(storage.driver());
        // Other open tabs of this browser take the saved record over, so none of them
        // writes its older copy back over this one (adoptRecord).
        const sig = isNative() ? null : recordSig(out);
        if (sig && sig !== lastSig.current) { lastSig.current = sig; try { channel.current?.postMessage({ type: "record" }); } catch { /* single tab */ } }
        cloudAfterSave(out);
      }, () => { setStorageDriver(storage.driver()); ping("Couldn't save to this device — storage may be full or blocked"); });
      lastSave.current = p;
      return p;
    };
    pendingSave.current = run;
    if (!saveSince.current) saveSince.current = Date.now();
    saveTimer.current = setTimeout(() => { pendingSave.current = null; run(); }, saveDelay(saveSince.current, Date.now()));
    return () => cancelSave();
  }, [hydrated, phase, ...PERSISTED.map((k) => values[k])]); // eslint-disable-line
  /* Another tab of this browser saved the record: take its health record and settings over
     (never the per-device consents or reminder addresses, which have their own merge). The
     check-in form is reloaded when that changed today's entry. */
  const adoptRecord = async () => {
    if (!hydrated || phase !== "app" || wipingRef.current || isNative()) return;
    const saved = await storage.load().catch(() => null);
    if (!saved || saved.v !== RECORD_VERSION || saved.phase !== "app" || wipingRef.current) return;
    const cur = valuesRef.current, sig = recordSig(saved);
    if (sig === recordSig(cur)) return;
    lastSig.current = sig; skipSig.current = sig;
    for (const k of RECORD) {
      if (!(k in saved) || saved[k] === undefined) continue;
      if (k !== "pots") { setters[k](saved[k]); continue; }
      // POTS is merged, not replaced, so this tab's own unsaved taps survive; when the merge
      // changes nothing the stored copy is taken as it is (no save goes back and forth). The
      // stored copy becomes the merge base, so what this tab changed still counts as its change.
      const m = mergePots(saved.pots, cur.pots, potsBase.current);
      const took = cleanPots(samePots(m, saved.pots) ? saved.pots : m);
      setPots((now) => (now === cur.pots ? took : mergePots(took, now, cur.pots))); // keeps a tap made since `cur` was read
      potsBase.current = cleanPots(saved.pots);
    }
    const today = (v) => JSON.stringify([v.stage, v.stage === "preg" ? v.pregLog?.[todayIso] ?? null : (v.days || []).find((d) => d.date === todayIso) ?? null, v.kickTally ?? null]);
    if (today(saved) !== today(cur)) setFormRev((n) => n + 1);
  };
  const adoptRecordRef = useRef(adoptRecord); adoptRecordRef.current = adoptRecord;

  /* Weekly counts: send a due queue — at most one tally a day from this browser (or this
     phone app install), never on the day of the check-in. Inside a Web Lock shared by every
     tab of this browser, the stored record is read again, and "sent" (with today as the
     send day, plus the week-only hold) is written BEFORE the request, so neither a reload
     nor a second tab can send it again. Nothing is sent if, at that moment, the stored
     switch says sharing is off or Delete everything has started. A queue whose stage isn't
     the record's stage is dropped. A browser without Web Locks sends nothing (there would be
     no way to keep it to one a day across tabs); the phone app has a single web view. */
  const flushPulse = async () => {
    if (!API_BASE || !FEATURES.counts) return; // a build without counts never sends a tally, even one an earlier build queued
    const locks = typeof navigator !== "undefined" ? navigator.locks : null;
    if (!locks?.request && !isNative()) return;
    const run = async () => {
      if (wipingRef.current || !researchRef.current) return;
      const cur = await storage.load().catch(() => null);
      const today = localDay();
      if (!cur || cur.v !== RECORD_VERSION || !cur.research || !queueDue(cur.pulseQueue) || cur.pulseLastSend === today) return;
      const hold0 = await storage.getHold();
      // Resolves false (and the tally is not sent) when sharing is off or a delete has started.
      const commit = async ({ queue, sent }) => {
        if (wipingRef.current) return false;
        const latest = (await storage.load().catch(() => null)) || cur;
        if (wipingRef.current) return false;
        const on = !!latest.research && researchRef.current; // a stored "off" always wins
        const newer = latest.pulseQueue?.day === today ? pruneQueue(latest.pulseQueue, sent) : null; // a check-in saved meanwhile
        const p = { research: on, pulseQueue: on ? mergeQueues(queue, newer) : null, pulseSent: sent, pulseLastSend: today, pulseRev: nextRev(latest.pulseRev || 0) };
        if (queue && hold0 !== weekKey()) { await storage.clearHold(); setHoldWeek(hold0); } // refused: nothing was counted
        else if (!queue && sent?.week === weekKey() && sent.keys?.length) { await storage.setHold(sent.week); setHoldWeek(sent.week); } // survives Delete everything / Start over
        await storage.save(usageKept({ ...latest, ...p, savedAt: new Date().toISOString() }, usageOnRef.current));
        if (wipingRef.current) return false;
        adoptPulse(p); tellPulse(p);
        return on;
      };
      // A queue left over from another stage: dropped, never sent.
      if (cur.pulseQueue.stage !== cur.stage) return commit({ queue: null, sent: cur.pulseSent ?? null });
      // This device already sent counts this week from an earlier record (deleted since): send none.
      if (hold0 === weekKey() && cur.pulseSent?.week !== weekKey()) return commit({ queue: null, sent: cur.pulseSent ?? null });
      await flushQueue(cur.pulseQueue, cur.pulseSent ?? null, { commit });
    };
    try { if (locks?.request) await locks.request("cyra-pulse-flush", run); else await run(); } catch { /* tried again on a later launch */ }
  };
  /* Anonymous usage counts (2026-12-17, lib/usage.js): at most one message a local day from this browser (or this phone
     app install), never on the day the places were opened. Inside a Web Lock shared by every tab of this browser the
     stored record is read again and the send day is written BEFORE the request, so neither a reload nor a second tab can
     send it twice. Nothing is sent if, at that moment, the stored switch is off or Delete everything has started. A
     browser without Web Locks sends nothing; the phone app has a single web view. Called once per launch and whenever the
     app becomes visible again. */
  const usageBodyNow = (areas) => usageBody({ platform: isNative() ? platform() : "web", plan: usagePlan(planKeyRef.current), areas });
  const flushUsage = async () => {
    if (!API_BASE || !FEATURES.usage) return;
    const locks = typeof navigator !== "undefined" ? navigator.locks : null;
    if (!locks?.request && !isNative()) return;
    const run = async () => {
      if (wipingRef.current || !usageOnRef.current) return;
      const today = localDay();
      let body = null;
      const stored = await storage.update((cur) => { // one step: her "off" can't land between this read and this write
        if (wipingRef.current || !usageOnRef.current || cur?.v !== RECORD_VERSION || cur.phase !== "app") return null;
        const claim = usageClaim(cur, today);
        body = claim && usageBodyNow(claim.areas);
        return body ? { ...claim.rec, savedAt: new Date().toISOString() } : null;
      });
      if (!stored || !body || wipingRef.current || !usageOnRef.current) return;
      setUsageLastSend(today); setUsageDays((d) => usageAfterSend(d, today));
      const now = await storage.load().catch(() => null); // the last look before sending: off here or in another tab stops it
      if (now?.usageOn !== true || wipingRef.current || !usageOnRef.current) return;
      await sendUsage(body, { base: API_BASE });
    };
    try { if (locks?.request) await locks.request("solia-usage", run); else await run(); } catch { /* tried again later */ }
  };
  // Her switch (You → Privacy & your data; turning it on first shows exactly what would be sent). Off forgets the places noted.
  // Written to this device at once, not 400 ms later by the autosave: closing the app right after must not bring it back.
  // "Nothing more will be sent" is said only once the off is stored (as setSharing does for the weekly counts).
  const setUsage = async (value) => {
    const on = value === true;
    usageOnRef.current = on; usageTurnedOn.current = on;
    setUsageOn(on); if (!on) setUsageDays(null);
    let saved = true;
    try {
      await storage.update((cur) => (wipingRef.current || usageOnRef.current !== on ? null : { ...usageSwitched(cur?.v === RECORD_VERSION ? cur : snapshot(), on), savedAt: new Date().toISOString() }));
    } catch { saved = false; }
    setStorageDriver(storage.driver());
    if (wipingRef.current || usageOnRef.current !== on) return; // deleted, or switched again meanwhile: that one speaks
    ping(on ? USAGE_COPY.onSaid : saved ? USAGE_COPY.offSaid : USAGE_COPY.offUnsaved);
  };
  /* Once per launch, after the record is loaded: send a due weekly-counts queue, collect
     Terra readings waiting on the server, and ask the server again to forget any reminder
     address it couldn't be told to forget before. */
  const launched = useRef(false);
  useEffect(() => {
    if (!hydrated || launched.current) return;
    launched.current = true;
    flushPulse();
    flushUsage();
    drainTerraNow();
    retryPushForget();
    retryTerraOff();
  }, [hydrated]); // eslint-disable-line
  useEffect(() => {
    const onOnline = () => { retryPushForget(); retryTerraOff(); };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []); // eslint-disable-line
  useEffect(() => {
    // Hidden, closed or sent to the background: a save still waiting on its 400 ms timer is written now.
    // The app lock (L10) watches the same events through lockHooks (hide is idempotent: both of a pair may fire).
    const onVisible = () => { if (document.visibilityState === "visible") { lockHooks.current.show(); syncDay(); flushUsage(); drainTerraNow(); retryPushForget(); retryTerraOff(); checkForUpdate(); } else { flushSave(); lockHooks.current.hide(); } };
    const onPageHide = () => { flushSave(); lockHooks.current.hide(); };
    const onPageShow = (e) => { syncDay(); if (e?.persisted) lockHooks.current.show(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pagehide", onPageHide);
    // Back from the background, a restored page or a focused window: the day may have changed.
    window.addEventListener("pageshow", onPageShow); window.addEventListener("focus", syncDay);
    const sub = isNative() ? CapApp.addListener("appStateChange", (st) => { if (st?.isActive) { lockHooks.current.show(); syncDay(); flushUsage(); drainTerraNow(); retryTerraOff(); } else { flushSave(); lockHooks.current.hide(); } }) : null;
    // Local midnight while the app stays open. Checked at least once a minute, because a timer
    // doesn't count the time a device spends asleep and the clock or time zone can change.
    let dayTimer = null;
    const armDay = () => { const n = new Date(), next = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 1); dayTimer = setTimeout(() => { syncDay(); armDay(); }, Math.max(1000, Math.min(next - n, 60000))); };
    armDay();
    return () => { document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("pagehide", onPageHide); window.removeEventListener("pageshow", onPageShow); window.removeEventListener("focus", syncDay); clearTimeout(dayTimer); sub?.then((h) => h.remove()).catch(() => {}); };
  }, []); // eslint-disable-line

  /* ---------- installable web app (spec A14.1, lib/pwa.js) ----------
     Web only. What this browser can offer (Chromium's captured install prompt, the iPhone/iPad
     Share steps, nothing when Cyra already runs standalone) is worked out at mount and again
     when the browser offers or completes an install. */
  useEffect(() => {
    if (isNative()) return;
    setInstallMode(currentInstallMode());
    return listenForInstall({
      onPrompt: () => setInstallMode(currentInstallMode()),
      onInstalled: () => { setInstallMode(currentInstallMode()); setInstallHint((h) => mergeInstallHint(h, "installed")); },
    });
  }, []);
  /* The offline worker is registered only while this device holds a record (never on the splash
     or during registration, so a device wiped by Delete everything stays unregistered), and only
     in a production web build (registerWorker checks). Opened standalone means installed. */
  useEffect(() => {
    if (!hydrated || phase !== "app" || wipingRef.current) return;
    registerWorker({ onUpdateReady: () => setUpdateReady(true) })
      .then((reg) => whenActive(reg))
      .then(async (ok) => { if (ok && await hasShellCache()) setOfflineReady(true); })
      .catch(() => { /* no offline copy this time; tried again at the next launch */ });
    if (!isNative() && displayStandalone()) setInstallHint((h) => mergeInstallHint(h, "installed"));
  }, [hydrated, phase]);
  // The document outside the column (color-scheme, --doc-bg) and the browser chrome (theme-color) follow the scheme and paper on screen.
  // While locked the page wears the base theme (no stage colour in the theme-color meta or the page background).
  const lockT = paletteFor(orgUi.theme, scheme);
  useLayoutEffect(() => { applyDocumentScheme(document, { scheme, paper: locked ? lockT.paper : t.paper }); }, [scheme, t.paper, locked, lockT.paper]);
  /* Calm R10: the UI language. Her saved choice (uiLocale, a device preference) when this build has that catalogue,
     else the device's best match; set before the children render, and <html lang>/dir follow it. */
  const uiLang = resolveLocale(uiLocale, typeof navigator !== "undefined" ? navigator.languages || [navigator.language] : []);
  if (getLocale() !== uiLang) setLocale(uiLang);
  useLayoutEffect(() => { applyDocumentLocale(document, uiLang); }, [uiLang]);
  useEffect(() => { if (!showSettings) setSettingsFocus(null); }, [showSettings]);

  /* Phone: a backup copy, appointment PDF (solia-health-summary-*.pdf; cyra-* and heard-health-* from builds before the renames), detailed report (solia-health-detailed-*.pdf), POTS report or POTS spreadsheet an interrupted share left in the
     app's cache (app closed or killed while the share sheet was open). Run at every launch,
     before and whether or not the record loads (no share can be under way in a freshly
     started app), and by Delete everything and Start over once they reach this device's
     clean-up. Only the app's own export names (all three prefixes) match; nothing else in the cache is touched. */
  const sweepBackupCache = async () => {
    const { files = [] } = await Filesystem.readdir({ path: "", directory: Directory.Cache });
    for (const f of files) { const n = typeof f === "string" ? f : f?.name; if (/^(cyra-(backup-.*\.cyra\.json|(report|summary|data)-\d{4}-\d{2}-\d{2}\.(pdf|csv))|(heard|solia)-health-(backup-\d{4}-\d{2}-\d{2}\.json|(report|summary|data|detailed)-\d{4}-\d{2}-\d{2}\.(pdf|csv)|calendar-\d{4}-\d{2}-\d{2}\.ics))$/.test(n || "")) await Filesystem.deleteFile({ path: n, directory: Directory.Cache }).catch(() => {}); }
  };
  const exportBackup = async (passphrase) => {
    holdLock(); // the download / share sheet hides the page for a moment: not a reason to lock
    // The backup carries the record, minus what belongs to this device only: the ZIP and the
    // age band (neither is used after registration; their screen says they "stay on this
    // device"), this browser's push addresses and this device's display preferences.
    const snap = backupCopy(snapshot());
    const env = await encryptBackup(snap, passphrase);
    // The file transport (lib/backup.js) hands the encrypted file over: a download, or the phone's share
    // sheet via the app cache (deleted as soon as Cyra hears back; sweepBackupCache catches an interrupted one).
    const handed = await backupFile.save(env, { name: backupFileName(todayIso) });
    if (handed) setLastBackupAt(todayIso);
    return handed;
  };
  // Restoring brings back the record and settings, but never the per-device consents
  // (weekly counts, Cyra's AI, and in a browser the reminders, which would register this
  // browser with Cyra's server), nor this device's appearance (DEVICE_PREFS): those stay as they are on this device. A wearable
  // connection in the backup comes back on this device unconfirmed; one this device has that the backup
  // doesn't is kept (the restore form says so).
  // Reads and checks a backup file (shared by the Settings / splash restore and the lock screen's forgotten-PIN restore).
  const readBackup = async (file, passphrase) => {
    const env = await backupFile.load(file);
    return checkSaved(await decryptBackup(env, passphrase));
  };
  const checkSaved = (state) => {
    const saved = migrate(state);
    if (!saved || saved.v !== RECORD_VERSION || !saved.stage) throw new Error("That backup is empty or from a different version");
    return saved;
  };
  const importBackup = async (file, passphrase) => applyRestore(await readBackup(file, passphrase));
  /* A checked backup record → this device (the file restore, and calm R9's restore from the account, which passes the
     signed-in `account` state: this device then keeps that instead of its own cloudAccount). */
  const applyRestore = async (saved, { account = null } = {}) => {
    setLastImport(null); // the record is being replaced: the session's import undo no longer applies
    /* Oura / Terra connections in the backup may have been ended since it was made. One whose
       Terra disconnect this device is already asking for is left out; the others come back
       unconfirmed (pending + restored): they don't count as connected until a Sync gets
       readings, and Oura is checked right away (one that no longer works is removed). */
    const fromBackup = saved.wearSources && typeof saved.wearSources === "object" ? { ...saved.wearSources } : {};
    const endingIds = cleanTerraOff(terraOff).map(offId);
    if (fromBackup.terra && endingIds.includes(offId(fromBackup.terra))) delete fromBackup.terra;
    for (const id of ["oura", "terra"]) {
      const st = fromBackup[id];
      if (st && typeof st === "object" && !st.demo && JSON.stringify(st) !== JSON.stringify(wearSources[id])) fromBackup[id] = { ...st, pending: true, restored: true };
    }
    const wear = { ...wearSources, ...fromBackup };
    /* POTS is restored literally (owner decision D4): a backup without a POTS log clears it here.
       It starts a new epoch, so another open tab takes the restored log over whole instead of
       merging its own older entries back in. A log from a newer build stays untouched. */
    const restoredPots = newEpoch(saved.pots ?? freshEmpty(), Date.now());
    /* Cycles she left out of predictions are restored literally too (L5): a backup without cycleFlags clears them here, so
       "It replaces your record here." stays true. */
    const restoredFlags = cleanCycleFlags(saved.cycleFlags);
    // Her symptom list is restored literally as well (L6): a backup without symPrefs brings back Cyra's order.
    const restoredPrefs = cleanSymPrefs(saved.symPrefs);
    // Fertility signs' switch and unit are restored literally too (L7): a backup without them resets the switch to the stage default and keeps this device's unit.
    const restoredFert = restoredFertPrefs(saved.fertSigns, fertSigns);
    // Condition modules are restored literally too (calm R1): a backup without them turns every module (but POTS, restored above) off.
    const restoredModules = cleanModules(saved.modules);
    // Home's Quick log tiles are restored literally (calm R3): a backup without them brings back Cyra's default tiles.
    const restoredTiles = cleanHomeTiles(saved.homeTiles);
    // The fast log's second half is restored literally (calm R4): a backup without it clears it here.
    const restoredBody = { bodyLog: cleanBodyLog(saved.bodyLog), labs: cleanLabs(saved.labs), bodyPrefs: cleanBodyPrefs(saved.bodyPrefs) };
    // The Mind tab is restored literally too (calm R5): a backup without it clears it here.
    Object.assign(restoredBody, { moodLog: cleanMoodLog(saved.moodLog), practiceLog: cleanPracticeLog(saved.practiceLog), practiceFavs: cleanPracticeFavs(saved.practiceFavs), shopSaved: cleanShopSaved(saved.shopSaved), pregEnd: cleanPregEnd(saved.pregEnd) });
    // So is the weekly review's experiment (calm R6).
    restoredBody.experiments = cleanExperiments(saved.experiments);
    // And her questions for the visit report: a backup without them clears them here.
    restoredBody.visitQuestions = cleanQuestions(saved.visitQuestions);
    // Passive tracking S1: her skipped nights and confirmations come back literally too (a backup without them clears them); trackStats stays this device's (DEVICE_ONLY).
    restoredBody.nightSkips = cleanNightSkips(saved.nightSkips); restoredBody.confirmations = cleanConfirmations(saved.confirmations);
    restoredBody.partnerShare = cleanPartnerShare(saved.partnerShare);
    // The guest window (lib/guest.js): the earlier of the backup's start and this device's, so a restore never restarts or extends it; none once she has signed in here.
    restoredBody.guestStart = restoredGuestStart(saved.guestStart, guestStart, !!signin);
    restoredBody.glucoseLog = cleanGlucoseLog(saved.glucoseLog); // Task B: glucose summaries, restored literally // Task A: her partner-share ticks, restored literally
    applySaved({ ...saved, pots: restoredPots, wearSources: wear, cycleFlags: restoredFlags, symPrefs: restoredPrefs, fertSigns: restoredFert, modules: restoredModules, homeTiles: restoredTiles, ...restoredBody }, { skip: [...DEVICE_ONLY, ...DEVICE_PREFS, "reminders"] }); setShowSettings(false); setFormRev((n) => n + 1);
    potsBase.current = restoredPots; setPotsHomeLast(null);
    const restoreRem = isNative() ? !!saved.reminders?.enabled : !!reminders.enabled; // phone: scheduled on the phone, no server
    const rem = { enabled: restoreRem, endpoint: reminders.endpoint || null, pending: cleanPending(reminders.pending), rev: reminders.rev || 0 };
    setRem((x) => ({ ...x, enabled: restoreRem })); // this browser's own push addresses stay as they are
    const keep = { research, pulseQueue, pulseSent, pulseLastSend, pulseRev, askAI, terraOff: cleanTerraOff(terraOff), lastBackupAt, installHint, appearance, uiLocale, uiStyle, exportLog, homeStepSkip, practiceHaptics, aiPrefs, aiChat, aiWeekly, cloudAccount: account || cloudAccount, signin, devicesHint, practiceVoice, shopTapsOff, askCardOff, shopHint, guide, proChip, shopCatalog, promos, promoHidden, guestSeen, guestNote, homeMore, shopTapsOn, org, usageOn, usageLastSend, usageDays };
    if (account) setCloudAccount(account);
    await storage.save(usageKept({ ...Object.fromEntries(PERSISTED.filter((k) => k in saved).map((k) => [k, saved[k]])), pots: restoredPots, wearSources: wear, cycleFlags: restoredFlags, symPrefs: restoredPrefs, fertSigns: restoredFert, modules: restoredModules, homeTiles: restoredTiles, ...restoredBody, ...keep, reminders: rem, v: RECORD_VERSION, savedAt: new Date().toISOString(), phase: "app" }, usageOnRef.current));
    applyReminders(restoreRem, saved.cadence || cadence, saved.quietHours || quietHours, { prompt: isNative() });
    // The reminders clause only where Settings has a reminders row (a web build without webReminders has none).
    const msg = !isNative() && remindersInBuild(false) && saved.reminders?.enabled && !reminders.enabled ? `${account ? ACCOUNT_COPY.toastRestored : "Backup restored"}. Reminders stay off in this browser — turn them on in Settings if you want them here.` : account ? ACCOUNT_COPY.toastRestored : "Backup restored";
    ping(msg);
    if (FEATURES.wearables && wear.oura?.restored && API_BASE && !DEMO_WEARABLES) checkRestoredOura(wear.oura);
    return msg;
  };
  /* Forgotten PIN (L10, D4, no back door): "Open my backup" decrypts and checks the file into memory only; "Yes,
     restore my backup" then runs the full Delete everything wipe and writes the backup into the fresh store before
     the reload (wipe's `then`). The record is never merged into the device's current state: a backup missing keys
     would otherwise leave her current days, journal and wearable tokens in place behind a cleared lock. */
  const openForgotBackup = async (file, passphrase) => { forgotBackup.current = await readBackup(file, passphrase); };
  /* ---------- the optional account (calm R9, lib/account.js) ----------
     Every request here is one she asked for (create, sign in, Back up now, a choice, sign out, delete) or the automatic
     back-up while she is signed in: CLOUD_DEBOUNCE_MS after a saved change to what a backup holds (never for a change only
     to device-only keys), and once at launch (which is also how a newer backup from another device is noticed: the
     server answers 409 and the Account card offers "Use the backup" / "Keep this device's log"). What goes up is the
     same backupCopy(snapshot()) a backup file holds, encrypted on this device with the account's key (encryptWithKey). */
  const cloudRef = useRef({}); cloudRef.current = { state: cloudAccount, sync: cloudSync, snap: snapshot };
  const cloudTimer = useRef(null), cloudBusy = useRef(false), cloudAgain = useRef(false), cloudSig = useRef(null);
  const cloudRestored = useRef(false); // just restored from the account: the next save records what it holds instead of uploading it again
  const backupSig = (rec) => { const c = backupCopy({ ...rec }); delete c.savedAt; return JSON.stringify(c); };
  const signedAcct = (st) => cleanCloudAccount(st).acct;
  /* After each save of the record (the autosave): schedule a back-up when what a backup holds changed since the last one. */
  const cloudAfterSave = (rec) => {
    if (!ACCOUNTS.available() || !signedAcct(rec.cloudAccount) || wipingRef.current) return;
    const sig = backupSig(rec);
    if (cloudRestored.current) {
      cloudRestored.current = false; cloudSig.current = sig;
      setCloudAccount((c) => { const cur = cleanCloudAccount(c); return cur.acct ? nextCloudAccount(cur, { ...cur.acct, sum: contentSum(sig) }) : cur; });
      return;
    }
    if (sig === cloudSig.current) return;
    clearTimeout(cloudTimer.current);
    cloudTimer.current = setTimeout(() => backupToCloud({ quiet: true }), CLOUD_DEBOUNCE_MS);
  };
  /* The latest account state: this tab's, or (web) a newer one another tab stored. */
  const latestCloud = async () => {
    let st = cleanCloudAccount(cloudRef.current.state);
    if (!isNative()) { const stored = await storage.load().catch(() => null); const m = mergeCloudAccount(st, stored?.cloudAccount); if (m.rev !== st.rev) { st = m; setCloudAccount(m); } }
    return st;
  };
  const noteBackedUp = (acct, version, sig) => setCloudAccount((c) => { const cur = cleanCloudAccount(c); return cur.acct && cur.acct.lookup === acct.lookup ? nextCloudAccount(cur, { ...cur.acct, version, at: new Date().toISOString(), sum: contentSum(sig) }) : cur; });
  /** One back-up of this device's record. base: the server version it replaces (default: the one this device last had). */
  const backupToCloud = async ({ base = null, quiet = false } = {}) => {
    clearTimeout(cloudTimer.current);
    if (wipingRef.current || !ACCOUNTS.available()) return false;
    if (cloudBusy.current) { cloudAgain.current = true; return false; }
    cloudBusy.current = true;
    let ok = false;
    try {
      const acct = signedAcct(await latestCloud());
      if (!acct || (quiet && cloudRef.current.sync.conflict)) return false;
      setCloudSync((x) => ({ ...x, state: "busy" }));
      const snap = backupCopy(cloudRef.current.snap());
      const sig = backupSig(snap);
      const env = await encryptWithKey(snap, acct);
      const r = await ACCOUNTS.save(env, acct, base ?? acct.version ?? "any");
      cloudSig.current = sig;
      noteBackedUp(acct, r.version, sig);
      setCloudSync({ state: "idle", conflict: null, error: null });
      if (!quiet) ping(ACCOUNT_COPY.toastBacked);
      ok = true;
    } catch (e) {
      if (e.code === "CONFLICT") setCloudSync({ state: "idle", conflict: { version: e.version, updatedAt: e.updatedAt }, error: null });
      else if (e.code === "GONE") setCloudSync((x) => ({ ...x, state: "gone", error: e.message }));
      else setCloudSync((x) => ({ ...x, state: e.code === "OFFLINE" ? "offline" : "failed", error: e.code === "OFFLINE" ? null : e.message || null }));
      if (!quiet && e.code !== "CONFLICT") ping(e.message || ACCOUNT_COPY.failed);
    } finally {
      cloudBusy.current = false;
      if (cloudAgain.current) { cloudAgain.current = false; clearTimeout(cloudTimer.current); cloudTimer.current = setTimeout(() => backupToCloud({ quiet: true }), CLOUD_DEBOUNCE_MS); }
    }
    return ok;
  };
  const hasLocalLog = () => phase === "app" && !!stage && (days.length > 0 || Object.keys(pregLog || {}).length > 0 || (Array.isArray(journal) && journal.length > 0));
  const createAccount = async (email, pass) => {
    const cred = await credentialsFor(email, pass);
    const k = await backupKey(pass);
    const snap = backupCopy(snapshot());
    let r;
    try { r = await ACCOUNTS.save(await encryptWithKey(snap, k), cred, "new"); }
    catch (e) { if (e.code === "CONFLICT") throw new Error(ACCOUNT_COPY.exists); throw e; }
    const now = new Date().toISOString();
    cloudSig.current = backupSig(snap);
    setCloudAccount((c) => nextCloudAccount(c, { email: normEmail(email), ...cred, salt: k.salt, key: k.key, version: r.version, at: now, since: now, sum: contentSum(cloudSig.current) }));
    setCloudSync({ state: "idle", conflict: null, error: null });
    setAcctSheet(null);
    ping(ACCOUNT_COPY.toastCreated);
  };
  /* Sign in: fetch the account's backup and open it here with her passphrase. A device that already has a log asks
     which one to keep (the sheet shows the choice); otherwise the backup is restored straight away. */
  const signIn = async (email, pass) => {
    const cred = await credentialsFor(email, pass);
    const got = await ACCOUNTS.load(cred);
    const { state, salt, key } = await openBackup(got.envelope, pass);
    const saved = checkSaved(state);
    const now = new Date().toISOString();
    const acct = { email: normEmail(email), ...cred, salt, key, version: got.version, at: now, since: now };
    if (hasLocalLog()) { setAcctChoice({ saved, acct }); return { choice: true }; }
    await adoptAccountBackup(saved, acct);
    return null;
  };
  const adoptAccountBackup = async (saved, acct) => {
    const account = nextCloudAccount(cloudRef.current.state, acct);
    cloudSig.current = null; cloudRestored.current = true;
    setAcctChoice(null); setAcctSheet(null);
    setCloudSync({ state: "idle", conflict: null, error: null });
    const fromSplash = phase === "splash";
    await applyRestore(saved, { account });
    if (fromSplash) clearStaleLock(); // as the splash's file restore does
  };
  const keepDeviceLog = async (acct) => {
    setCloudAccount((c) => nextCloudAccount(c, acct));
    cloudRef.current.state = nextCloudAccount(cloudRef.current.state, acct);
    setAcctChoice(null); setAcctSheet(null);
    await backupToCloud({ base: "any" });
    ping(ACCOUNT_COPY.toastSignedIn);
  };
  /* "The backup is newer": use it (fetch, open with the key this device keeps, restore) or keep this device's log. */
  const resolveUseBackup = async () => {
    const acct = signedAcct(await latestCloud());
    if (!acct) return;
    try {
      const got = await ACCOUNTS.load(acct);
      const saved = checkSaved(await decryptWithKey(got.envelope, acct));
      await adoptAccountBackup(saved, { ...acct, version: got.version, at: new Date().toISOString() });
    } catch (e) { ping(e.message || ACCOUNT_COPY.failed); throw e; }
  };
  const resolveKeepDevice = () => backupToCloud({ base: "any" });
  const signOut = async () => {
    clearTimeout(cloudTimer.current); cloudSig.current = null;
    setCloudAccount((c) => nextCloudAccount(c, null));
    setCloudSync({ state: "idle", conflict: null, error: null });
    ping(ACCOUNT_COPY.toastSignedOut);
  };
  const deleteAccount = async () => {
    const acct = signedAcct(await latestCloud());
    if (!acct) return;
    try { await ACCOUNTS.remove(acct); }
    catch (e) { if (e.code !== "GONE") { ping(e.message); throw e; } } // already gone: the account is deleted either way
    clearTimeout(cloudTimer.current); cloudSig.current = null;
    setCloudAccount((c) => nextCloudAccount(c, null));
    setCloudSync({ state: "idle", conflict: null, error: null });
    ping(ACCOUNT_COPY.toastDeleted);
  };
  // Signed in: one back-up at launch (it also notices a newer backup), and again when a connection comes back.
  useEffect(() => {
    const acct = signedAcct(cloudAccount);
    if (!hydrated || phase !== "app" || !ACCOUNTS.available() || !acct || cloudRestored.current) return;
    const sig = backupSig(snapshot());
    if (acct.sum && acct.sum === contentSum(sig) && acct.version) {
      // Nothing new here since the last back-up: only ask whether the account's backup changed elsewhere.
      cloudSig.current = sig;
      ACCOUNTS.meta(acct).then((m) => { if (m.version !== acct.version) setCloudSync({ state: "idle", conflict: { version: m.version, updatedAt: m.updatedAt }, error: null }); },
        (e) => setCloudSync((x) => (e.code === "NO_ACCOUNT" ? { ...x, state: "gone", error: ACCOUNT_ERRORS.GONE } : { ...x, state: e.code === "OFFLINE" ? "offline" : "failed", error: e.code === "OFFLINE" ? null : e.message || null })));
    } else backupToCloud({ quiet: true });
  }, [hydrated, phase]); // eslint-disable-line
  useEffect(() => {
    if (!ACCOUNTS.available()) return undefined;
    const back = () => { if (signedAcct(cloudRef.current.state) && cloudRef.current.sync.state === "offline") backupToCloud({ quiet: true }); };
    window.addEventListener("online", back);
    return () => window.removeEventListener("online", back);
  }, []); // eslint-disable-line

  const onForgotRestore = (opts = {}) => {
    const saved = forgotBackup.current;
    return wipe(wearSources, { ...opts, pushKnown: knownPush(),
      hash: !isNative() && remindersInBuild(false) && saved?.reminders?.enabled ? "#restored=rem" : "#restored",
      then: async () => {
        const rec = forgotPinRecord(saved, { persisted: PERSISTED, deviceOnly: DEVICE_ONLY, devicePrefs: DEVICE_PREFS, notInBackup: NOT_IN_BACKUP, native: isNative(), now: new Date() });
        rec.pots = newEpoch(saved.pots ?? freshEmpty(), Date.now());
        await storage.save(rec);
        forgotBackup.current = null;
      } });
  };
  const checkRestoredOura = async (st) => {
    setWearBusy("oura");
    try {
      const { rows, state } = await syncSource("oura", st);
      if (wipingRef.current) return;
      setWearSources((s) => (s.oura?.restored ? { ...s, oura: state } : s));
      if (rows.length) setWearData((d) => mergeRows(d, rows));
    } catch (e) {
      if (e?.code === "OURA_EXPIRED" && !wipingRef.current) { setWearSources(({ oura: _gone, ...rest }) => rest); ping(restoredOuraGone); }
      // anything else: it stays unconfirmed, and Sync checks it again
    } finally { setWearBusy(null); }
  };

  /* ---------- Delete everything / Start over ----------
     Delete everything — first, Cyra's server: (d) Oura, if connected (builds with wearables): the
     token is revoked; (a) web reminders: the server forgets every push address this browser holds
     or held (in every build, since the server may still hold one); (c) Terra, if connected (and every
     earlier Terra disconnect not yet confirmed; builds with wearables), last
     because it empties the server's mailbox: readings waiting there are collected into the
     record first, then the server ends the connection and drops the mailbox. If any of these can't be confirmed (offline, server down, Terra/Oura
     didn't confirm, or this device holds nothing that could end it), the record on this
     device is not deleted: the error names what failed (and why) and what did end — a
     connection the server already ended is removed from this device, and if reminders were
     forgotten on the server they are turned off here too — and Settings offers Try again or
     "Delete on this device anyway", which says what stays connected and where to remove it.
     Then this device, best effort and in order: (a) reminders: phone — every pending
     notification; web — the browser's push subscription; (b) web: every service worker, then
     the offline copy of Cyra's own files (every cyra-shell-* cache; lib/pwa.js);
     (e) phone: any backup file left in the cache; then the record is deleted and checked
     gone; (f) other open tabs are told to stop saving (and to carry on if the delete stops),
     and to reload once the record is gone. If deleting the record itself fails, what
     already happened is applied here too (reminders off, ended connections removed) and the
     message says so. The week-only hold (lib/storage.js) stays when this device sent counts
     this week, and a stale one is removed.
     Start over (phone, record unreadable) does all of this except (c) and (d): the keys are
     in the unreadable record, and its screen tells her to remove access in the wearable
     account. It always leaves this week's hold, since the unreadable record may say counts
     already went this week. */
  const channel = useRef(null);
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = (channel.current = new BroadcastChannel("cyra"));
    ch.onmessage = (e) => {
      if (e.data?.type === "pulse") { if ((e.data.pulseRev || 0) > pulseRevRef.current) adoptPulse(e.data); return; }
      if (e.data?.type === "reminders") { adoptReminders(e.data); return; }
      if (e.data?.type === "record") { adoptRecordRef.current(); return; }
      if (e.data?.type === "lock") { reloadLockRef.current(); return; }
      if (e.data?.type !== "wipe") return;
      if (e.data.phase === "cancel") { wipingRef.current = false; return; }
      wipingRef.current = true; cancelSave();
      if (e.data.phase === "done") window.location.replace(window.location.pathname);
    };
    return () => { ch.close(); channel.current = null; };
  }, []); // eslint-disable-line
  const tellOtherTabs = (phase) => { try { channel.current?.postMessage({ type: "wipe", phase }); } catch { /* single tab */ } };
  const cleanUpHere = async () => {
    const step = async (fn) => { try { await fn(); } catch { /* best effort: the next step still runs */ } };
    await step(() => syncReminders({ cadence: "me", nudge: "never" }, { server: false, all: true }));
    if (!isNative() && "serviceWorker" in navigator) await step(async () => { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); });
    if (!isNative()) await step(clearShellCaches); // the offline copy of Cyra's own files (spec A14.1); the splash never registers again
    if (isNative()) await step(sweepBackupCache);
  };
  // then / hash (L10): a forgotten-PIN restore writes the backup into the emptied store before the reload and lands on
  // #restored (or #restore when that write failed, so the splash opens its restore form).
  const wipe = async (sources = {}, { force = false, pushKnown = [], holdWeek: startOver = false, then = null, hash = "" } = {}) => {
    wipingRef.current = true; cancelSave();
    tellOtherTabs("start");
    const failed = [], ended = []; // failed: [{ name, kind: network | refused | nokey }]
    let pushLeft = null, pushForgot = false, terraLiveEnded = false;
    const terraOffDone = [];
    const dropEnded = () => {
      if (ended.includes("account")) { signedOutHere.current = true; setSignin(null); }
      const gone = [...ended.filter((k) => k !== "reminders"), ...(terraLiveEnded ? ["terra"] : [])];
      if (gone.length) setWearSources((s) => Object.fromEntries(Object.entries(s).filter(([k]) => !gone.includes(k))));
      if (terraOffDone.length) setTerraOff((p) => cleanTerraOff(p).filter((x) => !terraOffDone.includes(offId(x))));
    };
    const remindersOff = (pending) => setRem((x) => ({ ...x, enabled: false, status: "off", endpoint: null, pending: cleanPending(pending) }));
    if (hasServer()) {
      const kindOf = (e) => (e?.code === "NO_KEY" ? "nokey" : e?.status ? "refused" : "network");
      const serverStep = async (name, fn) => { try { await fn(); ended.push(name); } catch (e) { failed.push({ name, kind: kindOf(e) }); } };
      // Wearables: only a build that has them asks Cyra's server to end a connection (otherwise Delete everything
      // shows LEGACY_WEAR_LINE for one an earlier build or a backup left in the record).
      // Task 1: Delete everything also deletes her Solia Health account (the record on the server), first.
      if (signinRef.current?.token) await serverStep("account", () => deleteAccountServer(signinRef.current.token, { timeoutMs: 8000 }));
      if (FEATURES.wearables && sources.oura && !sources.oura.demo) await serverStep("oura", () => disconnectSource("oura", sources.oura, { timeoutMs: 8000 }));
      if (!isNative()) {
        const all = await knownEndpoints(pushKnown);
        const r = await forgetOnServerWhy(all, { timeoutMs: 6000 });
        pushLeft = r.left;
        if (r.left.length) failed.push({ name: "reminders", kind: r.refused ? "refused" : "network" });
        else if (all.length) ended.push("reminders");
        pushForgot = r.left.length < all.length;
        if (pushForgot) await unsubscribeBrowser().catch(() => []); // the server forgot this browser: no reminder is shown here any more
      }
      // Fitbit/Garmin/Whoop: the live connection plus any earlier disconnect not yet confirmed.
      const terraItems = FEATURES.wearables ? [...(sources.terra && !sources.terra.demo ? [{ st: sources.terra, live: true }] : []), ...cleanTerraOff(terraOffRef.current).map((st) => ({ st }))] : [];
      if (terraItems.length) {
        await serverStep("terra", async () => {
          let first = null;
          for (const { st, live } of terraItems) {
            if (st.key) { try { const rows = await drainTerra(st.key); if (rows.length) setWearData((d) => mergeRows(d, rows)); } catch { /* nothing collected */ } }
            try { await disconnectSource("terra", st, { timeoutMs: 8000 }); if (live) terraLiveEnded = true; else terraOffDone.push(offId(st)); }
            catch (e) { first = first || e; }
          }
          if (first) throw first;
        });
      }
    }
    if (failed.length && !force) {
      dropEnded();
      if (pushForgot) remindersOff(pushLeft || []); // the rest is still retried until the server confirms
      wipingRef.current = false; tellOtherTabs("cancel");
      throw Object.assign(new Error("Solia Health couldn't confirm every step — your record wasn't deleted"), { failed, ended });
    }
    await cleanUpHere();
    if (startOver || pulseSent?.week === weekKey()) await storage.setHold(weekKey()); // this week's flags already went (or may have) from this device
    else await storage.dropStaleHold(weekKey());
    keepAppConfig(null); // the kept copy of the app settings goes too (it is downloaded again at the next start)
    if (NEWS_LIVE) keepNewsAsk(false); // a news box ticked in this tab and not yet applied goes too
    try { await storage.clear(); }
    catch (e) {
      // What already happened stays applied: reminders are off, ended connections are gone.
      dropEnded(); remindersOff(pushLeft || []);
      wipingRef.current = false; tellOtherTabs("cancel");
      const done = ["reminders are already off", ...(ended.includes("oura") ? ["Oura is disconnected"] : []), ...(ended.includes("terra") ? ["Fitbit, Garmin or Whoop is disconnected"] : [])];
      const head = e?.partial ? "Your record couldn't be fully deleted — a copy is still on this device. Try again." : "Your record couldn't be deleted from this device — try again.";
      const list = done.length < 2 ? done.join("") : `${done.slice(0, -1).join(", ")} and ${done[done.length - 1]}`;
      throw new Error(`${head} ${list.replace(/^./, (c) => c.toUpperCase())}.`);
    }
    await storage.clearLock(); // the app lock goes with the record (web: clear() already removed it in the same transaction)
    await storage.dropDatabase();
    if (then) { try { await then(); } catch { hash = "#restore"; } }
    tellOtherTabs("done");
    // A hash alone is a fragment navigation (no reload), so the restore paths reload explicitly after setting it.
    window.location.replace(window.location.pathname + hash);
    if (hash) window.location.reload();
  };
  // Settings shows a failure itself (DataControls), with Try again / Delete on this device anyway.
  const wipeDevice = (opts = {}) => wipe(wearSources, { ...opts, pushKnown: knownPush() });

  /* ---------- reminders: on-device schedule (phone) or web push (browser) ----------
     Off by default. Whatever the state, "Off", "When I feel like it" and "Never remind me"
     cancel everything; status is worked out again at every launch, never trusted from disk.
     Web, turning off: the browser's subscription is cancelled first and the off switch is
     saved on this device, together with every address Cyra's server still has to forget
     (reminders.pending), BEFORE anything is sent; then the server is asked to forget them,
     and only the ones it confirms leave the list. The rest are sent again at launch, when
     the browser comes back online or Cyra comes back on screen, and on a timer while Cyra
     is open, until the server confirms (up to 100 addresses; "Delete on this device anyway"
     or clearing this site's data erases the list). Every open tab agrees on the switch:
     a change bumps reminders.rev, is told to the other tabs, and before each save a tab
     adopts a newer stored switch and keeps every address still to forget, so a stale tab
     can't turn reminders back on. Phone: a failed cancel is shown, never reported as off.
     Only the newest call's result is shown. */
  const remindersRef = useRef(reminders); remindersRef.current = reminders;
  const remGen = useRef(0);
  const adoptedRemRev = useRef(0); // the newest switch this tab took from another tab or from disk
  const forgotten = useRef(new Set()); // addresses Cyra's server confirmed it forgot (never re-added)
  const markForgotten = (tried, left) => { for (const e of cleanPending(tried)) if (!cleanPending(left).includes(e)) forgotten.current.add(e); };
  const stillPending = (...lists) => cleanPending(lists.flatMap((l) => cleanPending(l))).filter((e) => !forgotten.current.has(e));
  const knownPush = () => { const r = remindersRef.current; return [...cleanPending(r.pending), ...(r.endpoint ? [r.endpoint] : [])]; };
  /* A stored reminders switch newer than this tab's wins, and its addresses still to forget are
     added to this tab's (a stale tab can neither turn reminders back on nor drop one). */
  const mergeReminders = (mine, theirs) => {
    if (!mine || !theirs || typeof theirs !== "object" || !((theirs.rev || 0) > (mine.rev || 0))) return mine;
    return { enabled: !!theirs.enabled, endpoint: typeof theirs.endpoint === "string" ? theirs.endpoint : null, pending: stillPending(mine.pending, theirs.pending), rev: theirs.rev };
  };
  const adoptReminders = (r) => {
    if (!((r.rev || 0) > (remindersRef.current.rev || 0))) return;
    adoptedRemRev.current = r.rev || 0;
    setReminders((x) => ((r.rev || 0) <= (x.rev || 0) ? x
      : { ...x, enabled: !!r.enabled, status: r.enabled ? (r.status || x.status) : "off", endpoint: r.enabled ? r.endpoint || x.endpoint || null : null, pending: stillPending(x.pending, r.pending), rev: r.rev }));
  };
  // A change to the switch made in this tab gets a new version and is told to the other tabs.
  const setRem = (next) => setReminders((x) => {
    const n = typeof next === "function" ? next(x) : next;
    const changed = !!n.enabled !== !!x.enabled;
    return { ...n, rev: changed ? Math.max(Date.now(), (x.rev || 0) + 1) : n.rev ?? x.rev ?? 0 };
  });
  useEffect(() => {
    if (!reminders.rev || reminders.rev === adoptedRemRev.current) return;
    adoptedRemRev.current = reminders.rev;
    try { channel.current?.postMessage({ type: "reminders", enabled: !!reminders.enabled, status: reminders.status, endpoint: reminders.endpoint || null, pending: cleanPending(reminders.pending), rev: reminders.rev }); } catch { /* single tab */ }
  }, [reminders.rev]); // eslint-disable-line
  /* Save the record now (not 400 ms later), with this reminders value: used before an off
     switch's network calls, so a tab closed during them can't lose it. */
  const saveRemindersNow = async (rem) => {
    if (!hydrated || phase !== "app" || wipingRef.current) return;
    cancelSave();
    try {
      const latest = isNative() ? null : await storage.load().catch(() => null);
      const base = latest && latest.v === RECORD_VERSION ? latest : snapshot();
      await storage.save(usageKept({ ...base, reminders: { enabled: !!rem.enabled, endpoint: rem.endpoint || null, pending: stillPending(rem.pending, base.reminders?.pending), rev: Math.max(rem.rev || 0, base.reminders?.rev || 0) }, savedAt: new Date().toISOString() }, usageOnRef.current));
    } catch { /* the autosave tries again */ }
  };
  const offPendingMsg = "Reminders are off and this browser won't show any more. Solia Health's server didn't confirm it erased this browser's reminder address, so Solia Health will ask it again while Solia Health is open and each time you open it, until it does.";
  const forgetBusy = useRef(false);
  const retryPushForget = async () => {
    const tried = cleanPending(remindersRef.current.pending);
    if (!tried.length || !API_BASE || isNative() || wipingRef.current || forgetBusy.current) return;
    forgetBusy.current = true;
    try {
      const left = await forgetOnServer(tried, { timeoutMs: 10000 });
      for (const e of tried) if (!left.includes(e)) forgotten.current.add(e);
      setReminders((x) => ({ ...x, pending: cleanPending(x.pending).filter((e) => left.includes(e) || !tried.includes(e)) }));
    } finally { forgetBusy.current = false; }
  };
  // While an address still has to be forgotten: try again on a timer (30 s, doubling to 15 min).
  const pendingCount = cleanPending(reminders.pending).length;
  useEffect(() => {
    if (!pendingCount || !API_BASE || isNative() || !hydrated) return;
    let delay = 30_000, t = null, stop = false;
    const tick = async () => { if (stop) return; await retryPushForget(); delay = Math.min(delay * 2, 15 * 60_000); if (!stop) t = setTimeout(tick, delay); };
    t = setTimeout(tick, delay);
    return () => { stop = true; clearTimeout(t); };
  }, [pendingCount > 0, hydrated]); // eslint-disable-line
  const blockedMsg = (r) => (isNative() ? "Notifications for Solia Health are off in your phone's Settings — turn them on there to get reminders" : r.denied ? "Notifications for Solia Health are blocked in this browser's site settings" : "Reminders need your permission — tap Turn on and choose Allow");
  const applyReminders = async (enabled, cad = cadence, nudge = quietHours, { prompt = true } = {}) => {
    // A web build without webReminders never subscribes: a switch an earlier build left on is turned off
    // at launch (the browser subscription is cancelled and any known address is asked to be forgotten).
    if (enabled && !remindersInBuild(isNative())) enabled = false;
    const gen = ++remGen.current;
    const current = () => gen === remGen.current;
    const known = knownPush();
    if (!enabled || !wantsReminders(cad, nudge)) {
      let pending = cleanPending(remindersRef.current.pending);
      if (!isNative()) {
        // First the browser side and the saved switch, then the server.
        const live = await unsubscribeBrowser().catch(() => []);
        for (const e of [...known, ...live]) forgotten.current.delete(e); // in use until now: must be forgotten again
        pending = cleanPending([...pending, ...known, ...live]);
        if (API_BASE) {
          const rem = { enabled: !!enabled, status: "off", endpoint: null, pending, rev: !!enabled !== !!remindersRef.current.enabled ? Math.max(Date.now(), (remindersRef.current.rev || 0) + 1) : remindersRef.current.rev || 0 };
          if (current()) setReminders(rem);
          await saveRemindersNow(rem);
        }
      }
      try { const tried = pending; const r = await syncReminders({ cadence: "me", nudge: "never" }, { known: pending }); pending = cleanPending(r.pending); if (!isNative()) markForgotten(tried, pending); }
      catch {
        if (isNative()) { // nothing may say "off" while the phone may still hold scheduled reminders
          if (!current()) return;
          setRem((x) => ({ ...x, enabled: false, status: "error", cancelFailed: true, endpoint: null }));
          if (prompt) ping("Couldn't cancel reminders on this phone — tap Turn off to try again");
          return;
        }
      }
      if (!current()) return;
      setRem((x) => ({ enabled: !!enabled, status: "off", endpoint: null, pending, rev: x.rev }));
      if (prompt && pending.length && !enabled) ping(offPendingMsg);
      return;
    }
    try {
      const r = await syncReminders({ cadence: cad, nudge, body: autoSyncedRef.current ? CONFIRM_BODY : undefined, confirm: autoSyncedRef.current }, { prompt, known });
      if (!current()) return;
      const keep = (patch) => setRem((x) => ({ endpoint: x.endpoint || null, pending: cleanPending(x.pending), rev: x.rev, ...patch }));
      if (r.active) { if (r.endpoint) forgotten.current.delete(r.endpoint); markForgotten(known.filter((e) => e !== r.endpoint), r.pending); setRem((x) => ({ enabled: true, status: "on", endpoint: r.endpoint || null, pending: cleanPending(r.pending), rev: x.rev })); }
      else if (r.blocked) {
        // No permission any more: the browser dropped its subscription, so have the server forget the old address too.
        const left = known.length && !isNative() ? await forgetOnServer(known) : [];
        if (!current()) return;
        setRem((x) => ({ enabled: false, status: "blocked", denied: !!r.denied, endpoint: null, pending: left, rev: x.rev }));
        if (prompt) ping(blockedMsg(r));
      }
      else if (r.unsupported) keep({ enabled: true, status: "unsupported" });
      else if (r.unavailable) { keep({ enabled: true, status: "unavailable" }); if (prompt) ping("Reminders aren't set up on this server yet"); }
      // worker: this browser's service worker never became active (lib/notifications.js), so the server wasn't asked.
      else if (r.error) { keep({ enabled: true, status: "error" }); if (prompt) ping(r.worker ? "Couldn't set up reminders in this browser — try turning them on again" : "Solia Health's server couldn't set up reminders — try again later"); }
      else if (r.superseded) { /* a newer "off" came in meanwhile */ }
      else keep({ enabled: true, status: "off" });
    } catch (e) {
      if (!current()) return;
      setRem((x) => ({ endpoint: x.endpoint || null, pending: cleanPending(x.pending), enabled: true, status: "error", rev: x.rev }));
      if (prompt) ping(isNative() ? "Couldn't schedule reminders on this phone — try turning them on again" : e?.network ? "Couldn't reach Solia Health's server — try turning reminders on again" : "Couldn't set up reminders in this browser — try turning them on again");
    }
  };
  useEffect(() => {
    if (!hydrated || phase !== "app" || wipingRef.current) return;
    if (reminders.enabled) applyReminders(true, cadence, quietHours, { prompt: false });
    else {
      // Nothing scheduled: cancel anything left over (and retry forgetting old addresses), keeping the status shown.
      const gen = ++remGen.current;
      const tried = knownPush();
      syncReminders({ cadence: "me", nudge: "never" }, { known: tried })
        .then((r) => { if (!isNative()) markForgotten(tried, r.pending); if (gen === remGen.current) setReminders((x) => ({ ...x, endpoint: null, pending: cleanPending(r.pending), ...(x.cancelFailed ? { status: "off", cancelFailed: false } : {}) })); })
        .catch(() => { /* nothing to cancel */ });
    }
  }, [cadence, quietHours, hydrated, autoSynced]); // eslint-disable-line

  /* ---------- sign-in (Task 1): Apple, Google, Facebook or an email code → her Solia Health account ----------
     Real OAuth through the backend (src/modules/oauth), finished by the accounts module, which keeps the account
     record (how she signed in, the verified email, the name the service sent) and hands this device a session token.
     Web: a full-page redirect that comes back as #oauth=<code>. Phone app: a sign-in window (iOS:
     ASWebAuthenticationSession; Android: the system browser), back through cyrahealth://auth/oauth?a=<attempt>#oauth=<code>,
     redeemable only with this attempt's one-time verifier. Email: a 6-digit code (lib/signinClient.js). A build without
     the signin flag or a server makes none of these requests, and never redeems a returning #oauth= code.
     Nothing from her log goes with any of them. */
  const askSigninConfig = () => { setSigninCfg(null); accountsConfig().then(setSigninCfg); };
  const phaseRef = useRef(phase); phaseRef.current = phase;
  const regRef = useRef(reg); regRef.current = reg;
  // A session arrived: keep it, fill in the Device step's name and email (never over what she typed, never in
  // Anonymous Mode) and, during registration, move on from "Create your account".
  const adoptSession = (s, { redirectAsk = false } = {}) => {
    if (!s) throw new Error("no session");
    signedOutHere.current = false;
    setSignin(s);
    // News emails: the box ticked on this page now, or (web redirect return only) the choice read back at load for this
    // sign-in. The stored flag itself is never read here, so a stale one can't subscribe a later sign-in.
    const askNews = NEWS_LIVE && wantsNews({ ticked: newsAskRef.current, redirectAsk });
    if (NEWS_LIVE) { setNewsAsk(false); keepNewsAsk(false); }
    setGuestStart(null); setGuestNoteNow(false); setCreateOpen(false); // signing in ends the guest window for good (lib/guest.js)
    if (phaseRef.current !== "app") {
      const first = firstNameOf(s);
      setReg((x) => (x.anon ? x : { ...x, name: x.name || first, email: x.email || s.email || "" }));
      setPhase("register"); setRegStep((n) => (n === 0 ? 1 : n));
    }
    ping(SIGNIN_COPY.signedIn(whoLine(s)));
    if (askNews) applyNewsAsk(s);
  };
  const applyNewsAsk = (s) => {
    if (!sessionHasEmail(s)) { ping(NEWS_COPY.askNoEmail); return; }
    putNews(s.token, true, { base: API_BASE })
      .then((r) => ping(r.subscribed ? NEWS_COPY.onSaid(r.email) : NEWS_COPY.askNoEmail))
      .catch(() => ping(NEWS_COPY.askFailed));
  };
  const startSocial = async (id, label) => {
    if (!SIGNIN_BUILD) return;
    setSocialBusy(id);
    try {
      if (isNative()) {
        const { verifier, challenge } = await newAppVerifier();
        const ret = appReturnUrl("oauth"); // this attempt's own link
        let back = null;
        try { back = await waitForAppUrl(ret, `${API_BASE}/api/oauth/${id}/start?return=${encodeURIComponent(ret)}&app_challenge=${challenge}`); } catch { /* closed, timed out or couldn't open */ }
        setSocialBusy(null);
        finishSocial(back && !back.has("oauth_error") && back.get("oauth") ? { code: back.get("oauth"), verifier } : { error: true });
        return;
      }
      if (phaseRef.current === "app") await settleSaves(); // the page is about to unload: what she logged is saved first
      if (NEWS_LIVE) keepNewsAsk(newsAskRef.current === true); // the news box survives the redirect only in this tab, only if ticked
      window.location.assign(`${API_BASE}/api/oauth/${id}/start?return=${encodeURIComponent(window.location.origin + window.location.pathname)}`);
    } catch {
      ping(`Couldn't open ${label} sign-in. Try again in a moment.`); setSocialBusy(null);
    }
  };
  // Shared by both returns: the one-time code becomes a session on the accounts module.
  const finishSocial = ({ code, verifier, error, redirectAsk = false }) => {
    if (error) { if (NEWS_LIVE) keepNewsAsk(false); ping(SIGNIN_COPY.errProvider); return; }
    providerFinish(code, verifier).then((r) => adoptSession(sessionFrom(r), { redirectAsk }))
      .catch(() => { if (NEWS_LIVE) keepNewsAsk(false); ping(SIGNIN_COPY.errProvider); });
  };
  const onEmailVerify = async (email, code) => adoptSession(sessionFrom(await emailVerify(email, code)));
  // A web return is finished once the record (if any) is loaded, so the phase is known: a new user lands on
  // registration's second step, an existing one in the app.
  const pendingOauth = useRef(null);
  useEffect(() => {
    const hash = window.location.hash || "";
    // News box: a choice kept for a web redirect is read only on that redirect's return with a code; any other load forgets it.
    const redirectAsk = NEWS_LIVE ? newsAskOnLoad(hash) : false;
    const m = /^#oauth(_error)?=(.+)$/.exec(hash);
    if (!m) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    if (SIGNIN_BUILD) pendingOauth.current = m[1] ? { error: true } : { code: decodeURIComponent(m[2]), redirectAsk }; // otherwise just dropped: no request
  }, []); // eslint-disable-line
  useEffect(() => {
    if (!hydrated || !pendingOauth.current) return;
    const p = pendingOauth.current; pendingOauth.current = null;
    if (phaseRef.current !== "app") { setPhase("register"); setRegStep(0); }
    finishSocial(p);
  }, [hydrated]); // eslint-disable-line
  // Ask the server which sign-ins it has: on registration's first step, and at launch for a record with no session.
  const onSigninStep = phase === "register" && regStep === 0 && FEATURES.signin;
  const needsGateCheck = hydrated && phase === "app" && SIGNIN_BUILD && !signin;
  useEffect(() => { if (SIGNIN_BUILD && signinCfg == null && (onSigninStep || needsGateCheck)) accountsConfig().then(setSigninCfg); }, [onSigninStep, needsGateCheck]); // eslint-disable-line
  // You → Plan & account: sign out (this device's session) and delete the account (the record on the server). Both need the
  // server's confirmation; then this device forgets the session. Her log is not touched.
  const signOutAccount = async () => {
    try { await signOutServer(signin.token); } catch { throw new Error(SIGNIN_COPY.errSignOut); }
    signedOutHere.current = true; setSignin(null); ping(SIGNIN_COPY.signedOutToast);
  };
  const deleteSignedInAccount = async () => {
    try { await deleteAccountServer(signin.token); } catch { throw new Error(SIGNIN_COPY.errDelete); }
    signedOutHere.current = true; setSignin(null); ping(SIGNIN_COPY.deletedToast);
  };
  // After a forgotten-PIN restore (L10): #restored / #restored=rem say so once the restored record is loaded; #restore
  // means the device was emptied but the backup couldn't be written, so the splash opens on its restore form.
  useEffect(() => {
    const h = window.location.hash || "";
    const m = /^#restored(=rem)?$/.exec(h);
    if (!m && h !== "#restore") return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    if (m) restoredNote.current = m[1] ? "rem" : "restored";
    else { restoredNote.current = "failed"; setInitialRestore(true); }
  }, []);
  useEffect(() => {
    if (!hydrated || !restoredNote.current) return;
    const n = restoredNote.current; restoredNote.current = null;
    if (n === "failed") { ping(LOCK_COPY.toastRestoreFailed); return; }
    ping(n === "rem" ? LOCK_COPY.toastRestoredRem : LOCK_COPY.toastRestored);
    if (FEATURES.wearables && wearSources.oura?.restored && API_BASE && !DEMO_WEARABLES) checkRestoredOura(wearSources.oura);
  }, [hydrated]); // eslint-disable-line

  const finishReg = async () => {
    const sid = REG_STAGE[reg.stage] || "peri", slabel = STAGE_LABELS[reg.stage] || "Perimenopause";
    // Anonymous Mode keeps no name and no email anywhere, not even on this device.
    const anon = !!reg.anon;
    const name = anon ? "" : reg.name.trim();
    setAcct(anon ? { name: "", email: "", anon: true } : { name, email: reg.email.trim(), anon: false });
    setResearch(!!reg.research);
    // Answers typed on a step that left her flow when she changed stage are not saved (lib/onboarding.js). The due
    // date (Pregnant) stays in regAnswers: on this device and in encrypted backups, sent nowhere.
    const answers = pruneForStage({ ...reg });
    // Every combinable stage card she picked becomes a goal (lib/onboarding.js goalsForStages); the experience is the primary one.
    answers.goals = [...new Set([...(answers.goals || []), ...goalsForStages(answers.stages)])];
    if (anon) { delete answers.name; delete answers.email; }
    setRegAnswers(answers);
    setFertSigns((p) => ({ ...p, on: null })); // a new registration starts fertility signs at its stage's default (L7)
    // "Living with PCOS?" (calm R2): Yes or "I suspect it" turns the PCOS module on (on this device; You → Modules turns it off).
    if (pcosModuleFrom(reg.stage, answers.pcos)) setModules((m) => setModuleOn({ modules: m }, "pcos", true).modules);
    // Reminders only when she ticked "Remind me"; unticked also cancels anything left over.
    applyReminders(!!reg.notifOptin);
    chooseStage(sid);
    setStageName(slabel);
    setDraft({});
    setAppTab("home"); setPregTab("home");
    // The welcome is written here, on the device. Registration answers stay on this device,
    // except what she opts into on the last step: with "Remind me" in a web browser, her
    // reminder days, time and time zone go to Cyra's server for web push (builds with
    // webReminders); with weekly counts on (builds with counts), her life-stage group goes out
    // with yes/no check-in flags (at most one send a day, each flag at most once a week, never on
    // the day it was logged). They are also in any encrypted backup she exports (the ZIP and the age band are left out of it), and her
    // first name is in the doctor-email subject when she uses Open in email or Copy email
    // (Report). A POTS report or spreadsheet uses no registration answer; her first name goes
    // on it only if she ticks "Put my first name on it" (lib/potsReport.js).
    setWelcome(`Welcome${name ? `, ${name}` : ""} — your ${slabel} space is ready.`);
    setPhase("app");
    clearStaleLock();
  };

  /* ---------- shared check-in pieces (one instance, rendered by whichever Today is active) ---------- */
  const scoreMeter = <ScoreMeter liveScore={liveScore} scoreLabel={scoreLabel} scoreColor={scoreColor} touched={touched} />;
  const scaleSection = <ScaleSection scales={scales} setScales={setScales} />;
  const bodySection = <BodySignals fertOn={fertOn} stage={stage} showBody={showBody} setShowBody={setShowBody} flow={flow} setFlow={pickFlow} disch={disch} setDisch={setDisch} odor={odor} setOdor={setOdor} bodyOdor={bodyOdor} setBodyOdor={setBodyOdor} />;
  // Fertility signs (L7): the Today group where fertShown says so. Its privacy line names only what this build has (lib/disclosures.js).
  const fertPrivacy = fertPrivacyLine(FEATURES);
  const fertSection = fertOn ? <FertilitySigns fert={fert} setFert={setFert} unit={tempUnit} setUnit={setTempUnit} privacy={fertPrivacy} extra={ttc ? <p className="learnrow-wrap"><ShopLink category="fertility" label="Ovulation & fertility options" /></p> : null} afterTests={<PregTestRow more={more} setMore={setMore} />} /> : null;
  // "More about today" (lib/dayMore.js): cycle and perimenopause check-ins only; the pill check while her profile says Pill.
  const moreSection = moreShown(stage) ? <DayMore more={more} setMore={setMore} showPill={pillShown(regAnswers?.contra, more)} suggested={tagsUsed(days)} ping={ping} /> : null;
  // "more detail" opens the full form for this visit only: the answers so far move onto their symptom chips; the Settings preference is untouched.
  const quickCheckin = <QuickCheckin stage={stage} draft={draft} setDraft={setDraft} onMore={() => { setDraft((d) => foldQuick(d, stage)); setExpanded(true); }} />;

  /* The privacy dashboard's rows (L10, lib/privacyFlows.js): each flow this build can use, with its live state from the
     flags, the plan, the server setting, the platform and her settings. */
  const flows = useMemo(() => flowRows({ native: isNative(), server: hasServer(), flags: { wearables: feature("wearables"), counts: feature("counts"), ai: feature("ai"), webReminders: feature("webReminders"), cloudBackup: feature("cloudBackup"), signin: feature("signin"), shop: feature("shop"), usage: feature("usage"), marketing: feature("marketing") }, shopTapsOn, usageOn, planCloud: can("cloudBackup", planLive), cloudOn: !!cloudAccount.acct, reminderSupport: reminderSupport(), reminders, research, askAI, aiPlan: { weekly: can("aiPatternReports", planLive), chat: can("aiChat", planLive) }, aiPrefs, wearLive: Object.entries(wearSources).filter(([k, v]) => VIA_SERVER.has(k) && v && !v.demo).length, terraOff: terraOff.length, demoWear: DEMO_WEARABLES }), [reminders, research, askAI, aiPrefs, wearSources, terraOff, cloudAccount, planLive, shopTapsOn, usageOn]);

  if (!hydrated) {
    // Start over runs the same clean-up as Delete everything, minus the wearable disconnects:
    // the record that names them can't be read (the screen says so). It always leaves this
    // week's hold, since that record may say counts already went this week. A phone has no
    // server-side reminder row, so nothing on the server can block it.
    if (recordUnavailable) return <Shell {...shell}><RecordUnavailableScreen platform={platform()} locked={recordLocked} onRetry={hydrate} onStartOver={() => wipe({}, { holdWeek: true })} /></Shell>;
    return <Shell {...shell}><main aria-busy="true" /></Shell>;
  }

  const keepsWeekNote = pulseSent?.week === weekKey() || holdWeek === weekKey();
  /* A build without wearables can't end a connection an earlier build (or a restored backup) left in the
     record, so Delete everything says where to remove it (DataControls, LEGACY_WEAR_LINE). Demo rows don't count. */
  const legacyWear = !FEATURES.wearables && (SERVER_IDS.some((id) => wearSources[id] && typeof wearSources[id] === "object" && !wearSources[id].demo) || terraOff.length > 0);
  /* The lock screen (L10): before the splash, intake and running-takeover branches, so no header, chip, tab, sheet,
     screen or runner renders behind it; the base theme only (never the stage palette) and no toast. */
  if (locked) {
    const also = deleteAlso(FEATURES, isNative());
    return (
      <Shell {...shell} style={{ ...paletteVars(lockT), ...vizVars(scheme, stage) }}>
        <LockScreen hasAccount={!!signin} cfg={lockCfg?.unreadable ? null : lockCfg} unreadable={!!lockCfg?.unreadable} passkeyOk={passkeyOk} onPin={onLockPin} onPasskey={unlockWithPasskey} onRetryRead={retryLockRead}
          onOpenBackup={openForgotBackup} onCancelBackup={() => { forgotBackup.current = null; }} onRestore={onForgotRestore} onWipe={wipeDevice}
          keepsWeekNote={keepsWeekNote} legacyWear={legacyWear} offlineCopy={offlineReady} wipeAlso={also ? `This also ${also}.` : ""} />
      </Shell>
    );
  }

  /* The account's sheets (calm R9): on the splash (sign in to restore) and on You. */
  const acctSheetView = acctSheet && ACCOUNTS.available() && (
    <AccountSheet mode={acctSheet} choice={acctChoice} onClose={() => { setAcctSheet(null); setAcctChoice(null); }}
      onSubmit={acctSheet === "create" ? createAccount : signIn}
      onUse={() => adoptAccountBackup(acctChoice.saved, acctChoice.acct)} onKeep={() => keepDeviceLog(acctChoice.acct)} />
  );
  /* Sign-in required (Task 1): a record already on this device signs in once before the app opens. Only once the server
     has said sign-in is required here; offline, or while it is being asked, the app opens as before.
     The guest window (2026-11-16, lib/guest.js): a guest inside her window isn't asked; once it is over she is, on the
     next open, with the guest wording. That screen never locks her out of her own data: the encrypted backup, restore
     and Delete everything are right there (the same DataControls as Settings), no sign-in needed. */
  if (phase === "app" && gateNeeded({ mode: signMode, signedIn: !!signin, guest })) {
    const over = guest === "over";
    return (
      <Shell {...shell} toast={toast}>
        <SignInGate title={over ? GUEST_COPY.gateTitle(GUEST_HOURS) : undefined} sub={over ? GUEST_COPY.gateSub : undefined}
          data={over ? (
            <>
              <DataControls hideLab driver={storageDriver} onExport={exportBackup} onImport={importBackup} onWipe={wipeDevice} ping={ping} keepsWeekNote={keepsWeekNote}
                daysLogged={stage === "preg" ? Object.keys(pregLog).length : days.length} lastBackupAt={lastBackupAt} todayIso={todayIso} offlineCopy={offlineReady} legacyWear={legacyWear} onHandoff={holdLock} />
            </>
          ) : null}>
          <SignInStep mode={signMode} providers={signinCfg?.providers || {}} busy={socialBusy} signedIn={signin} onProvider={startSocial} onEmailStart={emailStart} onEmailVerify={onEmailVerify} onRetry={askSigninConfig} news={newsBox} />
        </SignInGate>
      </Shell>
    );
  }
  if (phase === "splash") {
    return (
      <Shell {...shell} toast={toast}>
        <SplashScreen onStart={() => setPhase("register")} onImport={async (f, p) => { await importBackup(f, p); clearStaleLock(); }} initialRestore={initialRestore}
          accounts={ACCOUNTS_HERE} signin={SIGNIN_BUILD} onSignIn={ACCOUNTS.available() ? () => setAcctSheet("signin") : null} />
        {acctSheetView}
      </Shell>
    );
  }

  if (phase === "register") {
    return (
      <Shell {...shell} toast={toast} repaint={repaint}>
        <RegisterScreen reg={reg} setReg={setReg} regStep={regStep} setRegStep={setRegStep} regTouched={regTouched} setRegTouched={setRegTouched} cadence={cadence} setCadence={setCadence} finishReg={finishReg} onBackToSplash={() => setPhase("splash")} scheme={scheme} history={{ ...historyProps, todayIso, onPick: holdLock }}
          org={org} orgJoin={hasServer() && !org ? <OrgCodeField id="reg-org-code" onJoin={joinByCode} /> : null}
          signinStep={FEATURES.signin ? { mode: signMode, providers: signinCfg?.providers || {}, busy: socialBusy, signedIn: signin, onProvider: startSocial, onEmailStart: emailStart, onEmailVerify, onRetry: askSigninConfig, news: newsBox,
            guest: canTryFirst(signMode, GUEST_HOURS) ? { hours: GUEST_HOURS, story: guestStoryNow, onTry: () => setGuestStart((g) => g || new Date().toISOString()) } : null } : null} />
        {orgOffer && orgOffer.slug !== orgId && <OrgJoinSheet offer={orgOffer} onJoin={joinOffered} onClose={() => setOrgOffer(null)} />}
      </Shell>
    );
  }
  /* Install and update (spec A14.1). The Home tip and Settings → Install show only where this
     browser can install Cyra and the record really is in IndexedDB (the installed app then opens
     the same record); the tip waits for 3 logged days and never comes back once hidden or installed. */
  const daysLogged = stage === "preg" ? Object.keys(pregLog).length : days.length;
  const recordInIdb = storageDriver === "indexeddb";
  const installNow = async (from) => {
    const out = await promptInstall();
    setInstallMode(currentInstallMode());
    if (out === "accepted") { setInstallHint((h) => mergeInstallHint(h, "installed")); ping("Solia Health is installed. Open it from your home screen or app list."); }
    else if (out === "dismissed" && from === "tip") setInstallHint((h) => mergeInstallHint(h, "dismissed"));
  };
  const hideInstallTip = () => { setInstallHint((h) => mergeInstallHint(h, "dismissed")); ping("Tip hidden. Install stays in Settings."); };
  const showInstallSteps = () => { setSettingsFocus("install"); setShowSettings(true); };
  // Reload for an update: pending saves are written first, then the waiting worker takes over.
  const reloadForUpdate = async () => { if (updating.current) return; updating.current = true; await settleSaves(); await applyUpdate(); };
  // The last child of header.mast (inside the banner landmark), on the app and intake screens only.
  const updateRow = updateReady ? <UpdateRow onReload={reloadForUpdate} /> : null;
  const lockApi = { cfg: lockCfg, passkeyOk, native: isNative(), lastBackupAt, verify: verifyPin, setPin, changePin, turnOff: turnOffLock, setAfter: setLockAfter, passkeyOn, passkeyOff, lockNow };
  // Settings → About you (L11): one answer at a time into regAnswers; ANSWER_BLANK carries no name, email or anon key.
  const setAnswer = (k, v) => setRegAnswers((a) => ({ ...ANSWER_BLANK, ...(a && typeof a === "object" ? a : {}), [k]: v }));
  const installOffer = offersInstall({ mode: installMode, stored: recordInIdb }) ? { mode: installMode, onInstall: () => installNow("settings") } : null;
  const fertRow = stage === "periods" ? { on: fertOn, setOn: setFertOn, ttc, privacy: fertPrivacy } : null;
  /* Settings (calm R7): the sheet (header sliders button, every tab but You) and the You page's cards take the same props. */
  const changeStageRef = { current: null };
  const openPregEnd = () => { setShowSettings(false); setEndStep("confirm"); };
  const endSheet = endStep && (
    <PregEndSheet key={endStep} step={endStep} todayIso={todayIso} ownAppts={appts.some((a) => a && !a.plan)} quiet={endQuiet} stageName={stageName} pregLog={pregLog} labels={GSYM}
      onConfirm={endPregNow} onChoose={chooseAfterEnd} onLater={() => { ping(END_COPY.saidLater); closeEndSheet(); }} onMore={() => changeStageRef.current?.()} onUndo={undoPregEnd}
      onHide={() => { setPregEnd(hideEnd); ping(END_COPY.saidHide); closeEndSheet(); }} onClose={closeEndSheet} />
  );
  const settingsProps = {
    onPregEnd: stage === "preg" ? openPregEnd : null,
    cycleRemindRow: !(cycleOffered.period || cycleOffered.fertile || cycleOffered.pill) ? null : (hideLab) => <CycleRemindersBody hideLab={hideLab} prefs={cycleRemind} offered={cycleOffered} phone={isNative()} hasPred={!!pred} onChange={changeCycleRemind} />,
    regAnswers, onAnswer: setAnswer, daysLogged, lastBackupAt, todayIso, triggerRef: settingsBtnRef, cadence, setCadence, quietHours, setQuietHours, quickMode, setQuickMode, setShowSettings, ping,
    storageDriver, onExport: exportBackup, onImport: importBackup, onWipe: wipeDevice, keepsWeekNote, reminders, reminderSupport: reminderSupport(), onReminders: (on) => applyReminders(on),
    research, setResearch: setSharing, stage, stageName, pots, onPotsOn: potsOn, onPotsOff: potsOff, offlineCopy: offlineReady, appearance, onAppearance: chooseAppearance, uiStyle, onStyle: chooseStyle, legacyWear,
    palette: orgId === "cyra" ? { stage, stageName, palIdx, setPalIdx: choosePalette, scheme } : null, // the stage palette (2026-11-25: was the header's palette button)
    flows, flowCtx: { native: isNative(), server: hasServer(), stage, onShopTaps: (on) => { setShopTapsOn(on); ping(on ? FLOW_COPY.shopTapsOnSaid : FLOW_COPY.shopTapsOffSaid); } }, lock: lockApi, potsOn: potsTab && potsOk, onHandoff: holdLock, history: { ...historyProps, locked: !importOk, onPro: () => setTrialSheet(true) },
  };
  // On the You tab the same controls are cards on the page, so the sheet is not drawn there (one copy of every id on screen).
  const settingsSheet = showSettings && !(stage && curNavTab === "you") && <SettingsSheet {...settingsProps} install={installOffer} focusTo={settingsFocus} fertRow={fertRow} onDevices={FEATURES.deviceSync || FEATURES.wearables ? () => { setShowSettings(false); openDevices(); } : null} />;
  if (!stage) {
    // Choosing a stage again: the saved record is still here, so Settings (and Delete
    // everything) stays one tap away.
    return (
      <Shell {...shell} toast={toast}>
        <header className="mast" style={{ justifyContent: "flex-end", marginBottom: 0 }}>
          <button ref={settingsBtnRef} className="stagechip icon" onClick={() => setShowSettings((v) => !v)} aria-label="Settings and your data" aria-expanded={showSettings} aria-controls="settings-sheet"><Icon name="sliders" size={18} /></button>
          {updateRow}
        </header>
        {settingsSheet}
        <IntakeScreen org={orgUi} acct={acct} ob={ob} setOb={setOb} obBusy={obBusy} setObBusy={setObBusy} setStage={chooseStage} setStageName={setStageName} setWelcome={setWelcome} setAppTab={setAppTab} setPregTab={setPregTab} finishOnboarding={finishOnboarding} onPregEnd={leftPreg || regAnswers?.dueDate ? openPregEnd : null} />
        {endSheet}
      </Shell>
    );
  }

  /* Home: the patterns card (the same card the Patterns tab opens with, compact: fewer symptom
     rows, no hint, day card once a day is tapped), once 3 days are logged. */
  const sixty = stage === "preg" ? null : windowDays(ins.sorted, symIds, todayIso, 60, scoreScale);
  // calm R3: Home's preview is word-based (no 0–100 axis); the full chart stays in Patterns.
  const patternsCard = sixty ? <HomePatterns days={sixty} ids={symIds} labels={symMap} starts={isMeno ? [] : ins.startsNow} curLen={pred?.center || 28} onMore={() => goTab("patterns")} /> : null;
  /* POTS tools open as a page under the current tab (potsOpen): the tab bar stays, with the
     current tab still selected, and a Back button at the top of the page returns to it. */
  const potsPage = potsOpen && potsTab && !shopPage;
  const libHere = libPage && !potsPage && !(shopPage && FEATURES.shop); // the Shop opens over the Library, and Back returns to it
  const overPage = potsPage || (shopPage && FEATURES.shop) || libHere;
  const pregIs = (id) => !overPage && pregTab === id;
  const appIs = (id) => !overPage && appTab === id;
  /* Home v2 (calm R3): the loggers this stage has (the "+" sheet's list) plus PCOS signals while the module is on; her
     Quick log tiles (homeTiles, 2–4) drawn from them; what today already holds, for the tiles' "Logged" chips and rails. */
  /* calm R4: Move is the general movement logger in every stage (a sheet); Sleep in pregnancy opens the hours sheet;
     PCOS signals is offered while the module is on. */
  const logItems = logItemsFor({ period: stage !== "preg", pcos: pcosHere, kicks: stage === "preg" });
  const tileAvail = logItems.map((i) => i.id);
  const homeTileIds = tilesFor(homeTiles, tileAvail, stage === "preg" ? PREG_TILES : undefined);
  const todayEntryNow = entryOn(todayIso) || null;
  const potsMoves = potsTab && potsOk ? (pots?.days?.[todayIso]?.move || []).length : 0;
  const moveToday = moveTotals(bodyLog, todayIso);
  const tileCtx = { entry: todayEntryNow, medDay: medLog[todayIso] || null, moveCount: moveToday.n + potsMoves, pcosIds: PCOS_SIGNAL_IDS, sleepH: bodyDay(bodyLog, todayIso).sleepH ?? null, pcosDay: pcosHere ? bodyDay(bodyLog, todayIso).pcos || [] : [], moodDay: moodLog[todayIso] || null, kicks: stage === "preg" ? kicksToday : 0 };
  /* Home's Ask Solia card (2026-11-19, lib/aiFeatures.js askCard). It only opens the existing chat or evidence card
     (Mind → Journey) with her question typed into that card's box; sending stays behind that card's own button and the
     "What Solia Health will send" sheet. The card makes no request. Hidden with × (askCardOff, this device). */
  const askNow = askCard({ flag: FEATURES.ai, server: hasServer(), serverAi: aiState, guest: guest === "in", canChat: can("aiChat", planLive), chatOn: aiPrefs.chat, canEvidence: can("aiEvidence", planLive) });
  const askTo = (kind, text) => { setAskSeed({ kind, text, n: Date.now() }); pendingFocus.current = [kind === "chat" ? "#ai-chat-q" : "#ai-evidence-q", ".viewpanel main h1"]; showView("ask", { head: true }); };
  const openYouAi = () => showView("youai", { head: true }); // You → Solia Health's AI, its own page
  const weeklyShown = can("aiPatternReports", planLive) && FEATURES.ai && hasServer() && aiPrefs.weekly && aiWeeklyNow?.writeup ? aiWeeklyNow : null;
  const homeView = (
    <HomeScreen
      onAddDue={openDueDate}
      remind={planRemind} onRemind={setPlanReminders}
      remindNotes={<CycleNotesCard notes={homeNotes({ prefs: cycleRemind, pred, stage, isMeno, contra: regAnswers?.contra, todayIso, pillToday: todayEntryNow?.pill || null, nowHm: new Date().toTimeString().slice(0, 5) })} onCheckin={() => pickLog("symptoms")} />}
      askCard={askCardOff ? null : <AskSoliaCard m={askNow} onAsk={(q) => askTo("chat", q)} onEvidence={(q) => askTo("evidence", q)} onTurnOn={openYouAi} onPlans={() => setProOpen(true)} plansLabel={STORE.available ? PLAN_COPY.seePlans : PLAN_COPY.see} onCreate={() => setCreateOpen(true)} createLabel={GUEST_COPY.create} onHide={() => { setAskCardOff(true); ping(ASK_COPY.hidden); focusSel(["#quicklog-t"]); }} />}
      aiWriteUp={weeklyShown ? <WriteUpHomeCard last={weeklyShown} onOpen={() => { pendingFocus.current = ["#ai-writeup .aiout", ".viewpanel main h1"]; showView("patterns", { head: true }); }} /> : null}
      guest={guest === "in" && guestNoteNow ? { line: GUEST_COPY.line(guestWhen, TRIAL_GATE), story: null, createLabel: GUEST_COPY.create, hideLabel: GUEST_COPY.hide, onCreate: () => setCreateOpen(true), onHide: () => { setGuestNoteNow(false); ping(GUEST_COPY.hidden); } } : null}
      acct={acct} stage={stage} stageName={stageName} goTab={goTab}
      hero={heroModel({ stage, isMeno, pred, predWhy, pregWeek, tri, dueDate, lastPeriodIso: isMeno ? lastPeriodDay(ins.sorted) : null, todayIso, pcosOn: pcosHere, wearHere: SOURCES_HERE, quiet: endQuiet })}
      wheel={homeWheel ? { model: homeWheel, lines: wheelLines(homeWheel, pred), onOpenDay: (iso) => { setSelDay(iso); goTab("cal"); } } : null}
      ttc={!!ttc} more={homeMore} setMore={setHomeMore} announcement={appCfg?.announcement || null}
      tiles={homeTileIds.map((id) => ({ ...TILE_CATALOG.find((t) => t.id === id), logged: tileLogged(id, tileCtx) }))} onTile={(id) => pickLog(id)}
      tilePicker={{ choices: TILE_CATALOG.filter((t) => tileAvail.includes(t.id)), chosen: homeTileIds, custom: homeTiles != null, set: (ids) => setHomeTiles(ids == null ? null : cleanHomeTiles(ids)) }}
      step={homeStepSkip && homeStepSkip.day === todayIso ? null : gettingStarted(guide, { startIso: trialStart || todayIso, todayIso, preg: stage === "preg", meno: isMeno, logged: ins.checkins.length > 0 || Object.keys(pregLog || {}).length > 0, periodKnown: days.some((d) => d && d.period) || !!(regAnswers && regAnswers.lastPeriod) || endCuts.length > 0, practiced: Array.isArray(practiceLog) && practiceLog.length > 0, backedUp: !!lastBackupAt }) || (stage !== "preg" && experimentStep(experiments, todayIso)) || smallStep({ stage, entry: todayEntryNow, pcosOn: pcosHere, todayIso, skip: homeStepSkip })}
      onStep={(a) => { if (a.hideGuide) { setGuide((g) => ({ ...cleanGuide(g), off: true })); ping("Getting started is hidden. You can bring it back in You → App settings."); return; } if (a.view) { showView(a.view); return; } if (a.exp) { setExperiments((s) => markDay(s, todayIso, a.exp === "done")); ping(a.exp === "done" ? "Ticked for today" : "Unticked for today"); focusSel([".stepcard .stepgo"]); } else if (a.practice) setPracticeOpen({ id: a.practice, need: null }); else if (a.log) pickLog(a.log); else if (a.go) goTab(a.go); else if (a.open === "appts") setShowAppts(true); }}
      onSkipStep={() => { const st = (stage !== "preg" && experimentStep(experiments, todayIso)) || smallStep({ stage, entry: todayEntryNow, pcosOn: pcosHere, todayIso }); setHomeStepSkip({ day: todayIso, id: st ? st.id : "" }); ping("Okay, not today"); }}
      bodyRail={bodySteps({ entry: todayEntryNow, moveCount: tileCtx.moveCount, moveMin: potsMoves ? 0 : moveToday.min, preg: stage === "preg", sleepH: tileCtx.sleepH, auto: autoModel && autoModel.fresh ? { confirmed: autoModel.confirmed } : null })}
      devicesCard={homeDevicesCard({ rows: devRows, hidden: devicesHint === "hidden" }) ? <DevicesHomeCard onOpen={openDevices} onHide={() => { setDevicesHint("hidden"); ping(DEVICE_COPY.homeHidden); }} /> : null}
      autoCard={autoModel ? <AutoTrackedCard m={autoModel} onConfirm={confirmNight} onAddMore={() => pickLog("symptoms")} onSkip={skipNightFor} onUnskip={unskipNightFor} onSync={autoModel.platform === "android" ? () => connectWear("healthkit", "Health Connect") : null} /> : null}
      autoConfirmed={!!(autoModel && autoModel.fresh && autoModel.confirmed)}
      mindRail={mindSteps({ moodDone: tileLogged("mood", tileCtx), readReady: !!todayEntryNow && !homeInsight.empty })} todayIso={todayIso} homeInsight={homeInsight} patternsCard={patternsCard} wearInsights={wearInsights} milestones={milestones} justReached={justReached} nextUp={nextUp} pulse={FEATURES.counts ? pulse : null}
      todayEntry={todayEntryNow} scoreIds={stage === "preg" ? Object.keys(GSYM) : symIds} scoreLabels={stage === "preg" ? GSYM : symMap}
      recap={recap} showRecap={showRecap} setShowRecap={setShowRecap}
      showWear={showWear} setShowWear={setShowWear} wearSources={wearSources} terraOffCount={terraOff.length} terraRow={terraRow} connectWear={connectWear} disconnectWear={disconnectWear} wearConfirm={wearConfirm} setWearConfirm={setWearConfirm} wearBusy={wearBusy} wearData={wearData} wAvg={wAvg}
      showMeds={showMeds} setShowMeds={setShowMeds} meds={meds} medLog={medLog} medEffects={medEffects} setMedLog={setMedLog} newMed={newMed} setNewMed={setNewMed} setMeds={setMeds} ping={ping}
      showAppts={showAppts} setShowAppts={setShowAppts} upcoming={upcoming} past={past} daysUntil={daysUntil} setAppts={setAppts} newAppt={newAppt} setNewAppt={setNewAppt} appts={appts} onCalendar={addToCalendar}
      showJournal={showJournal} setShowJournal={setShowJournal} journal={journal} jDraft={jDraft} setJDraft={setJDraft} setJournal={setJournal}
      fertRead={ttc && fertOn && (() => { const f = cleanFert(entryOn(todayIso)); return !!(f.cm || f.opk || f.bbt != null); })() ? fertRead(entryOn(todayIso), tempUnit).text : null}
      installTip={showInstallHint({ mode: installMode, daysLogged, installHint, stored: recordInIdb }) ? { mode: installMode, onInstall: () => installNow("tip"), onShow: showInstallSteps, onHide: hideInstallTip } : null}
      potsCard={potsTab && potsOk
        ? <PotsHome pots={pots} totals={potsTotals} todayIso={todayIso} onQuickLog={() => openPots(true)} onStandTest={openStandTest} onOpen={() => openPots()}
            last={potsHomeLive}
            onUndo={() => { const l = potsHomeLive; setPotsHomeLast(null); if (!l) return; setPotsLog((p) => removePotsItem(p, l.day, l.id)); ping(`Removed: ${l.text}`); }}
            onTook={(med, slot) => { const day = syncDay(), t = nowHHMM(), id = newPotsId(); setPotsLog((p) => logDose(p, day, { id, medId: med.id, slot, state: "taken", t })); setPotsHomeLast({ id, day, kind: "dose", text: `${med.name} ${slot.replace(/^0/, "")} at ${t.replace(/^0/, "")}` }); ping(`${med.name} logged at ${t.replace(/^0/, "")}`); }}
            onDrink={(pr) => {
              if (asksSodium(pr)) { openPots(); return; }
              const day = syncDay(), t = nowHHMM(), id = newPotsId(), units = pots.settings.units;
              const item = { id, t, kind: pr.kind, label: pr.label, ml: pr.ml, naMg: pr.naMg, presetId: pr.id };
              setPotsLog((p) => addIntake(p, day, item));
              setPotsHomeLast({ id, day, kind: "intake", text: `${potsIntakeText(item, units)} at ${potsAmpm(t)}` });
              ping(intakeToast(item, day === todayIso ? potsTotals : dayTotals(pots, day), pots.settings.goals, units));
            }} />
        : potsOffer ? <PotsOffer onOn={() => { setPots((p) => markOffered(p, todayIso)); potsOn(); }} onNot={() => setPots((p) => markOffered(p, todayIso))} /> : null}
    />
  );
  /* POTS tab: its sections, POTS settings and the first-run cards (goals, medicines). The tools
     this build has decide what "What would help?" and POTS settings offer (POTS_SHOWS). */
  const potsDay = potsDate && potsDate < todayIso ? potsDate : todayIso;
  const potsConditions = Array.isArray(regAnswers?.conditions) ? regAnswers.conditions : [];
  const POTS_SHOWS = ["test", "fluid", "sym", "meds", "move"];
  const potsView = (
    <PotsScreen onBack={() => setPotsOpen(false)} pots={pots} setPots={setPotsLog} locked={!potsOk} potsSec={potsSec} setPotsSec={setPotsSec} shows={POTS_SHOWS} preg={stage === "preg"} storageDriver={storageDriver}
      sections={potsOk ? {
        today: <PotsToday pots={pots} setPots={setPotsLog} day={potsDay} todayIso={todayIso} setDay={setPotsDate} ping={ping} stage={stage} stageName={stageName} checkin={entryOn(potsDay)} symMap={stage === "preg" ? GSYM : symMap} conditions={potsConditions} onStandTest={() => { setPotsSec("stand"); setPotsFocus("stand"); }} onReport={() => setPotsSec("report")} storageDriver={storageDriver} syncDay={syncDay} />,
        report: <PotsReport pots={pots} setPots={setPotsLog} stage={stage} stageName={stageName} todayIso={todayIso} ping={ping} firstName={firstName} checkin={potsCheckin} checkinLabels={stage === "preg" ? GSYM : symMap} starts={ins.startsNow} locale={typeof navigator !== "undefined" ? navigator.language : "en-US"} onHandoff={holdLock} />,
        patterns: <PotsPatterns pots={pots} stage={stage} stageName={stageName} todayIso={todayIso} starts={ins.startsNow} checkin={potsCheckin} wearData={wearOn ? wearData : NO_ROWS} connected={wearOn ? potsWearConnected : NO_ROWS} />,
        stand: <StandSection pots={pots} setPots={setPotsLog} stage={stage} todayIso={todayIso} ping={ping} running={potsRun} focus={potsFocus === "stand"} onFocused={potsFocused} cyc={potsCyc}
          onStart={() => setPotsRun({ kind: "test", id: null, phase: "safety", phaseStart: Date.now(), standAt: null, done: [], interrupt: null })} />,
        move: <MovePlan pots={pots} setPots={setPotsLog} stage={stage} todayIso={todayIso} ping={ping} focus={potsFocus === "move"} onFocused={potsFocused}
          onStart={() => setPotsRun({ kind: "session", id: null, day: todayIso, phase: "setup", phaseStart: Date.now(), plan: null, paused: null, pausedMs: 0 })} />,
      } : {}}
      settings={potsOk ? ({ headRef, onBack }) => <PotsSettings pots={pots} setPots={setPotsLog} stage={stage} stageName={stageName} conditions={potsConditions} ping={ping} shows={POTS_SHOWS} today={todayIso} headRef={headRef} onBack={onBack} /> : null}
      setupCards={potsOk ? [
        { id: "goals", title: "Any goals from your clinician?", skip: { label: "No goals yet, just track", big: true },
          body: (saveRef) => <GoalSheet setup pots={pots} setPots={setPotsLog} units={pots.settings.units} conditions={potsConditions} preg={stage === "preg"} today={todayIso} saveRef={saveRef} /> },
        { id: "meds", title: "Any POTS medicines or supports?", skip: { label: "Skip, add later" }, body: (saveRef) => <MedSetup setPots={setPotsLog} saveRef={saveRef} /> },
      ] : []} />
  );
  /* Running takeover (design 3.3-7): while a stand test or a guided movement session runs, the
     runner is the page — its single <main> with one h1 — instead of the header chips, the tab bar
     and the tab content (the wordmark stays). Stop or finishing are the only ways out, so a tab
     switch, Settings, a restore, a wipe or a stage change can't happen mid-test or mid-session. */
  if (potsRun && potsOk) {
    return (
      <Shell {...shell} toast={toast}>
        <header className="mast"><span className={`mark${orgUi.joined ? " orgmark" : ""}`}>{orgUi.logo && <img className="orglogo" src={orgUi.logo} alt="" width={24} height={24} />}<span className="orgname">{orgUi.name}</span><span className="sub">{orgUi.tag}</span></span></header>
        {potsRun.kind === "session"
          ? <SessionRunner run={potsRun} setRun={setPotsRun} pots={pots} setPots={setPotsLog} stage={stage} todayIso={todayIso} ping={ping}
              onEnd={() => { setPotsRun(null); setPotsSec("move"); setPotsFocus("move"); }} />
          : <StandRunner run={potsRun} setRun={setPotsRun} pots={pots} setPots={setPotsLog} stage={stage} todayIso={todayIso} ping={ping} cyc={potsCyc}
              onEnd={() => { setPotsRun(null); setPotsSec("stand"); setPotsFocus("stand"); }} />}
      </Shell>
    );
  }
  /* You (calm R2): her stage (the "· change" button moved here from the header), Settings, modules, the care shelf. */
  const changeStage = () => { if (endQuiet && endStep == null) { setEndStep("after"); return; } setEndStep(null); setLeftPreg(stage === "preg"); setPots(resetPregClearance); setStage(null); setOb({ step: 0, preg: null, age: null, per: null, vms: null }); setWelcome(""); };
  changeStageRef.current = changeStage;
  const modRows = modulesFor(stage, stageName).map((m) => (m.id === "pots"
    ? { id: "pots", name: m.name, short: m.short, on: potsTab }
    : { id: m.id, name: m.name, short: m.short, on: isModuleOn({ modules }, m.id), onToggle: () => { const on = !isModuleOn({ modules }, m.id); setModules((cur) => setModuleOn({ modules: cur }, m.id, on, { day: todayIso }).modules); ping(on ? `${m.name} module on` : `${m.name} module off. What you logged is kept`); } }));
  const segViews = viewsOf(curNavTab, navOpts);
  const navLabel = localTabs(TABS).find((x) => x.id === curNavTab)?.label || "Home";
  /* The "+" log sheet (calm R2): each item opens the view that holds its logger and puts focus on it (pendingFocus,
     tried in order). Quick mode's card becomes the full form for this visit (the same "more detail"), so symptom chips
     and the 0–10 mood scale are on screen. Items without a logger here are not offered: Period in pregnancy, Sleep
     in pregnancy (its form has no sleep row), Move without the POTS movement plan. */
  /* ---------- Body → Logs (calm R4, lib/bodylog.js): the day being logged (today, or the day picked on the strip, which
     is the existing "Fixing up" edit), its rows, the quick actions and the logger sheets. ---------- */
  const logDay = editDate || todayIso;
  const openSheet = (kind, day = logDay) => { setLogOpen(false); setBodySheet({ kind, day }); };
  const closeSheet = () => setBodySheet(null);
  const focusSel = (sels) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const hit = sels.map((q) => (typeof q === "string" ? document.querySelector(q) : document.querySelector(q.click))).find(Boolean);
    if (!hit) return;
    if (sels.some((q) => typeof q !== "string" && document.querySelector(q.click) === hit)) { hit.click(); return; }
    hit.scrollIntoView?.({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" }); hit.focus({ preventScroll: true });
  }));
  const goLogger = (id) => {
    if (id === "symptoms") { fullForm(); focusSel(['.chips[role="group"] button.chip']); }
    else if (id === "flow") { setShowBody(true); focusSel(["#bodypanel button", "button[aria-controls=\"bodypanel\"]"]); }
    else if (id === "fert") focusSel([".fertsigns button"]);
    else if (id === "mood" && logDay === todayIso) { pendingFocus.current = ['.moodbtn[aria-pressed="true"]', ".moodbtn", ".viewpanel main h1"]; showView("mind", { head: true }); } // calm R5: today's mood is the Mind check-in
    else if (id === "mood") { fullForm(); focusSel(['input.slider[aria-label^="Mood,"]']); }
    else if (id === "note") focusSel(["#day-note", { click: "button.addnote" }]);
    else if (id === "more") focusSel(["#daymore button[aria-pressed=\"true\"]", "#daymore button", "button[aria-controls=\"daymore\"]"]);
    else openSheet(id);
  };
  const lastMoveType = (() => { const ks = Object.keys(bodyLog).filter((k) => bodyLog[k].move).sort(); const mv = ks.length ? bodyLog[ks[ks.length - 1]].move : null; return mv ? mv[mv.length - 1].type : "walk"; })();
  const units = unitsOf(bodyPrefs, typeof navigator !== "undefined" ? navigator.language : "");
  const logEntry = entryOn(logDay) || null;
  // A day counts as logged on the strip by its body log. Meal notes from before the Meals feature was withdrawn
  // (2026-12-23) are kept in storage but never count or show.
  const bodyHas = (iso) => !!bodyLog[iso] && Object.keys(bodyLog[iso]).some((k) => k !== "meals");
  /* Task B: Body opens with a small "Devices" button (connect or disconnect any time) and, when readings exist, the
     Glucose card (lib/glucose.js glucoseCard, in her unit). */
  const glucoseModel = glucoseCard(glucoseLog, todayIso, units.glucoseUnit);
  const bodyDevices = FEATURES.deviceSync || FEATURES.wearables ? (
    <>
      <p className="bodydevices"><button type="button" className="ghostbtn bodydevbtn" aria-haspopup="dialog" onClick={openDevices}><Icon name="watch" size={16} />Devices</button></p>
      {glucoseModel && <GlucoseCard m={glucoseModel} extra={<ShopLink category="glucose" label="Blood sugar options" />} />}
    </>
  ) : null;
  const logTop = (
    <>{bodyDevices}<BodyLog
      actions={stage === "preg"
        ? [{ id: "symptoms", label: "Log symptoms", icon: "pulse", tint: "body" }, { id: "sleep", label: "Sleep", icon: "moon", tint: "mind" }, { id: "move", label: "Move", icon: "move", tint: "body" }, { id: "meds", label: "Meds", icon: "pill", tint: "patterns" }].map((a) => ({ ...a, onClick: () => goLogger(a.id) }))
        : [{ id: "symptoms", label: "Log symptoms", icon: "pulse", tint: "body" }, { id: "flow", label: "Period", icon: "drop", tint: "body" }, fertOn ? { id: "fert", label: "Fertility signs", icon: "teststrip", tint: "mind" } : { id: "move", label: "Move", icon: "move", tint: "body" }, { id: "meds", label: "Meds", icon: "pill", tint: "patterns" }].map((a) => ({ ...a, onClick: () => goLogger(a.id) }))}
      strip={Array.from({ length: 7 }, (_, i) => { const iso = addDays(todayIso, i - 6); const d = new Date(iso + "T12:00:00"); return { iso, wd: fmtDate(d, { weekday: "narrow" }), dn: d.getDate(), long: fmtDate(d, { weekday: "long", month: "long", day: "numeric" }), today: iso === todayIso, sel: iso === logDay, logged: !!entryOn(iso) || bodyHas(iso) || Object.values(medLog[iso] || {}).some(Boolean) }; })}
      onPickDay={(iso) => { if (iso === logDay) return; if (iso === todayIso) endEdit(); else startEdit(iso); }}
      title={logDay === todayIso ? "Today's log" : `Log for ${fmt(logDay)}`}
      rows={logRows({ moodDay: moodLog[logDay] || null, preg: stage === "preg", entry: logEntry, day: bodyDay(bodyLog, logDay), medDay: medLog[logDay] || null, meds, pcosOn: pcosHere, weightOn: bodyPrefs.weightOn, symLabel: (id) => (stage === "preg" ? GSYM[id] : symMap[id] || ALL_SYM[id] || id), periodDay: stage === "preg" ? 0 : periodDayOf(days, logDay, isPeriodDay) })}
      onRow={goLogger} meds={meds} medDay={medLog[logDay] || null}
      onToggleMed={(mid) => savedIf(setMedLog((l) => ({ ...l, [logDay]: { ...(l[logDay] || {}), [mid]: !(l[logDay] || {})[mid] } })))}
      weightOff={!bodyPrefs.weightOn} onWeightOn={() => openSheet("weight")}
    /></>
  );
  const sheetDay = bodySheet?.day || todayIso;
  const sheetWord = sheetDay === todayIso ? "today" : `on ${shortDay(sheetDay)}`;
  const bodySheetView = !bodySheet ? null
    : bodySheet.kind === "kicks" ? (stage === "preg" ? <KickSheet kicks={kicksToday} onKick={addKickToday} onUndo={undoKickToday} run={kickRun} onStart={startKickRun} onStop={stopKickRun} sessions={kickSessions} onClose={closeSheet}
        onLog={() => { closeSheet(); showView("today", { head: true }); }} /> : null)
    : bodySheet.kind === "sleep" ? <SleepSheet day={sheetDay} dayWord={sheetWord} log={bodyLog} onSet={(h) => savedIf(setBodyLog((l) => setSleepH(l, sheetDay, h)))} onClose={closeSheet} />
    : bodySheet.kind === "move" ? <MoveSheet day={sheetDay} dayWord={sheetWord} log={bodyLog} lastType={lastMoveType} onClose={closeSheet}
        onAdd={(m) => { const r = addMove(bodyLog, sheetDay, m); if (r.ok) { setBodyLog(r.log); ping(`Movement added: ${m.min} min`); } else ping("That's as many as one day holds"); }}
        onRemove={(mid) => setBodyLog((l) => removeMove(l, sheetDay, mid))} />
    : bodySheet.kind === "meds" ? <MedsSheet day={sheetDay} dayWord={sheetWord} todayIso={todayIso} meds={meds} medDay={medLog[sheetDay] || null} onClose={closeSheet}
        onToggle={(mid) => savedIf(setMedLog((l) => ({ ...l, [sheetDay]: { ...(l[sheetDay] || {}), [mid]: !(l[sheetDay] || {})[mid] } })))}
        onAdd={(m) => { setMeds((x) => [...x, { id: Date.now(), ...m }]); ping("Added to your list"); }}
        onRemove={(mid) => setMeds((x) => x.filter((m) => m.id !== mid))} />
    : bodySheet.kind === "weight" ? <WeightSheet day={sheetDay} dayWord={sheetWord} log={bodyLog} unit={units.weightUnit} on={bodyPrefs.weightOn} onClose={closeSheet}
        onUnit={(u) => setBodyPrefs((p) => ({ ...cleanBodyPrefs(p), weightUnit: u }))}
        onSave={(text, u) => { const r = setWeight(bodyLog, sheetDay, text, u); if (r.ok) { setBodyLog(r.log); if (String(text).trim()) setBodyPrefs((p) => ({ ...cleanBodyPrefs(p), weightOn: true })); ping(String(text).trim() ? "Weight saved on this device" : "Weight cleared"); closeSheet(); } return r; }}
        onOff={() => { setBodyPrefs((p) => ({ ...cleanBodyPrefs(p), weightOn: false })); ping("Weight is off your log. What you saved is kept"); closeSheet(); }} />
    : bodySheet.kind === "pcos" ? <PcosSheet day={sheetDay} dayWord={sheetWord} todayIso={todayIso} log={bodyLog} labs={labs} units={units} onClose={closeSheet}
        onToggle={(pid) => savedIf(setBodyLog((l) => togglePcos(l, sheetDay, pid)))}
        onAddLab={(x) => { const r = addLab(labs, x); if (r.ok) { setLabs(r.labs); ping("Added on this device"); } return r; }}
        onRemoveLab={(lid) => setLabs((x) => removeLab(x, lid))}
        onUnit={(pref, u) => setBodyPrefs((p) => ({ ...cleanBodyPrefs(p), [pref]: u }))} />
    : null;
  const fullForm = () => { if (quickMode && !expanded && !editDate && stage !== "preg") { setDraft((d) => foldQuick(d, stage)); setExpanded(true); } };
  const pickLog = (id) => {
    setLogOpen(false);
    const at = (view, sel) => { pendingFocus.current = sel; showView(view, { head: true }); };
    if (id === "symptoms") { fullForm(); at("today", ['.chips[role="group"] button.chip', ".viewpanel main h1"]); }
    else if (id === "period") { setShowBody(true); at("today", ["#bodypanel button", ".viewpanel main h1"]); }
    else if (id === "sleep" && stage === "preg") openSheet("sleep");
    else if (id === "sleep") { if (stage === "peri") fullForm(); at("today", [".viewpanel button.pill[aria-pressed]", ".viewpanel main h1"]); } // peri's quick card asks sleep itself and hides the pill row
    else if (id === "mood") at("mind", ['.moodbtn[aria-pressed="true"]', ".moodbtn", ".viewpanel main h1"]); // calm R5: the Mind check-in
    else if (id === "note") { at("today", ["#day-note", { click: "button.addnote" }]); }
    else if (id === "meds" || id === "move" || id === "pcos") openSheet(id);
    else if (id === "kicks" && stage === "preg") openSheet("kicks", todayIso); // the kick counter, always for today
  };
  /* ---------- Mind (calm R5, lib/mind.js): Today (check-in, next practice, which one helped), Practices, Journey ---------- */
  const plan = planLive;
  // Task 3: every practice is free; "Pro is on" (a purchase or the proDev test build) is now read from aiEvidence.
  const proOn = can("aiEvidence", plan);
  /* ---------- Cyra's weekly write-up and chat (calm R8) ----------
     Offered only with the ai flag, a server and Pro (aiOffer); each runs only while her switch is on. The summary is
     built on this device (lib/aiSummary.js), proved by checkSummary, shown verbatim in "What Cyra will send", and
     posted as that same object only when she taps Send. A red-flag chat question is answered here and never sent. */
  const offer = aiOffer({ flag: FEATURES.ai, server: hasServer(), canWeekly: can("aiPatternReports", plan), canChat: can("aiChat", plan) });
  const checkAi = () => {
    if (!online) { setAiState("offline"); return; }
    if (aiState === "ready" || aiState === "checking" || aiState === "unset") return;
    setAiState("checking");
    aiStatus().then(setAiState);
  };
  const summaryNow = () => buildSummary({
    stage, stageName, entries: stage === "preg" ? Object.entries(pregLog || {}).map(([date, e]) => ({ ...e, date })) : ins.sorted,
    bodyLog, moodLog, labs, includeLabs: aiPrefs.labs, pcosOn: pcosHere, experiments, todayIso, cuts: endCuts,
  });
  const setAiPref = (k, on) => {
    setAiPrefs((p) => cleanAiPrefs({ ...p, [k]: on }));
    if (!on && k === "chat") { setAiChat([]); setAiNote((n) => ({ ...n, chat: null })); }
    if (!on && k === "weekly") { setAiWeekly(null); setAiNote((n) => ({ ...n, weekly: null })); }
    if (k === "labs") ping(on ? "Lab values will be included in what you preview" : "Lab values left out");
    else ping(on ? `${k === "chat" ? "Chat" : "Weekly write-up"} on. Nothing is sent until you tap Send.` : `${k === "chat" ? "Chat off. Its messages on this device were cleared." : "Weekly write-up off. The write-up on this device was cleared."}`);
  };
  const prepareAi = (kind, question = "", then = null) => {
    setAiNote((n) => ({ ...n, [kind]: null }));
    if (kind === "chat" && RED_FLAGS.test(question)) {
      setAiChat((c) => cleanAiChat([...c, { role: "me", text: question, kind: "local" }, { role: "cyra", text: AI_COPY.urgentLocal, kind: "urgent" }]));
      then?.();
      return;
    }
    // A guest has no account, and Pro's AI needs one: said here, before anything is prepared or sent (lib/guest.js).
    if (guest === "in") { setAiNote((n) => ({ ...n, [kind]: GUEST_COPY.ai })); return; }
    const s = summaryNow();
    if (checkSummary(s).length) { setAiNote((n) => ({ ...n, [kind]: AI_COPY.refused })); return; }
    setAiSendOpen({ kind, body: kind === "chat" ? chatBody({ summary: s, question, history: aiChatNow }) : weeklyBody(s), lines: summaryLines(s), then });
  };
  const sendAi = async () => {
    const o = aiSendOpen;
    if (!o || aiBusy || !aiPrefs[o.kind] || !offer[o.kind] || checkSummary(o.body.summary).length) return;
    setAiSendOpen(null); setAiBusy(o.kind);
    const r = await aiSend(o.kind, o.body, signinRef.current?.token || null);
    setAiBusy(null);
    if (!r.ok) {
      if (r.why === "unset") setAiState("unset");
      const limitLine = o.kind === "chat" ? AI_COPY.limitChat : AI_COPY.limitWeekly;
      setAiNote((n) => ({ ...n, [o.kind]: r.why === "unset" ? AI_COPY.notSetUp : r.why === "busy" ? AI_COPY.tooMany : r.why === "signin" ? AI_COPY.signin : r.why === "pro" ? AI_COPY.proPaid : r.why === "limit" ? (r.budget ? AI_COPY.limitBudget(r.resetsOn) : limitLine(r.limit, r.resetsOn)) : AI_COPY.noAnswer }));
      if (r.why === "limit") setAiLeft((l) => ({ ...l, [o.kind]: { used: r.limit, limit: r.limit } }));
      return;
    }
    const d = r.data || {};
    if (d.usage && d.usage.kind === o.kind) setAiLeft((l) => ({ ...l, [o.kind]: { used: Number(d.usage.used) || 0, limit: Number(d.usage.limit) || 0 } }));
    if (o.kind === "weekly") {
      if (typeof d.writeup !== "string" || !d.writeup.trim()) { setAiNote((n) => ({ ...n, weekly: AI_COPY.noAnswer })); return; }
      setAiWeekly(cleanAiWeekly({ writeup: d.writeup, ask: d.ask_your_doctor || null, day: todayIso }));
      focusSel(["#ai-writeup .aiout"]);
    } else {
      if (typeof d.answer !== "string" || !d.answer.trim()) { setAiNote((n) => ({ ...n, chat: AI_COPY.noAnswer })); return; }
      setAiChat((c) => cleanAiChat([...c, { role: "me", text: o.body.question }, { role: "cyra", text: d.answer, ...(d.urgent ? { kind: "urgent" } : {}), ...(d.ask_your_doctor ? { ask: d.ask_your_doctor } : {}) }]));
      o.then?.();
    }
  };
  /* Ask with evidence (Task 3): a red-flag question is answered here and never sent; otherwise "What Solia Health will
     send" shows the exact body (her question, and the summary only if she ticked it) and nothing goes until Send. */
  const ev = evidenceOffer({ flag: FEATURES.ai, server: hasServer(), pro: can("aiEvidence", plan) });
  const prepareEvidence = (question, include) => {
    setEvNote(null);
    if (RED_FLAGS.test(question)) { setEvOut({ question, answer: EVIDENCE_COPY.urgentLocal, urgent: true, sources: [] }); return; }
    if (guest === "in") { setEvNote(GUEST_COPY.ai); return; } // a guest has no account; nothing is sent
    const s = include ? summaryNow() : null;
    if (s && checkSummary(s).length) { setEvNote(AI_COPY.refused); return; }
    const body = evidenceBody(question, s);
    setEvSendOpen({ body, lines: [["Your question", body.question], ...EVIDENCE_COPY.sendLines(!!s), ...(s ? summaryLines(s) : [])] });
  };
  const sendEvidence = async () => {
    const o = evSendOpen;
    if (!o || evBusy || !ev.open) return;
    setEvSendOpen(null); setEvBusy(true); setEvOut(null);
    const r = await askEvidence(o.body, signinRef.current?.token || null);
    setEvBusy(false);
    if (!r.ok) {
      if (r.why === "limit") setAiLeft((l) => ({ ...l, evidence: { used: r.limit, limit: r.limit } }));
      setEvNote(r.why === "unset" ? EVIDENCE_COPY.notSetUp : r.why === "busy" ? EVIDENCE_COPY.tooMany : r.why === "offline" ? EVIDENCE_COPY.offline : r.why === "nosources" ? EVIDENCE_COPY.noSources : r.why === "signin" ? EVIDENCE_COPY.signin : r.why === "pro" ? EVIDENCE_COPY.proPaid : r.why === "limit" ? (r.budget ? EVIDENCE_COPY.limitBudget(r.resetsOn) : EVIDENCE_COPY.limit(r.limit, r.resetsOn)) : EVIDENCE_COPY.noAnswer);
      return;
    }
    const d = r.data || {};
    if (d.usage && d.usage.kind === "evidence") setAiLeft((l) => ({ ...l, evidence: { used: Number(d.usage.used) || 0, limit: Number(d.usage.limit) || 0 } }));
    if (d.refused) { setEvNote(EVIDENCE_COPY.refused); return; }
    if (d.urgent) { setEvOut({ question: o.body.question, answer: d.answer || EVIDENCE_COPY.urgentLocal, urgent: true, sources: [] }); return; }
    const sources = cleanSources(d.sources);
    if (typeof d.answer !== "string" || !d.answer.trim() || !sources.length) { setEvNote(EVIDENCE_COPY.noSources); return; }
    setEvOut({ question: o.body.question, answer: d.answer, sources });
  };
  const evidenceCard = (id, seed = null) => (ev.shown ? <EvidenceCard id={id} seed={seed} onSeeded={() => setAskSeed(null)} open={ev.open} onPro={() => setProOpen(true)} summaryOk={stage != null} busy={evBusy} out={evOut} note={evNote} left={aiLeft.evidence ? EVIDENCE_COPY.left(aiLeft.evidence) : null} onPrepare={prepareEvidence} /> : null);
  const store = STORE;
  const onRestore = async () => { const r = await restorePurchases(store); if (r.ok) { setProOwnedNow(r.owned); startStore(STORE).then(takeStore); } ping(r.line); };
  // After a purchase, ask the store again: a yearly plan starts in its free trial, so Pro's AI waits for the first payment.
  const onOwnedNow = (o, paid = false) => { setProOwnedNow(o); setProPaidNow(o === true && paid === true); startStore(STORE).then(takeStore); };
  const buzz = !isNative() ? null : hasPlugin("Haptics") ? () => { Haptics.impact({ style: "LIGHT" }).catch(() => {}); } : typeof navigator !== "undefined" && typeof navigator.vibrate === "function" ? () => { try { navigator.vibrate(30); } catch { /* no vibration here */ } } : null;
  const moodToday = moodLog[todayIso] || {};
  // Every tap that saves on the spot says so (owner request 2026-11-12): the same short line each time. A refused save
  // (free week over, App.jsx guardLog) returns false and says nothing; the plans sheet explains instead.
  const savedIf = (r) => { if (r !== false) ping(SAVED_LINE); };
  /* Patterns (calm R6): built only while the view shows (R5: per-view work stays lazy). */
  const patternsView = () => {
    const cards = rankCards([
      stage === "peri" && !isMeno ? spreadCard({ variability: ins.variability, lens: cyc.lens6 || [] }) : null,
      ...(found ? sleepCards(found.links) : []), ...(found ? cycleCards(found.links) : []),
      ...(pcosHere ? pcosCards({ entries: ins.checkins, bodyLog, todayIso, lens: (cyc.lens6 || []).map((x) => x.len) }) : []),
      ...(signals ? wearCards({ nightly: signals.nightly, base: signals.base, entries: ins.checkins, moodLog, topSym: ins.counts[0] || null, energyId: ENERGY_ID, todayIso }) : []),
      ...trialCards({ meds, scoreOn, usual: usualOf(sixty || []), todayIso }),
      stage === "periods" ? topCard(ins.counts[0]) : null,
    ].filter(Boolean));
    const wk = reviewWeek(todayIso);
    const exS = settle(experiments, todayIso);
    const running = runningOn(exS, todayIso);
    const lf = lastFinished(exS, wk.from);
    const weekly = {
      week: wk,
      counts: countWords(weekCounts({ entries: ins.checkins, moodLog, bodyLog, practiceLog, from: wk.from, to: wk.to })),
      notes: [...(signals && signals.review ? [signals.review] : []), ...cards.filter((c) => c.status === "supported" && c.kind !== "marker").slice(0, 2).map((c) => c.sentence)],
      running, skipped: exS.skip === wk.key,
      offer: running ? null : pickExperiment({ signals: weekSignals({ entries: ins.checkins, moodLog, bodyLog, from: wk.from, to: wk.to }), pcosOn: pcosHere, state: exS, weekKey: wk.key, todayIso }),
      last: lf && experimentOf(lf.id) ? { x: experimentOf(lf.id), target: lf.target, done: lf.days.length, fu: experimentFollowUp(lf, { entries: ins.checkins, moodLog, bodyLog }) } : null,
    };
    const body = bodyRing(sixty || []), mind = mindRing(moodLog, todayIso);
    // Pro "What's affecting me" (lib/affecting.js): built only with Pro, so the locked card never reads her log
    const insightsPro = can("insightsPlus", planLive);
    const affect = insightsPro ? affectingModel({ entries: ins.sorted, ids: symIds, labels: symMap, stage, stageName, todayIso, moodLog, bodyLog, meds, medLog, pcosOn: pcosHere, cuts: endCuts }) : null;
    const hero = heroModel({ stage, isMeno, pred, predWhy, todayIso, lastPeriodIso: isMeno ? lastPeriodDay(ins.sorted) : null, pcosOn: pcosHere, quiet: endQuiet });
    const cycleLine = hero.kind === "cycle" ? `${hero.center.toLowerCase()} of this cycle, counted from your last logged period start.` : hero.kind === "meno" ? `${hero.center} ${hero.sub}.` : null;
    return (
      <PatternsScreen ins={ins} symIds={symIds} symMap={symMap} scoreScale={scoreScale} isMeno={isMeno} todayIso={todayIso} potsOn={potsTab && potsOk} popIso={justSaved}
        onGo={goTab} onAsk={(q) => { setAskQ(q); goTab("ask"); runAsk(q); }} onPots={potsTab ? () => openPots() : null} fert={ttc && fertOn ? { unit: tempUnit } : null}
        timeline={isMeno ? null : cycleTimeline({ rows: cyc.rows, current: cyc.current, sorted: ins.sorted, expected: pred ? pred.center : null, pcosOn: pcosHere, todayIso })}
        rings={{ body, mind, hero: { title: hero.kind === "cycle" || hero.kind === "long" ? "Cycle" : hero.kind === "meno" ? "Last period" : "Today", value: hero.value, center: hero.center, sub: hero.sub }, inputs: ringInputs({ body, mind, cycle: cycleLine }) }}
        cards={cards} checked={found ? found.checked : []} weekly={weekly}
        trends={trendSeries({ entries: ins.sorted, bodyLog, todayIso, fertOn, tempUnit, wear: wearOn && wearData.length ? wearData.filter((m) => m && typeof nightSkips[m.date] !== "string") : null })}
        onStart={(id) => { setExperiments((s) => startExperiment(s, id, todayIso)); ping("Experiment started. Tick the days you do it on Home."); focusSel([".wrexp"]); }}
        onSkip={() => { setExperiments((s) => skipWeek(s, wk.key)); ping("Skipped for this week"); focusSel([".wrexp"]); }}
        onPractice={(id) => openPractice(id)} onPro={() => setProOpen(true)}
        aiEvidence={evidenceCard("ai-evidence-p")}
        openKey={patOpen.current}
        affecting={<AffectingCard pro={insightsPro} model={affect} onPro={() => setProOpen(true)} />}
        aiWriteUp={offer.weekly && aiPrefs.weekly ? <WriteUpCard status={online ? aiState : "offline"} last={aiWeeklyNow} busy={aiBusy === "weekly"} note={aiNote.weekly} left={aiLeft.weekly ? AI_COPY.leftWeekly(aiLeft.weekly) : null} onCheck={checkAi} onPrepare={() => prepareAi("weekly")} /> : null}
        aiWriteUpFirst={!!aiWeeklyNow?.writeup}
        historyLabel={isMeno ? "Calendar" : "History"}
        onHistory={() => showView(isMeno ? "cal" : "cycles")}
        onReport={(pdf) => { pendingFocus.current = pdf ? ["button.route.primary", ".viewpanel main h1"] : [".viewpanel main h1"]; showView("report", { head: true }); }} />
    );
  };
  const openPractice = (id, need = null) => { const pr = practiceOf(id); if (!pr) return; setLogOpen(false); setPracticeOpen({ id, need }); };
  /* The Mind views are built only while one of them is showing (functions, called in the render below), so the rest of
     the app (the POTS stand test's tick, say) re-renders no slower for them. */
  const mindView = () => (
    <MindTodayScreen eyebrow={dateEyebrow(todayIso)} day={moodToday}
      onMood={(v) => savedIf(setMoodLog((l) => setMoodDay(l, todayIso, { mood: v })))}
      onTag={(id) => savedIf(setMoodLog((l) => toggleFeeling(l, todayIso, id)))}
      onLevel={(k, v) => savedIf(setMoodLog((l) => setMoodDay(l, todayIso, { [k]: v })))}
      next={(() => { const n = nextPractice({ day: moodToday, hour: new Date().getHours(), log: practiceLog }); return n ? { ...n, practice: localPractice(n.practice) } : n; })()} onOpen={openPractice} onMore={() => showView("practices", { head: true })}
      runs={runsOn(practiceLog, todayIso).map((r) => ({ ...r, title: localPractice(practiceOf(r.p))?.title || r.p }))}
      onHelped={(rid, v) => setPracticeLog((l) => setHelped(l, rid, l.find((r) => r.id === rid)?.helped === v ? null : v))} />
  );
  /* Task C: Shop by need. Categories in her order, matched here on the device (stage, Trying to conceive, menopause, the
     PCOS module, a connected glucose sensor); the owner's affiliate links from src/config/affiliates.json; an employer
     build's allow-list. The contextual links open the sheet on one category. */
  const shopNow = shopFor(SHOP_LIVE ? shopCatalog : null, { apiBase: API_BASE, affiliates: AFFILIATES, images: SHOP_IMAGES, signed: SHOP_REVIEWED.signed });
  // 2026-11-19 (lib/shopTaps.js): the anonymous tap count; only in a build with a server and the shop, and only while her switch is on.
  const shopCats = shopCategories({ stage, ttc, pcos: pcosHere, glucose: glucoseOn });
  // After a pregnancy ended: no pregnancy or fertility products, saved ones included, until she is trying to conceive or pregnant.
  const shopShown = shopQuiet(pregEnd, { stage, ttc }) ? quietShop({ categories: shopCats, items: shopNow.items, allow: orgUi.partnerIds || null }) : { categories: shopCats, allow: orgUi.partnerIds || null };
  const shopTapsNow = tapsOn({ live: SHOP_LIVE, on: shopTapsOn });
  const shopProps = { shop: shopNow, live: shopNow.source === "live", taps: shopTapsNow, tapsAsk: SHOP_LIVE ? { on: shopTapsOn, set: (on) => { setShopTapsOn(on); ping(on ? FLOW_COPY.shopTapsOnSaid : FLOW_COPY.shopTapsOffSaid); } } : null, onTap: (id) => { sendShopTap(id, { live: SHOP_LIVE, on: shopTapsOn, base: API_BASE }); }, categories: shopShown.categories, allow: shopShown.allow };
  const shopCtx = FEATURES.shop ? { openCategory: (c) => openShop(c) } : null;
  const closeShop = () => {
    const back = shopFrom.current; shopFrom.current = null;
    setShopPage(null);
    requestAnimationFrame(() => {
      if (back && back.isConnected) { back.focus({ preventScroll: false }); return; }
      const h = document.querySelector(".viewpanel h1"); if (h) { if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1"); h.focus(); }
    });
  };
  // What a product card can do, the same on the Shop page and in a Library topic.
  const shopActs = {
    saved: shopSaved,
    onSave: (id) => { const on = !shopSaved.includes(id); setShopSaved((l) => toggleSaved(l, id)); ping(on ? HERO_COPY.savedSaid : HERO_COPY.unsavedSaid); },
    onTry: (s) => { setMeds((m) => [...m, { id: Date.now(), name: `${s.brand} ${s.name}`, kind: shelfKind(s), started: todayIso }]); ping(shelfKind(s) === "care" ? "Added to What I'm trying" : "Added — your days before and after will be compared"); },
  };
  const shopView = shopPage && FEATURES.shop ? (
    <ShopPage key={shopPage.at} {...shopProps} initial={shopPage.cat} onBack={closeShop}
      hero={shopHero({ stage, ttc, isMeno, pred, categories: shopProps.categories })} {...shopActs} />
  ) : null;
  /* The Library (spec §3.5r): her stage's topics only, drawn from the bundled text and her own log. Its products are the
     Shop's catalogue entries under the Shop's rules (off with the Shop, an employer's list, quiet after a pregnancy
     ended), without a server image, so opening a topic asks no server for anything. A tool opens the real screen. */
  const toCard = (key, more = []) => { showView("patterns", { head: true }); patOpen.current = key; pendingFocus.current = [`[data-key="${key}"] .patview`, ...more, "#learn-h", ".viewpanel main h1"]; };
  const toLog = (...sels) => { showView("today", { head: true }); pendingFocus.current = [...sels, ".viewpanel main h1"]; };
  /* For a control whose panel opens a few frames after the view (Home's "More for today"), or sits in a folded group (You's
     cards; opened with the group's own button): wait for it, up to half a second, then bring it into view with focus. */
  const landOn = (sel) => {
    const until = Date.now() + 500;
    const look = () => {
      const el = document.querySelector(sel), fold = el?.closest(".bodypanel[hidden]");
      if (fold) [...document.querySelectorAll("button[aria-controls]")].find((b) => b.getAttribute("aria-controls") === fold.id)?.click();
      if (!fold && el && el.offsetParent !== null) { requestAnimationFrame(() => { el.scrollIntoView?.({ block: "center" }); el.focus({ preventScroll: true }); }); return; }
      if (Date.now() < until) requestAnimationFrame(look);
    };
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(look)));
  };
  // One way in for each of lib/library.js LIBRARY_PLACES (library.test.mjs checks the two lists match).
  const libPlaces = {
    flow: () => pickLog("period"),
    note: () => pickLog("note"),
    "symptom-list": () => { fullForm(); toLog({ click: '.chiphead button[aria-controls="sym-sheet"]' }); },
    fertility: () => toLog(".fertsigns button"),
    "ovulation-test": () => toLog('[aria-labelledby="fert-opk-lab"] button', ".fertsigns button"),
    "pregnancy-test": () => toLog(".ptestrow button", ".fertsigns button"),
    "fertility-summary": () => { showView("patterns", { head: true }); pendingFocus.current = [".fertsum", ".viewpanel main h1"]; },
    "fertile-reminder": () => { openYouSection("you-checkins"); landOn("#cr-fertile-b"); },
    "period-reminder": () => { openYouSection("you-checkins"); landOn("#cr-period-b"); },
    calendar: () => showView("cal", { head: true }),
    cycles: () => showView("cycles", { head: true }),
    "home-cycle": () => { showView("home", { head: true }); pendingFocus.current = [".cw-dial", ".viewpanel h1"]; },
    sleep: () => openSheet("sleep", todayIso),
    move: () => openSheet("move", todayIso),
    mood: () => pickLog("mood"),
    connection: () => showView("connect", { head: true }),
    visits: () => { setShowAppts(true); showView("home", { head: true }); landOn("#home-appts input[type=\"date\"]"); },
    trying: () => { setShowMeds(true); showView("home", { head: true }); landOn("#home-meds input"); },
    questions: () => { showView("report", { head: true }); pendingFocus.current = ["#q-new", "#q-h", ".viewpanel main h1"]; },
    fatigue: () => { fullForm(); toLog('input.slider[aria-label^="Fatigue,"]'); },
    week: () => toLog(".pregwk .pwtitle .rsec", ".pregnodue button"),
    kicks: () => openSheet("kicks", todayIso),
    "heat-sleep": () => toCard("sleep:hf"),
    pcos: () => openSheet("pcos", todayIso),
    "test-results": () => { openSheet("pcos", todayIso); focusSel(["#pcos-sheet .labkinds button"]); },
    "cycle-length": () => toCard("pcos:pcos-cycle-length"),
    glucose: () => toLog("#body-glucose"),
  };
  const libGo = (target) => {
    const g = targetOf(target);
    if (!g) return;
    if (g.kind === "practice") { openPractice(g.arg); return; }
    if (g.kind === "open") { libPlaces[g.arg]?.(); return; }
    if (g.kind === "log") { fullForm(); toLog(`.chip[data-sym="${g.arg}"]`, 'button[aria-controls="sym-more"]', '.chips[role="group"] button.chip'); }
    else if (g.kind === "patterns") toCard(`cycle:${g.arg}`);
    else showView("report", { head: true });
  };
  const closeLibrary = () => {
    setLibPage(null);
    requestAnimationFrame(() => { const b = document.querySelector("#you-library button"); if (b) b.focus(); else document.querySelector(".viewpanel h1")?.focus(); });
  };
  const libView = libHere ? (
    <LibraryPageDoor open={libPage} setOpen={setLibPage} stage={endQuiet ? null : libraryStage({ stage, ttc })} stageName={stageName} pcos={pcosHere} meno={isMeno} readings={!!glucoseModel}
      entries={stage === "preg" ? { sorted: Object.keys(pregLog).sort().map((k) => ({ ...pregLog[k], date: k })), todayIso }
        : { sorted: ins.sorted, starts: isMeno ? [] : ins.startsNow, todayIso, pred, lens: isMeno ? [] : (cyc.lens6 || []).map((x) => x.len), pcosDays: pcosHere ? Object.keys(bodyLog).sort().map((k) => ({ date: k, pcos: bodyLog[k].pcos || [] })) : [], labs: pcosHere ? labs : [] }} explainers={learnFirst({ stage, ttc, meno: isMeno }).map(learnOf)} onLearn={openLearn}
      shop={FEATURES.shop ? { items: shopNow.items.filter((i) => !shopShown.allow || shopShown.allow.includes(i.id)), brands: shopNow.brands, taps: shopTapsNow, onTap: shopProps.onTap, ...shopActs } : null}
      onGo={libGo} onBack={closeLibrary} />
  ) : null;
  const youView = (
    <YouScreen orgCard={hasServer() ? <OrgCard org={org} onJoin={joinByCode} onLeave={leaveOrgNow} /> : null} page={isYouPage(curTab) ? curTab : null} onOpenPage={(v) => showView(v, { head: true })} onBack={backYou} planLabel={planNow.label} planKey={planNow.key}
      voice={voiceSupported() ? { on: practiceVoice, set: (on) => { setPracticeVoice(on === true); ping(on ? "Voice guide on" : "Voice guide off"); } } : null}
      onTour={() => { setGuide(replayGuide(todayIso)); setHomeStepSkip(null); goTab("home"); ping("Getting started is back on Home, and each screen will show its tip again."); }} trial={{ gateOn: TRIAL_GATE && !proOwnedNow, line: trialNow }} acct={acct} stage={stage} stageName={stageName} onChangeStage={changeStage} pregEnd={{ mode: stage === "preg" ? "offer" : pregEnd?.open && !pregEnd.open.hidden ? "after" : null, quiet: endQuiet, onOpen: () => setEndStep(stage === "preg" ? "confirm" : "after") }} modules={modRows} sp={settingsProps}
      pots={{ pots, onOn: potsOn, onOff: potsOff }} fertRow={fertRow} install={installOffer} planUnlocked={proOn} previewPro={DEV_FLAGS.proPreview === true} proOwned={proOwnedNow} storeReady={STORE.available} onPro={() => setProOpen(true)}
      ai={{ available: aiAvailable, on: askAI, set: setAskAI, askPro: askAiPro, aiWaiting: aiWaitsForPayment(planLive), offer, prefs: aiPrefs, setPref: setAiPref }} onRestore={onRestore} storeLine={store.line || (isNative() ? null : webPriceLine(webRefs(appCfg)))} refs={webRefs(appCfg)} language={pickerShown() ? { value: uiLocale, options: availableLocales(), set: (v) => setUiLocale(cleanLocale(v)) } : null}
      guest={guest === "in" ? { youLine: GUEST_COPY.youLine(guestNear({ start: guestStart, now: guestClock, seen: guestSeen }) ? guestWhen : null), story: guestStoryNow, createLabel: GUEST_COPY.create, onCreate: () => setCreateOpen(true) } : null}
      signMode={signMode} store={STORE} native={isNative()} promo={promoNow} onHidePromo={hidePromo} proUntil={proUntilNow} signedIn={signin ? { s: signin, required: REQUIRE_SIGNIN, onSignOut: signOutAccount, onDelete: deleteSignedInAccount, news: NEWS_LIVE ? { hasEmail: sessionHasEmail(signin), get: () => getNews(signin.token, { base: API_BASE }), put: (on) => putNews(signin.token, on, { base: API_BASE }), ping } : null } : null}
      usage={USAGE_LIVE ? { on: usageOn, set: setUsage, preview: () => usageBodyNow(previewAreas(usageDays, todayIso, usageHere)) } : null}
      account={ACCOUNTS_HERE ? { can: ACCOUNTS.available(), acct: cloudAccount.acct, sync: cloudSync, todayIso, onCreate: () => setAcctSheet("create"), onSignIn: () => setAcctSheet("signin"), onBackup: () => backupToCloud(), onSignOut: signOut, onDelete: deleteAccount, onUseBackup: resolveUseBackup, onKeepDevice: resolveKeepDevice, onPro: () => setProOpen(true) } : null}
      dataSources={SOURCES_HERE || sourcesModel.rows.length ? <DataSourcesCard m={sourcesModel} busy={wearBusy} onDevices={openDevices} onConnect={connectWear} onPause={pauseSource} onDisconnect={disconnectAny} onPrefer={preferSource} onDemo={setDemo} /> : null}
      partner={partnerShown ? <PartnerCard onOpen={() => setPartnerOpen(true)} /> : null}
      library={<LibraryEntryCard onOpen={() => setLibPage({ topic: null, tab: null })} />}
      learn={<LearnCard items={learnFor({ stage, ttc, meno: isMeno })} topics={medlineFor({ stage, ttc, meno: isMeno, pcos: pcosHere })} onOpen={openLearn} />}
      homeCards={{ ask: !askCardOff, setAsk: (on) => { setAskCardOff(!on); ping(on ? ASK_COPY.shown : ASK_COPY.hidden); } }}
      care={FEATURES.shop ? <ShopEntryCard onOpen={() => openShop(null)} taps={shopTapsNow} /> : null}
      help={<HelpCard items={helpItems({ trialGate: TRIAL_GATE, native: isNative(), server: hasServer(), wearables: FEATURES.wearables, deviceSync: FEATURES.deviceSync, accounts: ACCOUNTS_HERE })} canSend={hasServer()} onOpen={setFeedbackKind} supportEmail={SUPPORT_EMAIL} extra={appCfg?.helpLines || []} />} />
  );
  const practicesView = () => <PracticesScreen favs={practiceFavs} onOpen={openPractice} featured={{ practice: localPractice(practiceOf("slow")), need: "calm" }} />;
  const journeyView = () => {
    const stripNow = moodStrip(moodLog, [], todayIso, 35);
    const connDays = Object.keys(connLog || {}).sort();
    return (
    <JourneyScreen rows={moodByCycle(moodLog, stage === "preg" || isMeno ? [] : ins.startsNow || [], todayIso)} enough={stripNow.filter((d) => d.mood != null).length >= STRIP_MIN} sentence={stripSentence(stripNow, EMPTY_LINE)}
      journal={journal} jDraft={jDraft} setJDraft={setJDraft} fmt={fmt}
      onJournal={(t) => { const more = !!journal[todayIso]; setJournal((j) => ({ ...j, [todayIso]: j[todayIso] ? `${j[todayIso]}\n\n${t}` : t })); setJDraft(""); ping(more ? "Added to today's journal" : "Saved to your journal"); }}
      conn={{ line: connDays.length ? `Last logged ${fmt(connDays[connDays.length - 1])}. Private, on this device.` : "How connected you feel, not just sex. Private, on this device." }}
      onConnect={() => showView("connect", { head: true })}
      chat={offer.chat && aiPrefs.chat ? <ChatCard status={aiState} online={online} chat={aiChatNow} busy={aiBusy === "chat"} note={aiNote.chat} left={aiLeft.chat ? AI_COPY.leftChat(aiLeft.chat) : null} onCheck={checkAi} onPrepare={(q, clear) => prepareAi("chat", q, clear)} onClear={() => { setAiChat([]); ping("Chat cleared from this device"); }} seed={askSeed?.kind === "chat" ? askSeed : null} onSeeded={() => setAskSeed(null)} /> : null}
      evidence={evidenceCard("ai-evidence", askSeed?.kind === "evidence" ? askSeed : null)}
      ask={<AskScreen embedded org={orgUi} stage={stage} askQ={askQ} setAskQ={setAskQ} runAsk={runAsk} askBusy={askBusy} askOut={askOut} askAI={askAI} setAskAI={setAskAI} aiAvailable={aiAvailable} aiPro={askAiPro} aiWaiting={aiWaitsForPayment(planLive)} onPro={() => setProOpen(true)} potsOn={potsTab && potsOk} ping={ping} />} />
    );
  };
  const practiceSheet = practiceOpen && practiceOf(practiceOpen.id) ? (
    <PracticeSheet key={practiceOpen.id} practice={localPractice(practiceOf(practiceOpen.id))} need={practiceOpen.need}
      fav={practiceFavs.includes(practiceOpen.id)} onFav={() => { const on = !practiceFavs.includes(practiceOpen.id); setPracticeFavs((f) => toggleFav(f, practiceOpen.id)); ping(on ? "Added to your favourites" : "Removed from your favourites"); }}
      haptics={practiceHaptics} onHaptics={() => setPracticeHaptics((h) => !h)} buzz={buzz}
      voice={practiceVoice} onVoice={() => setPracticeVoice((v) => !v)}
      onRun={({ sec, done }) => { const rid = `r${Date.now().toString(36)}`; setPracticeLog((l) => addRun(l, { id: rid, p: practiceOpen.id, day: todayIso, sec, done })); return rid; }}
      onHelped={(rid, v) => setPracticeLog((l) => setHelped(l, rid, v))}
      onClose={() => setPracticeOpen(null)} />
  ) : null;
  const connView = <ConnectScreen relationship={relationship} setRelationship={setRelationship} conn={conn} setConn={setConn} intimacy={intimacy} setIntimacy={setIntimacy} after={after} setAfter={setAfter} connLog={connLog} setConnLog={setConnLog} todayIso={todayIso} stage={stage} ping={ping} />;
  // Connection is a sub-page of Journey (routes.js SUBPAGES): a way back above it.
  const connPage = <><button type="button" className="linkbtn subback" onClick={() => { pendingFocus.current = ["#journey-conn .connopen"]; showView("ask", { head: false }); }}><Icon name="arrow-right" size={14} className="flipx" />Journey</button>{connView}</>;

  return (
    <LearnContext.Provider value={openLearn}>
    <ShopContext.Provider value={shopCtx}>
    <Shell {...shell} toast={toast} repaint={repaint}>
      <header className="mast">
        <span className={`mark${orgUi.joined ? " orgmark" : ""}`}>{orgUi.logo && <img className="orglogo" src={orgUi.logo} alt="" width={24} height={24} />}<span className="orgname">{orgUi.name}</span><span className="sub">{orgUi.tag}</span></span>
        {/* Plan badge (2026-11-19): Pro, free week, guest and free never look the same; a tap opens the plans. Since
            2026-11-25 (docs/plans/critique-fixes.md Task 1) it is the ONE place every screen shows the plan or the free
            week: the header is brand, plan badge, Shop and settings, on one row (her name is in Home's greeting; the
            stage palette moved to You → App settings; whether counts are shared is on You → Privacy & your data). */}
        {stage && orgId === "cyra" && <button type="button" className="stagechip planbadge" data-plan={planNow.key} aria-label={planNow.say} title={planNow.say} onClick={() => setProOpen(true)}>{badgeLines(planNow.label).map((l, i) => <Fragment key={i}>{i ? " " : ""}<span className="pbl">{l}</span></Fragment>)}</button>}
        {/* Shop by need (2026-11-15): opens the Shop page on every main tab; a labelled pill since 2026-11-19 */}
        {stage && FEATURES.shop && <button ref={shopBtnRef} type="button" className="stagechip shoppill shopbtn" aria-current={shopPage ? "page" : undefined} aria-describedby={coachNow && !overPage ? "shop-coach-t" : undefined} onClick={() => (shopPage ? null : openShop(null))}><Icon name="bag" size={18} /><span>{SHOP_PAGE_COPY.headerLabel}</span></button>}
        {stage && <button ref={settingsBtnRef} className="stagechip icon" onClick={() => setShowSettings((s) => !s)} aria-label="Check-in settings" aria-expanded={showSettings} aria-controls="settings-sheet"><Icon name="sliders" size={18} /></button>}
        {updateRow}
        {/* The one-time hint under the Shop pill (in the page flow, so it never covers anything or traps focus). */}
        {stage && FEATURES.shop && coachNow && !overPage && curTab === "home" && <ShopCoach onClose={() => { setCoachNow(false); shopBtnRef.current?.focus({ preventScroll: true }); }} />}
      </header>

      {/* ============ APP ============ */}
      {settingsSheet}
      {/* ============ the current view, its segments, the nav and the log sheet (calm R2) ============
          The tabpanel is what the selected tab's aria-controls points at. Inside it: the segmented control when the tab
          hosts several views (a nav named "<Tab> views", buttons with aria-pressed), then the view, keyed so a switch
          remounts it (its fade-in runs once). Each view is a <main> with one h1; the panel carries no aria-labelledby
          (axe's region rule counts a labelled non-landmark wrapper as content outside a landmark). */}
      <div className="tabpanel" role="tabpanel" id={`panel-${curNavTab}`}>
        {segViews.length > 1 && (
          <nav className="subnav" aria-label={`${navLabel} views`}>
            <div className="seg subseg">
              {segViews.map(([id, l]) => <button key={id} type="button" className={`mc ${segmentOf(curTab) === id ? "on" : ""}`} aria-pressed={segmentOf(curTab) === id} onClick={() => showView(id, { head: false })}>{l}</button>)}
            </div>
          </nav>
        )}
        <div className="viewpanel" key={curTab}>
        {tip && tip.view === curTab && (
          <aside className="viewtip" aria-label="Tip for this screen">
            <p><b>Tip</b> {tip.text}</p>
            <button type="button" className="linkbtn" onClick={() => setTip(null)}>Got it</button>
          </aside>
        )}
        {potsPage && potsView}
        {shopView}
        {libView}
        {stage === "preg" ? (
          <>
            {pregIs("today") && (
              <PregTodayScreen onPots={potsTab ? () => openPots() : null} pregWeek={pregWeek} pregNow={pregNow} dueIso={dueIso} onAddDue={openDueDate} kickRun={editDate ? null : kickRun} onKickStart={startKickRun} onKickStop={stopKickRun} onKickUndo={undoKick} kickSessions={kickSessions} scoreMeter={scoreMeter} draft={draft} setDraft={setDraft} symMap={symMap} scaleSection={scaleSection} bodySection={bodySection} kicks={kicks} onKick={addKick} setPregLog={setPregLog} todayIso={todayIso} editDate={editDate} onEndEdit={endEdit} savedToday={savedToday} yesterdayIso={yesterdayIso} yesterdayLogged={yesterdayLogged} anyLogged={Object.keys(pregLog).length > 0} onEditDay={startEdit} symPrefs={symPrefs} setSymPrefs={setSymPrefs} dayNote={dayNote} setDayNote={setDayNote} scales={scales} odor={odor} bodyOdor={bodyOdor} ping={ping} research={FEATURES.counts && research} contribute={(entry, dateIso) => contribute([...eventsForDay("preg", entry), ...(entry.kicks > 0 ? ["kicks"] : [])], dateIso)} logTop={logTop} />
            )}
            {pregIs("cal") && (
              <PregCalendarScreen pregWeek={pregWeek} pregNow={pregNow} dueDate={dueDate} pregLog={pregLog} dayScore={scoreDay} scoreColor={scoreColor} scoreInk={scoreInk} scoreLabel={scoreLabel} todayIso={todayIso} pregSel={pregSel} setPregSel={setPregSel} onEdit={startEdit} ping={ping} />
            )}
            {pregIs("mile") && <MilestonesScreen pregWeek={pregWeek} dueDate={dueIso} todayIso={todayIso} appts={appts} setAppts={setAppts} onCalendar={addToCalendar} phone={isNative()} remind={planRemind} onRemind={setPlanReminders} />}
            {pregIs("mind") && mindView()}
            {pregIs("practices") && practicesView()}
            {pregIs("ask") && journeyView()}
            {pregIs("connect") && connPage}
            {pregIs("home") && homeView}
            {(pregIs("you") || (!overPage && isYouPage(pregTab))) && youView}
          </>
        ) : (
          <>
            {appIs("today") && (
              <TodayScreen onPots={potsTab ? () => openPots() : null} pred={pred} stage={stage} welcome={welcome} editDate={editDate} onEndEdit={endEdit} setDraft={setDraft} setSleepQ={setSleepQ} scoreMeter={scoreMeter} quickMode={quickMode} expanded={expanded} setExpanded={setExpanded} quickCheckin={quickCheckin} savedToday={savedToday} yesterdayIso={yesterdayIso} yesterdayLogged={yesterdayLogged} onEditDay={startEdit} symPrefs={symPrefs} setSymPrefs={setSymPrefs} dayNote={dayNote} setDayNote={setDayNote} symMap={symMap} draft={draft} sleepQ={sleepQ} scaleSection={scaleSection} bodySection={bodySection} todayIso={todayIso} editPeriod={editPeriod} setEditPeriod={setEditPeriod} scales={scales} flow={flow} disch={disch} odor={odor} bodyOdor={bodyOdor} days={days} setDays={setDays} onSaved={onSaved} ping={ping} setAppTab={setAppTab} research={FEATURES.counts && research} contribute={(entry, dateIso) => contribute(eventsForDay(stage, { ...entry, phase: pred?.phase, late: pred?.late }), dateIso)} fertSection={fertSection} moreSection={moreSection} moreForm={more} fert={fert} tempUnit={tempUnit} fertOn={fertOn} logTop={logTop} sleepHours={hoursText(bodyDay(bodyLog, logDay).sleepH ?? null) || null} onSleepHours={() => openSheet("sleep")} />
            )}
            {appIs("cal") && (
              <CalendarScreen pred={pred} predWhy={predWhy} cyc={cyc} onCycles={() => showView("cycles")} stage={stage} isMeno={isMeno} days={days} symIds={symIds} symMap={symMap} dayScore={scoreDay} scoreColor={scoreColor} scoreInk={scoreInk} scoreLabel={scoreLabel} todayIso={todayIso} selDay={selDay} setSelDay={setSelDay} onEdit={startEdit} fertOn={fertOn} tempUnit={tempUnit} ttc={!!ttc} />
            )}
            {appIs("cycles") && <CyclesScreen cyc={cyc} stage={stage} onUse={setCycleUse} stats={cycleStats({ sorted: ins.sorted, starts: ins.starts, cycles: ins.cycles, flags: cycleFlags })} pcosOn={pcosHere} lens={ins.lens} marks={signals ? signals.marks : null} ttc={ttc} />}
            {appIs("patterns") && patternsView()}
            {appIs("report") && <ReportScreen ins={ins} lens6={cyc.lens6} stage={stage} stageName={stageName} buildEmail={buildEmail} ping={ping} showTable={showTable} setShowTable={setShowTable} potsOn={potsTab && potsOk} todayIso={todayIso} appt={upcoming[0] || null} daysUntil={daysUntil} goTab={goTab} setShowAppts={setShowAppts} scoreOn={scoreOn} scoreColor={scoreColor} scheme={scheme} fert={ttc && fertOn ? { unit: tempUnit } : null} buildVisit={buildVisit} onHandoff={holdLock}
              questions={visitQuestions} setQuestions={setVisitQuestions}
              visitCard={({ picked }) => <ProviderReport pro={can("detailedReport", planLive)} onPro={() => setProOpen(true)} build={buildReport} picked={picked} accentHex={(stagePal || orgUi.theme).primary} ping={ping} onHandoff={holdLock} native={isNative()} pdfLeft={pdfLeft} pdfLimit={PLAN.pdfExportsPerMonth} onPdfMade={onPdfMade} todayIso={todayIso}
                onAddQuestion={(q) => { const r = addQuestion(visitQuestions, q); if (r.ok) { setVisitQuestions(r.list); ping("Question saved on this device"); } else ping(r.why === "full" ? "Your list is full. Remove a question to add another" : "That question is already on your list"); }} />} />}
            {appIs("mind") && mindView()}
            {appIs("practices") && practicesView()}
            {appIs("ask") && journeyView()}
            {appIs("connect") && connPage}
            {appIs("home") && homeView}
            {(appIs("you") || (!overPage && isYouPage(appTab))) && youView}
          </>
        )}
        </div>
      </div>
      <NavPill tabs={localTabs(TABS)} current={curNavTab} onSelect={selectTab} onPlus={() => setLogOpen(true)} plusExpanded={logOpen} panelId={(id) => `panel-${id}`} />
      {logOpen && <LogSheet items={localItems(logItems)} onPick={pickLog} onClose={() => setLogOpen(false)} onDevices={FEATURES.deviceSync || FEATURES.wearables ? () => { setLogOpen(false); openDevices(); } : null} onShop={FEATURES.shop ? () => { setLogOpen(false); openShop(null); } : null} />}
      {bodySheetView}
      {practiceSheet}
      {devicesOpen && <DevicesSheet {...devList} extra={FEATURES.shop ? <p className="learnrow-wrap devshop"><ShopLink category="wearables" label="Don't have a device? See options" /><ShopLink category="glucose" label="Glucose sensors: see options" /></p> : null} onClose={() => setDevicesOpen(false)} />}
      {/* 2026-11-19: You → Help & about's feedback sheet. One request, made by its Send button, with exactly the previewed payload;
          the sign-in token goes with it only when she turned on "It's OK to reply to me" (lib/feedback.js). */}
      {feedbackKind && hasServer() && (
        <FeedbackSheet kind={feedbackKind} build={BUILD_STAMP} platform={isNative() ? platform() : "web"} language={getLocale()} account={signin ? { email: signin.email } : null} onClose={() => setFeedbackKind(null)}
          onSend={async (payload) => { const r = await sendFeedback(payload, { base: API_BASE, token: signin?.token || null }); if (r.ok) { setFeedbackKind(null); ping(FEEDBACK_COPY.sent[payload.kind]); } return r; }} />
      )}
      {endSheet}
      {partnerOpen && partnerShown && <PartnerSheet prefs={partnerShare} setPrefs={setPartnerPrefs} pred={pred} ttc={ttc} phone={isNative()} onShare={sharePartner} onClose={() => setPartnerOpen(false)} />}
      {learnOpen && <LearnSheet id={learnOpen} onClose={() => setLearnOpen(null)} />}
      {orgOffer && orgOffer.slug !== orgId && <OrgJoinSheet offer={orgOffer} onJoin={joinOffered} onClose={() => setOrgOffer(null)} />}
      {proOpen && <ProSheet gateOn={TRIAL_GATE} report={stage !== "preg"} unlocked={proOn} owned={proOwnedNow} ai={offer.any} cloud={ACCOUNTS_HERE} store={STORE} native={isNative()} onOwned={onOwnedNow} aiWaiting={aiWaitsForPayment(planLive)} onRestore={onRestore} ping={ping} promo={promoNow} onHidePromo={hidePromo} until={proUntilNow} onCodeDone={() => startStore(STORE).then(takeStore)} refs={webRefs(appCfg)} freeDays={TRIAL_GATE && !proOwnedNow ? trialDaysLeft(trialStart || todayIso, todayIso) : 0} onClose={() => setProOpen(false)} />}
      {createOpen && (guest === "in" || (signMode === "optional" && !signin)) && <GuestCreateSheet sub={guest === "in" ? null : SIGNIN_COPY.sub} onClose={() => setCreateOpen(false)} step={{ mode: signMode, providers: signinCfg?.providers || {}, busy: socialBusy, signedIn: signin, onProvider: startSocial, onEmailStart: emailStart, onEmailVerify, onRetry: askSigninConfig, news: newsBox }} />}
      {trialSheet && !proOpen && <ProSheet gateOn={TRIAL_GATE} report={stage !== "preg"} trialOver unlocked={proOn} owned={proOwnedNow} ai={offer.any} cloud={ACCOUNTS_HERE} store={STORE} native={isNative()} onOwned={onOwnedNow} aiWaiting={aiWaitsForPayment(planLive)} onRestore={onRestore} ping={ping} promo={promoNow} onHidePromo={hidePromo} until={proUntilNow} onCodeDone={() => startStore(STORE).then(takeStore)} refs={webRefs(appCfg)} onClose={() => setTrialSheet(false)} />}
      {acctSheetView}
      {evSendOpen && <AiSendSheet kind="evidence" body={evSendOpen.body} lines={evSendOpen.lines} busy={evBusy} onSend={sendEvidence} onClose={() => setEvSendOpen(null)} />}
      {aiSendOpen && <AiSendSheet kind={aiSendOpen.kind} body={aiSendOpen.body} lines={aiSendOpen.lines} busy={!!aiBusy} onSend={sendAi} onClose={() => setAiSendOpen(null)} />}
    </Shell>
    </ShopContext.Provider>
    </LearnContext.Provider>
  );
}
