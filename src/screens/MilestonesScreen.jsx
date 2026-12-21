import { useEffect, useRef, useState } from "react";
import Advice from "../components/Advice.jsx";
import Icon from "../components/Icon.jsx";
import { PRENATAL, prenatalWhen } from "../lib/constants.js";
import { roadmapAdvice, trimesterOf } from "../lib/engine.js";
import { reduceMotion } from "../lib/motion.js";
import { t } from "../lib/i18n.js";
import PlanActions from "../components/PlanActions.jsx";
import { ShopLink } from "../components/Shop.jsx";
import { PLAN_COPY as C, KIND_LABEL, planEntry, itemState, windowDates, rangeLabel, setPlan, clearPlan, calendarEvent } from "../lib/schedule.js";

/* Pregnancy — Milestones: the evidence-based low-risk prenatal schedule (spec §7, PRENATAL in lib/constants.js).
   UI M1: "you are here" — the derived Next-visit sentence sits under the hint and the in-window (or next) card carries
   a primary edge and is centred on open when it would start below the fold.
   2026-12-21 (lib/schedule.js): nothing is marked for her. Each item opens to its usual weeks, the dates those weeks
   fall on for her, and her own mark: done (with the day), scheduled (day and time), or skipped. A scheduled item is an
   appointment like any other (Home → Appointments), can go into her phone's calendar, and can remind her (phone). */
const TRI_KEY = { first: "First trimester", second: "Second trimester", third: "Third trimester" };

export default function MilestonesScreen({ pregWeek, dueDate = "", todayIso, appts = [], setAppts, onCalendar, phone = false, remind = false, onRemind }) {
  const [openId, setOpenId] = useState(null); // the one card she opened (the "you are here" card starts open)
  const hereRef = useRef(null);
  const flat = PRENATAL.flatMap((g) => g.items);
  // The card to centre on: the first item whose window holds this week, else the next one to open.
  // No due date (pregWeek null): the schedule is shown without a "you are here", and nothing is marked done.
  const known = pregWeek != null;
  const here = !known ? null : flat.find((m) => pregWeek >= m.from && pregWeek <= m.to) || flat.find((m) => m.from > pregWeek) || null;
  const curTri = !known ? "" : pregWeek > 42 ? "After birth" : TRI_KEY[trimesterOf(pregWeek)];
  const jump = () => hereRef.current?.scrollIntoView?.({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" });
  useEffect(() => { // once on open, and only when the card starts in the bottom fifth or below; focus is left where it is
    const el = hereRef.current;
    if (el && el.getBoundingClientRect().top > window.innerHeight * 0.8) jump();
  }, []); // mount only
  return (
    <main>
      <div className="roadhead">
        <h1 className="disp">{t("roadmap.yourCareRoadmap")}</h1>
        {here && <button type="button" className="linkbtn" onClick={jump}>{t("roadmap.jumpToThisWeek")}</button>}
      </div>
      {known && <div className="pregbar road" role="img" aria-label={t("roadmap.weekOf40", { pregWeek })}><div className="pregfill" style={{ width: `${Math.min(100, (pregWeek / 40) * 100)}%` }} /></div>}
      <p className="hint">{known ? t("roadmap.theStandardLowRiskPrenatal", { pregWeek }) : t("roadmap.noDue")}</p>
      {known && <Advice urgency="visit" alone>{roadmapAdvice(pregWeek)}</Advice>}
      <div className="card" style={{ display: "block", marginTop: 10 }}>
        <p className="rsec" style={{ margin: "0 0 4px" }}>{t("roadmap.visitRhythm")}</p>
        <p style={{ fontSize: 12.5, lineHeight: 1.6 }}>{t("roadmap.every4WeeksUntil28")}</p>
      </div>
      <div className="card planremind" style={{ display: "block", marginTop: 10 }}>
        <p className="rsec" style={{ margin: "0 0 4px" }}>{C.remindTitle}</p>
        {phone
          ? <><label className="plancheck"><input type="checkbox" checked={remind} onChange={(e) => onRemind(e.target.checked)} /><span>{C.remindLab}</span></label><p className="rfoot">{C.remindHow}</p></>
          : <p className="rfoot">{C.remindWeb}</p>}
      </div>
      {PRENATAL.map((g) => {
        const doneN = g.items.filter((m) => planEntry(appts, m.id)?.status === "done").length;
        return (
          <div key={g.tri}>
            <p className={`rsec tri ${g.tri === curTri ? "now" : ""}`}><span>{g.tri}</span><span className="tricount">{t("roadmap.ofDone", { doneN, length: g.items.length })}</span></p>
            {g.items.map((m) => {
              const entry = planEntry(appts, m.id);
              const state = itemState(m, known ? pregWeek : null, entry);
              const isHere = m === here;
              const open = openId === null ? isHere : openId === m.id;
              const win = windowDates(m, dueDate);
              const books = m.kind !== "habit" && m.kind !== "vitamin"; // a daily habit and a daily vitamin have no appointment to book
              const mark = (status, date, time) => setAppts((x) => setPlan(x, m.id, { status, date, time }, { todayIso, newId: Date.now() }));
              const cal = calendarEvent({ entry: state === "sched" ? entry : null, item: m, dueIso: dueDate });
              return (
                <div className={`shelfc plancard st-${state} ${isHere ? "now" : ""}`} key={m.id} ref={isHere ? hereRef : undefined}>
                  <div className="shead"><span className="sbrand">{prenatalWhen(m)} · {KIND_LABEL[m.kind]}</span>
                    <span className={`ppill ${state === "sched" ? "soon" : state === "skip" || state === "open" ? "later" : state}`}>{state === "done" ? <>{C.state.done} <Icon name="check" size={10} /></> : C.state[state]}</span></div>
                  <div className="sname">{m.label}</div>
                  <button type="button" className="disclosure more" aria-expanded={open} aria-controls={`plan-${m.id}`} onClick={() => setOpenId(open ? "" : m.id)}>
                    <span>{open ? "Hide details" : "Details and what you can do"}</span><Icon name="chevron" className="chev" />
                  </button>
                  <div id={`plan-${m.id}`} hidden={!open}>
                    {open && (
                      <>
                        <p className="hint" style={{ margin: "6px 0" }}>{m.note}</p>
                        <p className="planwhen">{C.usual(m)}.{win ? ` ${C.forYou(rangeLabel(win.from, win.to))}` : ""}</p>
                        {!win && !known && m.from >= 1 && m.to <= 42 && <p className="rfoot">{C.noDates}</p>}
                        <p className="rfoot">{C.wins}</p>
                        {state === "open" && <p className="planopen">{C.open}</p>}
                        {m.kind === "vitamin" && (
                          <div className="planwhere">
                            <p className="lab">{C.where}</p>
                            <p className="rfoot">{C.wherePlain}</p>
                            <ShopLink category="pregnancy" label={C.whereShop} />
                            <p className="rfoot">{C.whereNote}</p>
                          </div>
                        )}
                        <PlanActions idp={`pa-${m.id}`} status={entry ? state : null} entry={entry} todayIso={todayIso}
                          onDone={(d) => mark("done", d)} onSchedule={books ? (d, tm) => mark("sched", d, tm) : null} onSkip={() => mark("skip")}
                          onClear={() => setAppts((x) => clearPlan(x, m.id))}
                          onCalendar={cal && books && onCalendar ? (named) => onCalendar(calendarEvent({ entry: state === "sched" ? entry : null, item: m, dueIso: dueDate, named })) : null}
                          calLabel={state === "sched" ? C.calendar : C.calendarWindow} />
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
      <p className="rfoot">{t("roadmap.educationalScheduleNotMedicalAdvice")}</p>
    </main>
  );
}
