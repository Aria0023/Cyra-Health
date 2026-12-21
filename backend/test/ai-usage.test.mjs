import test from "node:test";
import assert from "node:assert/strict";
import { usageMeter, limitsFrom, trialLimitsFrom, budgetsFrom, budgetFor, requestCeiling, resetsOn, monthOf, DEFAULT_MONTHLY, TRIAL_MONTHLY, DEFAULT_BUDGET_USD, MAX_REQUEST } from "../src/modules/ai/usage.js";
import { TASKS } from "../src/modules/ai/tasks.js";
import { EVIDENCE_TOOL } from "../src/modules/ai/evidence.js";
import { DEFAULT_PRICES } from "../src/modules/ai/spend.js";

function memStore() {
  const c = {};
  const col = (n) => (c[n] ||= []);
  return {
    rows: c,
    async findOne(n, p) { return col(n).find(p) || null; },
    async find(n, p = () => true) { return col(n).filter(p); },
    async insert(n, d) { col(n).push({ ...d }); return d; },
    async update(n, p, patch) { let k = 0; for (const r of col(n)) if (p(r)) { Object.assign(r, patch); k++; } return k; },
  };
}
const req = (ip = "1.2.3.4", auth = null) => ({ ip, get: (h) => (h.toLowerCase() === "authorization" ? auth : undefined) });

test("defaults are 10 evidence, 40 chat, 4 weekly, 20 meal photos, 20 Ask AI answers; config can override within bounds", () => {
  assert.deepEqual(DEFAULT_MONTHLY, { evidence: 10, chat: 40, weekly: 4, meal: 20, ask: 20 });
  assert.deepEqual(limitsFrom({ evidence: 5, chat: -1, weekly: "x" }), { evidence: 5, chat: 40, weekly: 4, meal: 20, ask: 20 });
});

test("not paying yet: no AI by default; config.ai.trialMonthly can set a number within the same bounds", () => {
  assert.deepEqual(TRIAL_MONTHLY, { evidence: 0, chat: 0, weekly: 0, meal: 0, ask: 0 });
  assert.deepEqual(trialLimitsFrom(undefined), TRIAL_MONTHLY);
  assert.deepEqual(trialLimitsFrom({ chat: 3, meal: -1, weekly: 1.5 }), { evidence: 0, chat: 3, weekly: 0, meal: 0, ask: 0 });
});

test("spend budgets: $4 monthly, $1.60 yearly and grant; configurable; an unknown plan gets the lowest", () => {
  assert.deepEqual(DEFAULT_BUDGET_USD, { monthly: 4, annual: 1.6, grant: 1.6 });
  assert.deepEqual(budgetsFrom({ monthly: 5, annual: "2", grant: -1 }), { monthly: 5, annual: 1.6, grant: 1.6 });
  const b = budgetsFrom({});
  assert.deepEqual(["monthly", "annual", "grant", "unknown", "", undefined].map((p) => budgetFor(b, p)), [4, 1.6, 1.6, 1.6, 1.6, 1.6]);
});

test("one request's ceiling follows the calls' own max_tokens and max_uses, priced like the AI costs page", () => {
  assert.equal(MAX_REQUEST.chat.output, TASKS.chat.maxTokens); assert.equal(MAX_REQUEST.weekly.output, TASKS.weekly.maxTokens); assert.equal(MAX_REQUEST.ask.output, TASKS.ask.maxTokens);
  assert.equal(MAX_REQUEST.evidence.searches, EVIDENCE_TOOL.max_uses); assert.equal(MAX_REQUEST.evidence.output, 8000); assert.equal(MAX_REQUEST.meal.output, 4000);
  // $4 / $20 per million input / output tokens, $10 per 1000 searches
  assert.equal(requestCeiling("evidence", DEFAULT_PRICES).toFixed(4), "0.3300");
  assert.equal(requestCeiling("chat", DEFAULT_PRICES).toFixed(4), "0.1040");
  assert.equal(requestCeiling("meal", DEFAULT_PRICES).toFixed(4), "0.0960");
  assert.equal(requestCeiling("ask", DEFAULT_PRICES).toFixed(4), "0.0880");
});

test("resetsOn is the first day of next UTC month", () => {
  assert.equal(resetsOn(Date.UTC(2026, 10, 15)), "2026-12-01");
  assert.equal(resetsOn(Date.UTC(2026, 11, 31, 23)), "2027-01-01");
  assert.equal(monthOf(Date.UTC(2026, 10, 15)), "2026-11");
});

test("a signed-in account is stopped at its limit; only commits count; counts are per month", async () => {
  let now = Date.UTC(2026, 10, 15);
  const store = memStore();
  const who = async (r) => (r.get("authorization") === "Bearer ok" ? { acct: { id: "acct1" } } : null);
  const m = usageMeter({ store, who, signinReady: () => true, limits: { evidence: 2, chat: 1, weekly: 1 }, clock: () => now });
  const r = req("1.1.1.1", "Bearer ok");
  const a = await m.check(r, "evidence"); assert.equal(a.ok, true);
  await m.check(r, "evidence"); // checked but not committed: does not count
  assert.deepEqual(await a.commit(), { kind: "evidence", used: 1, limit: 2, resetsOn: "2026-12-01" });
  await (await m.check(r, "evidence")).commit();
  const over = await m.check(r, "evidence");
  assert.equal(over.ok, false); assert.equal(over.status, 429);
  assert.deepEqual(over.body, { error: "monthly-limit", kind: "evidence", used: 2, limit: 2, resetsOn: "2026-12-01" });
  assert.equal((await m.check(r, "chat")).ok, true, "each kind has its own allowance");
  const u = await m.usage(r);
  assert.deepEqual(u.usage.evidence, { used: 2, limit: 2 });
  assert.deepEqual(store.rows.ai_usage, [{ id: "acct1:2026-11", evidence: 2 }], "counts only, keyed by account and month");
  now = Date.UTC(2026, 11, 1);
  assert.equal((await m.check(r, "evidence")).ok, true, "a new month starts again");
});

test("signed out on a server with sign-in: 401 sign-in-required; nothing stored", async () => {
  const store = memStore();
  const m = usageMeter({ store, who: async () => null, signinReady: () => true });
  const g = await m.check(req(), "chat");
  assert.equal(g.status, 401); assert.deepEqual(g.body, { error: "sign-in-required" });
  assert.equal((await m.usage(req())).status, 401);
  assert.equal(store.rows.ai_usage, undefined);
});

test("no sign-in on this server: counted in memory by address, never written", async () => {
  const store = memStore();
  const m = usageMeter({ store, who: async () => null, signinReady: () => false, limits: { evidence: 1, chat: 1, weekly: 1 } });
  await (await m.check(req("9.9.9.9"), "evidence")).commit();
  assert.equal((await m.check(req("9.9.9.9"), "evidence")).status, 429);
  assert.equal((await m.check(req("8.8.8.8"), "evidence")).ok, true, "another address has its own allowance");
  assert.equal(store.rows.ai_usage, undefined);
});

const usageOf = (input, output, searches = 0) => ({ input_tokens: input, output_tokens: output, server_tool_use: { web_search_requests: searches } });
const signedIn = (id = "acct1") => async (r) => (r.get("authorization") === "Bearer ok" ? { acct: { id } } : null);

test("not paying (free week, store trial): 402 pro-required before anything; usage reports a limit of 0 and plan trial", async () => {
  const store = memStore();
  const m = usageMeter({ store, who: signedIn(), signinReady: () => true, statusOf: async () => ({ paid: false, plan: "annual" }) });
  for (const k of ["evidence", "chat", "weekly", "meal", "ask"]) {
    const g = await m.check(req("1.1.1.1", "Bearer ok"), k);
    assert.equal(g.status, 402); assert.deepEqual(g.body, { error: "pro-required", kind: k });
  }
  const u = await m.usage(req("1.1.1.1", "Bearer ok"));
  assert.equal(u.plan, "trial"); assert.deepEqual(u.usage.chat, { used: 0, limit: 0 });
  assert.deepEqual(store.rows.ai_usage || [], [], "nothing stored");
});

test("paying: the paid caps; a lookup that throws counts as paying (never punish a payer)", async () => {
  const m = usageMeter({ store: memStore(), who: signedIn(), signinReady: () => true, statusOf: async () => { throw new Error("down"); } });
  const g = await m.check(req("1.1.1.1", "Bearer ok"), "chat");
  assert.equal(g.ok, true); g.end();
  const u = await m.usage(req("1.1.1.1", "Bearer ok"));
  assert.equal(u.plan, "paid"); assert.deepEqual(u.usage.chat, { used: 0, limit: 40 });
});

test("spend: what each billed call cost is added to her month's row (rounded to 0.0001); usage shows a share, never dollars", async () => {
  const store = memStore();
  const m = usageMeter({ store, who: signedIn(), signinReady: () => true, statusOf: async () => ({ paid: true, plan: "monthly" }), clock: () => Date.UTC(2026, 11, 21) });
  const g = await m.check(req("1.1.1.1", "Bearer ok"), "chat");
  await g.charge(usageOf(10_000, 5000)); // $0.04 + $0.10
  await g.commit(); g.end();
  assert.deepEqual(store.rows.ai_usage, [{ id: "acct1:2026-12", spend: 0.14, chat: 1 }]);
  const g2 = await m.check(req("1.1.1.1", "Bearer ok"), "evidence");
  await g2.charge(usageOf(12_345, 1, 1)); g2.end(); // a refusal is billed too: $0.04938 + $0.00002 + $0.01, not counted
  assert.equal(store.rows.ai_usage[0].spend, 0.1994); assert.equal(store.rows.ai_usage[0].evidence, undefined);
  const u = await m.usage(req("1.1.1.1", "Bearer ok"));
  assert.equal(u.budgetUsed, 0.05); assert.equal(u.plan, "paid");
  assert.doesNotMatch(JSON.stringify(u), /0\.1994|spend/);
});

test("budget: refused BEFORE the call when spend + running requests + this request's ceiling would pass it; capped is marked; a new month starts again", async () => {
  let now = Date.UTC(2026, 11, 21);
  const store = memStore();
  const m = usageMeter({ store, who: signedIn(), signinReady: () => true, statusOf: async () => ({ paid: true, plan: "annual" }), clock: () => now }); // $1.60
  await store.insert("ai_usage", { id: "acct1:2026-12", spend: 1.2 });
  const r = req("1.1.1.1", "Bearer ok");
  const over = await m.check(r, "evidence"); // 1.2 + 0.33 = 1.53 ≤ 1.6: allowed
  assert.equal(over.ok, true);
  const second = await m.check(r, "chat"); // 1.2 + 0.33 held + 0.104 > 1.6: refused while the first is running
  assert.equal(second.status, 429);
  assert.deepEqual(second.body, { error: "monthly-limit", reason: "budget", kind: "chat", used: 0, limit: 40, resetsOn: "2027-01-01" });
  assert.equal(store.rows.ai_usage[0].capped, 1);
  over.end();
  assert.equal((await m.check(r, "chat")).ok, true, "the held amount is freed when a request ends");
  await store.update("ai_usage", (x) => x.id === "acct1:2026-12", { spend: 1.55 });
  assert.equal((await m.check(r, "meal")).status, 429, "0.096 more would pass $1.60");
  assert.equal(await m.cappedIn("2026-12"), 1);
  now = Date.UTC(2027, 0, 1);
  assert.equal((await m.check(r, "meal")).ok, true, "a new month starts again");
});

test("budget by plan: monthly $4, yearly and grant $1.60, unknown the lowest", async () => {
  for (const [plan, spend, ok] of [["monthly", 3.6, true], ["monthly", 3.7, false], ["annual", 1.2, true], ["annual", 1.3, false], ["grant", 1.3, false], ["unknown", 1.3, false], ["unknown", 1.2, true]]) {
    const store = memStore();
    await store.insert("ai_usage", { id: `acct1:${monthOf(Date.now())}`, spend });
    const m = usageMeter({ store, who: signedIn(), signinReady: () => true, statusOf: async () => ({ paid: true, plan }) });
    assert.equal((await m.check(req("1.1.1.1", "Bearer ok"), "evidence")).ok, ok, `${plan} at $${spend}`);
  }
});

test("guests on a server with no sign-in: spend kept in memory only, with the lowest budget", async () => {
  const store = memStore();
  const m = usageMeter({ store, who: async () => null, signinReady: () => false });
  const g = await m.check(req("7.7.7.7"), "evidence");
  await g.charge(usageOf(0, 70_000)); g.end(); // $1.40
  assert.equal((await m.check(req("7.7.7.7"), "evidence")).status, 429);
  assert.equal(store.rows.ai_usage, undefined);
});

test("Ask's AI fallback (kind ask, 2026-12-21): counted (20 a month), within the spend budget, refused before it runs", async () => {
  const store = memStore();
  const m = usageMeter({ store, who: signedIn(), signinReady: () => true, statusOf: async () => ({ paid: true, plan: "annual" }), clock: () => Date.UTC(2026, 11, 21) });
  const r = req("1.1.1.1", "Bearer ok");
  const g = await m.check(r, "ask");
  await g.charge(usageOf(600, 900)); await g.commit(); g.end(); // $0.0024 + $0.018
  assert.deepEqual(store.rows.ai_usage, [{ id: "acct1:2026-12", spend: 0.0204, ask: 1 }]);
  await store.update("ai_usage", (x) => x.id === "acct1:2026-12", { spend: 1.52 }); // + 0.088 > 1.60
  const b = await m.check(r, "ask");
  assert.equal(b.status, 429);
  assert.deepEqual(b.body, { error: "monthly-limit", reason: "budget", kind: "ask", used: 1, limit: 20, resetsOn: "2027-01-01" });
  await store.update("ai_usage", (x) => x.id === "acct1:2026-12", { spend: 0, ask: 20 });
  const c = await m.check(r, "ask");
  assert.equal(c.status, 429); assert.equal(c.body.limit, 20); assert.equal(c.body.reason, undefined);
  assert.deepEqual((await m.usage(r)).usage.ask, { used: 20, limit: 20 });
});
