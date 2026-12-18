import { useState } from "react";
import { Card, Sheet, Switch } from "./ui/index.js";
import Icon from "./Icon.jsx";
import Details from "./Details.jsx";
import { USAGE_COPY as C, usageRows } from "../lib/usage.js";

/* You → Privacy & your data → "Anonymous usage counts" (2026-12-17, lib/usage.js; only with the usage flag and a server).
   One switch, off by default. Turning it on first opens "What usage counts send" (the AiSendSheet pattern: the body in
   plain words, then exactly as sent: the pretty JSON of the very object App.jsx would post), and it is on only after
   "Turn on". "See exactly what would be sent" opens the same sheet at any time. Nothing here sends anything: App.jsx sends
   at most one message a day, from the launch and became-visible hooks. usage = { on, set(on), preview() → body }. */
export default function UsageCard({ usage }) {
  const [sheet, setSheet] = useState(null); // null | "look" | "confirm"
  const [body, setBody] = useState(null);
  const open = (kind) => { setBody(usage.preview()); setSheet(kind); };
  const close = () => setSheet(null);
  const exact = body ? JSON.stringify(body, null, 2) : "";
  return (
    <Card id="you-usage" tint="you" icon="chart" title={C.title} level={2} className="youset">
      <ul className="modlist">
        <li className="modrow">
          <div className="modrow-main">
            <div className="modinfo"><b id="usage-n">{C.name}</b><span className="hint" id="usage-d">{C.hint}</span></div>
            <Switch checked={usage.on === true} onChange={(v) => (v ? open("confirm") : usage.set(false))} labelledBy="usage-n" describedBy="usage-d" />
          </div>
        </li>
      </ul>
      <button type="button" className="linkbtn usage-look" aria-haspopup="dialog" onClick={() => open("look")}>{C.previewBtn}<Icon name="arrow-right" size={14} /></button>
      {sheet && body && (
        <Sheet id="usage-preview" title={C.sheetTitle} onClose={close} className="aisend usagesend">
          <p className="aisend-lead"><Icon name="shield" size={16} />{C.sheetLead}</p>
          <section className="aisend-sec" aria-labelledby="usage-plain-h">
            <h3 className="section-lab" id="usage-plain-h">{C.plainLab}</h3>
            <dl className="aisend-plain" data-usage-preview="">
              {usageRows(body).map(([k, l, v]) => <div className="aisend-row" key={k} data-key={k}><dt>{l}</dt><dd>{v}</dd></div>)}
            </dl>
          </section>
          <section className="aisend-sec" aria-labelledby="usage-exact-h">
            <h3 className="section-lab" id="usage-exact-h">{C.exactLab}</h3>
            <pre className="aisend-json usage-json" tabIndex={0} aria-labelledby="usage-exact-h">{exact}</pre>
          </section>
          <p className="hint">{C.foot}</p>
          <Details><p>{C.kept}</p></Details>
          <div className="aisend-acts">
            {sheet === "confirm"
              ? <>
                <button type="button" className="cta aisend-go usage-go" onClick={() => { usage.set(true); close(); }}>{C.turnOn}</button>
                <button type="button" className="ghostbtn aisend-no" onClick={close}>{C.notNow}</button>
              </>
              : <button type="button" className="ghostbtn aisend-no" onClick={close}>{C.close}</button>}
          </div>
        </Sheet>
      )}
    </Card>
  );
}
