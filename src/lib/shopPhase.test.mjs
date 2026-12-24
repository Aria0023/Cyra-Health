/* The Shop's hero and Saved list (lib/shopPhase.js): the phase → need map, the fertile-window rule, the saved list, and
   the three facts behind "The Shop never sends your phase, and no link carries it". */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { shopHero, heroPicks, cycleState, stageKey, PHASE_NEEDS, NEVER_FOR_CYCLE, HERO_COPY, cleanShopSaved, toggleSaved, savedItems, SAVED_MAX } from "./shopPhase.js";
import { shopCategories, linkFor, SHOP_ITEMS, SHOP_CATEGORIES, SHOP_PAGE_COPY } from "./shop.js";
import { shopFor } from "./shopCatalog.js";
import { tapBody, sendShopTap } from "./shopTaps.js";
import { RECORD, DEVICE_ONLY, NOT_IN_BACKUP, PERSISTED, backupCopy, validateRecord } from "./record.js";

const shop = shopFor(null, { affiliates: {}, images: {}, signed: [] });
const P = (over) => ({ cycleDay: 20, center: 28, half: 2, daysTo: 9, state: "upcoming", phase: "luteal", ...over });
const STATES = { menstrual: P({ cycleDay: 3, daysTo: 26, phase: "menstrual" }), follicular: P({ cycleDay: 8, daysTo: 21, phase: "follicular" }), fertile: P({ cycleDay: 14, daysTo: 15, phase: "fertile" }), luteal: P(), window: P({ cycleDay: 28, daysTo: 1, state: "window" }), later: P({ cycleDay: 36, daysTo: -7, state: "later" }) };
const hero = (ctx, pred) => shopHero({ ...ctx, pred, categories: shopCategories({ stage: ctx.stage || "periods", ttc: !!ctx.ttc }) });
const tagged = (i, c) => i.category === c || i.also.includes(c);

test("cycleState: later, then the likely-start range, then the engine's phase; null without a prediction", () => {
  assert.equal(cycleState(null), null);
  for (const [k, p] of Object.entries(STATES)) assert.equal(cycleState(p), k);
  assert.equal(cycleState(P({ phase: "nope" })), null);
});

test("the map names only real needs, for every state of both cycle stages", () => {
  const cats = SHOP_CATEGORIES.map((c) => c.id);
  for (const key of ["periods", "ttc"]) for (const st of Object.keys(STATES)) {
    assert.ok(PHASE_NEEDS[key][st].length, `${key}.${st}`);
    for (const n of PHASE_NEEDS[key][st]) assert.ok(cats.includes(n), n);
  }
  for (const st of Object.keys(STATES)) for (const c of NEVER_FOR_CYCLE) assert.ok(!PHASE_NEEDS.periods[st].includes(c), `${st} ${c}`);
});

test("My Cycle: the headline is the ring's own line, with 2–3 picks, and never a fertility or pregnancy product", () => {
  const heads = { menstrual: "Day 3 of your cycle", follicular: "Period in about 21 days", fertile: "Period in about 15 days", luteal: "Period in about 9 days", window: "Period any day now", later: "Later than usual" };
  for (const [st, pred] of Object.entries(STATES)) {
    const h = hero({ stage: "periods" }, pred);
    assert.equal(h.kind, "cycle"); assert.equal(h.state, st); assert.equal(h.head, heads[st]);
    assert.equal(h.eyebrow, "For this part of your cycle"); assert.equal(h.trust, HERO_COPY.trustCycle);
    const picks = heroPicks(shop.items, h, { fallback: shopCategories({ stage: "periods" }) });
    assert.ok(picks.length >= 2 && picks.length <= 3, `${st}: ${picks.length} picks`);
    for (const i of picks) for (const c of NEVER_FOR_CYCLE) assert.ok(!tagged(i, c), `${st}: ${i.id}`);
    for (const i of picks) assert.ok(!i.stages.length || i.stages.includes("periods"), i.id);
    for (const i of picks) assert.doesNotMatch(`${i.name} ${i.why} ${i.ev}`, /fertil|ovulat|contracept|conceiv|pregnan/i, `${st}: ${i.id}`);
  }
});

test("the fertile window for My Cycle: nothing names it and nothing fertility- or contraception-led is shown", () => {
  const h = hero({ stage: "periods" }, STATES.fertile);
  assert.doesNotMatch(`${h.head} ${h.sub} ${h.eyebrow}`, /fertil|ovulat|contracept|conceiv|safe/i);
  for (const i of heroPicks(shop.items, h)) assert.doesNotMatch(`${i.name} ${i.why} ${i.category}`, /fertil|ovulat|contracept|conceiv|pregnan/i);
  assert.equal(SHOP_ITEMS.filter((i) => /contracept/i.test(`${i.name} ${i.why}`)).length, 0); // none is listed at all
});

test("Trying to conceive: the fertile window is named as an estimate and never as contraception; picks are hers", () => {
  const h = hero({ stage: "periods", ttc: true }, STATES.fertile);
  assert.equal(h.head, "Fertile window, estimated");
  assert.match(h.sub, /An estimate, not a confirmation of ovulation, and not contraception\./);
  const picks = heroPicks(shop.items, h);
  assert.ok(picks.length >= 2 && picks.every((i) => tagged(i, "fertility") && i.stages.includes("ttc")));
  for (const [st, pred] of Object.entries(STATES)) {
    const hh = hero({ stage: "periods", ttc: true }, pred);
    const pp = heroPicks(shop.items, hh, { fallback: shopCategories({ stage: "periods", ttc: true }) });
    assert.ok(pp.length >= 2 && pp.length <= 3, st);
    for (const i of pp) assert.ok(!i.stages.length || i.stages.includes("ttc"), `${st} ${i.id}`);
  }
});

test("no cycle yet, pregnancy, perimenopause and menopause: a stage hero with no phase claim", () => {
  const none = hero({ stage: "periods" }, null);
  assert.deepEqual([none.kind, none.state, none.head, none.sub], ["stage", null, "For tracking your cycle", HERO_COPY.noCycle]);
  assert.equal(none.trust, HERO_COPY.trustStage);
  assert.equal(hero({ stage: "periods", ttc: true }, null).head, "For trying to conceive");
  for (const [ctx, head] of [[{ stage: "preg" }, "For pregnancy"], [{ stage: "peri" }, "For perimenopause"], [{ stage: "peri", isMeno: true }, "For menopause"]]) {
    const h = hero(ctx, STATES.luteal); // a prediction, were there one, is not used
    assert.equal(h.kind, "stage"); assert.equal(h.head, head);
    assert.doesNotMatch(`${h.head} ${h.sub}`, /period in|day \d|phase|fertile/i);
    const picks = heroPicks(shop.items, h, { fallback: shopCategories({ stage: ctx.stage }) });
    assert.ok(picks.length >= 2 && picks.length <= 3, head);
    for (const i of picks) assert.ok(!i.stages.length || i.stages.includes(stageKey(ctx)), `${head}: ${i.id}`);
  }
  assert.equal(hero({ stage: "preg" }, null).needs[0], "pregnancy");
});

test("an employer allow-list is respected, and no copy says a product treats anything", () => {
  const h = hero({ stage: "periods" }, STATES.luteal);
  assert.deepEqual(heroPicks(shop.items, h, { allow: ["heat-wrap"] }).map((i) => i.id), ["heat-wrap"]);
  const copy = JSON.stringify(HERO_COPY) + Object.values(HERO_COPY).filter((v) => typeof v === "function").map((f) => f("X")).join(" ");
  assert.doesNotMatch(copy, /\b(treat\w*|cure\w*|relie\w*|heals?|healing|prevent\w*|diagnos\w*)\b/i);
});

/* ---- "The Shop never sends your phase, and no link carries it" ---- */
test("a link is the same URL in every phase and stage: the hero only picks, it never builds a link", () => {
  const plain = Object.fromEntries(SHOP_ITEMS.map((i) => [i.id, linkFor(i, {}).href]));
  for (const ctx of [{ stage: "periods" }, { stage: "periods", ttc: true }, { stage: "preg" }, { stage: "peri" }]) for (const pred of [null, ...Object.values(STATES)]) {
    const h = hero(ctx, pred);
    for (const i of heroPicks(shop.items, h, { fallback: shopCategories({ stage: ctx.stage, ttc: !!ctx.ttc }) })) {
      assert.equal(i.href, plain[i.id]);
      assert.equal(i.href, SHOP_ITEMS.find((x) => x.id === i.id).url); // the brand's own page, nothing appended
      assert.doesNotMatch(i.href, /phase|luteal|follic|menstr|fertile|cycle|stage|utm_|[?&#]/i);
    }
  }
});

test("the anonymous tap is still { productId } and nothing else, from a hero pick as from any card", () => {
  const h = hero({ stage: "periods" }, STATES.luteal);
  const pick = heroPicks(shop.items, h)[0];
  assert.deepEqual(tapBody(pick.id), { productId: pick.id });
  const calls = [];
  assert.equal(sendShopTap(pick.id, { live: true, on: true, base: "https://x.test", fetchImpl: (url, init) => { calls.push({ url, init }); return Promise.resolve(); } }), true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://x.test/api/shop/tap");
  assert.equal(calls[0].init.body, JSON.stringify({ productId: pick.id }));
  assert.deepEqual(Object.keys(calls[0].init.headers), ["content-type"]);
  assert.equal(calls[0].init.credentials, "omit"); assert.equal(calls[0].init.referrerPolicy, "no-referrer");
  assert.equal(sendShopTap(pick.id, { live: true, on: false, base: "https://x.test", fetchImpl: () => assert.fail("sent") }), false);
});

test("shopPhase.js is pure: no network, storage or document, and the Shop's network code never reads the phase or the saved list", () => {
  const src = readFileSync(new URL("./shopPhase.js", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(src, /\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket|localStorage|indexedDB|document\.[a-z]|window\.[a-z]/);
  for (const f of ["./shopTaps.js", "./shopLive.js"]) {
    const net = readFileSync(new URL(f, import.meta.url), "utf8");
    assert.doesNotMatch(net, /shopPhase|shopSaved|pred\b|phase|cycleDay/, f);
  }
});

test("the footer says where the choice is made and where the saved list lives", () => {
  assert.match(SHOP_PAGE_COPY.footCycle, /chosen on this phone, from your stage and, when there is one, your cycle estimate\. The Shop never sends either/);
  assert.match(SHOP_PAGE_COPY.footSaved, /in your record on this phone, and in your encrypted backup if you make one\. No shop gets it/);
});

/* ---- Saved ---- */
test("cleanShopSaved keeps catalogue-shaped ids once each, in order, up to the cap", () => {
  assert.deepEqual(cleanShopSaved(null), []);
  assert.deepEqual(cleanShopSaved(["oura", "oura", 3, "Bad Id", "heat-wrap", "", "<x>"]), ["oura", "heat-wrap"]);
  assert.equal(cleanShopSaved(Array.from({ length: 150 }, (_, i) => `p-${i}`)).length, SAVED_MAX);
});

test("toggleSaved adds and removes; savedItems shows what the catalogue still lists, in her order", () => {
  let l = toggleSaved([], "oura"); l = toggleSaved(l, "heat-wrap"); l = toggleSaved(l, "gone-product");
  assert.deepEqual(l, ["oura", "heat-wrap", "gone-product"]);
  assert.deepEqual(savedItems(shop.items, l).map((i) => i.id), ["oura", "heat-wrap"]);
  assert.deepEqual(savedItems(shop.items, l, { allow: ["oura"] }).map((i) => i.id), ["oura"]);
  assert.deepEqual(toggleSaved(l, "oura"), ["heat-wrap", "gone-product"]);
  assert.deepEqual(toggleSaved(l, "Not An Id"), l);
});

test("shopSaved is a record key: saved with her record, in backups, validated", () => {
  assert.ok(PERSISTED.includes("shopSaved") && RECORD.includes("shopSaved") && !DEVICE_ONLY.includes("shopSaved") && !NOT_IN_BACKUP.includes("shopSaved"));
  assert.deepEqual(backupCopy({ v: 1, shopSaved: ["oura"] }).shopSaved, ["oura"]);
  assert.ok(validateRecord({ v: 1, shopSaved: ["Bad Id"] }).some((e) => /shopSaved/.test(e)));
});

test("every hero sentence is registered in docs/CLINICIAN-REVIEW.md", () => {
  const doc = readFileSync(new URL("../../docs/CLINICIAN-REVIEW.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const lines = [...Object.entries(HERO_COPY).filter(([k, v]) => typeof v === "string" && !["picksLab", "forYou", "seeAll", "saved", "savedNote", "savedSaid", "unsavedSaid"].includes(k)).map(([, v]) => v),
    ...Object.values(HERO_COPY.stage).flatMap((s) => [s.head, s.sub].filter(Boolean)), "Day N of your cycle"];
  for (const l of lines) assert.ok(doc.includes(l), l);
});
