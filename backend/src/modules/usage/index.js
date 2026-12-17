// Anonymous usage counts (docs/plans/email-list-usage.md, Feature 2; owner request 2026-12-17). OPT-IN in the app (off
// by default), previewed before it can send, at most one message a day. Modelled on the Shop taps (shop/index.js) and
// masked like the organization dashboards (orgs/stats.js).
//
//   POST /api/usage/daily        public, no sign-in: body EXACTLY { v: 1, platform: "ios"|"android"|"web",
//                                version: "<BUILD_STAMP>", plan: "free"|"pro", areas: [<allowlist ids>] }.
//                                Any other key, value or type → 400 and nothing is counted. → 204
//   GET  /api/usage/totals       OWNER: ?days=7|30|90 → { days, from, to, small, step, devices, series: [{ day, ...m }],
//                                dims: { platform: [{ value, ...m }], version, plan, areas } } where m = { n, text }: n is
//                                rounded to the nearest 5, or null with text "fewer than 10" for any sum under 10, or null
//                                with text "hidden" for a number held back so a smaller one can't be worked out by
//                                subtraction (protect()). Sums are rounded and masked AFTER summing.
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
/* ---------- what the owner may see: rounded, and protected against working a hidden number out by subtraction ----------
   Every number shown is rounded to the nearest STEP (5): 10, 15, 20, … A number under SMALL (10) is never shown ("fewer
   than 10"). The window's device total, the days of the series, and the platforms, plans and versions each add up to the
   same total, so an onlooker could subtract; protect() therefore works out, from the published numbers alone, what each
   hidden number could be (every shown r means r-2..r+2, "fewer than 10" 0..9, "hidden" 10 or more), and while any hidden
   number under 10 (other than 0) could be pinned down more closely than a shown one (fewer than STEP possible values),
   it also hides the smallest shown number in that list ("hidden": held back so a smaller one can't be worked out), then
   the total, then any other. Areas aren't a partition (one device opens several), so each is just rounded and masked. */
export const STEP = 5;
/** A shown number, rounded to the nearest STEP (never below SMALL for a number of SMALL or more). */
export const roundShown = (n) => Math.max(SMALL, Math.round(n / STEP) * STEP);
const SHOWN = (n) => ({ n: roundShown(n), text: String(roundShown(n)) });
const SMALL_CELL = () => ({ n: null, text: `fewer than ${SMALL}`, fewerThan: SMALL });
export const HIDDEN_TEXT = "hidden";
const HELD = () => ({ n: null, text: HIDDEN_TEXT, hidden: true });
/** n → { n, text } rounded, or { n: null, text: "fewer than 10", fewerThan: 10 } for any n under 10 (orgs/stats.js masked(),
    renamed so a dimension's own `value` can sit beside it). */
export const mask = (n) => (masked(n).value === null ? SMALL_CELL() : SHOWN(n));
/** The values an onlooker can deduce for one published cell on its own: [lo, hi]. */
export const cellRange = (c) => (c.n != null ? [Math.max(SMALL, c.n - 2), c.n + 2] : c.hidden ? [SMALL, Infinity] : [0, SMALL - 1]);
/** From published cells only: the range each cell of each list could have, given that every list adds up to one total
    whose own range is totalRange. → { total: [lo, hi], parts: [[ [lo, hi], … ], …] } (exact for this kind of sum). */
export function deduce(totalRange, lists) {
  let [lo, hi] = totalRange;
  const boxes = lists.map((cells) => cells.map(cellRange));
  for (const b of boxes) { lo = Math.max(lo, b.reduce((a, x) => a + x[0], 0)); hi = Math.min(hi, b.reduce((a, x) => a + x[1], 0)); }
  const parts = boxes.map((b) => {
    const sLo = b.reduce((a, x) => a + x[0], 0), sHi = b.reduce((a, x) => a + x[1], 0);
    return b.map(([l, h]) => [Math.max(l, lo - (sHi - h)), Math.min(h, hi - (sLo - l))]);
  });
  return { total: [lo, hi], parts };
}
/** total and lists of numbers that each add up to it → { total: cell, lists: [[cell, …], …] }, rounded and protected.
    A list whose numbers don't add up to the total (rows from before a key existed) is protected on its own. */
export function protect(total, lists) {
  const linked = lists.map((v) => v.reduce((a, x) => a + x, 0) === total);
  const T = { cell: mask(total) };
  const L = lists.map((v) => v.map((raw) => ({ raw, cell: mask(raw) })));
  const hideSmallest = (cells) => { // by the SHOWN (rounded) number, then position: the choice never hints at more than is shown
    const c = cells.filter((x) => x.cell.n != null).sort((x, y) => x.cell.n - y.cell.n || cells.indexOf(x) - cells.indexOf(y))[0];
    if (!c) return false;
    c.cell = HELD();
    return true;
  };
  // the first list in which a hidden number 1..9 can be pinned to fewer than STEP possible values, or -1
  const weak = () => {
    const groups = [[cellRange(T.cell), L.map((_, i) => i).filter((i) => linked[i])], ...L.map((_, i) => i).filter((i) => !linked[i]).map((i) => [[0, Infinity], [i]])];
    for (const [range, idx] of groups) {
      const d = deduce(range, idx.map((i) => L[i].map((c) => c.cell)));
      for (let k = 0; k < idx.length; k++) {
        if (L[idx[k]].some((c, j) => c.cell.fewerThan && c.raw > 0 && d.parts[k][j][1] - d.parts[k][j][0] + 1 < STEP)) return idx[k];
      }
    }
    return -1;
  };
  for (let guard = 0; guard < 10_000; guard++) {
    const i = weak();
    if (i < 0) break;
    if (hideSmallest(L[i])) continue; // complementary suppression in that list
    if (!linked[i]) break; // a list on its own with nothing left to show: nothing to subtract from
    if (T.cell.n != null) { T.cell = HELD(); continue; }
    if (!L.some((cells, k) => linked[k] && hideSmallest(cells))) break; // everything linked is hidden
  }
  return { total: T.cell, lists: L.map((cells) => cells.map((c) => c.cell)) };
}
/** rows → the protected totals for `days` days ending on `today`. Every number is summed first, then rounded and masked. */
export function totals(rows, days, today) {
  const to = today, from = dayOf(Date.parse(`${today}T00:00:00Z`) - (days - 1) * DAY);
  const inWin = rows.filter((r) => r && typeof r.day === "string" && r.day >= from && r.day <= to && Number.isFinite(r.n));
  const sum = (pred) => inWin.filter(pred).reduce((a, r) => a + r.n, 0);
  const dayList = [];
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += DAY) dayList.push(dayOf(t));
  const valuesOf = (prefix, known) => {
    const values = new Set(known || []);
    for (const r of inWin) if (r.key.startsWith(`${prefix}:`)) values.add(r.key.slice(prefix.length + 1));
    return [...values].sort();
  };
  const dimNames = [["platform", "platform", PLATFORMS], ["version", "version"], ["plan", "plan", PLANS]];
  const dimValues = dimNames.map(([, prefix, known]) => valuesOf(prefix, known));
  const p = protect(sum((r) => r.key === "devices"), [
    dayList.map((d) => sum((r) => r.day === d && r.key === "devices")),
    ...dimNames.map(([, prefix], k) => dimValues[k].map((v) => sum((r) => r.key === `${prefix}:${v}`))),
  ]);
  const series = dayList.map((day, i) => ({ day, ...p.lists[0][i] }));
  // shown numbers biggest first; hidden ones after, in a fixed order, so the order never hints at a hidden number
  const order = (out) => out.sort((a, b) => (a.n === null) - (b.n === null) || (b.n || 0) - (a.n || 0) || a.value.localeCompare(b.value));
  const dims = {};
  dimNames.forEach(([name], k) => { dims[name] = order(dimValues[k].map((value, i) => ({ value, ...p.lists[k + 1][i] }))); });
  const areaValues = valuesOf("area", AREAS);
  dims.areas = order(areaValues.map((value) => ({ value, ...mask(sum((r) => r.key === `area:${value}`)) })));
  return { days, from, to, small: SMALL, step: STEP, devices: p.total, series, dims: { platform: dims.platform, version: dims.version, plan: dims.plan, areas: dims.areas } };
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
