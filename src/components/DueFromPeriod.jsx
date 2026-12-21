import { useState } from "react";
import { PREG_COPY as C, dueFromLmp, lmpBounds } from "../lib/pregnancy.js";
import { fmtDate } from "../lib/i18n.js";
import Icon from "./Icon.jsx";

/* Under the due-date field (registration's Pregnancy step and You → About you): the "it's an estimate" line and a way
   to work the date out from the first day of her last period (lib/pregnancy.js dueFromLmp, 280 days). The period date
   is UI state only: it fills in the due date and is never saved or sent. */
export default function DueFromPeriod({ idp, todayIso, onDue }) {
  const [open, setOpen] = useState(false);
  const [lmp, setLmp] = useState("");
  const b = lmpBounds(todayIso);
  const due = lmp ? dueFromLmp(lmp, todayIso) : null;
  const pick = (v) => { setLmp(v); const d = v ? dueFromLmp(v, todayIso) : null; if (d) onDue(d); };
  return (
    <div className="duefrom">
      <p className="rfoot">{C.dueEstimate}</p>
      <button type="button" className="disclosure more" aria-expanded={open} aria-controls={`${idp}-lmp`} onClick={() => setOpen((v) => !v)}>
        <span>{C.lmpToggle}</span><Icon name="chevron" className="chev" />
      </button>
      <div id={`${idp}-lmp`} hidden={!open}>
        {open && (
          <>
            <p className="lab" id={`${idp}-lmplab`}>{C.lmpLabel}</p>
            <input className="inp" type="date" aria-labelledby={`${idp}-lmplab`} aria-describedby={`${idp}-lmpout`} min={b.min} max={b.max} value={lmp} onChange={(e) => pick(e.target.value)} />
            <p className="rfoot" id={`${idp}-lmpout`} role="status">
              {lmp ? (due ? `${C.lmpResult(fmtDate(new Date(`${due}T12:00:00`), { month: "long", day: "numeric", year: "numeric" }))}. ${C.lmpHow}` : C.lmpBad) : C.lmpHow}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
