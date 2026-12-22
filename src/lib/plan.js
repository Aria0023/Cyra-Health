/* Entitlements (owner decision D1): the one place Cyra decides whether an optional paid feature is
   available. There is one plan on sale, "free", and no way to buy another yet: no paywall, no purchase code and no
   entitlement check over the network. Calm R5 (plan §7 "Premium (Pro)", which replaces D1's "never show upgrade UI"):
   gated parts carry a one-line "Pro" chip and a "See what Pro adds" sheet, never an interruption. Task 3 (2026-11-12):
   every practice is free (fullPractices is gone); Pro is AI with evidence: aiEvidence, aiPatternReports, aiChat. DEV_PRO_PLAN is the dev/QA unlock, chosen by
   planFor() only when the build's VITE_FEATURES names the dev flag proDev (or "all"). Calm R8: PRO_PLAN is what a store
   purchase unlocks (lib/purchase.js reports whether one is owned; in this version no store is connected, so nothing is
   ever owned and only proDev opens Pro). aiPatternReports gates Cyra's weekly write-up and aiChat the chat about her
   log (both also need the build's ai flag, a server and her own switch in You). This file imports nothing, stores nothing
   and sends nothing. pdfExportsPerMonth null means unlimited, and while it is null noteExport()
   returns null, so no count of her exports is kept. See docs/MONETIZATION.md.

   No screen reads this file yet. Where each entitlement will be checked (docs/MONETIZATION.md §3):
   pdfExport at the Report's PDF download (L9), cloudBackup together with the build's cloudBackup
   flag in the backup transport (L4), aiPatternReports reserved (nothing calls it while it is false),
   extraCustomisation not used (the favourites sheet is free core). Components never compare tier
   names: they ask can(feature), which says no to anything it doesn't know. */

/**
 * @typedef {Object} Plan
 * @property {string} tier the plan's name ("free"). Never compared by a screen.
 * @property {number|null} pdfExportsPerMonth PDF files per local calendar month; null = unlimited, 0 = none.
 * @property {boolean} aiPatternReports advanced AI pattern reports (per-report consent).
 * @property {boolean} extraCustomisation customisation beyond the free favourites and palettes.
 * @property {boolean} cloudBackup end-to-end-encrypted cloud backup and sync.
 * @property {boolean} aiEvidence "Ask with evidence" (Task 3): answers with numbered sources from PubMed, MedlinePlus, CDC, NIH,
 *   ACOG, WHO, NICE and others, through Solia Health's server (also needs the ai flag and a server). Every Mind practice is
 *   free since 2026-11-12, so there is no fullPractices any more.
 * @property {boolean} aiChat chat with Cyra's AI about her log (calm R8; previewed summary, her switch).
 * @property {boolean} aiAsk Ask's "Also ask Solia Health's AI when the library has no answer" (2026-12-21: paying Pro only;
 *   the written library's answers stay free).
 * @property {boolean} detailedReport the detailed part of the visit report (lib/providerReport.js; 2026-12-22, when the visit
 *   report replaced the free Appointment PDF and the Pro Detailed report): the 6-month, 12-month and All ranges, the
 *   month-by-month pages (lib/detailedReport.js detailedModel), the marked-taken counts and the suggested questions. The
 *   1- and 3-month visit report stays free and unlimited. Part of Pro, never a separate charge; it needs no server and
 *   no build flag, and sends nothing.
 * @property {boolean} historyImport "Bring your history" (components/ImportHistory.jsx) once the free week is over (owner decision
 *   2026-12-22). During the free week, and wherever the free-week gate is off, the import is open without it
 *   (lib/trial.js canImportHistory). It needs no server and sends nothing. Not one of the AI features.
 * @property {boolean} insightsPlus "What's affecting me" (2026-12-21, lib/affecting.js, docs/plans/pro-insights.md): deeper
 *   patterns on Patterns (cycle-timed, next-day links, what's changed lately) and the visit report's "Patterns worth
 *   discussing", worked out on the device. Part of Pro; no server, no build flag, nothing sent or stored.
 */
/**
 * How many PDF files were made in a month. Recorded only while a limit is configured.
 * @typedef {Object} ExportTally
 * @property {string} month local calendar month, YYYY-MM.
 * @property {number} n PDF files made in that month.
 */

/** @type {Readonly<Plan>} */
export const FREE_PLAN = Object.freeze({ tier: "free", pdfExportsPerMonth: null, aiPatternReports: false, extraCustomisation: false, cloudBackup: false, aiChat: false, aiEvidence: false, aiMealPhotos: false, aiAsk: false, detailedReport: false, insightsPlus: false, historyImport: false });
/** The plan this build runs on unless a dev unlock applies (planFor). */
export const PLAN = FREE_PLAN;
/** The dev/QA unlock (dev flag proDev): Pro's in-app parts on, with the free plan's PDF rule. cloudBackup on too (calm R9;
    it still needs the build's cloudBackup flag and a server, so QA tests the account against a local backend). */
export const DEV_PRO_PLAN = Object.freeze({ ...FREE_PLAN, tier: "pro-dev", aiPatternReports: true, extraCustomisation: true, aiChat: true, cloudBackup: true, aiEvidence: true, aiMealPhotos: true, aiAsk: true, detailedReport: true, insightsPlus: true, historyImport: true });
/** What a Pro purchase unlocks (calm R8). The basic PDF stays free and unlimited. Calm R9: cloudBackup (the optional
    account's encrypted backup, the first paid server feature: docs/MONETIZATION.md D3) is part of Pro; it also needs the
    build's cloudBackup flag and a server with the backup module (lib/cloudBackup.js). */
export const PRO_PLAN = Object.freeze({ ...FREE_PLAN, tier: "pro", aiPatternReports: true, extraCustomisation: true, aiChat: true, cloudBackup: true, aiEvidence: true, aiMealPhotos: true, aiAsk: true, detailedReport: true, insightsPlus: true, historyImport: true });
/** The AI parts of Pro: for paying customers only (owner decision 2026-12-20). Not part of the 7-day free week (which
    never opens a plan feature: lib/trial.js only lets her keep logging), and not part of a store free trial or intro
    offer until the first payment goes through (lib/purchase.js paidPro). The server checks the same (backend
    ai/proStatus.js, 402 "pro-required"). */
export const AI_FEATURES = Object.freeze(["aiPatternReports", "aiChat", "aiEvidence", "aiMealPhotos", "aiAsk"]);
/** Pro owned but not paid yet (a store free trial): everything in Pro but its AI. */
export const PRO_UNPAID_PLAN = Object.freeze({ ...PRO_PLAN, tier: "pro-unpaid", ...Object.fromEntries(AI_FEATURES.map((k) => [k, false])) });
/** The plan for this build's dev flags ({ proDev }), whether a store purchase of Pro is owned (`owned`, from
    lib/purchase.js; only a real true counts) and whether it is paid (`paid`, lib/purchase.js paidPro; only a real false
    holds AI back): DEV_PRO_PLAN when proDev is on, PRO_PLAN when owned and paid, PRO_UNPAID_PLAN when owned in a free
    trial, else PLAN. */
export const planFor = (devFlags = {}, owned = false, paid = true) => (devFlags && devFlags.proDev === true ? DEV_PRO_PLAN : owned === true ? (paid === false ? PRO_UNPAID_PLAN : PRO_PLAN) : PLAN);
/** Pro is on but its AI waits for the first payment (the line the Pro sheet shows: AI_WAITING in ProSheet.jsx). */
export const aiWaitsForPayment = (plan) => plan === PRO_UNPAID_PLAN;
export const PLAN_FEATURES = Object.freeze(["pdfExport", "aiPatternReports", "extraCustomisation", "cloudBackup", "aiChat", "aiEvidence", "aiMealPhotos", "aiAsk", "detailedReport", "insightsPlus", "historyImport"]);

/** Whether `feature` is available on `plan`. The PDF export is free core (off only when a plan
    allows 0); the paid extensions need an explicit true; anything else is false (fails closed).
    With a monthly PDF limit configured, also check exportsLeft(): can() does not count exports. */
export function can(feature, plan = PLAN) {
  switch (feature) {
    case "pdfExport": return plan.pdfExportsPerMonth !== 0;
    case "aiPatternReports":
    case "extraCustomisation":
    case "cloudBackup":
    case "aiChat":
    case "aiEvidence":
    case "aiMealPhotos":
    case "aiAsk":
    case "detailedReport":
    case "historyImport":
    case "insightsPlus": return plan[feature] === true;
    default: return false;
  }
}

/** This device's local calendar month, YYYY-MM. */
export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** PDF files already made this local month according to `tally`; anything unreadable counts as none. */
export function exportsUsed(tally, now = new Date()) {
  const ok = tally !== null && typeof tally === "object" && !Array.isArray(tally) && tally.month === monthKey(now) && Number.isInteger(tally.n) && tally.n > 0;
  return ok ? tally.n : 0;
}

/** PDF files left this month: null = unlimited (the free plan); 0 when the limit isn't a whole
    number ≥ 0 (fails closed); otherwise the limit minus what was used, never below 0. */
export function exportsLeft(tally, { plan = PLAN, now = new Date() } = {}) {
  const limit = plan.pdfExportsPerMonth;
  if (limit == null) return null;
  if (!Number.isInteger(limit) || limit < 0) return 0;
  return Math.max(0, limit - exportsUsed(tally, now));
}

/** The tally after one more PDF file: a new object, or null while exports are unlimited (then
    nothing is recorded at all). */
export function noteExport(tally, { plan = PLAN, now = new Date() } = {}) {
  if (plan.pdfExportsPerMonth == null) return null;
  return { month: monthKey(now), n: exportsUsed(tally, now) + 1 };
}
