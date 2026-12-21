import { useState } from "react";
import Advice from "./Advice.jsx";
import Icon from "./Icon.jsx";
import { SEX, PILL, UNWELL, PREG_TEST, TAG_MAX, MORE_COPY, cleanMore, cleanTag, toggleUnwell, toggleTag, moreTouched } from "../lib/dayMore.js";

/* Today → "More about today" (owner request 2026-12-21; lib/dayMore.js): the daily pill check (only while her
   profile says Pill, or the day already holds an answer), sex and protection, feeling unwell and her own tags.
   A collapsible panel after Body signals, in the cycle and perimenopause check-in (the pregnancy log is its own
   form). All optional; tapping a choice again clears it. Form state only (App.jsx `more`); the save writes the
   fields on the day entry (moreEntryFields) and never hands them to contribute(). No motion, no network, never
   auto-focused. The panel starts open when the day already holds one of these, so a saved answer is seen without a tap. */
export default function DayMore({ more, setMore, showPill = false, suggested = [], ping = () => {} }) {
  const g = cleanMore(more);
  const [open, setOpen] = useState(null); // null: follow the day (open when it holds a value); a tap decides after that
  const [draftTag, setDraftTag] = useState("");
  const shown = open == null ? moreTouched(g) : open;
  const set = (patch) => setMore((m) => ({ ...cleanMore(m), ...patch }));
  const one = (key, v) => set({ [key]: g[key] === v ? null : v });
  const tick = (tag) => { const r = toggleTag(g.tags, tag); if (r.full) ping(MORE_COPY.tagFull); else set({ tags: r.tags }); return !r.full; };
  const addTag = () => { const t = cleanTag(draftTag); if (!t) return; if (g.tags.some((x) => x.toLowerCase() === t.toLowerCase())) { setDraftTag(""); return; } if (tick(t)) setDraftTag(""); };
  // Her earlier tags, plus today's (a tag typed today shows as a chip at once).
  const chips = [...g.tags, ...suggested.filter((s) => !g.tags.some((x) => x.toLowerCase() === s.toLowerCase()))];
  return (
    <>
      <button type="button" className="disclosure" aria-expanded={shown} aria-controls="daymore" onClick={() => setOpen(!shown)}>
        <span>{MORE_COPY.disclosure}<span className="dsub"> · {showPill ? MORE_COPY.disclosureSubPill : MORE_COPY.disclosureSub}</span></span><Icon name="chevron" className="chev" />
      </button>
      {shown && (
        <div className="bodypanel daymore" id="daymore">
          <p className="hint">{MORE_COPY.sub}</p>
          {showPill && (
            <div role="group" aria-labelledby="more-pill-lab">
              <p className="section-lab" id="more-pill-lab">{MORE_COPY.pillLab}</p>
              <div className="wrapchips">
                {PILL.map(([v, l]) => <button key={v} type="button" aria-pressed={g.pill === v} className={`minichip ${g.pill === v ? "on" : ""}`} onClick={() => one("pill", v)}>{l}</button>)}
              </div>
              {g.pill === "missed" && <Advice urgency="self" alone>{MORE_COPY.pillMissed}</Advice>}
            </div>
          )}
          <div role="group" aria-labelledby="more-sex-lab">
            <p className="section-lab" id="more-sex-lab">{MORE_COPY.sexLab}</p>
            <div className="wrapchips">
              {SEX.map(([v, l]) => <button key={v} type="button" aria-pressed={g.sex === v} className={`minichip ${g.sex === v ? "on" : ""}`} onClick={() => one("sex", v)}>{l}</button>)}
            </div>
            <p className="rfoot">{MORE_COPY.sexNote}</p>
          </div>
          <div role="group" aria-labelledby="more-unwell-lab">
            <p className="section-lab" id="more-unwell-lab">{MORE_COPY.unwellLab}</p>
            <div className="wrapchips">
              {UNWELL.map(([v, l]) => <button key={v} type="button" aria-pressed={g.unwell.includes(v)} className={`minichip ${g.unwell.includes(v) ? "on" : ""}`} onClick={() => set({ unwell: toggleUnwell(g.unwell, v) })}>{l}</button>)}
            </div>
            <p className="rfoot">{MORE_COPY.unwellNote}</p>
          </div>
          <div role="group" aria-labelledby="more-tags-lab">
            <p className="section-lab" id="more-tags-lab">{MORE_COPY.tagsLab}</p>
            {chips.length > 0 && (
              <div className="wrapchips">
                {chips.map((tg) => { const on = g.tags.some((x) => x.toLowerCase() === tg.toLowerCase()); return <button key={tg.toLowerCase()} type="button" aria-pressed={on} className={`minichip ${on ? "on" : ""}`} onClick={() => tick(tg)}>{tg}</button>; })}
              </div>
            )}
            <div className="tagrow">
              <input id="more-tag" className="inp" type="text" maxLength={TAG_MAX} autoComplete="off" enterKeyHint="done" aria-label="New tag" aria-describedby="more-tag-help" placeholder={MORE_COPY.tagPlaceholder} value={draftTag}
                onChange={(e) => setDraftTag(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }} />
              <button type="button" className="sbtn" onClick={addTag} disabled={!cleanTag(draftTag)}>{MORE_COPY.tagAdd}</button>
            </div>
            <p className="rfoot inphelp" id="more-tag-help">{MORE_COPY.tagsHelp}</p>
          </div>
          <p className="rfoot">{MORE_COPY.privacy}</p>
        </div>
      )}
    </>
  );
}

/* The pregnancy test row inside "Fertility signs" (components/FertilitySigns.jsx `extra` slot): one joined .seg, as
   the ovulation test above it. A result shows one calm line; nothing changes her stage. */
export function PregTestRow({ more, setMore }) {
  const g = cleanMore(more);
  return (
    <div role="group" aria-labelledby="more-ptest-lab" className="ptestrow">
      <p className="qlab" id="more-ptest-lab">{MORE_COPY.ptestLab}</p>
      <div className="mcrow seg fertseg">
        {PREG_TEST.map(([v, l]) => {
          const on = v === "none" ? !g.ptest : g.ptest === v;
          return <button key={v} type="button" aria-pressed={on} className={`mc ${on ? "on" : ""}`} onClick={() => setMore((m) => ({ ...cleanMore(m), ptest: v === "none" || cleanMore(m).ptest === v ? null : v }))}>{l}</button>;
        })}
      </div>
      {g.ptest === "pos" && <Advice urgency="visit" alone>{MORE_COPY.ptestPos}</Advice>}
      {g.ptest === "neg" && <p className="rfoot">{MORE_COPY.ptestNeg}</p>}
    </div>
  );
}
