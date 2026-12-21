// Monthly AI allowance (owner decision 2026-11-15; counts lowered 2026-12-21): each person gets at most `limits[kind]`
// answers per calendar month (UTC). Defaults: 10 "Ask with evidence" questions, 40 chat messages, 4 weekly write-ups,
// 20 meal photos and 20 Ask AI answers (the "Also ask Solia Health's AI" fallback, its own kind "ask" since 2026-12-21)
// a month; config.ai.monthly overrides any of them.
//
// Paying customers only (owner decision 2026-12-20): those caps are for a signed-in account that is PAYING for Pro
// (proStatus.js: a paid RevenueCat period or an active portal grant). Any other signed-in account (the 7-day free week,
// a store free trial that hasn't charged yet) gets TRIAL_MONTHLY: none of anything by default (config.ai.trialMonthly
// may set a number per kind, same rules as limitsFrom). With 0 a request is refused with 402 { error: "pro-required",
// kind } before anything is sent; with a number above 0 the usual 429 "monthly-limit" applies at it. When the server
// can't tell (RevenueCat not set up, or its answer failed), the paying caps apply (proStatus.js, fail-safe).
//
// Spend budget (owner decision 2026-12-21: no paying customer may cost more in AI than she brings in): on top of the
// counts, each account has a monthly budget in US dollars by plan (config.ai.monthlyBudgetUsd, DEFAULT_BUDGET_USD):
//   monthly plan ($9.95; $8.46 after the store's 15%)  $4.00
//   yearly plan ($45.95 a year; $3.25 a month after 15%) $1.60
//   a portal Pro grant                                   $1.60 (the yearly budget)
//   unknown (RevenueCat not set up, or its answer failed; a guest on a server with no sign-in) $1.60, never unlimited
// Each budget is about half of what the plan nets, leaving room for hosting, email, refunds and store prices that differ
// by country and currency. What each answered request really cost is worked out from the API's reported usage with the
// same prices and math as the portal's AI costs page (spend.js costOf, config.ai.prices or an owner's edit) and added to
// her month's row as `spend` (USD, rounded to 0.0001). Before a request runs it is refused when spend so far, plus what
// her requests still running may cost, plus MAX_REQUEST's ceiling for this kind, would pass the budget: the same 429
// "monthly-limit" (with reason "budget") and the same calm "used up, starts again on <date>" line in the app. A refusal
// for the budget sets `capped: 1` on her row, so the portal can count (never list) the accounts that reached one.
//
// Who is counted:
//   - signed in (a valid Solia Health session token in Authorization: Bearer, checked by the accounts module): her
//     account id. Stored: one row per account per month in the "ai_usage" collection, { id: "<account>:<YYYY-MM>",
//     evidence, chat, weekly, meal, spend, capped } — counts and a dollar total only, never a question, an answer, a
//     photo or anything she logged. Deleted with the account.
//   - not signed in, on a server where sign-in is set up: refused with 401 "sign-in-required" (Pro AI needs an account).
//   - not signed in, on a server with no sign-in at all (demo), or with config.ai.signinRequired false (the smoke
//     tests only): counted in memory only, by the request
//     address hashed with a random salt that changes every month; nothing is written to disk and a restart clears it.
// Only a delivered answer counts toward the counts; every billed API call (also a refusal or a truncated answer) counts
// toward spend.
import crypto from "crypto";
import { costOf, usageTotals, DEFAULT_PRICES } from "./spend.js";

export const DEFAULT_MONTHLY = Object.freeze({ evidence: 10, chat: 40, weekly: 4, meal: 20, ask: 20 });
/** Not paying yet (free week, store free trial): no AI (owner decision 2026-12-20). */
export const TRIAL_MONTHLY = Object.freeze({ evidence: 0, chat: 0, weekly: 0, meal: 0, ask: 0 });
/** Monthly AI spend budget per account, USD, by plan (owner decision 2026-12-21; see the header). */
export const DEFAULT_BUDGET_USD = Object.freeze({ monthly: 4, annual: 1.6, grant: 1.6 });
/** A conservative ceiling for ONE request of each kind, in the units spend.js costOf reads: the output is the call's
    max_tokens (evidence.js 8000, meal.js 4000, tasks.js weekly, chat and ask 4000), the searches evidence's max_uses (5), and
    the input a generous allowance for the system prompt, her body (capped at 16 kB) and, for evidence, the search
    results. A long evidence search can continue (pause_turn) and cost more; what it really cost is still charged after. */
export const MAX_REQUEST = Object.freeze({
  evidence: Object.freeze({ input: 30_000, output: 8000, searches: 5 }),
  chat: Object.freeze({ input: 6000, output: 4000, searches: 0 }),
  weekly: Object.freeze({ input: 6000, output: 4000, searches: 0 }),
  meal: Object.freeze({ input: 4000, output: 4000, searches: 0 }),
  ask: Object.freeze({ input: 2000, output: 4000, searches: 0 }),
});
const r4 = (v) => Math.round(Number(v || 0) * 10_000) / 10_000;

export const monthOf = (ms) => new Date(ms).toISOString().slice(0, 7);
/** The first day of the next UTC month, YYYY-MM-DD. */
export function resetsOn(ms) {
  const d = new Date(ms);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10);
}

export function limitsFrom(cfg = {}, defaults = DEFAULT_MONTHLY) {
  const out = { ...defaults };
  for (const k of Object.keys(out)) {
    const v = Number(cfg?.[k]);
    if (Number.isInteger(v) && v >= 0 && v <= 100_000) out[k] = v;
  }
  return out;
}

/** config.ai.trialMonthly → the not-paying-yet allowance (TRIAL_MONTHLY unless set). */
export const trialLimitsFrom = (cfg = {}) => limitsFrom(cfg, TRIAL_MONTHLY);

/** config.ai.monthlyBudgetUsd → { monthly, annual, grant } in USD, each a number from 0 to 1000, else the default. */
export function budgetsFrom(cfg = {}) {
  const out = { ...DEFAULT_BUDGET_USD };
  for (const k of Object.keys(out)) {
    const v = cfg?.[k];
    if (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1000) out[k] = v;
  }
  return out;
}
/** The budget for a plan: "monthly" | "annual" | "grant"; anything else (unknown) gets the lowest, the yearly one. */
export const budgetFor = (budgets, plan) => (plan === "monthly" || plan === "grant" ? budgets[plan] : budgets.annual);
/** The most one request of `kind` may cost at `prices` (USD). */
export const requestCeiling = (kind, prices = DEFAULT_PRICES) => costOf(MAX_REQUEST[kind] || MAX_REQUEST.evidence, prices);

/**
 * meter.check(req, kind) → { ok: true, usage, commit() } | { ok: false, status, body }.
 * commit() adds one to the count after an answer was delivered and returns the new usage.
 * meter.usage(req) → { ok: true, usage: { evidence: {used, limit}, ... }, plan: "paid" | "trial", budgetUsed, resetsOn }
 *   | { ok: false, status, body }. budgetUsed: the share of her month's spend budget used, 0 to 1 (two decimals); never a
 *   dollar amount. Every `limit` is the one that really applies to her.
 * A passed check() also has charge(apiUsage) (adds what one billed API call cost to her month's spend) and end() (frees
 * what was set aside for this request; call it when the request is over, answered or not).
 * statusOf(accountId) → { paid, plan } (proStatus.js); without it every account is paying with an unknown plan.
 * prices() → the current prices (the portal's edit or config.ai.prices). Guests (a server with no sign-in) get `limits`
 * and the lowest budget.
 */
export function usageMeter({ store, who = null, signinReady = () => false, requireSignin = true, limits = DEFAULT_MONTHLY, trialLimits = TRIAL_MONTHLY, budgets = DEFAULT_BUDGET_USD, statusOf = null, prices = () => DEFAULT_PRICES, clock = Date.now } = {}) {
  let salt = crypto.randomBytes(16), saltMonth = monthOf(clock());
  const guests = new Map(); // sha256(salt + address) → { evidence, chat, weekly, meal, spend }
  const held = new Map(); // ident.id → USD set aside for requests still running (memory only)
  let chain = Promise.resolve(); // every write to a month's row, one at a time
  const guestKey = (ip) => {
    const m = monthOf(clock());
    if (m !== saltMonth) { salt = crypto.randomBytes(16); saltMonth = m; guests.clear(); }
    return crypto.createHash("sha256").update(salt).update(String(ip || "anon")).digest("base64url");
  };

  async function identify(req) {
    const w = who ? await who(req) : null;
    if (w) return { kind: "account", acct: w.acct.id, id: `${w.acct.id}:${monthOf(clock())}` };
    if (who && requireSignin && signinReady()) return null;
    return { kind: "guest", id: guestKey(req.ip) };
  }
  async function countsFor(ident) {
    if (ident.kind === "guest") return guests.get(ident.id) || {};
    return (await store.findOne("ai_usage", (r) => r.id === ident.id)) || {};
  }
  async function statusFor(ident) {
    if (ident.kind !== "account" || !statusOf) return { paid: true, plan: "unknown" };
    try { const s = await statusOf(ident.acct); return { paid: s?.paid !== false, plan: String(s?.plan || "unknown") }; } catch { return { paid: true, plan: "unknown" }; }
  }
  async function pricesNow() { try { return (await prices()) || DEFAULT_PRICES; } catch { return DEFAULT_PRICES; } }
  /** Adds `patch(row)`'s fields to her month's row (creating it), one write at a time. */
  const write = (ident, patch) => (chain = chain.then(async () => {
    const now = await countsFor(ident);
    const p = patch(now);
    if (ident.kind === "guest") guests.set(ident.id, { ...now, ...p });
    else if (now.id) await store.update("ai_usage", (r) => r.id === ident.id, p);
    else await store.insert("ai_usage", { id: ident.id, ...p });
    return { ...now, ...p };
  }).catch(() => { console.warn("[cyra] ai: a usage count could not be saved"); return null; }));
  const limitsOf = (st) => (st.paid ? limits : trialLimits);
  const view = (counts, lim) => Object.fromEntries(Object.keys(limits).map((k) => [k, { used: Number(counts[k]) || 0, limit: lim[k] }]));
  const signInRequired = { ok: false, status: 401, body: { error: "sign-in-required" } };

  return {
    limits, budgets,
    async check(req, kind) {
      const ident = await identify(req);
      if (!ident) return signInRequired;
      const st = await statusFor(ident);
      const limit = limitsOf(st)[kind];
      if (!st.paid && limit === 0) return { ok: false, status: 402, body: { error: "pro-required", kind } };
      await chain;
      const counts = await countsFor(ident);
      const used = Number(counts[kind]) || 0;
      const reset = resetsOn(clock());
      if (used >= limit) return { ok: false, status: 429, body: { error: "monthly-limit", kind, used, limit, resetsOn: reset } };
      const p = await pricesNow();
      const budget = budgetFor(budgets, st.plan), ceiling = requestCeiling(kind, p);
      const spent = (Number(counts.spend) || 0) + (held.get(ident.id) || 0);
      if (spent + ceiling > budget) {
        if (ident.kind === "account" && !counts.capped) await write(ident, () => ({ capped: 1 }));
        return { ok: false, status: 429, body: { error: "monthly-limit", reason: "budget", kind, used, limit, resetsOn: reset } };
      }
      held.set(ident.id, (held.get(ident.id) || 0) + ceiling);
      let open = true;
      const end = () => { if (!open) return; open = false; const v = (held.get(ident.id) || 0) - ceiling; if (v > 1e-9) held.set(ident.id, v); else held.delete(ident.id); };
      return {
        ok: true,
        charge(apiUsage) {
          const usd = r4(costOf(usageTotals(apiUsage), p));
          if (!(usd > 0)) return chain;
          return write(ident, (now) => ({ spend: r4((Number(now.spend) || 0) + usd) }));
        },
        async commit() {
          await write(ident, (now) => ({ [kind]: (Number(now[kind]) || 0) + 1 }));
          const now = await countsFor(ident);
          return { kind, used: Number(now[kind]) || 0, limit, resetsOn: reset };
        },
        end,
      };
    },
    async usage(req) {
      const ident = await identify(req);
      if (!ident) return signInRequired;
      const st = await statusFor(ident);
      await chain;
      const counts = await countsFor(ident);
      const budget = budgetFor(budgets, st.plan);
      const budgetUsed = budget > 0 ? Math.min(1, Math.round(((Number(counts.spend) || 0) / budget) * 100) / 100) : 1;
      return { ok: true, usage: view(counts, limitsOf(st)), plan: st.paid ? "paid" : "trial", budgetUsed, resetsOn: resetsOn(clock()) };
    },
    /** For the portal (counts only): how many accounts reached their spend budget in `month` (YYYY-MM). */
    async cappedIn(month) {
      return (await store.find("ai_usage", (r) => typeof r.id === "string" && r.id.endsWith(`:${month}`) && r.capped)).length;
    },
  };
}
