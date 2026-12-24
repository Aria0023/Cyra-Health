import { useEffect, useRef, useState } from "react";
import { Card, IBadge, QuickTile } from "./ui/index.js";
import Details from "./Details.jsx";
import Icon from "./Icon.jsx";
import { ProductCard } from "./Shop.jsx";
import { SHOP_COPY, SHOP_PAGE_COPY } from "../lib/shop.js";
import { OGL_URL, WEEK_COPY } from "../lib/pregWeeks.js";
import { openExternal } from "../lib/links.js";
import { isNative } from "../lib/native.js";
import { learnOf } from "../lib/learn.js";
import { LIBRARY_COPY as C, PARTS, grouped, tagsOf, searchTitles, topicLog, logWords, fromLog, toolsFor, productsFor } from "../lib/library.js";
import { topicsFor } from "../lib/library/topics.js";

/* The Library (2026-12-24, spec §3.5r, lib/library.js, topics in lib/library/): the index of her stage's topics and the topic page. A full page
   over the current tab, like the Shop, opened from You → Help & about beside Learn through components/LibraryDoor.jsx. The five tabs stay where they are.
   The topic page: a hero (the way back, title, one line, "In your log", three actions), one segmented control whose five
   parts show one at a time (a real tablist: arrows, Home and End move and select), a line that is there on every part
   and jumps to "When to see a clinician", and the folded sources.
   Everything here is bundled text and her own on-device log. Nothing is requested, counted or saved; a source or product
   link opens in her browser only on her tap, with nothing about her in it. */

const Search = () => <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M16.5 16.5L21 21" /></svg>;
const Back = ({ label, onClick }) => <button type="button" className="linkbtn libback" onClick={onClick}><Icon name="chevron" size={16} className="libback-ico" />{label}</button>;

/** The ring beside the words: one mark a day, the logged period as the arc, a dot on each day with the symptom, today as
    an open ring. The stage's own UI colours, not a data ramp; decorative, because the text beside it says it all. */
function LogRing({ len, period, days = [], today = null, big, small }) {
  const n = Math.max(period, len, ...days), at = (d) => { const a = ((d - 1) / n) * 2 * Math.PI - Math.PI / 2; return { cx: 60 + 47 * Math.cos(a), cy: 60 + 47 * Math.sin(a) }; };
  const L = 2 * Math.PI * 47, arc = period > 0 ? (L * Math.max(period - 1, 0.01)) / n : 0;
  return (
    <svg className="libring" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <circle className="libring-track" cx="60" cy="60" r="47" />
      {Array.from({ length: n }, (_, i) => i + 1).filter((d) => d > period).map((d) => <circle key={d} className="libring-day" {...at(d)} r="1.2" />)}
      {period > 0 && <circle className="libring-arc" cx="60" cy="60" r="47" strokeDasharray={`${arc} ${L}`} transform="rotate(-90 60 60)" />}
      {days.map((d) => <circle key={d} className="libring-dot" {...at(d)} r="3.4" />)}
      {today != null && <circle className="libring-today" {...at(today)} r="6" />}
      {big && <text className="libring-big" x="60" y="61" textAnchor="middle">{big}</text>}
      {small && <text className="libring-small" x="60" y="76" textAnchor="middle">{small}</text>}
    </svg>
  );
}

/** The ring's length and arc: her cycle with the logged period on it, or the last 30 days with no arc. */
const ringOf = (log, entries) => (log.recent ? { len: log.len, period: 0 } : { len: entries.pred?.center || 28, period: log.len });

function Tags({ tags }) {
  return <span className="libtags">{tags.map((g, i) => <span key={g} className={`libtag ${i ? "" : "first"}`}>{g}</span>)}</span>;
}

function Notes({ notes, onLearn }) {
  return (
    <ul className="learnlist">
      {notes.map((e) => <li key={e.id}><button type="button" className="learnrow" aria-haspopup="dialog" data-learn={e.id} onClick={() => onLearn(e.id)}><span>{e.title}</span><Icon name="arrow-right" size={14} /></button></li>)}
    </ul>
  );
}

function LibraryIndex({ stage, stageName, topics, entries, explainers, productsOf, onOpen, onLearn, onBack, back }) {
  const [q, setQ] = useState("");
  const headRef = useRef(null);
  const notes = stage ? explainers : [];
  const shown = searchTitles(topics, q), shownNotes = searchTitles(notes, q);
  const lead = stage && !q.trim() ? fromLog(topics, entries) : null;
  // Opened: the heading. Back from a topic: the row she came from.
  useEffect(() => {
    const row = back ? document.getElementById(`lib-row-${back}`) : null;
    if (row) { row.scrollIntoView({ block: "center" }); row.focus({ preventScroll: true }); return; }
    window.scrollTo({ top: 0, behavior: "auto" }); headRef.current?.focus({ preventScroll: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const n = shown.length + shownNotes.length;
  return (
    <main className="libpage" aria-labelledby="lib-h">
      <Back label={C.back} onClick={onBack} />
      {stage && <p className="eyebrow">{stageName}</p>}
      <h1 className="disp" id="lib-h" tabIndex={-1} ref={headRef}>{C.title}</h1>
      <p className="libsum">{C.lead}</p>
      {!stage ? <Card tint="you"><p className="libtext">{C.quiet}</p></Card> : (
        <>
          <div className="libsearch" role="search">
            <Search />
            <input type="search" aria-label={C.search} placeholder={C.search} value={q} autoComplete="off" enterKeyHint="search" onChange={(e) => setQ(e.target.value)} />
          </div>
          <p className="sr-only" role="status">{q.trim() ? (n ? C.found(n) : C.none) : ""}</p>
          {lead && (
            <Card tint="mind" className="libfromlog" aria-labelledby="lib-from-t">
              <div className="libown">
                <LogRing {...ringOf(lead.log, entries)} days={lead.today ? [] : lead.log.days} today={lead.today} big={lead.today ? `Day ${lead.today}` : logWords(lead.topic, lead.log).big} small={lead.today ? lead.of : logWords(lead.topic, lead.log).small} />
                <div className="libown-text">
                  <p className="eyebrow">{C.fromLog}</p>
                  <h2 id="lib-from-t">{lead.topic.title}</h2>
                  <p>{lead.text}</p>
                  <button type="button" className="linkbtn libopen" aria-describedby="lib-from-t" onClick={() => onOpen(lead.topic.id)}>{C.openTopic}</button>
                </div>
              </div>
            </Card>
          )}
          {grouped(shown).map((g) => (
            <Card key={g.id} tint={g.tint} title={g.title} level={2}>
              <ul className="librows">
                {g.topics.map((t) => (
                  <li key={t.id}>
                    <button type="button" id={`lib-row-${t.id}`} className="librow" onClick={() => onOpen(t.id)}>
                      <IBadge icon={t.icon} tint={g.tint} />
                      <span className="librow-text"><b>{t.title}</b><Tags tags={tagsOf(t, productsOf(t).length)} /></span>
                      <Icon name="arrow-right" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
          {q.trim() && n === 0 && <p className="libtext" aria-hidden="true">{C.none}</p>}
          {shownNotes.length > 0 && (
            <Card tint="patterns" title={C.explainers} level={2} className="libnotes">
              <p className="hint">{C.explainersLead}</p>
              <Notes notes={shownNotes} onLearn={onLearn} />
            </Card>
          )}
        </>
      )}
    </main>
  );
}

function Source({ s }) {
  const opens = isNative() ? "opens in your browser" : "opens in a new tab";
  const ext = (url, text) => <a className="linkbtn" href={url} target="_blank" rel="noopener noreferrer" aria-label={`${text} (${opens})`} onClick={(e) => { e.preventDefault(); openExternal(url); }}>{text}</a>;
  return s.ogl
    ? <li><b>{s.title}</b><span>{WEEK_COPY.sizeCredit} {s.year[0].toUpperCase() + s.year.slice(1)}.</span>{ext(OGL_URL, WEEK_COPY.sizeLicence)}</li>
    : <li>{ext(s.url, s.title)}<span>{s.org}, {s.year}</span></li>;
}

function TopicPage({ topic, stage, readings, tab, setTab, entries, products, shop, onGo, onLearn, onBack }) {
  const headRef = useRef(null), barRef = useRef(null), seeRef = useRef(null), jump = useRef(false);
  const parts = PARTS, notes = topic.learn.map(learnOf).filter(Boolean);
  const on = parts.some((p) => p.id === tab) ? tab : parts[0].id;
  const v = topicLog(topic, entries), w = v ? logWords(topic, v) : null;
  useEffect(() => { window.scrollTo({ top: 0, behavior: "auto" }); headRef.current?.focus({ preventScroll: true }); }, []);
  // The bar gets its backing only while it is stuck to the top (barRef, just above it, has left the screen).
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || !barRef.current) return undefined;
    const o = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top <= 0));
    o.observe(barRef.current);
    return () => o.disconnect();
  }, []);
  const pick = (id) => {
    setTab(id);
    // the bar is stuck to the top of a long part: start the next one at its beginning
    requestAnimationFrame(() => { const at = barRef.current; if (at && at.getBoundingClientRect().top < 0) at.scrollIntoView({ block: "start" }); });
  };
  const onKey = (e) => {
    const i = parts.findIndex((p) => p.id === on), n = parts.length;
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (to == null) return;
    e.preventDefault(); pick(parts[to].id); document.getElementById(`lib-tab-${parts[to].id}`)?.focus({ preventScroll: true });
  };
  const seeHelp = () => { jump.current = true; if (on === "helps") toHelp(); else setTab("helps"); };
  const toHelp = () => { jump.current = false; seeRef.current?.scrollIntoView({ block: "start" }); seeRef.current?.focus({ preventScroll: true }); };
  useEffect(() => { if (jump.current && on === "helps") toHelp(); }, [on]);
  const panel = (id, children) => <div key={id} role="tabpanel" id={`lib-part-${id}`} aria-labelledby={`lib-tab-${id}`} tabIndex={0} hidden={on !== id} className="libpart">{children}</div>;
  const see = topic.seeClinician, own = see.own || see.now.length;
  return (
    <main className="libpage" aria-labelledby="lib-h">
      <Card tint="mind" className="libhero" aria-labelledby="lib-h">
        <Back label={C.title} onClick={onBack} />
        <h1 className="disp" id="lib-h" tabIndex={-1} ref={headRef}>{topic.title}</h1>
        <p className="libsum">{topic.summary}</p>
        {w && (
          <div className="libown" data-log={v.state}>
            {v.state === "days" && <LogRing {...ringOf(v, entries)} days={v.days} big={w.big} small={w.small} />}
            <div className="libown-text"><p className="eyebrow">{C.inLog}</p><h2>{w.head}</h2><p>{w.text}</p></div>
          </div>
        )}
        <div className="libacts">{topic.quick.map((a) => <QuickTile key={a.target} icon={a.icon} label={a.label} data-target={a.target} onClick={() => onGo(a.target)} />)}</div>
      </Card>
      <div ref={barRef} className="libbar-at" />
      <div className={`libbar ${stuck ? "stuck" : ""}`}>
        <div className="seg subseg libseg" role="tablist" aria-label={C.partsLab} onKeyDown={onKey}>
          {parts.map((p) => <button key={p.id} type="button" role="tab" id={`lib-tab-${p.id}`} className={`mc ${on === p.id ? "on" : ""}`} aria-selected={on === p.id} aria-controls={`lib-part-${p.id}`} tabIndex={on === p.id ? 0 : -1} onClick={() => pick(p.id)}>{p.label}</button>)}
        </div>
      </div>
      <p className="libhelp">{topic.help.ask} <button type="button" className="linkbtn" onClick={seeHelp}>{topic.help.link}</button></p>
      {panel("talk", <Card tint="patterns" icon="book" title={C.talkTitle} level={2}>{topic.talk.map((p) => <p key={p} className="libtext">{p}</p>)}{notes.length > 0 && <div className="libmore"><h3>{C.explainers}</h3><Notes notes={notes} onLearn={onLearn} /></div>}</Card>)}
      {panel("points", (
        <Card tint="body" icon="check" eyebrow={C.pointsEye} title={C.pointsTitle(topic.points.length)} level={2}>
          <ul className="libpoints">{topic.points.map((p) => <li key={p}><Icon name="check" size={18} /><span>{p}</span></li>)}</ul>
        </Card>
      ))}
      {panel("helps", (
        <Card tint="you" icon="heart" eyebrow={C.helpsEye} title={C.helpsTitle} level={2}>
          <ul className="libhelps">{topic.helps.map((h) => <li key={h.title}><span className={`ev ev-${h.tone}`}>{h.label}</span><h3>{h.title}</h3><p>{h.body}</p></li>)}</ul>
          <p className="libfoot">{C.labels}</p>
          <div className="libsee">
            <h3 tabIndex={-1} ref={seeRef}>{C.seeTitle}</h3>
            <h4>{C.seeSoon}</h4><ul>{see.soon.map((x) => <li key={x}>{x}</li>)}</ul>
            <h4>{C.seeNow}</h4><ul>{see.now.slice(0, own).map((x) => <li key={x}>{x}</li>)}</ul>
            {own < see.now.length && <><h4 className="libalso">{C.seeAlso}</h4><ul>{see.now.slice(own).map((x) => <li key={x}>{x}</li>)}</ul></>}
          </div>
        </Card>
      ))}
      {panel("tools", (
        <Card tint="mind" icon="sparkle" eyebrow={C.toolsEye} title={C.toolsTitle} level={2}>
          <ul className="libtools">
            {toolsFor(topic, stage, { readings }).map((t) => (
              <li key={t.title}>
                <button type="button" className="libtool" data-target={t.target} onClick={() => onGo(t.target)}>
                  <span className="libtool-ico" data-tint={t.tint} aria-hidden="true"><Icon name={t.icon} size={18} /></span>
                  <span className="libtool-text"><span className="libtool-tab">{t.tab}</span><b>{t.title}</b><span>{t.line}</span></span>
                  <Icon name="arrow-right" size={16} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ))}
      {panel("products", (
        <Card tint="body" icon="bag" eyebrow="Products" title={C.productsTitle} level={2}>
          {!products.length ? <p className="libtext">{C.noProducts}</p> : (
            <>
              <ul className="shopgrid">{products.map((i) => <ProductCard key={i.id} item={i} idp="lib-" brands={shop.brands} onTap={shop.onTap} onTry={shop.onTry} saved={shop.saved} onSave={shop.onSave} />)}</ul>
              <p className="libfoot">{SHOP_PAGE_COPY.footShort(shop.taps)}</p>
              <p className="libfoot">{SHOP_COPY.notAdvice}</p>
            </>
          )}
        </Card>
      ))}
      <Card tint="patterns" className="libsources">
        <Details label={C.sources}><ul>{topic.sources.map((s) => <Source key={`${s.title}${s.org}`} s={s} />)}</ul></Details>
        <p className="libchecked">{C.checked(topic.checked)}</p>
        <p className="libfoot">{C.foot}</p>
      </Card>
    </main>
  );
}

/** open: { topic, tab, from? } (App.jsx libPage). stage: lib/library.js libraryStage, or null while she has not chosen what
    to follow after a pregnancy ended. pcos, meno: showsFor's. readings: the Glucose card has something to show. entries: { sorted, starts, todayIso, pred, lens, pcosDays,
    labs } (topicLog). shop: null with the Shop off. */
export function LibraryPage({ open, setOpen, stage, pcos = false, meno = false, readings = false, stageName, entries, explainers, onLearn, shop, onGo, onBack }) {
  const topics = stage ? topicsFor(stage, { pcos, meno }) : [];
  // The Shop's entries for her stage, in the topic's order. A catalogue image that lives on the server is left out here.
  const productsOf = (t) => (shop ? productsFor(t, shop.items, stage, { pcos }).map((i) => (i.image?.url ? { ...i, image: null } : i)) : []);
  const topic = topics.find((t) => t.id === open.topic);
  if (topic) {
    return <TopicPage key={topic.id} topic={topic} stage={stage} readings={readings} tab={open.tab} setTab={(tab) => setOpen((o) => (o ? { ...o, tab } : o))} entries={entries} products={productsOf(topic)} shop={shop} onGo={onGo} onLearn={onLearn} onBack={() => setOpen({ topic: null, tab: null, from: topic.id })} />;
  }
  return <LibraryIndex stage={stage} stageName={stageName} topics={topics} entries={entries} explainers={explainers} productsOf={productsOf} back={open.from || null} onOpen={(id) => setOpen({ topic: id, tab: null })} onLearn={onLearn} onBack={onBack} />;
}
