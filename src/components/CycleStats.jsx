import Details from "./Details.jsx";
import { Card } from "./ui/index.js";
import { STATS_COPY as C, basisWords, flowWords } from "../lib/cycleStats.js";

/* Body → Cycles: "Cycle statistics" (spec §6.2b). Three figures over the cycles the prediction uses (typical cycle,
   variation, typical period) and the usual flow on each day of her period. Free in the cycle and perimenopause stages;
   never in pregnancy or menopause (the Cycles page is not shown there). Worked out on render from lib/cycleStats.js;
   nothing is stored. The bars take the data-viz soft ramp (--soft-1..4), never the palette, and every bar carries its
   day and flow as text, so colour and height are never the only way to read it. */
const STEP = [null, "s1", "s1", "s2", "s3", "s4"]; // Spotting and Light share the lightest step; height tells them apart

function Stat({ label, value, unit, sub }) {
  return (
    <div className="cstat">
      <dt>{label}</dt>
      <dd><span className="cstat-n">{value}</span> <span className="cstat-u">{unit}</span>{sub && <span className="cstat-sub">{sub}</span>}</dd>
    </div>
  );
}

export default function CycleStats({ stats }) {
  if (!stats) return null;
  const { n, typical, spread, period, flow, excluded } = stats;
  return (
    <Card className="cstatscard" tint="body" icon="patterns" eyebrow={C.eyebrow} title={C.title} level={2}>
      {n === 0 ? <p className="plain">{C.none}</p> : (
        <>
          <dl className="cstats">
            <Stat label={C.typical} value={typical} unit={C.days(typical)} />
            {spread != null && <Stat label={C.spread} value={spread} unit={C.days(spread)} sub={C.spreadSub} />}
            {period.days != null && <Stat label={C.period} value={period.days} unit={C.days(period.days)} sub={C.periodSub} />}
          </dl>
          <p className="srcline">{basisWords(n)}{n === 1 ? ` ${C.one}` : ""}{period.days == null ? ` ${C.noPeriod}` : ""}</p>
          {excluded > 0 && <p className="srcline">{C.leftOut(excluded)}</p>}
        </>
      )}
      {n > 0 && (
        <section className="cflow" aria-labelledby="cflow-h">
          <h3 id="cflow-h" className="cflow-h">{C.flowTitle}</h3>
          {flow.rows.length === 0 ? <p className="plain">{C.flowNone}</p> : (
            <>
              <p className="srcline">{C.flowSub(flow.periods)}</p>
              <ol className="cflowbars" aria-label={`${C.flowTitle}. ${flowWords(flow).join(" ")}`}>
                {flow.rows.map((r) => (
                  <li key={r.day} title={`Day ${r.day}: usually ${r.label.toLowerCase()} (${r.n} of ${r.of})`}>
                    <span className="cflowbar" aria-hidden="true"><i className={STEP[r.level]} style={{ height: `${r.level * 20}%` }} /></span>
                    <span className="cflow-lab">{r.label}</span>
                    <span className="cflow-day">Day {r.day}</span>
                  </li>
                ))}
              </ol>
              <Details label={C.flowText}>
                <ul className="pnums">{flowWords(flow).map((l) => <li key={l}>{l}</li>)}</ul>
              </Details>
            </>
          )}
        </section>
      )}
      <Details label={C.how}>
        {C.howBody.map((l) => <p key={l} className="plain">{l}</p>)}
      </Details>
    </Card>
  );
}
