// Unit tests for the anonymous usage counts (docs/plans/email-list-usage.md, Feature 2): the body is exactly
// { v, platform, version, plan, areas } (extra keys, wrong types, unknown areas, duplicates and too many refused, nothing
// counted); the message is never stored: only { day, key, n } totals for the receive day, written on a timer and at
// shutdown; 400 days kept; the owners' totals and CSV masked AFTER summing (9 → "fewer than 10", 10 → "10"); owner
// only; the production DATA_DIR guard; the rate limit; no IP address, header or body on disk or in the log.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import express from "express";
import { JsonStore } from "../src/core/store.js";
import * as accounts from "../src/modules/accounts/index.js";
import * as shop from "../src/modules/shop/index.js";
import * as usage from "../src/modules/usage/index.js";
import { cleanDaily, keysOf, mergeDays, mask, totals, AREAS } from "../src/modules/usage/index.js";

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 11, 17, 9, 30);
const OK = { v: 1, platform: "ios", version: "BUILD 2026.10.07-D", plan: "free", areas: ["home", "you"] };

test("cleanDaily: exactly the five keys with known values", () => {
  assert.deepEqual(cleanDaily(OK), { platform: "ios", version: "BUILD 2026.10.07-D", plan: "free", areas: ["home", "you"] });
  assert.deepEqual(cleanDaily({ ...OK, areas: [] }).areas, []);
  assert.deepEqual(cleanDaily({ ...OK, areas: [...AREAS] }).areas.length, 14);
  for (const bad of [null, [], "x", {}, { ...OK, extra: 1 }, { ...OK, stage: "ttc" }, { ...OK, v: 2 }, { ...OK, v: "1" }, { ...OK, platform: "windows" }, { ...OK, plan: "trial" }, { ...OK, plan: "guest" },
    { ...OK, version: "2026.10.07" }, { ...OK, version: 7 }, { ...OK, version: "BUILD 2026.10.07-D; x" }, { ...OK, areas: "home" }, { ...OK, areas: ["home", "home"] }, { ...OK, areas: ["shop"] }, { ...OK, areas: ["learn-ovulation"] },
    { ...OK, areas: [1] }, { ...OK, areas: [...AREAS, "home"] }, { v: 1, platform: "ios", version: "BUILD 2026.10.07-D", plan: "free" }, { ...OK, language: "en" }, { ...OK, style: "soft" }]) assert.equal(cleanDaily(bad), null, JSON.stringify(bad));
  assert.deepEqual(keysOf(cleanDaily(OK)), ["devices", "platform:ios", "version:BUILD 2026.10.07-D", "plan:free", "area:home", "area:you"]);
});

test("mask: 9 is \"fewer than 10\", 10 is \"10\"; totals mask after summing and never cross-tabulate", () => {
  assert.deepEqual(mask(9), { n: null, text: "fewer than 10", fewerThan: 10 });
  assert.deepEqual(mask(10), { n: 10, text: "10" });
  assert.deepEqual(mask(0), { n: null, text: "fewer than 10", fewerThan: 10 });
  // 6 + 5 devices on two days: each day is masked, the sum (11) is shown
  const rows = [{ day: "2026-12-16", key: "devices", n: 6 }, { day: "2026-12-17", key: "devices", n: 5 }, { day: "2026-12-16", key: "platform:ios", n: 6 }, { day: "2026-12-17", key: "platform:ios", n: 4 }, { day: "2026-12-17", key: "platform:web", n: 1 }, { day: "2026-12-17", key: "area:home", n: 10 }, { day: "2026-01-01", key: "devices", n: 500 }];
  const t = totals(rows, 7, "2026-12-17");
  assert.equal(t.from, "2026-12-11"); assert.equal(t.to, "2026-12-17"); assert.equal(t.small, 10);
  assert.deepEqual(t.devices, { n: 11, text: "11" }, "outside the window is not counted; the sum is masked after summing");
  assert.equal(t.series.length, 7);
  assert.deepEqual(t.series.slice(-2), [{ day: "2026-12-16", n: null, text: "fewer than 10", fewerThan: 10 }, { day: "2026-12-17", n: null, text: "fewer than 10", fewerThan: 10 }]);
  assert.deepEqual(t.dims.platform, [{ value: "ios", n: 10, text: "10" }, { value: "android", n: null, text: "fewer than 10", fewerThan: 10 }, { value: "web", n: null, text: "fewer than 10", fewerThan: 10 }], "shown first; masked ones in a fixed order");
  assert.deepEqual(t.dims.areas[0], { value: "home", n: 10, text: "10" });
  assert.equal(t.dims.areas.length, AREAS.length);
  assert.deepEqual(Object.keys(t), ["days", "from", "to", "small", "devices", "series", "dims"]);
  assert.deepEqual(Object.keys(t.dims), ["platform", "version", "plan", "areas"]);
  assert.doesNotMatch(JSON.stringify(t), /"n":[1-9],|"n":[1-9]}/, "no number under 10 anywhere");
  // mergeDays adds and drops rows older than keepFrom
  const merged = mergeDays([{ day: "2025-01-01", key: "devices", n: 3 }, { day: "2026-12-17", key: "devices", n: 1 }], new Map([["2026-12-17|devices", 2], ["2026-12-17|plan:pro", 1]]), "2025-11-13");
  assert.deepEqual(merged, [{ day: "2026-12-17", key: "devices", n: 3 }, { day: "2026-12-17", key: "plan:pro", n: 1 }]);
});

/* ---------- the routes, in process ---------- */
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "usage-test-"));
process.on("exit", () => fs.rmSync(dir, { recursive: true, force: true }));
let now = T0;
const inbox = [];
const mailer = { ready: true, async send(to, subject, text) { inbox.push({ to, subject, text }); } };
const fast = 1000;
const config = (extra = {}) => ({ authSecret: "unit-test-secret-1234567890", production: true, modules: [], baseUrl: "https://api.solia.example", accounts: { perMinute: fast }, shop: { startPerMinute: fast, verifyPerMinute: fast, writePerMinute: fast, readPerMinute: fast, codesPerAddress: fast }, ...extra });
async function boot({ storeDir, cfg, env, flushMs = 0, withShop = true, seedRows = null }) {
  const store = new JsonStore(storeDir);
  if (seedRows) await store.apply("usage_days", (rows) => { rows.push(...seedRows); });
  const ctx = { config: cfg, store, onShutdown: [] };
  const app = express(); app.use(express.json());
  const list = [...(withShop ? [[accounts, { clock: () => now, sweepMs: 0, sender: { ready: true, async send() {} } }], [shop, { clock: () => now, sweepMs: 0, mailer, owners: ["owner@solia.example"], tapFlushMs: 0 }]] : []), [usage, { clock: () => now, flushMs, env }]];
  for (const [mod, opts] of list) { const r = express.Router(); mod.mount(r, ctx, opts); app.use(mod.basePath, r); }
  const srv = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  return { ctx, store, srv, B: `http://127.0.0.1:${srv.address().port}`, stop: async () => { for (const fn of ctx.onShutdown) await fn(); srv.close(); } };
}
const main = await boot({ storeDir: dir, cfg: config({ usage: { perMinute: fast, readPerMinute: fast } }), env: { DATA_DIR: dir }, seedRows: [{ day: "2025-01-01", key: "devices", n: 7 }] });
const { ctx, B } = main;
test.after(() => main.stop());
const req = (method, p, body, token, base = B, headers = {}) => fetch(`${base}${p}`, { method, headers: { ...(body !== undefined ? { "content-type": "application/json" } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
async function portalSignIn(email) {
  await req("POST", "/api/shop/auth/start", { email });
  const code = /(\d{6})/.exec(inbox.filter((m) => m.to === email && /code/.test(m.subject)).at(-1)?.subject || "")?.[1];
  return (await (await req("POST", "/api/shop/auth/verify", { email, code })).json()).token;
}
const raw = () => { try { return fs.readFileSync(path.join(dir, "usage_days.json"), "utf8"); } catch { return "[]"; } };
const disk = () => JSON.parse(raw());
const logs = [];
const orig = { log: console.log, warn: console.warn };
let owner;

test("at start: rows older than 400 days are swept", () => {
  assert.deepEqual(disk(), []);
});

test("POST /daily: 204 and totals only; anything else 400 and nothing counted; headers and tokens never read", async () => {
  await ctx.shopReady;
  console.log = (...a) => logs.push(a.join(" ")); console.warn = (...a) => logs.push(a.join(" "));
  let r = await req("POST", "/api/usage/daily", OK, "some-app-session-token", B, { cookie: "sid=SECRETCOOKIE", "user-agent": "SECRETAGENT" });
  assert.equal(r.status, 204); assert.equal(r.headers.get("cache-control"), "no-store");
  assert.deepEqual(disk(), [
    { day: "2026-12-17", key: "devices", n: 1 }, { day: "2026-12-17", key: "platform:ios", n: 1 }, { day: "2026-12-17", key: "version:BUILD 2026.10.07-D", n: 1 },
    { day: "2026-12-17", key: "plan:free", n: 1 }, { day: "2026-12-17", key: "area:home", n: 1 }, { day: "2026-12-17", key: "area:you", n: 1 }]);
  for (const row of disk()) assert.deepEqual(Object.keys(row), ["day", "key", "n"]);
  const before = raw();
  for (const bad of [{ ...OK, extra: true }, { ...OK, v: "1" }, { ...OK, areas: ["home", "home"] }, { ...OK, areas: ["shop"] }, { ...OK, areas: [...AREAS, "home"] }, { ...OK, plan: "trial" }, { ...OK, language: "en" }, "[1]", "not json"]) {
    r = await req("POST", "/api/usage/daily", bad);
    assert.equal(r.status, 400, JSON.stringify(bad));
  }
  assert.equal(raw(), before, "nothing counted for a refused message");
  assert.doesNotMatch(raw(), /127\.0\.0\.1|SECRET|token|T09:30|cookie/i, "no IP address, header, token or time of day");
});

test("the timer and shutdown write the totals; the message itself is never kept", async () => {
  const d2 = fs.mkdtempSync(path.join(os.tmpdir(), "usage-timer-"));
  const b = await boot({ storeDir: d2, cfg: config({ usage: { perMinute: fast } }), env: { DATA_DIR: d2 }, flushMs: 60_000, withShop: false });
  try {
    for (let i = 0; i < 3; i++) assert.equal((await req("POST", "/api/usage/daily", { ...OK, platform: "web", areas: ["help"] }, undefined, b.B)).status, 204);
    const f = path.join(d2, "usage_days.json");
    assert.ok(!fs.existsSync(f) || !JSON.parse(fs.readFileSync(f, "utf8")).length, "waiting in memory");
    await b.ctx.usageFlush();
    assert.deepEqual(JSON.parse(fs.readFileSync(f, "utf8")).find((x) => x.key === "devices"), { day: "2026-12-17", key: "devices", n: 3 });
    await req("POST", "/api/usage/daily", { ...OK, platform: "web", areas: [] }, undefined, b.B);
    for (const fn of b.ctx.onShutdown) await fn();
    assert.deepEqual(JSON.parse(fs.readFileSync(f, "utf8")).find((x) => x.key === "devices"), { day: "2026-12-17", key: "devices", n: 4 }, "the final flush at shutdown");
  } finally { b.srv.close(); fs.rmSync(d2, { recursive: true, force: true }); }
});

test("GET /totals and /totals.csv: owner only; 9 is \"fewer than 10\", 10 is \"10\"; retention 400 days", async () => {
  owner = await portalSignIn("owner@solia.example");
  await req("POST", "/api/shop/invites", { email: "pat@oura.example", brandIds: ["oura"] }, owner);
  const partner = await portalSignIn("pat@oura.example");
  for (const p of ["/api/usage/totals", "/api/usage/totals.csv"]) {
    assert.equal((await req("GET", p)).status, 401, p);
    assert.equal((await req("GET", p, undefined, partner)).status, 403, p);
  }
  // 9 devices in all so far
  for (let i = 0; i < 8; i++) await req("POST", "/api/usage/daily", { ...OK, plan: "pro", areas: ["privacy"] });
  let t = await (await req("GET", "/api/usage/totals?days=7", undefined, owner)).json();
  assert.deepEqual(t.devices, { n: null, text: "fewer than 10", fewerThan: 10 });
  assert.deepEqual(t.dims.platform.find((x) => x.value === "ios"), { value: "ios", n: null, text: "fewer than 10", fewerThan: 10 });
  await req("POST", "/api/usage/daily", { ...OK, plan: "pro", areas: ["privacy"] });
  const res = await req("GET", "/api/usage/totals?days=7", undefined, owner);
  assert.equal(res.headers.get("cache-control"), "no-store");
  t = await res.json();
  assert.deepEqual(t.devices, { n: 10, text: "10" });
  assert.deepEqual(t.dims.platform[0], { value: "ios", n: 10, text: "10" });
  assert.deepEqual(t.dims.version, [{ value: "BUILD 2026.10.07-D", n: 10, text: "10" }]);
  assert.deepEqual(t.dims.plan.find((x) => x.value === "pro"), { value: "pro", n: null, text: "fewer than 10", fewerThan: 10 }, "9 pro");
  assert.deepEqual(t.series.at(-1), { day: "2026-12-17", n: 10, text: "10" });
  assert.equal((await req("GET", "/api/usage/totals?days=14", undefined, owner)).status, 400);
  assert.equal((await (await req("GET", "/api/usage/totals", undefined, owner)).json()).days, 30, "30 by default");
  // the CSV: the same masked text, formula-safe
  const c = await req("GET", "/api/usage/totals.csv?days=7", undefined, owner);
  assert.match(c.headers.get("content-disposition"), /filename="solia-usage-7d\.csv"/);
  const csv = (await c.text()).split("\r\n");
  assert.equal(csv[0], "section,key,count");
  assert.ok(csv.includes("devices,2026-12-11 to 2026-12-17,10"));
  assert.ok(csv.includes("plan,pro,fewer than 10"));
  assert.ok(csv.includes("platform,ios,10"));
  assert.ok(!csv.some((l) => /,[1-9]$/.test(l)), "no number under 10 in the file");
  // retention: a day past 400 days is swept on the next flush
  now = T0 + 400 * DAY;
  await req("POST", "/api/usage/daily", OK);
  assert.ok(!disk().some((r) => r.day === "2026-12-17"), "gone after 400 days");
  assert.ok(disk().some((r) => r.day === "2028-01-21"));
  console.log = orig.log; console.warn = orig.warn;
  assert.doesNotMatch(logs.join("\n"), /BUILD|privacy|ios|SECRET|@/);
});

test("production without DATA_DIR: 503 on every route, nothing written", async () => {
  const d3 = fs.mkdtempSync(path.join(os.tmpdir(), "usage-nodisk-"));
  const b = await boot({ storeDir: d3, cfg: config(), env: {} });
  try {
    for (const [m, p] of [["POST", "/api/usage/daily"], ["GET", "/api/usage/totals"], ["GET", "/api/usage/totals.csv"]]) {
      const r = await req(m, p, m === "POST" ? OK : undefined, undefined, b.B);
      assert.equal(r.status, 503, p); assert.deepEqual(await r.json(), { error: "the usage counts need persistent storage (DATA_DIR)" });
    }
    for (const fn of b.ctx.onShutdown) await fn();
    assert.equal(fs.existsSync(path.join(d3, "usage_days.json")), false);
  } finally { b.srv.close(); fs.rmSync(d3, { recursive: true, force: true }); }
});

test("the rate limit: per client, in memory", async () => {
  const d4 = fs.mkdtempSync(path.join(os.tmpdir(), "usage-limit-"));
  const b = await boot({ storeDir: d4, cfg: config({ usage: { perMinute: 2 } }), env: { DATA_DIR: d4 }, withShop: false });
  try {
    const st = [];
    for (let i = 0; i < 4; i++) st.push((await req("POST", "/api/usage/daily", OK, undefined, b.B)).status);
    assert.deepEqual(st, [204, 204, 429, 429]);
    assert.doesNotMatch(fs.readFileSync(path.join(d4, "usage_days.json"), "utf8"), /127\.0\.0\.1/);
  } finally { await b.stop(); fs.rmSync(d4, { recursive: true, force: true }); }
});
