// Unit tests for the marketing email list (docs/plans/email-list-usage.md, Feature 1): the app switch takes the ACCOUNT's
// address only and refuses any other body; the website form answers the same page whatever happened (honeypot, invalid,
// already listed); double opt-in with HMAC links (tampering refused), 48-hour pending expiry, one-step and RFC 8058
// one-click unsubscribe that keeps nothing; rows removed with the account BEFORE DELETE /api/accounts/me answers; the
// owners' list, delete and CSV (formula-escaped) with audit entries; the production DATA_DIR guard; rate limits; and no
// IP address, body or address in the store's other files or the log.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import express from "express";
import { JsonStore } from "../src/core/store.js";
import * as accounts from "../src/modules/accounts/index.js";
import * as shop from "../src/modules/shop/index.js";
import * as marketing from "../src/modules/marketing/index.js";
import { linkToken, tokenOk, csvCell, cleanSwitch, PAGE_CSP, CONSENT } from "../src/modules/marketing/index.js";

const HOUR = 3_600_000;
const T0 = Date.UTC(2026, 11, 17, 9, 30);
const SECRET = "unit-test-secret-1234567890";

test("pure helpers: link tokens, the switch body, CSV cells, the page CSP", () => {
  const t = linkToken(SECRET, "confirm", "abcdefgh1234");
  assert.match(t, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(tokenOk(SECRET, "confirm", "abcdefgh1234", t), true);
  assert.equal(tokenOk(SECRET, "unsubscribe", "abcdefgh1234", t), false, "a token is for one purpose only");
  assert.equal(tokenOk(SECRET, "confirm", "abcdefgh1235", t), false);
  assert.equal(tokenOk("another-secret-0123456789", "confirm", "abcdefgh1234", t), false);
  assert.equal(tokenOk(SECRET, "confirm", "abcdefgh1234", `${t.slice(0, -1)}${t.at(-1) === "A" ? "B" : "A"}`), false);
  assert.equal(tokenOk(SECRET, "confirm", "abcdefgh1234", t.slice(1)), false);
  for (const bad of [null, 5, "", "../../x", "a".repeat(41)]) assert.equal(tokenOk(SECRET, "confirm", bad, t), false);
  assert.deepEqual(cleanSwitch({ subscribed: true }), { subscribed: true });
  assert.deepEqual(cleanSwitch({ subscribed: false }), { subscribed: false });
  for (const bad of [null, [], {}, { subscribed: "true" }, { subscribed: 1 }, { subscribed: true, email: "x@y.example" }, { on: true }]) assert.equal(cleanSwitch(bad), null, JSON.stringify(bad));
  assert.equal(csvCell("=1+1@x.example"), "'=1+1@x.example");
  for (const c of ["+", "-", "@", "\t"]) assert.equal(csvCell(`${c}a`), `'${c}a`);
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.equal(csvCell("plain@x.example"), "plain@x.example");
  assert.match(PAGE_CSP, /^default-src 'self';/); assert.match(PAGE_CSP, /script-src 'self'/); assert.match(PAGE_CSP, /style-src 'self'/); assert.match(PAGE_CSP, /form-action 'self'/);
  assert.doesNotMatch(PAGE_CSP, /unsafe-inline|form-action 'none'/);
});

/* ---------- the routes, in process ---------- */
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "marketing-test-"));
process.on("exit", () => fs.rmSync(dir, { recursive: true, force: true }));
let now = T0;
const inbox = [], appCodes = [];
const mailer = { ready: true, async send(to, subject, text) { inbox.push({ to, subject, text }); } };
const sender = { ready: true, dev: false, async send(to, code) { appCodes.push({ to, code }); } };
const fast = 1000;
const baseConfig = (extra = {}) => ({ authSecret: SECRET, production: true, modules: [], baseUrl: "https://api.solia.example", accounts: { startPerMinute: fast, verifyPerMinute: fast, perMinute: fast, codesPerAddress: fast, deleteHookMs: 400 }, shop: { startPerMinute: fast, verifyPerMinute: fast, writePerMinute: fast, readPerMinute: fast, codesPerAddress: fast }, ...extra });
async function boot({ storeDir, config, env, mods = "all" }) {
  const store = new JsonStore(storeDir);
  const ctx = { config, store, onShutdown: [] };
  const app = express(); app.use(express.json()); app.use(express.urlencoded({ extended: false }));
  const list = mods === "all" ? [[accounts, { clock: () => now, sweepMs: 0, sender }], [shop, { clock: () => now, sweepMs: 0, mailer, owners: ["owner@solia.example"], tapFlushMs: 0 }], [marketing, { clock: () => now, sweepMs: 0, mailer, env }]] : [[marketing, { clock: () => now, sweepMs: 0, mailer, env }]];
  for (const [mod, opts] of list) { const r = express.Router(); mod.mount(r, ctx, opts); app.use(mod.basePath, r); }
  const srv = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  return { ctx, store, srv, B: `http://127.0.0.1:${srv.address().port}` };
}
const main = await boot({ storeDir: dir, config: baseConfig({ marketing: { signupPerMinute: fast, linkPerMinute: fast, appPerMinute: fast, readPerMinute: fast, writePerMinute: fast } }), env: { DATA_DIR: dir } });
const { ctx, B } = main;
test.after(async () => { for (const fn of ctx.onShutdown) await fn(); main.srv.close(); });
const req = (method, p, body, token, base = B) => fetch(`${base}${p}`, { method, redirect: "manual", headers: { ...(body !== undefined ? { "content-type": "application/json" } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
const form0 = (p, fields, base = B) => fetch(`${base}${p}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields).toString() });
// the sign-up's saving and mailing happen after the page is sent: wait for them before looking at the inbox or the disk
const form = async (p, fields, base = B, c = ctx) => { const r = await form0(p, fields, base); await r.clone().text(); await c.marketingSettled?.(); return r; };
// confirming is a POST (the link's GET only shows the button)
const confirmPost = (i, t = linkToken(SECRET, "confirm", i), base = B) => form("/api/marketing/confirm", { i, t }, base);
async function portalSignIn(email) {
  await req("POST", "/api/shop/auth/start", { email });
  const code = /(\d{6})/.exec(inbox.filter((m) => m.to === email && /code/.test(m.subject)).at(-1)?.subject || "")?.[1];
  return (await (await req("POST", "/api/shop/auth/verify", { email, code })).json()).token;
}
async function appSignIn(email) {
  await req("POST", "/api/accounts/email/start", { email });
  return (await req("POST", "/api/accounts/email/verify", { email, code: appCodes.filter((c) => c.to === email.toLowerCase()).at(-1).code })).json();
}
const file = (name) => { try { return fs.readFileSync(path.join(dir, `${name}.json`), "utf8"); } catch { return "[]"; } };
const disk = () => JSON.parse(file("marketing_list"));
const confirmLink = (to) => /(https:\S+\/confirm\?\S+)/.exec(inbox.filter((m) => m.to === to && /Confirm/.test(m.subject)).at(-1)?.text || "")?.[1];
const local = (url) => url.replace("https://api.solia.example", "");
const logs = [];
const orig = { log: console.log, warn: console.warn };
let maya, owner;
const ROW_KEYS = ["id", "email", "accountId", "source", "status", "consent", "consentAt", "confirmedAt"];

test("GET/PUT /me: the account's own address only; exactly { subscribed }; off deletes; no email → 409", async () => {
  await ctx.shopReady;
  console.log = (...a) => logs.push(a.join(" ")); console.warn = (...a) => logs.push(a.join(" "));
  assert.equal((await req("GET", "/api/marketing/me")).status, 401);
  assert.equal((await req("PUT", "/api/marketing/me", { subscribed: true })).status, 401);
  maya = await appSignIn("Maya@X.example");
  let r = await req("GET", "/api/marketing/me", undefined, maya.token);
  assert.equal(r.headers.get("cache-control"), "no-store");
  assert.deepEqual(await r.json(), { email: "maya@x.example", subscribed: false, canSubscribe: true }, "unticked: no row until she opts in");
  assert.deepEqual(disk(), []);
  for (const bad of [{ subscribed: true, email: "someone@else.example" }, { subscribed: "yes" }, {}, [true], { subscribed: 1 }]) assert.equal((await req("PUT", "/api/marketing/me", bad, maya.token)).status, 400, JSON.stringify(bad));
  assert.deepEqual(disk(), [], "nothing kept for a refused body");
  r = await req("PUT", "/api/marketing/me", { subscribed: true }, maya.token);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { email: "maya@x.example", subscribed: true, canSubscribe: true });
  assert.deepEqual(Object.keys(disk()[0]), ROW_KEYS);
  assert.deepEqual({ ...disk()[0], id: null }, { id: null, email: "maya@x.example", accountId: maya.account.id, source: "app", status: "subscribed", consent: CONSENT.app, consentAt: new Date(T0).toISOString(), confirmedAt: new Date(T0).toISOString() });
  assert.equal((await req("PUT", "/api/marketing/me", { subscribed: true }, maya.token)).status, 200);
  assert.equal(disk().length, 1, "a second on keeps one row");
  r = await req("PUT", "/api/marketing/me", { subscribed: false }, maya.token);
  assert.deepEqual(await r.json(), { email: "maya@x.example", subscribed: false, canSubscribe: true });
  assert.deepEqual(disk(), [], "off deletes the row, nothing kept");
  await req("PUT", "/api/marketing/me", { subscribed: true }, maya.token);
  // an account with no email (a Facebook sign-in keeps none)
  await ctx.store.apply("accounts", (rows) => { rows.push({ id: "noemailacct000000000001", provider: "facebook", key: "k-fb", email: "", name: "", createdAt: new Date(T0).toISOString() }); });
  const fbSid = "fb-session-id-0123456789";
  await ctx.store.insert("account_sessions", { sid: (await import("node:crypto")).createHash("sha256").update(fbSid).digest("base64url"), accountId: "noemailacct000000000001", createdAt: new Date(T0).toISOString() });
  const fbToken = accounts.signToken({ a: "noemailacct000000000001", s: fbSid, x: now + 86_400_000 }, accounts.accountKeys(SECRET).token);
  assert.deepEqual(await (await req("GET", "/api/marketing/me", undefined, fbToken)).json(), { email: null, subscribed: false, canSubscribe: false, reason: "no-email" });
  r = await req("PUT", "/api/marketing/me", { subscribed: true }, fbToken);
  assert.equal(r.status, 409); assert.equal((await r.json()).reason, "no-email");
  assert.equal(disk().length, 1);
});

const PAGE_HEADERS = (r) => {
  assert.match(r.headers.get("content-type"), /^text\/html/);
  assert.equal(r.headers.get("content-security-policy"), PAGE_CSP);
  assert.equal(r.headers.get("x-frame-options"), "DENY"); assert.equal(r.headers.get("referrer-policy"), "no-referrer");
  assert.equal(r.headers.get("x-content-type-options"), "nosniff"); assert.equal(r.headers.get("cache-control"), "no-store");
};
const noInline = (html) => { assert.doesNotMatch(html, /<script|<style|\sstyle=|\son[a-z]+=/i); };

test("POST /subscribe: the same page whatever happened; honeypot and invalid keep nothing; a pending row and one mail", async () => {
  const before = inbox.length;
  const answers = [];
  for (const fields of [{ email: "lea@y.example", company: "" }, { email: "bot@y.example", company: "ACME" }, { email: "not-an-address" }, { email: "maya@x.example" }, {}]) {
    const r = await form("/api/marketing/subscribe", fields);
    PAGE_HEADERS(r);
    const html = await r.text(); noInline(html);
    answers.push([r.status, html]);
  }
  assert.ok(answers.every((a) => a[0] === 200 && a[1] === answers[0][1]), "identical answers: nobody can test which addresses are listed");
  assert.match(answers[0][1], /If that address can get mail, we&#39;ve sent a link to confirm/);
  assert.deepEqual(inbox.slice(before).map((m) => m.to), ["lea@y.example"], "one mail: not the honeypot, not the invalid one, not the address already listed");
  assert.doesNotMatch(inbox.at(-1).text, /<|https?:\/\/(?!api\.solia\.example)/, "text only, links on this server only");
  const lea = disk().find((r) => r.email === "lea@y.example");
  assert.deepEqual(Object.keys(lea), ROW_KEYS);
  assert.deepEqual({ ...lea, id: null }, { id: null, email: "lea@y.example", accountId: null, source: "website", status: "pending", consent: CONSENT.website, consentAt: new Date(T0).toISOString(), confirmedAt: null });
  assert.ok(!disk().some((r) => /bot@|not-an/.test(r.email)));
  // again within 15 minutes: same page, no second mail; later: mailed again, but the sign-up time stays the first one
  await form("/api/marketing/subscribe", { email: "lea@y.example" });
  assert.equal(inbox.length, before + 1);
  now = T0 + HOUR;
  await form("/api/marketing/subscribe", { email: "Lea@Y.example" });
  assert.equal(inbox.length, before + 2);
  assert.equal(disk().filter((r) => r.email === "lea@y.example").length, 1);
  assert.equal(disk().find((r) => r.email === "lea@y.example").consentAt, new Date(T0).toISOString(), "the first sign-up's time: a repeat never extends the 48 hours");
  const raw = file("marketing_list");
  assert.doesNotMatch(raw, /127\.0\.0\.1|::1|ACME|company|user-agent|bot@/i, "no IP address, no body field");
});

test("POST /subscribe answers before anything is saved or mailed: a new address and a listed one look the same, in words and in time", async () => {
  let release; const gate = new Promise((r) => { release = r; });
  const realSend = mailer.send; let calls = 0;
  mailer.send = async (...a) => { calls++; await gate; return realSend(...a); };
  try {
    const t0 = Date.now();
    const fresh = await form0("/api/marketing/subscribe", { email: "timing-new@y.example" });
    const freshHtml = await fresh.text();
    const listed = await form0("/api/marketing/subscribe", { email: "maya@x.example" });
    const listedHtml = await listed.text();
    assert.equal(fresh.status, 200); assert.equal(listed.status, 200);
    assert.equal(freshHtml, listedHtml, "the same page");
    assert.ok(Date.now() - t0 < 2000);
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(calls, 1, "the new address's mail is still being sent (the mailer hasn't resolved) — and the page was already answered");
  } finally { release(); await ctx.marketingSettled(); mailer.send = realSend; }
  assert.ok(inbox.some((m) => m.to === "timing-new@y.example"), "sent once the mailer resolved");
  // a failing mailer: the page is the same, the fresh row is taken back, and the log has no address
  const n = logs.length;
  mailer.send = async () => { throw Object.assign(new Error("x"), { cat: "refused" }); };
  try {
    const r = await form("/api/marketing/subscribe", { email: "fails@y.example" });
    assert.equal(r.status, 200); assert.match(await r.text(), /we&#39;ve sent a link to confirm/);
  } finally { mailer.send = realSend; }
  assert.ok(!disk().some((x) => x.email === "fails@y.example"));
  assert.doesNotMatch(logs.slice(n).join("\n"), /@/);
  await ctx.store.apply("marketing_list", (rows) => { const k = rows.findIndex((x) => x.email === "timing-new@y.example"); if (k >= 0) rows.splice(k, 1); });
});

test("GET /confirm only shows a button (link scanners change nothing); POST confirms; tampered tokens refused", async () => {
  const url = confirmLink("lea@y.example");
  assert.ok(url);
  const u = new URL(url), i = u.searchParams.get("i"), t = u.searchParams.get("t");
  for (const bad of [`?i=${i}&t=${t.slice(0, -2)}xx`, `?i=${i}`, `?t=${t}`, `?i=${i}&t=${linkToken(SECRET, "unsubscribe", i)}`, `?i=x${i.slice(1)}&t=${t}`]) {
    const r = await req("GET", `/api/marketing/confirm${bad}`);
    assert.equal(r.status, 400, bad); PAGE_HEADERS(r);
  }
  for (const bad of [{ i, t: `${t.slice(0, -2)}xx` }, { i }, { t }, { i, t: linkToken(SECRET, "unsubscribe", i) }]) {
    const r = await form("/api/marketing/confirm", bad);
    assert.equal(r.status, 400, JSON.stringify(bad)); PAGE_HEADERS(r);
  }
  assert.equal(disk().find((r) => r.id === i).status, "pending");
  now = T0 + 2 * HOUR;
  // the link itself (what a scanner opens): a page with one Confirm button, nothing changed
  const g = await req("GET", local(url));
  assert.equal(g.status, 200); PAGE_HEADERS(g);
  const page = await g.text(); noInline(page);
  assert.equal((page.match(/<button/g) || []).length, 1, "one button");
  assert.match(page, /<form method="post" action="\/api\/marketing\/confirm">/);
  assert.match(page, /<button type="submit" class="btn primary">Confirm<\/button>/);
  assert.match(page, /never shares it for advertising/);
  assert.equal(disk().find((x) => x.id === i).status, "pending", "GET changes nothing");
  for (let k = 0; k < 3; k++) await req("GET", local(url));
  assert.equal(disk().find((x) => x.id === i).status, "pending", "opening the link again changes nothing");
  const r = await confirmPost(i, t);
  assert.equal(r.status, 200); PAGE_HEADERS(r);
  const html = await r.text(); noInline(html);
  assert.match(html, /You&#39;re on the list/);
  assert.doesNotMatch(html, /never sold or shared|sells or shares/);
  assert.deepEqual({ status: disk().find((x) => x.id === i).status, confirmedAt: disk().find((x) => x.id === i).confirmedAt }, { status: "subscribed", confirmedAt: new Date(T0 + 2 * HOUR).toISOString() });
  assert.equal((await confirmPost(i, t)).status, 200, "confirming twice is harmless");
  // a website sign-up for an address already on the list (here: once confirmed) mails nothing and keeps nothing more
  const n = inbox.length;
  await form("/api/marketing/subscribe", { email: "lea@y.example" });
  assert.equal(inbox.length, n); assert.equal(disk().filter((x) => x.email === "lea@y.example").length, 1);
});

test("pending rows expire 48 hours after the FIRST sign-up; repeats re-send at most RESEND_MAX times and never extend it", async () => {
  now = T0 + 3 * HOUR;
  const mails = () => inbox.filter((m) => m.to === "late@y.example").length;
  await form("/api/marketing/subscribe", { email: "late@y.example" });
  const url = confirmLink("late@y.example");
  // she (or someone) signs up again and again: one mail per 15 minutes at most, RESEND_MAX in all
  for (let h = 1; h <= 46; h++) { now = T0 + 3 * HOUR + h * HOUR; await form("/api/marketing/subscribe", { email: "late@y.example" }); }
  assert.equal(mails(), marketing.RESEND_MAX, "no more mails after RESEND_MAX");
  now = T0 + 3 * HOUR + 47 * HOUR;
  await ctx.marketingSweep();
  assert.ok(disk().some((r) => r.email === "late@y.example"), "still there at 47 hours");
  assert.equal(disk().find((r) => r.email === "late@y.example").consentAt, new Date(T0 + 3 * HOUR).toISOString());
  now = T0 + 3 * HOUR + 48 * HOUR + 1;
  assert.equal((await req("GET", local(url))).status, 404, "the link's page says it expired");
  const r = await confirmPost(new URL(url).searchParams.get("i"));
  assert.equal(r.status, 404); assert.match(await r.text(), /expired/);
  assert.ok(!disk().some((r) => r.email === "late@y.example"), "gone, nothing kept");
  assert.ok(disk().some((r) => r.email === "lea@y.example"), "a confirmed row never expires");
});

test("unsubscribe: the page with one button; POST deletes every row with that address; RFC 8058 one-click", async () => {
  now = T0 + 60 * HOUR;
  const lea = disk().find((r) => r.email === "lea@y.example");
  const t = linkToken(SECRET, "unsubscribe", lea.id);
  let r = await req("GET", `/api/marketing/unsubscribe?i=${lea.id}&t=${t}`);
  assert.equal(r.status, 200); PAGE_HEADERS(r);
  const html = await r.text(); noInline(html);
  assert.match(html, /deleted from Solia Health&#39;s list/); assert.doesNotMatch(html, /nothing about it is kept/);
  assert.equal((html.match(/<button/g) || []).length, 1, "one button");
  assert.match(html, /<form method="post" action="\/api\/marketing\/unsubscribe">/);
  assert.equal(disk().find((x) => x.id === lea.id).status, "subscribed", "GET changes nothing (mail scanners follow links)");
  assert.equal((await req("GET", `/api/marketing/unsubscribe?i=${lea.id}&t=${t.slice(0, -1)}${t.at(-1) === "A" ? "B" : "A"}`)).status, 400);
  assert.equal((await form("/api/marketing/unsubscribe", { i: lea.id, t: linkToken(SECRET, "confirm", lea.id) })).status, 400, "a confirm token can't unsubscribe");
  // the same address also on the list from an app account: unsubscribe takes both
  await ctx.store.apply("marketing_list", (rows) => { rows.push({ id: "secondrowforlea0001", email: "lea@y.example", accountId: "acct-lea", source: "app", status: "subscribed", consent: CONSENT.app, consentAt: new Date(now).toISOString(), confirmedAt: new Date(now).toISOString() }); });
  r = await form("/api/marketing/unsubscribe", { i: lea.id, t });
  assert.equal(r.status, 200); PAGE_HEADERS(r);
  assert.match(await r.text(), /You&#39;re off the list/);
  assert.ok(!disk().some((x) => x.email === "lea@y.example"), "every row with the address is gone");
  assert.equal((await form("/api/marketing/unsubscribe", { i: lea.id, t })).status, 200, "again: the same answer");
  // one-click (RFC 8058): i and t in the query, the body is List-Unsubscribe=One-Click
  await form("/api/marketing/subscribe", { email: "oneclick@y.example" });
  const oc = new URL(confirmLink("oneclick@y.example")).searchParams.get("i");
  await confirmPost(oc);
  r = await fetch(`${B}/api/marketing/unsubscribe?i=${oc}&t=${linkToken(SECRET, "unsubscribe", oc)}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "List-Unsubscribe=One-Click" });
  assert.equal(r.status, 200);
  assert.ok(!disk().some((x) => x.email === "oneclick@y.example"));
});

test("the owners' list, delete and CSV: owner only, audited without addresses, formulas escaped, confirmed only", async () => {
  owner = await portalSignIn("owner@solia.example");
  await req("POST", "/api/shop/invites", { email: "pat@oura.example", brandIds: ["oura"] }, owner);
  const partner = await portalSignIn("pat@oura.example");
  const id = disk()[0].id;
  for (const [m, p] of [["GET", "/api/marketing/list"], ["GET", "/api/marketing/list.csv"], ["DELETE", `/api/marketing/${id}`]]) {
    assert.equal((await req(m, p)).status, 401, `${m} ${p} nobody`);
    assert.equal((await req(m, p, undefined, maya.token)).status, 401, `${m} ${p} app token`);
    assert.equal((await req(m, p, undefined, partner)).status, 403, `${m} ${p} partner`);
  }
  // a formula-looking address, confirmed, and one left pending
  await form("/api/marketing/subscribe", { email: "=sum@z.example" });
  const f = new URL(confirmLink("=sum@z.example")).searchParams.get("i");
  await confirmPost(f);
  await form("/api/marketing/subscribe", { email: "waiting@z.example" });
  let r = await req("GET", "/api/marketing/list", undefined, owner);
  assert.equal(r.status, 200); assert.equal(r.headers.get("cache-control"), "no-store");
  const l = await r.json();
  assert.deepEqual(l.totals, { subscribed: 2, pending: 1, app: 1, website: 2 });
  assert.deepEqual(l.rows.map((x) => x.email), ["waiting@z.example", "=sum@z.example", "maya@x.example"], "newest first");
  for (const x of l.rows) assert.deepEqual(Object.keys(x), ["id", "email", "source", "status", "consentAt", "confirmedAt"]);
  r = await req("GET", "/api/marketing/list.csv", undefined, owner);
  assert.equal(r.headers.get("content-type"), "text/csv; charset=utf-8");
  assert.match(r.headers.get("content-disposition"), /filename="solia-email-list\.csv"/);
  const csv = (await r.text()).split("\r\n");
  assert.equal(csv[0], "email,source,subscribed_at,unsubscribe_url");
  assert.equal(csv.length, 4, "header, two confirmed rows, final line end: the pending one is left out");
  const sum = csv.find((x) => x.includes("sum@"));
  assert.ok(sum.startsWith("'=sum@z.example,website,"), sum);
  const unsub = sum.split(",").at(-1);
  assert.match(unsub, /^https:\/\/api\.solia\.example\/api\/marketing\/unsubscribe\?i=[\w-]+&t=[\w-]{43}$/);
  assert.equal((await req("GET", local(unsub))).status, 200, "the CSV's unsubscribe link works");
  assert.ok(!csv.some((x) => x.includes("waiting@")));
  r = await req("DELETE", `/api/marketing/${f}`, undefined, owner);
  assert.equal(r.status, 204);
  assert.ok(!disk().some((x) => x.id === f));
  assert.equal((await req("DELETE", `/api/marketing/${f}`, undefined, owner)).status, 404);
  const audit = JSON.parse(file("shop_audit")).filter((a) => /^email list/.test(a.action));
  assert.deepEqual(audit.map((a) => a.action), ["email list viewed", "email list exported", "email list address deleted"]);
  assert.doesNotMatch(JSON.stringify(audit.map((a) => [a.target, a.fields])), /@/, "no subscriber address in the audit log");
});

test("DELETE /api/accounts/me: her rows are gone BEFORE the answer; a failing awaited hook keeps the account", async () => {
  assert.ok(disk().some((r) => r.accountId === maya.account.id));
  // a slow awaited hook proves the answer waits for them
  let slowDone = false;
  const slow = async () => { await new Promise((r) => setTimeout(r, 150)); slowDone = true; };
  ctx.onAccountDeleteAwait.push(slow);
  // first: a hook that never finishes → 500 after the bound, and the account and her row are kept (she can retry)
  const hang = () => new Promise(() => {});
  ctx.onAccountDeleteAwait.push(hang);
  let r = await req("DELETE", "/api/accounts/me", undefined, maya.token);
  assert.equal(r.status, 500);
  assert.ok(JSON.parse(file("accounts")).some((a) => a.id === maya.account.id), "the account is kept");
  ctx.onAccountDeleteAwait.splice(ctx.onAccountDeleteAwait.indexOf(hang), 1);
  maya = await appSignIn("maya@x.example"); // her sessions were ended: sign in again and retry
  await req("PUT", "/api/marketing/me", { subscribed: true }, maya.token);
  assert.ok(disk().some((x) => x.accountId === maya.account.id));
  slowDone = false;
  r = await req("DELETE", "/api/accounts/me", undefined, maya.token);
  assert.equal(r.status, 204);
  assert.equal(slowDone, true, "the awaited hooks finished before the 204");
  assert.ok(!disk().some((x) => x.accountId === maya.account.id), "on disk, before the answer");
  assert.ok(!JSON.parse(file("accounts")).some((a) => a.id === maya.account.id));
  ctx.onAccountDeleteAwait.splice(ctx.onAccountDeleteAwait.indexOf(slow), 1);
});

test("GET /me: a confirmed website sign-up with her account's address counts as subscribed; off removes it too", async () => {
  const zoe = await appSignIn("zoe@x.example");
  assert.equal((await (await req("GET", "/api/marketing/me", undefined, zoe.token)).json()).subscribed, false);
  await form("/api/marketing/subscribe", { email: "Zoe@X.example" });
  const id = new URL(confirmLink("zoe@x.example")).searchParams.get("i");
  assert.equal((await (await req("GET", "/api/marketing/me", undefined, zoe.token)).json()).subscribed, false, "pending is not subscribed");
  await confirmPost(id);
  assert.deepEqual(await (await req("GET", "/api/marketing/me", undefined, zoe.token)).json(), { email: "zoe@x.example", subscribed: true, canSubscribe: true }, "matched by her account's address");
  const r = await req("PUT", "/api/marketing/me", { subscribed: false }, zoe.token);
  assert.equal((await r.json()).subscribed, false);
  assert.ok(!disk().some((x) => x.email === "zoe@x.example"));
});

test("a later sign-in with a changed address moves her row to it", async () => {
  const ana = await appSignIn("ana@x.example");
  await req("PUT", "/api/marketing/me", { subscribed: true }, ana.token);
  for (const fn of ctx.onAccountSignIn) await fn({ id: ana.account.id, email: "Ana.New@x.example" });
  assert.equal(disk().find((r) => r.accountId === ana.account.id).email, "ana.new@x.example");
});

test("nothing private in the log, and no IP address or body in any stored file", () => {
  console.log = orig.log; console.warn = orig.warn;
  assert.doesNotMatch(logs.join("\n"), /@|confirm\?|unsubscribe\?|ACME/, logs.join("\n"));
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) assert.doesNotMatch(fs.readFileSync(path.join(dir, f), "utf8"), /127\.0\.0\.1|::ffff|List-Unsubscribe|One-Click|"company"/, f);
});

test("production without DATA_DIR: every route answers 503", async () => {
  const d2 = fs.mkdtempSync(path.join(os.tmpdir(), "marketing-nodisk-"));
  const b = await boot({ storeDir: d2, config: baseConfig(), env: {} });
  try {
    for (const [m, p] of [["GET", "/api/marketing/me"], ["PUT", "/api/marketing/me"], ["POST", "/api/marketing/subscribe"], ["GET", "/api/marketing/confirm?i=abcdefgh&t=x"], ["POST", "/api/marketing/confirm"], ["GET", "/api/marketing/unsubscribe?i=abcdefgh&t=x"], ["POST", "/api/marketing/unsubscribe"], ["GET", "/api/marketing/list"], ["GET", "/api/marketing/list.csv"], ["DELETE", "/api/marketing/abcdefgh"]]) {
      const r = await req(m, p, m === "GET" || m === "DELETE" ? undefined : {}, undefined, b.B);
      assert.equal(r.status, 503, `${m} ${p}`);
      assert.deepEqual(await r.json(), { error: "the email list needs persistent storage (DATA_DIR)" });
    }
    assert.equal(fs.existsSync(path.join(d2, "marketing_list.json")), false);
  } finally { for (const fn of b.ctx.onShutdown) await fn(); b.srv.close(); fs.rmSync(d2, { recursive: true, force: true }); }
});

test("rate limits: per client, in memory, the address never kept as is", async () => {
  const d3 = fs.mkdtempSync(path.join(os.tmpdir(), "marketing-limit-"));
  const b = await boot({ storeDir: d3, config: baseConfig({ marketing: { signupPerMinute: 3, linkPerMinute: 2 } }), env: { DATA_DIR: d3 }, mods: "marketing" });
  try {
    const st = [];
    for (let i = 0; i < 5; i++) st.push((await form("/api/marketing/subscribe", { email: `r${i}@y.example` }, b.B)).status);
    assert.deepEqual(st, [200, 200, 200, 429, 429]);
    const lk = [];
    for (let i = 0; i < 4; i++) lk.push((await req("GET", "/api/marketing/confirm?i=abcdefgh&t=x", undefined, undefined, b.B)).status);
    assert.deepEqual(lk, [400, 400, 429, 429]);
    assert.doesNotMatch(fs.readdirSync(d3).map((f) => fs.readFileSync(path.join(d3, f), "utf8")).join(""), /127\.0\.0\.1/);
  } finally { for (const fn of b.ctx.onShutdown) await fn(); b.srv.close(); fs.rmSync(d3, { recursive: true, force: true }); }
});
