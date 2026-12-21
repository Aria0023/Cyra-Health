import { createContext, useContext } from "react";
import { Card, Sheet } from "./ui/index.js";
import Details from "./Details.jsx";
import Icon from "./Icon.jsx";
import { LEARN_COPY as C, learnOf, learnSources } from "../lib/learn.js";
import { MEDLINE_COPY as M, medlineOf, medlineBlocks, medlineDateLine, medlineForLearn, medlineUrlOk } from "../lib/medlineplus.js";
import { openExternal } from "../lib/links.js";
import { isNative } from "../lib/native.js";

/* Learn (Task A3): the explainer sheet, the quiet "What does this mean?" link that opens it and You → Learn. App.jsx
   provides open(id) through LearnContext, so a link can sit beside any screen element without threading a prop; with
   no provider (a screen rendered on its own, the dev gallery) the link renders nothing. Opening an explainer sends
   nothing: the text lives in lib/learn.js.
   MedlinePlus (2026-12-21, lib/medlineplus.js): the same sheet shows a built-in NLM health topic summary for an id
   "mp:<topic>", with the credit, the page address, its date and a link she taps to open medlineplus.gov. Opening the
   summary sends nothing; only her tap on that link leaves the app. */
export const LearnContext = createContext(null);

const MP = "mp:";
const topicOf = (id) => (typeof id === "string" && id.startsWith(MP) ? medlineOf(id.slice(MP.length)) : null);
const titleOf = (id) => topicOf(id)?.title || learnOf(id)?.title || null;

/** "What does this mean?" beside a screen element; the hidden suffix tells a screen reader which topic it opens.
    An "mp:<topic>" id opens a MedlinePlus summary (nothing renders when that topic isn't in this build). */
export function LearnLink({ id, label = C.link, className = "" }) {
  const open = useContext(LearnContext);
  const title = titleOf(id);
  if (!open || !title) return null;
  return (
    <button type="button" className={`linkbtn learnlink${className ? " " + className : ""}`} aria-haspopup="dialog" data-learn={id} onClick={() => open(id)}>
      <Icon name="book" size={14} />{label}<span className="sr-only">: {title}</span>
    </button>
  );
}

/** A MedlinePlus summary: NLM's text, the credit with its date, and the page link she taps herself. */
function MedlineBody({ t }) {
  const opens = isNative() ? M.opensNative : M.opensWeb;
  const ok = medlineUrlOk(t.url);
  return (
    <>
      {t.placeholder && <p className="mpnote" role="note"><span className="uchip u-visit">{M.placeholder}</span> {M.placeholderNote}</p>}
      <div className="learnbody mpbody" data-medline={t.id}>
        {medlineBlocks(t).map((b, i) => (b.h ? <h3 key={i} className="mph3">{b.h}</h3>
          : b.ul ? <ul key={i} className="mplist">{b.ul.map((li, j) => <li key={j}>{li.t}{li.sub.length > 0 && <ul className="mplist mpsub">{li.sub.map((x, k) => <li key={k}>{x}</li>)}</ul>}</li>)}</ul>
          : <p key={i}>{b.p}</p>))}
      </div>
      {t.trimmed && <p className="hint mptrim">{M.trimmed}</p>}
      <div className="mpcredit">
        <p className="mpsrc">{M.credit}</p>
        {t.by && <p className="mpmeta mpby">{M.by(t.by)}</p>}
        <p className="mpmeta"><span className="mpurl">{t.url}</span><br />{medlineDateLine(t)}</p>
      </div>
      {ok && (
        <p className="mpout">
          <a className="linkbtn mplink" href={t.url} target="_blank" rel="noopener noreferrer" aria-describedby="mp-leaves" aria-label={`${M.open} (${opens})`}
            onClick={(e) => { e.preventDefault(); openExternal(t.url); }}>{M.open}</a>
        </p>
      )}
      <p className="hint mpleaves" id="mp-leaves">{M.leaves}</p>
      <p className="rfoot">{M.foot}</p>
      <p className="rfoot mpnoendorse">{M.notEndorsed}</p>
    </>
  );
}

export function LearnSheet({ id, onClose }) {
  const open = useContext(LearnContext);
  const t = topicOf(id);
  if (t) {
    return (
      <Sheet id="learn-sheet" title={t.title} closeLabel={`Close ${t.title}`} onClose={onClose} className="learnsheet mpsheet">
        <MedlineBody t={t} />
      </Sheet>
    );
  }
  const e = learnOf(id);
  if (!e) return null;
  const more = open ? medlineForLearn(e.id) : [];
  return (
    <Sheet id="learn-sheet" title={e.title} closeLabel={`Close ${e.title}`} onClose={onClose} className="learnsheet">
      <div className="learnbody" data-learn={e.id}>{e.body.map((s, i) => <p key={i}>{s}</p>)}</div>
      <Details label={C.sources}>
        <ul className="learnsrc">{learnSources(e).map((s) => <li key={s}>{s}</li>)}</ul>
      </Details>
      {more.length > 0 && (
        <p className="learnrow-wrap mpmore">
          {more.map((m) => <button key={m.id} type="button" className="linkbtn learnlink" data-learn={MP + m.id} onClick={() => open(MP + m.id)}><Icon name="book" size={14} />{M.more(m.title)}</button>)}
        </p>
      )}
      <p className="rfoot">{C.foot}</p>
    </Sheet>
  );
}

/** You → Learn: every explainer, the ones for her stage first (lib/learn.js learnFor), then the MedlinePlus topics this
    build carries, also hers first (lib/medlineplus.js medlineFor). */
export function LearnCard({ items, topics = [], onOpen }) {
  return (
    <Card id="you-learn" tint="patterns" icon="book" eyebrow={C.eyebrow} title={C.title} level={2} className="youlearn">
      <p className="hint">{C.lead}</p>
      <ul className="learnlist">
        {items.map((e) => (
          <li key={e.id}><button type="button" className="learnrow" aria-haspopup="dialog" data-learn={e.id} onClick={() => onOpen(e.id)}><span>{e.title}</span><Icon name="arrow-right" size={14} /></button></li>
        ))}
      </ul>
      {topics.length > 0 && (
        <section className="mpsection" aria-labelledby="learn-medline-h">
          <h3 className="mph" id="learn-medline-h">{M.heading}</h3>
          <p className="hint">{M.lead}</p>
          <ul className="learnlist mplistrows">
            {topics.map((t) => (
              <li key={t.id}><button type="button" className="learnrow" aria-haspopup="dialog" data-learn={MP + t.id} onClick={() => onOpen(MP + t.id)}><span>{t.title}{t.placeholder && <span className="sr-only"> ({M.placeholder})</span>}</span><Icon name="arrow-right" size={14} /></button></li>
            ))}
          </ul>
          <p className="rfoot">{M.credit}. {M.notEndorsed}</p>
        </section>
      )}
    </Card>
  );
}
