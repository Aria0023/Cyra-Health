import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Card } from "./ui/index.js";
import Details from "./Details.jsx";
import Switch from "./ui/Switch.jsx";
import Icon from "./Icon.jsx";
import { SHOP_COPY as C, SHOP_PAGE_COPY as P, AFFILIATE_LINE, TONE_LABEL, AVAIL_LABEL, CATEGORY_ICON, relFor, groupByBrand, brandsOf, monogram, brandHue } from "../lib/shop.js";
import { itemsIn, itemsOf } from "../lib/shopCatalog.js";
import { isNative } from "../lib/native.js";
import { openExternal } from "../lib/links.js";
import { TAP_COPY } from "../lib/shopTaps.js";
import { HERO_COPY as H, heroPicks, savedItems } from "../lib/shopPhase.js";

/* Shop by need (Task C, 2026-11-14; its own page since 2026-11-15, docs/plans/plans-shop-page.md Task 3 and the owner's
   design update). A full-screen page under the current tab (#/shop, and the old #/care and #/shelf), opened from the
   header's bag button on the five main tabs, a single entry card on You, and the quiet contextual links (ShopLink, through
   ShopContext, with the right category preselected). Back returns to where she came from.
   The page: a hero band (a soft wash of the stage primary) with the h1 (focused on open), one line and a "By need / By
   brand" switch, then one horizontal chip
   scroller (needs, hers first, lib/shop.js shopCategories; or "All brands" and each brand with its monogram), then the
   products grouped by brand: a band in the brand's own hue (lib/constants.js SHOP_HUES, apart from the stage palettes
   and the data-viz ramps: monogram tile, the brand, its type, one line about it) over its cards: on phones a horizontal
   snap list when a brand has 2+ products (the next card peeks), on wide screens a 2–4 column grid. Each card: an image
   only where the owner placed a licensed one (src/config/shop-images.json), otherwise a calm placeholder; where it comes
   from and the owner's price when there is one; the name, what it covers, why, "Sold by", the evidence pill; "Visit
   <brand>" and "Learn more" (evidence, price note, sources). "Affiliate link" and the commission line only where
   src/config/affiliates.json has a link. Nothing here adds anything about her to a link.
   2026-11-19 (docs/plans/tracking-reports.md Task 1): opening a product ("Visit <brand>" or the picture) calls onTap(id),
   App.jsx's anonymous tap count (lib/shopTaps.js: the product id only, never awaited; nothing in a build without a
   server or with her switch off). `taps` says whether a tap can be sent, so the footer's sentences stay true.
   2026-11-15 (partner portal, Task 3): the page draws `shop` (lib/shopCatalog.js), the published catalog downloaded from
   the server when the build has one, else the bundled catalog; both have the same shape, so the page is the same.
   2026-12-24 (lib/shopPhase.js): "By need" opens on "For you": a hero card "For this part of your cycle" (the Home ring's
   own line, 2–3 picks chosen on this phone from the cycle estimate, or a stage hero where there is no estimate to
   follow), her Saved shelf when she has hearted something, then one swipe shelf per need, hers first, each with "See
   all" (the full list for that need, as before). Every card has a heart (record key shopSaved, on this device and in
   her encrypted backup; never sent). The shelves are CSS scroll-snap only: no script, no autoplay, nothing to pause. */
export const ShopContext = createContext(null);

/** A quiet link to one category ("Don't have a device? See options"); renders nothing when the shop is off. */
export function ShopLink({ category, label }) {
  const open = useContext(ShopContext);
  if (!open) return null;
  return <button type="button" className="linkbtn shoplink" data-shop={category} onClick={() => open.openCategory(category)}><Icon name="bag" size={14} />{label}</button>;
}

/** The brand's monogram tile (decorative: the brand's name is always written beside it). info: the catalog's brand entry. */
export const Monogram = ({ brand, info = null, size = "sm" }) => (
  <span className={`shopmono ${size}`} data-hue={info?.hue || brandHue(brand)} aria-hidden="true">{info?.mono || monogram(brand)}</span>
);

/** The heart: saves a product to her list on this phone. */
function Heart({ item, saved, onSave, className = "" }) {
  if (!onSave) return null;
  const on = saved.includes(item.id);
  return <button type="button" className={`shopheart ${on ? "on" : ""} ${className}`} aria-pressed={on} aria-label={on ? H.unsave(item.name) : H.save(item.name)} data-heart={item.id} onClick={() => onSave(item.id)}><Icon name="heart" size={20} /></button>;
}

/** The small ring beside the hero's line: decorative, in the stage's own UI colours (not a data ramp). */
const MiniRing = ({ part = 0.6 }) => (
  <svg className="shopring" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <circle className="shopring-track" cx="32" cy="32" r="25" fill="none" strokeWidth="7" />
    <circle className="shopring-arc" cx="32" cy="32" r="25" fill="none" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${Math.round(157 * part)} 157`} transform="rotate(-90 32 32)" />
    <circle className="shopring-dot" cx="32" cy="7" r="4.5" transform={`rotate(${Math.round(360 * part)} 32 32)`} />
  </svg>
);

/** One of the hero's picks: the same facts and the same link as the product's card, smaller. */
function PickCard({ item, brands, onTap, saved, onSave }) {
  const link = { href: item.href, affiliate: item.affiliate };
  const info = brands[item.brand] || null;
  const nameId = `shoppick-${item.id}`;
  const go = (e) => { onTap?.(item.id); if (isNative()) { e.preventDefault(); openExternal(link.href); } };
  return (
    <li className="shoppick" data-pick={item.id}>
      <div className="shoppick-top"><span className="shoppick-brand"><Monogram brand={item.brand} info={info} />{item.brand}</span><Heart item={item} saved={saved} onSave={onSave} /></div>
      <h3 className="sname" id={nameId}>{item.name}</h3>
      <p className="shopwhy">{item.why}</p>
      <p className="shoppills">
        {item.tone && <span className={`ev ev-${item.tone}`}><span className="sr-only">{TONE_LABEL[item.tone]}: </span>{item.ev}</span>}
        {link.affiliate && <span className="ppill affpill">{C.affiliate}</span>}
      </p>
      <a className="cta shopgo" href={link.href} target="_blank" rel={relFor(link)} aria-describedby={link.affiliate ? `${nameId}-aff` : undefined} onClick={go}>{C.open(item.brand)}<Icon name="arrow-right" size={14} /><span className="sr-only"> (opens in your browser)</span></a>
      {link.affiliate && <p className="rfoot" id={`${nameId}-aff`}>{AFFILIATE_LINE}</p>}
    </li>
  );
}

function HeroCard({ hero, picks, ...card }) {
  const part = hero.kind === "cycle" ? { menstrual: 0.1, follicular: 0.32, fertile: 0.5, luteal: 0.8, window: 0.95, later: 1 }[hero.state] : 0;
  return (
    <section className="shopfor" aria-labelledby="shopfor-h" data-hero={hero.kind} data-state={hero.state || "stage"}>
      <div className="shopfor-top">
        {hero.kind === "cycle" && <MiniRing part={part} />}
        <div className="shopfor-text">
          <p className="shopfor-eyebrow">{hero.eyebrow}</p>
          <h2 className="shopfor-h" id="shopfor-h">{hero.head}</h2>
          <p className="shopfor-sub">{hero.sub}</p>
        </div>
      </div>
      {picks.length > 0 && <ul className="shoppicks" aria-label={H.picksLab}>{picks.map((i) => <PickCard key={i.id} item={i} {...card} />)}</ul>}
      <p className="shopfor-trust"><Icon name="check" size={14} />{hero.trust}</p>
    </section>
  );
}

/** One swipe shelf: a heading, "See all" where there is a full list behind it, and the cards in a row. */
function Rail({ id, label, note = null, items, onAll = null, ...card }) {
  const hid = `shoprail-${id}`;
  return (
    <section className="shoprail" aria-labelledby={hid} data-rail={id}>
      <div className="shoprail-head">
        <h2 className="shoprail-h" id={hid}>{label}</h2>
        {onAll && <button type="button" className="linkbtn shopseeall" aria-label={H.seeAllOf(label)} onClick={onAll}>{H.seeAll}<Icon name="arrow-right" size={13} /></button>}
      </div>
      {note && <p className="hint shoprail-note">{note}</p>}
      <ul className="shopgrid multi" aria-labelledby={hid}>{items.map((i) => <ProductCard key={i.id} item={i} idp={`${id}-`} {...card} />)}</ul>
    </section>
  );
}

/** One product. Also drawn, unchanged, in a Library topic's Products part (components/Library.jsx). */
export function ProductCard({ item, brands, onTry, onTap, saved = [], onSave = null, idp = "" }) {
  const link = { href: item.href, affiliate: item.affiliate };
  const price = item.price;
  const img = item.image ? (item.image.url || `${import.meta.env.BASE_URL || "/"}${item.image.bundled}`) : null;
  const info = brands[item.brand] || null;
  const hue = info?.hue || brandHue(item.brand);
  const nameId = `shop-${idp}${item.id}`;
  const go = (e) => { onTap?.(item.id); if (isNative()) { e.preventDefault(); openExternal(link.href); } };
  // The picture opens the same page for a mouse or a finger; the "Visit" link below is the one a keyboard and a screen reader use.
  const goPic = () => { onTap?.(item.id); openExternal(link.href); };
  return (
    <li className="shopcard" data-item={item.id}>
      <div className="shopimg" data-hue={hue} onClick={goPic}>
        {img ? <img src={img} alt="" loading="lazy" referrerPolicy="no-referrer" /> : (
          <>
            <svg className="shopimg-blobs" viewBox="0 0 200 125" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
              <path className="b1" d="M150 -10c34 6 58 34 52 62s-40 40-70 30-44-40-34-64 22-34 52-28z" />
              <path className="b2" d="M20 90c22-10 52-2 60 18s-8 40-34 42-48-10-50-30 2-22 24-30z" />
              <circle className="b3" cx="40" cy="22" r="6" /><circle className="b3" cx="176" cy="104" r="4" />
            </svg>
            <span className="shopimg-ph" aria-hidden="true"><Icon name={CATEGORY_ICON[item.category] || "bag"} size={36} /></span>
          </>
        )}
        <span className="shopimg-brand" aria-hidden="true"><Monogram brand={item.brand} info={info} size="xs" />{item.brand}</span>
      </div>
      <Heart item={item} saved={saved} onSave={onSave} className="oncard" />
      <div className="shopcard-body">
        <p className="shopmeta" data-hue={hue}><span className="shopavail"><span className="shopdot" aria-hidden="true" />{AVAIL_LABEL[item.avail] || ""}</span>{price && <span className="shopprice">{price}</span>}</p>
        <h3 className="sname" id={nameId}>{item.name}</h3>
        {item.covers && <p className="shopcovers">{item.covers}</p>}
        <p className="shopwhy">{item.why}</p>
        <p className="shopsold">{P.soldBy(item.brand)}</p>
        <p className="shoppills">
          {item.tone && <span className={`ev ev-${item.tone}`}><span className="sr-only">{TONE_LABEL[item.tone]}: </span>{item.ev}</span>}
          {item.reviewed && <span className="ppill fit shopreviewed">{P.reviewed}</span>}
          {link.affiliate && <span className="ppill affpill">{C.affiliate}</span>}
        </p>
        <div className="shopacts">
          <a className="cta shopgo" href={link.href} target="_blank" rel={relFor(link)} aria-describedby={link.affiliate ? `${nameId}-aff` : undefined} onClick={go}>{C.open(item.brand)}<Icon name="arrow-right" size={14} /><span className="sr-only"> (opens in your browser)</span></a>
          {onTry && item.kind && <button type="button" className="linkbtn shoptry" aria-describedby={nameId} onClick={() => onTry(item)}>{C.tryIt}</button>}
        </div>
        <Details label={P.learnMore} describedBy={nameId}>
          {item.tone && <p className="shoplm-ev"><b>{TONE_LABEL[item.tone]}</b> · {item.ev}</p>}
          {item.description && <p className="shopdesc">{P.fromBrand(item.brand)} {item.description}</p>}
          <p className="hint">{price ? P.priceNote(item.brand) : P.noPrice}</p>
          {item.sources.length > 0 && <><p className="section-lab">Sources</p>
          <ul className="learnsrc">{item.sources.map((s) => <li key={s}>{s}</li>)}</ul></>}
        </Details>
        {link.affiliate && <p className="rfoot" id={`${nameId}-aff`}>{AFFILIATE_LINE}</p>}
      </div>
    </li>
  );
}

function BrandSection({ brand, items, ...card }) {
  const b = card.brands[brand] || {};
  const hid = `shopb-${monogram(brand).toLowerCase()}-${items[0].id}`;
  return (
    <section className="shopbrand" aria-labelledby={hid}>
      <div className="shopband" data-hue={b.hue || brandHue(brand)}>
        <Monogram brand={brand} info={card.brands[brand]} size="lg" />
        <div className="shopband-text">
          <h2 className="shopband-name" id={hid}>{brand}</h2>
          {b.tag && <p className="shopband-tag">{b.tag}</p>}
          {b.about && <p className="shopband-about">{b.about}</p>}
        </div>
      </div>
      <ul className={`shopgrid ${items.length > 1 ? "multi" : ""}`} aria-labelledby={hid}>{items.map((i) => <ProductCard key={i.id} item={i} {...card} />)}</ul>
    </section>
  );
}

/** The Shop page. shop: lib/shopCatalog.js (live or bundled); initial: a category id to preselect (a contextual link or
    #/shop/<category>); live: this build downloads the catalog from its server (the footer says what that request carries). */
export const RAIL_MAX = 6; // a shelf shows this many; "See all" opens the rest
export function ShopPage({ shop, categories, initial = null, allow = null, live = false, taps = false, tapsAsk = null, onTap = null, onTry = null, onBack, hero = null, saved = [], onSave = null }) {
  // null = "For you": the hero and the shelves. A need id = that need's full list (a contextual link opens straight on one).
  const firstCat = categories.some((c) => c.id === initial) ? initial : null;
  const [mode, setMode] = useState("need");
  const [cat, setCat] = useState(firstCat);
  const [brand, setBrand] = useState(null);
  const headRef = useRef(null);
  const listRef = useRef(null);
  const seeAll = (id) => { setCat(id); requestAnimationFrame(() => { window.scrollTo({ top: 0, behavior: "auto" }); listRef.current?.focus({ preventScroll: true }); }); };
  useEffect(() => { window.scrollTo({ top: 0, behavior: "auto" }); headRef.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { if (initial && categories.some((c) => c.id === initial)) { setMode("need"); setCat(initial); } }, [initial]); // eslint-disable-line react-hooks/exhaustive-deps
  const forYou = mode === "need" && cat == null;
  const items = mode === "need" ? (cat == null ? [] : itemsIn(shop, cat, { allow })) : itemsOf(shop, { brand, allow });
  const brands = brandsOf(itemsOf(shop, { allow }));
  const card = { brands: shop.brands, onTry, onTap, saved, onSave };
  const rails = forYou ? categories.map((c) => ({ ...c, items: itemsIn(shop, c.id, { allow }) })).filter((r) => r.items.length) : [];
  const kept = forYou ? savedItems(shop.items, saved, { allow }) : [];
  const catLabel = categories.find((c) => c.id === cat)?.label || "";
  return (
    <main className="shoppage" aria-labelledby="shop-h">
      <div className="shophero">
        <button type="button" className="linkbtn shopback" onClick={onBack}><Icon name="chevron" className="shopback-ico" size={16} />{P.back}</button>
        <h1 className="disp" id="shop-h" tabIndex={-1} ref={headRef}><span className="shophero-ico" aria-hidden="true"><Icon name="bag" size={20} /></span>{P.title}</h1>
        <p className="shoplead">{P.lead}</p>
        <div className="seg shopmode" role="group" aria-label={P.viewLab}>
          <button type="button" className={`mc ${mode === "need" ? "on" : ""}`} aria-pressed={mode === "need"} onClick={() => setMode("need")}>{P.byNeed}</button>
          <button type="button" className={`mc ${mode === "brand" ? "on" : ""}`} aria-pressed={mode === "brand"} onClick={() => setMode("brand")}>{P.byBrand}</button>
        </div>
      </div>
      {mode === "need" ? (
        <div className="shopchips" role="group" aria-label={P.needLab}>
          <button type="button" className={`mc shopchip ${cat == null ? "on" : ""}`} aria-pressed={cat == null} data-cat="for-you" onClick={() => setCat(null)}>{H.forYou}</button>
          {categories.map((c) => <button key={c.id} type="button" className={`mc shopchip ${cat === c.id ? "on" : ""}`} aria-pressed={cat === c.id} data-cat={c.id} onClick={() => setCat(c.id)}>{c.label}</button>)}
        </div>
      ) : (
        <div className="shopchips" role="group" aria-label={P.brandLab}>
          <button type="button" className={`mc shopchip ${brand == null ? "on" : ""}`} aria-pressed={brand == null} onClick={() => setBrand(null)}>{P.allBrands}</button>
          {brands.map((b) => <button key={b} type="button" className={`mc shopchip brandchip ${brand === b ? "on" : ""}`} aria-pressed={brand === b} data-brand={b} onClick={() => setBrand(b)}><Monogram brand={b} info={shop.brands[b]} />{b}</button>)}
        </div>
      )}
      {forYou ? (
        <>
          {hero && <HeroCard hero={hero} picks={heroPicks(shop.items, hero, { allow, fallback: categories })} brands={shop.brands} onTap={onTap} saved={saved} onSave={onSave} />}
          {kept.length > 0 && <Rail id="saved" label={H.saved} note={H.savedNote} items={kept} {...card} />}
          {rails.length ? rails.map((r) => <Rail key={r.id} id={r.id} label={r.label} items={r.items.slice(0, RAIL_MAX)} onAll={() => seeAll(r.id)} {...card} />) : <p className="hint">{P.noneHere}</p>}
        </>
      ) : (
        <>
          {mode === "need" && <h2 className="shoplist-h" tabIndex={-1} ref={listRef}>{catLabel}</h2>}
          {items.length ? groupByBrand(items).map((g) => <BrandSection key={g.brand} brand={g.brand} items={g.items} {...card} />) : <p className="hint">{P.noneHere}</p>}
        </>
      )}
      <footer className="shopfoot">
        <h2 className="shopfoot-h">{P.footHead}</h2>
        <p className={`rfoot shopfoot-short${taps ? " shoptaps" : ""}`}>{P.footShort(taps)}</p>
        {/* 2026-11-25 (critique-fixes Task 3): the tap count is opt-in; the footer offers its switch once, quietly. */}
        {tapsAsk && (
          <div className="modrow shoptapask">
            <p className="rfoot" id="shoptap-q">{TAP_COPY.ask}</p>
            <div className="modrow-main"><div className="modinfo"><b id="shoptap-n">{TAP_COPY.switchName}</b></div>
              <Switch checked={!!tapsAsk.on} onChange={tapsAsk.set} labelledBy="shoptap-n" describedBy="shoptap-q" /></div>
          </div>
        )}
        <Details>
          <p className="rfoot">{P.footMatched(taps)}</p>
          <p className="rfoot shopfoot-cycle">{P.footCycle}</p>
          <p className="rfoot shopfoot-saved">{P.footSaved}</p>
          {live && <p className="rfoot">{P.footList}</p>}
          {taps && <p className="rfoot">{TAP_COPY.foot}</p>}
          <p className="rfoot">{C.privacy}</p>
        </Details>
        <p className="rfoot">{C.notAdvice}</p>
      </footer>
    </main>
  );
}

/** You → one distinct entry card that opens the page. */
export function ShopEntryCard({ onOpen, taps = false }) {
  return (
    <Card id="you-shop" tint="patterns" icon="bag" eyebrow={C.eyebrow} title={P.entryLine} level={2} className="youshop" tabIndex={-1}>
      <p className="hint">{C.lead(taps)}</p>
      <button type="button" className="ghostbtn youshopgo" onClick={onOpen}>{P.entryTitle}<Icon name="arrow-right" size={16} /></button>
    </Card>
  );
}

/** The one-time hint under the header's Shop pill: a small note with an arrow, in the page flow (it covers nothing and
    never traps focus); "Got it" closes it and hands focus to the pill. No animation, so reduced motion needs nothing. */
export function ShopCoach({ onClose }) {
  return (
    <aside className="shopcoach" aria-label={P.coachLab}>
      <p id="shop-coach-t"><Icon name="bag" size={14} />{P.coach}</p>
      <button type="button" className="linkbtn" onClick={onClose}>{P.coachOk}</button>
    </aside>
  );
}
