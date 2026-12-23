import { useId } from "react";
import Icon from "./Icon.jsx";
import Details from "./Details.jsx";
import { WHEEL_COPY as C, PHASES, phaseOf, dayKind, dayName, dayDate, dayDetail, wheelKey, wheelHit } from "../lib/cycleWheel.js";

/* The cycle wheel on Home (2026-12-21; the phase ribbon 2026-12-22, lib/cycleWheel.js): the hero ring for a cycle with a
   prediction. One continuous ribbon, clockwise from 12 o'clock, whose colour shifts through the estimated phases. It is
   solid, with a soft glow, up to today and faint for the days ahead; the days her next period is likely to start are
   dashed (an estimate). Outside it: a solid line over the period days she logged, a dotted line over her estimated
   fertile window, the phase names and a Today tag; on it a diamond on the estimated ovulation day and a knob on today;
   just outside it a dot for each day she logged; inside it a few day numbers round the raised centre. Period and fertile keep the Calendar's colours
   (--primary, --accent) and each kind has its own shape, so nothing rests on colour alone; a legend names them.
   Everything written on the ring is decoration for sighted users (the svg is aria-hidden): the slider's value text, the
   caption, the fact chips and "The same as text" say all of it in words.
   It is one control: role="slider" over the days. Arrow keys (and Page Up/Down, Home, End) or a tap on the ring pick a
   day; the centre and the caption under the wheel then describe that day. The ‹ › buttons (44px) do the same for
   touch, since one slice is too narrow to be a target of its own. The two halves share the selection through Home:
   CycleWheelDial sits in the hero figure, CycleWheelPanel under it. The ribbon draws in once, a slow shimmer runs along
   the lived part and today's halo breathes (CSS only; all off under reduced motion). */
const S = 300, R = 96, W = 16, DISC_R = 84, DOT_R = 107.6, NUM_R = 76, MARK_R = 112.6, LAB_R = 120, TAG_R = 133.5, CAP = 7.2;
const pt = (deg, r) => { const a = ((deg - 90) * Math.PI) / 180; return [S / 2 + r * Math.cos(a), S / 2 + r * Math.sin(a)]; };
const f2 = (v) => v.toFixed(2);
const arc = (from, to, r) => { const [x1, y1] = pt(from, r), [x2, y2] = pt(to, r); return `M${f2(x1)} ${f2(y1)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${f2(x2)} ${f2(y2)}`; };
/* The same arc drawn the other way round (anticlockwise), so text set on it reads upright on the lower half. */
const arcBack = (from, to, r) => { const [x1, y1] = pt(to, r), [x2, y2] = pt(from, r); return `M${f2(x1)} ${f2(y1)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 0 ${f2(x2)} ${f2(y2)}`; };
const lower = (deg) => deg > 100 && deg < 260;
/* Text on a curve: upright all the way round. `mid` is where it is centred, `half` half the arc it may use (degrees). */
const curve = (mid, half, r) => (lower(mid) ? arcBack(mid - half, mid + half, r + CAP) : arc(mid - half, mid + half, r));
const runsOf = (nums) => { const out = []; for (const x of nums) { const last = out[out.length - 1]; if (last && x === last[1] + 1) last[1] = x; else out.push([x, x]); } return out; };
const PHASE_VAR = { menstrual: "--cw-men", follicular: "--cw-fol", fertile: "--cw-fer", luteal: "--cw-lut" };

/* The ribbon's colour at position x (in days from the start, 0…len): the phase colours (styles.js --cw-*, hero colours
   made from the style's own --primary and --accent; never a data-viz ramp) blended from one phase's middle to the next,
   and back to the period colour where the next period is likely to start. */
function ribbonStops(model) {
  const pred0 = model.predicted ? model.predicted[0] - 1 : model.len;
  const raw = [];
  for (const p of model.phases) {
    const to = p.id === "luteal" ? Math.max(p.from, Math.min(p.to, pred0)) : p.to;
    if (p.id === "menstrual") { raw.push([0, PHASE_VAR.menstrual], [Math.max(0.5, p.to - 0.5), PHASE_VAR.menstrual]); continue; }
    raw.push([(p.from - 1 + to) / 2, PHASE_VAR[p.id]]);
  }
  if (model.predicted) raw.push([pred0 + 0.5, PHASE_VAR.menstrual], [model.len, PHASE_VAR.menstrual]);
  const out = [];
  for (const s of raw) if (!out.length || s[0] > out[out.length - 1][0] + 0.01) out.push(s);
  return out;
}
function ribbonColor(stops, x) {
  if (x <= stops[0][0]) return `var(${stops[0][1]})`;
  for (let i = 1; i < stops.length; i++) {
    if (x <= stops[i][0]) {
      const [a, ca] = stops[i - 1], [b, cb] = stops[i];
      if (ca === cb) return `var(${ca})`;
      return `color-mix(in srgb, var(${cb}) ${Math.round(((x - a) / (b - a)) * 100)}%, var(${ca}))`;
    }
  }
  return `var(${stops[stops.length - 1][1]})`;
}

export function CycleWheelDial({ model, sel, onSel, center, sub }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const len = model.len, step = 360 / len;
  const cur = model.days[sel - 1] || model.days[model.today - 1];
  const onToday = cur.today;
  const mid = (n) => (n - 0.5) * step;
  const onKey = (e) => { const to = wheelKey(e.key, sel, len); if (to == null) return; e.preventDefault(); onSel(to); };
  const onClick = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const hit = wheelHit(e.clientX - box.left, e.clientY - box.top, box.width, len, (R / S) * box.width, (30 / S) * box.width);
    if (hit != null) onSel(hit);
  };
  const stops = ribbonStops(model);
  const sub3 = len <= 45 ? 3 : len <= 70 ? 2 : 1;
  const dayArcs = (d, r = R) => Array.from({ length: sub3 }, (_, j) => {
    const a = (d.n - 1 + j / sub3) * step, b = Math.min(360, (d.n - 1 + (j + 1) / sub3) * step + 0.35);
    return <path key={j} className="cw-seg" d={arc(a, Math.min(b, 359.99), r)} strokeWidth={W} fill="none" style={{ stroke: ribbonColor(stops, d.n - 1 + (j + 0.5) / sub3) }} />;
  });
  const past = model.days.filter((d) => !d.future && (dayKind(d) !== "predicted"));
  const ahead = model.days.filter((d) => d.future && dayKind(d) !== "predicted");
  const pred = model.days.filter((d) => dayKind(d) === "predicted");
  const todayDeg = mid(model.today);
  const [tx, ty] = pt(todayDeg, R);
  /* Phase names round the outside. A name is written only where its arc is long enough (else its short form, else nothing). */
  const labels = model.phases.map((p) => {
    const deg = (p.to - p.from + 1) * step, room = (deg * Math.PI * LAB_R) / 180 - 6;
    const fits = (t) => t && t.length * 6.9 <= room;
    const text = fits(PHASES[p.id].tag) ? PHASES[p.id].tag : fits(PHASES[p.id].short) ? PHASES[p.id].short : "";
    return text ? { id: p.id, text, mid: ((p.from - 1 + p.to) / 2) * step, half: Math.min(deg / 2, 88) } : null;
  }).filter(Boolean);
  const curPhase = PHASES[phaseOf(model, cur.n)].name;
  return (
    <figure className="ring heroring herowheel" style={{ "--ring": "300px" }}>
      <div className="ringwrap cw-dial" role="slider" tabIndex={0} aria-label={C.sliderLabel} aria-orientation="horizontal"
        aria-valuemin={1} aria-valuemax={len} aria-valuenow={cur.n} aria-valuetext={`${dayName(cur)}. ${dayDetail(cur)}`}
        onKeyDown={onKey} onClick={onClick}>
        <svg className="ringsvg cw-svg" viewBox={`0 0 ${S} ${S}`} aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id={`${uid}g`} cx="0.36" cy="0.3" r="0.8"><stop offset="0" className="cw-glass-a" /><stop offset="1" className="cw-glass-b" /></radialGradient>
            <filter id={`${uid}s`} x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="7" stdDeviation="8" className="cw-shadow" /></filter>
            <filter id={`${uid}b`} x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="4.5" /></filter>
            {labels.map((l) => <path key={l.id} id={`${uid}p-${l.id}`} d={curve(l.mid, l.half, LAB_R)} />)}
            <path id={`${uid}t`} d={curve(todayDeg, 30, TAG_R)} />
          </defs>
          <circle className="cw-groove" cx={S / 2} cy={S / 2} r={R} strokeWidth={W + 6} fill="none" />
          <circle className="cw-glass" cx={S / 2} cy={S / 2} r={DISC_R} fill={`url(#${uid}g)`} filter={`url(#${uid}s)`} />
          {/* The glow: a blurred copy of the part of the ribbon she has lived, under the ribbon itself. */}
          <g className="cw-glow" filter={`url(#${uid}b)`}>{past.map((d) => <g key={d.n}>{dayArcs(d)}</g>)}</g>
          <g className="cw-ahead">{ahead.map((d) => <g key={d.n} className="cw-day" style={{ "--i": d.n }}>{dayArcs(d)}</g>)}</g>
          <g className="cw-lived">{past.map((d) => <g key={d.n} className="cw-day" style={{ "--i": d.n }}>{dayArcs(d)}</g>)}</g>
          {pred.map((d) => (
            <g key={d.n} className="cw-day" style={{ "--i": d.n }}>
              <path className="cw-seg cw-predtrack" d={arc((d.n - 1) * step, Math.min(359.99, d.n * step), R)} strokeWidth={W} fill="none" />
              <path className="cw-seg cw-predicted" d={arc((d.n - 1) * step, Math.min(359.99, d.n * step), R)} strokeWidth={W} fill="none" />
            </g>
          ))}
          {model.today > 1 && <path className="cw-shimmer" d={arc(0, Math.min(359.99, todayDeg), R)} pathLength="100" strokeWidth={W - 5} fill="none" strokeLinecap="round" />}
          {/* The Calendar's meanings, each with its own shape outside the ribbon: logged period days (a solid line) and
              the estimated fertile window (a dotted line). */}
          {runsOf(model.periodDays).map(([a, b]) => <path key={a} className="cw-mark-period" d={arc((a - 1) * step + 1.2, Math.max((a - 1) * step + 1.3, b * step - 1.2), MARK_R)} strokeWidth={3.6} fill="none" strokeLinecap="round" />)}
          {model.fertile && <path className="cw-mark-fertile" d={arc((model.fertile[0] - 1) * step + 1, model.fertile[1] * step - 1, MARK_R)} strokeWidth={3} fill="none" strokeLinecap="round" />}
          {model.days.map((d) => d.logged && (() => { const [x, y] = pt(mid(d.n), DOT_R); return <circle key={d.n} className="cw-dot" cx={f2(x)} cy={f2(y)} r={1.6} />; })())}
          {model.ticks.map((k) => { const [x, y] = pt(mid(k), NUM_R); return <text key={k} className="cw-num" x={f2(x)} y={f2(y + 3)} textAnchor="middle">{k}</text>; })}
          {model.ovu && (() => { const [x, y] = pt(mid(model.ovu), R); return <rect className="cw-ovu" x={f2(x - 4.6)} y={f2(y - 4.6)} width={9.2} height={9.2} transform={`rotate(45 ${f2(x)} ${f2(y)})`} />; })()}
          {labels.map((l) => <text key={l.id} className={`cw-lab cw-lab-${l.id}`}><textPath href={`#${uid}p-${l.id}`} startOffset="50%" textAnchor="middle">{l.text}</textPath></text>)}
          <text className="cw-tag"><textPath href={`#${uid}t`} startOffset="50%" textAnchor="middle">{C.todayTag}</textPath></text>
          {!onToday && (() => { const h = Math.max(step / 2, 4.5), a = Math.max(0, mid(cur.n) - h), b = Math.min(359.99, mid(cur.n) + h); return <g className="cw-sel"><path d={arc(a, b, R - W / 2 - 2.2)} strokeWidth={2.6} fill="none" strokeLinecap="round" /><path d={arc(a, b, R + W / 2 + 2.2)} strokeWidth={2.6} fill="none" strokeLinecap="round" /></g>; })()}
          <circle className="cw-halo" cx={f2(tx)} cy={f2(ty)} r={15} />
          <circle className="cw-today" cx={f2(tx)} cy={f2(ty)} r={8} />
        </svg>
        <span className="ringmid cw-mid" aria-hidden="true">
          <span className="cw-eyebrow">{onToday ? sub : curPhase}</span>
          <b>{onToday ? center : `Day ${cur.n}`}</b>
          <span className="cw-of">{onToday ? (model.center ? C.ofAbout(model.center) : "") : dayDate(cur)}</span>
          {onToday && model.nextShort && <span className="cw-count">{model.nextShort}</span>}
        </span>
      </div>
    </figure>
  );
}

/* The wheel before any period start is known (2026-12-23): the same groove and raised centre with a faint, evenly
   blended ribbon in the style's phase colours, so the first day already looks like the ring she will get. It is a
   placeholder and says nothing about her: no today knob, day numbers, phase names, marks or countdown, and the four
   colours sit in equal quarters (no cycle length is implied). The svg is decoration (aria-hidden); the words in the
   middle carry the meaning and are the image's name. Not a control: the row under it is the way in. A slow shimmer
   runs round it (CSS only, off under reduced motion). */
const GHOST_N = 72, GHOST_STOPS = [[0, PHASE_VAR.menstrual], [GHOST_N / 4, PHASE_VAR.follicular], [GHOST_N / 2, PHASE_VAR.fertile], [(3 * GHOST_N) / 4, PHASE_VAR.luteal], [GHOST_N, PHASE_VAR.menstrual]];
export function CycleWheelGhost({ eyebrow, title, sub }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const step = 360 / GHOST_N;
  return (
    <figure className="ring heroring herowheel cw-ghost" style={{ "--ring": "240px" }}>
      <div className="ringwrap" role="img" aria-label={`${eyebrow}. ${title}${sub ? `, ${sub}` : ""}`}>
        <svg className="ringsvg cw-svg" viewBox="30 30 240 240" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id={`${uid}g`} cx="0.36" cy="0.3" r="0.8"><stop offset="0" className="cw-glass-a" /><stop offset="1" className="cw-glass-b" /></radialGradient>
            <filter id={`${uid}s`} x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="7" stdDeviation="8" className="cw-shadow" /></filter>
          </defs>
          <circle className="cw-groove" cx={S / 2} cy={S / 2} r={R} strokeWidth={W + 6} fill="none" />
          <circle className="cw-glass" cx={S / 2} cy={S / 2} r={DISC_R} fill={`url(#${uid}g)`} filter={`url(#${uid}s)`} />
          <g className="cw-ghost-ribbon">
            {Array.from({ length: GHOST_N }, (_, i) => <path key={i} className="cw-seg" d={arc(i * step, Math.min(359.99, (i + 1) * step + 0.35), R)} strokeWidth={W} fill="none" style={{ stroke: ribbonColor(GHOST_STOPS, i + 0.5) }} />)}
          </g>
          <path className="cw-shimmer cw-ghost-shimmer" d={arc(0, 359.99, R)} pathLength="100" strokeWidth={W - 5} fill="none" strokeLinecap="round" />
        </svg>
        <span className="ringmid cw-mid" aria-hidden="true">
          <span className="cw-eyebrow">{eyebrow}</span>
          <b>{title}</b>
          {sub && <span className="cw-of">{sub}</span>}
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
      <ul className="cw-facts">
        {model.facts.map((f) => <li key={f.k} className={`cw-fact cw-fact-${f.k}`}><span>{f.label}</span> <b>{f.value}</b></li>)}
      </ul>
      <ul className="cw-legend">
        {model.periodDays.length > 0 && <li><i className="cw-key cw-key-period" aria-hidden="true" />{C.legendPeriod}</li>}
        {model.fertile && <li><i className="cw-key cw-key-fertile" aria-hidden="true" />{C.legendFertile}</li>}
        {has("predicted") && <li><i className="cw-key cw-key-predicted" aria-hidden="true" />{C.legendPredicted}</li>}
        {model.ovu && <li><i className="cw-key cw-key-ovu" aria-hidden="true" />{C.legendOvu}</li>}
        <li><i className="cw-key cw-key-today" aria-hidden="true" />{C.legendToday}</li>
        {model.days.some((d) => d.logged) && <li><i className="cw-key cw-key-dot" aria-hidden="true" />{C.legendLogged}</li>}
        <li><i className="cw-key cw-key-ribbon" aria-hidden="true" />{C.legendRibbon}</li>
      </ul>
      <Details label={C.asText}><ul className="cw-lines">{lines.map((l) => <li key={l}>{l}</li>)}</ul></Details>
    </div>
  );
}
