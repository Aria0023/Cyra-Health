import { useEffect, useLayoutEffect, useState } from "react";
import Shell from "../components/Shell.jsx";
import Icon from "../components/Icon.jsx";
import { Card, IBadge, QuickTile, StepRail, Ring, TwoBar, Chip, NavPill, Sheet, EmptyNote } from "../components/ui/index.js";
import { stagePalettes, vizVars } from "../lib/constants.js";
import { paletteFor, paletteVars, applyDocumentScheme, SYSTEM_DARK_QUERY, STYLES, cleanStyle } from "../lib/appearance.js";
import AutoTrackedCard from "../components/AutoTrackedCard.jsx";
import ProSheet from "../components/ProSheet.jsx";
import ProviderReport from "../components/ProviderReport.jsx";
import PregWeekCard from "../components/PregWeekCard.jsx";
import { reportModel } from "../lib/providerReport.js";
import { visitModel } from "../lib/visitReport.js";
import AffectingCard from "../components/patterns/AffectingCard.jsx";
import { affectingModel } from "../lib/affecting.js";
import { insightsDemo } from "./insightsDemo.js";
import { AskSoliaCard, WriteUpHomeCard } from "../components/ai/AiParts.jsx";
import { MealPhotosCard } from "../components/ai/MealPhoto.jsx";
import { storeFor } from "../lib/purchase.js";

/* A pretend store for the Pro sheet preview (dev gallery only): the store's answers in the shape RevenueCat gives them,
   with the owner's US prices. Nothing is bought, charged or sent. */
const demoPkg = (type, id, priceString, price) => ({ identifier: `$rc_${type.toLowerCase()}`, packageType: type, product: { identifier: id, priceString, price,
  // the yearly product's 7-day free trial, as App Store Connect sets it up (lib/plans.js storeTrialDays reads it)
  ...(type === "ANNUAL" ? { introPrice: { price: 0, priceString: "Free", periodUnit: "DAY", periodNumberOfUnits: 7, cycles: 1 } } : {}) } });
const DEMO_PLUGIN = {
  configure: async () => {},
  getCustomerInfo: async () => ({ customerInfo: { entitlements: { active: {} } } }),
  getOfferings: async () => ({ current: { availablePackages: [demoPkg("MONTHLY", "solia_pro_monthly", "$9.95", 9.95), demoPkg("ANNUAL", "solia_pro_annual", "$45.95", 45.95)] },
    // a promotion's own offering (portal subscriptions Task 3): a yearly product whose store offer is a 1-month free trial
    all: { spring_demo: { identifier: "spring_demo", availablePackages: [{ identifier: "$rc_annual", packageType: "ANNUAL", product: { identifier: "solia_pro_annual_spring", priceString: "$89.99", price: 89.99, introPrice: { price: 0, priceString: "Free", periodUnit: "MONTH", periodNumberOfUnits: 1, cycles: 1 } } }] } } }),
  logIn: async () => ({ customerInfo: { entitlements: { active: {} } }, created: false }),
  logOut: async () => ({ customerInfo: { entitlements: { active: {} } } }),
  isAnonymous: async () => ({ isAnonymous: true }),
  presentCodeRedemptionSheet: async () => {},
  getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id, i) => ({ identifier: id, priceString: ["$1.99", "$4.99", "$9.99"][i], price: [1.99, 4.99, 9.99][i] })) }),
  purchasePackage: async () => { throw Object.assign(new Error("demo"), { userCancelled: true, code: "1" }); },
  purchaseStoreProduct: async () => { throw Object.assign(new Error("demo"), { userCancelled: true, code: "1" }); },
  restorePurchases: async () => ({ customerInfo: { entitlements: { active: {} } } }),
};
const DEMO_STORE = storeFor({ platform: "ios", plugin: DEMO_PLUGIN, apiKey: "demo" });
/* A pretend promotion, as the portal would publish it (lib/promos.js); its prices come from the pretend store's offering. */
const DEMO_PROMO = Object.freeze({ id: "promo_demo01", offeringId: "spring_demo", platforms: ["ios", "android", "web"], audience: { who: "everyone", stages: [] }, startsAt: "2026-01-01T00:00:00.000Z", endsAt: "2099-01-01T00:00:00.000Z", banner: { title: "A calmer start to spring", body: "A longer free trial on the yearly plan, for a little while." } });
import { localDay, seed, insights, predict, addDays, cycleStarts } from "../lib/engine.js";
import { demoRows } from "../lib/signalsFixtures.js";
import { signalsFor } from "../lib/autoTracked.js";
import { CycleWheelDial, CycleWheelPanel, CycleWheelGhost } from "../components/CycleWheel.jsx";
import { HERO_COPY } from "../lib/home.js";
import { wheelModel, wheelLines } from "../lib/cycleWheel.js";

/* The cycle wheel on made-up logs (the Home hero ring): `lens` are past cycle lengths oldest first, `day` is today's
   cycle day, `pick` a day selected on the wheel. Built with the same insights() and predict() the app uses. */
function wheelDemo({ lens, day, periodLen = 5, pick = null }) {
  const today = localDay();
  const starts = [addDays(today, -(day - 1))];
  for (const l of lens.slice().reverse()) starts.unshift(addDays(starts[0], -l));
  const flows = ["med", "heavy", "med", "light", "light", "light"];
  const days = [];
  starts.forEach((st, i) => { for (let k = 0; k < periodLen; k++) { const d = addDays(st, k); if (d <= today) days.push({ date: d, period: true, flow: flows[k], sym: {} }); } if (i === starts.length - 1) for (let k = periodLen + 1; k < day; k += k % 3 === 0 ? 1 : 2) days.push({ date: addDays(st, k), sym: { crm: 1 } }); });
  const pred = predict(insights(days, ["crm"], today), null, { today, stage: "periods" });
  const model = pred ? wheelModel({ pred, days, todayIso: today }) : null;
  return model ? { model, lines: wheelLines(model, pred), phase: `${pred.phase} phase`, pick } : null;
}
const WHEEL_DEMOS = [
  ["mid", "Mid-cycle (28 days, day 13)", { lens: [28, 27, 29, 28], day: 13 }],
  ["luteal", "Luteal (28 days, day 24)", { lens: [28, 27, 31, 26], day: 24 }],
  ["period", "On her period (day 2)", { lens: [28, 29, 28], day: 2, periodLen: 5 }],
  ["late", "Later than her usual range (day 36)", { lens: [28, 27, 29, 28], day: 36 }],
  ["picked", "A day selected (day 9)", { lens: [28, 27, 29, 28], day: 20, pick: 9 }],
  ["short", "A 21-day cycle (day 10)", { lens: [21, 22, 21, 21], day: 10, periodLen: 4 }],
  ["long", "A 45-day cycle (day 30)", { lens: [45, 44, 46, 45], day: 30 }],
];
function WheelDemo({ id, title, args }) {
  const [demo] = useState(() => wheelDemo(args));
  const [sel, setSel] = useState(args.pick);
  if (!demo) return null;
  const day = sel != null && sel >= 1 && sel <= demo.model.len ? sel : demo.model.today;
  return (
    <section className="v2card dgwheel" id={id} aria-labelledby={`${id}-h`}>
      <h3 id={`${id}-h`} className="section-lab">{title}</h3>
      <div className="homehero" data-kind="cycle">
        <div className="herofig herofig-wheel"><CycleWheelDial model={demo.model} sel={day} onSel={setSel} center={`Day ${demo.model.today}`} sub={demo.phase} /></div>
        <CycleWheelPanel model={demo.model} lines={demo.lines} sel={day} onSel={setSel} onOpenDay={() => {}} />
      </div>
    </section>
  );
}

/* The design-system gallery (calm R1): every v2 component in the stage accent picked here, light or dark. Present
   only in a build whose VITE_FEATURES names devGallery (or "all"): main.jsx imports this file behind the build-time
   __CYRA_DEV_GALLERY__ constant. It reads nothing from storage, writes nothing and sends nothing; all figures are
   illustrative. Deep links for the axe and screenshot passes: #/dev/ui?stage=cycle|ttc|peri|preg|meno&scheme=light|dark&style=soft|mono. */
export const GALLERY_STAGES = [
  ["cycle", "My Cycle", "periods", "My Cycle"],
  ["ttc", "Trying to conceive", "periods", "Trying to Conceive"],
  ["peri", "Perimenopause", "peri", "Perimenopause"],
  ["preg", "Pregnancy", "preg", "Pregnancy"],
  ["meno", "Menopause & beyond", "peri", "Menopause"],
];
const TABS = [{ id: "home", label: "Home", icon: "home" }, { id: "body", label: "Body", icon: "body" }, { id: "mind", label: "Mind", icon: "mind" }, { id: "patterns", label: "Patterns", icon: "patterns" }, { id: "you", label: "You", icon: "user" }];
const LOG_ITEMS = [["pulse", "Symptoms"], ["drop", "Period"], ["moon", "Sleep"], ["smile", "Mood"], ["move", "Move"], ["pill", "Meds"], ["note", "Note"]];
const BARS = [2, 3, 2, 4, 3, 1, 2, 3, 4, 4, 2, 3, 1, 2];
const row = (metric, label, word, phrase, extra = {}) => ({ metric, label, word, phrase, phase: "luteal", also: [], note: null, present: true, ...extra });
/* A small made-up log for the detailed report card (the demo seed's 75 days and one item she is trying). */
const DETAIL_DEMO = { days: seed(), stage: "peri", stageName: "Perimenopause", meds: [{ id: 1, name: "Magnesium", kind: "supp", started: "2026-10-01" }] };
const AFF_IDS = ["crm", "hda", "blo", "mood", "ten", "acn", "bak", "nau", "cra", "lib", "eng"];
const affDemoInput = () => insightsDemo(localDay());
/* Made-up device nights for the visit report's Device findings (2026-12-22): shaped to the demo log's own period starts,
   with a few nights pushed over the stated thresholds so the card has something to list. `quiet` leaves them as they are. */
const deviceDemo = (days, quiet = false) => {
  const today = localDay();
  const rows = demoRows({ fromIso: addDays(today, -150), toIso: today, stage: "periods", starts: cycleStarts(days) }).map((r, i) => (quiet ? r : i % 23 === 6 ? { ...r, rhr: 104 + (i % 5) } : i % 29 === 11 ? { ...r, hrv: 17, sleep: 38 } : r));
  const sg = signalsFor({ rows, sources: {}, skips: quiet ? {} : { [addDays(today, -9)]: "travel" }, days, demo: true });
  return { device: { nightly: sg.nightly, table: sg.table, skips: quiet ? {} : { [addDays(today, -9)]: "travel" } }, wear: rows.map(({ date, rhr, temp }) => ({ date, rhr, temp })) };
};
// The visit report's carried-over inputs, all made up: a first name, typed lab values, a saved AI write-up, the 30-day
// tables with meal-note counts, and the Pro month-by-month pages (PCOS on).
const DEMO_LABS = [{ id: "l1", kind: "fglu", value: 92, unit: "mg/dL", date: "2026-11-02" }, { id: "l2", kind: "hba1c", value: 5.4, unit: "%", date: "2026-11-02" }];
const visitDemoExtras = (d, stage, stageName) => ({
  name: "Maya", labs: DEMO_LABS, moodLog: d.moodLog || {}, ai: { writeup: "Headaches came up on 9 days in the counts you sent.", day: null }, detail: { pcosOn: stage === "periods", mealsOn: true, symIds: AFF_IDS },
  visit: visitModel({ days: d.days, ins: insights(d.days, AFF_IDS, new Date(`${localDay()}T12:00:00`)), ids: AFF_IDS, stage, stageName, today: localDay(), mealLines: ["4 meal notes on 3 days (no foods, amounts or calories)."], scale: 10 }),
});
const affDemo = () => { const d = affDemoInput(); return affectingModel({ entries: d.days, ids: AFF_IDS, stage: "periods", stageName: "My Cycle", todayIso: localDay(), moodLog: d.moodLog, bodyLog: d.bodyLog, meds: d.meds, medLog: d.medLog }); };
const AUTO_DEMO = {
  sourceId: "healthkit", sourceName: "Apple Watch · Health app", onDevice: true, syncedAt: Date.now() - 2 * 3600000, fresh: true, demo: true, platform: "web",
  rows: [row("sleep", "Sleep", "usual", "at your usual"), row("temp", "Temperature", "usual", "at your usual", { also: ["Oura Ring"] }), row("hrv", "HRV", "lower", "lower, usual for your luteal days"), row("rhr", "Resting HR", "usual", "at your usual")],
};

const readHash = () => {
  const q = new URLSearchParams((window.location.hash.split("?")[1]) || "");
  const stage = GALLERY_STAGES.some(([k]) => k === q.get("stage")) ? q.get("stage") : "cycle";
  const scheme = q.get("scheme") === "dark" || q.get("scheme") === "light" ? q.get("scheme") : (typeof matchMedia === "function" && matchMedia(SYSTEM_DARK_QUERY).matches ? "dark" : "light");
  const style = cleanStyle(q.get("style"));
  return { stage, scheme, style };
};

export default function DevGallery() {
  const [{ stage, scheme, style: uiStyle }, setView] = useState(readHash);
  const [tab, setTab] = useState("home");
  const [sheet, setSheet] = useState(false);
  const [tiles, setTiles] = useState({ Sleep: true });
  const [autoDone, setAutoDone] = useState(false);
  const [autoSkip, setAutoSkip] = useState(null);
  const [proDemo, setProDemo] = useState(false); // false | true | "promo"
  useEffect(() => { const on = () => setView(readHash()); window.addEventListener("hashchange", on); return () => window.removeEventListener("hashchange", on); }, []);
  const set = (next) => { const v = { stage, scheme, style: uiStyle, ...next }; window.location.hash = `#/dev/ui?stage=${v.stage}&scheme=${v.scheme}&style=${v.style}`; };
  const [, stageLabel, stageId, stageName] = GALLERY_STAGES.find(([k]) => k === stage);
  const pal = stagePalettes(stageId, stageName)[0];
  const t = paletteFor(pal, scheme);
  useLayoutEffect(() => { applyDocumentScheme(document, { scheme, paper: t.paper }); }, [scheme, t.paper]);
  const style = { ...paletteVars(t), ...vizVars(scheme, stageId) };
  return (
    <Shell style={style} scheme={scheme} uiStyle={uiStyle}>
      <main className="devgallery" aria-labelledby="dg-title">
        <p className="mark" style={{ margin: "4px 0 2px" }}>Solia<span className="sub">Design system v2</span></p>
        <p className="eyebrow" style={{ marginTop: 14 }}>Thursday, October 29</p>
        <h1 id="dg-title" className="disp">Good afternoon, Maya.</h1>
        <p className="hint">Every v2 component in the {stageLabel} accent ({pal.name}). Illustrative data only.</p>

        <div className="dgcontrols">
          <p className="lab" id="dg-stage">Stage accent</p>
          <div className="seg scroll" role="group" aria-labelledby="dg-stage">
            {GALLERY_STAGES.map(([k, l]) => <button key={k} type="button" className={`mc${k === stage ? " on" : ""}`} aria-pressed={k === stage} onClick={() => set({ stage: k })}>{l}</button>)}
          </div>
          <p className="lab" id="dg-scheme">Scheme</p>
          <div className="seg" role="group" aria-labelledby="dg-scheme">
            {["light", "dark"].map((k) => <button key={k} type="button" className={`mc${k === scheme ? " on" : ""}`} aria-pressed={k === scheme} onClick={() => set({ scheme: k })}>{k === "light" ? "Light" : "Dark"}</button>)}
          </div>
          <p className="lab" id="dg-style">Style</p>
          <div className="seg" role="group" aria-labelledby="dg-style">
            {STYLES.map(([k, l]) => <button key={k} type="button" className={`mc${k === uiStyle ? " on" : ""}`} aria-pressed={k === uiStyle} onClick={() => set({ style: k })}>{l}</button>)}
          </div>
        </div>

        {/* Passive tracking S2: "Today's auto-tracked" with illustrative words (lib/signals.js readinessWords shape); Looks right and
            Skip this night work on this page's own state only. */}
        <h2 className="section-lab">Today's auto-tracked</h2>
        <AutoTrackedCard id="auto-demo" m={{ ...AUTO_DEMO, day: localDay(), confirmed: autoDone, skipped: autoSkip }} onConfirm={() => setAutoDone(true)} onAddMore={() => setSheet(true)} onSkip={(d, r) => setAutoSkip(r)} onUnskip={() => setAutoSkip(null)} />
        {/* S3: the same card in every style at once (each wrapper wears one style's tokens), and the morning notification as a mock. */}
        <h2 className="section-lab">The card in every style</h2>
        <div className="dgstyles">
          {STYLES.map(([k, name]) => (
            <div key={k} className="cy" data-style={k} data-scheme={scheme} style={style} aria-label={`${name} style`}>
              <AutoTrackedCard id={`auto-style-${k}`} m={{ ...AUTO_DEMO, day: localDay(), sourceName: `${name} · Apple Watch`, confirmed: false, skipped: null }} onConfirm={() => {}} onAddMore={() => {}} onSkip={() => {}} onUnskip={() => {}} />
            </div>
          ))}
        </div>
        <h2 className="section-lab">The morning notification (mock)</h2>
        <div className="dgnotif" role="group" aria-label="Notification mock">
          <div className="dgnotif-head"><span>Solia Health</span><span>7:00 AM</span></div>
          <p className="dgnotif-body">Last night synced. Looks right?</p>
          <div className="dgnotif-acts"><button type="button" className="mc" onClick={() => setAutoDone(true)}>Looks right</button><button type="button" className="mc">Open</button></div>
        </div>

        {/* 2026-11-19: Home's Ask Solia card in each state (lib/aiFeatures.js askCard) and the write-up as Home shows it.
            Illustrative: the buttons do nothing here. */}
        <h2 className="section-lab">Ask Solia, each state</h2>
        {[["ask", { state: "ask", chat: true, chatOff: false, evidence: true }], ["askoff", { state: "ask", chat: false, chatOff: true, evidence: true }], ["plans", { state: "plans" }], ["guest", { state: "guest" }], ["soon", { state: "soon" }]].map(([k, m]) => (
          <AskSoliaCard key={k} id={`dg-ask-${k}`} title={`Ask Solia (${k})`} m={m} onAsk={() => {}} onEvidence={() => {}} onTurnOn={() => {}} onPlans={() => {}} plansLabel="See Pro plans" onCreate={() => {}} createLabel="Create account" onHide={() => {}} />
        ))}
        <WriteUpHomeCard id="dg-writeup" last={{ writeup: "Your sleep was steadier in the weeks you moved more.\n\nHot flashes came up on 9 days, mostly in the second half of your cycle.", ask: "Could the night sweats be worth a visit?", day: null }} onOpen={() => {}} />

        {/* 2026-11-26 (docs/plans/meal-photos-findable.md): the Body tab's Meal photos card in each state (lib/mealPhoto.js
            mealCardState). Illustrative: the buttons do nothing here and nothing is sent. */}
        <h2 className="section-lab">Meal photos card, each state</h2>
        {["noserver", "signin", "pro", "off", "on"].map((st) => (
          <MealPhotosCard key={st} id={`dg-meal-${st}`} title={`Meal photos (${st})`} state={st} showCal={false} left={st === "on" ? "Up to 16 of 20 meal photos left this month." : null} onSignIn={() => {}} onPro={() => {}} onTurnOn={() => {}} onFile={() => {}} onCal={() => {}} onHide={() => {}} />
        ))}

        {/* 2026-12-21: the visit report (components/ProviderReport.jsx) without Pro (1 and 3 months), with Pro over a
            seven-month made-up log (with a name, lab values, a saved write-up and every extra page on offer), and for Menopause
            (no cycles: the map runs by week). Built on this device; nothing is sent. 2026-12-22: this card replaced the
            Appointment PDF and Detailed report cards, whose demos went with them. */}
        <h2 className="section-lab">Visit report, each state</h2>
        <ProviderReport id="dg-visit-free" title="Visit report (without Pro)" pro={false} onPro={() => {}} build={(o) => reportModel({ ...DETAIL_DEMO, stage: "periods", stageName: "My Cycle", today: localDay(), pro: false, questions: ["Could my thyroid be checked?"], ...o })} />
        <ProviderReport id="dg-visit-on" title="Visit report (Pro)" pro build={(o) => { const d = affDemoInput(); return reportModel({ days: d.days, bodyLog: d.bodyLog, meds: d.meds, medLog: d.medLog, stage: "periods", stageName: "My Cycle", today: localDay(), pro: true, ...visitDemoExtras(d, "periods", "My Cycle"), picked: o.picked || [], ...o }); }} onAddQuestion={() => {}} />
        {/* 2026-12-22: with a connected device, the report has a "Device findings" part, on until she switches it off. */}
        <ProviderReport id="dg-visit-device" title="Visit report (with a connected device)" pro build={(o) => { const d = affDemoInput(); return reportModel({ days: d.days, bodyLog: d.bodyLog, meds: d.meds, medLog: d.medLog, stage: "periods", stageName: "My Cycle", today: localDay(), pro: true, ...deviceDemo(d.days), ...o }); }} />
        <ProviderReport id="dg-visit-device-quiet" title="Visit report (device, nothing over a threshold)" pro={false} onPro={() => {}} build={(o) => { const d = affDemoInput(); return reportModel({ days: d.days, bodyLog: d.bodyLog, stage: "periods", stageName: "My Cycle", today: localDay(), pro: false, ...deviceDemo(d.days, true), ...o }); }} />
        <ProviderReport id="dg-visit-meno" title="Visit report (Menopause)" pro build={(o) => reportModel({ ...DETAIL_DEMO, stage: "peri", stageName: "Menopause", today: localDay(), pro: true, ...o })} />

        {/* 2026-12-21 (docs/plans/pro-insights.md): Patterns → "What's affecting me" without Pro and with it, the Pro one from
            the illustrative seven-month log in src/dev/insightsDemo.js, worked out on this device. "See what Pro adds" does
            nothing here. */}
        <h2 className="section-lab">What's affecting me, each state</h2>
        <AffectingCard id="dg-aff-pro" title="What's affecting me (without Pro)" pro={false} onPro={() => {}} />
        <AffectingCard id="dg-aff-on" title="What's affecting me (demo log)" pro model={affDemo()} />
        <AffectingCard id="dg-aff-thin" title="What's affecting me (thin log)" pro model={affectingModel({ entries: [], todayIso: localDay() })} />

        <Card level={2} hero eyebrow="Today's small step" title="A two-minute breathing practice" icon="breath" tint="mind" badge={<Chip variant="pro" />}>
          <p style={{ margin: "0 0 12px", color: "var(--soft)" }}>You logged a rough night. Slow breathing can make the afternoon feel steadier.</p>
          <button type="button" className="cta">Start breathing</button>
        </Card>

        <h2 className="section-lab">Quick log</h2>
        <div className="qtiles">
          {[["pulse", "Symptoms"], ["moon", "Sleep"], ["smile", "Mood"], ["move", "Move"]].map(([i, l]) => (
            <QuickTile key={l} icon={i} label={l} note={tiles[l] ? "Logged" : undefined} pressed={!!tiles[l]} onClick={() => setTiles((x) => ({ ...x, [l]: !x[l] }))} />
          ))}
        </div>

        <h2 className="section-lab" id="dg-wheels">Cycle wheel</h2>
        {WHEEL_DEMOS.map(([k, t, a]) => <WheelDemo key={k} id={`dg-wheel-${k}`} title={t} args={a} />)}
        {/* 2026-12-23: the wheel before any period start (CycleWheelGhost): a faint placeholder, nothing about her. */}
        {/* 2026-12-23: Pregnancy week by week (components/PregWeekCard.jsx) on a made-up due date: an early week (16, the one week with a length), a middle and a late week. */}
        {[[16, "early"], [22, "middle"], [36, "late"]].map(([w, k]) => (
          <section className="v2card" id={`dg-pregweek-${k}`} key={k} aria-label={`Pregnancy week by week (${k}, demo)`}>
            <PregWeekCard nowWeek={22} dueIso={addDays(localDay(), 280 - 22 * 7 - 3)} startWeek={w === 22 ? null : w} />
          </section>
        ))}
        <section className="v2card dgwheel" id="dg-wheel-empty" aria-labelledby="dg-wheel-empty-h">
          <h3 id="dg-wheel-empty-h" className="section-lab">No period start yet</h3>
          <div className="homehero" data-kind="start">
            <div className="herofig herofig-wheel herofig-ghost"><CycleWheelGhost eyebrow={HERO_COPY.noCycle} title={HERO_COPY.startHere} sub="December 22" /></div>
          </div>
        </section>

        <section className="v2card dgrings" aria-labelledby="dg-rings">
          <h2 id="dg-rings" className="sr-only">Rings</h2>
          <div className="ringrow">
            <Ring title="Body" word="At your usual" size={92} stroke={8} value={0.62} tone="accent" />
            <Ring center="Day 12" sub="Follicular" title="Cycle" value={12 / 29} size={128} blob />
            <Ring title="Mind" word="A little lower" size={92} stroke={8} value={0.44} tone="soft" />
          </div>
        </section>

        <Card level={2} title="Mind" icon="mind" tint="mind" action={<span className="dgcount">0 of 2</span>}>
          <StepRail label="Mind steps today" steps={[{ label: "Check-in", sub: "Continue", state: "current" }, { label: "Today's read", sub: "After check-in", state: "todo" }]} />
        </Card>
        <Card level={2} title="Body" icon="body" tint="body" action={<span className="dgcount">2 of 3</span>}>
          <StepRail label="Body steps today" steps={[{ label: "Sleep", sub: "7 h", state: "done" }, { label: "Movement", sub: "30 min", state: "done" }, { label: "Symptoms", sub: "Not yet", state: "todo" }]} />
        </Card>

        <h2 className="section-lab">What you're learning</h2>
        <Card level={2} eyebrow="Sleep duration" title="Breathing practice days lined up with longer sleep." tint="patterns" badge={<Chip variant="supported" />}>
          <TwoBar family="sleep" diff="+54 min" a={{ label: "Breathing practice", days: 24, value: 8, shown: "8h" }} b={{ label: "No practice", days: 18, value: 7.1, shown: "7.1h" }} />
          <div className="dgfoot"><span>In your recent data</span><button type="button" className="linkbtn">View pattern <Icon name="arrow-right" size={14} /></button></div>
        </Card>
        <Card level={2} eyebrow="Energy" title="High-sugar days and next-day energy" badge={<Chip variant="notenough" />}>
          <EmptyNote />
        </Card>

        <Card level={2} title="Chips" icon="sparkle">
          <div className="dgchips">
            <Chip variant="logged" /><Chip variant="logged">Logged · 7h</Chip><Chip variant="supported" /><Chip variant="still" /><Chip variant="notenough" /><Chip variant="pro" />
          </div>
        </Card>

        <Card level={2} title="Domain tints" icon="palette" tint="you">
          <div className="dgbadges">
            {[["mind", "mind", "Mind"], ["body", "body", "Body"], ["patterns", "patterns", "Patterns"], ["you", "user", "You"], [null, "heart", "Accent"]].map(([tn, ic, l]) => (
              <span key={l} className="dgbadge"><IBadge icon={ic} tint={tn} size={44} /><span>{l}</span></span>
            ))}
          </div>
        </Card>

        <Card level={2} title="Soft ramp" eyebrow="Sparklines and bars" icon="chart">
          <div className="softbars" aria-hidden="true">{BARS.map((b, i) => <i key={i} className={`s${b}`} style={{ height: `${20 + b * 20}%` }} />)}</div>
          <p className="rfoot">Four steps of one hue, separate from the UI palette (data-viz rule).</p>
        </Card>

        <Card level={2} title="Type" icon="book">
          <p className="dgserif">Fraunces for titles and big figures: 28 days</p>
          <p style={{ margin: 0 }}>Karla for everything you read and tap. Calm, clear, and easy at small sizes.</p>
        </Card>

        <button type="button" className="cta" aria-haspopup="dialog" onClick={() => setSheet(true)}>Open the log sheet</button>
        <button type="button" className="ghostbtn" aria-haspopup="dialog" style={{ marginTop: 8 }} onClick={() => setProDemo(true)}>Open the Pro sheet (pretend store)</button>
        <button type="button" className="ghostbtn" aria-haspopup="dialog" style={{ marginTop: 8 }} onClick={() => setProDemo("promo")}>Open the Pro sheet with a promotion (pretend store)</button>
        <p className="rfoot" style={{ textAlign: "center" }}>Illustrative data. Nothing on this page is saved or sent.</p>
      </main>
      <NavPill tabs={TABS} current={tab} onSelect={setTab} onPlus={() => setSheet(true)} plusExpanded={sheet} label="Gallery sections" />
      {sheet && (
        <Sheet title="Log something" onClose={() => setSheet(false)}>
          <div className="qtiles dglog">
            {LOG_ITEMS.map(([i, l]) => <QuickTile key={l} icon={i} label={l} onClick={() => setSheet(false)} />)}
          </div>
          <p className="rfoot" style={{ marginTop: 4 }}>One tap opens the right logger.</p>
        </Sheet>
      )}
      {proDemo && <ProSheet store={DEMO_STORE} native ai onRestore={() => {}} ping={() => {}} promo={proDemo === "promo" ? DEMO_PROMO : null} onHidePromo={() => {}} onClose={() => setProDemo(false)} />}
    </Shell>
  );
}
