// Email list and usage counts smoke test (docs/plans/email-list-usage.md).
//   node scripts/marketing-usage-smoke.js              starts its own servers on free ports (what smoke:all runs): a
//        production-mode server whose config is config/app.json plus "marketing" and "usage" (CYRA_CONFIG, a temp file),
//        with a temp DATA_DIR and a local mock of Resend (RESEND_API_BASE). The whole path end to end: the app switch,
//        the website double opt-in, one-click unsubscribe, the owner's list and CSV, the usage message and its masked
//        totals, account deletion removing her row before the answer, and the log (never an address). Then a production
//        server WITHOUT DATA_DIR answers 503 on both modules.
//   BASE=http://127.0.0.1:<port> node scripts/marketing-usage-smoke.js
//        only the public checks against a server that is already running (a development server lists both modules).
import http from "http";
import net from "net";
import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import { spawn } from "child_process";

const assert = (c, m) => { if (!c) { console.error("FAIL:", m); process.exitCode = 1; } else console.log("ok  ", m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const waitFor = async (url) => { for (let i = 0; i < 80; i++) { try { if ((await fetch(url)).ok) return; } catch { /* not yet */ } await sleep(100); } throw new Error("backend did not start"); };
const caller = (base) => (method, p, body, token) => fetch(`${base}${p}`, { method, headers: { ...(body !== undefined ? { "content-type": "application/json" } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
const form = (base, p, fields) => fetch(`${base}${p}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields).toString() });
const DAILY = { v: 1, platform: "web", version: "BUILD 2026.10.07-D", plan: "free", areas: ["home", "privacy"] };

/** The checks that need nothing but a running server. */
async function publicChecks(B) {
  const call = caller(B);
  assert((await call("POST", "/api/usage/daily", DAILY)).status === 204, "usage: a valid daily message → 204");
  assert((await call("POST", "/api/usage/daily", { ...DAILY, stage: "ttc" })).status === 400, "usage: an extra key → 400");
  assert((await call("POST", "/api/usage/daily", { ...DAILY, areas: ["home", "home"] })).status === 400, "usage: a duplicate area → 400");
  assert((await call("POST", "/api/usage/daily", { ...DAILY, plan: "trial" })).status === 400, "usage: plan is free or pro only → 400");
  assert((await call("GET", "/api/usage/totals")).status === 401, "usage: totals need an owner (401 without a sign-in)");
  const pages = [];
  for (const f of [{ email: `smoke-${crypto.randomBytes(4).toString("hex")}@example.com` }, { email: "nope" }, { email: "bot@example.com", company: "x" }]) {
    const r = await form(B, "/api/marketing/subscribe", f);
    pages.push([r.status, await r.text(), r.headers.get("content-security-policy")]);
  }
  assert(pages.every((p) => p[0] === 200 && p[1] === pages[0][1]), "marketing: the website form answers the same page whatever happened");
  assert(/default-src 'self'/.test(pages[0][2] || "") && !/<script|style=/.test(pages[0][1]), "marketing: the page has the portal's CSP and no inline script or style");
  assert((await call("GET", "/api/marketing/confirm?i=abcdefgh123&t=forged")).status === 400, "marketing: a forged confirm link → 400");
  assert((await form(B, "/api/marketing/confirm", { i: "abcdefgh123", t: "forged" })).status === 400, "marketing: a forged confirm POST → 400");
  assert((await call("GET", "/api/marketing/me")).status === 401, "marketing: the app switch needs a sign-in");
  assert((await call("GET", "/api/marketing/list")).status === 401, "marketing: the list needs an owner");
}

if (process.env.BASE) {
  const B = process.env.BASE.replace(/\/$/, "");
  await waitFor(`${B}/health`);
  await publicChecks(B);
  console.log(process.exitCode ? "MARKETING-USAGE SMOKE (public): FAILURES" : "MARKETING-USAGE SMOKE (public): all passed");
  process.exit();
}

// mock Resend
const inbox = [];
const resend = http.createServer((req, res) => { let raw = ""; req.on("data", (c) => (raw += c)); req.on("end", () => { if (req.url === "/emails" && req.headers.authorization === "Bearer re_test_key") { inbox.push(JSON.parse(raw)); res.writeHead(200, { "content-type": "application/json" }); return res.end("{\"id\":\"e\"}"); } res.writeHead(401); res.end(); }); });
const [RP, P, P2] = [await freePort(), await freePort(), await freePort()];
await new Promise((r) => resend.listen(RP, "127.0.0.1", r));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "marketing-usage-smoke-"));
const prodCfg = JSON.parse(fs.readFileSync(new URL("../config/app.json", import.meta.url), "utf8"));
prodCfg.modules = [...prodCfg.modules, "marketing", "usage"];
prodCfg.storage = { driver: "json", dir: path.join(tmp, "no-data-dir") }; // where the DATA_DIR-less server writes (never ./data)
const cfgFile = path.join(tmp, "app.json");
fs.writeFileSync(cfgFile, JSON.stringify(prodCfg));
const real = () => crypto.randomBytes(32).toString("hex");
const start = (env, port) => {
  let out = "";
  const proc = spawn(process.execPath, ["server.js"], { env: { ...process.env, NODE_ENV: "production", PORT: String(port), DATA_DIR: path.join(tmp, `data-${port}`), CYRA_CONFIG: cfgFile, ADMIN_KEY: real(), AUTH_SECRET: real(), ADMIN_EMAILS: "owner@solia.example", RESEND_API_KEY: "re_test_key", RESEND_API_BASE: `http://127.0.0.1:${RP}`, EMAIL_FROM: "Solia Health <news@solia.example>", PUBLIC_BASE_URL: `http://127.0.0.1:${port}`, REVENUECAT_SECRET_KEY: "", REVENUECAT_PROJECT_ID: "", ANTHROPIC_API_KEY: "", IMPACT_ACCOUNT_SID: "", IMPACT_AUTH_TOKEN: "", ...env }, stdio: ["ignore", "pipe", "pipe"] });
  proc.stdout.on("data", (d) => { out += d; }); proc.stderr.on("data", (d) => { out += d; });
  return { proc, log: () => out, stop: () => new Promise((r) => { proc.once("exit", r); proc.kill("SIGTERM"); setTimeout(r, 3000); }) };
};
const lastCode = (to, re) => /(\d{6})/.exec(inbox.filter((m) => m.to[0] === to && re.test(m.subject)).at(-1)?.subject || "")?.[1];
async function portalIn(call, email) { await call("POST", "/api/shop/auth/start", { email }); await sleep(50); const r = await call("POST", "/api/shop/auth/verify", { email, code: lastCode(email, /portal/) }); return r.ok ? (await r.json()).token : null; }
async function appIn(call, email) { await call("POST", "/api/accounts/email/start", { email }); await sleep(50); const r = await call("POST", "/api/accounts/email/verify", { email, code: lastCode(email, /sign-in code/) }); return r.ok ? r.json() : null; }

const srv = start({}, P);
try {
  const B = `http://127.0.0.1:${P}`, call = caller(B);
  await waitFor(`${B}/health`);
  assert(/module mounted: marketing/.test(srv.log()) && /module mounted: usage/.test(srv.log()), "production with both listed: marketing and usage are mounted (after shop and accounts)");
  await publicChecks(B);
  const owner = await portalIn(call, "owner@solia.example");
  // the website double opt-in
  const n0 = inbox.length;
  await form(B, "/api/marketing/subscribe", { email: "lea@example.com" });
  let mail = null; // the page is answered first; the mail follows
  for (let i = 0; i < 50 && !mail; i++) { await sleep(50); mail = inbox.slice(n0).find((m) => m.to[0] === "lea@example.com"); }
  const confirm = /(http:\S+\/confirm\?\S+)/.exec(mail?.text || "")?.[1];
  assert(!!confirm && !mail.html && Object.keys(mail).sort().join() === "from,subject,text,to", "marketing: one text-only confirmation mail with the link");
  const g = await fetch(confirm), gHtml = await g.text();
  const pendingNow = (await (await call("GET", "/api/marketing/list", undefined, owner)).json()).rows.find((r) => r.email === "lea@example.com")?.status;
  assert(g.status === 200 && /<button type="submit" class="btn primary">Confirm<\/button>/.test(gHtml) && pendingNow === "pending", "marketing: the link shows a Confirm button and changes nothing (link scanners)");
  const cu = new URL(confirm);
  const c = await form(B, "/api/marketing/confirm", { i: cu.searchParams.get("i"), t: cu.searchParams.get("t") });
  assert(c.status === 200 && /You&#39;re on the list/.test(await c.text()), "marketing: pressing Confirm (POST) confirms");
  // the app switch
  const maya = await appIn(call, "maya@example.com");
  const on = await (await call("PUT", "/api/marketing/me", { subscribed: true }, maya.token)).json();
  assert(on.subscribed === true && on.email === "maya@example.com", "marketing: the app switch subscribes the account's own address");
  // the owner's list and CSV
  const list = await (await call("GET", "/api/marketing/list", undefined, owner)).json();
  assert(list.totals.subscribed === 2 && list.totals.app === 1 && list.totals.pending === 1, "marketing: the owner's list totals");
  const csv = await (await call("GET", "/api/marketing/list.csv", undefined, owner)).text();
  const leaLine = csv.split("\r\n").find((l) => l.startsWith("lea@example.com,"));
  assert(csv.startsWith("email,source,subscribed_at,unsubscribe_url\r\n") && !!leaLine, "marketing: the CSV of confirmed addresses");
  // one-click unsubscribe from the CSV's link
  const u = leaLine.split(",").at(-1);
  const oc = await fetch(u, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "List-Unsubscribe=One-Click" });
  assert(oc.status === 200 && !(await (await call("GET", "/api/marketing/list", undefined, owner)).json()).rows.some((r) => r.email === "lea@example.com"), "marketing: one-click unsubscribe deletes the row");
  // account deletion: her row is gone before the answer
  assert((await call("DELETE", "/api/accounts/me", undefined, maya.token)).status === 204, "accounts: delete answers 204");
  assert(!(await (await call("GET", "/api/marketing/list", undefined, owner)).json()).rows.some((r) => r.email === "maya@example.com"), "marketing: her row was gone when the delete answered");
  // usage totals, masked
  const t = await (await call("GET", "/api/usage/totals?days=7", undefined, owner)).json();
  assert(t.devices.text === "fewer than 10" && t.devices.n === null && t.dims.platform.every((x) => x.n === null), "usage: one device shows as \"fewer than 10\"");
  const files = fs.readdirSync(path.join(tmp, `data-${P}`)).filter((f) => f.endsWith(".json"));
  const stored = files.map((f) => fs.readFileSync(path.join(tmp, `data-${P}`, f), "utf8")).join("\n");
  assert(!/127\.0\.0\.1"|One-Click|"company"/.test(stored), "store: no IP address and no request body in any file");
  assert(!/@example\.com|confirm\?|unsubscribe\?/.test(srv.log()), "log: never an address or a link");
} finally { await srv.stop(); }

// production without DATA_DIR: both modules refuse
{
  const s2 = start({ DATA_DIR: "" }, P2);
  try {
    const B = `http://127.0.0.1:${P2}`, call = caller(B);
    await waitFor(`${B}/health`);
    const a = await call("POST", "/api/usage/daily", DAILY), b = await form(B, "/api/marketing/subscribe", { email: "x@example.com" });
    assert(a.status === 503 && b.status === 503 && (await b.json()).error === "the email list needs persistent storage (DATA_DIR)", "without DATA_DIR in production: 503 on both, so nothing is silently lost");
  } finally { await s2.stop(); }
}
resend.close();
fs.rmSync(tmp, { recursive: true, force: true });
console.log(process.exitCode ? "MARKETING-USAGE SMOKE: FAILURES" : "MARKETING-USAGE SMOKE: all passed");
