import { useEffect, useState } from "react";
import Icon from "./Icon.jsx";
import { Sheet } from "./ui/index.js";
import { t } from "../lib/i18n.js";
import { PREG_COPY as C, kickMinutes, cleanKickSessions } from "../lib/pregnancy.js";

/* The kick counter (pregnancy; 2026-12-21). One body used in two places: the card on Body → Logs and the "Kick counter"
   sheet that Home's Kicks tile and the "+" sheet open, so she can add a movement from anywhere, all day. Every tap is
   saved by App.jsx as it happens (lib/pregnancy.js kickAdd …); nothing here waits for "Save today". "Undo last tap"
   takes back a mis-tap. The reduced-movement line is always shown. `past` (a past day being edited in the log): no
   timed count, and the count is kept with that day's Save. */
export default function KickCounter({ kicks = 0, onKick, onUndo = null, run = null, onStart = null, onStop = null, sessions = [], past = false }) {
  const [, tick] = useState(0);
  // A running count shows whole minutes: re-read the clock every 20 seconds while one is running.
  useEffect(() => { if (!run) return undefined; const h = setInterval(() => tick((x) => x + 1), 20000); return () => clearInterval(h); }, [run]);
  const list = cleanKickSessions(sessions);
  return (
    <>
      <div className="kickrow">
        <button type="button" className="cta cta-kick" style={{ flex: 1 }} onClick={onKick}>{t("pregBody.kick")} <Icon name="foot" /></button>
        <div className="kickcount" aria-live="polite"><b>{kicks}</b><span>{past ? t("pregBody.kicksThatDay") : t("pregBody.kicksToday")}</span></div>
      </div>
      {onUndo && kicks > 0 && <button type="button" className="linkbtn kickundo" onClick={onUndo}><Icon name="backspace" size={14} />{C.kickUndo}</button>}
      {!past && <p className="hint kicksaved">{C.kickSaved}</p>}
      {!past && onStart && (
        <div className="kicktimed">
          <p className="hint">{C.kickLead}</p>
          {run ? (
            <>
              <p className="kickrun" role="status"><b>{C.kickRunning(run.n, kickMinutes(run, Date.now()))}</b> {C.kickHint}</p>
              <button type="button" className="ghost kickbtn" onClick={onStop}>{C.kickStop}</button>
            </>
          ) : (
            <button type="button" className="ghost kickbtn" onClick={onStart}>{C.kickStart}</button>
          )}
          {list.length > 0 && (
            <>
              <p className="section-lab kicktimed-lab" style={{ marginTop: 12 }}>{C.kickTimed}</p>
              <ul className="kicklist" aria-label={C.kickTimed}>{list.map((s, i) => <li key={`${s.at}-${i}`}><span>{s.at}</span> {C.kickDone(s)}</li>)}</ul>
              <p className="hint">{C.kickKeep}</p>
            </>
          )}
        </div>
      )}
      <p className="kickwarn">{C.kickWarn}</p>
    </>
  );
}

/** The counter in a bottom sheet (Home's Kicks tile, the "+" sheet). `onLog` opens Body → Logs. */
export function KickSheet({ onClose, onLog = null, ...counter }) {
  return (
    <Sheet id="kick-sheet" title={t("pregBody.kickCounter")} closeLabel="Close the kick counter" onClose={onClose} className="kicksheet">
      <div className="kickcard"><KickCounter {...counter} /></div>
      {onLog && <button type="button" className="linkbtn kickopen" onClick={onLog}>{C.kickOpen}<Icon name="arrow-right" size={14} /></button>}
    </Sheet>
  );
}
