import { useState } from "react";
import { Chip } from "./ui/index.js";
import Details from "./Details.jsx";
import { CheckRow } from "./pots/StandSafety.jsx";
import { PdfDoc } from "../lib/pdf.js";
import { detailedPdf, detailedTexts, DETAILED_COPY as C, PERIODS, DEFAULT_PERIOD, QUESTIONS_MAX, QUESTION_LEN } from "../lib/detailedReport.js";
import { FILE_WARNING, GATE_EMPTY, LOSSY_LINE } from "../lib/visitReport.js";
import { pdfLossy } from "../lib/potsReport.js";
import { saveFile } from "../lib/files.js";

/* Patterns → Report, under the free Appointment PDF: the "Detailed report" card (Pro, plan.js `detailedReport`; owner
   decision 2026-12-03: part of Pro, never a separate charge).

   - With Pro: the period she wants covered (1, 3, 6 or 12 months; 3 to start), the "Questions to ask" page as a list she
     can change (starter questions from lib/detailedReport.js starterQuestions, each a question, never advice), the
     write-up tick only when `writeUp` is passed (the write-up is on for her and one is saved on this device; off on every visit), and "Make detailed PDF".
   - Without Pro: one line and "See Pro", which opens the same Pro sheet as every other Pro part. It never opens anything
     on its own: no interruption, no countdown.

   The file is drawn on this device by detailedPdf() with the statically bundled PdfDoc, so making it fetches nothing and
   sends nothing; it goes out through lib/files.js (a download, or the phone's share sheet) only on her tap. Everything
   here is UI state: the period, her edits to the questions and the tick are never saved. Each question's box grows with
   its text (about 22 characters a line at phone width), so a starter is readable whole without scrolling inside it. The PDF is untagged, like the
   free one; "What's in it" lists its sections, and the numbers come from the same log this screen reads.

   build({ months, questions, writeUp }) → lib/detailedReport.js detailedModel (App.jsx buildDetailed). */
export default function DetailedReportCard({ id = "detailed-report", title = C.title, pro = false, onPro = () => {}, build = null, writeUp = null, accentHex = null, ping = () => {}, onHandoff = null, native = false }) {
  const [months, setMonths] = useState(DEFAULT_PERIOD);
  const [edited, setEdited] = useState(null); // her changed list, or null while she hasn't touched the suggestions
  const [withWriteUp, setWithWriteUp] = useState(false);
  const [busy, setBusy] = useState(false);
  const hid = `${id}-h`;
  const hasWriteUp = !!(writeUp && typeof writeUp.writeup === "string" && writeUp.writeup.trim());
  if (!pro) {
    return (
      <section className="qcard dcard" id={id} data-state="pro" aria-labelledby={hid}>
        <div className="dhead"><h2 className="qtitle" id={hid}>{title}</h2><Chip variant="pro" /></div>
        <p className="hint dline">{C.locked}</p>
        <button type="button" className="ghostbtn dsee" aria-haspopup="dialog" onClick={onPro}>{C.seePro}</button>
      </section>
    );
  }
  if (!build) return null;
  const qs = (edited || []).map((q) => q.trim()).filter(Boolean);
  const model = build({ months, questions: edited ? qs : null, writeUp: hasWriteUp && withWriteUp ? writeUp : null });
  const list = edited || model.starters;
  const setQ = (i, v) => setEdited(list.map((q, k) => (k === i ? v.slice(0, QUESTION_LEN) : q)));
  const lossy = detailedTexts(model).some(pdfLossy);
  const make = async () => {
    if (busy || !model.enough) return;
    onHandoff?.(); // the download / share sheet this tap opens must not lock the app on its own hide
    setBusy(true);
    try {
      const data = detailedPdf(model, PdfDoc, accentHex);
      const r = await saveFile({ name: model.files.pdf, data, mime: "application/pdf", title: "Solia Health report", onReady: () => ping(C.ready) });
      if (r === "downloaded") ping(C.downloaded);
    } catch (e) { ping(e?.message || C.failed); } finally { setBusy(false); }
  };
  const attrs = !model.enough ? { "aria-disabled": "true", "aria-describedby": `${id}-gate` } : busy ? { "aria-disabled": "true" } : {};
  return (
    <section className="qcard dcard" id={id} data-state="on" aria-labelledby={hid}>
      <div className="dhead"><h2 className="qtitle" id={hid}>{title}</h2><Chip variant="pro" /></div>
      <p className="hint dline">{C.lead}</p>

      <p className="lab" id={`${id}-plab`}>{C.periodLab}</p>
      <div className="seg dperiod" role="group" aria-labelledby={`${id}-plab`}>
        {PERIODS.map((m) => <button key={m} type="button" className={`mc${months === m ? " on" : ""}`} aria-pressed={months === m} onClick={() => setMonths(m)}>{C.periodOpt(m)}</button>)}
      </div>
      <p className="hint dcovers" role="status">{model.header.period.replace(/ · .*$/, "")} · {model.header.logged}</p>

      <div role="group" aria-labelledby={`${id}-qlab`}>
        <p className="lab" id={`${id}-qlab`}>{C.questionsLab}</p>
        <p className="hint dline">{C.questionsHint}</p>
        <ol className="qlist dqlist">
          {list.map((q, i) => (
            <li key={i}>
              <span className="qnum" aria-hidden="true">{i + 1}</span>
              <textarea className="inp qinput" rows={Math.min(8, Math.max(2, Math.ceil(q.length / 22)))} maxLength={QUESTION_LEN} aria-label={C.questionLab(i + 1)} value={q} onChange={(e) => setQ(i, e.target.value)} />
              <button type="button" className="linkbtn qremove" aria-label={C.removeSaid(i + 1)} onClick={() => setEdited(list.filter((_, k) => k !== i))}>{C.remove}</button>
            </li>
          ))}
        </ol>
        <div className="dqacts">
          {list.length < QUESTIONS_MAX ? <button type="button" className="linkbtn" onClick={() => setEdited([...list, ""])}>{C.add}</button> : <p className="hint">{C.full}</p>}
          {edited && <button type="button" className="linkbtn" onClick={() => setEdited(null)}>{C.reset}</button>}
        </div>
      </div>

      {hasWriteUp && (
        <div className="pdfopts">
          <CheckRow on={withWriteUp} onToggle={() => setWithWriteUp((v) => !v)}>{C.writeUp}</CheckRow>
          <p className="hint pdfnote">{withWriteUp ? C.writeUpOn : C.writeUpOff}</p>
        </div>
      )}

      <div className="routes">
        <button type="button" className="route primary dmake" {...attrs} onClick={make}>{native ? "Share detailed PDF…" : C.make}<span>{C.makeSub}</span></button>
      </div>
      {!model.enough && <p className="hint pdfnote" id={`${id}-gate`}>{GATE_EMPTY}</p>}
      <p className="hint pdfnote">{C.privacy}</p>
      {lossy && <p className="hint pdfnote">{LOSSY_LINE}</p>}
      <p className="hint pdfnote">{FILE_WARNING}</p>
      <Details label={C.inIt}><ol className="dcontents">{model.cover.contents.map((c) => <li key={c}>{c}</li>)}</ol><p className="rfoot">{C.values}</p></Details>
    </section>
  );
}
