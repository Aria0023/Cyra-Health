import { Card } from "./ui/index.js";
import { Lab } from "./settingsParts.jsx";
import { CYCLE_REMIND_COPY as C, PERIOD_AHEAD, FERTILE_AHEAD, cleanCycleRemind, isTime } from "../lib/cycleReminders.js";

/* Cycle reminders (lib/cycleReminders.js; spec §3.5o). Two pieces:
   - CycleRemindersBody: the settings (You → Check-ins and reminders, and the Settings sheet). One row per reminder
     she can have (period coming, fertile window, daily pill), each a switch that is off until she turns it on; while
     one is on, its time (and how long before) shows under it. One tick decides whether the lock screen may say what
     the reminder is about; off, it only says "A note from Solia."
   - CycleNotesCard: the same reminders as notes on Home while they are due (the web app's only form of them).
   Nothing here sends anything. */
const Row = ({ id, title, sub, on, onToggle, children }) => (
  <div className="crrow" data-on={on ? "" : undefined}>
    <div className="medrow" style={{ borderTop: "none", padding: "4px 0 6px" }}>
      <div className="medinfo"><b id={`${id}-t`}>{title}</b><span id={`${id}-s`}>{sub}</span></div>
      <button type="button" className={`takebtn ${on ? "on" : ""}`} id={`${id}-b`} aria-pressed={on} aria-labelledby={`${id}-t ${id}-b`} aria-describedby={`${id}-s`} onClick={() => onToggle(!on)}>{on ? "✓ On" : "Turn on"}</button>
    </div>
    {on && <div className="cropts">{children}</div>}
  </div>
);
const TimeField = ({ id, value, onChange }) => (
  <label className="crfield" htmlFor={`${id}-time`}><span>{C.time}</span>
    <input className="inp" id={`${id}-time`} type="time" value={value} onChange={(e) => { if (isTime(e.target.value)) onChange(e.target.value); }} />
  </label>
);
const AheadField = ({ id, value, options, onChange }) => (
  <label className="crfield" htmlFor={`${id}-days`}><span>{C.ahead}</span>
    <select className="inp" id={`${id}-days`} value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {options.map((n) => <option key={n} value={n}>{C.aheadOpt(n)}</option>)}
    </select>
  </label>
);

/** offered: { period, fertile, pill } (cycleRemindOffered); phone: the phone app (it can notify while closed);
    hasPred: predict() gives an estimate today; onChange(next, kindTurnedOn | null). */
export function CycleRemindersBody({ prefs, offered, phone = false, hasPred = true, onChange, hideLab = false }) {
  if (!offered || !(offered.period || offered.fertile || offered.pill)) return null;
  const p = cleanCycleRemind(prefs);
  const set = (kind, patch) => onChange({ ...p, [kind]: { ...p[kind], ...patch } }, patch.on === true ? kind : null);
  const anyOn = (offered.period && p.period.on) || (offered.fertile && p.fertile.on) || (offered.pill && p.pill.on);
  return (
    <div className="cyclerem" id="cycle-reminders">
      <Lab id="set-cyclerem" icon="bell" hide={hideLab} style={{ margin: "12px 0 6px" }}>{C.group}</Lab>
      <p className="hint">{C.intro}</p>
      <div role="group" aria-label={C.group}>
        {offered.period && (
          <Row id="cr-period" title={C.period} sub={C.periodSub} on={p.period.on} onToggle={(on) => set("period", { on })}>
            <AheadField id="cr-period" value={p.period.days} options={PERIOD_AHEAD} onChange={(days) => set("period", { days })} />
            <TimeField id="cr-period" value={p.period.time} onChange={(time) => set("period", { time })} />
          </Row>
        )}
        {offered.fertile && (
          <Row id="cr-fertile" title={C.fertile} sub={C.fertileSub} on={p.fertile.on} onToggle={(on) => set("fertile", { on })}>
            <AheadField id="cr-fertile" value={p.fertile.days} options={FERTILE_AHEAD} onChange={(days) => set("fertile", { days })} />
            <TimeField id="cr-fertile" value={p.fertile.time} onChange={(time) => set("fertile", { time })} />
          </Row>
        )}
        {offered.pill && (
          <Row id="cr-pill" title={C.pill} sub={C.pillSub} on={p.pill.on} onToggle={(on) => set("pill", { on })}>
            <TimeField id="cr-pill" value={p.pill.time} onChange={(time) => set("pill", { time })} />
          </Row>
        )}
      </div>
      {!hasPred && ((offered.period && p.period.on) || (offered.fertile && p.fertile.on)) && <p className="hint" id="cr-nopred">{C.noPred}</p>}
      {phone && anyOn && (
        <div className="crdetail">
          <label className="plancheck"><input type="checkbox" checked={p.detail} aria-describedby="cr-detail-s" onChange={(e) => onChange({ ...p, detail: e.target.checked }, null)} /><span>{C.detail}</span></label>
          <p className="rfoot" id="cr-detail-s">{C.detailSub}</p>
        </div>
      )}
      <p className="rfoot" id="cr-where">{phone ? C.phone : C.web}</p>
    </div>
  );
}

/** Home: the reminders due today, as plain notes (lib/cycleReminders.js homeNotes). Nothing when there are none. */
export function CycleNotesCard({ notes, onCheckin }) {
  if (!Array.isArray(notes) || !notes.length) return null;
  return (
    <Card id="home-reminders" className="crnotes" title={C.notesTitle} icon="bell" tint="you" level={2}>
      <ul className="crlist">
        {notes.map((n) => (
          <li key={n.kind} data-kind={n.kind}>
            <span>{n.text}</span>
            {n.action === "checkin" && onCheckin && <button type="button" className="ghostbtn" onClick={onCheckin}>{C.pillGo}</button>}
          </li>
        ))}
      </ul>
    </Card>
  );
}
