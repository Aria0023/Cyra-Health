// Local-first L4: build-time feature flags (lib/features.js). Run: npm run test:unit
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FEATURE_NAMES, DEFAULT_FEATURES, FEATURE_MODULE, FEATURE_ALSO, FEATURES, parseFeatures, unknownFeatures, feature, remindersInBuild, DEV_FLAG_NAMES, DEV_FLAGS, parseDevFlags } from "./features.js";

const DEFAULTS = { wearables: true, counts: false, ai: true, webReminders: true, cloudBackup: false, signin: true, deviceSync: true, shop: true, usage: false, marketing: false };
/* 2026-12-17 (docs/plans/email-list-usage.md): the usage and marketing backend modules are built on a parallel branch; until
   backend/config/app-dev.json lists them, the dev-config check below skips just these two names. */
const PENDING_BACKEND = ["usage", "marketing"];
const only = (...on) => Object.fromEntries(FEATURE_NAMES.map((n) => [n, on.includes(n)]));

test("features: unset, empty or blank gives a fresh copy of the shipping defaults", () => {
  for (const raw of [undefined, null, "", "   "]) {
    const f = parseFeatures(raw);
    assert.deepEqual(f, DEFAULTS, `parseFeatures(${JSON.stringify(raw)})`);
    assert.notEqual(f, DEFAULT_FEATURES);
    f.counts = true;
    assert.equal(DEFAULT_FEATURES.counts, false, "mutating the copy leaves the defaults alone");
  }
  assert.deepEqual({ ...DEFAULT_FEATURES }, DEFAULTS);
  assert.ok(Object.isFrozen(DEFAULT_FEATURES));
});

test("features: all, none, lists replace the defaults, case-insensitive, unknown names ignored", () => {
  for (const raw of ["all", " ALL ", "all,wearables", "ai,all"]) assert.deepEqual(parseFeatures(raw), only(...FEATURE_NAMES), raw);
  assert.deepEqual(parseFeatures("none"), only());
  assert.deepEqual(parseFeatures("counts, ai"), only("counts", "ai"));
  assert.deepEqual(parseFeatures("WebReminders"), only("webReminders"));
  assert.deepEqual(parseFeatures("bogus"), only());
  assert.deepEqual(parseFeatures("ai,bogus"), only("ai"));
  assert.deepEqual(parseFeatures(",,signin,,"), only("signin"));
  assert.deepEqual(Object.keys(parseFeatures("none")), [...FEATURE_NAMES], "always all seven keys");
  assert.equal(parseFeatures("none").deviceSync, false, "none turns the on-phone sources off too");
  assert.equal(parseFeatures("ai").deviceSync, false, "a list replaces the defaults, deviceSync included");
});

test("features: unknownFeatures names only the words that are neither a feature nor all/none", () => {
  assert.deepEqual(unknownFeatures("ai,bogus,all"), ["bogus"]);
  assert.deepEqual(unknownFeatures("none"), []);
  assert.deepEqual(unknownFeatures(undefined), []);
  assert.deepEqual(unknownFeatures("Wearables, COUNTS, x, y"), ["x", "y"]);
});

test("features: in Node (no import.meta.env) FEATURES is the frozen default set", () => {
  assert.deepEqual({ ...FEATURES }, DEFAULTS);
  assert.ok(Object.isFrozen(FEATURES));
  assert.equal(feature("ai"), true);
  assert.equal(feature("wearables"), true, "Task 2: wearables on by default");
  assert.equal(feature("counts"), false);
  assert.equal(feature("usage"), false, "2026-12-17: anonymous usage counts are off by default");
  assert.equal(feature("marketing"), false, "2026-12-17: the news email list is off by default");
  assert.equal(feature("nope"), false);
});

test("features: remindersInBuild — phones always, the web only with webReminders", () => {
  assert.equal(remindersInBuild(true, parseFeatures("none")), true);
  assert.equal(remindersInBuild(false, parseFeatures("none")), false);
  assert.equal(remindersInBuild(false, DEFAULT_FEATURES), true);
  assert.equal(remindersInBuild(false), true, "defaults to this build's FEATURES");
});

test("features: FEATURE_MODULE maps exactly the seven flags (deviceSync has no module); the source has no import", () => {
  assert.equal(FEATURE_MODULE.deviceSync, null);
  assert.equal(FEATURE_MODULE.shop, "shop"); // 2026-11-15: the published catalog and the partner portal API
  assert.equal(FEATURE_MODULE.usage, "usage"); // 2026-12-17: POST /api/usage/daily
  assert.equal(FEATURE_MODULE.marketing, "marketing"); // 2026-12-17: GET/PUT /api/marketing/me
  assert.deepEqual(Object.keys(FEATURE_MODULE).sort(), [...FEATURE_NAMES].sort());
  assert.ok(Object.isFrozen(FEATURE_MODULE) && Object.isFrozen(FEATURE_NAMES));
  const src = readFileSync(new URL("./features.js", import.meta.url), "utf8");
  assert.ok(!/^\s*import\s/m.test(src), "features.js imports nothing (vite.config.js and Node load it)");
  assert.match(src, /parseFeatures\(import\.meta\.env\?\.VITE_FEATURES\)/, "optional chaining keeps it importable in Node");
});

test("features: the production backend mirrors the default build (D2)", () => {
  const prod = JSON.parse(readFileSync(new URL("../../backend/config/app.json", import.meta.url), "utf8"));
  const dev = JSON.parse(readFileSync(new URL("../../backend/config/app-dev.json", import.meta.url), "utf8"));
  const want = FEATURE_NAMES.filter((n) => DEFAULT_FEATURES[n] && FEATURE_MODULE[n]).flatMap((n) => [FEATURE_MODULE[n], ...(FEATURE_ALSO[n] || [])]).sort();
  assert.deepEqual([...prod.modules].sort(), want);
  assert.deepEqual(want, ["accounts", "ai", "feedback", "insights", "integrations", "oauth", "orgs", "portal", "push", "settings", "shop", "subscriptions"]);
  assert.ok(!prod.modules.includes("backup"), "the backup module is not mounted in production");
  for (const m of [...Object.values(FEATURE_MODULE), ...Object.values(FEATURE_ALSO).flat()]) if (m && !(PENDING_BACKEND.includes(m) && !dev.modules.includes(m))) assert.ok(dev.modules.includes(m), `app-dev.json lists ${m}`);
});

test("dev flags (calm R1): devGallery is off by default, on when named or with all, and never changes the product flags", () => {
  assert.deepEqual([...DEV_FLAG_NAMES], ["devGallery", "proDev", "trialGate", "proPreview"]);
  assert.ok(Object.isFrozen(DEV_FLAG_NAMES) && Object.isFrozen(DEV_FLAGS));
  assert.deepEqual(DEV_FLAGS, { devGallery: false, proDev: false, trialGate: false, proPreview: false }, "the unit-test run has no VITE_FEATURES");
  for (const raw of ["trialGate", "all"]) assert.equal(parseDevFlags(raw).trialGate, true, raw);
  assert.equal(parseDevFlags("proDev").trialGate, false, "proDev never turns the free-week gate on");
  assert.deepEqual(parseFeatures("trialGate"), { ...DEFAULT_FEATURES }, "trialGate is not a product feature");
  for (const raw of [undefined, "", "ai", "devGallery", "none"]) assert.equal(parseDevFlags(raw).proDev, false, String(raw));
  for (const raw of ["proDev", "PRODEV", "all", "ai,proDev"]) assert.equal(parseDevFlags(raw).proDev, true, raw);
  assert.deepEqual(parseFeatures("proDev"), { ...DEFAULT_FEATURES }, "proDev is not a product feature");
  for (const raw of [undefined, null, "", "ai", "none", "devgalleryx"]) assert.equal(parseDevFlags(raw).devGallery, false, String(raw));
  for (const raw of ["devGallery", "DEVGALLERY", "ai, devGallery", "all"]) assert.equal(parseDevFlags(raw).devGallery, true, raw);
  // A list of only dev words keeps the shipping defaults; with product words it is the usual replacing list.
  assert.deepEqual(parseFeatures("devGallery"), { ...DEFAULT_FEATURES });
  assert.deepEqual(parseFeatures(" devGallery , "), { ...DEFAULT_FEATURES });
  assert.deepEqual(parseFeatures("counts,devGallery"), only("counts"));
  assert.deepEqual(unknownFeatures("devGallery,bogus"), ["bogus"]);
  assert.ok(!FEATURE_NAMES.includes("devGallery"), "not a product feature: no backend module");
});

test("usage and marketing (2026-12-17): off by default, named turns them on, and the owner can turn both off remotely", async () => {
  const { REMOTE_OFF, withRemoteOff } = await import("./features.js");
  assert.equal(DEFAULT_FEATURES.usage, false);
  assert.equal(DEFAULT_FEATURES.marketing, false);
  assert.deepEqual(parseFeatures("usage,marketing"), only("usage", "marketing"));
  assert.equal(parseFeatures("all").usage, true);
  assert.ok(REMOTE_OFF.includes("usage") && REMOTE_OFF.includes("marketing"));
  assert.deepEqual(withRemoteOff(parseFeatures("all"), ["usage", "marketing"]), { ...only(...FEATURE_NAMES), usage: false, marketing: false });
  assert.deepEqual(unknownFeatures("usage,marketing"), []);
});

test("proPreview (the owner's preview site) turns on proDev too; proDev alone leaves proPreview off", () => {
  assert.equal(parseDevFlags("proPreview").proDev, true);
  assert.equal(parseDevFlags("proPreview").proPreview, true);
  assert.equal(parseDevFlags("proDev").proPreview, false);
  assert.equal(parseDevFlags("").proPreview, false);
});
