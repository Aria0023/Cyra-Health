import { useState, Fragment } from "react";
import Icon from "./Icon.jsx";
import Details from "./Details.jsx";
import { CheckRow } from "./pots/StandSafety.jsx";
import { PdfDoc } from "../lib/pdf.js";
import { providerPdf, reportTexts, sectionChoices, cellWords, defaultInclude, rangeFree, rangeLabel, RANGES, DEFAULT_RANGE, REPORT_COPY as C, SEVERITY } from "../lib/providerReport.js";
import { famVar } from "../lib/constants.js";
import { FILE_WARNING, GATE_EMPTY, LOSSY_LINE, limitLine } from "../lib/visitReport.js";
import { pdfLossy, fmtDay } from "../lib/potsReport.js";
import { saveFile } from "../lib/files.js";
import { isNative } from "../lib/native.js";
import { addDays } from "../lib/engine.js";
import { TREND_MIN } from "../lib/cycleStats.js";

/* Patterns → Report: the visit report (lib/providerReport.js). Her log as a strip of figures, a few plain sentences
   ("What the log shows") and charts she can open, each with "The same as text" beside it, and a PDF (two pages, plus any extra pages she ticks) of
   exactly the sections on screen. The two lead charts: one curve per symptom over the cycle day (the squares when
   there is no complete cycle, and for Menopause), and a day-by-day calendar.

   - Time covered: 1 or 3 months for everyone; 6, 12 and All with Pro (the existing `detailedReport` gate; a locked
     choice opens the same Pro sheet as every other Pro part and changes nothing).
   - Choose what's included: one tick per section. Her day notes (and, with Pro, the days she marked things taken)
     start off on every visit; nothing here is saved. A section she switches off is not in the model, so it is on
     neither the screen nor the file.
   - Tap a symptom, a calendar day or a cycle to read what is behind it. Every row is a 44px button; a cycle day on a
     curve is too small to be a target of its own, and a calendar day is under 44px wide on a phone, so the week is
     the button (a tap picks the day under it) and "Earlier" / "Later" step through both.
   - Charts wear data-viz colours only (the symptom's family colour --fam-*, the ramp --soft-1…4), never a UI colour,
     and never colour alone: each curve sits on its own labelled row, each symptom has its own SHAPE on the calendar,
     flow is a bar that gets darker, flags are words, and the text twin carries every figure.
   - The file is drawn on this device by providerPdf() with the bundled PdfDoc: nothing is fetched or sent. Readings
     from a connected device can show as charts in Trends here, which are never drawn into the file. The one part of
     the file that holds anything from a connected device is "Device findings" (lib/deviceFindings.js): shown here
     exactly as it prints, on until she switches it off, and the card says both.

   build({ months, include }) → reportModel (App.jsx buildReport). */
const STEP = ["", "s1", "s2", "s4"];           // strength 1–3 on the data ramp
const FLOWSTEP = ["", "s0", "s1", "s2", "s3", "s4"]; // flow 1–5; 1 and "not logged" are outlines

function Sec({ id, title, open, onToggle, children }) {
  return (
    <section className="prep-sec" data-sec={id}>
      <h3 className="prep-sech">
        <button type="button" className="disclosure more" aria-expanded={open} aria-controls={`${id}-panel`} onClick={onToggle}><span>{title}</span><Icon name="chevron" className="chev" /></button>
      </h3>
      <div id={`${id}-panel`} className="bodypanel more prep-panel" hidden={!open}>{open ? children : null}</div>
    </section>
  );
}
/* A symptom's mark: circle, square, triangle, diamond, triangle down or cross (its rank), bigger for a stronger day. */
function Shape({ k, sev = 2, fam = null }) {
  const r = [0, 2.6, 3.6, 4.6][sev] || 3.6;
  return (
    <svg className="pshape" viewBox="-5 -5 10 10" aria-hidden="true" focusable="false" style={fam ? { "--row": famVar(fam) } : undefined}>
      {k === 1 ? <rect x={-r * 0.86} y={-r * 0.86} width={r * 1.72} height={r * 1.72} /> : k === 2 ? <path d={`M0 ${-r} L${r} ${r * 0.85} L${-r} ${r * 0.85}Z`} /> : k === 3 ? <path d={`M0 ${-r} L${r} 0 L0 ${r} L${-r} 0Z`} /> : k === 4 ? <path d={`M${-r} ${-r * 0.85} L${r} ${-r * 0.85} L0 ${r}Z`} /> : k === 5 ? <path d={`M${-r * 0.36} ${-r} H${r * 0.36} V${-r * 0.36} H${r} V${r * 0.36} H${r * 0.36} V${r} H${-r * 0.36} V${r * 0.36} H${-r} V${-r * 0.36} H${-r * 0.36}Z`} /> : <circle r={r * 0.92} />}
    </svg>
  );
}
function curvePath(pts, H) {
  const n = pts.length, x = (i) => (n === 1 ? 50 : (i / (n - 1)) * 100), y = (v) => H - 1 - Math.min(1, v) * (H - 3);
  let d = `M${x(0).toFixed(2)} ${y(pts[0]).toFixed(2)}`;
  for (let i = 1; i < n; i++) { const m = ((x(i - 1) + x(i)) / 2).toFixed(2); d += ` C${m} ${y(pts[i - 1]).toFixed(2)} ${m} ${y(pts[i]).toFixed(2)} ${x(i).toFixed(2)} ${y(pts[i]).toFixed(2)}`; }
  return { line: d, area: `${d} L100 ${H - 1} L0 ${H - 1}Z`, x };
}
const Twin = ({ lines }) => (lines && lines.length ? <Details label={C.sameAsText}><ul className="pnums">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul></Details> : null);

function Timeline({ part, pick, setPick }) {
  if (part.none) return <p className="hint prep-none">{part.none}</p>;
  const sel = part.rows.find((r) => r.start === pick) || null;
  return (
    <>
      <ul className="ptl">
        {part.rows.map((r) => (
          <li key={r.start}>
            <button type="button" className={`ptl-row${sel === r ? " on" : ""}`} aria-pressed={sel === r} onClick={() => setPick(sel === r ? null : r.start)}>
              <span className="ptl-top">
                <span className="ptl-when">{r.label}</span>
                <span className="ptl-len">{r.open ? `day ${r.len}` : `${r.len} days`}</span>
              </span>
              <svg className="ptl-svg" viewBox={`0 0 ${part.scale} 10`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className={`ptl-bar prep-grow${r.excluded || (!r.counted && !r.open) ? " out" : ""}${r.open ? " open" : ""}`} x="0" y="1" width={Math.min(r.len, part.scale)} height="8" />
                {r.flow.filter((d) => d.day <= part.scale).map((d) => <rect key={d.day} className={`ptl-day ${FLOWSTEP[d.level || 0] || "s0"}`} x={d.day - 1 + 0.08} y="1.6" width="0.84" height="6.8" />)}
              </svg>
              {(r.unusual || r.excluded || r.imported > 0 || (!r.open && !r.counted)) && (
                <span className="ptl-flags">
                  {r.unusual && <span className="ptl-flag">unusual: {r.unusual}</span>}
                  {r.excluded && <span className="ptl-flag">left out</span>}
                  {!r.open && !r.counted && <span className="ptl-flag">not counted</span>}
                  {r.imported > 0 && <span className="ptl-flag">imported days</span>}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <p className="prep-detail" role="status">{sel ? sel.detail.join(" ") : "Tap a cycle to read it."}</p>
      {part.more > 0 && <p className="hint prep-fine">{part.more} older {part.more === 1 ? "cycle is" : "cycles are"} not drawn.</p>}
      <p className="hint prep-fine">{part.note}</p>
      <Twin lines={part.lines} />
    </>
  );
}

function SymptomMap({ part, pick, setPick }) {
  if (part.none) return <p className="hint prep-none">{part.none}</p>;
  const n = part.cols.length;
  const row = pick ? part.rows.find((r) => r.id === pick.id) || null : null;
  const ticks = part.by === "day" ? part.cols.map((_, i) => i).filter((i) => i === 0 || (i + 1) % 7 === 0) : [0, n - 1];
  const curves = part.curves, H = 24;
  const firstHit = (r) => Math.max(0, r.cells.findIndex((c) => c.n > 0));
  const onRow = (r, e) => {
    let i = firstHit(r);
    const svg = e.currentTarget.querySelector(".pcurve-svg, .pmap-svg");
    if (e.detail > 0 && svg) { // a pointer tap: the square under it
      const b = svg.getBoundingClientRect();
      if (e.clientX >= b.left && e.clientX <= b.right && b.width > 0) { const fr = (e.clientX - b.left) / b.width; i = Math.min(n - 1, Math.max(0, part.curves ? Math.round(fr * (n - 1)) : Math.floor(fr * n))); }
    }
    setPick({ id: r.id, i });
  };
  const step = (d) => setPick({ id: row.id, i: Math.min(n - 1, Math.max(0, pick.i + d)) });
  return (
    <>
      <div className={`pmap${curves ? " curves" : ""}`}>
        <div className="pmap-axis" aria-hidden="true">{ticks.map((i) => <span key={i} style={{ left: `${(curves ? i / Math.max(1, n - 1) : (i + 0.5) / n) * 100}%` }}>{part.cols[i].short}</span>)}</div>
        <ul className="pmap-rows">
          {part.rows.map((r) => (
            <li key={r.id}>
              <button type="button" className={`pmap-row${row === r ? " on" : ""}`} aria-pressed={row === r} onClick={(e) => onRow(r, e)} style={r.fam ? { "--row": famVar(r.fam) } : undefined}>
                <span className="ptl-top"><span className="ptl-when">{r.shape != null && <Shape k={r.shape} fam={r.fam} />}{r.label}</span><span className="ptl-len">{r.days} {r.days === 1 ? "day" : "days"}{curves && r.curve.peak ? ` · most on day ${r.curve.peak}` : ""}</span></span>
                {curves ? (() => {
                  const c = curvePath(r.curve.pts, H);
                  return (
                    <svg className="pcurve-svg" viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
                      {curves.band > 0 && <rect className="pcurve-band" x="0" y="0" width={c.x(curves.band - 1) + 1} height={H - 1} />}
                      <path className="pcurve-area prep-fade" d={c.area} />
                      <line className="pcurve-base" x1="0" x2="100" y1={H - 1} y2={H - 1} />
                      <path className="pcurve-line prep-fade" d={c.line} />
                      {r.curve.peak && <line className="pcurve-peak" x1={c.x(r.curve.peak - 1)} x2={c.x(r.curve.peak - 1)} y1="0" y2={H - 1} />}
                      {row === r && <line className="pcurve-sel" x1={c.x(pick.i)} x2={c.x(pick.i)} y1="0" y2={H - 1} />}
                    </svg>
                  );
                })() : (
                  <svg className="pmap-svg" viewBox={`0 0 ${n} 1`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
                    {r.cells.map((c, i) => <rect key={i} className={`pmap-cell prep-fade ${c.n ? STEP[c.max] || "s1" : "s-none"}`} x={i + 0.07} y="0" width="0.86" height="1" />)}
                    {row === r && <rect className="pmap-sel" x={pick.i + 0.02} y="0" width="0.96" height="1" />}
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {curves ? (
        <ul className="prep-legend" aria-label="How to read the curves">
          <li><i className="pcurve-key line" aria-hidden="true" />higher = logged on more days</li>
          <li><i className="pcurve-key peak" aria-hidden="true" />the cycle day logged most</li>
          {curves.band > 0 && <li><i className="pcurve-key band" aria-hidden="true" />your typical period length</li>}
        </ul>
      ) : (
        <ul className="prep-legend" aria-label="What the shades mean">
          {[1, 2, 3].map((s) => <li key={s}><i className={`pmap-key ${STEP[s]}`} aria-hidden="true" />{SEVERITY[s]}</li>)}
          <li><i className="pmap-key s-none" aria-hidden="true" />not logged</li>
        </ul>
      )}
      <p className="prep-detail" role="status">{row ? cellWords(part, row, pick.i) : curves ? "Tap a symptom to read it, one cycle day at a time." : "Tap a symptom, or a square, to read it."}</p>
      {row && (
        <div className="prep-steps">
          <button type="button" className="ghostbtn" onClick={() => step(-1)} {...(pick.i <= 0 ? { "aria-disabled": "true" } : {})}>Earlier {part.unit}</button>
          <button type="button" className="ghostbtn" onClick={() => step(1)} {...(pick.i >= n - 1 ? { "aria-disabled": "true" } : {})}>Later {part.unit}</button>
        </div>
      )}
      {part.fallback && <p className="hint prep-fine">{part.fallback}</p>}
      {part.curveNeeds && <p className="hint prep-fine">{part.curveNeeds}</p>}
      {part.more > 0 && <p className="hint prep-fine">{part.more} more {part.more === 1 ? "symptom is" : "symptoms are"} logged less often and not drawn.</p>}
      {part.skipped > 0 && <p className="hint prep-fine">{part.skipped} {part.skipped === 1 ? "entry falls" : "entries fall"} after cycle day {n} and {part.skipped === 1 ? "is" : "are"} not drawn.</p>}
      <p className="hint prep-fine">{curves ? curves.note : part.note}</p>
      <Twin lines={part.lines} />
    </>
  );
}

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function Calendar({ part, pick, setPick }) {
  const flat = part.weeks.flatMap((w) => w.days).filter(Boolean);
  const at = pick ? flat.findIndex((d) => d.iso === pick) : -1, sel = at < 0 ? null : flat[at];
  const step = (k) => setPick(flat[Math.min(flat.length - 1, Math.max(0, at + k))].iso);
  /* A week is the 44px button (a day is narrower than 44px on a phone): a tap picks the day under it, the keyboard
     the week's first day with something drawn, and "Earlier day" / "Later day" walk on from there. */
  const onWeek = (w, e) => {
    const have = w.days.filter(Boolean);
    let d = have.find((x) => x.any) || have[0];
    if (e.detail > 0) {
      const b = e.currentTarget.getBoundingClientRect();
      const col = Math.min(6, Math.max(0, Math.floor(((e.clientX - b.left) / b.width) * 7)));
      d = w.days[col] || have.reduce((best, x) => (Math.abs(w.days.indexOf(x) - col) < Math.abs(w.days.indexOf(best) - col) ? x : best), have[0]);
    }
    setPick(sel === d ? null : d.iso);
  };
  return (
    <>
      <div className="pcal">
        <div className="pcal-head" aria-hidden="true">{WEEK.map((d) => <span key={d}>{d}</span>)}</div>
        {part.weeks.map((w) => (
          <button type="button" className="pcal-week" key={w.key} aria-pressed={!!sel && w.days.includes(sel)} onClick={(e) => onWeek(w, e)}>
            <span className="sr-only">Week of {w.days.find(Boolean).words.split(":")[0].replace(/^\w+, /, "")}</span>
            {w.days.map((d, i) => (d ? (
              <span key={d.iso} aria-hidden="true" className={`pcal-day${d.start ? " start" : ""}${d.logged ? " logged" : ""}${sel === d ? " on" : ""}`} data-day={d.iso}>
                <span className={`pcal-n${d.month ? " mo" : ""}`}>{d.label}</span>
                {d.marks.length > 0 && <span className="pcal-marks">{d.marks.map((m) => <Shape key={m.id} k={m.k} sev={m.sev} fam={m.fam} />)}</span>}
                {d.period && <i className={`pcal-flow ${FLOWSTEP[d.level || 0] || "s0"}`} />}
                {d.spot && <i className="pcal-flow spot" />}
              </span>
            ) : <span key={i} className="pcal-gap" aria-hidden="true" />))}
          </button>
        ))}
      </div>
      <ul className="prep-legend" aria-label="How to read the calendar">
        {part.show.flow && [2, 3, 4, 5].map((l) => <li key={l}><i className={`pmap-key ${FLOWSTEP[l]}`} aria-hidden="true" />{["", "", "light flow", "medium flow", "heavy flow", "flooding"][l]}</li>)}
        {part.show.flow && <li><i className="pmap-key s0" aria-hidden="true" />flow not logged</li>}
        {part.show.starts && <li><i className="pmap-key start" aria-hidden="true" />a period started</li>}
        {part.keys.map((k) => <li key={k.id}><Shape k={k.k} fam={k.fam} />{k.label}</li>)}
      </ul>
      <p className="prep-detail" role="status">{sel ? sel.words : "Tap a day to read it."}</p>
      {sel && (
        <div className="prep-steps">
          <button type="button" className="ghostbtn" onClick={() => step(-1)} {...(at <= 0 ? { "aria-disabled": "true" } : {})}>Earlier day</button>
          <button type="button" className="ghostbtn" onClick={() => step(1)} {...(at >= flat.length - 1 ? { "aria-disabled": "true" } : {})}>Later day</button>
        </div>
      )}
      {part.none && <p className="hint prep-none">{part.none}</p>}
      {part.more > 0 && <p className="hint prep-fine">{part.more} earlier {part.more === 1 ? "week is" : "weeks are"} not drawn.</p>}
      <p className="hint prep-fine">{part.note}</p>
      <Twin lines={part.lines} />
    </>
  );
}

function Bleeding({ part }) {
  if (part.none) return <p className="hint prep-none">{part.none}</p>;
  return (
    <>
      {part.rows.length ? (
        <ol className="pflow" aria-label={`Usual flow by period day, over ${part.periods} ${part.periods === 1 ? "period" : "periods"}`}>
          {part.rows.map((r) => (
            <li key={r.day}>
              <span className="pflow-l">{r.label}</span>
              <span className="pflow-col" aria-hidden="true"><i className={`prep-rise ${FLOWSTEP[r.level]}`} style={{ height: `${(r.level / 5) * 100}%` }} /></span>
              <span className="pflow-d">day {r.day}</span>
            </li>
          ))}
        </ol>
      ) : <p className="hint prep-none">{part.flowNone}</p>}
      <dl className="pcounts">
        {part.counts.map((c) => <div key={c.id}><dt>{c.label}</dt><dd>{c.n}</dd></div>)}
      </dl>
      <p className="hint prep-fine">{part.note}</p>
      <Twin lines={part.lines} />
    </>
  );
}

function Spark({ t, range }) {
  const W = 300, H = 56, pad = 6;
  const a = new Date(range.from + "T12:00:00").getTime(), span = Math.max(1, new Date(range.to + "T12:00:00").getTime() - a);
  const lo = t.min, hi = t.max === t.min ? t.min + 1 : t.max;
  const pts = t.points.map((p) => [pad + ((new Date(p.iso + "T12:00:00").getTime() - a) / span) * (W - 2 * pad), H - pad - ((p.v - lo) / (hi - lo)) * (H - 2 * pad)]);
  const last = pts[pts.length - 1];
  return (
    <svg className="pspark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.line}>
      <line className="trend-grid" x1={pad} x2={W - pad} y1={H - pad} y2={H - pad} />
      <polyline className="pspark-line pline-draw" pathLength="1" points={pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")} />
      <circle className="pspark-ring" cx={last[0]} cy={last[1]} r="6" />
      <circle className="pspark-dot" cx={last[0]} cy={last[1]} r="4" />
    </svg>
  );
}
function Trends({ part, range }) {
  if (part.none) return <p className="hint prep-none">{part.none}</p>;
  return (
    <>
      <ul className="ptrends">
        {part.topics.map((t) => (
          <li key={t.id} className="ptrend">
            <p className="ptrend-h">{t.label}</p>
            {t.ready ? <Spark t={t} range={range} /> : <p className="hint prep-fine">{t.n} of the {TREND_MIN} values a chart needs.</p>}
            {t.ready && <p className="ptrend-s">{t.summary}</p>}
            {t.device && <p className="hint prep-fine">{C.deviceNote}</p>}
          </li>
        ))}
      </ul>
      <p className="hint prep-fine">{fmtDay(range.from)} to {fmtDay(range.to)}. {part.note}</p>
      <Twin lines={part.lines} />
    </>
  );
}
const Lines = ({ part, ordered = false }) => {
  if (part.none) return <p className="hint prep-none">{part.none}</p>;
  const L = ordered ? "ol" : "ul";
  return <><L className="prep-lines">{part.lines.map((l, i) => <li key={i}>{l}</li>)}</L>{part.note && <p className="hint prep-fine">{part.note}</p>}</>;
};

/* An extra page's block, shown as it prints: sub-heads, sentences, small notes, numbered lists and real tables. A table
   wider than the card scrolls sideways inside a focusable, named region. */
function Block({ part }) {
  return (
    <>
      <p className="hint prep-fine">{C.asPrinted}</p>
      {part.items.map((it, i) => (it.t === "sub" ? <p key={i} className="ptrend-h prep-sub">{it.text}</p>
        : it.t === "para" ? <p key={i} className="prep-para">{it.text}</p>
        : it.t === "note" ? <p key={i} className="hint prep-fine">{it.text}</p>
        : it.t === "list" ? <ol key={i} className="prep-lines">{it.rows.map((r, k) => <li key={k}>{r.text}{(r.sub || []).map((l, j) => <span key={j} className="prep-under">{l}</span>)}</li>)}</ol>
        : (
          <div key={i}>
            {it.title && <p className="ptrend-h prep-sub">{it.title}</p>}
            <div className="prep-tscroll" tabIndex={0} role="group" aria-label={`${it.title || part.title}, table`}>
            <table className="rtab prep-tab" aria-label={it.title || part.title}>
              <thead><tr>{it.head.map((h, k) => <th key={k} scope="col">{h}</th>)}</tr></thead>
              <tbody>{it.rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
            </table>
            </div>
          </div>
        )))}
    </>
  );
}

const TITLES = { cycles: "Cycle timeline", symptoms: "Symptom map", calendar: "Day by day", bleeding: "Bleeding", trends: "Trends", device: "Device findings", daily: "Sleep, movement and mood", labs: "Lab values I typed", meds: "Medicines and what I'm trying", questions: "My questions for the visit", notes: "My day notes" };

export default function ProviderReport({ id = "visit-report", title = C.title, pro = false, onPro = () => {}, build = null, accentHex = null, ping = () => {}, onHandoff = null, native = false, pdfLeft = null, pdfLimit = null, onPdfMade = () => {}, picked = null, todayIso = null, onAddQuestion = null }) {
  const [months, setMonths] = useState(DEFAULT_RANGE);
  const [include, setInclude] = useState(defaultInclude); // UI state only: back to the starting ticks on every visit
  const [open, setOpen] = useState({ symptoms: true, calendar: true });
  const [dayPick, setDayPick] = useState(null);
  const [cyclePick, setCyclePick] = useState(null);
  const [cellPick, setCellPick] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!build) return null;
  const model = build({ months, include, picked });
  const hid = `${id}-h`;
  const choices = sectionChoices(model);
  const lossy = reportTexts(model).some(pdfLossy);
  const limitHit = pdfLeft !== null && pdfLeft <= 0;
  const blocked = !model.enough || limitHit;
  const make = async () => {
    if (busy || blocked) return;
    onHandoff?.(); // the download / share sheet this tap opens must not lock the app on its own hide
    setBusy(true);
    try {
      const data = providerPdf(model, PdfDoc, accentHex);
      const r = await saveFile({ name: model.files.pdf, data, mime: "application/pdf", title: "Solia Health visit report", onReady: () => ping(C.ready) });
      if (r === "downloaded") ping(C.downloaded);
      if (r !== "cancelled") onPdfMade();
    } catch (e) { ping(e?.message || C.failed); } finally { setBusy(false); }
  };
  const attrs = !model.enough ? { "aria-disabled": "true", "aria-describedby": `${id}-gate` } : limitHit ? { "aria-disabled": "true", "aria-describedby": `${id}-limit` } : busy ? { "aria-disabled": "true" } : {};
  // The OS share sheet with the file itself (web browsers that can share files); the phone's own button already does this.
  const fileShare = !native && !isNative() && typeof navigator !== "undefined" && typeof File === "function" && !!navigator.canShare?.({ files: [new File([""], "x.pdf", { type: "application/pdf" })] });
  const share = async () => {
    if (busy || blocked) return;
    onHandoff?.();
    setBusy(true);
    try {
      const data = providerPdf(model, PdfDoc, accentHex);
      await navigator.share({ title: "Solia Health visit report", files: [new File([data], model.files.pdf, { type: "application/pdf" })] });
      onPdfMade();
    } catch (e) { if (e?.name !== "AbortError") ping(C.shareFailed); } finally { setBusy(false); }
  };
  const firstOfNextMonth = todayIso ? `${addDays(`${todayIso.slice(0, 7)}-01`, 32).slice(0, 7)}-01` : null; // for limitLine, only if a limit is ever set
  const pickRange = (m) => { if (!pro && !rangeFree(m)) { onPro(); return; } setMonths(m); setCyclePick(null); setCellPick(null); setDayPick(null); };
  return (
    <section className="prep" id={id} aria-labelledby={hid} data-range={model.months}>
      <h2 className="qtitle prep-title" id={hid}>{title}</h2>
      <p className="hint prep-lead">{C.lead} {C.free}</p>

      <p className="lab" id={`${id}-rlab`}>{C.rangeLab}</p>
      <div className="seg prep-range" role="group" aria-labelledby={`${id}-rlab`}>
        {RANGES.map((m) => (!pro && !rangeFree(m)
          ? <button key={m} type="button" className="mc prep-lock" aria-haspopup="dialog" onClick={() => pickRange(m)}>{rangeLabel(m)}<span className="prep-pro">Pro</span></button>
          : <button key={m} type="button" className={`mc${model.months === m ? " on" : ""}`} aria-pressed={model.months === m} onClick={() => pickRange(m)}>{rangeLabel(m)}</button>))}
      </div>
      <p className="hint prep-covers" role="status">{model.header.period}</p>

      <dl className="pfigs">
        {model.figures.map((g) => (
          <div key={g.id} className={`pfig${g.wide ? " wide" : ""}${g.value ? "" : " wait"}`} data-fig={g.id}>
            <dt>{g.label}</dt>
            <dd>
              {g.value ? <><span className={`pfig-n${g.wide ? " sm" : ""}`}>{g.value}</span>{g.unit && <span className="pfig-u"> {g.unit}</span>}</> : <span className="pfig-wait">Not yet</span>}
              <span className="pfig-sub">{g.line}</span>
            </dd>
          </div>
        ))}
      </dl>
      {model.basis && <p className="hint prep-fine">{model.basis}</p>}
      {!model.enough && <p className="hint prep-none">{C.empty}</p>}
      {model.summary.length > 0 && (
        <div className="psum" role="group" aria-labelledby={`${id}-slab`}>
          <p className="lab" id={`${id}-slab`}>{C.summaryLab}</p>
          <ul>{model.summary.map((t, i) => <li key={i}>{t}</li>)}</ul>
          <p className="hint prep-fine">{C.summaryNote}</p>
        </div>
      )}

      {model.sections.map((sid) => (
        <Sec key={sid} id={`${id}-${sid}`} title={sid === "symptoms" && model.symptoms.curves ? "Where in your cycle" : TITLES[sid]} open={!!open[sid]} onToggle={() => setOpen((o) => ({ ...o, [sid]: !o[sid] }))}>
          {sid === "cycles" && <Timeline part={model.cycles} pick={cyclePick} setPick={setCyclePick} />}
          {sid === "symptoms" && <SymptomMap part={model.symptoms} pick={cellPick} setPick={setCellPick} />}
          {sid === "calendar" && <Calendar part={model.calendar} pick={dayPick} setPick={setDayPick} />}
          {sid === "bleeding" && <Bleeding part={model.bleeding} />}
          {sid === "trends" && <Trends part={model.trends} range={model.range} />}
          {sid === "device" && <Block part={model.device} />}
          {sid === "daily" && <Lines part={model.daily} />}
          {sid === "labs" && <Lines part={model.labs} />}
          {sid === "meds" && <Lines part={model.meds} />}
          {sid === "questions" && <Lines part={model.questions} ordered />}
          {sid === "questions" && onAddQuestion && model.starters && model.starters.length > 0 && (
            <div role="group" aria-labelledby={`${id}-sq`}>
              <p className="lab prep-sub" id={`${id}-sq`}>{C.startersLab}<span className="prep-off"> · Pro</span></p>
              <p className="hint prep-fine">{C.startersHint}</p>
              <ul className="qsug">
                {model.starters.map((q, i) => {
                  const inList = model.questions.rows.includes(q);
                  return <li key={q}><span>{q}</span>{inList ? <span className="hint prep-fine">{C.starterAdded}</span> : <button type="button" className="linkbtn" aria-label={`${C.starterAdd}: suggestion ${i + 1}`} onClick={() => onAddQuestion(q)}>{C.starterAdd}</button>}</li>;
                })}
              </ul>
            </div>
          )}
          {sid === "notes" && <Lines part={model.notes} />}
        </Sec>
      ))}
      {model.extras.map((xid) => (
        <Sec key={xid} id={`${id}-${xid}`} title={model[xid].title} open={!!open[xid]} onToggle={() => setOpen((o) => ({ ...o, [xid]: !o[xid] }))}>
          <Block part={model[xid]} />
        </Sec>
      ))}

      <div className="prep-inc" role="group" aria-labelledby={`${id}-ilab`}>
        <p className="lab" id={`${id}-ilab`}>{C.includeLab}</p>
        <p className="hint prep-fine">{C.includeHint}</p>
        {choices.filter((s) => !s.extra).map((s) => (
          <Fragment key={s.id}>
            <CheckRow on={s.on} onToggle={() => setInclude((v) => ({ ...v, [s.id]: !s.on }))}>{s.label}{s.sensitive && <span className="prep-off"> · starts off</span>}</CheckRow>
            {s.id === "device" && <p className="hint prep-fine" data-device-note>{C.deviceTick} {C.deviceOwn}</p>}
          </Fragment>
        ))}
        {choices.some((s) => s.extra) && (
          <div role="group" aria-labelledby={`${id}-xlab`}>
            <p className="lab" id={`${id}-xlab`}>{C.extraLab}</p>
            <p className="hint prep-fine">{C.extraHint}</p>
            {choices.filter((s) => s.extra).map((s) => (
              <CheckRow key={s.id} on={s.on} onToggle={() => setInclude((v) => ({ ...v, [s.id]: !s.on }))}>{s.label}{s.pro && <span className="prep-off"> · Pro</span>}{s.sensitive && <span className="prep-off"> · starts off</span>}</CheckRow>
            ))}
          </div>
        )}
        {model.header.name && <p className="hint prep-fine">{C.nameOn}</p>}
        {model.extras.includes("ai") && <p className="hint prep-fine">{C.aiNote}</p>}
        <p className="hint prep-fine">{C.offNote}</p>
        <p className="hint prep-fine">{C.never}</p>
      </div>

      <div className="routes">
        <button type="button" className="route primary prep-make" {...attrs} onClick={make}>{native ? C.makeNative : C.make}<span>{C.makeSub}</span></button>
        {fileShare && <button type="button" className="route prep-share" {...attrs} onClick={share}>{C.share}<span>{C.shareSub}</span></button>}
      </div>
      {!model.enough && <p className="hint pdfnote" id={`${id}-gate`}>{GATE_EMPTY}</p>}
      {model.enough && limitHit && firstOfNextMonth && <p className="hint pdfnote" id={`${id}-limit`}>{limitLine(pdfLimit, firstOfNextMonth)}</p>}
      <p className="hint pdfnote">{C.privacy}</p>
      <p className="hint pdfnote">{model.sections.includes("device") ? (model.extras.includes("ai") ? C.selfReportedBoth : C.selfReportedDevice) : model.extras.includes("ai") ? C.selfReportedAi : C.selfReported}</p>
      <p className="hint pdfnote">{C.pdfTrim}</p>
      {lossy && <p className="hint pdfnote">{LOSSY_LINE}</p>}
      <p className="hint pdfnote">{FILE_WARNING}</p>
    </section>
  );
}
