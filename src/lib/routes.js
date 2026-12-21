/* Navigation (calm R2, spec §3): the five top-level tabs, the sub-views each one hosts, and the deep links. Pure: no
   React, storage, network or feature-flag import.
   The app keeps one "view" per experience (App.jsx appTab / pregTab, the ids every screen already routes with:
   goTab("report"), setAppTab("cal"), …). A view belongs to exactly one tab; a tab shows a segmented control when it
   hosts more than one view. Home · Body · Mind · Patterns · You, the same five in every stage (pregnancy hosts its own
   content in them). The "+" in the nav opens the log sheet (LOG_ITEMS), never a view. */

export const TABS = [
  { id: "home", label: "Home", icon: "home" },
  { id: "body", label: "Body", icon: "body" },
  { id: "mind", label: "Mind", icon: "mind" },
  { id: "patterns", label: "Patterns", icon: "patterns" },
  { id: "you", label: "You", icon: "user" },
];
export const TAB_IDS = TABS.map((t) => t.id);

/* Sub-views per tab: [viewId, segment label]. Mind (calm R5): Today (the mood check-in, view "mind") | Practices |
   Journey (journal, mood history, Connection and Ask: view "ask", so every Ask link keeps working).
   Cycles is left out in menopause (no cycles to list); pregnancy has no Cycles, Patterns or Report views and keeps its
   care roadmap (Milestones) under Patterns. */
const CYCLE_VIEWS = {
  home: [["home", "Home"]],
  body: [["today", "Logs"], ["cal", "Calendar"], ["cycles", "Cycles"]],
  mind: [["mind", "Today"], ["practices", "Practices"], ["ask", "Journey"]],
  patterns: [["patterns", "Patterns"], ["report", "Report"]],
  you: [["you", "You"]],
};
const PREG_VIEWS = {
  home: [["home", "Home"]],
  body: [["today", "Logs"], ["cal", "Calendar"]],
  mind: [["mind", "Today"], ["practices", "Practices"], ["ask", "Journey"]],
  patterns: [["mile", "Roadmap"]],
  you: [["you", "You"]],
};

/* Sub-pages: views that open from inside another view and have no segment of their own. The segment of their parent
   view stays pressed. Connection (the relationship log, view "connect") opens from a card on Journey (plan §1). */
const SUBPAGES = {
  connect: { parent: "ask", slug: "connection" },
  /* 2026-11-19: You is a short menu; each row opens one of these pages (lib/youMenu.js has their titles and what is on
     each). #/you/<slug> is the deep link; #/you is the menu. */
  youprofile: { parent: "you", slug: "profile" },
  youprivacy: { parent: "you", slug: "privacy" },
  youai: { parent: "you", slug: "ai" },
  youplan: { parent: "you", slug: "plan" },
  youdevices: { parent: "you", slug: "devices" },
  youapp: { parent: "you", slug: "settings" },
  youhelp: { parent: "you", slug: "help" },
};
/** The view whose segment a view sits under: itself, or a sub-page's parent. */
export const segmentOf = (view) => SUBPAGES[view]?.parent || view;

/** The [viewId, label] list a tab hosts for this experience ({ preg, meno }). */
export function viewsOf(tab, { preg = false, meno = false } = {}) {
  const v = (preg ? PREG_VIEWS : CYCLE_VIEWS)[tab] || [];
  return meno ? v.filter(([id]) => id !== "cycles") : v;
}

/** The tab a view lives under (null for an unknown view). */
export function tabOf(view, opts = {}) {
  const v = segmentOf(view);
  for (const t of TAB_IDS) if (viewsOf(t, opts).some(([id]) => id === v)) return t;
  return null;
}

/** The view a tab opens on: the one she last had open there (lastByTab[tab]) when it still belongs to it, else its first.
    You is the exception: it opens on its menu. */
export function viewForTab(tab, lastByTab = {}, opts = {}) {
  const views = viewsOf(tab, opts);
  if (!views.length) return null;
  const last = lastByTab?.[tab];
  if (tab === "you") return views[0][0]; // the You tab always opens on its menu, never on the page she last had open
  return views.some(([id]) => id === segmentOf(last)) ? last : views[0][0];
}

/* Deep links: #/<tab>[/<segment>] in the new scheme, and the old tab names, which redirect to their new home
   (spec §3 R2 table). Segment words are the lower-case labels. */
const OLD = {
  today: "today", log: "today", calendar: "cal", cal: "cal", cycles: "cycles", report: "report", connect: "connect",
  ask: "ask", journey: "ask", practices: "practices", journal: "ask", milestones: "mile", roadmap: "mile", settings: "you",
};
/* Old links that land on a part of a page (none today; kept for the next one). */
const SECTION = {};
/* Shop by need is its own page (2026-11-15): #/shop, #/shop/<need id> (e.g. #/shop/glucose), and the care shelf's old
   #/care and #/shelf. It opens under the current tab, so it isn't a view: parseRoute returns { page: "shop", category }. */
const SHOP_WORDS = ["shop", "care", "shelf"];

/** A location hash → the view it names ({ view, tab, section? }), the Shop page ({ page: "shop", category }), or null when it is not a navigation link (#restored, #oauth=…,
    #/dev/ui, empty, unknown words). A view the experience doesn't have falls back to its tab's first view. */
export function parseRoute(hash, opts = {}) {
  const m = /^#\/([a-z]+)(?:\/([a-z-]+))?\/?$/.exec(String(hash || "").toLowerCase());
  if (!m) return null;
  const [, a, b] = m;
  if (SHOP_WORDS.includes(a)) return { page: "shop", category: a === "shop" && b ? b : null };
  if (TAB_IDS.includes(a)) {
    const views = viewsOf(a, opts);
    const sub = b ? Object.keys(SUBPAGES).find((v) => SUBPAGES[v].slug === b && views.some(([id]) => id === SUBPAGES[v].parent)) : null;
    if (sub) return { tab: a, view: sub };
    const hit = b ? views.find(([id, l]) => l.toLowerCase() === b || id === b) : null;
    if (b && !hit) return { tab: a, view: views[0][0] };
    return { tab: a, view: hit ? hit[0] : views[0][0] };
  }
  if (b || !(a in OLD)) return null;
  const view = OLD[a];
  const tab = tabOf(view, opts);
  if (!tab) return null; // e.g. #/report in pregnancy: there is no Report there
  const out = { tab, view: viewsOf(tab, opts).some(([id]) => id === segmentOf(view)) ? view : viewsOf(tab, opts)[0][0] };
  return SECTION[a] ? { ...out, section: SECTION[a] } : out;
}

/** The canonical hash for a view: "#/body/calendar", "#/home". */
export function routeOf(view, opts = {}) {
  const tab = tabOf(view, opts);
  if (!tab) return "#/home";
  if (SUBPAGES[view]) return `#/${tab}/${SUBPAGES[view].slug}`;
  const views = viewsOf(tab, opts);
  if (views.length < 2 || views[0][0] === view) return `#/${tab}`;
  const hit = views.find(([id]) => id === view);
  return `#/${tab}/${hit[1].toLowerCase()}`;
}

/* The "+" sheet: one tap each into the right logger. Each item is offered only where its logger exists in this
   experience (App.jsx decides `has`): Period not in pregnancy. From calm R4 Move is the general movement logger (every
   stage; the POTS movement plan stays inside the POTS module) and "PCOS signals" is offered only while the PCOS module
   is on (it is off unless `has.pcos` is true). "Meals" (meal notes) is offered only while Meal notes is on (`has.meals`
   true), so with the switch off the sheet and Home's tile catalogue are exactly as before. "Kicks" (2026-12-21) is offered only in
   pregnancy (`has.kicks` true): one tap to the kick counter sheet, whose taps save as she goes. */
export const LOG_ITEMS = [
  { id: "symptoms", label: "Symptoms", icon: "pulse", tint: "body" },
  { id: "period", label: "Period", icon: "drop", tint: "body" },
  { id: "sleep", label: "Sleep", icon: "moon", tint: "mind" },
  { id: "mood", label: "Mood", icon: "smile", tint: "mind" },
  { id: "move", label: "Move", icon: "move", tint: "body" },
  { id: "meds", label: "Meds", icon: "pill", tint: "patterns" },
  { id: "note", label: "Note", icon: "note", tint: "you" },
  { id: "pcos", label: "PCOS signals", icon: "sparkle", tint: "body" },
  { id: "meals", label: "Meals", icon: "bowl", tint: "body" },
  { id: "kicks", label: "Kicks", icon: "foot", tint: "body" },
];
const OFF_UNLESS_ASKED = ["pcos", "meals", "kicks"];

/** The log items to show, in order, given which loggers exist ({ period, move, pcos, … } booleans; a missing key = present,
    except pcos, meals and kicks, which need pcos: true / meals: true / kicks: true). */
export function logItemsFor(has = {}) {
  return LOG_ITEMS.filter((i) => (OFF_UNLESS_ASKED.includes(i.id) ? has[i.id] === true : has[i.id] !== false));
}
