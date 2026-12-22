/* Device findings for the visit report (owner, 2026-12-22: "add device findings if abnormal ... or patient can have
   option to opt out"). Pure: no React, no storage, no network, no Date.now.

   What it reads: the nightly lists lib/signals.js already builds from her connected device's rows (temp: °C from the
   device's own baseline; rhr: bpm; hrv: ms; sleep: the device's own 0–100 measure), the temperature-rise cycle table
   (signals.js cycleTable) and her "skip this night" marks. Nothing else exists in the record, so nothing else is
   reported: no SpO2, no breathing rate, no daytime heart rate.

   What it says: only what crossed a stated threshold, as a count with the threshold in the sentence. Two kinds:
   1. a commonly used adult reference threshold (resting heart rate above RHR_HIGH or below RHR_LOW bpm; sources in
      docs/CLINICIAN-REVIEW.md, pending clinician review);
   2. outside her OWN usual range: more than OWN.sd standard deviations from her own average in this time, on at least
      OWN.count nights (resting heart rate above; HRV and the sleep measure below), and night temperatures the
      fever-like rule already leaves out (signals.js OUTLIER).
   It never names a condition, never says "normal" or "abnormal", and with nothing over a threshold it says so in one
   line. Fewer than DEVICE.minNights nights with a reading: nothing is listed, and the line says why.

   The part it returns is a block (title, items) the screen and the PDF both draw from, so what she reads on the card
   is what prints. It is in the file's voice ("her"). */
import { addDays, daysBetween } from "./engine.js";
import { fmtDay } from "./potsReport.js";
import { SKIP_IDS, OUTLIER } from "./signals.js";
import { TABLE_NOTE } from "./clinicianSummary.js";

export const DEVICE = Object.freeze({ minNights: 7, rhrHigh: 100, rhrLow: 50 });
export const OWN = Object.freeze({ minNights: 14, sd: 2, count: 3 });
export const DEVICE_TITLE = "Device findings";
export const DEVICE_SOURCE = "From a consumer device she connected, read on her device. It is not a medical device and Solia Health does not check its readings. Counts against the stated thresholds, not a diagnosis.";
export const DEVICE_SLEEP_NOTE = "Resting heart rate here is the device's night-time figure; heart rates in sleep are usually lower than daytime ones.";
export const DEVICE_QUIET = "None crossed the thresholds listed below.";
export const DEVICE_LISTED = "Listed below: only what crossed a stated threshold.";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const pl = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sdev = (xs) => { const m = mean(xs); return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1)); };
const r0 = (x) => String(Math.round(x));
const signed = (x) => `${x >= 0 ? "+" : "-"}${Math.abs(x).toFixed(1)}`;
const top = (list, dir) => list.reduce((best, n) => (!best || (dir > 0 ? n.value > best.value : n.value < best.value) ? n : best), null);

/* One own-range check: nights more than OWN.sd standard deviations above (dir 1) or below (dir -1) her own average. */
function ownCheck(list, dir) {
  if (list.length < OWN.minNights) return { ready: false, n: list.length };
  const vals = list.map((n) => n.value), avg = mean(vals), s = sdev(vals);
  if (!(s > 0)) return { ready: true, n: list.length, hits: [], avg };
  const hits = list.filter((n) => (dir > 0 ? n.value > avg + OWN.sd * s : n.value < avg - OWN.sd * s));
  return { ready: true, n: list.length, hits, avg };
}

/**
 * nightly: lib/signals.js buildNightly() ({ temp, rhr, hrv, sleep }: [{ day, value, skipped, outlier, valid }]);
 * table: signals.js cycleTable() rows; skips: nightSkips { [day]: reason }; range: { from, to }; cyclesOn: this stage
 * has cycles; today: ISO. Returns null when there is no reading in the range, else
 * { title, right, items, lines, nights, findings: [{ id, kind: "threshold" | "own", text }], thin, quiet, cycles }.
 */
export function deviceFindings({ nightly = null, table = [], skips = {}, range, cyclesOn = true, today = null } = {}) {
  if (!isObj(nightly) || !isObj(range)) return null;
  const inRange = (d) => typeof d === "string" && d >= range.from && d <= range.to;
  const of = (m) => (Array.isArray(nightly[m]) ? nightly[m] : []).filter((n) => isObj(n) && inRange(n.day) && typeof n.value === "number" && Number.isFinite(n.value));
  const all = { temp: of("temp"), rhr: of("rhr"), hrv: of("hrv"), sleep: of("sleep") };
  const used = (m) => all[m].filter((n) => !n.skipped);
  const days = new Set(Object.keys(all).flatMap((m) => used(m).map((n) => n.day)));
  const any = new Set(Object.values(all).flatMap((l) => l.map((n) => n.day)));
  if (!any.size) return null;
  const nights = days.size;
  const skipDays = Object.entries(isObj(skips) ? skips : {}).filter(([d, v]) => ISO.test(d) && inRange(d) && SKIP_IDS.includes(v));
  // The count only: her skip reasons include "fever or illness", and the report promises nothing about feeling unwell.
  const skipLine = skipDays.length ? `Nights she marked as not usable in this time: ${skipDays.length}. They are left out of everything here.` : null;
  const items = [{ t: "note", text: DEVICE_SOURCE }];
  const base = { title: DEVICE_TITLE, right: "from a connected device", nights, findings: [], thin: false, quiet: false, cycles: null };
  const done = (part) => ({ ...part, items, lines: items.filter((it) => it.t !== "table").map((it) => it.text) });
  if (nights < DEVICE.minNights) {
    items.push({ t: "para", text: `Device readings on ${pl(nights, "night")} in this time. ${DEVICE.minNights} nights are needed before anything is listed.` });
    if (skipLine) items.push({ t: "note", text: skipLine });
    return done({ ...base, thin: true });
  }

  const findings = [], checked = [], waiting = [];
  const rhr = used("rhr"), hrv = used("hrv"), sleep = used("sleep"), temp = used("temp");
  if (rhr.length) {
    checked.push(`resting heart rate above ${DEVICE.rhrHigh} or below ${DEVICE.rhrLow} bpm on any night`);
    const hi = rhr.filter((n) => n.value > DEVICE.rhrHigh), lo = rhr.filter((n) => n.value < DEVICE.rhrLow);
    if (hi.length) { const t = top(hi, 1); findings.push({ id: "rhr-high", kind: "threshold", text: `Resting heart rate above ${DEVICE.rhrHigh} bpm on ${hi.length} of ${pl(rhr.length, "night")} (highest ${r0(t.value)} bpm, ${fmtDay(t.day)}).` }); }
    if (lo.length) { const t = top(lo, -1); findings.push({ id: "rhr-low", kind: "threshold", text: `Resting heart rate below ${DEVICE.rhrLow} bpm on ${lo.length} of ${pl(rhr.length, "night")} (lowest ${r0(t.value)} bpm, ${fmtDay(t.day)}).` }); }
  }
  const own = (id, label, unit, list, dir) => {
    if (!list.length) return;
    const c = ownCheck(list, dir), way = dir > 0 ? "above" : "below";
    if (!c.ready) { waiting.push(`${label} (${pl(c.n, "night")}; the own-average check needs ${OWN.minNights})`); return; }
    checked.push(`${label === "HRV" ? label : label.charAt(0).toLowerCase() + label.slice(1)} more than ${OWN.sd} standard deviations ${way} her own average on ${OWN.count} or more nights`);
    if (c.hits.length >= OWN.count) { const t = top(c.hits, dir); findings.push({ id: `${id}-own`, kind: "own", text: `${label} more than ${OWN.sd} standard deviations ${way} her own average for this time (${r0(c.avg)}${unit}) on ${c.hits.length} of ${pl(c.n, "night")} (${dir > 0 ? "highest" : "lowest"} ${r0(t.value)}${unit}, ${fmtDay(t.day)}).` }); }
  };
  own("rhr", "Resting heart rate", " bpm", rhr, 1);
  own("hrv", "HRV", " ms", hrv, -1);
  own("sleep", "The device's sleep measure (0–100)", "", sleep, -1);
  if (temp.length) {
    checked.push(`night temperature more than ${OUTLIER.above.toFixed(1)} °C above the average of her other nights`);
    const hot = temp.filter((n) => n.outlier);
    if (hot.length) { const t = top(hot, 1); findings.push({ id: "temp-high", kind: "own", text: `Night temperature more than ${OUTLIER.above.toFixed(1)} °C above the average of her other nights on ${hot.length} of ${pl(temp.length, "night")} (highest ${signed(t.value)} °C from the device's baseline, ${fmtDay(t.day)}). Those nights are left out of the temperature-rise test.` }); }
  }
  items.push({ t: "para", text: `Device readings on ${pl(nights, "night")} in this time. ${findings.length ? DEVICE_LISTED : DEVICE_QUIET}` });
  for (const fd of findings) items.push({ t: "para", text: fd.text });
  if (checked.length) items.push({ t: "note", text: `Checked: ${checked.join("; ")}.` });
  if (waiting.length) items.push({ t: "note", text: `Not checked yet: ${waiting.join("; ")}.` });
  if (rhr.length) items.push({ t: "note", text: DEVICE_SLEEP_NOTE });

  // The temperature-rise cycle table the old Appointment PDF printed, for the cycles that touch this time.
  let cycles = null;
  if (cyclesOn && Array.isArray(table)) {
    const rows = table.filter((r) => isObj(r) && ISO.test(String(r.start)) && r.start <= range.to && (r.running || r.length == null || addDays(r.start, r.length) > range.from));
    if (rows.some((r) => r.rise && r.rise.nights > 0)) {
      cycles = {
        head: ["Cycle start", "Length", "Bleeding days", "Temperature rise", "Luteal length"],
        rows: rows.map((r) => [fmtDay(r.start), r.running ? (today ? `day ${daysBetween(r.start, today) + 1} so far` : "running") : r.length != null ? `${r.length} d` : "–", String(r.bleeding ?? 0), r.riseText || "not enough nights", r.luteal != null ? `${r.luteal} d` : "–"]),
      };
      items.push({ t: "table", title: "Cycles and the temperature-rise test", head: cycles.head, rows: cycles.rows, widths: [0.2, 0.18, 0.16, 0.26, 0.2] }, { t: "note", text: TABLE_NOTE });
    }
  }
  if (skipLine) items.push({ t: "note", text: skipLine });
  return done({ ...base, findings, quiet: findings.length === 0, cycles });
}

/** Every fixed sentence this library can print, for the wording tests. */
export const DEVICE_COPY_ALL = Object.freeze([DEVICE_TITLE, DEVICE_SOURCE, DEVICE_SLEEP_NOTE, DEVICE_QUIET, DEVICE_LISTED]);
