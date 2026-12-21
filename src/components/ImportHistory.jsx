import { useEffect, useRef, useState } from "react";
import Details from "./Details.jsx";
import { parseImport, planImport, IMPORT_LIMITS, CSV_TEMPLATE, CSV_TEMPLATE_NAME, ACCEPT } from "../lib/importHistory.js";
import { saveFile } from "../lib/files.js";
import { t, fmtDate } from "../lib/i18n.js";

/* Bring your history (owner request 2026-12-21, docs/plans/import-history.md): pick a file another period app
   exported, see what was found, then add it to the log or cancel.

   The file never leaves the device: the file input hands it to FileReader, its text goes to lib/importHistory.js
   (pure), and nothing here makes a request. Nothing is saved until she taps "Add … days to my log"; Cancel and every
   error leave the record exactly as it was. Days she already has an entry for are never changed.

   Used on You → Privacy & your data (its own card under backup and restore) and on registration's cycle step
   ("Coming from another app?"). Free for everyone. `idp` keeps the two copies' element ids apart.
   onPick (App.jsx holdLock): runs when the file picker or the share sheet opens, so the hide it causes doesn't lock
   the app. lastCount: how many days this session's last import added that can still be undone (0 = none). */
const SOURCE_KEY = { clue: "imp.sourceClue", "clue-old": "imp.sourceClueOld", flo: "imp.sourceFlo", csv: "imp.sourceCsv" };
const ERR_KEY = { zip: "imp.errZip", none: "imp.errNone", "too-big": "imp.errBig" };
const monthYear = (iso) => fmtDate(iso, { month: "short", year: "numeric" });

const readText = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(typeof r.result === "string" ? r.result : "");
  r.onerror = () => reject(new Error("read"));
  r.readAsText(file);
});

export default function ImportHistory({ days = [], todayIso, onApply, onUndo, lastCount = 0, onPick = null, idp = "imp", level = 3 }) {
  const [step, setStep] = useState("pick"); // pick | preview | done
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [found, setFound] = useState(null); // { parsed, plan }
  const [said, setSaid] = useState(null); // the line after an import or an undo
  const headRef = useRef(null);
  const moved = useRef(false);
  useEffect(() => { if (moved.current) headRef.current?.focus(); moved.current = false; }, [step, said]);
  const go = (s) => { moved.current = true; setStep(s); };

  const pick = async (e) => {
    const file = e.target.files?.[0] || null;
    e.target.value = ""; // the same file can be chosen again
    if (!file) return;
    setErr(null); setSaid(null); setBusy(true);
    try {
      if (file.size > IMPORT_LIMITS.maxBytes) { setErr("too-big"); return; }
      const parsed = parseImport(await readText(file), { todayIso });
      if (!parsed.ok) { setErr(parsed.reason); return; }
      setFound({ parsed, plan: planImport(parsed, days) });
      go("preview");
    } catch { setErr("unknown"); } finally { setBusy(false); }
  };
  const cancel = () => { setFound(null); setErr(null); go("pick"); };
  const add = () => {
    const n = onApply(found.plan.add);
    setFound(null);
    setSaid(t("imp.added", { count: n }));
    go("done");
  };
  const undo = () => {
    const r = onUndo() || { removed: 0, kept: 0 };
    setSaid(`${t("imp.undone", { count: r.removed })}${r.kept ? ` ${t("imp.undoneKept", { count: r.kept })}` : ""}`);
    go("pick");
  };
  const template = async () => {
    onPick?.();
    try { await saveFile({ name: CSV_TEMPLATE_NAME, data: CSV_TEMPLATE, mime: "text/csv", title: t("imp.templateTitle") }); } catch { /* nothing was changed; she can try again */ }
  };

  if (step === "preview" && found) {
    const { parsed, plan } = found;
    const H = `h${level}`; // under the card's h2 on You, under the step's h1 on registration
    const f = plan.found, sk = parsed.skipped, n = plan.add.length;
    const left = [
      sk.other > 0 && t("imp.skipOther", { count: sk.other, kinds: sk.kinds.length ? t("imp.skipKinds", { kinds: sk.kinds.join(", ") }) : "" }),
      !parsed.flowRead && t("imp.skipFloFlow"),
      parsed.adjusted > 0 && t("imp.adjusted", { count: parsed.adjusted }),
      parsed.noLevel > 0 && t("imp.noLevel", { count: parsed.noLevel }),
      sk.future > 0 && t("imp.skipFuture", { count: sk.future }),
      sk.tooOld > 0 && t("imp.skipOld", { count: sk.tooOld }),
      sk.badDate > 0 && t("imp.skipBadDate", { count: sk.badDate }),
      sk.longPeriod > 0 && t("imp.skipLong", { count: sk.longPeriod, max: IMPORT_LIMITS.maxPeriodLen }),
      sk.notBleeding > 0 && t("imp.skipNotBleeding", { count: sk.notBleeding }),
    ].filter(Boolean);
    return (
      <div className="imphist" role="region" aria-labelledby={`${idp}-found`}>
        <H className="imphead" id={`${idp}-found`} tabIndex={-1} ref={headRef}>{t("imp.foundHead")}</H>
        <p className="impfound"><b>{f.periods > 0 ? t("imp.foundPeriods", { count: f.periods }) : t("imp.foundNoPeriods")}</b>{f.from === f.to || monthYear(f.from) === monthYear(f.to) ? t("imp.foundIn", { when: monthYear(f.to) }) : t("imp.foundRange", { from: monthYear(f.from), to: monthYear(f.to) })}</p>
        <p className="hint">{t("imp.foundDays", { count: f.periodDays })}{f.spotDays > 0 ? ` ${t("imp.foundSpot", { count: f.spotDays })}` : ""} {t(SOURCE_KEY[parsed.source])}</p>
        <ul className="rlist impfacts">
          {n > 0 ? <li>{t("imp.willAdd", { count: n })}</li> : <li>{t("imp.nothingNew")}</li>}
          {plan.overlap > 0 && <li>{t("imp.overlap", { count: plan.overlap })}</li>}
          <li>{t("imp.periodOnly")}</li>
        </ul>
        {left.length > 0 && (
          <>
            <p className="lab" id={`${idp}-left`}>{t("imp.leftHead")}</p>
            <ul className="rlist impfacts" aria-labelledby={`${idp}-left`}>{left.map((x) => <li key={x}>{x}</li>)}</ul>
          </>
        )}
        {n > 0 && <button type="button" className="cta" onClick={add}>{t("imp.addBtn", { count: n })}</button>}
        <button type="button" className="ghostbtn" onClick={cancel}>{n > 0 ? t("imp.cancel") : t("imp.back")}</button>
        <p className="rfoot">{t("imp.nothingYet")}</p>
      </div>
    );
  }

  return (
    <div className="imphist">
      {said && <p className="impsaid" role="status" tabIndex={-1} ref={headRef}>{said}</p>}
      {lastCount > 0 && (
        <div className="impundo">
          {step !== "done" && <p className="hint">{t("imp.lastImport", { count: lastCount })}</p>}
          <button type="button" className="ghostbtn quiet" onClick={undo}>{t("imp.undoBtn")}</button>
        </div>
      )}
      <p className="hint">{t("imp.lead")}</p>
      <label className="flab"><span>{t("imp.fileLabel")}</span><input className="inp" type="file" accept={ACCEPT} disabled={busy} onClick={() => onPick?.()} onChange={pick} /></label>
      <p className="rfoot inphelp">{t("imp.reads")}</p>
      {busy && <p className="hint" role="status">{t("imp.reading")}</p>}
      {err && (
        <p className="errhint" role="alert">{t(ERR_KEY[err] || "imp.errUnknown")}{err !== "zip" && err !== "too-big" ? ` ${t("imp.errCsv")}` : ""}</p>
      )}
      <Details label={t("imp.howLabel")}>
        <ul>
          <li><b>Clue.</b> {t("imp.howClue")}</li>
          <li><b>Flo.</b> {t("imp.howFlo")}</li>
          <li><b>{t("imp.howCsvName")}</b> {t("imp.howCsv")}</li>
        </ul>
        <button type="button" className="ghostbtn quiet" onClick={template}>{t("imp.templateBtn")}</button>
        <p className="rfoot">{t("imp.beta")}</p>
      </Details>
    </div>
  );
}
