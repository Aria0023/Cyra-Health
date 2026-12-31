import { useId, useState } from "react";
import { Card, Sheet } from "./ui/index.js";
import Details from "./Details.jsx";
import { isNative } from "../lib/native.js";
import { openExternal } from "../lib/links.js";
import { fmtDate } from "../lib/i18n.js";
import { END_COPY as C, TALK_LINES, LOSS_LINES, LOSS_LINKS, CARE_LINKS, endedBounds, pregEntries } from "../lib/pregEnd.js";

/* "My pregnancy has ended" (spec §3.5q, lib/pregEnd.js). Calm and neutral: no reason asked, no picture, no motion of its
   own beyond the sheet's rise. PregEndRow is the quiet row on You → Your profile; PregEndLink the same way in from the due
   date and the stage questions; PregEndSheet the steps: "confirm" → "next" (what to follow), and "after" from the row. */
const day = (iso) => fmtDate(iso, { month: "short", day: "numeric", year: "numeric" });

export function PregEndRow({ mode, onOpen }) {
  const after = mode === "after";
  return (
    <Card id="you-pregend" tint="you" icon="user" title={after ? C.afterRow : C.row} level={2} className="youset pregendcard">
      <p className="hint">{after ? C.afterHint : C.rowHint}</p>
      <button type="button" className="ghostbtn" aria-haspopup="dialog" onClick={onOpen}>{after ? "Open" : "Turn off pregnancy tracking"}</button>
    </Card>
  );
}
export const PregEndLink = ({ onOpen }) => <button type="button" className="linkbtn pregendlink" aria-haspopup="dialog" onClick={onOpen}>{C.row}</button>;

function Lines({ lines }) {
  return <ul className="pelines">{lines.map((l) => <li key={l.id}><span><b>{l.name}</b><span>{l.where}</span></span><a className="petel" href={l.href} aria-label={`${l.name}, ${l.show}`}>{l.show}</a></li>)}</ul>;
}
function Support() {
  const ext = (url, text) => <a className="linkbtn" href={url} target="_blank" rel="noopener noreferrer" aria-label={`${text} (${isNative() ? "opens in your browser" : "opens in a new tab"})`} onClick={(e) => { e.preventDefault(); openExternal(url); }}>{text}</a>;
  return (
    <div className="pesupport">
      <p className="pecare" role="note">{C.careNow}</p>
      <Details label={C.careHead}>
        <p>{C.careEmergency}</p>
        <ul className="pelist">{C.careEmergencyList.map((x) => <li key={x}>{x}</li>)}</ul>
        <p>{C.careTeam}</p>
        <ul className="pelist">{C.careTeamList.map((x) => <li key={x}>{x}</li>)}</ul>
        <p>{C.careUk}</p>
        <p className="rfoot">{C.careFoot}</p>
        <p className="rfoot">{C.source} {C.sourceNote}</p>
        {CARE_LINKS.map((l) => <p key={l.id}>{ext(l.url, l.label)}</p>)}
      </Details>
      <Details label={C.talkHead}><p>{C.talkLead}</p><Lines lines={TALK_LINES} /><p>{C.elsewhere}</p></Details>
      <Details label={C.lossHead}><p>{C.lossLead}</p><Lines lines={LOSS_LINES} /><p>{C.elsewhere}</p>{LOSS_LINKS.map((l) => <p key={l.id}>{ext(l.url, l.label)}</p>)}</Details>
    </div>
  );
}

export function PregEndSheet({ step, todayIso, ownAppts = false, quiet = false, stageName = "", pregLog = {}, labels = {}, onConfirm, onChoose, onLater, onMore, onUndo, onHide, onClose }) {
  const [ended, setEnded] = useState("");
  const id = useId();
  const b = endedBounds(todayIso);
  const choices = (
    <>
      <p className="section-lab" id={`${id}-next`}>{C.nextHead}</p>
      <div className="obopts peopts" role="group" aria-labelledby={`${id}-next`}>
        <button type="button" className="obopt" onClick={() => onChoose("periods", "My Cycle")}><b>{C.cycle}</b><span>{C.cycleSub}</span></button>
        <button type="button" className="obopt" onClick={() => onChoose("peri", "Perimenopause")}><b>{C.peri}</b><span>{C.periSub}</span></button>
        <button type="button" className="obopt" onClick={onLater}><b>{C.later}</b><span>{C.laterSub}</span></button>
      </div>
      <button type="button" className="linkbtn" onClick={onMore}>{C.more}</button>
    </>
  );
  if (step === "confirm") {
    return (
      <Sheet id="pregend-sheet" title={C.title} closeLabel="Close" onClose={onClose} className="pregendsheet">
        <p>{C.lead}</p>
        <p className="hint">{C.private}</p>
        <p className="section-lab">{C.stopsHead}</p>
        <ul className="pelist">{C.stops.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="section-lab">{C.keptHead}</p>
        <p>{C.kept}</p>
        {ownAppts && <p>{C.keptAppts}</p>}
        <p>{C.calendar}</p>
        <label className="qlab" htmlFor={`${id}-d`}>{C.dateLab}</label>
        <input id={`${id}-d`} className="inp" type="date" min={b.min} max={b.max} value={ended} aria-describedby={`${id}-dh`} onChange={(e) => setEnded(e.target.value)} />
        <p className="rfoot" id={`${id}-dh`}>{C.dateHint}</p>
        <button type="button" className="cta" onClick={() => onConfirm(ended)}>{C.confirm}</button>
        <button type="button" className="ghostbtn pecancel" onClick={onClose}>{C.cancel}</button>
      </Sheet>
    );
  }
  if (step === "next") {
    return (
      <Sheet id="pregend-sheet" title={C.done} closeLabel="Close" onClose={onLater} className="pregendsheet">
        <p>{C.nextLead}</p>
        {choices}
        <p className="hint">{C.period}</p>
        <Support />
        <button type="button" className="linkbtn" onClick={onUndo}>{C.undo}</button>
      </Sheet>
    );
  }
  const rows = pregEntries(pregLog, labels);
  return (
    <Sheet id="pregend-sheet" title={C.afterRow} closeLabel="Close" onClose={onClose} className="pregendsheet">
      <p>{quiet ? C.notChosenHint : `You're following ${stageName}.`}</p>
      {quiet && choices}
      <p className="hint">{C.period}</p>
      <Support />
      <Details label={C.entries}>
        {rows.length ? <ul className="peentries">{rows.map((r) => <li key={r.day}><b>{day(r.day)}</b><span>{r.parts.join(" · ")}</span></li>)}</ul> : <p>{C.noEntries}</p>}
      </Details>
      <button type="button" className="ghostbtn" onClick={onUndo}>{C.undo}</button>
      <p className="rfoot">{C.undoHint}</p>
      {!quiet && <><button type="button" className="linkbtn" onClick={onHide}>{C.hide}</button><p className="rfoot">{C.hideHint}</p></>}
    </Sheet>
  );
}
