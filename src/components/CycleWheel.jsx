import Icon from "./Icon.jsx";
import Details from "./Details.jsx";
import { WHEEL_COPY as C, dayKind, dayName, dayDate, dayDetail, wheelKey, wheelHit } from "../lib/cycleWheel.js";

/* The cycle wheel on Home (2026-12-21, lib/cycleWheel.js): the hero ring for a cycle with a prediction. One slice per
   cycle day, clockwise from 12 o'clock: period days she logged (solid), her estimated fertile window (a narrower band
   in the accent colour), the days her next period is likely to start (dashed: an estimate), a dot outside each day
   she logged, and a knob on today. The colours are the Calendar's (period = --primary, fertile = --accent); each kind
   also differs by shape, so nothing rests on colour alone, and a legend names them.
   It is one control: role="slider" over the days. Arrow keys (and Page Up/Down, Home, End) or a tap on the ring pick a
   day; the centre and the caption under the wheel then describe that day. The ‹ › buttons (44px) do the same for
   touch, since one slice is too narrow to be a target of its own. The two halves share the selection through Home:
   CycleWheelDial sits in the hero figure, CycleWheelPanel under it. The slices draw in once (CSS, off under reduced motion). */
const S = 176, R = 70, W = 12, DOT_R = 80.5, SEL_R = 85.5;
const pt = (deg, r) => { const a = ((deg - 90) * Math.PI) / 180; return [S / 2 + r * Math.cos(a), S / 2 + r * Math.sin(a)]; };
const arc = (from, to, r) => { const [x1, y1] = pt(from, r), [x2, y2] = pt(to, r); return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`; };

export function CycleWheelDial({ model, sel, onSel, center, sub }) {
  const len = model.len, step = 360 / len, gap = len > 60 ? 0.6 : len > 40 ? 1 : 1.6;
  const cur = model.days[sel - 1] || model.days[model.today - 1];
  const onToday = cur.today;
  const mid = (n) => (n - 0.5) * step;
  const onKey = (e) => { const to = wheelKey(e.key, sel, len); if (to == null) return; e.preventDefault(); onSel(to); };
  const onClick = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const hit = wheelHit(e.clientX - box.left, e.clientY - box.top, box.width, len, (R / S) * box.width, (26 / S) * box.width);
    if (hit != null) onSel(hit);
  };
  const [tx, ty] = pt(mid(model.today), R);
  return (
    <figure className="ring heroring herowheel" style={{ "--ring": "204px" }}>
      <div className="ringwrap cw-dial" role="slider" tabIndex={0} aria-label={C.sliderLabel} aria-orientation="horizontal"
        aria-valuemin={1} aria-valuemax={len} aria-valuenow={cur.n} aria-valuetext={`${dayName(cur)}. ${dayDetail(cur)}`}
        onKeyDown={onKey} onClick={onClick}>
        <svg className="ringsvg cw-svg" viewBox={`0 0 ${S} ${S}`} aria-hidden="true" focusable="false">
          {model.days.map((d) => {
            const k = dayKind(d), a = (d.n - 1) * step + gap / 2, b = d.n * step - gap / 2;
            return (
              <g key={d.n} className="cw-day" style={{ "--i": d.n }}>
                <path className={`cw-seg cw-track${d.future ? " is-future" : ""}`} d={arc(a, b, R)} strokeWidth={W} fill="none" />
                {k !== "plain" && <path className={`cw-seg cw-${k}`} d={arc(a, b, R)} strokeWidth={k === "fertile" ? 6 : W} fill="none" />}
                {d.logged && (() => { const [x, y] = pt(mid(d.n), DOT_R); return <circle className="cw-dot" cx={x} cy={y} r={1.9} />; })()}
              </g>
            );
          })}
          {!onToday && <path className="cw-sel" d={arc(Math.max(0, mid(cur.n) - Math.max(step / 2, 5)), Math.min(360, mid(cur.n) + Math.max(step / 2, 5)), SEL_R)} strokeWidth={3} fill="none" strokeLinecap="round" />}
          <circle className="cw-today" cx={tx} cy={ty} r={7.5} />
        </svg>
        <span className="ringmid" aria-hidden="true">
          <b>{onToday ? center : `Day ${cur.n}`}</b>
          <span>{onToday ? sub : dayDate(cur)}</span>
        </span>
      </div>
    </figure>
  );
}

export function CycleWheelPanel({ model, lines, sel, onSel, onOpenDay = null }) {
  const cur = model.days[sel - 1] || model.days[model.today - 1];
  const onToday = cur.today;
  const has = (k) => model.days.some((d) => dayKind(d) === k);
  return (
    <div className="cw-panel">
      <h2 className="sr-only">{C.name}</h2>
      <div className="cw-ctl">
        <button type="button" className="cw-step" aria-label={C.prev} disabled={cur.n <= 1} onClick={() => onSel(cur.n - 1)}><Icon name="chevron" size={18} className="cw-prev" /></button>
        <p className="cw-cap" role="status">
          <b>{onToday ? model.next : `Day ${cur.n} · ${dayDate(cur)}`}</b>
          <span>{dayDetail(cur)}</span>
        </p>
        <button type="button" className="cw-step" aria-label={C.next} disabled={cur.n >= model.len} onClick={() => onSel(cur.n + 1)}><Icon name="chevron" size={18} className="cw-next" /></button>
      </div>
      {(!onToday || onOpenDay) && (
        <p className="cw-acts">
          {!onToday && <button type="button" className="linkbtn" onClick={() => onSel(model.today)}>{C.backToday}</button>}
          {onOpenDay && !onToday && <button type="button" className="linkbtn" onClick={() => onOpenDay(cur.iso)}>{C.openDay}</button>}
        </p>
      )}
      <ul className="cw-legend">
        {has("period") && <li><i className="cw-key cw-key-period" aria-hidden="true" />{C.legendPeriod}</li>}
        {has("fertile") && <li><i className="cw-key cw-key-fertile" aria-hidden="true" />{C.legendFertile}</li>}
        {has("predicted") && <li><i className="cw-key cw-key-predicted" aria-hidden="true" />{C.legendPredicted}</li>}
        <li><i className="cw-key cw-key-today" aria-hidden="true" />{C.legendToday}</li>
        {model.days.some((d) => d.logged) && <li><i className="cw-key cw-key-dot" aria-hidden="true" />{C.legendLogged}</li>}
      </ul>
      <Details label={C.asText}><ul className="cw-lines">{lines.map((l) => <li key={l}>{l}</li>)}</ul></Details>
    </div>
  );
}
