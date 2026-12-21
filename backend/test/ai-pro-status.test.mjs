/* Who is paying, for the AI allowance (ai/proStatus.js, subscriptions/revenuecat.js proStatus): paid / store trial /
   portal grant / RevenueCat not configured / RevenueCat failing / the 10-minute memory cache, against a stand-in for
   RevenueCat's v1 subscriber endpoint (REVENUECAT_API_BASE, the test hook the client already has). Then the real route:
   GET /api/ai/usage and POST /api/ai/meal for a store-trial account (402, nothing forwarded). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import express from "express";
import { JsonStore } from "../src/core/store.js";
import { revenueCat } from "../src/modules/subscriptions/revenuecat.js";
import { proChecker, PRO_TTL_MS } from "../src/modules/ai/proStatus.js";
import * as ai from "../src/modules/ai/index.js";

const FUTURE = "2099-01-01T00:00:00Z", PAST = "2020-01-01T00:00:00Z";
const sub = (product, period, { store = "app_store", expires = FUTURE } = {}) => ({ subscriber: { entitlements: { pro: { expires_date: expires, product_identifier: product } }, subscriptions: { [product]: { period_type: period, store, expires_date: expires } } } });
const ANSWERS = {
  acct_monthly_paid_00001: sub("solia_pro_monthly", "normal"),
  acct_annual_paid_000001: sub("solia_pro_annual", "normal"),
  acct_annual_trial_00001: sub("solia_pro_annual", "trial"),
  acct_intro_period_00001: sub("solia_pro_monthly", "intro"),
  acct_play_base_plan_001: sub("solia_pro_monthly:monthly-base", "normal", { store: "play_store" }),
  acct_rc_promo_grant_001: sub("rc_promo_pro_monthly", "normal", { store: "promotional" }),
  acct_expired_000000001: sub("solia_pro_monthly", "normal", { expires: PAST }),
  acct_no_entitlement_001: { subscriber: { entitlements: {}, subscriptions: {} } },
  acct_odd_shape_0000001: { subscriber: { entitlements: { pro: { expires_date: FUTURE, product_identifier: "something_else" } } } },
};

let calls = [], failing = false;
const srv = http.createServer((req, res) => {
  calls.push({ url: req.url, auth: req.headers.authorization });
  const id = decodeURIComponent(req.url.replace(/^\/v1\/subscribers\//, ""));
  if (failing) { res.statusCode = 500; return res.end("{}"); }
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(ANSWERS[id] || { subscriber: { entitlements: {}, subscriptions: {} } }));
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const ENV = { REVENUECAT_SECRET_KEY: "sk_test_ai_pro_status_000", REVENUECAT_PROJECT_ID: "proj_test1", REVENUECAT_API_BASE: BASE };
test.after(() => { srv.closeAllConnections(); return new Promise((r) => srv.close(r)); });

test("revenuecat.proStatus: paid only in a normal period; plan from the product (Google Play base plans too), promotional = grant", async () => {
  const rc = revenueCat({ env: ENV });
  const got = {};
  for (const id of Object.keys(ANSWERS)) got[id] = await rc.proStatus(id);
  assert.deepEqual(got, {
    acct_monthly_paid_00001: { active: true, paid: true, period: "normal", plan: "monthly" },
    acct_annual_paid_000001: { active: true, paid: true, period: "normal", plan: "annual" },
    acct_annual_trial_00001: { active: true, paid: false, period: "trial", plan: "annual" },
    acct_intro_period_00001: { active: true, paid: false, period: "intro", plan: "monthly" },
    acct_play_base_plan_001: { active: true, paid: true, period: "normal", plan: "monthly" },
    acct_rc_promo_grant_001: { active: true, paid: true, period: "normal", plan: "grant" },
    acct_expired_000000001: { active: false, paid: false, period: "none", plan: "unknown" },
    acct_no_entitlement_001: { active: false, paid: false, period: "none", plan: "unknown" },
    acct_odd_shape_0000001: { active: true, paid: true, period: "unknown", plan: "unknown" },
  });
  assert.ok(calls.every((c) => c.url.startsWith("/v1/subscribers/") && c.auth === `Bearer ${ENV.REVENUECAT_SECRET_KEY}`));
  await assert.rejects(rc.proStatus("x@y.z"), /not an account id/);
});

test("proChecker: paid / store trial / not subscribed; the answer is kept in memory for 10 minutes only", async () => {
  let now = Date.UTC(2026, 11, 21);
  const pro = proChecker({ rc: revenueCat({ env: ENV }), clock: () => now });
  calls = [];
  assert.deepEqual(await pro.status("acct_monthly_paid_00001"), { paid: true, plan: "monthly" });
  assert.deepEqual(await pro.status("acct_annual_trial_00001"), { paid: false, plan: "annual" });
  assert.deepEqual(await pro.status("acct_no_entitlement_001"), { paid: false, plan: "unknown" });
  assert.equal(calls.length, 3);
  await pro.status("acct_monthly_paid_00001"); await pro.status("acct_annual_trial_00001");
  assert.equal(calls.length, 3, "cached: RevenueCat isn't asked again");
  now += PRO_TTL_MS + 1;
  await pro.status("acct_monthly_paid_00001");
  assert.equal(calls.length, 4, "asked again after 10 minutes");
  assert.equal(pro.readiness().status, "ready");
});

test("proChecker: an active portal grant is paying (plan grant) without asking RevenueCat; an ended or revoked one isn't", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ai-pro-grant-"));
  const store = new JsonStore(dir);
  await store.insert("subs_grants", { id: "g1", status: "granted", accountIds: ["acct_annual_trial_00001"], expiresAt: FUTURE });
  await store.insert("subs_grants", { id: "g2", status: "granted", accountIds: ["acct_no_entitlement_001"], expiresAt: PAST });
  await store.insert("subs_grants", { id: "g3", status: "revoked", accountIds: ["acct_expired_000000001"], expiresAt: null });
  const pro = proChecker({ rc: revenueCat({ env: ENV }), store });
  calls = [];
  assert.deepEqual(await pro.status("acct_annual_trial_00001"), { paid: true, plan: "grant" });
  assert.equal(calls.length, 0);
  assert.deepEqual(await pro.status("acct_no_entitlement_001"), { paid: false, plan: "unknown" });
  assert.deepEqual(await pro.status("acct_expired_000000001"), { paid: false, plan: "unknown" });
  fs.rmSync(dir, { recursive: true, force: true });
});

test("proChecker fail-safe: not configured or failing → paying with an unknown plan (the lowest budget); Readiness says so", async () => {
  const off = proChecker({ rc: revenueCat({ env: {} }) });
  calls = [];
  assert.deepEqual(await off.status("acct_annual_trial_00001"), { paid: true, plan: "unknown" });
  assert.equal(calls.length, 0, "nothing is asked without a key");
  const row = off.readiness();
  assert.equal(row.status, "not-set-up"); assert.match(row.detail, /^Trial AI limits not active: RevenueCat not configured\./);
  assert.deepEqual(row.vars.map((v) => v.name), ["REVENUECAT_SECRET_KEY", "REVENUECAT_PROJECT_ID"]);

  let now = Date.UTC(2026, 11, 21);
  failing = true;
  const down = proChecker({ rc: revenueCat({ env: ENV }), clock: () => now });
  assert.deepEqual(await down.status("acct_annual_trial_00001"), { paid: true, plan: "unknown" });
  assert.equal(down.readiness().status, "problem");
  assert.doesNotMatch(JSON.stringify(down.readiness()), /acct_|sk_test/, "no account id, no key");
  failing = false;
  assert.deepEqual(await down.status("acct_annual_trial_00001"), { paid: true, plan: "unknown" }, "a failure is remembered for a minute");
  now += 61_000;
  assert.deepEqual(await down.status("acct_annual_trial_00001"), { paid: false, plan: "annual" });
  assert.equal(down.readiness().status, "ready");
});

test("the route: a store-trial account gets 402 pro-required and nothing goes to Anthropic; /usage reports limit 0 and plan trial", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ai-pro-route-"));
  const store = new JsonStore(dir);
  let forwarded = 0;
  const mock = http.createServer((req, res) => { forwarded++; res.statusCode = 500; res.end("{}"); });
  await new Promise((r) => mock.listen(0, "127.0.0.1", r));
  const ids = { "Bearer trial": "acct_annual_trial_00001", "Bearer paid": "acct_monthly_paid_00001" };
  const ctx = { config: { ai: { perMinute: 1000 } }, store, accountWho: async (req) => (ids[req.get("authorization")] ? { acct: { id: ids[req.get("authorization")] } } : null), accountSigninReady: () => true };
  const prev = { key: process.env.ANTHROPIC_API_KEY, base: process.env.ANTHROPIC_BASE_URL };
  process.env.ANTHROPIC_API_KEY = "sk-ant-unit-mock"; process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${mock.address().port}`;
  const app = express(); app.use(express.json());
  { const r = express.Router(); ai.mount(r, ctx, { rc: revenueCat({ env: ENV }) }); app.use(ai.basePath, r); }
  if (prev.key === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = prev.key;
  if (prev.base === undefined) delete process.env.ANTHROPIC_BASE_URL; else process.env.ANTHROPIC_BASE_URL = prev.base;
  const s = await new Promise((r) => { const x = app.listen(0, "127.0.0.1", () => r(x)); });
  const B = `http://127.0.0.1:${s.address().port}`;
  const photo = Buffer.alloc(600, 7); photo[0] = 0xff; photo[1] = 0xd8; photo[2] = 0xff; photo[3] = 0xe0;
  const r = await fetch(`${B}/api/ai/meal`, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer trial" }, body: JSON.stringify({ image: { media_type: "image/jpeg", data: photo.toString("base64") } }) });
  assert.equal(r.status, 402); assert.deepEqual(await r.json(), { error: "pro-required", kind: "meal" });
  assert.equal(forwarded, 0);
  const u = await (await fetch(`${B}/api/ai/usage`, { headers: { authorization: "Bearer trial" } })).json();
  assert.equal(u.plan, "trial"); assert.deepEqual(u.usage.evidence, { used: 0, limit: 0 }); assert.equal(u.budgetUsed, 0);
  const p = await (await fetch(`${B}/api/ai/usage`, { headers: { authorization: "Bearer paid" } })).json();
  assert.equal(p.plan, "paid"); assert.deepEqual(p.usage.chat, { used: 0, limit: 40 });
  // Ask's AI fallback follows the same rules (2026-12-21): trial → 402, nothing forwarded; signed out → 401
  const ask = (auth) => fetch(`${B}/api/ai/ask`, { method: "POST", headers: { "content-type": "application/json", ...(auth ? { authorization: auth } : {}) }, body: JSON.stringify({ question: "Why are my cramps worse some months?" }) });
  let a = await ask("Bearer trial");
  assert.equal(a.status, 402); assert.deepEqual(await a.json(), { error: "pro-required", kind: "ask" });
  assert.equal((await ask(null)).status, 401);
  assert.equal(forwarded, 0, "nothing went to Anthropic");
  // paying: forwarded once (the stand-in fails, so the written library answers: not counted, the spend nothing billed)
  a = await ask("Bearer paid");
  const body = await a.json();
  assert.equal(a.status, 200); assert.equal(body.provider, "rules"); assert.equal(body.degraded, true);
  assert.equal(forwarded, 1);
  assert.deepEqual(p.usage.ask, { used: 0, limit: 20 });
  assert.equal(typeof ctx.aiProOnly.readiness, "function");
  s.closeAllConnections(); mock.closeAllConnections();
  await new Promise((x) => s.close(x)); await new Promise((x) => mock.close(x));
  fs.rmSync(dir, { recursive: true, force: true });
});
