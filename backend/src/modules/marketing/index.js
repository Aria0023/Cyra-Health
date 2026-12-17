// The marketing email list (docs/plans/email-list-usage.md, Feature 1; owner request 2026-12-17). OPT-IN ONLY: nothing
// is pre-ticked, a row exists only after she turned the app switch on or confirmed a website sign-up from her inbox.
// Unsubscribe is one step and deletes the address from the list. Never sold, and never shared for advertising (the
// owner's email tool and Resend hold copies only to send the mail). The mail itself is sent from the owner's chosen
// tool with the CSV export; this server sends only the website confirmation mail (Resend, text only, no tracking).
// An email address is not health data, but the fact of using the app can be: treat this list as private.
//
//   GET    /api/marketing/me             app (Bearer): { email: string|null, subscribed, canSubscribe, reason?: "no-email" }
//   PUT    /api/marketing/me             app (Bearer): body exactly { subscribed: boolean } → the same shape. The address
//                                        is the ACCOUNT's (normalised), never read from the body. No email → 409.
//   POST   /api/marketing/subscribe      the website form (urlencoded: email, honeypot company) → always the same HTML
//                                        page, whatever happened, so nobody can learn which addresses are listed. The
//                                        page is sent FIRST; saving and mailing happen after it, so the time it takes
//                                        doesn't tell either (a new address waits for nothing an old one doesn't)
//   GET    /api/marketing/confirm        ?i=&t= → HTML page with one "Confirm" button; changes nothing (mail scanners
//                                        open links)
//   POST   /api/marketing/confirm        i, t (form) → pending → subscribed
//   GET    /api/marketing/unsubscribe    ?i=&t= → HTML page with one button
//   POST   /api/marketing/unsubscribe    i, t (query or form; RFC 8058 "List-Unsubscribe=One-Click" body accepted) →
//                                        every row with that address is deleted → HTML "You're off the list"
//   GET    /api/marketing/list           OWNER: { totals: { subscribed, pending, app, website }, rows: [...] }
//   GET    /api/marketing/list.csv       OWNER: confirmed rows only: email,source,subscribed_at,unsubscribe_url
//   DELETE /api/marketing/:id            OWNER: 204
//
// What is stored ("marketing_list"): { id, email (normalised), accountId|null, source: "app"|"website",
//   status: "pending"|"subscribed", consent: "<version id>", consentAt, confirmedAt|null }. Nothing else: no IP address,
//   no user agent, no request body. Unsubscribing deletes the row (and any other row with the same address).
// Retention: a pending row is deleted 48 hours after the FIRST sign-up for it (consentAt never moves; on every request,
//   at start and hourly); until then a repeated sign-up re-sends the mail at most once per 15 minutes and at most
//   RESEND_MAX times (counted in memory only), and after it a new sign-up starts afresh. A row with an
//   accountId is deleted with the account, and the deletion has finished before DELETE /api/accounts/me answers (an
//   awaited account-delete hook, accounts/index.js).
// Links: HMAC-SHA256 over "purpose:id" with the server's AUTH_SECRET, base64url, compared in constant time.
// Production without DATA_DIR: every route answers 503, so a sign-up or an unsubscribe can never be silently lost
//   (without a persistent disk every deploy would wipe the list, unsubscribes included).
// Rate limits: in memory per client address (core/memory.js: a salted hash, dropped about a minute after the last
//   request). The server never stores an IP address.
// NEVER LOGGED: no address, token or body reaches the log (server.js gives this path its own parsers); a failure logs a
//   fixed category. Development without RESEND_API_KEY prints the confirmation link for the address, like the shop.
// Every write goes through store.apply() (all or nothing; core/store.js).
// Needs the shop module (the portal's sign-in) mounted before it for the owner routes, and the accounts module for the
// app switch. Turned on by listing "marketing" in backend/config/app.json (after shop and accounts) once DATA_DIR is a
// persistent disk (docs/plans/email-list-usage.md, "Turning it on").
import crypto from "crypto";
import { rateLimiter } from "../../core/memory.js";
import { normEmail, isEmail, resendMailer } from "../accounts/index.js";
import { CSP as PORTAL_CSP } from "../portal/index.js";

export const basePath = "/api/marketing";
export const COLL = "marketing_list";
export const CONSENT = Object.freeze({ app: "app-2026-12", website: "website-2026-12" });
export const PENDING_MS = 48 * 3_600_000;
export const LIST_MAX = 100_000;
export const PENDING_MAX = 5_000;
const RESEND_GAP_MS = 15 * 60_000; // a pending address gets at most one confirmation mail per 15 minutes
export const RESEND_MAX = 3; // and at most this many in its 48 hours
export const NO_DISK = "the email list needs persistent storage (DATA_DIR)";
// The portal page's headers, except that the unsubscribe page's one button may post to this origin.
export const PAGE_CSP = PORTAL_CSP.replace("form-action 'none'", "form-action 'self'");
/** The words about sharing, used on every page and mail (true of the build: the owner's email tool and Resend hold copies
    only to send the mail; the legal drafts say the same). */
export const NOT_SOLD = "Solia Health never sells this list, and never shares it for advertising.";
const ID_RE = /^[A-Za-z0-9_-]{8,40}$/;

/** The link token for `purpose` ("confirm" | "unsubscribe") and a row id. */
export const linkToken = (secret, purpose, id) => crypto.createHmac("sha256", String(secret)).update(`${purpose}:${id}`).digest("base64url");
/** Whether `t` is the token for purpose and id (constant time). */
export function tokenOk(secret, purpose, id, t) {
  if (typeof id !== "string" || !ID_RE.test(id) || typeof t !== "string" || t.length > 100) return false;
  const want = Buffer.from(linkToken(secret, purpose, id)), got = Buffer.from(t);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}
/** A CSV cell: a value that a spreadsheet would read as a formula gets a leading ' (formula-injection guard). */
export const csvCell = (v) => { let s = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
/** body → { subscribed } | null. Exactly { subscribed: boolean }: any other key or type is refused. */
export function cleanSwitch(b) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return null;
  const keys = Object.keys(b);
  return keys.length === 1 && keys[0] === "subscribed" && typeof b.subscribed === "boolean" ? { subscribed: b.subscribed } : null;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function mount(router, ctx, { clock = Date.now, sweepMs = 3_600_000, mailer, env = process.env } = {}) {
  const { config, store } = ctx;
  const production = !!config.production;
  const cfg = config.marketing || {};
  const secret = config.authSecret;
  const iso = () => new Date(clock()).toISOString();
  const base = () => (String(env.PUBLIC_BASE_URL || env.RENDER_EXTERNAL_URL || config.baseUrl || "").trim()).replace(/\/$/, "");
  const link = (purpose, id) => `${base()}${basePath}/${purpose}?i=${encodeURIComponent(id)}&t=${linkToken(secret, purpose, id)}`;

  // mail: Resend when configured; development without a key logs the link; production without one keeps nothing
  const resend = mailer !== undefined ? mailer : resendMailer();
  const mail = resend
    ? { ready: true, send: (to, subject, text) => resend.send(to, subject, text) }
    : production
      ? { ready: false, send: async () => { throw Object.assign(new Error("send"), { cat: "email not configured" }); } }
      : { ready: true, send: async (to, subject, text) => { console.log(`[cyra] marketing (development, RESEND_API_KEY not set): "${subject}" for ${to}: ${text.split("\n").find((l) => /https?:/.test(l)) || ""}`); } };

  const L = {
    app: rateLimiter({ perMinute: cfg.appPerMinute || 30 }),
    signup: rateLimiter({ perMinute: cfg.signupPerMinute || 5, globalPerMinute: cfg.signupGlobalPerMinute || 120 }),
    link: rateLimiter({ perMinute: cfg.linkPerMinute || 20, globalPerMinute: cfg.linkGlobalPerMinute || 1200 }),
    read: rateLimiter({ perMinute: cfg.readPerMinute || 120 }),
    write: rateLimiter({ perMinute: cfg.writePerMinute || 60 }),
  };
  const noStore = (req, res, next) => { res.set("cache-control", "no-store"); next(); };
  const limited = (lim, html = false) => (req, res, next) => {
    if (lim(req.ip)) return next();
    return html ? sendPage(res, 429, "Too many tries", ["Please wait a minute and try again."]) : res.status(429).json({ error: "too many requests — try again in a minute" });
  };
  // No persistent disk in production: refuse everything rather than lose a sign-up or, worse, an unsubscribe.
  const diskOk = () => !production || !!String(env.DATA_DIR || "").trim();
  router.use((req, res, next) => (diskOk() ? next() : res.status(503).set("cache-control", "no-store").json({ error: NO_DISK })));

  /* ---------- retention: pending rows expire after 48 hours ---------- */
  const expired = (r) => r.status !== "subscribed" && !(Date.parse(r.consentAt) > clock() - PENDING_MS);
  const sent = new Map(); // pending row id → { at, n }: when and how often its confirmation was mailed (memory only)
  async function sweep() {
    for (const [id, x] of sent) if (x.first <= clock() - PENDING_MS) sent.delete(id);
    try {
      if (!(await store.find(COLL, expired)).length) return 0;
      return await store.apply(COLL, (rows) => { let n = 0; for (let i = rows.length - 1; i >= 0; i--) if (expired(rows[i])) { rows.splice(i, 1); n++; } return n; });
    } catch { console.warn("[cyra] marketing: the expiry sweep could not be written"); return 0; }
  }
  const started = diskOk() ? sweep() : Promise.resolve(0);
  let timer = null;
  if (sweepMs > 0) { timer = setInterval(() => { if (diskOk()) sweep(); }, sweepMs); timer.unref?.(); }
  ctx.onShutdown?.push(async () => { if (timer) clearInterval(timer); for (const l of Object.values(L)) l.stop(); });
  ctx.marketingSweep = sweep; // tests
  router.use(async (req, res, next) => { try { await started; } catch { /* best effort */ } next(); });

  /* ---------- deleted with the account, before DELETE /api/accounts/me answers ---------- */
  ctx.onAccountDeleteAwait ||= [];
  ctx.onAccountDeleteAwait.push(async ({ id }) => {
    if (!id || !(await store.find(COLL, (r) => r.accountId === id)).length) return;
    await store.apply(COLL, (rows) => { for (let i = rows.length - 1; i >= 0; i--) if (rows[i].accountId === id) rows.splice(i, 1); });
  });
  // A later sign-in may bring a different address (Apple, Google): the row follows the account's current one.
  ctx.onAccountSignIn ||= [];
  ctx.onAccountSignIn.push(async ({ id, email }) => {
    const e = normEmail(email);
    if (!id || !isEmail(e) || !(await store.find(COLL, (r) => r.accountId === id && r.email !== e)).length) return;
    await store.apply(COLL, (rows) => { for (const r of rows) if (r.accountId === id) r.email = e; });
  });

  /* ---------- HTML pages (no inline script or style; the portal's stylesheet) ---------- */
  function sendPage(res, status, title, paras, form = null) {
    res.status(status).set({
      "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": PAGE_CSP, "x-frame-options": "DENY",
      "referrer-policy": "no-referrer", "x-content-type-options": "nosniff", "cross-origin-opener-policy": "same-origin",
    });
    const body = paras.map((p) => `<p>${esc(p)}</p>`).join("\n    ");
    const f = form ? `\n    <form method="post" action="${esc(form.action)}"><input type="hidden" name="i" value="${esc(form.i)}"><input type="hidden" name="t" value="${esc(form.t)}"><button type="submit" class="btn primary">${esc(form.label)}</button></form>` : "";
    res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="robots" content="noindex">
  <title>${esc(title)} · Solia Health</title>
  <link rel="stylesheet" href="/portal/portal.css">
</head>
<body>
  <main id="main">
    <h1>${esc(title)}</h1>
    ${body}${f}
  </main>
</body>
</html>
`);
  }
  const SENT = ["If that address can get mail, we've sent a link to confirm.", "The link works for 48 hours. Nothing is kept unless you confirm, and every email from us has a one-step unsubscribe link."];
  const BAD_LINK = ["This link isn't complete or has expired. Copy the whole link from the email, or sign up again."];

  /* ---------- the app's switch (her account's own address) ---------- */
  const view = async (acct) => {
    const email = isEmail(normEmail(acct.email)) ? normEmail(acct.email) : null;
    // her account's row, or a row with her account's address (e.g. a website sign-up she confirmed): either way she gets mail
    const subscribed = !!(await store.findOne(COLL, (r) => r.status === "subscribed" && (r.accountId === acct.id || (!!email && r.email === email))));
    return email ? { email, subscribed, canSubscribe: true } : { email: null, subscribed, canSubscribe: false, reason: "no-email" };
  };
  const signedIn = async (req, res) => {
    const w = typeof ctx.accountWho === "function" ? await ctx.accountWho(req) : null;
    if (!w) res.status(401).json({ error: "not signed in" });
    return w;
  };
  router.get("/me", noStore, limited(L.app), async (req, res) => {
    const w = await signedIn(req, res); if (!w) return;
    res.json(await view(w.acct));
  });
  router.put("/me", noStore, limited(L.app), async (req, res) => {
    const w = await signedIn(req, res); if (!w) return;
    const s = cleanSwitch(req.body);
    if (!s) return res.status(400).json({ error: "send { subscribed: true | false } and nothing else" });
    const email = normEmail(w.acct.email);
    if (s.subscribed) {
      if (!isEmail(email)) return res.status(409).json({ error: "this account has no email address", reason: "no-email" });
      const full = await store.apply(COLL, (rows) => {
        if (rows.some((r) => r.accountId === w.acct.id)) { for (const r of rows) if (r.accountId === w.acct.id) Object.assign(r, { email, status: "subscribed", confirmedAt: r.confirmedAt || iso() }); return false; }
        if (rows.length >= LIST_MAX) return true;
        const at = iso();
        rows.push({ id: crypto.randomBytes(12).toString("base64url"), email, accountId: w.acct.id, source: "app", status: "subscribed", consent: CONSENT.app, consentAt: at, confirmedAt: at });
        return false;
      });
      if (full) return res.status(503).json({ error: "the email list is full — try again later" });
    } else {
      // Off means no mail at all: her account's row and any other row with the same address go.
      await store.apply(COLL, (rows) => { for (let i = rows.length - 1; i >= 0; i--) if (rows[i].accountId === w.acct.id || (isEmail(email) && rows[i].email === email)) rows.splice(i, 1); });
    }
    res.json(await view(w.acct));
  });

  /* ---------- the website form: double opt-in, the same answer whatever happened ---------- */
  // The sign-up's work, done AFTER the page is sent. Errors are logged as a fixed category, never with the address.
  async function signUp(email) {
    await sweep();
    const now = clock();
    const r = await store.apply(COLL, (rows) => {
      if (rows.some((x) => x.email === email && x.status === "subscribed")) return null; // already on the list: nothing to do
      const p = rows.find((x) => x.email === email && x.source === "website" && x.status === "pending");
      if (p) { // a repeat within its 48 hours: consentAt stays the first sign-up's, so the row still expires on time
        const s = sent.get(p.id);
        if (s && (s.at > now - RESEND_GAP_MS || s.n >= RESEND_MAX)) return null;
        return { id: p.id, fresh: false };
      }
      if (rows.length >= LIST_MAX || rows.filter((x) => x.status === "pending").length >= PENDING_MAX) return null;
      const row = { id: crypto.randomBytes(12).toString("base64url"), email, accountId: null, source: "website", status: "pending", consent: CONSENT.website, consentAt: new Date(now).toISOString(), confirmedAt: null };
      rows.push(row);
      return { id: row.id, fresh: true };
    });
    if (!r) return;
    const s = sent.get(r.id) || { first: now, at: 0, n: 0 };
    sent.set(r.id, { first: s.first, at: now, n: s.n + 1 });
    try {
      await mail.send(email, "Confirm: news from Solia Health",
        `Someone (we hope you) asked to get news from Solia Health at this address.\n\nTo confirm, open this link within 48 hours and press Confirm:\n${link("confirm", r.id)}\n\nIf it wasn't you, ignore this email: nothing is kept unless you confirm, and the request is deleted 48 hours after it was first made.\n\n${NOT_SOLD}`);
    } catch (e) {
      console.warn(`[cyra] marketing: confirmation not sent (${String(e?.cat || "network").slice(0, 60)})`);
      if (r.fresh) { sent.delete(r.id); await store.apply(COLL, (rows) => { const i = rows.findIndex((x) => x.id === r.id && x.status === "pending"); if (i >= 0) rows.splice(i, 1); }); }
    }
  }
  const inflight = new Set();
  ctx.marketingSettled = async () => { while (inflight.size) await Promise.allSettled([...inflight]); }; // tests
  router.post("/subscribe", limited(L.signup, true), (req, res) => {
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const email = normEmail(b.email);
    const honeypot = typeof b.company === "string" ? b.company.trim() : b.company != null;
    // The same page, sent before anything is looked up, saved or mailed: neither its words nor its timing can tell
    // whether the address was new, pending, already listed, invalid or a bot's.
    sendPage(res, 200, "Check your inbox", SENT);
    if (honeypot || !isEmail(email) || !mail.ready) return;
    const job = signUp(email).catch(() => console.warn("[cyra] marketing: a sign-up could not be saved")).finally(() => inflight.delete(job));
    inflight.add(job);
  });

  // GET only shows a button (an email security scanner that opens the link changes nothing); POST confirms.
  const linkArgs = (req) => { const b = req.body && typeof req.body === "object" ? req.body : {}; return [String(req.query.i || b.i || ""), String(req.query.t || b.t || "")]; };
  router.get("/confirm", limited(L.link, true), async (req, res) => {
    const [i, t] = linkArgs(req);
    if (!tokenOk(secret, "confirm", i, t)) return sendPage(res, 400, "That link doesn't work", BAD_LINK);
    const row = await store.findOne(COLL, (r) => r.id === i);
    if (!row || expired(row)) return sendPage(res, 404, "That link has expired", BAD_LINK);
    sendPage(res, 200, "Confirm news from Solia Health", ["Press Confirm to get news from Solia Health at this address. Every email has a one-step unsubscribe link.", NOT_SOLD], { action: `${basePath}/confirm`, i, t, label: "Confirm" });
  });
  router.post("/confirm", limited(L.link, true), async (req, res) => {
    const [i, t] = linkArgs(req);
    if (!tokenOk(secret, "confirm", i, t)) return sendPage(res, 400, "That link doesn't work", BAD_LINK);
    await sweep();
    const done = await store.apply(COLL, (rows) => {
      const row = rows.find((r) => r.id === i);
      if (!row) return false;
      if (row.status !== "subscribed") {
        if (rows.some((r) => r.email === row.email && r.status === "subscribed" && r.id !== row.id)) { rows.splice(rows.indexOf(row), 1); return true; } // already on the list another way
        Object.assign(row, { status: "subscribed", confirmedAt: iso() });
      }
      return true;
    });
    sent.delete(i);
    if (!done) return sendPage(res, 404, "That link has expired", BAD_LINK);
    sendPage(res, 200, "You're on the list", ["Thank you: you'll get news from Solia Health at this address.", `Every email has a one-step unsubscribe link. ${NOT_SOLD}`]);
  });

  const unsubForm = (i, t) => ({ action: `${basePath}/unsubscribe`, i, t, label: "Unsubscribe" });
  router.get("/unsubscribe", limited(L.link, true), (req, res) => {
    const i = String(req.query.i || ""), t = String(req.query.t || "");
    if (!tokenOk(secret, "unsubscribe", i, t)) return sendPage(res, 400, "That link doesn't work", ["This unsubscribe link isn't complete. Copy the whole link from the email, or turn the switch off in the app under You → Plan & account."]);
    sendPage(res, 200, "Unsubscribe", ["Stop getting news from Solia Health at this address? Your address is deleted from Solia Health's list."], unsubForm(i, t));
  });
  router.post("/unsubscribe", limited(L.link, true), async (req, res) => {
    const [i, t] = linkArgs(req);
    if (!tokenOk(secret, "unsubscribe", i, t)) return sendPage(res, 400, "That link doesn't work", ["This unsubscribe link isn't complete. Copy the whole link from the email, or turn the switch off in the app under You → Plan & account."]);
    await store.apply(COLL, (rows) => {
      const row = rows.find((r) => r.id === i);
      if (!row) return;
      for (let k = rows.length - 1; k >= 0; k--) if (rows[k].id === i || rows[k].email === row.email) rows.splice(k, 1);
    });
    sendPage(res, 200, "You're off the list", ["Your address has been deleted from Solia Health's email list. You won't get news from us again unless you sign up again."]);
  });

  /* ---------- the owners' page ---------- */
  if (ctx.portal) {
    const owner = ctx.portal.auth("owner"), { audit } = ctx.portal;
    const publicRow = (r) => ({ id: r.id, email: r.email, source: r.source, status: r.status, consentAt: r.consentAt, confirmedAt: r.confirmedAt || null });
    router.get("/list", limited(L.read), owner, async (req, res) => {
      await sweep();
      const rows = await store.find(COLL);
      await audit(req.portal.email, "email list viewed", "marketing:list", { rows: rows.length });
      res.json({
        totals: { subscribed: rows.filter((r) => r.status === "subscribed").length, pending: rows.filter((r) => r.status !== "subscribed").length, app: rows.filter((r) => r.source === "app").length, website: rows.filter((r) => r.source === "website").length },
        rows: rows.map(publicRow).reverse(),
      });
    });
    router.get("/list.csv", limited(L.read), owner, async (req, res) => {
      await sweep();
      const seen = new Set(), lines = [];
      for (const r of await store.find(COLL, (x) => x.status === "subscribed")) {
        if (seen.has(r.email)) continue;
        seen.add(r.email);
        lines.push([r.email, r.source, r.confirmedAt || r.consentAt, link("unsubscribe", r.id)].map(csvCell).join(","));
      }
      await audit(req.portal.email, "email list exported", "marketing:list", { rows: lines.length });
      res.set({ "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="solia-email-list.csv"', "cache-control": "no-store" });
      res.send([["email", "source", "subscribed_at", "unsubscribe_url"].join(","), ...lines].join("\r\n") + "\r\n");
    });
    router.delete("/:id", limited(L.write), owner, async (req, res) => {
      const id = String(req.params.id).slice(0, 40);
      const n = await store.apply(COLL, (rows) => { const k = rows.findIndex((r) => r.id === id); if (k < 0) return 0; rows.splice(k, 1); return 1; });
      if (!n) return res.status(404).json({ error: "that address isn't on the list any more" });
      await audit(req.portal.email, "email list address deleted", `marketing:${id}`, {});
      res.sendStatus(204);
    });
  }

  router.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    console.warn(`[cyra] marketing: ${String(err?.type || err?.code || "error").slice(0, 40)}`);
    if (!res.headersSent) res.status(err?.status && err.status < 500 ? err.status : 500).json({ error: "something went wrong" });
  });
}
