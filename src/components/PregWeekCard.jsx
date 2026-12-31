import { useId, useRef, useState } from "react";
import Details from "./Details.jsx";
import Icon from "./Icon.jsx";
import { PREG_COPY as C, FETAL_SOURCE_URL, weekNote } from "../lib/pregnancy.js";
import { WEEK_COPY as W, weekEntry, weekDates, weekWhen, weekArt, offeredAround, lengthLabel, weightLabel, efwLabel, efwRange, creditLine, figureParts, SOURCES, EFW_SOURCE } from "../lib/pregWeeks.js";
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

/** The same words, with each number kept on one line with its unit ("1,313 g" never breaks after the number). */
const keep = (s) => s.replace(/(\d) (?=(?:g|oz|lb|cm|kg|mm|pounds|ounces)\b)/g, "$1\u00a0");

/** One typical figure: the number large, the words around it small. Read in order it is the one sentence lengthLabel,
    weightLabel or efwLabel gives. */
function Figure({ text }) {
  const f = figureParts(text);
  return (
    <p className={`pwfig${f.main.length > 18 ? " long" : ""}`}>
      {f.lead && <span className="pwlead">{f.lead} </span>}
      <b>{keep(f.main)}</b>
      {f.alt && <span className="pwalt"> {keep(f.alt)}</span>}
    </p>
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
  const ext = (url, label, text, describedBy) => <a className="linkbtn" href={url} target="_blank" rel="noopener noreferrer" aria-describedby={describedBy} aria-label={`${label} (${isNative() ? "opens in your browser" : "opens in a new tab"})`} onClick={(ev) => { ev.preventDefault(); openExternal(url); }}>{text}</a>;
  const more = [...new Set([...e.sources, "N"])].filter((k) => k !== "F"); // F has its own link below; the week notes also rest on N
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
          {/* Side by side when both figures are short; week 41's weight range and a week with one figure take the full width. */}
          <div className={`pwfacts${efw && len ? "" : " one"}`}>
            {len && (
              <div className="pwfact">
                <p className="lab">{W.size}</p>
                <Figure text={len} />
                {e.len.like && <p className="pwlike">{W.like(e.len.like)}</p>}
              </div>
            )}
            {(wt || efw) && (
              <div className="pwfact wt">
                <p className="lab">{W.weight}</p>
                <Figure text={efw || wt} />
                {efw && <p className="pwlike">{keep(efwRange(e))}</p>}
              </div>
            )}
          </div>
          {efw && <p className="pwcare">{W.efwEst} {W.efwCare}</p>}
          <p className="pwcare">{len && (wt || efw) ? W.typicalBoth : W.typical}</p>
          {(len || wt) && <p className="rfoot pwcredit">{wt ? W.sizeCreditBoth : W.sizeCredit}</p>}
          {efw && <p className="rfoot pwcredit">{W.efwCredit}</p>}
        </div>
      )}
      <Details key={week} label={W.more(week)}>
        <p className="lab">{W.dev}</p>
        <ul className="pwlist">{e.dev.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="lab">{W.notice}</p>
        <ul className="pwlist">{e.notice.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="rfoot">{W.noticeFoot}</p>
        <p className="rfoot pwcredit">{creditLine(e)}</p>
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
        {/* Four rows that open one by one. The line on where the links go sits under the links in both rows it speaks for,
            so it is on screen whenever one of them is. */}
        <div className="pwabout">
          <p>{C.noteFoot}</p>
          <div className="pwpart len">
            <Details label={W.hLengths}>
              <p>{W.aboutLengths.slice(0, 2).join(" ")}</p>
              <p>{W.aboutLengths.slice(2, 4).join(" ")}</p>
              <p>{W.aboutLengths[4]}</p>
              <ul className="pwlist pwsrc"><li>{ext(FETAL_SOURCE_URL, C.sourceOpen, C.sourceOpen, `${sid}1`)}</li></ul>
              <p className="pwleaves" id={`${sid}1`}>{C.sourceLeaves}</p>
            </Details>
          </div>
          {efw && (
            <div className="pwpart wt">
              <Details label={W.hWeights}>
                <p>{W.aboutWeights[0]}</p>
                <p className="pwcite">{W.aboutWeights[1]}</p>
                {W.aboutWeights.slice(2).map((x) => <p key={x}>{x}</p>)}
                <ul className="pwlist pwsrc">
                  <li>{ext(EFW_SOURCE.url, W.efwOpen, W.efwArticle)}</li>
                  <li>{ext(EFW_SOURCE.licenceUrl, W.efwLicenceOpen, W.efwLicence)}</li>
                </ul>
              </Details>
            </div>
          )}
          <div className="pwpart">
            <Details label={W.hWho}>
              <p>{C.source}</p>
              <p>{W.aboutSymptoms}</p>
              <p>{W.checked}</p>
              <ul className="pwlist pwsrc">{more.map((k) => <li key={k}>{ext(SOURCES[k].url, W.opens(SOURCES[k]), SOURCES[k].title, `${sid}2`)}</li>)}</ul>
              <p className="pwleaves" id={`${sid}2`}>{C.sourceLeaves}</p>
            </Details>
          </div>
          <div className="pwpart">
            <Details label={W.hPrivacy}>
              <p>{W.aboutPrivate}</p>
            </Details>
          </div>
        </div>
      </Details>
    </section>
  );
}
