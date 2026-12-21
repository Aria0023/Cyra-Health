// Who is paying, and on which plan, for the AI allowance (usage.js).
//   2026-12-20 (owner decision): AI is for paying customers only. The 7-day free week and a store free trial ("trial" /
//   "intro" period) are not paying yet: no AI.
//   2026-12-21 (owner decision): no paying customer may cost more in AI than she brings in, so each account also has a
//   monthly AI spend budget by plan (usage.js budgetsFrom): the plan is read from her Pro entitlement's product.
//
// Paying = her account has an active Pro grant from the owner portal (subs_grants, subscriptions module: plan "grant"),
// OR RevenueCat says her account's Pro entitlement is active in a PAID period (period_type "normal";
// subscriptions/revenuecat.js proStatus: plan "monthly" | "annual" | "grant" | "unknown").
//
// What is sent: only her account number, to RevenueCat's API, which already holds it (the app logs in to RevenueCat with
// it while she is signed in, src/lib/purchase.js linkAccount). What is kept: the answer ({ paid, plan }) in this
// server's memory for ttlMs (10 minutes) so each AI request doesn't ask again; nothing is written to disk and nothing
// about it is logged. A restart clears it.
//
// Fail-safe, so a possibly-paying customer is never punished: without RevenueCat configured (REVENUECAT_SECRET_KEY and
// REVENUECAT_PROJECT_ID), or when the lookup fails or times out, the answer is { paid: true, plan: "unknown" }: the
// paying count caps, with the LOWEST spend budget (the yearly plan's), never unlimited. The portal's Readiness page says
// so (readiness()). A failed lookup is remembered for errorTtlMs (1 minute) so a RevenueCat outage doesn't slow every
// AI request.
import { RC_ENV } from "../subscriptions/revenuecat.js";

export const PRO_TTL_MS = 10 * 60_000;
const ERROR_TTL_MS = 60_000;
const MAX_CACHED = 20_000;
const UNKNOWN = Object.freeze({ paid: true, plan: "unknown" });
const LABEL = "AI for paying customers only";
const WHAT = "AI (Ask with evidence, the weekly write-up, chat and Meal photos) is for paying Pro customers only, within a monthly spend budget per plan. The server asks RevenueCat whether a signed-in account is in a paid Pro period, and on which plan; the free week and a store free trial get no AI.";

/** proChecker({ rc, store, clock }) → { status(accountId) → { paid, plan }, readiness() → a Readiness row }. */
export function proChecker({ rc = null, store = null, clock = Date.now, ttlMs = PRO_TTL_MS, errorTtlMs = ERROR_TTL_MS } = {}) {
  const cache = new Map(); // account id → { until, value }
  let lastError = null; // a fixed category (RcError.cat), never an account id

  async function granted(id, now) {
    if (!store) return false;
    try {
      return !!(await store.findOne("subs_grants", (r) => r && r.status === "granted" && Array.isArray(r.accountIds) && r.accountIds.includes(id) && (!r.expiresAt || Date.parse(r.expiresAt) > now)));
    } catch { return false; }
  }

  return {
    get configured() { return !!(rc && rc.configured); },
    async status(id) {
      const now = clock();
      if (await granted(id, now)) return { paid: true, plan: "grant" };
      if (!rc || !rc.configured) return UNKNOWN;
      const c = cache.get(id);
      if (c && c.until > now) return c.value;
      let value, until;
      try {
        const s = await rc.proStatus(id, now);
        value = { paid: !!(s.active && s.paid), plan: s.active ? s.plan : "unknown" }; until = now + ttlMs; lastError = null;
      } catch (e) {
        value = UNKNOWN; until = now + errorTtlMs; lastError = String(e?.cat || "RevenueCat could not be reached").slice(0, 80);
      }
      if (cache.size >= MAX_CACHED) for (const [k, v] of cache) if (v.until <= now || cache.size >= MAX_CACHED) cache.delete(k);
      cache.set(id, { until, value });
      return value;
    },
    /** The portal's Readiness row: whether AI really is limited to paying customers on this server. */
    readiness() {
      if (!rc || !rc.configured) {
        const missing = rc?.missing || [RC_ENV.key, RC_ENV.project];
        return { id: "ai-pro-only", label: LABEL, required: false, what: WHAT, status: "not-set-up", vars: [RC_ENV.key, RC_ENV.project].map((name) => ({ name, set: !missing.includes(name) })),
          detail: "Trial AI limits not active: RevenueCat not configured. Until it is, every signed-in account gets the paying customers' monthly AI allowance, with the yearly plan's (lowest) spend budget." };
      }
      if (lastError) return { id: "ai-pro-only", label: LABEL, required: false, vars: [], what: WHAT, status: "problem",
        detail: `The last RevenueCat check failed (${lastError}), so that account got the paying customers' allowance with the lowest spend budget. It is asked again within a minute.` };
      return { id: "ai-pro-only", label: LABEL, required: false, vars: [], what: WHAT, status: "ready", detail: "Each account's answer is remembered in this server's memory for 10 minutes; nothing is stored." };
    },
  };
}
