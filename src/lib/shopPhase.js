/* The Shop's "For this part of your cycle" hero and the Saved list (2026-12-24). Pure: no React, storage or network.

   The hero: which needs lead the Shop page today, chosen ON THE DEVICE from the same cycle estimate the Home ring draws
   (lib/engine.js predict) or, where there is no cycle estimate to follow, from her stage. Nothing here is sent anywhere:
   the hero only reorders catalogue items that are already on the device, the links are the catalogue's own
   (lib/shop.js linkFor: nothing about her is added), and the anonymous tap count still carries a product id and nothing
   else (lib/shopTaps.js). shopPhase.test.mjs holds those three facts.

   Rules:
   - Exactly one life-stage experience: the hero is for her stage only.
   - My Cycle never sees a fertility- or pregnancy-led pick in the hero, and during the estimated fertile window the
     hero does not name the window at all (the estimate is not contraception; lib/cycleWheel.js WHEEL_COPY.estimate).
   - Trying to conceive sees the fertile window named, always with "an estimate … not contraception" (lib/fertility.js).
   - Pregnancy, perimenopause and menopause get a stage hero with no cycle phase.
   - No pick is described as treating anything: the sub-lines say "often use" / "keep ready" and nothing clinical.
   Every sentence here is registered in docs/CLINICIAN-REVIEW.md (Shop: for this part of your cycle). */
import { nextShort } from "./cycleWheel.js";

export const HERO_COPY = Object.freeze({
  cycleEyebrow: "For this part of your cycle",
  stageEyebrow: "For your stage",
  dayOf: (n) => `Day ${n} of your cycle`,
  fertileHead: "Fertile window, estimated",
  periodDays: "Things people often use on period days.",
  ready: "Things people often keep ready.",
  tracking: "For tracking between periods.",
  everyday: "Everyday tracking and sleep.",
  later: "Cycles vary. Things people often keep ready.",
  ttcPlan: "For planning the cycle ahead.",
  ttcFind: "For finding your fertile window.",
  ttcFertile: "For timing. An estimate, not a confirmation of ovulation, and not contraception.",
  ttcLater: "Cycles vary.",
  noCycle: "When Solia Health has a cycle estimate, this follows your cycle.",
  stage: Object.freeze({
    periods: Object.freeze({ head: "For tracking your cycle" }),
    ttc: Object.freeze({ head: "For trying to conceive" }),
    preg: Object.freeze({ head: "For pregnancy", sub: "Things people often use in pregnancy." }),
    peri: Object.freeze({ head: "For perimenopause", sub: "Things people often use in perimenopause." }),
    meno: Object.freeze({ head: "For menopause", sub: "Things people often use around menopause." }),
  }),
  // Literally true of the build: the Shop sends nothing about her; a link is the catalogue's own URL.
  trustCycle: "Chosen on this phone from your cycle estimate. The Shop never sends your phase, and no link carries it.",
  trustStage: "Chosen on this phone from your stage. The Shop never sends your stage, and no link carries it.",
  picksLab: "Picks for now",
  forYou: "For you",
  seeAll: "See all",
  seeAllOf: (label) => `See all: ${label}`,
  saved: "Saved",
  savedNote: "Kept on this phone.",
  save: (name) => `Save ${name}`,
  unsave: (name) => `Remove ${name} from saved`,
  savedSaid: "Saved on this phone",
  unsavedSaid: "Removed from saved",
});

/** Her stage as the catalogue words it: "ttc" | "preg" | "meno" | "peri" | "periods". */
export const stageKey = ({ stage = "periods", ttc = false, isMeno = false } = {}) => (stage === "preg" ? "preg" : isMeno ? "meno" : stage === "peri" ? "peri" : ttc ? "ttc" : "periods");

/** Where today sits: "later" | "window" (the likely-start range) | the engine's phase. null without a prediction. */
export function cycleState(pred) {
  if (!pred) return null;
  if (pred.state === "later") return "later";
  if (pred.state === "window") return "window";
  return ["menstrual", "follicular", "fertile", "luteal"].includes(pred.phase) ? pred.phase : null;
}

/* The phase → need map. Needs are lib/shop.js category ids, in the order the hero draws from. */
export const PHASE_NEEDS = Object.freeze({
  periods: Object.freeze({ menstrual: ["periods"], follicular: ["wearables"], fertile: ["wearables", "sleep"], luteal: ["periods"], window: ["periods"], later: ["periods"] }),
  ttc: Object.freeze({ menstrual: ["fertility", "labs"], follicular: ["fertility", "wearables"], fertile: ["fertility"], luteal: ["pregnancy", "sleep"], window: ["pregnancy", "sleep"], later: ["pregnancy"] }),
});
const SUBS = Object.freeze({
  periods: { menstrual: HERO_COPY.periodDays, follicular: HERO_COPY.tracking, fertile: HERO_COPY.everyday, luteal: HERO_COPY.ready, window: HERO_COPY.ready, later: HERO_COPY.later },
  ttc: { menstrual: HERO_COPY.ttcPlan, follicular: HERO_COPY.ttcFind, fertile: HERO_COPY.ttcFertile, luteal: HERO_COPY.ready, window: HERO_COPY.ready, later: HERO_COPY.ttcLater },
});
/** Categories My Cycle never sees in the hero, whatever the phase. */
export const NEVER_FOR_CYCLE = Object.freeze(["fertility", "pregnancy"]);

/** The hero for her. ctx: { stage, ttc, isMeno, pred, categories (lib/shop.js shopCategories, hers first) }.
    → { kind: "cycle" | "stage", state, key, eyebrow, head, sub, needs, exclude, trust }. */
export function shopHero({ stage = "periods", ttc = false, isMeno = false, pred = null, categories = [] } = {}) {
  const key = stageKey({ stage, ttc, isMeno });
  const state = key === "periods" || key === "ttc" ? cycleState(pred) : null;
  const exclude = key === "periods" ? [...NEVER_FOR_CYCLE] : [];
  if (!state) {
    const s = HERO_COPY.stage[key];
    return { kind: "stage", state: null, key, eyebrow: HERO_COPY.stageEyebrow, head: s.head, sub: s.sub || HERO_COPY.noCycle, needs: categories.slice(0, 2).map((c) => c.id || c), exclude, trust: HERO_COPY.trustStage };
  }
  const head = state === "menstrual" ? HERO_COPY.dayOf(pred.cycleDay) : state === "fertile" && key === "ttc" ? HERO_COPY.fertileHead : nextShort(pred);
  return { kind: "cycle", state, key, eyebrow: HERO_COPY.cycleEyebrow, head, sub: SUBS[key][state], needs: [...PHASE_NEEDS[key][state]], exclude, trust: HERO_COPY.trustCycle };
}

const inNeed = (i, need) => i.category === need || (i.also || []).includes(need);
const forStage = (i, key) => !i.stages || !i.stages.length || i.stages.includes(key);

/** 2–3 picks for the hero from the catalogue on this device: one from each need in turn, only items listed for her
    stage, never one in an excluded category. Falls back to her first needs when the phase's needs hold fewer than 2. */
export function heroPicks(items, hero, { allow = null, max = 3, fallback = [] } = {}) {
  if (!hero || !Array.isArray(items)) return [];
  const ok = (i) => (!allow || allow.includes(i.id)) && forStage(i, hero.key) && !hero.exclude.some((c) => inNeed(i, c));
  const take = (needs) => {
    const pools = needs.map((n) => items.filter((i) => inNeed(i, n) && ok(i)));
    const out = [];
    for (let r = 0; out.length < max && pools.some((p) => p.length > r); r++) for (const p of pools) { const i = p[r]; if (i && out.length < max && !out.includes(i)) out.push(i); }
    return out;
  };
  const first = take(hero.needs);
  if (first.length >= 2) return first;
  const more = take([...hero.needs, ...fallback.map((c) => c.id || c).filter((c) => !hero.needs.includes(c) && !hero.exclude.includes(c))]);
  return more;
}

/* ---- Saved (record key shopSaved): product ids she hearted, oldest first. In her record and in encrypted backups, like
   her favourite practices (practiceFavs); cleared by Delete everything. Never sent anywhere. ---- */
export const SAVED_MAX = 100;
const ID_RE = /^[a-z0-9][a-z0-9-]{0,47}$/; // a catalogue product id (lib/shopCatalog.js)
export const cleanShopSaved = (raw) => (Array.isArray(raw) ? [...new Set(raw.filter((x) => typeof x === "string" && ID_RE.test(x)))].slice(0, SAVED_MAX) : []);
export const toggleSaved = (list, id) => { const l = cleanShopSaved(list); return typeof id !== "string" || !ID_RE.test(id) ? l : l.includes(id) ? l.filter((x) => x !== id) : cleanShopSaved([...l, id]); };
/** Her saved items that the catalogue on this device still lists, in the order she saved them. */
export const savedItems = (items, saved, { allow = null } = {}) => cleanShopSaved(saved).map((id) => items.find((i) => i.id === id && (!allow || allow.includes(id)))).filter(Boolean);
