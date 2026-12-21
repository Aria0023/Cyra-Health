import { useState } from "react";
import { PLAN_COPY as C, dayLabel, timeLabel } from "../lib/schedule.js";

/* What she can do with one thing she plans around (lib/schedule.js): the same controls on a care-roadmap item
   (MilestonesScreen) and on an appointment (HomeScreen), so both behave alike.
   status: "done" | "skip" | "sched" | null. entry: her entry ({ date, time }) or null.
   Callbacks left out hide their control: onDone(date), onSchedule(date, time), onSkip(), onClear(), onCalendar(named).
   words: { done, skip, back } button labels (the appointment list words them as "It happened" / "It didn't happen"). */
export default function PlanActions({ idp, status = null, entry = null, todayIso, onDone, onSchedule, onSkip, onClear, onCalendar, calLabel = C.calendar, words = {} }) {
  const [form, setForm] = useState(null); // null | "done" | "sched"
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [named, setNamed] = useState(false);
  const open = (kind) => {
    if (form === kind) { setForm(null); return; }
    setForm(kind);
    setDate(kind === "done" ? (entry?.date && entry.date <= todayIso ? entry.date : todayIso) : (entry?.date && entry.date >= todayIso ? entry.date : ""));
    setTime(kind === "sched" ? entry?.time || "" : "");
  };
  const save = () => {
    if (!date) return;
    if (form === "done") onDone(date); else onSchedule(date, time);
    setForm(null);
  };
  const line = status === "done" ? C.doneOn(dayLabel(entry.date)) : status === "sched" ? C.schedOn(dayLabel(entry.date), timeLabel(entry.time)) : status === "skip" ? C.skipped : "";
  return (
    <div className="planact">
      {line && <p className="planline" role="status">{line}</p>}
      <div className="wrapchips">
        {onDone && status !== "done" && <button type="button" className={`minichip big ${form === "done" ? "on" : ""}`} aria-expanded={form === "done"} aria-controls={`${idp}-form`} onClick={() => open("done")}>{words.done || C.markDone}</button>}
        {onSchedule && status !== "done" && status !== "skip" && <button type="button" className={`minichip big ${form === "sched" ? "on" : ""}`} aria-expanded={form === "sched"} aria-controls={`${idp}-form`} onClick={() => open("sched")}>{status === "sched" ? "Change day or time" : C.schedule}</button>}
        {onSkip && status !== "skip" && status !== "done" && <button type="button" className="minichip big" onClick={() => { setForm(null); onSkip(); }}>{words.skip || C.skip}</button>}
        {onClear && status && <button type="button" className="minichip big" onClick={() => { setForm(null); onClear(); }}>{status === "skip" ? (words.back || C.bringBack) : (words.back || C.undo)}</button>}
      </div>
      <div id={`${idp}-form`} hidden={!form}>
        {form && (
          <div className="planform">
            <label className="lab" htmlFor={`${idp}-date`}>{form === "done" ? C.dateDone : C.dateSched}</label>
            <input className="inp" id={`${idp}-date`} type="date" value={date} {...(form === "done" ? { max: todayIso } : { min: todayIso })} onChange={(e) => setDate(e.target.value)} />
            {form === "sched" && (
              <>
                <label className="lab" htmlFor={`${idp}-time`}>{C.time}</label>
                <input className="inp" id={`${idp}-time`} type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              </>
            )}
            <button type="button" className="cta" disabled={!date} onClick={save}>{C.save}</button>
          </div>
        )}
      </div>
      {onCalendar && status !== "done" && status !== "skip" && (
        <div className="plancal">
          <button type="button" className="minichip big" onClick={() => onCalendar(named)}>{calLabel}</button>
          <label className="plancheck"><input type="checkbox" checked={named} onChange={(e) => setNamed(e.target.checked)} /><span>{C.calName}</span></label>
          <p className="rfoot">{C.calWhy}</p>
        </div>
      )}
    </div>
  );
}
