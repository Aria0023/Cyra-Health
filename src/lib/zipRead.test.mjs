/* Reading a zip on the device (lib/zipRead.js) and a whole download (lib/importHistory.js readDownload).
   EVERY FIXTURE IN THIS FILE IS SYNTHETIC: the zips are built here at test time, and the "Clue download" is made-up
   files that only copy the layout (file names and key names) of a real download. No value in it comes from a person. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readZip, crc32, looksLikeZip, ZIP_LIMITS } from "./zipRead.js";
import { makeZip } from "../../e2e/lib/zipfix.mjs";
import { readDownload, planImport, ACCEPT } from "./importHistory.js";
import { dueDateBounds } from "./onboarding.js";

const TODAY = "2026-12-21";
const enc = (s) => new TextEncoder().encode(s);
const dec = (b) => new TextDecoder().decode(b);
const read = readFileSync;

/* ---------- a synthetic Clue download: the layout of a real one, invented values ---------- */
const PW = "s3cr&t^Pass$word";
const META = {
  "appstore.json": { Transactions: [] },
  "consents.json": { Consents: [{ Type: "example", Enabled: false, UpdatedTime: "2026-01-01T00:00:00Z" }], ConsentsUpdateHistory: [] },
  "consumables.json": { Balances: {}, Transactions: [] },
  "cycle_settings.json": {},
  "devices.json": [{ adjustId: "x", appleIdfa: "x", appleIdfv: "x", locale: "en", platform: "ios", appVersion: "1", appBuildName: "1", osVersion: "1", clientIp: "192.0.2.1", createdAt: "2026-01-01", updatedAt: "2026-01-01" }],
  "integrations.json": [{ integrationName: "example", integrationUserId: "x", tokenType: "x", scopes: "x", expiresAt: "2026-01-01", createdAt: "2026-01-01", updatedAt: "2026-01-01" }],
  "notifications.json": { Notifications: [] },
  "playstore.json": { Purchases: [] },
  "pregnancy.json": [{ dueDate: "2027-03-12", endReason: null, createdAt: "2026-12-01", updatedAt: "2026-12-01" }],
  "profile.json": { profileData: { birth_year: 1990 }, createdAt: "2026-01-01", updatedAt: "2026-01-01" },
  "push.json": { Token: { Platform: "ios", Token: "x", UpdatedAt: "2026-01-01" } },
  "user.json": { email: "someone@example.com", firstName: "Example", emailIsVerified: true, analyticsId: "x", usesLiteMode: false, createdAt: "2026-01-01" },
  "userModeEvents.json": [{ mode: "pregnancy", createdAt: "2026-12-01" }],
};
const TRACKING = [
  { type: "period", date: "2026-09-01", value: { option: "medium" } },
  { type: "period", date: "2026-09-02", value: { option: "heavy" } },
  { type: "period", date: "2026-09-29", value: { option: "light" } },
  { type: "spotting", date: "2026-09-05", value: { option: "red" } },
  { type: "pain", date: "2026-09-01", value: [{ option: "cramps" }] },
];
const download = (extra = {}) => Object.entries({ ...META, ...extra }).map(([name, v]) => ({ name, text: JSON.stringify(v) }));
const asTexts = (r) => r.files.map((f) => ({ name: f.name, text: dec(f.bytes) }));
const opts = { todayIso: TODAY, dueBounds: dueDateBounds(TODAY) };

/* ---------- the cipher and the reader ---------- */
test("crc32 matches the standard check value", () => {
  assert.equal(crc32(enc("123456789")), 0xcbf43926);
  assert.equal(crc32(new Uint8Array(0)), 0);
});

test("a plain zip, stored and deflated, comes back byte for byte", async () => {
  const zip = makeZip([{ name: "a.json", text: '{"a":1}' }, { name: "b.csv", text: "date\n2026-01-01\n", store: true }, { name: "pic.png", bytes: new Uint8Array([1, 2, 3]) }, { name: "folder/", text: "", store: true }]);
  assert.equal(looksLikeZip(zip), true);
  const r = await readZip(zip);
  assert.equal(r.ok, true);
  assert.deepEqual(r.files.map((f) => f.name), ["a.json", "b.csv"]);
  assert.equal(dec(r.files[0].bytes), '{"a":1}');
  assert.equal(dec(r.files[1].bytes), "date\n2026-01-01\n");
  assert.equal(r.skipped, 2); // the picture and the folder are never opened
});

test("an encrypted zip asks for the password, refuses a wrong one and opens with the right one", async () => {
  for (const descriptor of [false, true]) { // the check byte is the CRC's top byte, or the mod-time's when bit 3 is set
    const zip = makeZip(Object.entries(META).map(([name, v]) => ({ name, text: JSON.stringify(v), password: PW, descriptor })));
    assert.deepEqual(await readZip(zip), { ok: false, reason: "password-needed" });
    assert.deepEqual(await readZip(zip, { password: "" }), { ok: false, reason: "password-needed" });
    assert.deepEqual(await readZip(zip, { password: "not the password" }), { ok: false, reason: "bad-password" });
    const r = await readZip(zip, { password: PW });
    assert.equal(r.ok, true);
    assert.equal(r.files.length, 13);
    assert.deepEqual(JSON.parse(dec(r.files.find((f) => f.name === "pregnancy.json").bytes)), META["pregnancy.json"]);
  }
});

test("a wrong password that slips past the one-byte check is caught by the CRC", async () => {
  // Stored + encrypted: with the check byte forced to pass, only the CRC can tell.
  const zip = makeZip([{ name: "a.json", text: '{"a":1}', store: true, password: PW }]);
  // About 1 guess in 256 passes the check byte; over 2,000 guesses several do, and each is stopped by the CRC.
  for (let i = 0; i < 2000; i++) assert.deepEqual(await readZip(zip, { password: `guess-${i}` }), { ok: false, reason: "bad-password" });
});

test("the system zip tool's encrypted archive opens too (an independent writer)", { skip: (() => { try { execFileSync("zip", ["-v"], { stdio: "ignore" }); return false; } catch { return "no zip tool here"; } })() }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "solia-zip-"));
  try {
    writeFileSync(join(dir, "measurements.json"), JSON.stringify(TRACKING));
    writeFileSync(join(dir, "user.json"), JSON.stringify(META["user.json"]));
    execFileSync("zip", ["-q", "-j", "-P", PW, join(dir, "dl.zip"), join(dir, "measurements.json"), join(dir, "user.json")]);
    const bytes = new Uint8Array(readFileSync(join(dir, "dl.zip")));
    assert.equal((await readZip(bytes, { password: "nope" })).reason, "bad-password");
    const r = await readZip(bytes, { password: PW });
    assert.equal(r.ok, true);
    assert.deepEqual(JSON.parse(dec(r.files.find((f) => f.name === "measurements.json").bytes)), TRACKING);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("damage, limits and odd archives are refused by name, never thrown", async () => {
  // CRC mismatch on a plain entry
  assert.deepEqual(await readZip(makeZip([{ name: "a.json", text: "{}", crc: 0x12345678 }])), { ok: false, reason: "corrupt" });
  // truncated, and not a zip at all
  const good = makeZip([{ name: "a.json", text: '{"a":1}' }]);
  assert.equal((await readZip(good.subarray(0, good.length - 8))).reason, "corrupt");
  assert.equal((await readZip(enc("hello"))).reason, "corrupt");
  assert.equal((await readZip("PK")).reason, "corrupt");
  // AES (method 99) and strong encryption: "unzip it first"
  assert.equal((await readZip(makeZip([{ name: "a.json", text: "{}", method: 99, flags: 1 }]), { password: PW })).reason, "aes");
  assert.equal((await readZip(makeZip([{ name: "a.json", text: "{}", flags: 0x41 }]), { password: PW })).reason, "aes");
  // a method this doesn't inflate
  assert.equal((await readZip(makeZip([{ name: "a.json", text: "{}", method: 12 }]))).reason, "unsupported");
  // paths that climb or are absolute refuse the whole archive
  for (const name of ["../a.json", "x/../../a.json", "/etc/a.json", "C:/a.json", "a\\b.json", "a\u0000.json"]) {
    assert.equal((await readZip(makeZip([{ name, text: "{}" }]))).reason, "unsupported", name);
  }
  // a subfolder is fine
  assert.equal((await readZip(makeZip([{ name: "export/a.json", text: "{}" }]))).ok, true);
  // nothing readable inside
  assert.equal((await readZip(makeZip([{ name: "pic.png", bytes: new Uint8Array([1]) }]))).reason, "empty");
  // no inflate on this platform: the app falls back to "unzip it first"; stored entries still open
  const noDs = globalThis.DecompressionStream;
  try {
    globalThis.DecompressionStream = undefined;
    assert.equal((await readZip(good)).reason, "no-inflate");
    assert.equal((await readZip(makeZip([{ name: "a.json", text: "{}", store: true }]))).ok, true);
  } finally { globalThis.DecompressionStream = noDs; }
});

test("zip bombs are stopped: declared sizes, real sizes and entry counts", async () => {
  // declares more than one entry may hold
  assert.equal((await readZip(makeZip([{ name: "a.json", text: "{}", usize: ZIP_LIMITS.maxEntryBytes + 1 }]))).reason, "too-big");
  // declares little, inflates to far more: cut off while inflating, never held in memory whole
  const big = new Uint8Array(3 * 1024 * 1024); // 3 MB of zeros deflates to a few KB
  const liar = makeZip([{ name: "a.json", bytes: big, usize: 10 }]);
  assert.ok(liar.length < 20000);
  assert.equal((await readZip(liar)).reason, "too-big");
  // too many entries
  const many = makeZip(Array.from({ length: ZIP_LIMITS.maxEntries + 1 }, (_, i) => ({ name: `f${i}.json`, text: "{}", store: true })));
  assert.equal((await readZip(many)).reason, "too-big");
  // the total across entries
  const each = Math.floor(ZIP_LIMITS.maxEntryBytes * 0.9);
  const total = makeZip([1, 2, 3].map((i) => ({ name: `f${i}.json`, text: "{}", usize: each })));
  assert.equal((await readZip(total)).reason, "too-big");
});

/* ---------- a whole download ---------- */
test("a Clue download with a tracking file: period days come in, everything else is ignored", async () => {
  const zip = makeZip(download({ "measurements.json": TRACKING }).map((f) => ({ ...f, password: PW, descriptor: true })));
  const r = readDownload(asTexts(await readZip(zip, { password: PW })), opts);
  assert.equal(r.ok, true);
  assert.equal(r.source, "clue");
  assert.equal(r.download, true);
  assert.deepEqual(r.days.map((d) => d.date), ["2026-09-01", "2026-09-02", "2026-09-05", "2026-09-29"]);
  assert.equal(r.due, "2027-03-12");
  // nothing from the other files reaches the result: no email, name, year of birth, device or advertising value
  const out = JSON.stringify({ r, plan: planImport(r, []) });
  for (const s of ["someone@example.com", "Example", "1990", "192.0.2.1", "adjustId", "appleIdfa", "analyticsId", "Token"]) assert.equal(out.includes(s), false, s);
  // the tracking file is found by what it holds, whatever it is called
  const renamed = readDownload(download({ "anything-at-all.json": TRACKING }), opts);
  assert.equal(renamed.ok, true);
  assert.equal(renamed.days.length, 4);
});

test("a Clue download with no tracked days says so, as does any one of its files picked alone", () => {
  const all = readDownload(download(), opts);
  assert.deepEqual(all, { ok: false, reason: "clue-empty", due: "2027-03-12" });
  for (const [name, v] of Object.entries(META)) {
    const one = readDownload([{ name, text: JSON.stringify(v) }], opts);
    assert.equal(one.reason, "clue-empty", name);
  }
  // a tracking file with entries but no period days is still "no logged period days"
  assert.equal(readDownload(download({ "measurements.json": [{ type: "pain", date: "2026-09-01", value: [] }] }), opts).reason, "clue-empty");
  // an empty object under another name, and files that are nothing like Clue's, are not recognised
  assert.equal(readDownload([{ name: "notes.json", text: "{}" }], opts).reason, "unknown");
  assert.equal(readDownload([{ name: "x.json", text: '{"hello":1}' }, { name: "y.json", text: "[1,2]" }], opts).reason, "unknown");
  assert.equal(readDownload([], opts).reason, "empty");
  assert.equal(readDownload(null, opts).reason, "empty");
});

test("several loose files: the one with period days wins, and a single file behaves as before", () => {
  const csv = { name: "mine.csv", text: "date,flow\n2026-10-01,heavy\n" };
  const r = readDownload([{ name: "user.json", text: JSON.stringify(META["user.json"]) }, csv, { name: "m.json", text: JSON.stringify(TRACKING) }], opts);
  assert.equal(r.source, "clue");
  const one = readDownload([csv], opts);
  assert.equal(one.ok, true);
  assert.equal(one.download, false);
  assert.equal(one.due, null);
  assert.equal(readDownload([{ name: "x.json", text: "{nope" }], opts).reason, "unknown");
});

test("the due date: only a pregnancy that has not ended, only inside the field's bounds", () => {
  const due = (preg) => readDownload(download({ "pregnancy.json": preg }), opts).due;
  const b = dueDateBounds(TODAY);
  assert.equal(due([{ dueDate: "2027-03-12", endReason: null }]), "2027-03-12");
  assert.equal(due([{ dueDate: "2027-03-12T00:00:00Z" }]), "2027-03-12"); // endReason absent; the day as written
  assert.equal(due([{ dueDate: "2027-03-12", endReason: "birth" }]), null); // ended: never offered
  assert.equal(due([{ dueDate: "2027-03-12", endReason: "" }]), null);
  assert.equal(due([{ dueDate: "2025-01-01", endReason: null }]), null); // long past
  assert.equal(due([{ dueDate: "2029-01-01", endReason: null }]), null); // further off than a pregnancy lasts
  assert.equal(due([{ dueDate: b.min, endReason: null }]), b.min);
  assert.equal(due([{ dueDate: b.max, endReason: null }]), b.max);
  assert.equal(due([{ dueDate: "not a date", endReason: null }]), null);
  assert.equal(due([{ dueDate: 20270312, endReason: null }]), null);
  // of several, the live one made last; an ended one never hides or replaces it
  assert.equal(due([{ dueDate: "2027-02-01", endReason: null, createdAt: "2026-11-01" }, { dueDate: "2027-03-12", endReason: null, createdAt: "2026-12-01" }, { dueDate: "2027-04-01", endReason: "loss", createdAt: "2026-12-10" }]), "2027-03-12");
  // without bounds the caller gets the date as read
  assert.equal(readDownload(download({ "pregnancy.json": [{ dueDate: "2029-01-01", endReason: null }] }), { todayIso: TODAY }).due, "2029-01-01");
});

test("the picker accepts a zip, and nothing here reaches the network or storage", () => {
  assert.ok(ACCEPT.split(",").includes(".zip"));
  for (const f of ["zipRead.js", "importHistory.js"]) {
    const code = read(new URL(`./${f}`, import.meta.url), "utf8");
    assert.equal(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB/.test(code), false, f);
  }
  const ui = read(new URL("../components/ImportHistory.jsx", import.meta.url), "utf8");
  assert.equal(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|apiFetch/.test(ui), false);
  assert.ok(ui.includes('type="password"') && ui.includes('autoComplete="off"'));
});
