import { useId, useRef, useState } from "react";
import Details from "./Details.jsx";
import Icon from "./Icon.jsx";
import { PREG_COPY as C, FETAL_SOURCE_URL, weekNote } from "../lib/pregnancy.js";
import { WEEK_COPY as W, weekEntry, weekDates, weekWhen, weekArt, offeredAround, lengthLabel, weightLabel, efwLabel, efwRange, SOURCES, OGL_URL, EFW_SOURCE } from "../lib/pregWeeks.js";
import { rangeLabel } from "../lib/schedule.js";
import { openExternal } from "../lib/links.js";
import { isNative } from "../lib/native.js";
import { t } from "../lib/i18n.js";

/* Pregnancy week by week (2026-12-23, lib/pregWeeks.js, spec §3.5p): the "This week" card on Pregnancy → Body, and
   the same card for any other week (‹ › and "Back to this week"). The week comes only from her due date; the screen
   does not render this card without one. Nothing is read from her log, nothing is saved, nothing is sent. */

/** A soft abstract form inside a ring. The ring's arc is how far through the 40 weeks; the form grows with the
    week. Decorative: the text beside it says everything it shows. */
export function WeekArt({ week, size = 84 }) {
  const a = weekArt(week);
  const R = 42, c = 50, len = 2 * Math.PI * R;
  const r = 5 + a.scale * 19;
  return (
    <svg className="pwart" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <circle className="pwart-bed" cx={c} cy={c} r={R - 5} />
      <circle className="pwart-track" cx={c} cy={c} r={R} />
      <circle className="pwart-arc" cx={c} cy={c} r={R} strokeDasharray={`${(a.progress * len).toFixed(1)} ${len.toFixed(1)}`} transform={`rotate(-90 ${c} ${c})`} />
      <g transform={`rotate(${a.lean} ${c} ${c})`}>
        <ellipse className="pwart-halo" cx={c} cy={c + 2} rx={r * 1.12 + 3} ry={r * 1.28 + 3} />
        <ellipse className="pwart-form" cx={c} cy={c + 2} rx={r * 0.86} ry={r} />
        <circle className="pwart-bud" cx={c - r * 0.2} cy={c + 2 - r * 0.72} r={Math.max(2, r * 0.46)} />
      </g>
    </svg>
  );
}

export default function PregWeekCard({ nowWeek, dueIso = "", startWeek = null }) {
  const [sel, setSel] = useState(startWeek);
  const headRef = useRef(null);
  const uid = useId(), hid = `${uid}h`, sid = `${uid}s`; // unique per card: the dev gallery shows three at once
  const week = Math.max(0, Math.min(42, sel == null ? nowWeek : sel));
  const e = weekEntry(week);
  if (!e) return null;
  const when = weekWhen(week, nowWeek);
  const note = weekNote(week);
  const dates = weekDates(week, dueIso);
  const offered = offeredAround(week);
  const len = lengthLabel(e), wt = weightLabel(e), efw = efwLabel(e);
  const ext = (url, label, text) => <a className="linkbtn" href={url} target="_blank" rel="noopener noreferrer" aria-label={`${label} (${isNative() ? "opens in your browser" : "opens in a new tab"})`} onClick={(ev) => { ev.preventDefault(); openExternal(url); }}>{text}</a>;
  const more = e.sources.filter((k) => k !== "F"); // the Fetal development article keeps its own line and link below
  // ‹ › keep the focus so she can step on; "Back to this week" disappears, so the focus goes to the card's heading.
  const go = (w, back = false) => { setSel(w === nowWeek ? null : w); if (back) headRef.current?.focus?.(); };
  const step = (d) => { // weeks 0 to 3 are one page, and so are 41 and 42
    let w = week + d;
    if (d < 0 && week <= 4) w = week === 4 ? 3 : week;
    if (d < 0 && week < 4) w = week;
    if (d > 0 && week < 4) w = 4;
    if (d > 0 && week >= 41) w = week;
    go(Math.max(0, Math.min(41, w)));
  };
  const atStart = week < 4, atEnd = week >= 41;
  return (
    <section className={`readcard pregwk pw-${when}`} aria-labelledby={hid}>
      <div className="pwhead">
        <WeekArt week={week} />
        <div className="pwtitle">
          <p className="rsec" id={hid} tabIndex={-1} ref={headRef}>{W[when]} · {W.weekOf(week)}</p>
          {note && <div className="sname">{note.title}</div>}
          {dates && <p className="pwdates">{W.yours(rangeLabel(dates.from, dates.to))}</p>}
        </div>
      </div>
      {note && <p className="hint pwnote">{note.text}</p>}
      {(len || wt || efw) && (
        <div className="pwsize">
          {len && (
            <>
              <p className="lab">{W.size}</p>
              <p className="pwfig"><b>{len}</b></p>
              <p className="pwlike">{W.like(e.like)}</p>
            </>
          )}
          {(wt || efw) && (
            <>
              <p className="lab pwwt">{W.weight}</p>
              <p className="pwfig"><b>{efw || wt}</b></p>
              {efw && <p className="pwlike">{efwRange(e)}</p>}
              {efw && <p className="rfoot">{W.efwEst} {W.efwCare}</p>}
            </>
          )}
          <p className="rfoot">{len && (wt || efw) ? W.typicalBoth : W.typical}</p>
          {(len || wt) && <p className="rfoot pwcredit">{W.sizeCredit}</p>}
          {efw && <p className="rfoot pwcredit">{W.efwCredit}</p>}
          {(len || wt) && <p className="pwlic">{ext(OGL_URL, W.opensLicence, W.sizeLicence)}</p>}
        </div>
      )}
      <Details key={week} label={W.more(week)}>
        <p className="lab">{W.dev}</p>
        <ul className="pwlist">{e.dev.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="lab">{W.notice}</p>
        <ul className="pwlist">{e.notice.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="rfoot">{W.noticeFoot}</p>
        <p className="rfoot pwcredit">{W.credit}</p>
        <p className="lab">{W.ask}</p>
        <p className="pwask">{e.ask}</p>
        {offered.length > 0 && (
          <>
            <p className="lab">{W.offered}</p>
            <ul className="pwlist">{offered.map((o) => <li key={o.id}>{o.text}</li>)}</ul>
            <p className="rfoot">{W.offeredFoot}</p>
          </>
        )}
      </Details>
      <div className="pwnav" role="group" aria-label={W.heading}>
        <button type="button" className="pwstep" aria-label={W.prev} disabled={atStart} onClick={() => step(-1)}><Icon name="chevron" className="pwprev" /></button>
        <span className="pwwhere" role="status">{W.status(week, when)}</span>
        <button type="button" className="pwstep" aria-label={W.next} disabled={atEnd} onClick={() => step(1)}><Icon name="chevron" className="pwnext" /></button>
      </div>
      {when !== "now" && <button type="button" className="linkbtn pwback" onClick={() => go(nowWeek, true)}>{W.back}</button>}
      <Details label={t("pregBody.aboutThisNote")}>
        <p>{C.noteFoot}</p>
        <p>{W.aboutText}</p>
        {efw && (
          <>
            <p>{W.efwAbout}</p>
            <ul className="pwlist pwsrc">
              <li>{ext(EFW_SOURCE.url, W.efwOpen, W.efwArticle)}</li>
              <li>{ext(EFW_SOURCE.licenceUrl, W.efwLicenceOpen, W.efwLicence)}</li>
            </ul>
          </>
        )}
        <p>{C.source}</p>
        <p><a className="linkbtn" href={FETAL_SOURCE_URL} target="_blank" rel="noopener noreferrer" aria-describedby={sid} aria-label={`${C.sourceOpen} (${isNative() ? "opens in your browser" : "opens in a new tab"})`} onClick={(ev) => { ev.preventDefault(); openExternal(FETAL_SOURCE_URL); }}>{C.sourceOpen}</a></p>
        {more.length > 0 && (
          <>
            <p>{W.checked}</p>
            <ul className="pwlist pwsrc">
              {more.map((k) => (
                <li key={k}><a className="linkbtn" href={SOURCES[k].url} target="_blank" rel="noopener noreferrer" aria-describedby={sid} aria-label={`${W.opens(SOURCES[k].title)} (${isNative() ? "opens in your browser" : "opens in a new tab"})`} onClick={(ev) => { ev.preventDefault(); openExternal(SOURCES[k].url); }}>{SOURCES[k].title}</a></li>
              ))}
            </ul>
          </>
        )}
        <p className="hint" id={sid}>{C.sourceLeaves}</p>
      </Details>
    </section>
  );
}
