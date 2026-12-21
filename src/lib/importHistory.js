/* Bring your history (owner request 2026-12-21, docs/plans/import-history.md): reads a file another period app
   exported and turns it into period days for her log. Pure: no React, no storage, no network, no Date.now. The file
   is read on her device (components/ImportHistory.jsx, a file input and FileReader) and only its text reaches this
   module; nothing here or there sends anything anywhere.

   What is read, and how sure each mapping is (sources in docs/plans/import-history.md; none of these apps publishes
   its format, and none of this was checked against a real export, so the app calls Clue and Flo "beta"):
   - Clue, current export (measurements.json): a JSON array of { date: "YYYY-MM-DD", type, value }. type "period"
     with value { option: light | medium | heavy | very_heavy } (one reader takes value as a list of those; both are
     accepted); type "spotting". Agreed by four independent open-source readers.
   - Clue, older Android backup (.cluedata): { data: [{ day, period: spotting | light | medium | heavy, … }] }.
     One converter confirms `data`; the day and period fields come from readers written without a sample. Best effort.
   - Flo (the JSON its support sends): operationalData.cycles[] with period_start_date and period_end_date; every
     day from start to end is a period day. Agreed by three readers. Flow level is not read (one source only).
   - CSV: a `date` column (YYYY-MM-DD) and an optional `flow` column. Solia's own documented format; fully reliable.

   What comes in: period days, and a flow level where the mapping is plain (Clue, CSV). Spotting comes in as
   spotting (never a period day, as everywhere in Solia). Nothing else: no symptoms, moods, notes, temperatures,
   tests or tags. Other kinds of entry are counted (by their kind's name only) so the preview can say what was left
   out. Free text in the file is never kept, shown or returned.

   A whole download (readDownload): the vendor's zip, opened on the device by lib/zipRead.js, or several loose files.
   From a Clue download only two things are read: period days (the tracking file) and the due date of a pregnancy
   that has not ended (pregnancy.json; checked against the layout of one real download, which held no tracking file).

   Each day brought in is { date, sym: {}, period, flow, src: "import" }. The marker keeps these days out of
   everything that counts check-ins (engine isImported): they feed cycles and predictions, never symptom patterns.
   A day she later edits is saved by the check-in form as her own entry, without the marker.

   Written for the iOS 15.0 web view as well: no Array.prototype.at, findLast, Object.hasOwn or structuredClone. */
import { cycleStarts, addDays, daysBetween } from "./engine.js";

export const IMPORT_SRC = "import";
export const IMPORT_LIMITS = Object.freeze({
  maxBytes: 20 * 1024 * 1024, // the file she picks
  maxRows: 400000,            // entries or rows looked at in one file
  maxDays: 6000,              // days one import may hold
  minDate: "1990-01-01",
  maxPeriodLen: 20,           // a Flo "period" longer than this is not trusted
});

/** The CSV she can fill in herself (the template the app hands her). */
export const CSV_TEMPLATE = "date,flow\n2026-01-03,medium\n2026-01-04,heavy\n2026-01-05,light\n2026-01-31,\n2026-02-01,spotting\n";
export const CSV_TEMPLATE_NAME = "solia-period-history-template.csv";
export const ACCEPT = ".zip,.json,.cluedata,.csv,.txt,application/zip,application/json,text/csv,text/plain";

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "YYYY-MM-DD" for a real calendar day, else null. Takes the day as written: "2021-03-04T00:00:00Z" and
    "2021-03-04 00:00:00.0" are 2021-03-04 (never shifted through a time zone); "2021/03/04" and "2021.03.04" too. */
export function dayOf(v) {
  if (typeof v !== "string") return null;
  const s = v.trim().slice(0, 10).replace(/[/.]/g, "-");
  const m = ISO.exec(s);
  if (!m) return null;
  if (v.trim().length > 10 && !/^[T ]/.test(v.trim().charAt(10))) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? s : null;
}

/* One collector for every format: keeps at most one day per date (a period day beats spotting; otherwise the first
   wins), applies the date limits, and counts everything it leaves out. */
function collector(source, todayIso) {
  const byDate = new Map();
  const skipped = { badDate: 0, future: 0, tooOld: 0, duplicate: 0, other: 0, kinds: [], longPeriod: 0, notBleeding: 0 };
  let adjusted = 0, noLevel = 0, rows = 0, over = false;
  const kinds = new Map();
  const add = (raw, period, flow) => {
    const date = dayOf(raw);
    if (!date) { skipped.badDate++; return; }
    if (date > todayIso) { skipped.future++; return; }
    if (date < IMPORT_LIMITS.minDate) { skipped.tooOld++; return; }
    const prev = byDate.get(date);
    if (prev) { skipped.duplicate++; if (!(period && !prev.period)) return; }
    else if (byDate.size >= IMPORT_LIMITS.maxDays) { over = true; return; }
    byDate.set(date, { date, period, flow });
  };
  return {
    period: (raw, flow = null) => add(raw, true, flow),
    spotting: (raw) => add(raw, false, "spot"),
    other: (kind) => { skipped.other++; const k = typeof kind === "string" && /^[A-Za-z][A-Za-z0-9_ ]{0,29}$/.test(kind) ? kind.toLowerCase().replace(/_/g, " ") : null; if (k) kinds.set(k, (kinds.get(k) || 0) + 1); },
    count: (k) => { skipped[k]++; },
    adjusted: () => { adjusted++; },
    noLevel: () => { noLevel++; },
    row: () => (++rows <= IMPORT_LIMITS.maxRows),
    done: (extra = {}) => {
      if (over || rows > IMPORT_LIMITS.maxRows) return { ok: false, reason: "too-big" };
      const days = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
      if (!days.length) return { ok: false, reason: "none", source };
      skipped.kinds = [...kinds.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6).map(([k]) => k);
      return { ok: true, source, days, skipped, adjusted, noLevel, flowRead: true, ...extra };
    },
  };
}

/* ---------- Clue ---------- */
const CLUE_FLOW = { light: "light", medium: "med", heavy: "heavy", very_heavy: "heavy" };
const optionOf = (v) => (typeof v === "string" ? v : isObj(v) ? v.option : Array.isArray(v) && v.length ? (isObj(v[0]) ? v[0].option : v[0]) : undefined);

function parseClue(arr, todayIso) {
  const c = collector("clue", todayIso);
  for (const it of arr) {
    if (!c.row()) break;
    if (!isObj(it) || typeof it.type !== "string") continue;
    if (it.type === "period") {
      const o = optionOf(it.value);
      const key = typeof o === "string" ? o.toLowerCase() : "";
      if (key === "spotting") { c.spotting(it.date); continue; } // older exports kept spotting as a period option
      if (has(CLUE_FLOW, key)) { if (key === "very_heavy") c.adjusted(); c.period(it.date, CLUE_FLOW[key]); }
      else { c.noLevel(); c.period(it.date, null); }
    } else if (it.type === "spotting") c.spotting(it.date);
    else c.other(it.type);
  }
  return c.done();
}

const OLD_FLOW = { light: "light", medium: "med", heavy: "heavy" };
function parseClueOld(arr, todayIso) {
  const c = collector("clue-old", todayIso);
  for (const it of arr) {
    if (!c.row()) break;
    if (!isObj(it)) continue;
    if (typeof it.period === "string") {
      const key = it.period.toLowerCase();
      if (key === "spotting") c.spotting(it.day);
      else if (has(OLD_FLOW, key)) c.period(it.day, OLD_FLOW[key]);
      else c.count("notBleeding"); // a value this reader doesn't know is never guessed to be a period day
    }
    for (const k of Object.keys(it)) if (k !== "day" && k !== "period") c.other(k);
  }
  return c.done();
}

/* ---------- Flo ---------- */
function parseFlo(cycles, todayIso) {
  const c = collector("flo", todayIso);
  for (const it of cycles) {
    if (!c.row()) break;
    if (!isObj(it)) continue;
    const start = dayOf(it.period_start_date);
    if (!start) { c.count("badDate"); continue; }
    const end = dayOf(it.period_end_date) || start;
    const len = daysBetween(start, end) + 1;
    if (len < 1) { c.count("badDate"); continue; }
    if (len > IMPORT_LIMITS.maxPeriodLen) { c.count("longPeriod"); continue; }
    for (let i = 0; i < len; i++) c.period(addDays(start, i), null);
  }
  return c.done({ flowRead: false });
}

/* ---------- CSV ---------- */
const CSV_FLOW = { spotting: "spot", spot: "spot", light: "light", l: "light", 1: "light", medium: "med", med: "med", m: "med", 2: "med", heavy: "heavy", h: "heavy", 3: "heavy" };
const CSV_NONE = new Set(["none", "no", "0", "false", "-"]);
const cell = (s) => String(s == null ? "" : s).trim().replace(/^"(.*)"$/, "$1").trim();

function parseCsv(text, todayIso) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/).filter((l) => l.trim() !== "");
  if (!lines.length) return { ok: false, reason: "unknown" };
  const head = lines[0];
  const sep = [",", ";", "\t"].map((s) => [s, head.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const cols = head.split(sep).map((h) => cell(h).toLowerCase());
  let dateCol = cols.findIndex((h) => h === "date" || h === "day");
  let flowCol = cols.findIndex((h) => h === "flow" || h === "bleeding");
  let from = 1;
  if (dateCol === -1) {
    if (!dayOf(cell(head.split(sep)[0]))) return { ok: false, reason: "unknown" }; // no header and no date: not a file this reads
    dateCol = 0; flowCol = cols.length > 1 ? 1 : -1; from = 0;
  }
  const c = collector("csv", todayIso);
  for (let i = from; i < lines.length; i++) {
    if (!c.row()) break;
    const parts = lines[i].split(sep);
    const flow = flowCol === -1 ? "" : cell(parts[flowCol]).toLowerCase();
    if (CSV_NONE.has(flow)) { c.count("notBleeding"); continue; }
    if (flow === "") c.period(cell(parts[dateCol]), null);
    else if (has(CSV_FLOW, flow)) { if (CSV_FLOW[flow] === "spot") c.spotting(cell(parts[dateCol])); else c.period(cell(parts[dateCol]), CSV_FLOW[flow]); }
    else { c.noLevel(); c.period(cell(parts[dateCol]), null); }
  }
  return c.done();
}

/**
 * The text of a file she picked → what it holds. Never throws.
 * → { ok: true, source: "clue" | "clue-old" | "flo" | "csv", days: [{ date, period, flow }], skipped, adjusted, noLevel, flowRead }
 * | { ok: false, reason: "empty" | "zip" | "unknown" | "none" | "too-big" } ("none": the format was recognised but
 *   it held no period days in range).
 * skipped: { badDate, future, tooOld, duplicate, longPeriod, notBleeding, other, kinds } (kinds: up to six names of
 * the other kinds of entry in the file, e.g. "pain"; names only, never a value or a note).
 */
export function parseImport(text, { todayIso } = {}) {
  try {
    if (typeof text !== "string" || typeof todayIso !== "string") return { ok: false, reason: "unknown" };
    if (text.length > IMPORT_LIMITS.maxBytes) return { ok: false, reason: "too-big" };
    const body = text.replace(/^\uFEFF/, "").trim();
    if (!body) return { ok: false, reason: "empty" };
    if (body.startsWith("PK\u0003\u0004") || body.startsWith("PK\u0005\u0006")) return { ok: false, reason: "zip" };
    if (body.startsWith("[") || body.startsWith("{")) {
      let json;
      try { json = JSON.parse(body); } catch { return { ok: false, reason: "unknown" }; }
      if (Array.isArray(json)) {
        return json.some((it) => isObj(it) && typeof it.type === "string" && has(it, "date")) ? parseClue(json, todayIso) : { ok: false, reason: "unknown" };
      }
      if (isObj(json)) {
        if (isObj(json.operationalData) && Array.isArray(json.operationalData.cycles)) return parseFlo(json.operationalData.cycles, todayIso);
        if (Array.isArray(json.data) && json.data.some((it) => isObj(it) && has(it, "day"))) return parseClueOld(json.data, todayIso);
      }
      return { ok: false, reason: "unknown" };
    }
    return parseCsv(body, todayIso);
  } catch {
    return { ok: false, reason: "unknown" };
  }
}

/* ---------- A whole download (a zip opened by lib/zipRead.js, or several loose files picked together) ---------- */

/* The files of a Clue data download that hold no tracking, recognised by their shape (checked against a real
   download's layout, 2026-12-21; names alone are never trusted, except the empty cycle_settings.json, which has no
   shape). Only the fact that a file is one of these is used; nothing in them is read, kept or shown, with one
   exception: the due date in the pregnancy file (dueIn below). Account details, device and advertising identifiers,
   push tokens, consents and purchases are never looked at beyond the key names listed here. */
const CLUE_META_KEYS = ["Consents", "Transactions", "Purchases", "Notifications", "Token", "profileData", "analyticsId", "Balances"];
const CLUE_META_ITEM_KEYS = ["dueDate", "mode", "adjustId", "integrationName", "appBuildName"];
function clueMeta(json, name) {
  if (isObj(json)) {
    if (CLUE_META_KEYS.some((k) => has(json, k))) return true;
    return Object.keys(json).length === 0 && /(^|\/)cycle_settings\.json$/i.test(String(name || ""));
  }
  if (Array.isArray(json)) return json.length > 0 && json.every(isObj) && CLUE_META_ITEM_KEYS.some((k) => json.every((it) => has(it, k)));
  return false;
}
/* The due date in Clue's pregnancy file: [{ dueDate: "YYYY-MM-DD", endReason: null | "...", createdAt, updatedAt }].
   Only a pregnancy that has not ended (endReason null or absent) is read; of several, the one made last. */
function dueIn(json) {
  if (!Array.isArray(json) || !json.length || !json.every((it) => isObj(it) && has(it, "dueDate"))) return null;
  const live = json.filter((it) => it.endReason == null && dayOf(it.dueDate));
  if (!live.length) return null;
  live.sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
  return dayOf(live[live.length - 1].dueDate);
}

/**
 * Every file of a download → what it holds. files: [{ name, text }]. Never throws.
 * → the parseImport result of the file with the most days (ok: true), plus `due` and `download: true`;
 * | { ok: false, reason: "clue-empty", due } when the files are a Clue download with no period days in it;
 * | the single file's own parseImport failure otherwise ("unknown" when several files and none is recognised).
 * due: a due date found in a Clue download ("YYYY-MM-DD") that lies inside `dueBounds` ({ min, max }, the same
 * bounds the due-date field uses), else null. The caller decides whether to offer it (pregnancy stage, none set).
 */
export function readDownload(files, { todayIso, dueBounds = null } = {}) {
  try {
    const list = (Array.isArray(files) ? files : []).filter((f) => isObj(f) && typeof f.text === "string");
    if (!list.length) return { ok: false, reason: "empty" };
    let best = null, firstFail = null, meta = 0, due = null, big = false;
    for (const f of list) {
      const r = parseImport(f.text, { todayIso });
      if (r.ok) { if (!best || r.days.length > best.days.length) best = r; continue; }
      if (r.reason === "too-big") big = true;
      if (!firstFail) firstFail = r;
      if (r.reason !== "unknown" && r.reason !== "none") continue;
      let json = null;
      try { json = JSON.parse(f.text.replace(/^\uFEFF/, "").trim()); } catch { continue; }
      if (!clueMeta(json, f.name)) continue;
      meta++;
      const d = dueIn(json);
      if (d && (!dueBounds || (d >= dueBounds.min && d <= dueBounds.max))) due = d;
    }
    if (best) return { ...best, due, download: list.length > 1 || meta > 0 };
    if (big) return { ok: false, reason: "too-big" };
    if (meta > 0) return { ok: false, reason: "clue-empty", due };
    return list.length === 1 ? firstFail : { ok: false, reason: firstFail && firstFail.reason === "none" ? "none" : "unknown" };
  } catch {
    return { ok: false, reason: "unknown" };
  }
}

/** The entry saved for one day brought in. */
export const entryOf = (d) => ({ date: d.date, sym: {}, period: d.period === true, flow: d.flow || null, src: IMPORT_SRC });

/**
 * What an import would do to her log, for the preview. Days she already has an entry for are never touched.
 * → { found: { periods, periodDays, spotDays, from, to }, add: [entries], overlap }
 * periods: period starts among the days found (engine cycleStarts: the same rule the calendar uses).
 */
export function planImport(parsed, existing = []) {
  const days = parsed && parsed.ok && Array.isArray(parsed.days) ? parsed.days : [];
  const mine = new Set((Array.isArray(existing) ? existing : []).filter((d) => isObj(d) && typeof d.date === "string").map((d) => d.date));
  const add = days.filter((d) => !mine.has(d.date)).map(entryOf);
  const periodDays = days.filter((d) => d.period).length;
  return {
    found: { periods: cycleStarts(days.map(entryOf)).length, periodDays, spotDays: days.length - periodDays, from: days.length ? days[0].date : null, to: days.length ? days[days.length - 1].date : null },
    add, overlap: days.length - add.length,
  };
}

/** Her log with the planned days added, sorted by date. A date she already has an entry for is left exactly as it
    is (checked again here, so a day logged between the preview and the tap still wins). → { days, added: [entries] } */
export function applyImport(existing, add) {
  const base = (Array.isArray(existing) ? existing : []).filter(isObj);
  const mine = new Set(base.map((d) => d.date));
  const added = [];
  for (const e of Array.isArray(add) ? add : []) {
    if (!isObj(e) || !dayOf(e.date) || e.date.length !== 10 || mine.has(e.date)) continue;
    mine.add(e.date);
    added.push(entryOf(e));
  }
  return { days: added.length ? [...base, ...added].sort((a, b) => a.date.localeCompare(b.date)) : (Array.isArray(existing) ? existing : []), added };
}

const sameEntry = (a, b) => isObj(a) && a.src === IMPORT_SRC && Object.keys(a).length === 5 && isObj(a.sym) && Object.keys(a.sym).length === 0 && a.date === b.date && a.period === b.period && (a.flow || null) === (b.flow || null);

/** Undo: her log without the days that import added. A day she has edited since (saved by the check-in form as her
    own entry) is kept. → { days, removed, kept } */
export function undoImport(existing, added) {
  const base = Array.isArray(existing) ? existing : [];
  const want = new Map((Array.isArray(added) ? added : []).filter(isObj).map((e) => [e.date, e]));
  let removed = 0;
  const days = base.filter((d) => { const a = isObj(d) ? want.get(d.date) : null; if (a && sameEntry(d, a)) { removed++; return false; } return true; });
  return { days: removed ? days : base, removed, kept: want.size - removed };
}
