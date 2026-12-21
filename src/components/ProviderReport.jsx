import { useState } from "react";
import Icon from "./Icon.jsx";
import Details from "./Details.jsx";
import { CheckRow } from "./pots/StandSafety.jsx";
import { PdfDoc } from "../lib/pdf.js";
import { providerPdf, reportTexts, sectionChoices, cellWords, defaultInclude, rangeFree, rangeLabel, RANGES, DEFAULT_RANGE, REPORT_COPY as C, SEVERITY } from "../lib/providerReport.js";
import { FILE_WARNING, GATE_EMPTY, LOSSY_LINE } from "../lib/visitReport.js";
import { pdfLossy, fmtDay } from "../lib/potsReport.js";
import { saveFile } from "../lib/files.js";
import { TREND_MIN } from "../lib/cycleStats.js";

/* Patterns → Report: the visit report (lib/providerReport.js). Her log as a strip of figures and a few charts she can
   open, each with "The same as text" beside it, and a one-page PDF of exactly the sections on screen.

   - Time covered: 1 or 3 months for everyone; 6, 12 and All with Pro (the existing `detailedReport` gate; a locked
     choice opens the same Pro sheet as every other Pro part and changes nothing).
   - Choose what's included: one tick per section. Her day notes (and, with Pro, the days she marked things taken)
     start off on every visit; nothing here is saved. A section she switches off is not in the model, so it is on
     neither the screen nor the file.
   - Tap a cycle, or a square of the symptom map, to read what is behind it. Every row is a 44px button; the squares
     are too small to be targets of their own, so "Earlier" / "Later" step through them.
   - Charts wear the data ramp (--soft-1…4), never a UI colour, and never colour alone: lengths are bars with the
     number beside them, flags are words, and the text twin carries every figure.
   - The file is drawn on this device by providerPdf() with the bundled PdfDoc: nothing is fetched or sent. Readings
     from a connected device can show in Trends here but are never drawn into the file, and the card says so.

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
  const firstHit = (r) => Math.max(0, r.cells.findIndex((c) => c.n > 0));
  const onRow = (r, e) => {
    let i = firstHit(r);
    const svg = e.currentTarget.querySelector("svg");
    if (e.detail > 0 && svg) { // a pointer tap: the square under it
      const b = svg.getBoundingClientRect();
      if (e.clientX >= b.left && e.clientX <= b.right && b.width > 0) i = Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - b.left) / b.width) * n)));
    }
    setPick({ id: r.id, i });
  };
  const step = (d) => setPick({ id: row.id, i: Math.min(n - 1, Math.max(0, pick.i + d)) });
  return (
    <>
      <div className="pmap">
        <div className="pmap-axis" aria-hidden="true">{ticks.map((i) => <span key={i} style={{ left: `${((i + 0.5) / n) * 100}%` }}>{part.cols[i].short}</span>)}</div>
        <ul className="pmap-rows">
          {part.rows.map((r) => (
            <li key={r.id}>
              <button type="button" className={`pmap-row${row === r ? " on" : ""}`} aria-pressed={row === r} onClick={(e) => onRow(r, e)}>
                <span className="ptl-top"><span className="ptl-when">{r.label}</span><span className="ptl-len">{r.days} {r.days === 1 ? "day" : "days"}</span></span>
                <svg className="pmap-svg" viewBox={`0 0 ${n} 1`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  {r.cells.map((c, i) => <rect key={i} className={`pmap-cell prep-fade ${c.n ? STEP[c.max] || "s1" : "s-none"}`} x={i + 0.07} y="0" width="0.86" height="1" />)}
                  {row === r && <rect className="pmap-sel" x={pick.i + 0.02} y="0" width="0.96" height="1" />}
                </svg>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <ul className="prep-legend" aria-label="What the shades mean">
        {[1, 2, 3].map((s) => <li key={s}><i className={`pmap-key ${STEP[s]}`} aria-hidden="true" />{SEVERITY[s]}</li>)}
        <li><i className="pmap-key s-none" aria-hidden="true" />not logged</li>
      </ul>
      <p className="prep-detail" role="status">{row ? cellWords(part, row, pick.i) : "Tap a symptom, or a square, to read it."}</p>
      {row && (
        <div className="prep-steps">
          <button type="button" className="ghostbtn" onClick={() => step(-1)} {...(pick.i <= 0 ? { "aria-disabled": "true" } : {})}>Earlier {part.unit}</button>
          <button type="button" className="ghostbtn" onClick={() => step(1)} {...(pick.i >= n - 1 ? { "aria-disabled": "true" } : {})}>Later {part.unit}</button>
        </div>
      )}
      {part.fallback && <p className="hint prep-fine">{part.fallback}</p>}
      {part.more > 0 && <p className="hint prep-fine">{part.more} more {part.more === 1 ? "symptom is" : "symptoms are"} logged less often and not drawn.</p>}
      {part.skipped > 0 && <p className="hint prep-fine">{part.skipped} {part.skipped === 1 ? "entry falls" : "entries fall"} after cycle day {n} and {part.skipped === 1 ? "is" : "are"} not drawn.</p>}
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

const TITLES = { cycles: "Cycle timeline", symptoms: "Symptom map", bleeding: "Bleeding", trends: "Trends", meds: "Medicines and what I'm trying", questions: "My questions for the visit", notes: "My day notes" };

export default function ProviderReport({ id = "visit-report", title = C.title, pro = false, onPro = () => {}, build = null, accentHex = null, ping = () => {}, onHandoff = null, native = false, pdfLeft = null, onPdfMade = () => {} }) {
  const [months, setMonths] = useState(DEFAULT_RANGE);
  const [include, setInclude] = useState(defaultInclude); // UI state only: back to the starting ticks on every visit
  const [open, setOpen] = useState({ cycles: true, symptoms: true });
  const [cyclePick, setCyclePick] = useState(null);
  const [cellPick, setCellPick] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!build) return null;
  const model = build({ months, include });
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
  const attrs = !model.enough ? { "aria-disabled": "true", "aria-describedby": `${id}-gate` } : busy || limitHit ? { "aria-disabled": "true" } : {};
  const pickRange = (m) => { if (!pro && !rangeFree(m)) { onPro(); return; } setMonths(m); setCyclePick(null); setCellPick(null); };
  return (
    <section className="prep" id={id} aria-labelledby={hid} data-range={model.months}>
      <h2 className="qtitle prep-title" id={hid}>{title}</h2>
      <p className="hint prep-lead">{C.lead}</p>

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

      {model.sections.map((sid) => (
        <Sec key={sid} id={`${id}-${sid}`} title={TITLES[sid]} open={!!open[sid]} onToggle={() => setOpen((o) => ({ ...o, [sid]: !o[sid] }))}>
          {sid === "cycles" && <Timeline part={model.cycles} pick={cyclePick} setPick={setCyclePick} />}
          {sid === "symptoms" && <SymptomMap part={model.symptoms} pick={cellPick} setPick={setCellPick} />}
          {sid === "bleeding" && <Bleeding part={model.bleeding} />}
          {sid === "trends" && <Trends part={model.trends} range={model.range} />}
          {sid === "meds" && <Lines part={model.meds} />}
          {sid === "questions" && <Lines part={model.questions} ordered />}
          {sid === "notes" && <Lines part={model.notes} />}
        </Sec>
      ))}

      <div className="prep-inc" role="group" aria-labelledby={`${id}-ilab`}>
        <p className="lab" id={`${id}-ilab`}>{C.includeLab}</p>
        <p className="hint prep-fine">{C.includeHint}</p>
        {choices.map((s) => (
          <CheckRow key={s.id} on={s.on} onToggle={() => setInclude((v) => ({ ...v, [s.id]: !s.on }))}>{s.label}{s.sensitive && <span className="prep-off"> · starts off</span>}</CheckRow>
        ))}
        <p className="hint prep-fine">{C.offNote}</p>
        <p className="hint prep-fine">{C.never}</p>
      </div>

      <div className="routes">
        <button type="button" className="route primary prep-make" {...attrs} onClick={make}>{native ? C.makeNative : C.make}<span>{C.makeSub}</span></button>
      </div>
      {!model.enough && <p className="hint pdfnote" id={`${id}-gate`}>{GATE_EMPTY}</p>}
      <p className="hint pdfnote">{C.privacy}</p>
      <p className="hint pdfnote">{C.selfReported}</p>
      <p className="hint pdfnote">{C.pdfTrim}</p>
      {lossy && <p className="hint pdfnote">{LOSSY_LINE}</p>}
      <p className="hint pdfnote">{FILE_WARNING}</p>
    </section>
  );
}
