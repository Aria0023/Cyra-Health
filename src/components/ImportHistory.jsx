import { useEffect, useRef, useState } from "react";
import Details from "./Details.jsx";
import { readDownload, planImport, IMPORT_LIMITS, CSV_TEMPLATE, CSV_TEMPLATE_NAME, ACCEPT } from "../lib/importHistory.js";
import { readZip, looksLikeZip } from "../lib/zipRead.js";
import { dueDateBounds } from "../lib/onboarding.js";
import { saveFile } from "../lib/files.js";
import { t, fmtDate } from "../lib/i18n.js";
import { TRIAL_COPY } from "../lib/trial.js";

/* Bring your history (owner request 2026-12-21, docs/plans/import-history.md): pick a file another period app
   exported, see what was found, then add it to the log or cancel.

   The file never leaves the device: the file input hands it to FileReader, its bytes go to lib/zipRead.js (a zip,
   opened here with the password she types) and lib/importHistory.js (both pure), and nothing here makes a request.
   The zip's bytes and the password live in this component's memory only while the password step is open; neither is
   saved, and both are dropped on Cancel, on success and when the component goes away.
   A Clue download can also hold a due date. It is offered only when `due` is passed with wanted: true
   (RegisterScreen's pregnancy step while the due-date field is empty; the You card is not shown in pregnancy) and
   is only set when she says so. Nothing is saved until she taps "Add … days to my log"; Cancel and every
   error leave the record exactly as it was. Days she already has an entry for are never changed.

   Used on You → Privacy & your data (its own card under backup and restore) and on registration's cycle step
   ("Coming from another app?"). Open during the free week and with Pro; once the free week is over without Pro
   (`locked`, from lib/trial.js canImportHistory; only where the free-week gate is on) the picker is replaced by one
   line, what stays hers, and "See what Pro adds" (onPro). Undo of this session's import stays, since it only removes.
   Registration is never locked: her week has not started. `idp` keeps the two copies' element ids apart.
   onPick (App.jsx holdLock): runs when the file picker or the share sheet opens, so the hide it causes doesn't lock
   the app. lastCount: how many days this session's last import added that can still be undone (0 = none). */
const SOURCE_KEY = { clue: "imp.sourceClue", "clue-old": "imp.sourceClueOld", flo: "imp.sourceFlo", csv: "imp.sourceCsv" };
const ERR_KEY = { zip: "imp.errZip", none: "imp.errNone", "too-big": "imp.errBig", "clue-empty": "imp.errClueEmpty", "zip-damaged": "imp.errZipDamaged" };
/* lib/zipRead.js reasons → what she is told. A zip this can't open here (AES, zip64, no inflate in this web view, no
   text file inside) gets the "unzip it first" line. */
const ZIP_ERR = { aes: "zip", unsupported: "zip", "no-inflate": "zip", empty: "zip", "too-big": "too-big", corrupt: "zip-damaged" };
const NO_CSV_HINT = new Set(["zip", "too-big", "clue-empty", "zip-damaged"]);
const monthYear = (iso) => fmtDate(iso, { month: "short", year: "numeric" });

const readBytes = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result instanceof ArrayBuffer ? new Uint8Array(r.result) : new Uint8Array(0));
  r.onerror = () => reject(new Error("read"));
  r.readAsArrayBuffer(file);
});
const textOf = (bytes) => new TextDecoder("utf-8").decode(bytes);

export default function ImportHistory({ days = [], todayIso, onApply, onUndo, lastCount = 0, onPick = null, idp = "imp", level = 3, due = null, locked = false, onPro = null }) {
  const [step, setStep] = useState("pick"); // pick | pass | preview | due | done
  const zipRef = useRef(null); // the zip's bytes while its password is asked for; memory only
  const passRef = useRef(null);
  const [pass, setPass] = useState("");
  const [passErr, setPassErr] = useState(false);
  const [useDue, setUseDue] = useState(false);
  useEffect(() => () => { zipRef.current = null; }, []);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [found, setFound] = useState(null); // { parsed, plan }
  const [said, setSaid] = useState(null); // the line after an import or an undo
  const headRef = useRef(null);
  const moved = useRef(false);
  useEffect(() => { if (moved.current) headRef.current?.focus(); moved.current = false; }, [step, said]);
  const go = (s) => { moved.current = true; setStep(s); };

  const dueWanted = !!(due && due.wanted && typeof due.onSet === "function");
  /* The texts of what she picked → the preview, the due-date offer, or the reason nothing was found. */
  const show = (files) => {
    const parsed = readDownload(files, { todayIso, dueBounds: dueDateBounds(todayIso) });
    const dueIso = dueWanted ? parsed.due || null : null;
    if (!parsed.ok) {
      if (parsed.reason === "clue-empty" && dueIso) { setFound({ parsed, plan: null, dueIso }); go("due"); return; }
      setErr(parsed.reason); go("pick"); return;
    }
    setUseDue(false);
    setFound({ parsed, plan: planImport(parsed, days), dueIso });
    go("preview");
  };
  const openZip = async (bytes, password) => {
    const z = await readZip(bytes, { password });
    if (z.ok) { zipRef.current = null; setPass(""); setPassErr(false); show(z.files.map((f) => ({ name: f.name, text: textOf(f.bytes) }))); return; }
    if (z.reason === "password-needed") { zipRef.current = bytes; setPass(""); setPassErr(false); go("pass"); return; }
    if (z.reason === "bad-password") { zipRef.current = bytes; setPassErr(true); if (step !== "pass") go("pass"); else passRef.current?.focus(); return; }
    zipRef.current = null; setPass(""); setPassErr(false);
    setErr(ZIP_ERR[z.reason] || "zip"); go("pick");
  };
  const pick = async (e) => {
    const picked = [...(e.target.files || [])];
    e.target.value = ""; // the same file can be chosen again
    if (!picked.length) return;
    setErr(null); setSaid(null); setBusy(true);
    try {
      if (picked.reduce((n, f) => n + f.size, 0) > IMPORT_LIMITS.maxBytes) { setErr("too-big"); return; }
      const read = [];
      for (const f of picked) read.push({ name: f.name, bytes: await readBytes(f) });
      const zip = read.find((f) => looksLikeZip(f.bytes));
      if (zip) { await openZip(zip.bytes, null); return; } // a zip is read on its own
      show(read.map((f) => ({ name: f.name, text: textOf(f.bytes) })));
    } catch { setErr("unknown"); } finally { setBusy(false); }
  };
  const unlock = async (e) => {
    e.preventDefault();
    if (!zipRef.current || busy) return;
    if (!pass) { setPassErr(true); passRef.current?.focus(); return; }
    setBusy(true);
    try { await openZip(zipRef.current, pass); } catch { zipRef.current = null; setErr("unknown"); go("pick"); } finally { setBusy(false); }
  };
  const cancel = () => { zipRef.current = null; setPass(""); setPassErr(false); setFound(null); setErr(null); go("pick"); };
  const add = () => {
    const n = onApply(found.plan.add);
    const dueSet = useDue && found.dueIso && dueWanted;
    if (dueSet) due.onSet(found.dueIso);
    setFound(null);
    setSaid(`${t("imp.added", { count: n })}${dueSet ? ` ${t("imp.dueSaid")}` : ""}`);
    go("done");
  };
  const setDue = () => {
    if (found?.dueIso && dueWanted) due.onSet(found.dueIso);
    setFound(null);
    setSaid(t("imp.dueSaid"));
    go("done");
  };
  const longDate = (iso) => fmtDate(iso, { day: "numeric", month: "long", year: "numeric" });
  const undo = () => {
    const r = onUndo() || { removed: 0, kept: 0 };
    setSaid(`${t("imp.undone", { count: r.removed })}${r.kept ? ` ${t("imp.undoneKept", { count: r.kept })}` : ""}`);
    go("pick");
  };
  const template = async () => {
    onPick?.();
    try { await saveFile({ name: CSV_TEMPLATE_NAME, data: CSV_TEMPLATE, mime: "text/csv", title: t("imp.templateTitle") }); } catch { /* nothing was changed; she can try again */ }
  };

  const shownStep = locked ? "pick" : step; // a lock that arrives mid-way (midnight, a lapsed plan) closes the preview
  const H = `h${level}`; // under the card's h2 on You, under the step's h1 on registration
  if (shownStep === "pass") {
    return (
      <form className="imphist" aria-labelledby={`${idp}-passhead`} onSubmit={unlock} noValidate>
        <H className="imphead" id={`${idp}-passhead`} tabIndex={-1} ref={headRef}>{t("imp.passHead")}</H>
        <p className="hint" id={`${idp}-passhelp`}>{t("imp.passHelp")}</p>
        <label className="flab"><span>{t("imp.passLabel")}</span>
          <input className="inp" ref={passRef} type="password" value={pass} onChange={(e) => { setPass(e.target.value); if (passErr) setPassErr(false); }}
            autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} data-1p-ignore="true" data-lpignore="true"
            aria-describedby={passErr ? `${idp}-passerr ${idp}-passhelp` : `${idp}-passhelp`} aria-invalid={passErr || undefined} disabled={busy} />
        </label>
        {passErr && <p className="errhint" id={`${idp}-passerr`} role="alert">{pass ? t("imp.passWrong") : t("imp.passEmpty")}</p>}
        {busy && <p className="hint" role="status">{t("imp.reading")}</p>}
        <button type="submit" className="cta" disabled={busy}>{t("imp.passOpen")}</button>
        <button type="button" className="ghostbtn" onClick={cancel}>{t("imp.cancel")}</button>
        <p className="rfoot">{t("imp.passFoot")}</p>
      </form>
    );
  }
  if (shownStep === "due" && found) {
    return (
      <div className="imphist" role="region" aria-labelledby={`${idp}-found`}>
        <H className="imphead" id={`${idp}-found`} tabIndex={-1} ref={headRef}>{t("imp.foundHead")}</H>
        <p className="impfound">{t("imp.errClueEmptyShort")}</p>
        <p className="hint">{t("imp.dueFound", { date: longDate(found.dueIso) })} {t("imp.dueWins")}</p>
        <p className="hint">{t("imp.onlyRead")}</p>
        <button type="button" className="cta" onClick={setDue}>{t("imp.dueBtn")}</button>
        <button type="button" className="ghostbtn" onClick={cancel}>{t("imp.cancel")}</button>
        <p className="rfoot">{t("imp.nothingYet")}</p>
      </div>
    );
  }
  if (shownStep === "preview" && found) {
    const { parsed, plan } = found;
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
          {parsed.download && <li>{t("imp.onlyRead")}</li>}
        </ul>
        {found.dueIso && (
          <label className="plancheck impdue"><input type="checkbox" checked={useDue} onChange={(e) => setUseDue(e.target.checked)} /><span>{t("imp.dueAlso", { date: longDate(found.dueIso) })} {t("imp.dueWins")}</span></label>
        )}
        {left.length > 0 && (
          <>
            <p className="lab" id={`${idp}-left`}>{t("imp.leftHead")}</p>
            <ul className="rlist impfacts" aria-labelledby={`${idp}-left`}>{left.map((x) => <li key={x}>{x}</li>)}</ul>
          </>
        )}
        {n > 0 && <button type="button" className="cta" onClick={add}>{t("imp.addBtn", { count: n })}</button>}
        {n === 0 && found.dueIso && useDue && <button type="button" className="cta" onClick={setDue}>{t("imp.dueBtn")}</button>}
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
      {locked ? (
        <div className="implocked" role="group" aria-label={t("imp.title")}>
          <p className="hint" id={`${idp}-locked`}>{TRIAL_COPY.importLocked}</p>
          <p className="rfoot">{TRIAL_COPY.importKeeps}</p>
          {onPro && <button type="button" className="ghostbtn" aria-haspopup="dialog" aria-describedby={`${idp}-locked`} onClick={onPro}>See what Pro adds</button>}
        </div>
      ) : (<>
      <p className="hint">{t("imp.lead")}</p>
      <label className="flab"><span>{t("imp.fileLabel")}</span><input className="inp" type="file" accept={ACCEPT} multiple disabled={busy} onClick={() => onPick?.()} onChange={pick} /></label>
      <p className="rfoot inphelp">{t("imp.reads")}</p>
      {busy && <p className="hint" role="status">{t("imp.reading")}</p>}
      {err && (
        <p className="errhint" role="alert">{t(ERR_KEY[err] || "imp.errUnknown")}{!NO_CSV_HINT.has(err) ? ` ${t("imp.errCsv")}` : ""}</p>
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
      </>)}
    </div>
  );
}
