// Anonymous usage counts (docs/plans/email-list-usage.md, Feature 2; owner request 2026-12-17). OPT-IN in the app (off
// by default), previewed before it can send, at most one message a day. Modelled on the Shop taps (shop/index.js) and
// masked like the organization dashboards (orgs/stats.js).
//
//   POST /api/usage/daily        public, no sign-in: body EXACTLY { v: 1, platform: "ios"|"android"|"web",
//                                version: "<BUILD_STAMP>", plan: "free"|"pro", areas: [<allowlist ids>] }.
//                                Any other key, value or type → 400 and nothing is counted. → 204
//   GET  /api/usage/totals       OWNER: ?days=7|30|90 → { days, from, to, small, devices, series: [{ day, ...m }],
//                                dims: { platform: [{ value, ...m }], version, plan, areas } } where m = { n, text } and
//                                n is null (text "fewer than 10") for any sum under 10. Sums are masked AFTER summing.
//   GET  /api/usage/totals.csv   OWNER: the same, masked: section,key,count
//
// Nothing about the message is stored: the server adds 1 to "devices" and to each "dim:value" for its own UTC receive
// day, waiting in memory and merged into "usage_days" rows { day, key, n } with store.apply() every few seconds and at
// shutdown. No id, token, IP address, time of day, request header or combination of values is kept, so no cross-tab
// is possible, and none is offered. Rows are kept 400 days (swept on every flush and at start).
// The areas are tab-level and You pages only (opened on her previous local day); never health, stage or Shop data.
// Production without DATA_DIR: every route answers 503 (the counts would be wiped on each deploy).
// Rate limit: in memory per client address (core/memory.js, a salted hash); never stored.
// NEVER LOGGED: no body; a failure logs a fixed category (server.js gives this path its own small parser).
// Needs the shop module (the portal's sign-in) mounted before it for the owner routes. Turned on by listing "usage" in
// backend/config/app.json (after shop and accounts) once DATA_DIR is a persistent disk.
import { rateLimiter } from "../../core/memory.js";
import { masked, SMALL } from "../orgs/stats.js";

export const basePath = "/api/usage";
export const COLL = "usage_days";
export const KEEP_DAYS = 400;
export const PLATFORMS = Object.freeze(["ios", "android", "web"]);
export const PLANS = Object.freeze(["free", "pro"]);
export const AREAS = Object.freeze(["home", "body", "mind", "patterns", "you", "profile", "privacy", "ai", "plan", "app", "help", "pro", "feedback", "settings"]);
export const VERSION_RE = /^BUILD \d{4}\.\d{2}\.\d{2}-[A-Z0-9]{1,3}$/;
export const VERSIONS_PER_DAY = 50; // more distinct versions in one day are counted as "other"
export const WINDOWS = Object.freeze([7, 30, 90]);
export const NO_DISK = "the usage counts need persistent storage (DATA_DIR)";
const DAY = 86_400_000;
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const KEYS = ["v", "platform", "version", "plan", "areas"];

/** body → { platform, version, plan, areas } | null. Exactly the five keys, each exactly right; anything else is refused. */
export function cleanDaily(b) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return null;
  const keys = Object.keys(b);
  if (keys.length !== KEYS.length || !KEYS.every((k) => keys.includes(k))) return null;
  if (b.v !== 1 || !PLATFORMS.includes(b.platform) || !PLANS.includes(b.plan)) return null;
  if (typeof b.version !== "string" || !VERSION_RE.test(b.version)) return null;
  if (!Array.isArray(b.areas) || b.areas.length > AREAS.length || !b.areas.every((a) => typeof a === "string" && AREAS.includes(a)) || new Set(b.areas).size !== b.areas.length) return null;
  return { platform: b.platform, version: b.version, plan: b.plan, areas: [...b.areas] };
}
/** The keys one message adds 1 to. */
export const keysOf = (m) => ["devices", `platform:${m.platform}`, `version:${m.version}`, `plan:${m.plan}`, ...m.areas.map((a) => `area:${a}`)];
/** Adds counts (Map "day|key" → n) into rows and drops rows older than keepFrom (a UTC day). */
export function mergeDays(rows, counts, keepFrom) {
  for (const [k, n] of counts) {
    const i = k.indexOf("|"), day = k.slice(0, i), key = k.slice(i + 1);
    const row = rows.find((r) => r.day === day && r.key === key);
    if (row) row.n += n; else rows.push({ day, key, n });
  }
  for (let i = rows.length - 1; i >= 0; i--) if (!(rows[i].day >= keepFrom)) rows.splice(i, 1);
  return rows;
}
/** n → { n: n|null, text, fewerThan? } (orgs/stats.js masked(), renamed so a dimension's own `value` can sit beside it). */
export const mask = (n) => { const x = masked(n); return x.value === null ? { n: null, text: x.text, fewerThan: x.fewerThan } : { n: x.value, text: x.text }; };
/** rows → the masked totals for `days` days ending on `today`. Every number is summed first, then masked. */
export function totals(rows, days, today) {
  const to = today, from = dayOf(Date.parse(`${today}T00:00:00Z`) - (days - 1) * DAY);
  const inWin = rows.filter((r) => r && typeof r.day === "string" && r.day >= from && r.day <= to && Number.isFinite(r.n));
  const sum = (pred) => inWin.filter(pred).reduce((a, r) => a + r.n, 0);
  const series = [];
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += DAY) { const d = dayOf(t); series.push({ day: d, ...mask(sum((r) => r.day === d && r.key === "devices")) }); }
  const dim = (prefix, known) => {
    const values = new Set(known || []);
    for (const r of inWin) if (r.key.startsWith(`${prefix}:`)) values.add(r.key.slice(prefix.length + 1));
    const out = [...values].map((value) => ({ value, ...mask(sum((r) => r.key === `${prefix}:${value}`)) }));
    // shown numbers biggest first; masked ones after, in a fixed order, so the order never hints at a hidden number
    return out.sort((a, b) => (a.n === null) - (b.n === null) || (b.n || 0) - (a.n || 0) || a.value.localeCompare(b.value));
  };
  return { days, from, to, small: SMALL, devices: mask(sum((r) => r.key === "devices")), series, dims: { platform: dim("platform", PLATFORMS), version: dim("version"), plan: dim("plan", PLANS), areas: dim("area", AREAS) } };
}
const csvCell = (v) => { let s = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export function mount(router, ctx, { clock = Date.now, flushMs = 10_000, env = process.env } = {}) {
  const { config, store } = ctx;
  const production = !!config.production;
  const cfg = config.usage || {};
  const L = {
    daily: rateLimiter({ perMinute: cfg.perMinute || 10, globalPerMinute: cfg.globalPerMinute || 3000 }),
    read: rateLimiter({ perMinute: cfg.readPerMinute || 120 }),
  };
  const limited = (lim) => (req, res, next) => (lim(req.ip) ? next() : res.status(429).json({ error: "too many requests — try again in a minute" }));
  const noStore = (req, res, next) => { res.set("cache-control", "no-store"); next(); };
  const diskOk = () => !production || !!String(env.DATA_DIR || "").trim();
  router.use((req, res, next) => (diskOk() ? next() : res.status(503).set("cache-control", "no-store").json({ error: NO_DISK })));

  const keepFrom = () => dayOf(clock() - (KEEP_DAYS - 1) * DAY);
  const pending = new Map(); // "day|key" → n: totals only, never a message
  const versionsToday = new Map(); // day → Set of versions counted (a cap on distinct rows)
  async function flush({ sweep = false } = {}) {
    if (!pending.size && !sweep) return;
    const batch = new Map(pending); pending.clear();
    try {
      const old = (await store.find(COLL, (r) => !(r.day >= keepFrom()))).length;
      if (!batch.size && !old) return;
      await store.apply(COLL, (rows) => { mergeDays(rows, batch, keepFrom()); });
    } catch {
      for (const [k, n] of batch) pending.set(k, (pending.get(k) || 0) + n);
      console.warn("[cyra] usage: totals not written (kept in memory)");
    }
  }
  const started = diskOk() ? flush({ sweep: true }) : Promise.resolve();
  const timer = flushMs > 0 ? setInterval(() => { if (diskOk()) flush(); }, flushMs) : null;
  timer?.unref?.();
  ctx.onShutdown?.push(async () => { if (timer) clearInterval(timer); for (const l of Object.values(L)) l.stop(); if (diskOk()) await flush(); });
  ctx.usageFlush = flush; // tests
  router.use(async (req, res, next) => { try { await started; } catch { /* best effort */ } next(); });

  router.post("/daily", noStore, limited(L.daily), async (req, res) => {
    const m = cleanDaily(req.body);
    if (!m) return res.status(400).json({ error: "send exactly { v: 1, platform, version, plan, areas } with known values" });
    const day = dayOf(clock());
    let seen = versionsToday.get(day);
    if (!seen) { versionsToday.clear(); seen = new Set(); versionsToday.set(day, seen); }
    if (!seen.has(m.version)) { if (seen.size >= VERSIONS_PER_DAY) m.version = "other"; else seen.add(m.version); }
    for (const k of keysOf(m)) pending.set(`${day}|${k}`, (pending.get(`${day}|${k}`) || 0) + 1);
    if (!timer) await flush();
    res.status(204).end();
  });

  if (ctx.portal) {
    const owner = ctx.portal.auth("owner"), { audit } = ctx.portal;
    const daysOf = (q) => (q === undefined ? 30 : WINDOWS.includes(Number(q)) ? Number(q) : null);
    const read = async (days) => { await flush(); return totals(await store.find(COLL), days, dayOf(clock())); };
    router.get("/totals", limited(L.read), owner, async (req, res) => {
      const days = daysOf(req.query.days);
      if (!days) return res.status(400).json({ error: "days must be 7, 30 or 90" });
      res.json(await read(days));
    });
    router.get("/totals.csv", limited(L.read), owner, async (req, res) => {
      const days = daysOf(req.query.days);
      if (!days) return res.status(400).json({ error: "days must be 7, 30 or 90" });
      const t = await read(days);
      const lines = [["devices", `${t.from} to ${t.to}`, t.devices.text], ...t.series.map((s) => ["day", s.day, s.text]),
        ...Object.entries(t.dims).flatMap(([d, list]) => list.map((x) => [d, x.value, x.text]))];
      await audit(req.portal.email, "usage counts exported", "usage:totals", { days });
      res.set({ "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="solia-usage-${days}d.csv"`, "cache-control": "no-store" });
      res.send([["section", "key", "count"].join(","), ...lines.map((l) => l.map(csvCell).join(","))].join("\r\n") + "\r\n");
    });
  }

  router.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    console.warn(`[cyra] usage: ${String(err?.type || err?.code || "error").slice(0, 40)}`);
    if (!res.headersSent) res.status(err?.status && err.status < 500 ? err.status : 500).json({ error: "something went wrong" });
  });
}
