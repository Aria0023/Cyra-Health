import { useState } from "react";
import Details from "./Details.jsx";
import { Card } from "./ui/index.js";
import { famVar } from "../lib/constants.js";
import { fmt, daysBetween } from "../lib/engine.js";
import { STATS_COPY as C, trendWords, trendValue } from "../lib/cycleStats.js";

/* Patterns → "Your trends" (spec §6.2b): one small line chart at a time for a topic the record already holds (sleep
   hours, the Pain scale, basal temperature with fertility signs on, and a connected wearable's resting heart rate and
   night temperature). Free. One series, one axis, its own scale; the line takes that topic's data-viz family colour
   (--fam-*), never the palette. The chart is an image with the summary as its name, each point names its day and
   value, and "The numbers behind this chart" lists every value as text. Weight is never charted (spec §3.5b).
   Nothing here is stored or sent. */
const FAM = { sleep: "sleep", pain: "pain", bbt: "heat", temp: "heat", rhr: "body" };
const W = 324, H = 132, L = 8, R = 8, T = 14, B = 24;

function TrendChart({ t }) {
  const span = Math.max(1, daysBetween(t.from, t.to));
  const lo = t.min, hi = t.max, flat = hi === lo;
  const x = (iso) => L + ((W - L - R) * daysBetween(t.from, iso)) / span;
  const y = (v) => (flat ? (T + H - B) / 2 : T + (H - B - T) * (1 - (v - lo) / (hi - lo)));
  const color = famVar(FAM[t.id]);
  const pts = t.points.map((p) => [x(p.iso), y(p.v), p]);
  return (
    <svg className="trendsvg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={trendWords(t)}>
      <line x1={L} x2={W - R} y1={T} y2={T} className="trend-grid" />
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} className="trend-grid" />
      <text x={L} y={T - 4} className="trend-ax">{flat ? "" : trendValue(t, hi)}</text>
      <text x={L} y={H - B + 12} className="trend-ax">{trendValue(t, lo)}</text>
      <text x={W - R} y={H - 2} textAnchor="end" className="trend-ax">{fmt(t.to)}</text>
      <text x={W / 2} y={H - 2} textAnchor="middle" className="trend-ax">{fmt(t.first.iso)} – {fmt(t.last.iso)}</text>
      <path d={pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ")} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {pts.map(([px, py, p]) => (
        <circle key={p.iso} cx={px} cy={py} r={4} fill={color} stroke="var(--card)" strokeWidth={2}><title>{`${fmt(p.iso)}: ${trendValue(t, p.v)}`}</title></circle>
      ))}
    </svg>
  );
}

export default function Trends({ topics = [] }) {
  const [pick, setPick] = useState(null);
  if (!topics.length) return null;
  const t = topics.find((x) => x.id === pick) || topics.find((x) => x.ready) || topics[0];
  return (
    <Card className="trendscard" tint="patterns" icon="patterns" level={2} eyebrow={C.trendsEyebrow} title={C.trendsTitle}>
      <p className="srcline">{C.trendsSub}</p>
      {topics.length > 1 && (
        <div className="seg scroll trendseg" role="group" aria-label={C.trendsPick}>
          {topics.map((x) => <button key={x.id} type="button" className={`mc${x.id === t.id ? " on" : ""}`} aria-pressed={x.id === t.id} onClick={() => setPick(x.id)}>{x.label}</button>)}
        </div>
      )}
      <h3 className="trend-h">{t.label} <span className="trend-unit">{t.unit}</span></h3>
      {t.ready ? (
        <>
          <TrendChart t={t} />
          <p className="plain trend-sum">{trendWords(t)}</p>
          {(t.id === "rhr" || t.id === "temp") && <p className="srcline">{C.wearNote}</p>}
          <Details label={C.trendsNumbers}>
            <ul className="pnums">{t.points.map((p) => <li key={p.iso}>{fmt(p.iso)}: {trendValue(t, p.v)}</li>)}</ul>
          </Details>
        </>
      ) : <p className="plain">{C.trendsSoon(t)}</p>}
    </Card>
  );
}
