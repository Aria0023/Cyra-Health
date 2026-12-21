import { useState } from "react";
import { Card, Chip, EmptyNote } from "../ui/index.js";
import Advice from "../Advice.jsx";
import Details from "../Details.jsx";
import { AFFECT_COPY as C, ASSOC_LINE, NOT_YET, HOW_LINES, guardLine } from "../../lib/affecting.js";

/* Patterns → "What's affecting me" (Pro, plan.js `insightsPlus`; docs/plans/pro-insights.md). Sits under "What you're
   learning"; the five tabs are unchanged.
   - Without Pro: one calm card, the title, one line on what Pro adds, the Pro chip and "See what Pro adds" (the same Pro
     sheet as everywhere). None of her data is read or hinted at (App.jsx doesn't even build the model), nothing opens
     on its own.
   - With Pro: the association line, the top items (lib/affecting.js affectingModel, ranked), each with its topic, the
     count sentence as its heading, the count lines, a row of per-cycle marks for cycle-timed items (data-viz soft ramp,
     decorative: the sentence and "Seen before …" line say the same in words), a safety line where a pattern touches a red
     flag, then "Show all (N)" and "How these are found". Thin data: "Not enough information yet." and what it needs.
   model: affectingModel(...) or null (no Pro). title: the dev gallery names each of its copies apart (one landmark name each). */
export default function AffectingCard({ pro = false, model = null, onPro = () => {}, id = "affecting", title = C.title }) {
  const [all, setAll] = useState(false);
  if (!pro) {
    return (
      <Card id={id} className="affcard aff-locked" tint="patterns" icon="chart" level={2} eyebrow={C.eyebrow} title={title} badge={<Chip variant="pro" />} data-state="pro">
        <p className="hint affline">{C.locked}</p>
        <button type="button" className="ghostbtn affsee" aria-haspopup="dialog" onClick={onPro}>{C.seePro}</button>
      </Card>
    );
  }
  if (!model) return null;
  const list = all ? model.items : model.shown;
  return (
    <Card id={id} className="affcard" tint="patterns" icon="chart" level={2} eyebrow={C.eyebrow} title={title} badge={<Chip variant="pro" />} data-state="on">
      <p className="afflead">{ASSOC_LINE}</p>
      {model.items.length ? (
        <ol className="afflist">
          {list.map((x) => (
            <li key={x.key} className={`affitem k-${x.kind}`} data-key={x.key}>
              <p className="eyebrow afftopic">{x.topic}</p>
              <h3 className="affsent">{x.sentence}</h3>
              {x.dots && (
                <ol className="affdots" aria-hidden="true">
                  {x.dots.map((d, i) => <li key={i} className={d.seen ? "on" : ""}><i /><span>{d.label}</span></li>)}
                </ol>
              )}
              <ul className="afflines">{x.lines.map((l) => <li key={l}>{l}</li>)}</ul>
              {x.safety && <Advice urgency={x.safety.urgency} alone>{x.safety.text}</Advice>}
            </li>
          ))}
        </ol>
      ) : (
        <EmptyNote>{NOT_YET} {model.needs}</EmptyNote>
      )}
      {model.items.length > model.shown.length && (
        <button type="button" className="ghostbtn affall" aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? C.showFewer : C.showAll(model.items.length)}</button>
      )}
      <p className="notadvice">{C.framing}</p>
      <Details label={C.how}>
        <ul className="affhow">{HOW_LINES.map((l) => <li key={l}>{l}</li>)}</ul>
        <p className="plain">{model.tested ? guardLine(model.tested) : C.checkedNone}</p>
      </Details>
    </Card>
  );
}
