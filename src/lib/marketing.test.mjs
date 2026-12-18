// News emails (2026-12-17, docs/plans/email-list-usage.md Feature 1, lib/marketing.js). Run: npm run test:unit
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MARKETING_PATH, NEWS_ASK_KEY, cleanNewsState, getNews, putNews, sessionHasEmail, keepNewsAsk, takeNewsAsk, newsAskOnLoad, wantsNews, NEWS_COPY } from "./marketing.js";

const TOKEN = "tok.sig";
const answer = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

test("marketing: the server's answer is cleaned; no email means no switch", () => {
  assert.deepEqual(cleanNewsState({ email: "a@b.example", subscribed: true, canSubscribe: true }), { email: "a@b.example", subscribed: true, canSubscribe: true, reason: null });
  assert.deepEqual(cleanNewsState({ email: null, subscribed: false, canSubscribe: false, reason: "no-email" }), { email: null, subscribed: false, canSubscribe: false, reason: "no-email" });
  assert.equal(cleanNewsState({ email: "", subscribed: true, canSubscribe: true }).subscribed, false, "never shown as subscribed without an address");
  for (const bad of [null, [], "x", { subscribed: "yes" }]) assert.equal(cleanNewsState(bad), null);
});

test("marketing: GET and PUT carry only her sign-in, no cookie or referrer; the PUT body is exactly { subscribed }", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return answer(200, { email: "a@b.example", subscribed: init.method === "PUT" ? JSON.parse(init.body).subscribed : false, canSubscribe: true }); };
  const g = await getNews(TOKEN, { base: "https://api.example", fetchImpl });
  assert.equal(g.subscribed, false);
  const p = await putNews(TOKEN, true, { base: "https://api.example", fetchImpl });
  assert.equal(p.subscribed, true);
  assert.equal(calls.length, 2);
  for (const c of calls) {
    assert.equal(c.url, `https://api.example${MARKETING_PATH}`);
    assert.equal(c.init.credentials, "omit");
    assert.equal(c.init.referrerPolicy, "no-referrer");
    assert.equal(c.init.cache, "no-store");
    assert.equal(c.init.headers.authorization, `Bearer ${TOKEN}`);
  }
  assert.equal(calls[0].init.method, "GET");
  assert.equal(calls[0].init.body, undefined);
  assert.deepEqual(Object.keys(calls[0].init.headers), ["authorization"]);
  assert.equal(calls[1].init.method, "PUT");
  assert.deepEqual(Object.keys(calls[1].init.headers).sort(), ["authorization", "content-type"]);
  assert.deepEqual(JSON.parse(calls[1].init.body), { subscribed: true });
  assert.equal(MARKETING_PATH, "/api/marketing/me");
});

test("marketing: failures are plain errors; 409 means the account has no email", async () => {
  const no = await putNews(TOKEN, true, { base: "https://x", fetchImpl: async () => answer(409, { reason: "no-email" }) });
  assert.equal(no.reason, "no-email");
  await assert.rejects(putNews(TOKEN, true, { base: "https://x", fetchImpl: async () => answer(500, {}) }), (e) => e.status === 500);
  await assert.rejects(getNews(TOKEN, { base: "https://x", fetchImpl: async () => { throw new Error("offline"); } }), (e) => e.network === true);
  await assert.rejects(getNews(TOKEN, { base: "", fetchImpl: async () => answer(200, {}) }));
  await assert.rejects(getNews("", { base: "https://x", fetchImpl: async () => answer(200, {}) }));
  await assert.rejects(putNews(TOKEN, "yes", { base: "https://x", fetchImpl: async () => answer(200, {}) }));
});

test("marketing: the ticked box survives a redirect in this tab's sessionStorage, and is read once", () => {
  const m = new Map();
  const ss = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  assert.equal(takeNewsAsk(ss), false);
  keepNewsAsk(false, ss);
  assert.equal(m.size, 0, "an unticked box writes nothing");
  keepNewsAsk(true, ss);
  assert.deepEqual([...m.entries()], [[NEWS_ASK_KEY, "1"]]);
  assert.equal(takeNewsAsk(ss), true);
  assert.equal(takeNewsAsk(ss), false, "read once");
  const broken = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
  assert.doesNotThrow(() => keepNewsAsk(true, broken));
  assert.equal(takeNewsAsk(broken), false);
  assert.equal(takeNewsAsk(null), false);
});

test("marketing: a kept choice counts only on the redirect return with a code; every other load forgets it", () => {
  const m = new Map();
  const ss = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  // ticked, then the exchange failed or she pressed Back: the next load has no #oauth= code → forgotten unread
  for (const hash of ["", "#", "#oauth_error=denied", "#restored", "#oauth="]) {
    keepNewsAsk(true, ss);
    assert.equal(newsAskOnLoad(hash, ss), false, `load with ${JSON.stringify(hash)}`);
    assert.equal(m.size, 0, `flag cleared on ${JSON.stringify(hash)}`);
  }
  // the redirect's own return: read once
  keepNewsAsk(true, ss);
  assert.equal(newsAskOnLoad("#oauth=abc", ss), true);
  assert.equal(m.size, 0);
  assert.equal(newsAskOnLoad("#oauth=abc", ss), false, "read once");
  // a return with nothing kept
  assert.equal(newsAskOnLoad("#oauth=abc", ss), false);
  assert.equal(newsAskOnLoad("#oauth=abc", null), false);
  // the sign-in decision: only the box ticked now, or the choice read back for this redirect
  assert.equal(wantsNews({ ticked: false, redirectAsk: false }), false, "an unticked email sign-in never subscribes");
  assert.equal(wantsNews({}), false);
  assert.equal(wantsNews({ ticked: true }), true);
  assert.equal(wantsNews({ redirectAsk: true }), true);
  assert.equal(wantsNews({ ticked: "true", redirectAsk: 1 }), false, "only literal true counts");
});

test("marketing: copy says what it means, and the module never uses the registration email", () => {
  assert.equal(NEWS_COPY.box, "Email me news from Solia Health");
  for (const w of [/unsubscribe any time/, /Never sold, and never shared for advertising/, /health log is never involved/, /account email/]) assert.match(NEWS_COPY.boxHint, w);
  assert.equal(sessionHasEmail({ email: "" }), false);
  assert.equal(sessionHasEmail({ email: "a@b.example" }), true);
  const src = readFileSync(new URL("./marketing.js", import.meta.url), "utf8");
  assert.ok(!/^\s*import\s/m.test(src), "no imports");
  assert.ok(!/regAnswers|reg\.email|acct\.email/.test(src));
});
