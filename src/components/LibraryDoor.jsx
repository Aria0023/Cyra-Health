import { useEffect, useRef, useState } from "react";
import { Card } from "./ui/index.js";
import Icon from "./Icon.jsx";
import { LIBRARY_COPY as C } from "../lib/library.js";

/* The way into the Library (components/Library.jsx, spec §3.5r). The topics are a separate file of this app (about 180 kB),
   so the first screen doesn't wait for them. App.jsx loads that file quietly once the app is up, whatever she does, so
   opening the Library makes no request; the offline copy (public/sw.js) and the phone app hold it already. */
let Page = null, going = null;
export const loadLibrary = () => { going = going || import("./Library.jsx").then((m) => { Page = m.LibraryPage; }).catch((e) => { going = null; throw e; }); return going; };

/** The Library page, once its file is here; until then a line that says so, or a way to try again. */
export function LibraryPageDoor(props) {
  const [state, setState] = useState(Page ? "ready" : "wait");
  const headRef = useRef(null);
  useEffect(() => {
    if (state !== "wait") return undefined;
    let on = true;
    headRef.current?.focus({ preventScroll: true });
    loadLibrary().then(() => on && setState("ready"), () => on && setState("failed"));
    return () => { on = false; };
  }, [state]);
  if (state === "ready") return <Page {...props} />;
  return (
    <main className="libpage" aria-labelledby="lib-h">
      <button type="button" className="linkbtn libback" onClick={props.onBack}><Icon name="chevron" size={16} className="libback-ico" />{C.back}</button>
      <h1 className="disp" id="lib-h" tabIndex={-1} ref={headRef}>{C.title}</h1>
      <p className="libtext" role="status">{state === "failed" ? C.failed : C.opening}</p>
      {state === "failed" && <button type="button" className="ghostbtn" onClick={() => setState("wait")}>{C.retry}</button>}
    </main>
  );
}

/** You → Help & about: the way in, beside Learn. */
export function LibraryEntryCard({ onOpen }) {
  return (
    <Card id="you-library" tint="mind" icon="book" eyebrow={C.title} title={C.entryTitle} level={2} className="youlibrary">
      <p className="hint">{C.entryLead}</p>
      <button type="button" className="ghostbtn youshopgo" onClick={onOpen}>{C.entryOpen}<Icon name="arrow-right" size={16} /></button>
    </Card>
  );
}
