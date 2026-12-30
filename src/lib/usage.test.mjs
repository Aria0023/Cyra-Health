// Anonymous usage counts (2026-12-17, docs/plans/email-list-usage.md Feature 2, lib/usage.js). Run: npm run test:unit
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BUILD_STAMP } from "./about.js";
import {
  USAGE_PATH, USAGE_AREAS, USAGE_KEYS, usagePlan, cleanAreas, usageBody, cleanUsageDays, noteArea, usagePending, usageDue,
  usageAfterSend, previewAreas, usageRows, sendUsage, USAGE_COPY, usageSwitched, usageKept, usageClaim,
} from "./usage.js";

test("usage: the allowlist is exactly the brief's 14 places (tabs, You pages, Pro, feedback, Settings)", () => {
  assert.deepEqual([...USAGE_AREAS], ["home", "body", "mind", "patterns", "you", "profile", "privacy", "ai", "plan", "app", "help", "pro", "feedback", "settings"]);
  assert.ok(Object.isFrozen(USAGE_AREAS));
  // never a stage-revealing view, a condition, the Shop, Learn, devices or a practice
  for (const bad of ["cycles", "report", "mile", "connect", "today", "cal", "pots", "shop", "learn", "devices", "practices", "ask", "meals", "pcos"]) assert.ok(!USAGE_AREAS.includes(bad), bad);
});

test("usage: the body has exactly the allowed keys, the build's stamp, and sorted, de-duplicated areas", () => {
  const b = usageBody({ platform: "web", plan: "free", areas: ["privacy", "home", "you", "home"] });
  assert.deepEqual(b, { v: 1, platform: "web", version: BUILD_STAMP, plan: "free", areas: ["home", "you", "privacy"] });
  assert.deepEqual(Object.keys(b), [...USAGE_KEYS]);
  assert.deepEqual(usageBody({ platform: "ios", plan: "pro", areas: [] }).areas, []);
  assert.equal(usageBody({ platform: "android", plan: "pro", areas: USAGE_AREAS }).areas.length, 14);
  // whatever else the caller passes never gets in
  const extra = usageBody({ platform: "web", plan: "free", areas: ["home"], stage: "preg", style: "aura", appearance: "dark", language: "en", id: "x", email: "a@b.c", token: "t", installDay: "2026-12-01", version: "BUILD x" });
  assert.deepEqual(Object.keys(extra), [...USAGE_KEYS]);
  assert.equal(extra.version, BUILD_STAMP);
});

test("usage: anything unknown gives null", () => {
  assert.equal(usageBody(), null);
  assert.equal(usageBody({ platform: "mac", plan: "free", areas: [] }), null);
  for (const plan of ["guest", "trial", "ended", "pro-dev", "", null]) assert.equal(usageBody({ platform: "web", plan, areas: [] }), null, String(plan));
  assert.equal(usageBody({ platform: "web", plan: "free", areas: ["home", "cycles"] }), null);
  assert.equal(usageBody({ platform: "web", plan: "free", areas: "home" }), null);
  assert.equal(usageBody({ platform: "web", plan: "free" }), null);
  assert.equal(cleanAreas(["shop"]), null);
});

test("usage: the plan is only free or pro", () => {
  assert.equal(usagePlan("pro"), "pro");
  for (const k of ["free", "guest", "trial", "ended", undefined, null, "pro-dev"]) assert.equal(usagePlan(k), "free", String(k));
});

test("usage: places are noted per local day; a new day keeps the last one as the pending day", () => {
  let d = noteArea(null, "home", "2026-12-17");
  assert.deepEqual(d, { day: "2026-12-17", areas: ["home"], prev: null });
  d = noteArea(d, "privacy", "2026-12-17");
  d = noteArea(d, "you", "2026-12-17");
  assert.deepEqual(d.areas, ["home", "you", "privacy"]);
  assert.equal(noteArea(d, "you", "2026-12-17"), d, "already noted: the same object");
  assert.equal(noteArea(d, "cycles", "2026-12-17"), d, "unknown ids are never noted");
  assert.equal(noteArea(d, "home", "bad"), d);
  assert.equal(noteArea(d, "mind", "2026-12-16"), d, "a clock moved back notes nothing");
  const e = noteArea(d, "mind", "2026-12-18");
  assert.deepEqual(e, { day: "2026-12-18", areas: ["mind"], prev: { day: "2026-12-17", areas: ["home", "you", "privacy"] } });
  // two days later, only the latest unsent day is kept
  assert.deepEqual(noteArea(e, "home", "2026-12-20").prev, { day: "2026-12-18", areas: ["mind"] });
  assert.equal(cleanUsageDays({ day: "x" }), null);
  assert.deepEqual(cleanUsageDays({ day: "2026-12-18", areas: ["nope"], prev: { day: "2026-12-19", areas: ["home"] } }), { day: "2026-12-18", areas: [], prev: null });
});

test("usage: due only on a later day, at most once a day, never twice for the same day, never while off", () => {
  const d = { day: "2026-12-17", areas: ["home"], prev: null };
  assert.equal(usageDue({ on: true, lastSend: null, today: "2026-12-17", days: d }), false, "never on the day the places were opened");
  assert.equal(usageDue({ on: true, lastSend: null, today: "2026-12-18", days: d }), true);
  assert.equal(usageDue({ on: false, lastSend: null, today: "2026-12-18", days: d }), false);
  assert.equal(usageDue({ on: true, lastSend: "2026-12-18", today: "2026-12-18", days: d }), false, "one a day");
  assert.deepEqual(usagePending(d, "2026-12-18"), { day: "2026-12-17", areas: ["home"] });
  const after = usageAfterSend(d, "2026-12-18");
  assert.equal(after, null, "the sent day is gone");
  const e = noteArea(noteArea(d, "mind", "2026-12-18"), "home", "2026-12-18");
  assert.equal(usageDue({ on: true, lastSend: "2026-12-17", today: "2026-12-18", days: e }), true);
  const sent = usageAfterSend(e, "2026-12-18");
  assert.deepEqual(sent, { day: "2026-12-18", areas: ["home", "mind"], prev: null });
  assert.equal(usageDue({ on: true, lastSend: "2026-12-18", today: "2026-12-19", days: sent }), true, "the next day's places, the next day");
  assert.equal(usageDue({ on: true, lastSend: "2026-12-19", today: "2026-12-20", days: { day: "2026-12-17", areas: ["home"], prev: null } }), false, "a day older than the last send is never sent");
  assert.equal(usageDue({ on: true, lastSend: null, today: "2026-12-18", days: null }), false);
});

test("usage: the preview shows the pending day, else today's places with where she is now", () => {
  const d = { day: "2026-12-17", areas: ["home"], prev: null };
  assert.deepEqual(previewAreas(d, "2026-12-18"), ["home"]);
  assert.deepEqual(previewAreas(d, "2026-12-17", ["privacy", "you", "shop"]), ["home", "you", "privacy"]);
  assert.deepEqual(previewAreas(null, "2026-12-17", ["you"]), ["you"]);
  const b = usageBody({ platform: "web", plan: "pro", areas: ["home", "pro"] });
  const rows = usageRows(b);
  assert.deepEqual(rows.map((r) => r[0]), [...USAGE_KEYS], "every key of the body has a row, in its order");
  assert.equal(rows.find((r) => r[0] === "areas")[2], "Home, The Pro sheet");
  assert.equal(usageRows(null).length, 0);
});

test("usage: one POST with no cookie, token, referrer or custom header; a failure is swallowed", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return { ok: true, status: 204 }; };
  const b = usageBody({ platform: "web", plan: "free", areas: ["home"] });
  assert.equal(await sendUsage(b, { base: "https://api.example", fetchImpl }), true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `https://api.example${USAGE_PATH}`);
  assert.equal(USAGE_PATH, "/api/usage/daily");
  const init = calls[0].init;
  assert.equal(init.method, "POST");
  assert.deepEqual(init.headers, { "content-type": "application/json" });
  assert.equal(init.credentials, "omit");
  assert.equal(init.referrerPolicy, "no-referrer");
  assert.equal(init.cache, "no-store");
  assert.equal(init.keepalive, true);
  assert.deepEqual(JSON.parse(init.body), b);
  assert.equal(await sendUsage(null, { base: "https://api.example", fetchImpl }), false);
  assert.equal(await sendUsage(b, { base: "", fetchImpl }), false);
  assert.equal(calls.length, 1, "nothing without a body or a server");
  assert.equal(await sendUsage(b, { base: "https://api.example", fetchImpl: async () => { throw new Error("offline"); } }), false);
  assert.equal(await sendUsage(b, { base: "https://api.example", fetchImpl: async () => ({ ok: false, status: 400 }) }), false);
});

test("usage: off is written over any copy taken while it was on, and a claim needs the switch on", () => {
  const days = { day: "2026-12-16", areas: ["home"], prev: null };
  const on = { v: 1, stage: "periods", usageOn: true, usageLastSend: null, usageDays: days };
  const off = usageSwitched(on, false);
  assert.deepEqual(off, { v: 1, stage: "periods", usageOn: false, usageLastSend: null, usageDays: null });
  assert.deepEqual(usageSwitched(off, true), { ...off, usageOn: true });
  assert.deepEqual(usageKept(on, false), off, "a save that started before the off can't bring it back");
  assert.deepEqual(usageKept({ ...off, usageDays: days }, false), off, "no place stays noted while it is off");
  assert.equal(usageKept(on, true), on);
  assert.equal(usageKept(off, false), off);
  assert.equal(usageKept(off, true), off, "only her own tap turns it on");
  assert.deepEqual(usageClaim(on, "2026-12-17"), { areas: ["home"], rec: { ...on, usageLastSend: "2026-12-17", usageDays: null } });
  for (const r of [null, off, { ...on, usageOn: undefined }, { ...on, usageLastSend: "2026-12-17" }, { ...on, usageDays: null }]) assert.equal(usageClaim(r, "2026-12-17"), null);
  assert.equal(usageClaim(on, "2026-12-16"), null, "never on the day itself");
});

test("usage: the module imports only the build stamp and never names the forbidden values", () => {
  const src = readFileSync(new URL("./usage.js", import.meta.url), "utf8");
  const imports = src.match(/^\s*import\s.*$/gm) || [];
  assert.deepEqual(imports, ['import { BUILD_STAMP } from "./about.js";']);
  assert.ok(!/BUILD 20\d\d/.test(src), "the stamp literal is never copied (the e2e build counts it once)");
  assert.ok(!/authorization|localStorage|sessionStorage|sendBeacon/i.test(src));
  assert.ok(!/anonymous counts|weekly counts|counts you/.test(JSON.stringify(USAGE_COPY)), "never confused with weekly counts");
});
