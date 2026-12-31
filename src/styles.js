/* One stylesheet, injected once per screen shell. CSS custom properties come from
   the active palette (see App.jsx). The fonts are bundled (src/main.jsx imports
   @fontsource-variable/fraunces and /karla), so this stylesheet loads nothing from
   another server. The bundled faces are named 'Fraunces Variable' and 'Karla Variable';
   plain 'Fraunces' / 'Karla' stay listed as fallbacks for a locally installed copy. */
import { SCHEME_TOKENS, MONO_PALETTE_KEYS, STYLE_SHAPE, STYLE_SKINS, SHOP_HUES, shopHueTokens, WHEEL_LEAN } from "./lib/constants.js";
import { tokenDecls } from "./lib/appearance.js";

/* Styles (Solia Mono, then skins 2026-11-02): lib/constants.js STYLE_SHAPE + STYLE_SKINS. The palette tokens arrive inline
   on .cy (App.jsx paletteVars), so a skin's seven palette tokens are overridden with !important; the rest are plain
   declarations. BASE_TOKENS are Soft's: on .cy, and again on each live preview card of the Style picker (.stylepv), so a
   preview of Soft looks like Soft whatever style is on screen (custom properties inherit computed, so every token that
   is made of other tokens has to be declared again on the preview). */
const skinDecls = (t) => `${tokenDecls(Object.fromEntries(Object.entries(t).filter(([k]) => MONO_PALETTE_KEYS.includes(k))), true)};${tokenDecls(Object.fromEntries(Object.entries(t).filter(([k]) => !MONO_PALETTE_KEYS.includes(k))))}`;
const BASE_TOKENS = `--fs-xs:11px; --fs-sm:12.5px; --fs-md:13.5px; --fs-lg:15.5px; --fs-num:23px; --fs-title:26px; --r-card:20px; --r-inner:14px; --r-tile:16px; --r-btn:16px; --r-pill:999px; ${tokenDecls(STYLE_SHAPE.soft)}; --gap:8px; --stack:12px; --t-fast:100ms; --t-base:200ms; --t-slow:300ms; --ease-std:cubic-bezier(.2,0,0,1); --ease-in:cubic-bezier(.05,.7,.1,1); --ease-out:cubic-bezier(.3,0,.8,.15); --primary-text:color-mix(in srgb, var(--primary) 82%, var(--ink)); --accent-text:color-mix(in srgb, var(--accent) 82%, var(--ink)); ${tokenDecls(SCHEME_TOKENS.light)}`;
const SKIN_IDS = Object.keys(STYLE_SKINS);
/* Where public/ is served (Vite's base; "/" outside a Vite build, e.g. in the unit tests). */
const FONT_BASE = (import.meta.env && import.meta.env.BASE_URL) || "/";
/* One rule per style (light) and one for its dark variant, on .cy and on the picker preview of that style. */
const skinRules = () => SKIN_IDS.map((id) => {
  const shape = tokenDecls(STYLE_SHAPE[id] || {});
  return `.cy[data-style="${id}"], .cy .stylepv[data-style="${id}"] { ${skinDecls(STYLE_SKINS[id].light)}${shape ? `;${shape}` : ""} }
@media not print { .cy[data-style="${id}"][data-scheme="dark"], .cy[data-scheme="dark"] .stylepv[data-style="${id}"] { ${skinDecls(STYLE_SKINS[id].dark)} } }`;
}).join("\n");
/* The Soft preview: the stage palette (--st-*, inline on .cy) and Soft's scheme tokens. */
const softPreview = `.cy .stylepv { ${BASE_TOKENS}; --primary:var(--st-primary); --accent:var(--st-accent); --paper:var(--st-paper); --card:var(--st-card); --ink:var(--st-ink); --soft:var(--st-soft); --line:var(--st-line); }
@media not print { .cy[data-scheme="dark"] .stylepv { ${tokenDecls(SCHEME_TOKENS.dark)} } }`;

export const css = `
/* ---- tokens (spec §8.4): one type scale, one grid, one set of radii and motion timings. --primary-text is the
   body-text tint of the palette primary (AA on paper at 12.5px in every palette); --good/--bad are the two status
   hues; --sa-* are the device safe-area insets (Capacitor's --safe-area-inset-* first, then env(), then 0).
   L2: every status and surface colour (--good, --bad, --on-primary, --knob, the --sh-* shadows, …) is a token from
   SCHEME_TOKENS in lib/constants.js, its light value here and its dark value in the rule below. No colour literal
   appears in this stylesheet outside the print block (lib/appearance.test.mjs scans for one). ---- */
.cy { ${BASE_TOKENS}; --sa-t:var(--safe-area-inset-top, env(safe-area-inset-top, 0px)); --sa-b:var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)); background:var(--paper-tex), linear-gradient(180deg, transparent 0, var(--paper) 340px) no-repeat, linear-gradient(105deg, var(--wash-a), var(--wash-b) 52%, var(--wash-c)) no-repeat, var(--paper); background-size:auto, 100% 340px, 100% 340px, auto; font-variant-numeric:var(--num-variant); color:var(--ink); font-family:var(--ff-body); line-height:1.5; min-height:100dvh; max-width:430px; margin:0 auto; padding:18px 16px 48px; box-sizing:border-box; color-scheme:light; }
/* Dark (L2, spec §8.4): App.jsx resolves Appearance to data-scheme on .cy; the palette and data-viz variables arrive inline. */
.cy[data-scheme="dark"] { color-scheme:dark; ${tokenDecls(SCHEME_TOKENS.dark)} }
/* Shop brand hues (lib/constants.js SHOP_HUES): their own tokens, light and dark; [data-hue] picks one as --hue / --hue-ink. */
.cy { ${tokenDecls(shopHueTokens("light"))} }
.cy[data-scheme="dark"] { ${tokenDecls(shopHueTokens("dark"))} }
${Object.keys(SHOP_HUES).map((k) => `.cy [data-hue="${k}"] { --hue:var(--shop-${k}); --hue-ink:var(--shop-${k}-ink); }`).join("\n")}
/* html is above .cy, so the one html-level rule (scroll padding under the POTS stop bar) gets the same inset tokens. */
html { --sa-t:var(--safe-area-inset-top, env(safe-area-inset-top, 0px)); --sa-b:var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)); }
.cy * { box-sizing:border-box; }
.mast { display:flex; flex-wrap:wrap; justify-content:flex-end; align-items:center; gap:4px; margin-bottom:10px; }
/* One row at 390px and at 320px in every style (2026-11-25, docs/plans/critique-fixes.md Task 1): the wordmark, the plan
   badge, Shop and the settings button, nothing else. The badge's two parts sit on two short lines ("Free week ·" over
   "7 days left"); under 375px the Shop pill shows only its bag (its name "Shop" stays) and the wordmark steps down a
   size. Wrapping stays allowed as a last resort, so the page never scrolls sideways. */
.mast > .mark { margin-right:auto; white-space:nowrap; }
.mast > .stagechip { flex:0 1 auto; margin-right:0; }
/* Plan badge in the header: one look per plan state (lib/planBadge.js). 44px tall like the icon chips beside it. */
.mast > .stagechip.planbadge { min-height:44px; padding:4px 10px; white-space:nowrap; letter-spacing:.02em; line-height:1.2; text-align:center; }
.planbadge .pbl { display:block; }
.planbadge[data-plan="pro"] { background:var(--primary); border-color:var(--primary); color:var(--on-primary); }
.planbadge[data-plan="trial"] { background:color-mix(in srgb, var(--primary) 12%, var(--card)); border-color:var(--primary); color:var(--ink); }
.planbadge[data-plan="ended"] { background:var(--card); border:2px solid var(--ink); color:var(--ink); }
.planbadge[data-plan="guest"] { background:var(--card); border-style:dashed; border-color:var(--soft); color:var(--ink); }
.planbadge[data-plan="free"] { background:var(--card); color:var(--ink); }
.stagechip.icon { flex:0 0 44px; max-width:44px; }
/* 2026-11-19 (visible-features Task 2): the header's labelled Shop pill, the one-time hint under it, the "+" sheet's row. */
.mast > .stagechip.shoppill { flex:0 0 auto; max-width:none; display:inline-flex; align-items:center; gap:6px; height:44px; padding:0 14px 0 12px; border-color:transparent; border-radius:var(--r-pill); background:var(--primary); color:var(--on-primary); font:700 var(--fs-sm) var(--ff-body); box-shadow:var(--sh-opt); }
@media (max-width:374px) {
  .mast > .mark { font-size:19px; }
  .mast > .mark .sub { margin-left:5px; letter-spacing:.1em; }
  .mast > .stagechip.shoppill { width:44px; padding:0; justify-content:center; }
  .mast > .stagechip.shoppill > span { position:absolute; width:1px; height:1px; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; }
  .mast > .shopcoach { --coach-x:64px; }
}
.mast > .stagechip.shoppill[aria-current="page"] { background:var(--ink); color:var(--on-ink); }
.mast > .shopcoach { flex:1 1 100%; position:relative; display:flex; align-items:center; justify-content:space-between; gap:8px; margin:8px 0 0; padding:2px 6px 2px 14px; border:1px solid var(--line); border-radius:var(--r-inner); background:var(--card); box-shadow:var(--sh-card); }
.shopcoach::before { content:""; position:absolute; top:-7px; right:var(--coach-x, 83px); width:12px; height:12px; transform:rotate(45deg); background:var(--card); border-left:1px solid var(--line); border-top:1px solid var(--line); }
.shopcoach p { display:flex; align-items:center; gap:8px; margin:0; font:700 var(--fs-sm) var(--ff-body); color:var(--ink); }
.shopcoach .linkbtn { flex:none; min-height:44px; padding:0 10px; font-size:var(--fs-sm); }
.logshop { margin-top:14px; padding-top:6px; border-top:1px solid var(--line); }
.logshop-go { display:flex; width:100%; justify-content:flex-start; gap:8px; min-height:48px; font-size:var(--fs-md); text-decoration:none; color:var(--ink); }
.logshop-go > svg:last-child { margin-left:auto; color:var(--soft); }
.mark { font-family:var(--ff-display); font-weight:600; font-size:22px; }
.sub { font-size:10.5px; font-weight:700; letter-spacing:.13em; text-transform:uppercase; color:var(--primary-text); margin-left:7px; vertical-align:3px; }
/* Organizations (2026-11-25, upgrade-enterprise Task 3): a joined organization's mark (its logo, its name, "Powered by Solia
   Health" under it) and the join parts. Tokens only: the org's colours arrive as --primary / --accent. */
.mark.orgmark { display:inline-grid; grid-template-columns:auto 1fr; column-gap:8px; align-items:center; max-width:60vw; white-space:normal; }
.mark.orgmark .orglogo { grid-row:1 / span 2; width:28px; height:28px; border-radius:8px; object-fit:contain; background:var(--card); }
.mark.orgmark .orgname { font-size:18px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.mark.orgmark .sub { margin-left:0; font-size:9.5px; letter-spacing:.08em; vertical-align:0; }
.mark.orgmark:not(:has(.orglogo)) { grid-template-columns:1fr; }
.orgcode { margin:14px 0 0; }
.orgcode-row { display:flex; gap:8px; align-items:stretch; }
.orgcode-row .inp { flex:1; min-height:44px; text-transform:uppercase; letter-spacing:.08em; }
.orgcode-row .orgjoin { flex:none; min-height:44px; margin:0; }
.orgpriv { display:flex; gap:6px; align-items:flex-start; }
.orgpriv > svg { flex:none; margin-top:2px; }
.orgwho { display:flex; gap:10px; align-items:center; margin:0 0 8px; }
.orgwho .orglogo { border-radius:10px; object-fit:contain; background:var(--card); border:1px solid var(--line); }
.orgleave { min-height:44px; }
.regorg { margin-top:10px; }
.orgsel { display:flex; gap:4px; background:var(--card); border:1px solid var(--line); border-radius:999px; padding:3px; }
.orgbtn { border:none; background:none; border-radius:var(--r-pbtn); padding:5px 12px; font:700 11.5px var(--ff-body); color:var(--soft); cursor:pointer; }
.orgbtn.on { background:var(--primary); color:var(--on-primary); }
.topnav { display:flex; gap:4px; margin-bottom:12px; }
.topbtn { flex:1; border:1px solid var(--line); background:var(--card); border-radius:var(--r-pbtn); padding:8px 1px; font:700 11px var(--ff-body); color:var(--ink); cursor:pointer; }
.topbtn.on { background:var(--primary); border-color:var(--primary); color:var(--on-primary); }
.stagebar { display:flex; gap:7px; margin-bottom:14px; }
.stagesel { flex:1; display:flex; flex-direction:column; gap:1px; align-items:flex-start; border:1px solid var(--line); background:var(--card); border-radius:var(--r-ctl); padding:9px 11px; cursor:pointer; font-family:var(--ff-body); }
.stagesel b { font-size:13px; color:var(--ink); } .stagesel span { font-size:10.5px; color:var(--soft); }
.stagesel.on { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 8%, var(--card)); }
.stagesel.on b { color:var(--primary-text); }
/* ---- navigation (calm R2, spec §3): the five-tab nav pill (styles under "The nav pill" below) is fixed at the bottom,
   so the page keeps room for it, the sticky save bar stops just above it and the toast rises over it. A tab that hosts
   several views shows them as a pill segmented control (.subnav .seg) at the top of its panel; the view under it fades
   in on a switch (keyed remount, once per switch; off under reduced motion). ---- */
html { scroll-padding-top:16px; scroll-padding-bottom:calc(150px + var(--sa-b)); }
.cy:has(.navpill.fixed) { padding-bottom:calc(104px + var(--sa-b)); }
.cy:has(.navpill.fixed) .stopbar { bottom:calc(76px + var(--sa-b)); }
.cy:has(.navpill.fixed) .stopbar.savebar { padding-bottom:10px; border-radius:var(--r-card) var(--r-card) 0 0; }
.cy:has(.navpill.fixed) .toast { bottom:calc(92px + var(--sa-b)); }
.cy:has(.navpill.fixed):has(.stopbar) .toast { bottom:calc(158px + var(--sa-b)); }
.subnav { margin:2px 0 16px; }
.subseg { box-shadow:var(--sh-opt); border-color:var(--edge); }
.subseg .mc { font-size:var(--fs-sm); }
.subseg .mc.on { box-shadow:0 4px 12px -6px var(--primary); }
.viewpanel { animation:var(--view-enter) var(--t-view) var(--ease-in); }
.disp { font-family:var(--ff-display); font-style:var(--disp-style); font-weight:440; font-size:var(--fs-title); line-height:1.14; margin:0 0 8px; }
.hint { font-size:var(--fs-md); line-height:1.55; color:var(--soft); margin:0 0 16px; }
.chips { display:grid; grid-template-columns:1fr 1fr; gap:9px; margin-bottom:16px; }
.chip { border:1px solid var(--line); background:var(--card); box-shadow:var(--sh-card); border-radius:var(--r-card); padding:11px; text-align:left; cursor:pointer; display:flex; flex-direction:column; gap:5px; font-size:13.5px; color:var(--ink); }
.dots { font-size:10.5px; letter-spacing:3px; color:var(--soft); }
/* Family colour on the data-bearing part only: a chip's dots take its symptom family's colour (--fc, FAMILIES) once it
   has a value, and pop 120ms on each change (keyed remount; none under reduced motion). Borders and backgrounds stay on the palette. */
.chip:not(.sev-0) .dots { color:var(--fc, var(--primary)); display:inline-block; }
.chip .dots[data-tick] { animation:cy-pop 120ms var(--ease-std); }
.chip.sev-1 { border-color:color-mix(in srgb, var(--accent) 60%, var(--line)); background:color-mix(in srgb, var(--accent) 7%, var(--card)); }
.chip.sev-2 { border-color:var(--accent); background:color-mix(in srgb, var(--accent) 16%, var(--card)); }
.chip.sev-3 { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 14%, var(--card)); font-weight:700; }
.row { display:flex; gap:var(--gap); margin-bottom:16px; }
.pill { flex:1; border:1px solid var(--line); background:var(--card); border-radius:var(--r-chip); padding:9px 4px; font:500 13px var(--ff-body); color:var(--ink); cursor:pointer; }
.pill-on { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 12%, var(--card)); color:var(--primary); font-weight:700; }
.cta { width:100%; border:none; border-radius:var(--r-btn); box-shadow:var(--sh-cta); background:var(--primary); color:var(--on-primary); font:var(--label-wght) var(--fs-cta) var(--ff-label); padding:14px; cursor:pointer; }
.cta:disabled { opacity:.6; }
/* Patterns charts (components/PatternCharts.jsx): data colours come from FAMILIES in lib/constants.js, never the UI palette. */
.backbar { margin:4px 0 2px; } .backbar .linkbtn { font-size:14px; }
.pchart { background:var(--card); border:1px solid var(--edge); border-radius:var(--r-card); box-shadow:var(--sh-card); padding:12px 12px 10px; margin-bottom:var(--gap); }
.psvg:focus:not(:focus-visible) { outline:none; }
.psvg { display:block; width:100%; height:auto; overflow:visible; touch-action:pan-y; cursor:crosshair; }
.psvg text { font-family:var(--ff-body); }
.ptick { font-size:10.5px; fill:var(--soft); } .pnote { font-size:10.5px; font-weight:700; fill:var(--ink); } .prow { font-size:11px; font-weight:600; fill:var(--ink); }
.pswitch { margin-bottom:8px; } .phint { font-size:12.5px; margin:0 0 6px; }
.pline { font-size:var(--fs-md); margin:2px 0 0; } .pline .linkbtn { font-size:var(--fs-md); }
.flegend { display:flex; flex-wrap:wrap; gap:4px 12px; font-size:12px; color:var(--soft); margin:8px 0 2px; }
.flegend span { display:inline-flex; align-items:center; gap:5px; }
.fdot { display:inline-block; width:9px; height:9px; border-radius:50%; flex-shrink:0; }
.fline { display:inline-block; width:16px; height:2px; background:var(--ink); border-radius:1px; }
.fband { display:inline-block; width:12px; height:11px; background:var(--ink); opacity:.12; border-radius:2px; }
.fsize { display:inline-block; width:12px; height:12px; border-radius:50%; border:1.5px solid var(--soft); }
.fring { display:inline-block; width:9px; height:9px; border-radius:50%; border:1.5px solid var(--ink); }
.pday { background:color-mix(in srgb, var(--ink) 5%, var(--card)); border-radius:12px; padding:9px 11px; margin-top:8px; font-size:13px; min-height:58px; }
.pday-h { font-weight:700; } .pday .hint { margin:0; }
.pday-s { list-style:none; margin:4px 0 0; padding:0; display:flex; flex-wrap:wrap; gap:3px 12px; }
.pday-s li { display:inline-flex; align-items:center; gap:5px; } .sevd { color:var(--fc, var(--soft)); font-size:10.5px; letter-spacing:1px; }
.pcallout { display:flex; gap:12px; align-items:baseline; border-top:1px solid var(--line); margin-top:10px; padding-top:9px; }
.pcallout b { font-family:var(--ff-num); font-size:24px; font-weight:600; white-space:nowrap; font-variant-numeric:tabular-nums; }
.pcallout p { margin:0; font-size:var(--fs-md); }
.card { background:var(--card); border:1px solid var(--edge); box-shadow:var(--sh-card); border-radius:var(--r-card); padding:12px 16px; display:flex; gap:13px; align-items:baseline; margin-bottom:var(--gap); }
.num { font-family:var(--ff-num); font-weight:600; font-size:var(--fs-num); color:var(--primary); min-width:56px; flex-shrink:0; white-space:nowrap; font-variant-numeric:tabular-nums; }
.card p { margin:0; font-size:var(--fs-md); line-height:1.5; }
.icard { margin-bottom:var(--gap); box-shadow:var(--sh-card); border-radius:var(--r-card); }
.icard .card { margin-bottom:0; box-shadow:none; border-radius:var(--r-card) var(--r-card) 0 0; }
.advice { display:flex; gap:9px; align-items:flex-start; background:color-mix(in srgb, var(--primary) 10%, var(--card)); border:1px solid var(--edge); border-top:none; border-radius:0 0 var(--r-card) var(--r-card); padding:10px 15px; }
.advice-alone { border-top:var(--rule); border-radius:var(--r-card); margin-top:10px; }
.uchip { flex-shrink:0; font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:.05em; border-radius:var(--r-chip); padding:3px 9px; }
.u-now { background:var(--bad-chip); color:var(--bad); } .u-visit { background:color-mix(in srgb, var(--primary) 16%, var(--card)); color:var(--primary-text); } .u-self { background:color-mix(in srgb, var(--good) 13%, var(--card)); color:var(--good); }
.atext { font-size:var(--fs-sm); line-height:1.5; }
.rep { background:var(--card); border:1px solid var(--edge); box-shadow:var(--sh-card); border-radius:var(--r-card); padding:15px; margin-bottom:12px; }
.rtitle { font-family:var(--ff-display); font-weight:600; font-size:17px; margin-bottom:10px; font-style:var(--disp-style); }
.rmeta { display:block; font-size:11.5px; font-weight:400; color:var(--soft); margin-top:2px; font-family:var(--ff-body); }
.rtab { width:100%; border-collapse:collapse; font-size:12.5px; }
.rtab th { text-align:left; font-size:11px; color:var(--soft); padding:3px 0; }
.rtab td { padding:5px 0; border-top:1px solid var(--line); }
.rlist { margin:0; padding-left:17px; font-size:var(--fs-sm); line-height:1.6; } .rfoot { font-size:12px; color:var(--soft); margin:12px 0 0; line-height:1.5; }
.routes { display:flex; gap:8px; }
.route { flex:1; display:flex; flex-direction:column; gap:2px; border:1px solid var(--primary); background:var(--card); color:var(--primary); border-radius:var(--r-ctl); padding:11px 8px; font:700 12px var(--ff-body); cursor:pointer; }
.route span { font-weight:500; font-size:11.5px; color:var(--soft); }
.shelfc { background:var(--card); border:1px solid var(--edge); box-shadow:var(--sh-card); border-radius:var(--r-card); padding:14px; margin-bottom:var(--gap); }
.shead { display:flex; justify-content:space-between; align-items:center; margin-bottom:3px; }
.ppill { display:inline-flex; align-items:center; gap:3px; font-size:10.5px; font-weight:700; text-transform:uppercase; border:1px solid var(--line); border-radius:var(--r-chip); padding:2px 8px; color:var(--soft); }
.sname { font-family:var(--ff-display); font-weight:600; font-size:15.5px; margin-bottom:3px; font-style:var(--disp-style); }
.smatch { font-size:11.5px; color:var(--primary-text); font-weight:700; margin-bottom:5px; }
.ev { display:inline-block; font-size:11px; font-weight:700; border-radius:var(--r-chip); padding:3px 10px; margin-bottom:8px; }
/* The bold lead of a suggestion (components/Lead.jsx): same colour as its text, so contrast is unchanged. */
.lead { font-weight:700; color:inherit; }
.ev-strong { background:color-mix(in srgb, var(--good) 13%, var(--card)); color:var(--good); } .ev-mixed { background:var(--ev-mixed-bg); color:var(--ev-mixed-ink); } .ev-comfort { background:var(--ev-comfort-bg); color:var(--ev-comfort-ink); }
/* Clinical care is a kind of option, not a grade of evidence, so it takes the palette primary rather than the "strong" green. */
.ev-clinical { background:color-mix(in srgb, var(--primary) 16%, var(--card)); color:color-mix(in srgb, var(--primary) 80%, var(--ink)); }
/* Care (UI CC1): the four-chip legend under the disclosure reads the labels once; the match meter is the one
   FAMILIES-coloured mark on the page (the matched symptom's family, --primary when it has none); the first matched
   card wears "Fits your log"; the footer wraps so a long price and two actions never collide. */
.evlegend { display:flex; flex-wrap:wrap; gap:6px; margin:-6px 0 14px; } .evlegend .ev { margin:0; }
.smeter { display:block; height:4px; border-radius:999px; background:color-mix(in srgb, var(--ink) 8%, var(--card)); margin-top:4px; overflow:hidden; }
.smeter i { display:block; height:100%; border-radius:999px; background:var(--primary); }
.ppill.fit { border-color:var(--primary); color:var(--primary-text); background:color-mix(in srgb, var(--primary) 10%, var(--card)); }
.sfoot { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; font-size:13px; gap:8px 6px; }
.sfoot b { flex:1; min-width:0; overflow-wrap:anywhere; } .sfoot .sbtn { flex-shrink:0; }
.sfoot .acts { display:contents; } .sfoot .acts .sbtn[aria-disabled="true"] { margin-left:auto; }
.sfoot .sadd { min-height:36px; font-size:12px; text-decoration:none; }
.shelf-empty { margin-top:-4px; }
.sbtn { border:1px solid var(--primary); background:none; color:var(--primary); border-radius:var(--r-pbtn); padding:7px 14px; font:700 12px var(--ff-body); cursor:pointer; }
.loglines { background:var(--card); border:1px solid var(--edge); border-radius:var(--r-card); padding:12px; font-family:ui-monospace,monospace; font-size:11px; line-height:1.7; }
.logline.money { color:var(--good); font-weight:700; } .logline.bad { color:var(--bad); font-weight:700; }
.swatches { display:flex; gap:6px; margin-top:8px; }
.swatch { width:22px; height:22px; border-radius:6px; border:1px solid var(--line); }
.phasecard { display:flex; gap:14px; align-items:center; background:var(--card); border:1px solid var(--edge); box-shadow:var(--sh-card); border-radius:var(--r-card); padding:13px 15px; margin-bottom:14px; }
.phaseday { font-family:var(--ff-num); font-weight:600; font-size:21px; color:var(--primary); white-space:nowrap; }
.phaseinfo { display:flex; flex-direction:column; gap:2px; font-size:13px; }
.phaseinfo span { color:var(--soft); font-size:12.5px; line-height:1.45; }
.readcard { background:color-mix(in srgb, var(--primary) 10%, var(--card)); border:1.5px solid color-mix(in srgb, var(--primary) 25%, var(--line)); border-radius:var(--r-card); padding:14px; margin-top:14px; }
/* Today's read sits directly under the phase card (as the pregnancy read does): tighter, hint clamped to two lines. */
.readcard.compact { padding:10px 14px; margin-top:0; }
.readcard.compact .hint { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.calgrid { display:grid; grid-template-columns:repeat(7,1fr); gap:5px; margin-bottom:10px; }
.calhead { text-align:center; font-size:11px; letter-spacing:.04em; font-weight:700; color:var(--soft); padding:2px 0; }
.calcell { position:relative; aspect-ratio:1; display:flex; align-items:center; justify-content:center; font-size:12.5px; font-weight:600; border-radius:10px; background:var(--card); border:1px solid var(--line); color:var(--ink); cursor:pointer; }
/* Calendar (spec §5.1): fill = day score (inline, from the ramp), border = cycle state, so the legend swatches below are a
   literal copy of the cell styling. Month navigation sits around the h1; the selected day's card follows the grid. */
.calnav { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; }
.calnav .disp { margin:0; flex:1; text-align:center; }
.calnav .sbtn { min-width:44px; padding:0 12px; font-size:22px; line-height:1; font-weight:500; }
.linkbtn.backmonth { display:flex; margin:-2px auto 6px; font-size:var(--fs-sm); }
.c-period { border:2px solid var(--primary); }
.c-pred { border:2px dashed var(--primary); }
.c-fert { border:2px solid var(--accent); }
.c-today { outline:none; box-shadow:inset 0 0 0 2px var(--ink); }
.c-today.c-empty { background:color-mix(in srgb, var(--primary) 10%, var(--card)); }
.c-sel { box-shadow:0 0 0 2.5px var(--card), 0 0 0 5px var(--primary); z-index:1; }
.c-today.c-sel { box-shadow:inset 0 0 0 2px var(--ink), 0 0 0 2.5px var(--card), 0 0 0 5px var(--primary); }
.c-future { color:var(--soft); font-weight:500; border-color:color-mix(in srgb, var(--line) 55%, transparent); background:color-mix(in srgb, var(--card) 60%, transparent); }
.c-future.c-pred, .c-future.c-fert { color:inherit; font-weight:700; } .c-future.c-pred { border-color:var(--primary); } .c-future.c-fert { border-color:var(--accent); }
.hint.calhint { margin:-4px 0 12px; }
.daycard { display:block; margin-bottom:12px; animation:cy-fade-rise 180ms var(--ease-in); }
.dayhead { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; }
.daycard .pday-s { margin-top:6px; } .daycard .pday-s li { font-size:var(--fs-sm); }
.daycard .dayline { margin:5px 0 0; font-size:var(--fs-sm); }
.callegend { display:flex; flex-wrap:wrap; gap:10px; font-size:11.5px; color:var(--soft); margin-bottom:6px; }
.callegend .dot { display:inline-block; width:11px; height:11px; border-radius:3px; margin-right:4px; vertical-align:-1px; }
.d-period { background:var(--primary); } .d-pred { background:var(--card); border:1.5px dashed var(--primary); } .d-fert { background:var(--card); border:2px solid var(--accent); }
.d-wk { background:var(--card); border:2px solid var(--accent); border-radius:3px; }
/* Your cycles (Calendar, L5): start · length · decorative bar · Don't use switch; the text carries the length. */
.bodypanel.more .cyclist, .cyclespage .cyclist { list-style:none; margin:8px 0 0; padding:0; }
.bodypanel.more .cycrow, .cyclespage .cycrow { display:flex; align-items:center; flex-wrap:wrap; gap:4px var(--gap); margin:0; padding:6px 0; border-top:1px solid var(--line); }
.bodypanel.more .cycrow:first-child, .cyclespage .cycrow:first-child { border-top:none; }
.cycstart { min-width:46px; font-weight:700; font-variant-numeric:tabular-nums; }
.cyclen { min-width:56px; white-space:nowrap; font-variant-numeric:tabular-nums; }
.cycrow.now .cyclen { min-width:0; color:var(--soft); }
.cycbar { flex:1 1 40px; min-width:40px; height:6px; border-radius:3px; background:color-mix(in srgb, var(--primary) 10%, var(--card)); overflow:hidden; }
.cycbar i { display:block; height:100%; border-radius:3px; background:var(--primary); }
.cycrow.now .cycbar i { background:color-mix(in srgb, var(--primary) 45%, var(--card)); }
.cycrow.out .cycstart, .cycrow.out .cyclen { color:var(--soft); }
.cycrow.out .cycbar i { background:color-mix(in srgb, var(--soft) 45%, var(--card)); }
.cycuse { flex-shrink:0; }
.bodypanel.more .cycwhy, .cyclespage .cycwhy { flex-basis:100%; margin:0 0 2px; font-size:var(--fs-sm); color:var(--soft); line-height:1.45; }
.statechip.flag { display:inline-block; margin-right:6px; padding:3px 9px; border-style:solid; border-color:color-mix(in srgb, var(--accent) 70%, var(--line)); color:var(--accent-text); }
.bodypanel.more .cycmore { margin:6px 0 0; color:var(--soft); }
.pregband { display:flex; gap:14px; align-items:center; background:var(--card); border:1px solid var(--edge); box-shadow:var(--sh-card); border-radius:var(--r-card); padding:14px 15px; margin-bottom:8px; }
.pregweek { font-family:var(--ff-num); font-weight:600; font-size:22px; color:var(--primary); white-space:nowrap; }
.pregmeta { display:flex; flex-direction:column; gap:2px; font-size:13px; }
.pregmeta span { color:var(--soft); font-size:12.5px; }
/* Pregnancy week by week (components/PregWeekCard.jsx, spec §3.5p): the week card with its soft drawing and the ‹ › week browser. */
.pregwk .pwhead { display:flex; gap:14px; align-items:center; }
.pregwk .pwtitle { min-width:0; flex:1; } .pregwk .pwtitle .rsec { margin:0 0 4px; } .pregwk .pwtitle .rsec:focus-visible { outline:2px solid var(--primary); outline-offset:3px; border-radius:4px; }
.pregwk .pwdates { margin:2px 0 0; font-size:var(--fs-sm); color:var(--ink); font-weight:600; }
.pregwk { background:var(--card); padding:18px 16px; }
.pregwk .pwtitle .sname { font-size:20px; line-height:1.2; margin:0 0 5px; } .pregwk .pwdates { text-wrap:balance; }
.pregwk .pwnote { margin:16px 0 0; color:var(--ink); } .pregwk .pwnote + .morewrap { margin-top:16px; }
/* The typical figures (owner, 2026-12-30: "can the text be little easier to read, appears monotone"): the length and the
   weight side by side, each a tile in its own shade of the style (--primary, --accent), the number large and the words
   around it small. The tiles share their rows (subgrid), so the two numbers line up. */
.pregwk .pwsize { margin:18px 0 14px; }
.pregwk .pwfacts { display:grid; grid-template-columns:1fr 1fr; gap:0 10px; } .pregwk .pwfacts.one { grid-template-columns:1fr; row-gap:10px; }
.pregwk .pwfact { display:grid; grid-template-rows:subgrid; grid-row:span 3; align-content:start; min-width:0; padding:14px 12px; border-radius:var(--r-tile); background:color-mix(in srgb, var(--primary) 9%, var(--card)); border:1px solid color-mix(in srgb, var(--primary) 26%, var(--card)); }
.pregwk .pwfact.wt { background:color-mix(in srgb, var(--accent) 11%, var(--card)); border-color:color-mix(in srgb, var(--accent) 30%, var(--card)); }
.pregwk .pwfacts.one .pwfact { display:block; grid-row:auto; }
.pregwk .pwfact .lab { margin:0; }
.pregwk .pwfig { align-self:end; margin:10px 0 0; color:var(--soft); }
.pregwk .pwlead { display:block; font-size:13px; line-height:1.35; }
.pregwk .pwfig b { display:block; margin:3px 0 2px; font-family:var(--ff-num); font-weight:600; font-size:27px; line-height:1.15; letter-spacing:-.01em; color:var(--primary-text); } .pregwk .wt .pwfig b { color:var(--accent-text); } .pregwk .pwfig.long b { font-size:21px; }
@media (max-width:359px) { .pregwk .pwfacts:not(.one) .pwfig b { font-size:21px; } }
.pregwk .pwalt { font-size:15px; font-weight:600; line-height:1.3; }
.pregwk .pwlike { margin:10px 0 0; font-size:14px; line-height:1.45; color:var(--ink); }
.pregwk .pwcare { margin:8px 0 0; font-size:14px; line-height:1.55; color:var(--soft); } .pregwk .pwfacts + .pwcare { margin-top:16px; }
.pregwk .rfoot { margin:6px 0 0; } .pregwk .pwsize .pwcredit { margin:3px 0 0; font-size:12.5px; } .pregwk .pwcare + .pwcredit { margin-top:10px; }
.pregwk .pwlist { margin:0; padding-left:18px; font-size:15.5px; line-height:1.55; color:var(--ink); } .pregwk .pwlist li + li { margin-top:3px; }
.pregwk .pwask { margin:0; font-size:15.5px; line-height:1.55; color:var(--ink); font-style:italic; }
/* "About this note": the four parts are rows that open (Details), divided by a hairline; the length and weight rows carry
   their tile's colour. */
.pregwk .pwabout { padding-top:4px; } .pregwk .pwabout > p { margin:0; } .pregwk .pwabout > p + .pwpart { margin-top:14px; }
.pregwk .pwpart { border-top:1px solid color-mix(in srgb, var(--primary) 28%, var(--card)); } .pregwk .pwpart.wt { border-top-color:color-mix(in srgb, var(--accent) 32%, var(--card)); }
.pregwk .pwpart .morewrap { margin:0; }
.pregwk .pwpart .disclosure.more { min-height:52px; margin:0; padding:10px 0; border:none; border-radius:0; font-family:var(--ff-display); font-style:var(--disp-style); font-weight:600; font-size:16.5px; line-height:1.3; }
.pregwk .pwpart.len .disclosure.more { color:var(--primary-text); } .pregwk .pwpart.wt .disclosure.more { color:var(--accent-text); }
.pregwk .pwpart .bodypanel.more { border:none; padding:0 0 14px; }
.pregwk .pwpart p.pwcite { padding-left:12px; border-left:2px solid color-mix(in srgb, var(--accent) 45%, var(--card)); font-size:14px; line-height:1.55; color:var(--soft); }
.pregwk .pwabout .pwsrc { list-style:none; margin-top:8px; padding-left:0; } .pregwk .pwabout .pwsrc li { margin:0; }
.pregwk .pwsrc .linkbtn { min-height:44px; font-size:14px; line-height:1.35; text-align:left; text-underline-offset:3px; }
.pregwk .pwpart p.pwleaves { margin:4px 0 0; font-size:14px; line-height:1.55; color:var(--soft); }
.pregwk .pwnav { display:flex; align-items:center; gap:10px; margin-top:16px; padding-top:12px; border-top:1px solid color-mix(in srgb, var(--primary) 22%, var(--line)); }
.pregwk .pwwhere { flex:1; text-align:center; font-size:var(--fs-sm); font-weight:600; color:var(--ink); }
.pregwk .pwstep { width:44px; height:44px; flex-shrink:0; display:grid; place-items:center; border-radius:50%; border:1.5px solid color-mix(in srgb, var(--primary) 55%, var(--line)); background:var(--card); color:var(--ink); cursor:pointer; }
.pregwk .pwstep:disabled { opacity:.38; cursor:default; } .pregwk .pwstep:focus-visible { outline:2px solid var(--primary); outline-offset:2px; }
.pregwk .pwprev { transform:rotate(90deg); } .pregwk .pwnext { transform:rotate(-90deg); }
.pregwk .pwback { display:block; margin:8px auto 0; min-height:44px; }
.pregwk.pw-ahead, .pregwk.pw-past { border-style:dashed; }
.pwart { flex-shrink:0; }
.pwart-bed { fill:color-mix(in srgb, var(--card) 80%, var(--primary) 8%); }
.pwart-track { fill:none; stroke:color-mix(in srgb, var(--primary) 18%, var(--card)); stroke-width:5; }
.pwart-arc { fill:none; stroke:var(--primary); stroke-width:5; stroke-linecap:round; }
.pwart-halo { fill:color-mix(in srgb, var(--accent) 22%, transparent); }
.pwart-form { fill:color-mix(in srgb, var(--primary) 46%, var(--card)); }
.pwart-bud { fill:color-mix(in srgb, var(--accent) 52%, var(--card)); }
.pregbar { height:8px; background:color-mix(in srgb, var(--ink) 8%, var(--paper)); border-radius:4px; overflow:hidden; margin-bottom:14px; }
.pregfill { height:100%; background:linear-gradient(90deg,var(--accent),var(--primary)); }
.kickrow { display:flex; gap:10px; align-items:stretch; margin-bottom:12px; }
.kickcard .kickrow { margin-bottom:0; } .kickcard .section-lab { margin-top:0; }
.kicksheet .cta.cta-kick { min-height:64px; font-size:18px; }
.cta.cta-kick { background:color-mix(in srgb, var(--primary) 12%, var(--card)); color:var(--primary); border:1.5px solid var(--primary); }
.kickcount { display:flex; flex-direction:column; align-items:center; justify-content:center; background:var(--card); border:1px solid var(--line); border-radius:var(--r-card); padding:6px 16px; }
.kickcount b { font-family:var(--ff-num); font-size:20px; color:var(--primary); } .kickcount span { font-size:10.5px; color:var(--soft); }
/* Pregnancy (2026-12-21): the timed count of 10 movements under the kick counter, the reduced-movement line, the
   "add your due date" card and the due-date-from-last-period helper. UI colours only. */
.kicktimed { margin-top:12px; padding-top:12px; border-top:1px solid var(--line); }
.kicktimed .hint { margin:0 0 8px; }
.kickbtn { min-height:44px; width:100%; padding:10px 14px; border-radius:var(--r-inner); border:1.5px solid var(--primary); background:transparent; color:var(--primary); font:inherit; font-weight:600; font-size:var(--fs-sm); cursor:pointer; }
.kickrun { margin:0 0 8px; font-size:var(--fs-sm); color:var(--ink); } .kickrun b { font-family:var(--ff-num); color:var(--primary); margin-right:6px; }
.kicklist { list-style:none; margin:4px 0 6px; padding:0; font-size:var(--fs-sm); color:var(--ink); } .kicklist li { padding:4px 0; } .kicklist span { font-family:var(--ff-num); color:var(--soft); margin-right:8px; }
.kickundo { display:inline-flex; align-items:center; gap:6px; min-height:44px; margin-top:4px; }
.kicksaved { margin:6px 0 0; }
.kicksheet .kickcard { padding:0; } .kickopen { display:inline-flex; align-items:center; gap:6px; min-height:44px; margin-top:8px; }
.kickwarn { margin:12px 0 0; padding-top:10px; border-top:1px solid var(--line); font-size:var(--fs-sm); line-height:1.5; color:var(--ink); font-weight:600; }
.pregnodue .linkbtn { padding-left:0; }
.duefrom { margin-top:4px; } .duefrom [id$="-lmp"] { border:1px solid var(--line); border-top:0; border-radius:0 0 var(--r-inner) var(--r-inner); padding:10px 13px; }
.inp { width:100%; border:1px solid var(--line); background:var(--card); border-radius:var(--r-ctl); padding:11px 13px; font:500 13.5px var(--ff-body); color:var(--ink); margin-bottom:9px; }
.splash { padding-top:32px; text-align:left; }
.splashmark { font-family:var(--ff-display); font-weight:600; font-size:44px; }
.splashmark span { color:var(--primary); }
.splashmark .sub { font:700 13px var(--ff-body); letter-spacing:.13em; color:var(--primary-text); margin-left:9px; vertical-align:middle; position:relative; top:-3px; }
.brandmark { color:var(--brand); flex-shrink:0; }
.aboutbrand { display:flex; align-items:center; gap:10px; margin:0 0 10px; }
.aboutbrand > span { display:flex; flex-direction:column; line-height:1.25; }
.aboutbrand b { font-family:var(--ff-display); font-weight:600; font-size:16px; }
.aboutbrand .slogan { font-family:var(--ff-display); font-style:italic; font-size:14px; color:var(--primary-text); }
.splashtag.slogan { font-family:var(--ff-display); font-style:italic; font-weight:500; font-size:19px; letter-spacing:0; text-transform:none; color:var(--primary-text); margin-top:4px; }
.splashtag { font-size:12px; font-weight:700; letter-spacing:.13em; text-transform:uppercase; color:var(--primary); margin-top:2px; }
.ghostbtn { width:100%; border:1px solid var(--primary); background:none; color:var(--primary); border-radius:var(--r-ghost); font:var(--label-wght) var(--fs-cta) var(--ff-label); padding:13px; margin-top:10px; cursor:pointer; }
.consentcard { background:var(--card); border:1px solid var(--edge); border-radius:var(--r-card); padding:14px; font-size:13px; margin-bottom:12px; }
.consentopt { display:flex; gap:11px; width:100%; text-align:left; border:1px solid var(--line); background:var(--card); border-radius:var(--r-card); padding:13px; font:400 var(--fs-sm) var(--ff-body); color:var(--ink); line-height:1.5; cursor:pointer; }
.consentopt.on { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 7%, var(--card)); }
.ckbox { flex-shrink:0; width:22px; height:22px; border:2px solid var(--primary); border-radius:7px; display:flex; align-items:center; justify-content:center; font-weight:700; color:var(--primary); }

.stagechip { border:1px solid var(--line); background:var(--card); color:var(--primary-text); border-radius:var(--r-pbtn); padding:6px 10px; font:700 11px var(--ff-body); cursor:pointer; }
.stagechip.icon { width:44px; height:44px; padding:0; display:inline-flex; align-items:center; justify-content:center; }
.stagechip[aria-expanded="true"] { background:color-mix(in srgb, var(--primary) 12%, var(--card)); border-color:var(--primary); }
/* The "{stage} · change" link reads as a link, not a fourth chip. */
/* It may wrap to two lines inside its 44px box ("Perimenopause · change" at 390px), which keeps the header to one row. */
.stagechip.quiet { background:transparent; border-color:transparent; text-decoration:underline; text-underline-offset:3px; padding:6px 3px; line-height:1.2; }
.cta > svg, .ghostbtn > svg { vertical-align:-3px; margin-left:2px; }
/* Icons (components/Icon.jsx): inline SVG on currentColor. .chev is the disclosure chevron, pointing down closed and up open;
   .labico is the small accent glyph before a label. Section labels outside data areas and the Settings/palette sheets carry a 6px accent dot. */
.chev { flex-shrink:0; transition:transform var(--t-fast) var(--ease-std); }
[aria-expanded="true"] > .chev { transform:rotate(180deg); }
.labico { width:14px; height:14px; margin-right:6px; vertical-align:-2px; color:var(--accent); }
.section-lab::before { content:''; display:inline-block; width:6px; height:6px; border-radius:50%; background:var(--accent); margin-right:7px; vertical-align:1px; }
.pchart .section-lab::before, .pots .section-lab::before, .palsheet .section-lab::before, .youpage .section-lab::before { display:none; }
.obwrap { padding-top:14px; }
.obq { font-family:var(--ff-display); font-weight:600; font-size:20px; margin:6px 0 14px; font-style:var(--disp-style); }
.obopts { display:grid; gap:var(--gap); margin-bottom:18px; }
.obopt { border:1px solid var(--line); background:var(--card); box-shadow:var(--sh-opt); border-radius:var(--r-card); padding:14px; text-align:left; font:500 14.5px var(--ff-body); color:var(--ink); cursor:pointer; }
.obdots { display:flex; gap:6px; margin-bottom:16px; }
.obdots span { width:8px; height:8px; border-radius:50%; background:var(--line); }
.obdots span.on { background:var(--primary); }
.c-log { position:absolute; top:3px; right:4px; width:5px; height:5px; border-radius:50%; background:var(--accent); box-shadow:0 0 0 1.5px var(--halo); }
.c-period .c-log { background:var(--knob); }
.linkbtn { display:inline-flex; align-items:center; border:none; background:none; color:var(--primary-text); font:700 12.5px var(--ff-body); text-decoration:underline; cursor:pointer; padding:0; }
.c-wk { border:2px solid var(--accent); background:color-mix(in srgb, var(--accent) 10%, var(--card)); padding-bottom:8px; }
/* The week tag reads in a darkened accent on the tinted week cell (>= 5.1:1 in the three pregnancy palettes) and in the cell's own ink on a score fill. */
.c-wklab { position:absolute; bottom:3px; font-size:9px; font-weight:700; letter-spacing:.02em; line-height:1; color:var(--accent-text); } .c-wklab.onfill { color:inherit; }
.d-logdot { background:var(--accent); border-radius:50%; }
/* One section-label style everywhere (Home sections, Report sections, shelf brand line, form labels). */
.section-lab, .rsec, .sbrand, .lab { font-family:var(--lab-ff); font-style:var(--lab-style); font-size:var(--lab-size); font-weight:var(--lab-wght); text-transform:var(--lab-case); letter-spacing:var(--lab-track); color:var(--soft); margin:14px 0 7px; }
/* Body text sits at 1.5; display numbers, headings, labels, pills and legends are single-line pieces and keep a tight
   leading so the 1.5 body leading does not stretch cards. */
.mark, .num, .pcallout b, .rtitle, .obq, .pulserow b, .pregweek, .phaseday, .kickcount b, .meterlabel, .meterval, .sname, .splashmark, .stagecard b, .scalehead b, .msdot, .ckbox { line-height:1.15; }
.section-lab, .rsec, .sbrand, .lab, .stepno, .sub, .splashtag, .orline, .uchip, .ppill, .ev, .fchip, .streak span, .scorepill, .sevd, .dots, .kickcount span, .rmeta, .calhead { line-height:1.2; }
.flegend, .callegend, .gradlegend, .meterends, .scaleends, .nextsub, .greetsub, .rtab, .potsrtab, .loglines, .ptick { line-height:1.3; }
.scalehead, .shead, .sfoot, .fhead, .medinfo, .pregmeta, .phaseinfo, .palmeta, .rcov-text, .recaprow, .nextrow, .kickcount, .streak { line-height:1.35; }
.rsec { margin:12px 0 6px; } .sbrand { margin:0; }
.disclosure { width:100%; display:flex; justify-content:space-between; align-items:center; border:1px solid var(--line); background:var(--card); border-radius:var(--r-card); padding:12px 16px; font:700 var(--fs-md) var(--ff-body); color:var(--ink); cursor:pointer; margin:14px 0 0; }
.bodypanel { border:1px solid var(--line); border-top:none; border-radius:0 0 var(--r-card) var(--r-card); background:var(--card); padding:4px 16px 14px; }
.disclosure.more { margin:8px 0 0; min-height:44px; padding:10px 13px; border-radius:var(--r-inner); background:transparent; font-size:var(--fs-sm); text-align:left; gap:10px; }
.disclosure.more[aria-expanded="true"] { border-radius:var(--r-inner) var(--r-inner) 0 0; }
.bodypanel.more { border-radius:0 0 var(--r-inner) var(--r-inner); background:transparent; padding:8px 13px 10px; font-size:var(--fs-sm); line-height:1.55; color:var(--ink); }
.bodypanel.more[hidden] { display:none; }
.bodypanel.more p { margin:0 0 6px; } .bodypanel.more p:last-child { margin-bottom:0; }
.bodypanel.more ul { margin:0; padding-left:17px; } .bodypanel.more li { margin:0 0 5px; } .bodypanel.more li:last-child { margin-bottom:0; }
.morewrap { margin:0 0 10px; }
.mscard .disclosure.more, .pulse .disclosure.more, .pchart .disclosure.more, .card + .morewrap .disclosure.more { border:none; border-top:1px solid var(--line); border-radius:0; background:none; padding:8px 0; margin-top:8px; color:var(--primary-text); justify-content:space-between; }
.mscard .bodypanel.more, .pulse .bodypanel.more, .pchart .bodypanel.more { border:none; padding:4px 0 6px; }
.wrapchips { display:flex; flex-wrap:wrap; gap:7px; }
.minichip { border:1px solid var(--line); background:var(--card); border-radius:var(--r-chip); padding:9px 14px; font:500 12.5px var(--ff-body); color:var(--ink); cursor:pointer; }
.minichip.on { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 12%, var(--card)); color:var(--primary); font-weight:700; }
.scalerow { margin-bottom:8px; }
.scalehead { display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:-4px; }
.scalehead b { font-family:var(--ff-display); color:var(--primary); font-size:15px; }
.scalehead b.zero { color:var(--soft); }
.slider { width:100%; accent-color:var(--primary); margin:0; cursor:pointer; -webkit-appearance:none; appearance:none; height:44px; background:transparent; }
.slider::-webkit-slider-runnable-track { height:6px; border-radius:3px; background:color-mix(in srgb, var(--ink) 14%, var(--card)); }
.slider::-moz-range-track { height:6px; border-radius:3px; background:color-mix(in srgb, var(--ink) 14%, var(--card)); }
.slider::-webkit-slider-thumb { -webkit-appearance:none; width:24px; height:24px; margin-top:-9px; border-radius:50%; background:var(--primary); border:2px solid var(--card); box-shadow:var(--sh-thumb); }
.slider::-moz-range-thumb { width:24px; height:24px; border-radius:50%; background:var(--primary); border:2px solid var(--card); box-shadow:var(--sh-thumb); }
.scaleends { display:flex; justify-content:space-between; font-size:11.5px; color:var(--soft); margin-top:-6px; }
/* Connect (UI CC1): the score card is idle (em dash, --soft) until a slider moves or today is logged; the band word
   and a 4px --primary meter follow the number; the 7-day strip is palette-only (filled = logged, opacity = score,
   hollow = unlogged). The family colours never appear here: this is a relationship score, not a symptom. */
.card-idle .num { color:var(--soft); }
.cbody { flex:1; min-width:0; }
.cmeter { display:block; height:4px; border-radius:999px; background:color-mix(in srgb, var(--ink) 8%, var(--card)); margin:8px 0 6px; overflow:hidden; }
.cmeter i { display:block; height:100%; border-radius:999px; background:var(--primary); transform-origin:left; transform:scaleX(var(--v, 0)); transition:transform var(--t-slow) var(--ease-std); }
.connstrip { display:inline-flex; gap:5px; align-items:center; vertical-align:middle; margin-left:6px; }
.conndot { width:9px; height:9px; border-radius:50%; border:1.5px solid var(--primary); background:var(--primary); box-sizing:border-box; }
.conndot.off { background:transparent; border-color:color-mix(in srgb, var(--primary) 45%, var(--line)); }
.conndot.today { outline:1.5px solid var(--primary); outline-offset:1.5px; }
.cweek { font-size:var(--fs-sm); color:var(--soft); margin-top:2px; display:flex; align-items:center; flex-wrap:wrap; }
.hint.saved-line { margin:10px 0 8px; color:var(--primary-text); font-weight:600; font-size:var(--fs-sm); }
.hint.sitline { display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin:0 0 4px; font-size:var(--fs-sm); } .sitline .linkbtn { min-height:44px; font-size:var(--fs-sm); }
.meter { border:2px solid var(--line); box-shadow:var(--sh-meter); background:var(--card); border-radius:var(--r-card); padding:12px 14px; margin-bottom:var(--gap); transition:border-color var(--t-slow) var(--ease-std); }
.meterhead { display:flex; justify-content:space-between; align-items:baseline; margin-bottom:7px; }
.meterlabel { font-family:var(--ff-display); font-weight:600; font-size:16px; }
.meterval { font-family:var(--ff-display); font-weight:600; font-size:20px; display:inline-flex; align-items:center; gap:7px; }
.meterdot { width:12px; height:12px; border-radius:50%; display:inline-block; transition:background var(--t-slow) var(--ease-std); }
.metertrack { height:11px; background:color-mix(in srgb, var(--ink) 14%, var(--card)); border-radius:5px; overflow:hidden; }
/* The fill is a transform (--v = 0..1, ScoreMeter.jsx), so a change animates on the compositor; no width transition. */
.meterfill { height:100%; width:100%; border-radius:5px; transform-origin:left; transform:scaleX(var(--v, 0)); transition:transform var(--t-slow) var(--ease-std), background var(--t-slow) var(--ease-std); }
.meterends { display:flex; justify-content:space-between; font-size:10.5px; color:var(--soft); margin-top:3px; }
/* Honest empty meter: before anything is logged the label is soft, the dot and border are --line and the track is faded. */
.meter-empty .meterlabel { color:var(--soft); } .meter-empty .metertrack { opacity:.5; } .meter-empty .meterval { color:var(--soft); }
.gradlegend { display:flex; align-items:center; gap:8px; font-size:11px; color:var(--soft); margin-bottom:12px; }
.gradbar { flex:1; height:7px; border-radius:4px; }
.c-per-mark { position:absolute; bottom:3px; width:5px; height:5px; border-radius:50%; background:var(--primary); box-shadow:0 0 0 1.5px var(--halo); }
/* Flow on the period mark (L5): light or unset keeps the 5px dot; medium is a 9 × 5 pill, heavy and flooding 13 × 5. The day's
   name carries the flow in words (", heavy flow"), so the width is never the only cue. */
.c-per-mark.f-med { width:9px; border-radius:var(--r-pill); } .c-per-mark.f-heavy { width:13px; border-radius:var(--r-pill); }
.d-permark { background:var(--primary); border-radius:50%; }
.scorepill { float:none; font-size:11px; font-weight:700; color:var(--on-primary); border-radius:var(--r-chip); padding:3px 9px; white-space:nowrap; }
.palsheet { background:var(--card); border:1px solid var(--edge); border-radius:var(--r-card); padding:14px; margin-bottom:14px; box-shadow:var(--sh-sheet); }
.palsheet.palinline { background:none; border:0; padding:0; margin:0; box-shadow:none; }
.palopt { display:flex; align-items:center; gap:11px; width:100%; text-align:left; border:1px solid var(--line); background:var(--card); border-radius:12px; padding:10px 12px; margin-bottom:8px; cursor:pointer; }
.palopt.on { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 8%, var(--card)); }
.palswatches { display:flex; gap:4px; flex-shrink:0; }
.palswatches i { width:19px; height:19px; border-radius:6px; display:block; }
.palmeta { display:flex; flex-direction:column; flex:1; }
.palmeta b { font-size:13px; color:var(--ink); } .palmeta span { font-size:11px; color:var(--soft); }
.palcheck { color:var(--primary); font-weight:700; display:inline-flex; align-items:center; }
.prog { display:flex; gap:5px; margin-bottom:6px; }
.prog span { flex:1; height:5px; border-radius:3px; background:color-mix(in srgb, var(--ink) 14%, var(--card)); }
.prog span.on { background:var(--primary); }
.stepno { font-size:11px; font-weight:700; color:var(--soft); text-transform:uppercase; letter-spacing:.07em; margin-bottom:12px; }
.labErr { color:var(--bad); }
.need { color:var(--bad); font-weight:700; }
.mcrow { display:flex; flex-wrap:wrap; gap:var(--gap); }
.mc { border:1px solid var(--line); background:var(--card); border-radius:var(--r-chip); padding:9px 15px; font:500 13px var(--ff-body); color:var(--ink); cursor:pointer; }
.mc.on { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 12%, var(--card)); color:var(--primary); font-weight:700; }
.err .mc, .err .stagecard { border-color:var(--err-line); }
/* ---- control states (spec §8.4): rest / pressed / hover (pointer only) / focus-visible / disabled. Pressed = a 100ms
   scale on transform plus the selected tint, so a tap answers before the state changes. ---- */
.cy button, .cy [role=button] { -webkit-tap-highlight-color:transparent; touch-action:manipulation; }
.cta, .ghostbtn, .back, .stagecard, .disclosure, .route, .socialbtn, .obopt, .consentopt, .palopt { transition:transform var(--t-fast) var(--ease-std), background-color var(--t-fast), border-color var(--t-fast), color var(--t-fast); }
.cta:active, .ghostbtn:active, .back:active, .stagecard:active, .disclosure:active, .route:active, .socialbtn:active, .obopt:active, .consentopt:active, .palopt:active { transform:scale(.985); }
.cta:active { filter:brightness(.94); }
.mc, .chip, .pill, .takebtn, .tipclose, .sbtn, .minichip, .tab, .calcell, .scopy, .linkbtn, .key { transition:transform var(--t-fast) var(--ease-std), background-color var(--t-fast), border-color var(--t-fast), color var(--t-fast); }
.mc:active, .chip:active, .pill:active, .takebtn:active, .tipclose:active, .sbtn:active, .minichip:active, .calcell:active, .key:active { transform:scale(.96); background:color-mix(in srgb, var(--primary) 12%, var(--card)); border-color:var(--primary); }
@media (hover:hover) { .mc:hover, .chip:hover, .pill:hover, .disclosure:hover, .stagecard:hover, .takebtn:hover, .sbtn:hover, .route:hover, .obopt:hover { border-color:color-mix(in srgb, var(--primary) 55%, var(--line)); } }
/* Danger: the one destructive pill (Delete everything) is red-outlined and never takes the primary tint. */
.mc.danger { color:var(--bad); border-color:color-mix(in srgb, var(--bad) 40%, var(--line)); }
.mc.danger:active, .mc.danger.on { background:var(--bad-bg); border-color:var(--bad); color:var(--bad); }
/* Joined control: 2-5 mutually exclusive answers or views share one border (buttons keep .mc/.on and aria-pressed;
   standalone .mc pills stay for multi-select). Labels wrap to two lines rather than truncate. */
.seg { display:flex; flex-wrap:nowrap; width:100%; background:var(--card); border:1px solid var(--line); border-radius:var(--r-seg); padding:3px; gap:0; box-sizing:border-box; }
.seg .mc { flex:1 1 0; min-width:0; border:none; background:none; border-radius:var(--r-seg-in); padding:7px 4px; font-weight:700; font-size:12px; line-height:1.2; color:var(--soft); min-height:44px; text-align:center; white-space:normal; overflow-wrap:anywhere; }
.seg .mc.on { background:var(--primary); color:var(--on-primary); }
.seg .mc:active { background:color-mix(in srgb, var(--primary) 12%, var(--card)); } .seg .mc.on:active { background:var(--primary); }
.seg.scroll { overflow-x:auto; scrollbar-width:none; } .seg.scroll::-webkit-scrollbar { display:none; }
.seg.scroll .mc { flex:1 0 auto; padding:8px 12px; white-space:nowrap; }
/* Quick check-in: each question is a labelled group (.qlab) over one joined .seg of four answers. */
.qlab { font-weight:600; font-size:var(--fs-md); color:var(--ink); margin:0 0 6px; }
.welcome-line { color:var(--primary-text); margin-bottom:6px; }
/* ---- Today status and reach (UI T2): the saved line under the meter, the yesterday shortcut under the h1, the per-visit
   "Back to quick check-in", the sticky save bar (reuses .stopbar: sticky bottom, and .cy:has(.stopbar) lifts the toast) and the
   sticky edit strip under the section bar. Sticky needs no overflow-clipping ancestor; main and .cy have none. ---- */
.savedline { display:flex; gap:6px; align-items:center; font-size:var(--fs-sm); color:var(--primary-text); margin:-6px 0 10px; }
.savedline svg { flex-shrink:0; }
.linkbtn.yday { display:flex; margin:-8px 0 2px; font-size:var(--fs-md); }
.linkbtn.backquick { display:flex; margin:-4px 0 6px; }
.stopbar.savebar { z-index:3; margin:12px -16px 0; padding:10px 16px calc(10px + var(--sa-b)); background:color-mix(in srgb, var(--paper) 88%, transparent); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); border-top:1px solid var(--line); }
.savebar .cta { margin:0; }
.editbar { position:sticky; top:calc(8px + var(--sa-t)); z-index:2; background:color-mix(in srgb, var(--accent) 16%, var(--card)); border-color:var(--accent); }
/* The day just saved pops once on the patterns card (set by the save handler only; cleared after 1.2 s). */
.dot-new { transform-box:fill-box; transform-origin:center; animation:cy-pop 600ms var(--ease-std); }
.inpErr { border-color:var(--bad) !important; background:var(--bad-bg) !important; }
.errhint { font-size:var(--fs-sm); color:var(--bad); line-height:1.5; margin:14px 0 0; background:var(--bad-bg); border:1.5px solid var(--err-edge); border-radius:var(--r-inner); padding:11px 13px; }
.regcards { display:grid; gap:var(--gap); }
.stagesummary { margin-top:14px; }
.stagecard { display:flex; flex-direction:column; align-items:flex-start; gap:2px; border:1px solid var(--line); background:var(--card); border-radius:var(--r-card); padding:13px 15px; cursor:pointer; text-align:left; }
.stagecard.on { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 8%, var(--card)); }
.stagecard b { font-family:var(--ff-display); font-size:16px; color:var(--ink); font-style:var(--disp-style); } .stagecard.on b { color:var(--primary); }
.stagecard span { font-size:var(--fs-sm); color:var(--soft); }
.nav { display:flex; gap:10px; margin-top:20px; }
.back { border:1px solid var(--line); background:var(--card); color:var(--ink); border-radius:var(--r-card); padding:14px 20px; font:700 14px var(--ff-body); cursor:pointer; }
.nav .cta { flex:1; }
.plaincard { background:var(--card); border:1px solid var(--edge); border-radius:var(--r-card); padding:14px 16px; margin-bottom:var(--gap); box-shadow:var(--sh-card); }
.plain { font-size:14px; line-height:1.6; margin:0 0 10px; }
.plain:last-child { margin-bottom:0; }
.script { font-size:14px; line-height:1.6; margin:0 0 12px; padding-left:12px; border-left:3px solid var(--primary); color:var(--ink); }
.script:last-child { margin-bottom:0; }
.homehead { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:10px; }
.greet { font-family:var(--ff-display); font-weight:440; font-size:var(--fs-title); line-height:1.1; margin:0; font-style:var(--disp-style); }
.greetsub { font-size:13px; color:var(--soft); margin-top:4px; }
.streak { display:flex; flex-direction:column; align-items:center; background:var(--card); border:1px solid var(--edge); border-radius:var(--r-card); padding:8px 14px; min-width:70px; }
.streak b { font-family:var(--ff-display); font-size:22px; color:var(--primary); line-height:1; } .streak span { font-size:10.5px; color:var(--soft); margin-top:2px; }
.nextrow { display:flex; gap:12px; align-items:flex-start; padding:10px 0; border-top:1.5px solid var(--line); }
.nextrow:first-child { border-top:none; }
.nextdot { flex-shrink:0; width:9px; height:9px; border-radius:50%; background:var(--accent); margin-top:5px; }
.nexttext { font-size:var(--fs-md); } .nextsub { font-size:12px; color:var(--soft); margin-top:2px; } .nextsub.link { color:var(--primary-text); font-weight:700; }
.pulse { background:color-mix(in srgb, var(--primary) 9%, var(--card)); border:1.5px solid color-mix(in srgb, var(--primary) 25%, var(--line)); border-radius:var(--r-card); padding:12px 16px; }
.pulserow { display:flex; gap:12px; align-items:baseline; padding:6px 0; }
.pulserow b { font-family:var(--ff-display); font-size:22px; color:var(--primary); min-width:72px; } .pulserow span { font-size:var(--fs-md); }
.recaprow { display:flex; justify-content:space-between; padding:9px 0; border-top:1.5px solid var(--line); font-size:var(--fs-md); }
.recaprow:first-child { border-top:none; margin-top:8px; } .recaprow b { font-weight:700; }
.up { color:var(--good); font-weight:700; margin-left:4px; } .down { color:var(--bad); font-weight:700; margin-left:4px; } .flat { color:var(--soft); font-weight:500; margin-left:4px; }
.better { color:var(--good); font-weight:700; } .worse { color:var(--bad); font-weight:700; }
.medrow { display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 0; border-top:1.5px solid var(--line); }
.medinfo { display:flex; flex-direction:column; gap:2px; } .medinfo b { font-size:14px; } .medinfo span { font-size:var(--fs-sm); color:var(--soft); }
.medeff { color:var(--primary-text) !important; font-weight:700; } .medeff.muted { color:var(--soft) !important; font-weight:500; }
.takebtn { flex-shrink:0; border:1px solid var(--line); background:var(--card); border-radius:999px; padding:8px 13px; font:700 12px var(--ff-body); color:var(--ink); cursor:pointer; }
.takebtn.on { border-color:var(--primary); background:var(--primary); color:var(--on-primary); }
.takebtn[aria-pressed] { position:relative; padding:8px 13px 8px 34px; }
.takebtn[aria-pressed]::before { content:''; position:absolute; left:11px; top:50%; width:16px; height:9px; transform:translateY(-50%); border-radius:999px; background:var(--line); }
.takebtn[aria-pressed]::after { content:''; position:absolute; left:11px; top:50%; width:9px; height:9px; transform:translateY(-50%); border-radius:50%; background:var(--knob); box-shadow:0 0 0 1px var(--knob-edge); transition:left var(--t-fast); }
.takebtn.on[aria-pressed]::before { background:color-mix(in srgb, var(--on-primary) 45%, transparent); }
.takebtn.on[aria-pressed]::after { left:18px; box-shadow:none; background:var(--on-primary); }
.jentry { border-top:1.5px solid var(--line); padding:10px 0; } .jentry b { font-size:12px; color:var(--soft); } .jentry p { margin:4px 0 0; font-size:var(--fs-md); line-height:1.55; white-space:pre-wrap; }
.orline { display:flex; align-items:center; gap:10px; margin:14px 0 10px; font-size:11.5px; color:var(--soft); text-transform:uppercase; letter-spacing:.07em; }
.orline::before, .orline::after { content:""; flex:1; height:1.5px; background:var(--line); }
.social { display:grid; gap:var(--gap); }
.socialbtn { min-height:44px; display:flex; align-items:center; justify-content:center; gap:9px; border:1px solid var(--line); background:var(--card); border-radius:var(--r-card); padding:12px; font:700 14px var(--ff-body); color:var(--ink); cursor:pointer; }
.socialbtn:disabled { opacity:.6; }
.signin { display:grid; gap:12px; margin-top:14px; }
.signin-list { display:grid; gap:10px; }
.signin-news { display:grid; gap:6px; } .signin-news .consentopt { min-height:48px; align-items:center; } .signin-news-d { margin:0 2px; }
.newsrow .errhint, .newsrow .newsline { margin:8px 0 0; } .usage-look { min-height:44px; margin-top:6px; }
.signinbtn { min-height:52px; display:flex; align-items:center; justify-content:center; gap:10px; width:100%; border:1.5px solid var(--line); background:var(--card); border-radius:var(--r-card); padding:12px 16px; font:700 16px var(--ff-body); color:var(--ink); cursor:pointer; }
.signinbtn.apple { background:var(--ink); color:var(--paper); border-color:var(--ink); }
.signinbtn:disabled { opacity:.55; cursor:not-allowed; }
.signinbtn svg { flex-shrink:0; }
.signin-email { display:grid; gap:10px; margin-top:4px; }
.signin-code { font-size:22px; letter-spacing:.3em; text-align:center; font-variant-numeric:tabular-nums; }
.signin-again { display:flex; flex-wrap:wrap; gap:4px 14px; }
.signin-again .linkbtn, .signin-skip .ghostbtn { min-height:44px; }
.signin-skip { display:grid; gap:8px; }
.signin-try { margin-top:14px; padding-top:14px; border-top:1px solid var(--line); }
.signin-try .hint { margin:0; }
.signin-story { color:var(--ink); }
.gatedata { margin-top:22px; padding-top:16px; border-top:1px solid var(--line); text-align:left; }
.gatedata-h { margin:0 0 6px; font:600 var(--fs-md, 1rem) var(--ff-body); color:var(--ink); }
.signin-off { margin:0; }
.signin-done { display:flex; align-items:center; gap:8px; font-size:16px; font-weight:700; color:var(--ink); margin:14px 0 6px; }
.signin-done svg { color:var(--primary); flex-shrink:0; }
.signincard .acctwho { overflow-wrap:anywhere; }
.devlist { list-style:none; margin:12px 0 0; padding:0; display:grid; gap:12px; }
.devrow { border:1px solid var(--line); border-radius:var(--r-card); background:var(--card); padding:14px; }
.devrow-main { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; }
.devinfo { display:grid; gap:2px; min-width:0; }
.devinfo b { font-size:16px; color:var(--ink); }
.devstatus { font-size:15px; color:var(--soft); }
.devrow.st-connected .devstatus { color:var(--ink); font-weight:600; }
.devrow[data-kind="phone"] { --devtint:var(--tint-body); } .devrow[data-kind="ring"] { --devtint:var(--tint-mind); } .devrow[data-kind="glucose"] { --devtint:var(--tint-patterns); }
.devrow { background:linear-gradient(180deg, var(--devtint, var(--tint-you)) 0, color-mix(in srgb, var(--devtint, var(--tint-you)) 35%, var(--card)) 84px, var(--card) 100%); border-left:4px solid color-mix(in srgb, var(--primary) 45%, var(--devtint, var(--tint-you))); }
.devrow .devline b { color:var(--primary-text); }
.devicon { flex:0 0 44px; width:44px; height:44px; border-radius:14px; display:inline-flex; align-items:center; justify-content:center; background:var(--devtint, var(--tint-you)); color:var(--primary-text); border:1px solid var(--edge); }
.devrow-main .devinfo { flex:1 1 auto; }
.devpill { display:inline-block; font-size:13px; font-weight:700; line-height:1.3; color:var(--ink); padding:3px 10px; border-radius:999px; border:1px solid var(--line); background:var(--card); margin-top:2px; }
.devrow.st-connected { border-color:var(--good); }
.devrow.st-connected .devpill { border-color:var(--good); background:color-mix(in srgb, var(--good) 14%, var(--card)); }
.devrow.st-connected .devpill::before { content:""; display:inline-block; width:8px; height:8px; border-radius:50%; background:var(--good); margin-right:6px; }
.devrow.st-pending .devpill { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 10%, var(--card)); }
.devrow.st-elsewhere .devpill, .devrow.st-notSetUp .devpill { border-style:dashed; }
.devrow.st-elsewhere, .devrow.st-notSetUp { border-left-color:var(--line); }
.devrow.st-elsewhere .devicon, .devrow.st-notSetUp .devicon { background:var(--card); border-style:dashed; color:var(--soft); }
.devnote { display:block; margin-top:4px; }
.devrow .takebtn { min-height:44px; flex-shrink:0; }
.devline { font-size:16px; line-height:1.45; color:var(--soft); margin:8px 0 0; }
.devline b { color:var(--ink); font-weight:600; }
.devlead { margin-top:0; }
.devhowto { margin:12px 0 0; }
.devhowto .bodypanel p { font-size:16px; line-height:1.45; color:var(--ink); margin:0 0 10px; }
.devhow-name { margin:12px 0 2px !important; }
.devhow ol { margin:0 0 8px; padding-left:22px; font-size:16px; line-height:1.45; color:var(--ink); }
.devhow ol li { margin:0 0 4px; }
.devhowto .bodypanel .devhow-note { color:var(--soft); }
.devhome-acts { display:flex; flex-wrap:wrap; align-items:center; gap:8px 16px; margin-top:10px; }
/* 2026-11-25 (upgrade-enterprise Task 5): Home's "Connect a device" card stands apart in every style: its whole surface in
   the ring/watch tint (the device rows' --tint-mind), a primary left edge like the device rows, their icon chips and a
   filled "See devices". Specific enough to win over the style skins' card rules, so Mono and Clear keep it tinted too (their
   tints are their own neutral greys, so the edge and the filled button carry the distinction there). Tokens only. */
.cy[data-style] .v2card.devhome[data-tint] { background:linear-gradient(160deg, var(--tint-mind) 0, color-mix(in srgb, var(--tint-mind) 70%, var(--card)) 100%) var(--card); border-left:4px solid color-mix(in srgb, var(--primary) 70%, var(--tint-mind)); }
.devhome-chips { display:flex; gap:8px; margin:2px 0 10px; }
.devhome-chips .devicon[data-kind="phone"] { --devtint:var(--tint-body); } .devhome-chips .devicon[data-kind="ring"] { --devtint:var(--tint-patterns); }
.devhome-chips .devicon { border-color:color-mix(in srgb, var(--primary) 30%, var(--edge)); }
.devhome-acts .devhome-go { width:auto; flex:0 0 auto; min-height:44px; padding:10px 20px; margin:0; }
.devhome-acts .linkbtn { min-height:44px; }
.evcard .inp { margin-bottom:10px; }
.evout { margin-top:14px; border-top:1px solid var(--line); padding-top:12px; }
.evout:focus { outline:none; }
.evout:focus-visible { outline:2px solid var(--primary); outline-offset:4px; border-radius:8px; }
.evmark { font-size:14px; font-weight:700; color:var(--primary); text-decoration:none; padding:0 1px; vertical-align:super; line-height:1; }
.evmark:focus-visible { outline:2px solid var(--primary); outline-offset:2px; border-radius:4px; }
.evsrcs { margin:6px 0 10px; padding-left:24px; display:grid; gap:6px; }
.evsrcs li { font-size:16px; line-height:1.4; color:var(--soft); }
.evsrc { display:inline-flex; align-items:center; min-height:44px; font-size:16px; text-align:left; padding:0; overflow-wrap:anywhere; }
.evhost { display:block; font-size:14px; color:var(--soft); }
.evnote { margin-top:10px; }
.psh-voicenote { margin:6px 0 0; text-align:center; }
.srcdevices { display:inline-flex; align-items:center; gap:8px; margin:4px 0 10px; min-height:44px; }
.socialdot { width:12px; height:12px; border-radius:50%; }
/* ---- UI O1: onboarding. Splash motif + promise rows; step 1 providers 3-up (Apple leftmost, inline marks); the stage
   cards carry their palette swatch and the chosen one a check; the consent cadence is a two-column grid; each step slides
   in (cy-slide-in / cy-slide-back, defined here) and hands focus to its heading. Under the reduce rule steps appear at once. ---- */
.splashmotif { display:block; margin:0 0 10px -2px; }
.splashwhy { list-style:none; margin:0 0 14px; padding:0; display:grid; gap:8px; }
.splashwhy li { display:flex; align-items:center; gap:10px; font-size:var(--fs-lg); font-weight:600; color:var(--ink); line-height:1.35; }
.splashwhy svg { flex-shrink:0; color:var(--accent); }
.splashpromise-h { margin:0 0 8px; }
.splashpromise { list-style:none; margin:0 0 16px; padding:0; display:grid; gap:8px; }
.splashpromise li { display:flex; align-items:flex-start; gap:8px; font-size:var(--fs-md); line-height:1.5; color:var(--soft); }
.splashpromise svg { flex-shrink:0; margin-top:3px; color:var(--primary-text); }
.ghostbtn.splashrestore { margin-top:10px; }
.cadwrap { margin:-2px 0 12px; padding:10px 0 2px 12px; border-left:2px solid var(--line); }
.aboutyou .morewrap + .morewrap { margin-top:6px; }
.rfoot b { font-weight:500; font-size:11px; letter-spacing:.04em; }
.social { grid-template-columns:repeat(3, 1fr); }
.socialbtn { padding:10px 6px; font-size:13px; gap:6px; min-height:44px; }
.socialbtn svg { flex-shrink:0; }
.ghostbtn.quiet { border-color:var(--line); color:var(--ink); font-weight:600; }
.inp { min-height:44px; } .inp::placeholder { color:var(--soft); }
.rfoot.inphelp { margin:-3px 0 10px 2px; }
.stagecard { position:relative; }
.swatch-dot { position:absolute; right:15px; top:16px; width:10px; height:10px; border-radius:50%; }
.stagecard.on .swatch-dot { display:none; }
.stagecheck { position:absolute; right:13px; top:13px; color:var(--primary); }
.cadgrid { grid-template-columns:1fr 1fr; gap:var(--gap); }
.cadgrid .stagecard { padding:10px 12px; min-height:56px; } .cadgrid .stagecard b { font-size:14px; } .cadgrid .stagecard span { font-size:11.5px; }
.cadgrid > .stagecard:last-child:nth-child(odd) { grid-column:1 / -1; }
.rlist.icons { list-style:none; padding-left:0; line-height:1.5; } .rlist.icons li { display:flex; align-items:flex-start; gap:8px; } .rlist.icons li + li { margin-top:2px; }
.rlist.icons .labico { width:16px; height:16px; margin:2px 0 0; }
.regstep.fwd { animation:cy-slide-in var(--t-base) var(--ease-in); } .regstep.back { animation:cy-slide-back var(--t-base) var(--ease-in); }
@keyframes cy-slide-in { from { opacity:0; transform:translateX(24px) } }
@keyframes cy-slide-back { from { opacity:0; transform:translateX(-24px) } }
.disp:focus { outline:none; }
.prog span { transition:background var(--t-slow); }
.obback { display:block; margin:-6px 0 12px; }

/* Milestones: a progress timeline (a line through small nodes), not a list of choices. */
.mscard { padding:12px 16px 8px; margin-bottom:var(--gap); } .mscard .morewrap { margin:2px 0 0; }
.msteps { list-style:none; margin:2px 0 8px; padding:0; display:flex; align-items:center; }
.mstep { position:relative; flex:1; display:flex; justify-content:center; align-items:center; }
.mstep::before { content:""; position:absolute; left:0; right:0; top:50%; height:2px; margin-top:-1px; background:var(--line); }
.mstep:first-child::before { left:50%; } .mstep:last-child::before { right:50%; }
.mstep.done::before { background:var(--primary); } .mstep .msdot { position:relative; }
.mstep.done .msdot { background:var(--primary); border-color:var(--primary); color:var(--on-primary); }
.msnext { font-size:var(--fs-md); margin:0; line-height:1.5; } .msnext .msbar { display:inline-block; vertical-align:middle; margin-left:8px; }
.dgrid { display:grid; grid-template-columns:1fr 1fr; gap:var(--gap); margin-top:14px; }
.dgrid .disclosure { margin:0; min-height:44px; padding:10px 12px; font-size:12.5px; text-align:left; gap:8px; }
.dgrid > .disclosure:last-child:nth-child(odd) { grid-column:1 / -1; }
.disclosure.on { border-color:var(--primary); color:var(--primary); }
.bodypanel.detached { border-top:1.5px solid var(--line); border-color:var(--primary); border-radius:var(--r-card); margin-top:8px; }
.ptitle { font-weight:700; font-size:13.5px; margin:10px 0 0; }
.pulse .morewrap { margin:6px 0 0; } .ptap { color:var(--soft); }
.mstrip { list-style:none; margin:0; padding:0 0 0 2px; }
.ms { position:relative; display:flex; align-items:center; gap:12px; padding:6px 0 6px 0; font-size:13px; color:var(--soft); }
.ms::before { content:""; position:absolute; left:8px; top:0; bottom:0; width:2px; background:var(--line); }
.ms:first-child::before { top:50%; } .ms:last-child::before { bottom:50%; }
.ms.done { color:var(--ink); }
.msdot { position:relative; flex-shrink:0; width:18px; height:18px; border-radius:50%; border:2px solid var(--line); background:var(--card); display:flex; align-items:center; justify-content:center; font-size:10.5px; font-weight:700; box-sizing:border-box; }
.ms.done .msdot { background:var(--primary); border-color:var(--primary); color:var(--on-primary); }
.ms.done + .ms::before { background:linear-gradient(var(--primary), var(--primary) 50%, var(--line) 50%); }
.ms.done + .ms.done::before, .ms.done:first-child::before { background:var(--primary); }
.mslabel { flex:1; }
.msbar { width:56px; height:6px; background:color-mix(in srgb, var(--ink) 12%, var(--card)); border-radius:3px; overflow:hidden; }
.msbar i { display:block; height:100%; background:var(--primary); }
/* ---- Home (UI H1): done CTA, today line, doors with status, first-run sketch, quiet pulse, week bar, milestone moment ---- */
.cta.done { background:var(--card); color:var(--primary-text); border:1.5px solid var(--primary); }
.todayline { display:flex; gap:8px; align-items:center; width:100%; min-height:44px; border:none; background:none; text-align:left; font:500 var(--fs-md) var(--ff-body); color:var(--soft); padding:4px 2px; margin:-4px 0 6px; cursor:pointer; line-height:1.3; }
.todayline .fdot { width:8px; height:8px; } .todayline .todaytick { flex:none; color:var(--primary); }
.card.insight { background:color-mix(in srgb, var(--primary) 6%, var(--card)); }
.card.insight .fdot { width:8px; height:8px; margin-right:6px; vertical-align:1px; }
.streak.warm { border-color:var(--accent); } .streak.warm b { color:color-mix(in srgb, var(--accent) 70%, var(--ink)); }
.dsub { color:var(--soft); font-weight:500; }
.nextrow[role=button]:active { background:color-mix(in srgb, var(--primary) 6%, transparent); }
.pchart-soon { padding:12px 16px 14px; } .pchart-soon svg { display:block; width:100%; height:auto; margin:0 0 6px; } .pchart-soon .plain { margin:0 0 8px; }
.msbar.three { display:grid; grid-template-columns:1fr 1fr 1fr; gap:3px; width:100%; background:none; overflow:visible; }
.msbar.three i { background:color-mix(in srgb, var(--ink) 12%, var(--card)); border-radius:3px; } .msbar.three i.on { background:var(--primary); }
.pchart .pcallout.top { border-top:none; margin:0; padding-top:0; } .pcallout.top b { font-size:20px; }
/* Patterns (P1): the takeaway and legend above the plot, a day card with ‹ › steps, a once-only draw-in, the numbers as text,
   an action row under every insight. Home's compact card (.pcallout.top above) is untouched by these. */
.pchart .pcallout.pcallout-top { border-top:none; border-bottom:1px solid var(--line); margin:0 0 10px; padding:0 0 9px; }
.pcallout-top b { color:var(--primary); font-size:var(--fs-num); display:inline-flex; align-items:baseline; gap:4px; }
.ptri { flex-shrink:0; align-self:center; } .pword { font-family:var(--ff-body); font-size:var(--fs-sm); font-weight:700; color:var(--primary-text); }
.flegend-top { margin:0 0 6px; }
.seg .mc.mc-soon { display:flex; align-items:center; justify-content:center; color:var(--soft); font-weight:600; cursor:default; border:1.5px dashed var(--line); margin:-1.5px; }
.pday-h { display:flex; justify-content:space-between; align-items:center; gap:8px; }
.pday-nav { padding-top:4px; } .psteps { display:inline-flex; gap:2px; margin:-6px -8px -6px 0; flex-shrink:0; }
.pstep { min-width:44px; min-height:44px; justify-content:center; text-decoration:none; font-size:22px; line-height:1; border-radius:var(--r-inner); padding-bottom:3px; }
.pstep[aria-disabled="true"] { color:var(--soft); opacity:.45; cursor:default; }
.pday-in { animation:cy-fade-rise 120ms var(--ease-in); }
.pselg { transition:transform var(--t-fast) var(--ease-std); }
.pline-draw { stroke-dasharray:1; stroke-dashoffset:1; animation:cy-draw 600ms var(--ease-in) forwards; }
.pdots-in { animation:cy-fade-rise 300ms var(--ease-in) 450ms both; }
.pnums { margin:0; padding-left:18px; } .pchart .morewrap { margin:0; } .pchart .pline + .morewrap { margin-top:4px; }
.aline { margin:0; padding:0 15px 10px; background:color-mix(in srgb, var(--primary) 10%, var(--card)); border:1px solid var(--edge); border-top:none; border-radius:0 0 var(--r-card) var(--r-card); }
.aline .linkbtn { font-size:var(--fs-sm); } .advice-mid { border-radius:0; }
.pchart-soon .pline { margin:8px 0 0; }
.pulse.quiet { background:var(--card); border-color:var(--line); padding:10px 14px; }
.pulse.quiet .pulserow { padding:0; } .pulse.quiet .pulserow b { min-width:auto; font-size:16px; } .pulse.quiet .pulserow span { font-size:var(--fs-md); color:var(--soft); }
.pulse.quiet .rfoot { margin-top:4px !important; } .pulse.quiet .morewrap { margin:0; } .pulse.quiet .disclosure.more { margin-top:4px; padding:4px 0; }
.seclite { text-transform:none; letter-spacing:0; font-weight:600; }
.wkbar { margin:2px 0 10px; }
.wktrack { display:grid; grid-template-columns:12fr 15fr 13fr; gap:3px; height:6px; }
.wkseg { position:relative; display:block; height:6px; border-radius:3px; background:color-mix(in srgb, var(--ink) 12%, var(--card)); }
.wkseg b { position:absolute; left:0; top:0; bottom:0; border-radius:3px; background:var(--primary); }
.wkseg u { position:absolute; top:50%; width:12px; height:12px; margin:-6px 0 0 -6px; border-radius:50%; background:var(--primary); border:2px solid var(--card); box-sizing:border-box; box-shadow:0 0 0 1px var(--primary); }
.wkticks { display:grid; grid-template-columns:12fr 15fr 13fr; gap:3px; margin-top:3px; font-size:10.5px; font-weight:700; color:var(--soft); line-height:1.2; }
.wkticks span:last-child { display:flex; justify-content:space-between; } .wkticks em { font-style:normal; font-weight:500; }
.mstep.new .msdot { animation:cy-pop 350ms var(--ease-std); } .mstep.new::before { transform-origin:left; animation:cy-grow 300ms var(--ease-in); }
/* ---- Milestones (UI M1): you are here ---- */
.roadhead { display:flex; justify-content:space-between; align-items:center; gap:10px; margin:0 0 8px; } .roadhead .disp { margin:0; } .roadhead .linkbtn { min-height:44px; flex-shrink:0; font-size:var(--fs-sm); text-align:right; }
.pregbar.road { height:6px; border-radius:3px; background:color-mix(in srgb, var(--ink) 10%, var(--card)); overflow:hidden; margin:0 0 12px; }
.ppill.now { background:var(--primary); border-color:var(--primary); color:var(--on-primary); }
.ppill.soon { border-color:var(--primary); color:var(--primary-text); background:color-mix(in srgb, var(--primary) 10%, var(--card)); }
.ppill.done { background:color-mix(in srgb, var(--primary) 12%, var(--card)); color:color-mix(in srgb, var(--primary) 80%, var(--ink)); border-color:transparent; }
.ppill.later { opacity:.85; }
.shelfc.done { display:grid; grid-template-columns:auto 1fr auto; align-items:center; column-gap:10px; padding:8px 14px; }
.shelfc.done .shead { display:contents; } .shelfc.done .sbrand { order:1; white-space:nowrap; } .shelfc.done .sname { order:2; font-size:var(--fs-md); font-family:inherit; font-weight:600; margin:0; } .shelfc.done .ppill { order:3; } .shelfc.done .hint { display:none; }
.shelfc.now { border-color:var(--primary); box-shadow:0 0 0 3px color-mix(in srgb, var(--primary) 14%, transparent); }
/* lib/schedule.js (2026-12-21): a roadmap card's details and the shared done / schedule / skip controls (components/PlanActions.jsx). */
.plancard.st-done, .plancard.st-skip { background:color-mix(in srgb, var(--card) 70%, var(--bg)); }
.plancard .disclosure.more { margin-top:8px; }
.planwhen { font-size:var(--fs-md); font-weight:600; color:var(--ink); margin:8px 0 2px; line-height:1.45; }
.planopen { font-size:var(--fs-sm); line-height:1.5; color:var(--ink); border-left:3px solid var(--line); padding:2px 0 2px 10px; margin:8px 0; }
.planwhere { margin:10px 0 0; padding-top:8px; border-top:1px solid var(--line); }
.planwhere .shoplink { min-height:44px; }
.planact { margin-top:10px; padding-top:10px; border-top:1px solid var(--line); }
.planline { font-size:var(--fs-md); font-weight:700; color:var(--ink); margin:0 0 8px; }
.planform { margin-top:10px; display:grid; gap:6px; }
.planform .lab { margin:4px 0 0; }
.plancal { margin-top:10px; }
.plancheck { display:flex; align-items:center; gap:10px; min-height:44px; font-size:var(--fs-md); color:var(--ink); cursor:pointer; }
.plancheck input { width:20px; height:20px; flex:0 0 auto; accent-color:var(--primary); }
/* Cycle reminders (components/CycleReminders.jsx, spec §3.5o): a switch row per reminder; its time and days-ahead under it while on. */
.cyclerem .crrow + .crrow { border-top:1.5px solid var(--line); margin-top:4px; padding-top:6px; }
.cropts { display:flex; flex-wrap:wrap; gap:10px 14px; padding:2px 0 10px; }
.crfield { display:flex; flex-direction:column; gap:4px; font-size:var(--fs-sm); color:var(--soft); flex:1 1 130px; min-width:0; }
.crfield .inp { min-height:44px; width:100%; }
.crdetail { margin-top:6px; } .crdetail .rfoot { margin-top:0; }
.crlist { list-style:none; margin:0; padding:0; display:grid; gap:10px; }
.crlist li { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; font-size:var(--fs-md); color:var(--ink); line-height:1.45; }
.crlist li span { flex:1 1 200px; } .crlist .ghostbtn { width:auto; margin:0; min-height:44px; }
.apptremind { margin-top:14px; padding-top:10px; border-top:1px solid var(--line); }
.apptitem .disclosure.more { margin:0 0 6px; }
.shelfc .linkbtn.plan { min-height:44px; margin:0 0 -10px; font-size:var(--fs-sm); }
.rsec.tri { display:flex; justify-content:space-between; align-items:baseline; gap:8px; border-bottom:2px solid var(--line); padding-bottom:4px; margin:14px 0 8px; } .rsec.tri.now { border-color:var(--primary); color:var(--primary-text); } .rsec.tri .tricount { letter-spacing:0; text-transform:none; font-weight:600; }
/* ---- accessibility ---- */
/* Reduce, don't remove: movement (keyframes, transform/size transitions) goes away, the 100ms colour and opacity
   feedback that tells a reduced-motion user a tap registered stays. */
@media (prefers-reduced-motion: reduce) { .cy *, .cy *::before, .cy *::after { animation:none !important; transition-property:background-color,border-color,color,opacity !important; transition-duration:var(--t-fast) !important; } }
@media (prefers-reduced-motion: reduce) { .pline-draw { stroke-dashoffset:0; } .pdots-in { opacity:1; } }
/* ---- shared motion (performance budget): anything continuous animates transform/opacity only; will-change only on
   .toast.show and .tabpanel; nothing scroll-linked; no rAF loops except the 250ms score tween. Each runs once per
   mount behind a ref, <= 600ms, and reduceMotion() (lib/motion.js) guards every scrollIntoView, tween and draw-in. ---- */
@keyframes cy-fade-rise { from { opacity:0; transform:translateY(4px) } }
@keyframes cy-pop { 50% { transform:scale(1.22) } }
@keyframes cy-draw { to { stroke-dashoffset:0 } }
@keyframes cy-spin { to { transform:rotate(360deg) } }
@keyframes cy-pulse { 50% { opacity:.45 } }
@keyframes cy-grow { from { transform:scaleX(0) } }
button:focus-visible, input:focus-visible, textarea:focus-visible, [tabindex]:focus-visible { outline:3px solid var(--primary); outline-offset:2px; border-radius:8px; }
.tab { min-height:44px; padding:12px 8px; }
/* The tab bar scrolls sideways (overflow-x:auto), which clips anything drawn outside it, so a tab's ring sits just inside the tab. */
.tab:focus-visible { outline-offset:-3px; }
.seg.scroll .mc:focus-visible { outline-offset:-3px; } .seg.scroll .mc.on:focus-visible { outline-color:var(--card); }
.mc, .pill, .takebtn, .sbtn, .orgbtn, .stagechip, .topbtn, .linkbtn, .ghost, .route, .inp, .slider, .minichip, .scopy, .palopt, .calcell, .key { min-height:44px; }
.sdot.on, .c-per-mark { outline:1.5px solid var(--mark-edge); }
.wearbtns { display:flex; gap:6px; flex-shrink:0; align-items:center; }
.wearconfirm { margin:2px 0 12px; }
.wearconfirm .ghostbtn { margin-top:8px; }
.sbtn:disabled, .sbtn[aria-disabled="true"] { cursor:default; color:var(--soft); border-color:var(--line); border-style:dashed; font-weight:600; }
button[aria-disabled="true"] { cursor:default; }
.statechip { font:700 11px var(--ff-body); color:var(--soft); border:1.5px dashed var(--line); border-radius:var(--r-chip); padding:6px 10px; align-self:center; line-height:1.2; }
.emailpreview { resize:vertical; font:500 12.5px/1.5 var(--ff-body); white-space:pre-wrap; user-select:text; -webkit-user-select:text; }
/* ---- Ask (UI A1): starters that always answer, the answer landed on with its source up top, a copyable visit question ---- */
.askstart { margin-bottom:4px; } .askstart .section-lab { margin-top:6px; }
.askintro { background:color-mix(in srgb, var(--primary) 7%, var(--card)); border:1.5px solid color-mix(in srgb, var(--primary) 25%, var(--line)); border-radius:var(--r-card); padding:10px 14px 4px; margin-bottom:6px; }
.askintro .section-lab { margin-top:0; }
.askstarters { display:flex; gap:8px; overflow-x:auto; scrollbar-width:none; margin:-5px -16px 12px; padding:5px 16px 6px; }
.askstarters::-webkit-scrollbar { display:none; }
.askintro .askstarters { margin:-5px -14px 4px; padding:5px 14px 6px; }
.askstarter { flex-shrink:0; border:1px solid var(--line); background:var(--card); border-radius:var(--r-chip); padding:11px 14px; font:500 13px var(--ff-body); color:var(--primary-text); min-height:44px; cursor:pointer; transition:transform var(--t-fast) var(--ease-std), background-color var(--t-fast), border-color var(--t-fast); }
.askstarter:active { transform:scale(.97); border-color:var(--primary); background:color-mix(in srgb, var(--primary) 10%, var(--card)); }
@media (hover:hover) { .askstarter:hover { border-color:var(--primary); } }
label.section-lab { display:block; margin:12px 0 6px; }
.askcount { margin:-4px 0 8px; text-align:right; }
.askspin { display:inline-block; width:14px; height:14px; border:2px solid color-mix(in srgb, var(--on-primary) 40%, transparent); border-top-color:var(--on-primary); border-radius:50%; margin-right:8px; vertical-align:-2px; animation:cy-spin 800ms linear infinite; }
/* The one keyframe kept under reduced motion: the busy ring stops turning and breathes in opacity instead (no movement), so the wait still reads as live. */
@media (prefers-reduced-motion: reduce) { .askspin { border-color:var(--on-primary); animation:cy-pulse 1.4s ease-in-out infinite !important; } }
.askout:not(:empty) { margin-top:14px; } .askout:focus-visible { outline-offset:3px; border-radius:var(--r-card); }
.askcard { display:block; margin:0 0 var(--gap); animation:cy-fade-rise var(--t-base) var(--ease-in); }
.askcard.askurgent { border-color:var(--bad); box-shadow:0 0 0 3px var(--bad-bg); }
.asksrc { display:flex; gap:9px; align-items:baseline; margin-bottom:10px; }
.asksrc .uchip { white-space:nowrap; }
.asksrc-q { font-size:var(--fs-sm); color:var(--soft); line-height:1.4; min-width:0; overflow-wrap:anywhere; }
.u-ai { background:color-mix(in srgb, var(--accent) 18%, var(--card)); color:color-mix(in srgb, var(--accent) 75%, var(--ink)); }
.askcard .asktext { line-height:1.6; } .askcard .asktext + .asktext { margin-top:8px; }
.askcard .askev { margin:10px 0 0; padding-left:12px; border-left:3px solid color-mix(in srgb, var(--primary) 35%, var(--card)); font-size:var(--fs-sm); line-height:1.55; color:var(--ink); }
.askev-lab { font-weight:700; color:var(--soft); }
/* One citation per line, with the sentence kept whole for anything that reads the text (inline-block, not block, and pre-wrap so the "; " survives). */
.askev-i { display:inline-block; width:100%; white-space:pre-wrap; }
.askvisit { margin-top:10px; } .askvisit .linkbtn.askcopy { display:inline-flex; margin:-2px 0 -6px; font-size:var(--fs-sm); }
.askagain .section-lab { margin-top:12px; } .askagain .askstarters { margin-bottom:4px; }
.askcard .ghostbtn { margin-top:10px; } .askcard .ghostbtn + .rfoot { margin-top:6px; }
.askfoot { border-top:1px solid var(--line); margin-top:10px; padding-top:1px; } .askfoot .rfoot { margin-top:8px; }
/* ---- POTS add-on (scoped to .pots and the stand-test runner; chrome only — data colours come from RAMPS) ---- */
.sr-only { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }
.pots .cta, .pots .ghostbtn { min-height:56px; }
.pots .mc, .pots .takebtn, .pots .sbtn, .pots .linkbtn, .pots .pill, .pots .chip { min-height:44px; }
.pots .linkbtn, .pots .sbtn { min-width:44px; }
.pots .obq { margin:0 0 10px; }
.minichip.big { min-height:44px; padding:10px 15px; font-size:13px; }
.pots .wearbtns { flex-shrink:1; flex-wrap:wrap; justify-content:flex-end; min-width:0; }
.pots .medinfo { min-width:0; overflow-wrap:anywhere; }
.pots .inp, .pots .slider { min-height:44px; }
.pots .linkbtn, .pots .ghostbtn, .pots .sbtn, .pots .scalehead b, .potslink { color:var(--primary-text); }
.pots .disclosure, .potslink { min-height:44px; }
.potsgrid { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px; }
.potsgrid .route { min-height:72px; justify-content:center; align-items:flex-start; text-align:left; font-size:14px; padding:12px; }
.potsgrid .route span { font-size:12px; }
/* Day and week bars (POTS Patterns DayBars, Move weekly bars): the rows set their own grid-template-columns inline; the fill is var(--ramp-mid). */
.bars { display:grid; gap:8px; margin-top:6px; }
.brow { display:grid; grid-template-columns:108px 1fr 24px; align-items:center; gap:9px; }
.blab { font-size:12px; } .btrack { height:10px; background:color-mix(in srgb, var(--ink) 14%, var(--card)); border-radius:5px; overflow:hidden; }
.bfill { height:100%; } .bval { font-size:11.5px; color:var(--soft); text-align:right; }
.goalbar { height:10px; background:var(--line); border-radius:5px; overflow:hidden; margin:8px 0 4px; }
.goalfill { height:100%; background:var(--primary); border-radius:5px; }
.pots-timer { font-family:var(--ff-display); font-weight:600; font-size:54px; line-height:1.1; text-align:center; font-variant-numeric:tabular-nums; margin:6px 0 10px; color:var(--ink); }
.cta.stopbtn { background:var(--bad); color:var(--on-bad); min-height:56px; font-size:15px; }
.cta.stopbtn.top { margin:2px 0 12px; }
.stopbar { position:sticky; bottom:0; z-index:5; background:var(--paper); padding:10px 0 calc(10px + var(--sa-b)); margin-top:12px; }
html:has(.pots-run .stopbar) { scroll-padding-bottom:calc(90px + var(--sa-b)); }
.potsreport .routes { flex-wrap:wrap; }
.potsreport .route { flex:1 1 140px; min-height:56px; color:var(--primary-text); }
.potsreport .route[aria-disabled="true"] { border-style:dashed; cursor:default; }
.potstablewrap { overflow-x:auto; margin:4px 0 10px; }
.potstablewrap:focus-visible { outline:2px solid var(--primary); outline-offset:2px; }
.potsrtab { font-size:11.5px; }
.potsrtab caption { text-align:left; font-weight:700; font-size:12.5px; color:var(--ink); padding:6px 0 4px; }
.potsrtab th, .potsrtab td { padding-right:8px; vertical-align:top; white-space:pre-line; color:var(--ink); }
.rcover { background:var(--card); border:1px solid var(--edge); box-shadow:var(--sh-card); border-radius:var(--r-card); padding:13px 15px 12px; margin-bottom:8px; }
.rcov-top { display:flex; gap:12px; align-items:baseline; }
.rcov-num { font-size:30px; min-width:0; } .rcov-num small { font-size:16px; font-weight:600; color:var(--soft); margin-left:1px; }
.rcov-text { display:flex; flex-direction:column; gap:1px; font-size:13.5px; } .rcov-text span { font-size:12px; color:var(--soft); }
.rcov-cells { display:grid; grid-template-columns:repeat(30, 1fr); gap:2px; margin-top:10px; }
.rcov-cells i { display:block; height:8px; border-radius:2px; background:var(--line); } .rcov-cells i.on { background:var(--primary); }
.finding { padding:9px 0; border-top:1px solid var(--line); } .finding:first-child { padding-top:0; border-top:none; } .finding:last-child { padding-bottom:0; }
.fhead { display:flex; align-items:center; gap:7px; font-size:14px; } .fhead b { flex:1; min-width:0; }
.fchip { flex-shrink:0; font-size:11px; font-weight:700; color:var(--ink); border-radius:var(--r-chip); padding:3px 9px; white-space:nowrap; }
.fmeter { position:relative; height:8px; border-radius:4px; background:color-mix(in srgb, var(--fc) 14%, var(--card)); margin:8px 0 6px; overflow:hidden; }
.fmeter i { position:absolute; left:0; top:0; height:100%; border-radius:4px; }
.fm-any { background:color-mix(in srgb, var(--fc) 45%, var(--card)); } .fm-strong { background:var(--fc); box-shadow:2px 0 0 var(--card); }
.fsub { font-size:13px; color:var(--soft); margin:0; } .fsub .up, .fsub .down, .fsub .flat { margin-left:0; }
.fstat { display:flex; gap:12px; align-items:baseline; } .fstat .num { font-size:24px; min-width:56px; flex-shrink:0; white-space:nowrap; } .fstat .plain { flex:1; min-width:0; margin:0; }
.cyclesvg { display:block; width:100%; height:auto; margin:4px 0 2px; overflow:visible; } .cyclesvg text { font-family:var(--ff-body); }
.meaning { border-left:3px solid var(--line); padding-left:11px; margin:0 0 12px; } .meaning .plain { margin:2px 0 0; }
.mhead { display:block; font-size:13px; } .mnote { color:var(--soft); font-size:13px; }
.scriptrow { display:flex; align-items:flex-start; gap:9px; margin:0 0 10px; } .scriptrow:last-child { margin-bottom:0; }
.scriptrow .script { flex:1; min-width:0; margin:0; } .scriptrow .script:last-child { margin-bottom:0; }
.sbadge { flex-shrink:0; width:22px; height:22px; border-radius:50%; background:color-mix(in srgb, var(--primary) 12%, var(--card)); color:var(--primary); font-size:11.5px; font-weight:700; display:inline-flex; align-items:center; justify-content:center; margin-top:1px; }
.scopy { flex-shrink:0; align-self:flex-start; padding:0 2px; }
.tbar { display:inline-block; vertical-align:middle; width:46px; height:6px; border-radius:3px; background:color-mix(in srgb, var(--fc) 14%, var(--card)); margin-right:7px; overflow:hidden; }
.tbar i { display:block; height:100%; border-radius:3px; background:var(--fc); }
.plaincard.urgent { border:2px solid var(--bad); }
.plaincard.urgent .uchip { display:inline-block; margin-bottom:6px; }
/* Toast (spec §12): always in the DOM, faded and slid in over --t-base, out over 150ms; its lifetime scales with length
   (App.jsx ping, 2.6s to 8s). .long (over 60 characters) is a left-aligned rounded block instead of a centred pill. */
.toast { position:fixed; left:50%; transform:translate(-50%, 8px); bottom:calc(20px + var(--sa-b)); background:var(--ink); color:var(--on-ink); font-size:13px; line-height:1.4; padding:9px 16px; border-radius:999px; max-width:86%; text-align:center; z-index:9; opacity:0; pointer-events:none; box-shadow:var(--sh-toast); transition:opacity 150ms var(--ease-out), transform 150ms var(--ease-out); }
.toast::before { content:''; display:inline-block; width:7px; height:7px; border-radius:50%; background:var(--toast-dot); margin-right:8px; vertical-align:1px; }
.toast.show { opacity:1; pointer-events:auto; transform:translate(-50%, 0); transition-duration:var(--t-base); transition-timing-function:var(--ease-in); will-change:transform; }
.toast.long { text-align:left; border-radius:14px; padding:11px 14px; max-width:92%; }
.cy:has(.stopbar) .toast { bottom:calc(86px + var(--sa-b)); }
/* ---- UI R1: Report — appointment line, ramp-tinted cover, threshold meters, softened rails, route hierarchy,
   picked questions, print. Family / ramp colours stay on the data marks only; the chrome is the stage palette. ---- */
.rappt { display:flex; flex-wrap:wrap; align-items:center; gap:0 6px; font-size:var(--fs-md); color:var(--soft); margin:-8px 0 10px; min-height:44px; }
.rappt b { color:var(--ink); } .rappt .linkbtn { font-size:var(--fs-md); }
.rcov-meta { margin-top:1px; }
.rcov-cells i.on { box-shadow:inset 0 0 0 1px var(--cell-edge); }
.rcov-cells i.today { background:transparent; box-shadow:inset 0 0 0 1.5px var(--primary); }
.rcov-today { font-size:var(--fs-sm); color:var(--soft); margin:8px 0 -4px; display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
.rcov-today .linkbtn { font-size:var(--fs-sm); }
.report .rsec { display:flex; align-items:baseline; gap:8px; }
.rnum { font-family:var(--ff-display); font-weight:600; font-size:17px; letter-spacing:0; text-transform:none; color:var(--primary); line-height:1; }
.fhead b { font-size:15px; }
.fmeter { height:10px; border-radius:5px; }
.fmeter .fm-any, .fmeter .fm-strong { width:100%; transform-origin:left; transform:scaleX(var(--v, 0)); transition:transform 450ms var(--ease-in); }
.fm-any { background:color-mix(in srgb, var(--fc) 34%, var(--card)); }
.ftick { position:absolute; top:-2px; bottom:-2px; width:1px; height:auto; border-radius:0; background:var(--ink); opacity:.55; }
.fleg { margin:4px 0 6px; font-size:var(--fs-xs); gap:2px 10px; }
.fcount { color:var(--ink); font-weight:700; font-size:var(--fs-md); }
.fdelta { display:inline-flex; align-items:center; gap:4px; }
.fdelta.flat { color:var(--soft); font-weight:500; } .fdelta.worse, .fdelta.better { font-weight:600; }
.rtri { flex-shrink:0; }
.mfamrow { display:inline-flex; align-items:center; gap:6px; margin-bottom:2px; }
.mfam { font-size:var(--fs-xs); font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--soft); line-height:1.2; }
.report .scriptrow .script { border-left:none; padding-left:0; font-family:var(--ff-display); font-weight:440; font-size:15px; line-height:1.5; }
.sbody { flex:1; min-width:0; display:flex; flex-direction:column; align-items:flex-start; gap:2px; }
.sadd { font-size:var(--fs-sm); min-height:36px; } .sadd.on { text-decoration:none; color:var(--good); }
.sadd:disabled { color:var(--soft); text-decoration:none; cursor:default; opacity:.7; }
.scopy.ok { color:var(--good); text-decoration:none; }
.routes { flex-wrap:wrap; }
.route { flex:1 1 150px; font-size:13px; padding:12px 10px; }
.route.primary { background:var(--primary); border-color:var(--primary); color:var(--on-primary); }
.route.primary span { color:color-mix(in srgb, var(--on-primary) 92%, transparent); font-size:11px; }
.rlong { margin:8px 0 0; }
.report .rsec + .emailpreview { margin-top:0; }
.pdfnote { margin:8px 0 0; font-size:var(--fs-sm); }
.rcap { caption-side:top; text-align:left; font:600 15px var(--ff-display); color:var(--ink); padding:14px 0 6px; margin:0; }
.emailpreview { resize:none; field-sizing:content; background:color-mix(in srgb, var(--primary) 5%, var(--card)); border-radius:var(--r-card); padding:13px 15px; overflow:hidden; }
/* L10: the privacy dashboard rows (Settings → Privacy & your data → What can leave this device) and the lock screen. Tokens only; no animation is added, so the reduced-motion block above already covers them. */
.flowlist { list-style:none; margin:0 0 6px; padding:0; }
.flowrow { padding:10px 0 2px; border-top:1.5px solid var(--line); }
.flowrow:first-child { border-top:none; padding-top:2px; }
.flowhead { display:flex; justify-content:space-between; align-items:center; gap:10px; }
.flowhead b { font-size:14px; color:var(--ink); line-height:1.3; }
.flowstate { flex-shrink:0; font:700 11px var(--ff-body); line-height:1.2; border:1px solid var(--line); border-radius:var(--r-chip); padding:4px 10px; color:var(--soft); background:var(--card); }
.flowstate.on { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 12%, var(--card)); color:var(--primary-text); }
.flowstate.you, .flowstate.send { border-color:color-mix(in srgb, var(--accent) 55%, var(--line)); color:var(--accent-text); }
.flowstate.na { border-style:dashed; }
.flowline { margin:3px 0 0; font-size:var(--fs-sm); line-height:1.45; color:var(--soft); }
.flownote { margin:4px 0 0; font-size:var(--fs-sm); line-height:1.45; color:var(--primary-text); font-weight:600; }
.flowrow .morewrap { margin:2px 0 8px; }
.flowintro { margin:0 0 6px; font-size:var(--fs-sm); }
.lockscreen { text-align:center; }
.lockscreen .disp { margin-top:22px; }
.pinfield { display:block; max-width:220px; margin:14px auto 4px; text-align:center; font:600 24px var(--ff-body); letter-spacing:.45em; }
.lockstatus { min-height:1.5em; margin:0 0 10px; font-size:var(--fs-md); color:var(--soft); }
.lockstatus.bad { color:var(--bad); font-weight:600; }
.keypad { display:grid; grid-template-columns:repeat(3, 1fr); gap:var(--gap) 14px; max-width:276px; margin:0 auto 10px; }
.key { min-height:56px; min-width:44px; display:inline-flex; align-items:center; justify-content:center; border:1px solid var(--line); background:var(--card); border-radius:var(--r-pill); font:500 22px var(--ff-display); color:var(--ink); cursor:pointer; }
.key.del { border-color:transparent; background:none; color:var(--primary-text); }
.key:disabled { color:var(--soft); border-style:dashed; cursor:default; }
.lockforgot { display:flex; margin:14px auto 0; min-height:44px; }
.lockscreen .plaincard, .lockscreen .mcrow { text-align:left; }
@media print {
  .mast, nav[aria-label="Sections"], .navpill, .subnav, .v2sheet-wrap, .tabswrap, .routes, .pdfcard, .dcard, .rappt .linkbtn, .rcov-today .linkbtn, .sadd, .scopy, .toast, .disclosure, .savebar, .report .cta, .rlong { display:none !important; }
  .bodypanel { display:block !important; border-radius:0; }
  .rappt { min-height:0; margin:0 0 6px; } .rappt:not(:has(b)), .rcov-today { display:none !important; }
  .cy { padding:0; max-width:none; background:#FFF; color:#000; }
  .plaincard > * { display:block; }
  .card, .plaincard, .finding, .meaning, .scriptrow, .rcover { break-inside:avoid; box-shadow:none; border-color:#999; }
  .rsec, .section-lab { break-after:avoid; }
  body { orphans:3; widows:3; }
  .fmeter { border:1px solid #999; }
  .fmeter .fm-any, .fmeter .fm-strong { transition:none; }
  .emailpreview { border:1px solid #999; }
  /* Print stays light (L2): App.jsx flips data-scheme to light on beforeprint / matchMedia('print'); a print the
     JS did not flip (a share-sheet print) still comes out readable black on white with this monochrome fallback. */
  html, body, #root { background:#FFF !important; color-scheme:light; }
  .cy, .cy *, .cy *::before, .cy *::after { transition:none !important; animation:none !important; }
  .cy[data-scheme="dark"] { color-scheme:light; --paper:#FFFFFF !important; --card:#FFFFFF !important; --ink:#000000 !important; --soft:#444444 !important; --line:#999999 !important; --primary:#000000 !important; --accent:#555555 !important; ${tokenDecls(SCHEME_TOKENS.light, true)} }
}
/* Palette crossfade: for --t-slow after a palette tap, an Appearance tap or a system light/dark flip (.cy.repaint,
   App.jsx; never on hydrate, a cross-tab adopt or print) the page and the chrome recolour together. The .cy background
   transitions only inside that window: outside it (launch, adopt) a scheme change lands in one frame.
   FAMILIES / RAMPS inline colours (chart dots, severity marks) are not in this list by design: data never animates. */
.cy.repaint { transition:background var(--t-slow); }
.cy.repaint .card, .cy.repaint .plaincard, .cy.repaint .cta, .cy.repaint .navtab.on, .cy.repaint .navplus, .cy.repaint .mc.on, .cy.repaint .stagecard.on, .cy.repaint .pulse, .cy.repaint .meter, .cy.repaint .disclosure, .cy.repaint .pchart, .cy.repaint .streak, .cy.repaint .readcard { transition-property:background-color, border-color, color; transition-duration:var(--t-slow); }
/* ---- UI S1: Settings and palette sheets. A sticky title bar with a Close button (Done stays at the bottom), three
   groups separated by a rule, labels with a glyph, a nudge row that says when its time isn't used (tinted, never
   dimmed by opacity: the filled pill would fall under 4.5:1), a data status strip, visible field labels, and palette
   options that preview themselves: each row carries its own --primary / --accent / --line, so its name, border, check
   and mini page swatch are drawn in that palette while the rest of the sheet stays in the current one. ---- */
.sheethead { position:sticky; top:0; z-index:2; display:flex; justify-content:space-between; align-items:center; gap:10px; background:var(--card); margin:-14px -14px 10px; padding:12px 14px; border-bottom:1.5px solid var(--line); border-radius:14px 14px 0 0; }
.sheettitle { font:600 20px var(--ff-display); margin:0; color:var(--ink); line-height:1.15; font-style:var(--disp-style); }
.sheetclose { display:inline-flex; align-items:center; justify-content:center; min-width:44px; min-height:44px; padding:0; border:1px solid var(--line); border-radius:var(--r-pill); background:var(--card); color:var(--primary-text); cursor:pointer; }
.setgroup { padding:10px 0 2px; border-top:var(--rule); }
.sheethead + .setgroup { border-top:none; padding-top:0; }
.palsheet .medinfo span, .youpage .medinfo span { font-size:13px; line-height:1.45; }
.palsheet .rfoot { font-size:12.5px; margin-top:8px; }
.palsheet .linkbtn { display:flex; width:100%; justify-content:center; min-height:44px; }
.palsheet .ghostbtn { margin-top:10px; }
.palsheet .section-lab .labico, .youpage .section-lab .labico { color:var(--accent); }
.nudgewrap.muted .seg { border-style:dashed; }
.nudgewrap.muted .mc { color:var(--soft); }
.nudgewrap.muted .mc.on { background:color-mix(in srgb, var(--primary) 14%, var(--card)); color:var(--primary-text); }
.nudgehint { margin:8px 0 0; font-size:var(--fs-sm); }
.datastat { display:flex; gap:6px; align-items:center; flex-wrap:wrap; font-size:13px; line-height:1.4; margin:0 0 10px; padding:9px 12px; border-radius:var(--r-inner); background:color-mix(in srgb, var(--accent) 10%, var(--card)); border-left:3px solid var(--accent); color:var(--ink); }
.flab { display:block; margin:0 0 9px; font-size:var(--fs-sm); font-weight:700; color:var(--soft); line-height:1.3; }
.flab > span { display:block; margin-bottom:4px; }
/* Bring your history (2026-12-21, components/ImportHistory.jsx): tokens only. */
.imphist .hint { margin:0 0 10px; } .imphist .imphead { font:var(--label-wght) var(--fs-md) var(--ff-label); margin:0 0 6px; color:var(--ink); } .imphist .impfound { margin:0 0 4px; font-size:var(--fs-md); line-height:1.5; }
.imphist .impfacts { margin:0 0 6px; } .imphist .impsaid { margin:0 0 10px; padding:10px 12px; border-radius:var(--r-inner); background:var(--tint-body); color:var(--ink); font-size:var(--fs-sm); line-height:1.5; }
.imphist .impundo { margin:0 0 12px; } .imphist .impundo .ghostbtn { margin-top:0; } .imphist .imphead:focus-visible, .imphist .impsaid:focus-visible { outline:2px solid var(--primary); outline-offset:3px; }
.reghistory { margin-top:10px; } .reghistory[hidden] { display:none; }
.flab .inp { margin-bottom:0; }
.palopt { border-color:var(--line); }
.palopt.on { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 8%, var(--card)); }
.palopt b, .palcheck { color:var(--primary); }
.palmini { margin-left:auto; width:34px; height:22px; flex-shrink:0; border-radius:6px; background:var(--paper-mini); border:1px solid var(--line); position:relative; }
.palmini::after { content:''; position:absolute; left:5px; right:5px; bottom:4px; height:5px; border-radius:3px; background:var(--primary); }
/* ---- UI PT1: POTS. The Home card's two compact meters (fluids = palette primary, sodium = the accent: chrome, not
   data colours), the one-tap usual drink row, the page's head row and joined section control, the Full/Simple switch,
   the step dots on first-run cards and the "When to get help now" row. ---- */
.goalfill.salt { background:var(--accent); }
.pots .labico { width:16px; height:16px; color:var(--primary); } .pots .labico.salt { color:var(--accent); }
.section-lab.potslab::before { display:none; } .section-lab.potslab .labico { width:14px; height:14px; vertical-align:-3px; color:var(--accent); }
.pots-home .meters { display:grid; grid-template-columns:1fr; gap:10px 14px; margin:0 0 6px; } .pots-home .meters.two { grid-template-columns:1fr 1fr; }
.goalmeter { min-width:0; } .goalmeter .goalbar { margin:6px 0 0; height:8px; }
.goalhead { display:flex; flex-wrap:wrap; align-items:baseline; gap:2px 6px; line-height:1.2; }
.goallab { display:inline-flex; align-items:center; gap:5px; width:100%; font-size:var(--fs-xs); font-weight:700; text-transform:uppercase; letter-spacing:.08em; color:var(--soft); }
.goallab .labico { width:16px; height:16px; margin:0; color:var(--primary); } .goalmeter.salt .goallab .labico { color:var(--accent); }
.goalmeter .num { font-size:20px; min-width:0; } .goalmeter.salt .num { color:var(--accent-text); }
.goalof { font-size:var(--fs-sm); color:var(--soft); }
.pots-home .medrow { padding:6px 0; } .pots-home .medinfo b { font-size:14px; } .pots-home .medrow + .routes { margin-top:6px !important; }
.pots-home .route { font-size:13px; min-height:56px; padding:10px 8px; } .pots-home .route span { font-size:11.5px; }
.pots-home .ghostbtn.potsopen { width:auto; border:none; padding:10px 4px 6px; margin:4px 0 -6px; font-size:12.5px; text-decoration:underline; min-height:44px; text-align:left; color:var(--primary-text); }
.potshead { display:flex; align-items:center; gap:10px; margin:4px 0 6px; } .potshead .backbar { margin:0; } .potshead .disp { margin:0; font-size:22px; }
.pots .hint.tophint { margin-bottom:12px; }
.pots .secnav { margin-bottom:14px; } .pots .secnav .mc { padding:8px 10px; min-height:44px; }
.pots .daterow { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px 10px; margin-bottom:8px; } .daterow .plain { margin:0; }
.pots .viewsw { width:auto; margin-left:auto; } .pots .viewsw .mc { flex:0 0 auto; padding:7px 12px; white-space:nowrap; }
.potsgrid .route[aria-disabled="true"] { border-style:dashed; color:var(--soft); }
.pots .hint.foot2 { font-size:12px; color:var(--soft); margin:4px 0 0; line-height:1.5; }
.pots .reportline { margin-top:8px; font-size:var(--fs-sm); color:var(--soft); } .pots .reportline .linkbtn { font-size:var(--fs-sm); }
.stepline { display:flex; align-items:center; gap:8px; margin-bottom:4px; } .stepline .stepno { margin:0; }
.stepline .prog { margin:0; gap:4px; } .stepline .prog span { flex:none; width:6px; height:6px; border-radius:50%; }
.pots .linkbtn.helpnow { display:flex; align-items:center; gap:8px; width:100%; text-decoration:none; border:1px solid var(--line); border-radius:var(--r-card); padding:10px 13px; margin-top:14px; min-height:44px; color:var(--ink); background:var(--card); font-size:var(--fs-md); text-align:left; }
.pots .linkbtn.helpnow::before { content:''; flex-shrink:0; width:8px; height:8px; border-radius:50%; background:var(--bad); }
.pots .linkbtn.helpnow .chev { margin-left:auto; color:var(--soft); }
/* ---- L1 (spec A14.1): the waiting-update row in the header and Home's install tip ---- */
.mast > .updrow { flex:1 1 100%; display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin:6px 0 0; padding:0 4px 0 12px; border:1px solid var(--line); border-radius:var(--r-pill); background:var(--card); font-size:var(--fs-sm); color:var(--soft); }
.updrow .linkbtn { min-height:44px; padding:0 8px; font-size:var(--fs-sm); }
/* gap 6px, 10px left padding and a slightly narrower Install keep the sentence to two lines at 390px, so the tip adds ≤ 64px to Home. */
.installtip { display:flex; align-items:center; gap:6px; margin:10px 0 0; padding:4px 4px 4px 10px; border:1px solid var(--line); border-radius:var(--r-card); background:var(--card); }
.installtip p { flex:1; min-width:0; margin:0; font-size:var(--fs-md); line-height:1.35; color:var(--ink); }
.installtip .tipico { flex:0 0 auto; color:var(--accent-text); }
.installtip .takebtn { flex-shrink:0; padding:8px 11px; }
.tipclose { flex:0 0 44px; width:44px; height:44px; display:inline-flex; align-items:center; justify-content:center; padding:0; border:none; background:none; color:var(--soft); border-radius:var(--r-pill); cursor:pointer; }
/* ---- L6: symptom list and day note (spec §5.1 "Today: her symptom list and a day note"). The "Symptoms · Edit" row over
   the chips, the "More symptoms · n" disclosure under them, the inline "Your symptoms" sheet (a card like the palette
   sheet; its title bar is not sticky mid-page under the section bar; one level of containment, so its Details renders
   as a row), and the day note with its counter. Tokens only; no family colours in the sheet. ---- */
.chiphead { display:flex; justify-content:space-between; align-items:center; gap:10px; margin:2px 0 4px; }
.chiphead .section-lab { margin:0; }
.chiphead .linkbtn { font-size:var(--fs-sm); min-width:44px; justify-content:flex-end; }
.disclosure.more.symmore { margin:-6px 0 12px; }
.disclosure.more.symmore[aria-expanded="true"] { border-radius:var(--r-inner); }
.chips.morechips { margin:8px 0 16px; }
.symsheet { background:var(--card); border:1px solid var(--edge); border-radius:var(--r-card); padding:14px; margin:0 0 16px; box-shadow:var(--sh-sheet); animation:cy-fade-rise var(--t-base) var(--ease-in); }
.symsheet .sheethead { position:static; }
.symsheet .section-lab::before { display:none; }
.symsheet .section-lab { margin:14px 0 2px; }
.symsheet > .hint { font-size:var(--fs-sm); margin:0 0 6px; }
.symlist { list-style:none; margin:0; padding:0; }
.symlist .medrow { flex-wrap:wrap; }
.symlist .medinfo { flex:1 1 130px; min-width:0; overflow-wrap:anywhere; }
.symlist .wearbtns { margin-left:auto; flex-wrap:wrap; justify-content:flex-end; }
.sbtn.symmove { min-width:44px; padding:0 10px; display:inline-flex; align-items:center; justify-content:center; }
.symsheet .disclosure.more { border:none; border-top:1px solid var(--line); border-radius:0; background:none; padding:8px 0; margin-top:10px; color:var(--primary-text); }
.symsheet .bodypanel.more { border:none; padding:0 0 4px; }
.symsheet .bodypanel.more ul { padding-left:0; }
.symsheet .bodypanel.more li { margin:0; }
.symsheet .linkbtn.symreset { display:flex; margin:10px 0 0; font-size:var(--fs-sm); }
.linkbtn.addnote { display:flex; margin:10px 0 4px; font-size:var(--fs-md); }
.daynote { margin:14px 0 4px; }
.daynote .section-lab { display:block; margin:0 0 6px; }
.daynote .inp { display:block; min-height:76px; resize:vertical; line-height:1.45; margin-bottom:4px; }
.notefoot { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; }
.notefoot .rfoot { margin:0; }
.notecount { flex-shrink:0; font-size:var(--fs-sm); color:var(--soft); font-variant-numeric:tabular-nums; }
.notecount.near { color:var(--ink); font-weight:700; }
.daycard .dayline.noteline { white-space:pre-wrap; overflow-wrap:anywhere; }
/* L7 fertility signs (decision D6): Today's group, the Calendar marks and legend, the Patterns card. Existing tokens only
   (no FAMILIES or RAMPS colours), no motion; every target uses the existing 44px .mc / .linkbtn / .takebtn / .inp rules. */
/* More about today (components/DayMore.jsx): UI chrome only. */
.daymore [role=group] { margin-bottom:12px; }
.daymore .tagrow { display:flex; gap:8px; align-items:center; margin-top:8px; }
.daymore .tagrow .inp { flex:1; min-width:0; margin:0; }
.daymore .advice-alone, .ptestrow .advice-alone { margin-top:8px; }
.ptestrow { margin-bottom:10px; }
.symsearch { margin:6px 0 4px; }
.symsearch .inp { margin:0; }
.apptkind { margin:8px 0 10px; }
.fertsigns { margin:var(--stack) 0; }
.fertsigns > .section-lab { margin:0 0 2px; }
.fertsigns .fertsub { font-size:var(--fs-sm); margin:0 0 10px; }
.fertsigns [role=group] { margin-bottom:10px; }
.fertsigns label.qlab { display:block; }
.fertseg .mc { padding:7px 2px; }
.bbtrow { display:flex; gap:var(--gap); align-items:stretch; }
.bbtrow .inp { flex:1 1 auto; min-width:0; margin-bottom:0; font-variant-numeric:tabular-nums; }
.seg.unitseg { flex:0 0 112px; width:112px; margin-bottom:0; }
.fertsigns .inphelp, .fertsigns .errhint { margin:6px 0 0; }
.fertfoot { margin-top:10px; }
.dischnote { font-size:var(--fs-sm); margin:0 0 6px; }
.c-fmarks { position:absolute; top:3px; right:3px; display:flex; gap:1px; line-height:0; pointer-events:none; }
.c-fmarks svg { stroke-width:3; }
.fm-ew path { fill:currentColor; }
.callegend .d-ficon { width:11px; height:11px; margin-right:4px; vertical-align:-1px; color:var(--ink); }
.fertsum .fertlist { list-style:none; margin:0; padding:0; display:grid; gap:6px; font-size:var(--fs-md); }
.fertsum .fertlist li { display:flex; gap:8px; align-items:flex-start; }
.fertsum .fertlist .labico { flex:0 0 auto; margin:3px 0 0; }
.fertsum .fertshift { margin:10px 0 0; }
/* Patterns summary and links (L8) */
.sumcard { padding:12px 14px 14px; } .sumcard .seg { margin-bottom:10px; }
.summeta { font-size:var(--fs-sm); color:var(--soft); margin:0 0 6px; line-height:1.35; }
.sumcells { display:grid; grid-template-columns:repeat(var(--n, 7), 1fr); gap:3px; margin:0 0 10px; }
.sumcells i { display:block; height:10px; border-radius:3px; box-shadow:inset 0 0 0 1.5px var(--line); }
.sumcells i.on { box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--ink) 18%, transparent); }
.sumcells i.today:not(.on) { box-shadow:inset 0 0 0 1.5px var(--primary); }
.sumtext { margin:0; }
.card.findcard .fdot { width:8px; height:8px; margin-right:6px; vertical-align:1px; }
.findhow { padding:4px 14px 8px; } .findhow .bodypanel p { margin:0 0 8px; }
.findlist { margin:0 0 8px; padding-left:17px; } .findlist li { margin:3px 0; }
/* ---- design system v2 (calm R1, spec §8.5): cards, icon badges, quick tiles, step rails, rings, two-bar comparisons,
   chips, the nav pill, the bottom sheet, blobs and the empty note. Colours are tokens only (--tint-* domain pastels,
   --edge hairline, --sh-lift); data marks take FAMILIES (--fam-*) or the soft ramp (--soft-1..4), never the palette. ---- */
.cy [data-tint="mind"] { --tintc:var(--tint-mind); } .cy [data-tint="body"] { --tintc:var(--tint-body); }
.cy [data-tint="patterns"] { --tintc:var(--tint-patterns); } .cy [data-tint="you"] { --tintc:var(--tint-you); }
.eyebrow { margin:0 0 3px; font:var(--eyebrow-style) var(--eyebrow-wght) var(--eyebrow-size) var(--eyebrow-ff); letter-spacing:var(--eyebrow-track); text-transform:var(--eyebrow-case); color:var(--primary-text); line-height:1.2; }
.serif { font-family:var(--ff-display); }
.v2card { position:relative; background:var(--card); border:1px solid var(--edge); border-radius:var(--r-card); box-shadow:var(--sh-card); padding:var(--pad-card); margin-bottom:var(--stack); }
.v2card[data-tint] { background:linear-gradient(180deg, var(--tintc) 0, var(--card) 92px) var(--card); }
/* 2026-11-19 (owner: "each box should have a distinct shade ... but a more blended feel like the original Soft"): a
   tinted card keeps a light shade of its domain colour all the way down, fading on a slant, with a hairline in a
   slightly deeper shade of the same hue (--tintedge, derived from the tint so every style, palette and scheme
   follows). No hard bands. Decorative only: controls keep --line. Journal and Clear keep their own backgrounds
   below. Browsers without relative colours keep the plain card above. */
@supports (color: oklch(from red l c h)) {
  .cy [data-tint] { --tintedge:oklch(from var(--tintc) calc(l - .12) calc(c * 2.6) h); }
  .cy[data-scheme="dark"] [data-tint] { --tintedge:oklch(from var(--tintc) calc(l + .16) calc(c * 1.8) h); }
  .v2card[data-tint] { background:linear-gradient(168deg, var(--tintc) 0, color-mix(in srgb, var(--tintc) 62%, var(--card)) 45%, color-mix(in srgb, var(--tintc) 34%, var(--card)) 100%) var(--card); border:1px solid color-mix(in srgb, var(--tintedge) 34%, var(--card)); }
}

.v2card.hero { padding:var(--pad-hero); }
.v2card-head { display:flex; align-items:center; gap:12px; margin-bottom:12px; }
.v2card-head:only-child { margin-bottom:0; }
.v2card-titles { flex:1; min-width:0; }
.v2card-eyerow { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:4px; } .v2card-eyerow .eyebrow { margin:0; }
.v2card-title { margin:0; font-family:var(--ff-display); font-style:var(--disp-style); font-weight:560; font-size:var(--fs-card-title); line-height:1.25; letter-spacing:-.005em; color:var(--ink); }
.v2card.hero .v2card-title { font-size:var(--fs-hero-title); }
.v2card-action { flex-shrink:0; }
.v2card p { font-size:var(--fs-md); line-height:1.5; }
.ibadge { --ib:36px; flex-shrink:0; width:var(--ib); height:var(--ib); border-radius:var(--r-badge); display:inline-flex; align-items:center; justify-content:center; background:color-mix(in srgb, var(--primary) 14%, var(--card)); color:var(--primary-text); box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--primary) 10%, transparent); }
.ibadge[data-tint] { background:var(--tintc); }
.v2card[data-tint] .ibadge { background:var(--card); }
/* Quick-log tiles: a soft card-coloured tile (its label names it, so the hairline is decorative), a pastel badge. */
.qtiles { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:var(--gap); margin-bottom:var(--stack); }
.qtile { min-height:84px; min-width:44px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; padding:10px 4px; border:1px solid var(--edge); background:var(--card); border-radius:var(--r-tile); box-shadow:var(--sh-card); font:var(--label-wght) var(--fs-tile) var(--ff-label); color:var(--ink); cursor:pointer; transition:transform var(--t-fast) var(--ease-std), background-color var(--t-base), border-color var(--t-base); }
.qtile:active { transform:scale(.96); }
.qtile-ico { width:38px; height:38px; border-radius:var(--r-badge); display:inline-flex; align-items:center; justify-content:center; background:var(--tintc, color-mix(in srgb, var(--primary) 13%, var(--card))); color:var(--primary-text); }
.qtile-lab { line-height:1.2; text-align:center; }
.qtile-note { font-size:var(--fs-xs); font-weight:600; color:var(--soft); line-height:1.2; }
.qtile[aria-pressed="true"] { background:color-mix(in srgb, var(--primary) 12%, var(--card)); border-color:var(--primary); }
.qtile[aria-pressed="true"] .qtile-ico { background:var(--primary); color:var(--on-primary); }
/* Step rails: circles joined by a dotted line; done = filled with a tick, current = accent ring, todo = neutral. */
.steprail { list-style:none; margin:0; padding:0; display:flex; }
.steprail .step { position:relative; flex:1 1 0; min-width:0; display:flex; flex-direction:column; align-items:center; text-align:center; gap:3px; }
.steprail .step + .step::before { content:''; position:absolute; top:15px; right:calc(50% + 20px); left:calc(-50% + 20px); border-top:2px dotted var(--line); }
.steprail .step.done + .step::before { border-top-style:solid; border-color:color-mix(in srgb, var(--primary) 55%, var(--card)); }
.stepdot { width:32px; height:32px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font:700 13px var(--ff-body); border:1.5px dashed var(--line); color:var(--soft); background:var(--card); }
.step.done .stepdot { border:none; background:var(--primary); color:var(--on-primary); }
.step.current .stepdot { border:2px solid var(--primary); color:var(--primary-text); background:color-mix(in srgb, var(--primary) 12%, var(--card)); box-shadow:0 0 0 4px color-mix(in srgb, var(--primary) 12%, transparent); }
.steplab { font-weight:700; font-size:var(--fs-sm); color:var(--ink); line-height:1.25; margin-top:3px; }
.step.current .steplab { color:var(--primary-text); }
.stepsub { font-size:var(--fs-xs); color:var(--soft); line-height:1.3; }
/* Rings: track in the stage tint, arc in the stage colour; the arc draws in once (off under reduced motion). */
.ringrow { display:flex; justify-content:space-around; align-items:flex-start; gap:var(--gap); }
.ring { margin:0; display:flex; flex-direction:column; align-items:center; gap:6px; flex:0 1 var(--ring); min-width:0; }
.ringwrap { position:relative; width:100%; max-width:var(--ring); aspect-ratio:1; display:grid; place-items:center; container-type:inline-size; }
.ringsvg { position:relative; display:block; overflow:visible; grid-area:1 / 1; width:100%; height:100%; }
.ringtrack { stroke:color-mix(in srgb, var(--primary) 14%, var(--card)); }
.ringarc { stroke:var(--primary); animation:cy-ring 900ms var(--ease-std) both; }
.ring.tone-accent .ringtrack { stroke:color-mix(in srgb, var(--accent) 14%, var(--card)); } .ring.tone-accent .ringarc { stroke:var(--accent); }
.ring.tone-soft .ringtrack { stroke:color-mix(in srgb, var(--ink) 8%, var(--card)); } .ring.tone-soft .ringarc { stroke:var(--soft); }
.ringmid { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; pointer-events:none; }
.ringmid b { font-family:var(--ff-display); font-weight:560; font-size:calc(var(--ring) * .2); font-size:20cqw; line-height:1.05; color:var(--ink); font-variant-numeric:tabular-nums; }
.ringmid span { font-size:var(--fs-sm); color:var(--soft); margin-top:2px; }
.ring figcaption { display:flex; flex-direction:column; align-items:center; gap:1px; text-align:center; }
.ringtitle { font:700 var(--fs-xs) var(--ff-body); letter-spacing:.12em; text-transform:uppercase; color:var(--primary-text); }
.ring.tone-accent .ringtitle { color:var(--accent-text); }
.ringword { font-size:var(--fs-sm); color:var(--ink); }
.ringblob { position:absolute; width:128%; height:128%; left:-14%; top:-14%; }
@keyframes cy-ring { from { stroke-dashoffset:var(--ring-c); } to { stroke-dashoffset:var(--ring-off); } }
/* Blobs (illustrated moments): the stage colours mixed thinly into the card. */
.blob { display:block; overflow:visible; pointer-events:none; }
.blob-a { fill:color-mix(in srgb, var(--primary) 13%, transparent); }
.blob-b { fill:color-mix(in srgb, var(--accent) 11%, transparent); }
.emptynote { position:relative; display:flex; align-items:center; gap:12px; padding:6px 2px; }
.emptynote .emptyblob { width:64px; height:58px; flex-shrink:0; }
.emptynote p { margin:0; font-size:var(--fs-md); color:var(--soft); line-height:1.5; }
/* Two-bar comparison (pattern cards): data colours only. */
.twobar { margin:0; display:flex; align-items:center; gap:14px; }
.twobar-diff { flex-shrink:0; display:flex; flex-direction:column; min-width:78px; }
.twobar-diff b { font-family:var(--ff-display); font-weight:600; font-size:28px; line-height:1.05; color:var(--ink); font-variant-numeric:tabular-nums; white-space:nowrap; }
.twobar-diff span { font-size:var(--fs-xs); color:var(--soft); margin-top:2px; }
.twobar-bars { flex:1; min-width:0; display:flex; flex-direction:column; gap:10px; }
.twobar-lab { display:flex; justify-content:space-between; gap:8px; font-size:var(--fs-xs); color:var(--soft); margin-bottom:4px; }
.twobar-lab b { color:var(--ink); font-weight:700; }
.twobar-track { height:8px; border-radius:var(--r-pill); background:color-mix(in srgb, var(--ink) 7%, var(--card)); overflow:hidden; }
.twobar-track i { display:block; height:100%; border-radius:var(--r-pill); background:var(--fc); transform-origin:left; animation:cy-grow 600ms var(--ease-std) both; }
.twobar-row.other .twobar-track i { background:color-mix(in srgb, var(--fc) 42%, var(--card)); }
/* Soft-ramp bars and sparklines (the dev gallery and later charts). */
/* Cycle statistics and trends (spec §6.2b): figures in the number face; bars and lines take data-viz colours only (--soft-*, --fam-*). */
.cstats { display:grid; grid-template-columns:repeat(auto-fit, minmax(96px, 1fr)); gap:10px; margin:4px 0 8px; }
.cstat { margin:0; padding:10px 12px; border-radius:var(--r-chip); background:color-mix(in srgb, var(--primary) 7%, var(--card)); border:1px solid var(--line); }
.cstat dt { font-size:var(--fs-xs); font-weight:700; color:var(--soft); }
.cstat dd { margin:4px 0 0; }
.cstat-n { font:600 30px/1 var(--ff-num); color:var(--primary-text); }
.cstat-u { font-size:var(--fs-sm); font-weight:600; }
.cstat-sub { display:block; margin-top:3px; font-size:var(--fs-xs); color:var(--soft); line-height:1.35; }
.cflow { margin-top:14px; padding-top:12px; border-top:1px solid var(--line); }
.cflow-h, .trend-h { margin:0 0 2px; font:700 var(--fs-md, 15px)/1.3 var(--ff-body); color:var(--ink); }
.cflowbars { list-style:none; display:flex; align-items:flex-end; gap:6px; margin:10px 0 4px; padding:0; }
.cflowbars li { flex:1 1 0; min-width:0; display:flex; flex-direction:column; align-items:center; gap:2px; }
.cflowbar { display:flex; align-items:flex-end; justify-content:center; width:100%; height:72px; }
.cflowbar i { display:block; width:100%; max-width:30px; border-radius:6px 6px 3px 3px; background:var(--soft-2); }
.cflowbar i.s1 { background:var(--soft-1); } .cflowbar i.s3 { background:var(--soft-3); } .cflowbar i.s4 { background:var(--soft-4); }
.cflow-lab { font-size:11px; font-weight:700; color:var(--ink); text-align:center; line-height:1.2; overflow-wrap:anywhere; }
.cflow-day { font-size:11px; color:var(--soft); white-space:nowrap; }
.trendseg { margin:10px 0 12px; }
.trend-unit { font-weight:500; font-size:var(--fs-xs); color:var(--soft); }
.trendsvg { display:block; width:100%; height:auto; margin:6px 0 4px; overflow:visible; }
.trend-grid { stroke:var(--line); stroke-width:1; }
.trend-ax { font:500 10px var(--ff-body); fill:var(--soft); }
.softbars { display:flex; align-items:flex-end; gap:5px; height:56px; }
.softbars i { flex:1; border-radius:6px 6px 3px 3px; background:var(--soft-2); }
.softbars i.s1 { background:var(--soft-1); } .softbars i.s3 { background:var(--soft-3); } .softbars i.s4 { background:var(--soft-4); }
/* Status chips: words, never grades. */
.vchip { display:inline-flex; align-items:center; gap:4px; font:700 11px var(--ff-body); line-height:1.2; border-radius:var(--r-chip); padding:4px 10px; white-space:nowrap; }
.vchip.v-logged { background:color-mix(in srgb, var(--good) 13%, var(--card)); color:var(--good); }
.vchip.v-supported { background:color-mix(in srgb, var(--primary) 16%, var(--card)); color:var(--primary-text); }
.vchip.v-still { background:var(--ev-mixed-bg); color:var(--ev-mixed-ink); }
.vchip.v-notenough { background:color-mix(in srgb, var(--ink) 5%, var(--card)); color:var(--soft); box-shadow:inset 0 0 0 1px var(--edge); }
.vchip.v-pro { background:color-mix(in srgb, var(--accent) 16%, var(--card)); color:var(--accent-text); }
/* The nav pill: a floating bar of five tabs with a filled "+" centred over the middle gap. */
.navpill { z-index:6; }
.navpill.fixed { position:fixed; left:0; right:0; bottom:0; padding:0 12px calc(10px + var(--sa-b)); max-width:430px; margin:0 auto; pointer-events:none; }
.navpill-bar { position:relative; pointer-events:auto; background:color-mix(in srgb, var(--card) 94%, transparent); backdrop-filter:saturate(150%) blur(10px); -webkit-backdrop-filter:saturate(150%) blur(10px); border:1px solid var(--edge); border-radius:var(--r-nav); box-shadow:var(--sh-lift); padding:5px; }
.navpill-tabs { display:grid; align-items:stretch; grid-template-columns:var(--np-cols); }
.navtab { min-height:54px; min-width:44px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; border:none; background:none; border-radius:var(--r-nav); padding:4px 2px; font:600 11px var(--ff-body); color:var(--soft); cursor:pointer; transition:background-color var(--t-base), color var(--t-base); }
.navtab span { line-height:1.1; white-space:nowrap; }
.navtab.on { background:color-mix(in srgb, var(--primary) 13%, var(--card)); color:var(--primary-text); font-weight:800; }
.navtab:focus-visible { outline-offset:-3px; border-radius:var(--r-nav); }
.navplus { position:absolute; top:50%; left:50%; width:56px; height:56px; transform:translate(-50%, -50%); border:none; border-radius:var(--r-plus); background:var(--primary); color:var(--on-primary); display:inline-flex; align-items:center; justify-content:center; box-shadow:0 8px 20px -6px var(--primary), 0 0 0 4px var(--card); cursor:pointer; transition:transform var(--t-fast) var(--ease-std); }
.navplus:active { transform:translate(-50%, -50%) scale(.94); }
.navplus:focus-visible { outline-offset:4px; border-radius:var(--r-plus); }
@media (max-width:359px) { .navpill.fixed { padding-left:6px; padding-right:6px; } .navpill-bar { padding:3px; } .navpill-tabs { grid-template-columns:var(--np-narrow); } .navplus { width:50px; height:50px; left:calc(3px + (100% - 58px) * 0.4 + 26px); } }
/* The bottom sheet. */
.v2sheet-wrap { position:fixed; inset:0; z-index:8; display:flex; align-items:flex-end; justify-content:center; }
.v2sheet-back { position:absolute; inset:0; background:var(--scrim); animation:cy-fade var(--t-base) var(--ease-std) both; }
.v2sheet { position:relative; width:100%; max-width:430px; max-height:88dvh; overflow:auto; background:var(--card); border-radius:var(--r-sheet) var(--r-sheet) 0 0; box-shadow:var(--sh-sheet); padding:8px 18px calc(20px + var(--sa-b)); animation:cy-sheet-rise var(--t-sheet) var(--ease-in) both; }
.v2sheet-grip { display:block; width:40px; height:5px; border-radius:var(--r-pill); background:color-mix(in srgb, var(--ink) 16%, var(--card)); margin:2px auto 8px; }
.v2sheet-head { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:10px; }
.v2sheet-title { margin:0; font-family:var(--ff-display); font-style:var(--disp-style); font-weight:560; font-size:var(--fs-sheet-title); line-height:1.25; color:var(--ink); }
.v2sheet-close { flex-shrink:0; width:44px; height:44px; border-radius:50%; border:1px solid var(--line); background:var(--card); color:var(--ink); display:inline-flex; align-items:center; justify-content:center; cursor:pointer; }
@keyframes cy-sheet-rise { from { transform:translateY(40px); opacity:.4; } }
@keyframes cy-fade { from { opacity:0; } }
/* The "+" log sheet (calm R2): seven quick-log tiles in a 4-up grid (4 + 3, or 4 + 4 with Move). */
.logsheet-hint { margin:0 0 12px; }
.logtiles { margin-bottom:4px; }
.logtiles .qtile { animation:cy-fade-rise var(--t-base) var(--ease-in) both; }
.logtiles .qtile:nth-child(n+5) { animation-delay:40ms; }
/* Registration's "Living with PCOS?" step (calm R2): four answers 2-up, then the module's framing on a pastel note. */
.pcosopts { display:grid; grid-template-columns:1fr 1fr; gap:var(--gap); margin:6px 0 14px; }
.pcosopts .mc.pcosopt { min-height:56px; margin:0; display:inline-flex; align-items:center; justify-content:center; gap:6px; border-radius:var(--r-tile); font-weight:700; text-align:center; }
.pcosnote { display:flex; gap:12px; align-items:center; padding:14px; border-radius:var(--r-card); border:1px solid var(--edge); background:linear-gradient(135deg, var(--tint-body), var(--card) 80%); }
.pcosnote p { margin:0; font-size:var(--fs-md); line-height:1.5; color:var(--ink); }
/* You (calm R2): one scrolling page — her name in the serif, the stage hero, settings, modules, support & care. */
.youpage { position:relative; }
.youpage > .eyebrow { margin-top:4px; }
.youname { margin:0 0 14px; }
/* You as a short menu (2026-11-19, lib/youMenu.js): one row per page under the stage card; a page has a "You" back link. */
.youmenu-nav { margin:0 0 var(--stack); }
/* 2026-11-25 (upgrade-enterprise Task 1): "Upgrade to Pro" above the rows (a filled primary .cta, at least 44px). */
.youupgrade { margin:0 0 var(--stack); }
/* 2026-11-25 (upgrade-enterprise Task 2): the owner's Home announcement and Help lines (plain text from the app settings). */
.homeannounce { display:flex; gap:8px; align-items:flex-start; margin:0 0 12px; padding:10px 14px; border-radius:var(--r-card); background:var(--card); border:1px solid var(--line); color:var(--ink); font-size:var(--fs-lg); }
.homeannounce > svg { flex:none; margin-top:3px; color:var(--primary); }
.helpextra { margin:12px 0 0; }
.helpextra p { margin:0 0 8px; }
.youupgrade-btn { display:flex; align-items:center; justify-content:center; gap:8px; width:100%; min-height:48px; }
.yourows { list-style:none; margin:0; padding:0; display:grid; gap:10px; }
.yourow { display:flex; align-items:center; gap:14px; width:100%; min-height:68px; padding:12px 14px; text-align:left; border:1px solid var(--edge); border-radius:var(--r-card); background:var(--card); box-shadow:var(--sh-card); color:var(--ink); font:inherit; cursor:pointer; transition:background-color var(--t-fast), border-color var(--t-fast); }
.yourow:hover { border-color:var(--line); }
.yourow .ibadge { flex:none; }
.yourow-txt { flex:1 1 auto; min-width:0; display:flex; flex-direction:column; gap:2px; }
.yourow-txt b { font:var(--label-wght) var(--fs-md) var(--ff-label); color:var(--ink); }
.yourow-line { font-size:var(--fs-sm); line-height:1.4; color:var(--soft); }
.yourow-state { align-self:flex-start; margin-top:4px; padding:3px 10px; border-radius:var(--r-pill); border:1px solid var(--line); background:color-mix(in srgb, var(--primary) 8%, var(--card)); font:700 11px var(--ff-body); letter-spacing:.02em; color:var(--ink); }
.yourow-state[data-plan="pro"] { background:var(--primary); border-color:var(--primary); color:var(--on-primary); }
.yourow-go { flex:none; color:var(--soft); }
.yousub > .subback { margin:0 0 4px; min-width:44px; padding-right:8px; }
.yousub-title { margin:0 0 14px; }
.youailink { display:flex; flex-direction:column; align-items:flex-start; gap:2px; }
.youailink .hint { margin:0; }
.youailink .linkbtn { min-height:44px; gap:6px; }
.youstage2 .ghostbtn { margin-top:10px; }
.youstage .hint { margin:0 0 6px; }
.youstage .stagechip.quiet { min-height:44px; padding:6px 0; font-size:var(--fs-md); }
.youlist { list-style:none; margin:0 0 4px; padding:0; display:grid; gap:8px; }
.youlist li { display:flex; gap:10px; align-items:flex-start; font-size:var(--fs-md); line-height:1.45; color:var(--ink); }
.youlist svg { flex-shrink:0; margin-top:2px; color:var(--primary-text); }
.youopen { margin-top:12px; }
.modlist { list-style:none; margin:0; padding:0; }
.modrow:first-child { border-top:none; padding-top:2px; }
.carepart { margin-top:22px; padding-top:4px; }
.carepart > .disp { font-size:22px; }
.cyclespage > p { font-size:var(--fs-md); line-height:1.5; color:var(--soft); }
/* The dev gallery (#/dev/ui, VITE_FEATURES devGallery only). */
.devgallery { padding-bottom:104px; }
.dgcontrols { margin:0 0 var(--stack); } .dgcontrols .lab { margin-top:6px; } .dgcontrols .seg { margin-bottom:6px; }
.dgrings { padding:18px 10px 14px; }
.dgcount { font-size:var(--fs-xs); font-weight:700; color:var(--soft); }
.dgfoot { display:flex; justify-content:space-between; align-items:center; margin-top:12px; padding-top:10px; border-top:var(--rule); font-size:var(--fs-xs); color:var(--soft); }
.dgfoot .linkbtn { min-height:44px; gap:4px; text-decoration:none; font-size:var(--fs-sm); }
.dgchips { display:flex; flex-wrap:wrap; gap:6px; }
.dgbadges { display:flex; flex-wrap:wrap; gap:14px; }
.dgbadge { display:inline-flex; flex-direction:column; align-items:center; gap:4px; font-size:var(--fs-xs); color:var(--soft); }
.dgserif { font-family:var(--ff-display); font-size:22px; font-weight:500; margin:0 0 6px; }
.dglog { grid-template-columns:repeat(4, minmax(0, 1fr)); }
/* ---- Home v2 (calm R3): the hero ring, Quick log, today's small step, the Body/Mind rails, the word-based patterns preview. ---- */
.mast > .stagechip.icon { border-color:transparent; background:color-mix(in srgb, var(--primary) 9%, var(--card)); box-shadow:inset 0 0 0 1px var(--edge); }
.mast > .stagechip.icon[aria-expanded="true"] { background:color-mix(in srgb, var(--primary) 16%, var(--card)); box-shadow:inset 0 0 0 1.5px var(--primary); }
.homehero { position:relative; text-align:center; padding:2px 0 4px; margin-bottom:var(--stack); }
.homehero .homedate { margin:0 0 6px; }
.homehero .greet { font-size:28px; letter-spacing:-.01em; }
.herofig { position:relative; display:grid; place-items:center; width:min(100%, 320px); height:224px; margin:4px auto 0; }
.heroblob { position:absolute; inset:0; width:100%; height:100%; overflow:visible; pointer-events:none; animation:cy-drift 14s ease-in-out infinite alternate; }
.heroblob-a { fill:color-mix(in srgb, var(--primary) 15%, transparent); }
.heroblob-b { fill:color-mix(in srgb, var(--accent) 14%, transparent); }
.heroblob-c { fill:color-mix(in srgb, var(--accent) 22%, transparent); }
.homehero[data-kind="calm"] .heroblob-a, .homehero[data-kind="start"] .heroblob-a { fill:color-mix(in srgb, var(--primary) 10%, transparent); }
@keyframes cy-drift { from { transform:translate(-4px, 2px) rotate(-1.5deg); } to { transform:translate(4px, -3px) rotate(1.5deg); } }
.heroring { position:relative; flex:none; width:176px; }
.heroring .ringwrap { border-radius:50%; background:radial-gradient(circle, var(--card) 0 61%, transparent 62%); box-shadow:0 18px 40px -22px color-mix(in srgb, var(--primary) 70%, transparent); }
.heroring .ringmid b { font-size:40px; font-weight:520; letter-spacing:-.015em; }
/* The cycle wheel (2026-12-21; the phase ribbon 2026-12-22, components/CycleWheel.jsx): the hero ring, one continuous
   ribbon whose colour follows the estimated phase. --cw-* are hero colours made from the style's own --primary and
   --accent (a cool and a warm lean for the two in-between phases); they are not data-viz colours. Period and fertile
   keep the Calendar's colours (--primary, --accent) and each kind also has its own shape outside the ribbon. */
.herofig.herofig-wheel { width:min(100%, 320px); height:auto; margin-top:0; grid-template-columns:minmax(0, 1fr); }
.herofig-wheel .heroblob { inset:6% 0; height:88%; }
.heroring.herowheel { width:300px; max-width:100%; flex:0 1 300px;
  --cw-men:var(--primary); --cw-fer:var(--accent);
  --cw-fol:color-mix(in srgb, var(--primary) 46%, ${WHEEL_LEAN.cool}); --cw-lut:color-mix(in srgb, var(--accent) 46%, ${WHEEL_LEAN.warm}); }
.cy[data-style="mono"] .heroring.herowheel, .cy[data-style="clear"] .heroring.herowheel, .cy[data-style="journal"] .heroring.herowheel {
  --cw-fol:color-mix(in srgb, var(--primary) 55%, var(--card)); --cw-lut:color-mix(in srgb, var(--accent) 55%, var(--card)); }
.herowheel .cw-dial { cursor:pointer; -webkit-tap-highlight-color:transparent; }
.herowheel .cw-dial:focus-visible { outline:3px solid var(--primary); outline-offset:-2px; }
.herowheel .ringwrap { background:none; box-shadow:none; }
.cw-seg { stroke-linecap:butt; }
.cw-groove { stroke:color-mix(in srgb, var(--card) 62%, transparent); }
.cw-glass-a { stop-color:var(--card); } .cw-glass-b { stop-color:color-mix(in srgb, var(--primary) 9%, var(--card)); }
.cw-shadow { flood-color:var(--primary); flood-opacity:.26; }
.cy[data-scheme="dark"] .cw-shadow { flood-color:${WHEEL_LEAN.shade}; flood-opacity:.5; }
.cw-glow { opacity:.5; } .cy[data-scheme="dark"] .cw-glow { opacity:.7; }
.cy[data-style="clear"] .cw-glow, .cy[data-style="mono"] .cw-glow { opacity:.22; }
.cw-ahead { opacity:.26; }
.cw-predtrack { stroke:color-mix(in srgb, var(--primary) 16%, var(--card)); }
.cw-predicted { stroke:var(--primary); stroke-dasharray:2.2 2.8; }
.cw-mark-period { stroke:var(--primary); }
.cw-mark-fertile { stroke:var(--accent); stroke-dasharray:.1 5.4; }
.cw-ovu { fill:var(--card); stroke:var(--accent); stroke-width:2.4; }
.cw-dot { fill:var(--soft); }
.cw-num { font-family:var(--ff-body); font-size:8.5px; font-weight:700; fill:var(--soft); font-variant-numeric:tabular-nums; }
.cw-lab { font-family:var(--ff-body); font-size:8.6px; font-weight:800; letter-spacing:.09em; text-transform:uppercase; fill:var(--soft); }
.cw-lab-menstrual { fill:var(--primary); } .cw-lab-fertile { fill:var(--accent); }
.cw-tag { font-family:var(--ff-body); font-size:9px; font-weight:800; letter-spacing:.1em; text-transform:uppercase; fill:var(--ink); }
.cw-halo { fill:var(--primary); opacity:.24; transform-box:fill-box; transform-origin:center; animation:cw-breathe 3.2s ease-in-out infinite; }
.cw-today { fill:var(--card); stroke:var(--ink); stroke-width:3; }
.cw-sel path { stroke:var(--ink); }
.cw-shimmer { stroke:${WHEEL_LEAN.shine}; opacity:0; stroke-dasharray:9 100; stroke-dashoffset:9; animation:cw-shimmer 6.5s linear 1.2s infinite; mix-blend-mode:soft-light; }
.cy[data-scheme="dark"] .cw-shimmer { mix-blend-mode:normal; }
.cw-day { animation:cw-in 420ms var(--ease-std) both; animation-delay:calc(var(--i) * 14ms); }
@keyframes cw-in { from { opacity:0; } to { opacity:1; } }
@keyframes cw-breathe { 0%, 100% { transform:scale(1); opacity:.24; } 50% { transform:scale(1.28); opacity:.1; } }
@keyframes cw-shimmer { 0% { stroke-dashoffset:9; opacity:0; } 8% { opacity:.55; } 88% { opacity:.55; } 100% { stroke-dashoffset:-100; opacity:0; } }
.herowheel .cw-mid { gap:0; }
/* The wheel with no period start yet (CycleWheelGhost): the same groove and raised centre, the ribbon faint. */
.heroring.herowheel.cw-ghost { width:240px; flex:0 1 240px; }
.herofig-ghost .heroblob { inset:-4% 0; height:108%; }
.cw-ghost-ribbon { opacity:.3; } .cy[data-scheme="dark"] .cw-ghost-ribbon { opacity:.38; }
.cw-shimmer.cw-ghost-shimmer { animation-duration:11s; animation-delay:.8s; }
.homehero[data-kind="start"] .heroring.herowheel.cw-ghost .ringmid b { font-size:23px; max-width:132px; line-height:1.14; text-wrap:balance; }
.herowheel.cw-ghost .cw-mid .cw-eyebrow { margin-bottom:5px; }
.herowheel.cw-ghost .cw-mid .cw-of { margin-top:5px; font-size:12.5px; }
@media (max-width:359px) { .homehero[data-kind="start"] .heroring.herowheel.cw-ghost .ringmid b { font-size:21px; } }
.herowheel .cw-mid .cw-eyebrow { margin:0 0 2px; font-size:9.5px; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:var(--soft); max-width:122px; line-height:1.2; }
.herowheel .ringmid b { font-size:34px; }
.herowheel .cw-mid .cw-of { margin-top:1px; font-size:12px; color:var(--soft); }
.herowheel .cw-mid .cw-count { margin-top:3px; font-size:10.5px; font-weight:700; color:var(--primary); max-width:98px; line-height:1.15; text-wrap:balance; }
.homehero[data-len="mid"] .herowheel .ringmid b { font-size:29px; } .homehero[data-len="long"] .herowheel .ringmid b { font-size:25px; }
.cw-panel { margin:6px auto 2px; max-width:340px; }
.cw-ctl { display:grid; grid-template-columns:44px minmax(0, 1fr) 44px; align-items:center; gap:6px; }
.cw-step { width:44px; height:44px; display:grid; place-items:center; border-radius:50%; border:1px solid var(--line); background:var(--card); color:var(--ink); cursor:pointer; padding:0; }
.cw-step:disabled { opacity:.4; cursor:default; }
.cw-step:focus-visible { outline:2px solid var(--primary); outline-offset:2px; }
.cw-prev { transform:rotate(90deg); } .cw-next { transform:rotate(-90deg); }
.cw-cap { margin:0; min-height:44px; display:flex; flex-direction:column; justify-content:center; text-align:center; font-size:var(--fs-sm); line-height:1.35; color:var(--soft); }
.cw-cap b { color:var(--ink); font-size:var(--fs-md); font-weight:650; }
.cw-acts { margin:2px 0 0; display:flex; flex-wrap:wrap; justify-content:center; gap:4px 18px; } .cw-acts .linkbtn { min-height:44px; font-size:var(--fs-sm); }
.cw-legend { list-style:none; margin:6px 0 0; padding:0; display:flex; flex-wrap:wrap; justify-content:center; gap:4px 14px; font-size:12px; line-height:1.3; color:var(--soft); }
.cw-legend li { display:inline-flex; align-items:center; gap:6px; }
.cw-key { flex:none; display:inline-block; width:16px; height:10px; border-radius:2px; box-sizing:border-box; }
.cw-key-period { height:4px; border-radius:2px; background:var(--primary); }
.cw-key-fertile { height:4px; background:radial-gradient(circle, var(--accent) 0 1.6px, transparent 2px) 0 50% / 5.33px 4px repeat-x; }
.cw-key-predicted { background:repeating-linear-gradient(90deg, var(--primary) 0 3px, transparent 3px 6px); }
.cw-key-ovu { width:9px; height:9px; margin:0 3px; border-radius:1px; background:var(--card); border:2px solid var(--accent); transform:rotate(45deg); }
.cw-key-ribbon { width:22px; border-radius:5px; background:linear-gradient(90deg, var(--primary), color-mix(in srgb, var(--primary) 46%, ${WHEEL_LEAN.cool}), var(--accent), color-mix(in srgb, var(--accent) 46%, ${WHEEL_LEAN.warm})); }
.cy[data-style="mono"] .cw-key-ribbon, .cy[data-style="clear"] .cw-key-ribbon, .cy[data-style="journal"] .cw-key-ribbon { background:linear-gradient(90deg, var(--primary), color-mix(in srgb, var(--primary) 55%, var(--card)), var(--accent), color-mix(in srgb, var(--accent) 55%, var(--card))); }
.cw-facts { list-style:none; margin:8px 0 2px; padding:0; display:flex; flex-wrap:wrap; justify-content:center; gap:6px; }
.cw-fact { display:inline-flex; align-items:baseline; gap:5px; padding:6px 11px; border-radius:var(--r-chip); background:var(--card); border:1px solid var(--edge); box-shadow:var(--sh-opt); font-size:12px; line-height:1.3; color:var(--soft); }
.cw-fact b { color:var(--ink); font-weight:700; }
.cw-key-today { width:12px; height:12px; border-radius:50%; background:var(--card); border:2.5px solid var(--ink); }
.cw-key-dot { width:6px; height:6px; border-radius:50%; background:var(--soft); margin:0 3px; }
.cw-panel .morewrap { margin-top:2px; } .cw-lines { text-align:left; margin:6px 0 0; padding-left:18px; font-size:var(--fs-sm); line-height:1.5; color:var(--ink); }
@media (max-width:359px) { .homehero .heroring.herowheel .ringmid b { font-size:29px; } .herowheel .cw-mid .cw-eyebrow { font-size:8.5px; max-width:104px; } .herowheel .cw-mid .cw-of { font-size:11px; } .herowheel .cw-mid .cw-count { font-size:10px; max-width:88px; } }

.heroring .ringmid span { font-size:var(--fs-md); color:var(--soft); margin-top:4px; }
.homehero[data-kind="meno"] .heroring .ringmid b { font-size:44px; }
.homehero[data-kind="meno"] .heroring .ringmid span { max-width:110px; line-height:1.25; font-size:var(--fs-sm); }
.heroline { display:flex; align-items:center; gap:12px; width:100%; min-height:60px; margin:8px 0 0; padding:12px 14px; text-align:left; background:var(--card); border:1px solid var(--edge); border-radius:var(--r-card); box-shadow:var(--sh-card); color:var(--ink); font:inherit; }
button.heroline { cursor:pointer; transition:transform var(--t-fast) var(--ease-std); } button.heroline:active { transform:scale(.985); }
.heroline-ico { flex:none; width:36px; height:36px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; background:color-mix(in srgb, var(--primary) 13%, var(--card)); color:var(--primary-text); }
.heroline-txt { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
.heroline-txt b { font-size:15px; font-weight:700; line-height:1.3; color:var(--ink); }
.heroline-txt span { font-size:var(--fs-sm); line-height:1.35; color:var(--soft); }
.heroline-go { flex:none; color:var(--primary-text); }
/* 2026-11-25 (critique-fixes Task 2): the sign-up estimate's second line, the TTC not-for-contraception line, the ring
   with no period start yet, and Home's one folded group "More for today". */
.heroline-txt .heroline-more { margin-top:2px; }
.homehero .notcontra { margin:8px 0 0; text-align:center; }
.calnotcontra { margin:6px 0 10px; }
.homev2 .homehero[data-kind="start"] .heroring .ringmid b { font-size:25px; max-width:124px; line-height:1.15; text-wrap:balance; }
.homev2 > .disclosure.homemore { margin:var(--stack) 0 0; min-height:52px; font-size:var(--fs-md); }
.homemore-body { padding:4px 0 0; }
.homemore-body > :first-child { margin-top:12px; }
.homehero .herorows { margin:6px 0 0; padding:0 14px; text-align:left; border-radius:var(--r-card); }
.homehero .herorows .nextrow { min-height:44px; padding:6px 0; align-items:center; }
.homehero .herorows .nexttext { line-height:1.3; } .homehero .herorows .nextsub { line-height:1.3; }
.homehero .todayline { justify-content:center; margin:6px 0 -6px; }
.homehero[data-len="mid"] .heroring .ringmid b { font-size:34px; }
.homehero[data-len="long"] .heroring .ringmid b { font-size:29px; }
.qlhead .v2card-title:focus { outline:none; } .qlhead .v2card-title:focus-visible { outline:2px solid var(--primary); outline-offset:3px; border-radius:6px; }
.quicklog { margin:0 0 var(--stack); }
.qlhead { display:flex; align-items:center; justify-content:space-between; gap:12px; margin:4px 2px 10px; }
.qlhead .v2card-title { font-size:20px; }
.qlpick { flex:none; width:44px; height:44px; border-radius:50%; border:none; background:color-mix(in srgb, var(--primary) 9%, var(--card)); box-shadow:inset 0 0 0 1px var(--edge); color:var(--primary-text); display:inline-flex; align-items:center; justify-content:center; cursor:pointer; }
.homeqtiles { grid-template-columns:repeat(var(--qcols, 4), minmax(0, 1fr)); margin-bottom:0; }
.homeqtiles .qtile { min-height:92px; }
.homeqtiles .qtile-note .vchip { padding:2px 7px; font-size:10.5px; }
.stepcard .v2card-head { margin-bottom:8px; }
.stepcard .stepbody { margin:0 0 12px; color:var(--soft); }
.stepacts { display:flex; flex-wrap:wrap; gap:8px; }
.stepgo, .stepskip { min-height:44px; padding:0 18px; border-radius:var(--r-pbtn); font:700 14px var(--ff-body); cursor:pointer; transition:transform var(--t-fast) var(--ease-std); }
.stepgo:active, .stepskip:active { transform:scale(.97); }
.stepgo { border:none; background:var(--primary); color:var(--on-primary); box-shadow:0 6px 14px -8px var(--primary); }
.stepskip { border:1px solid var(--line); background:var(--card); color:var(--ink); }
.stepcard .morewrap { margin:8px 0 -6px; }
.stepcard .disclosure.more { border:none; border-top:var(--rule); border-radius:0; background:none; padding:8px 0; color:var(--primary-text); justify-content:space-between; }
.stepcard .bodypanel.more { border:none; padding:2px 0 4px; }
.stepcard .bodypanel.more p { margin:0 0 6px; }
.stepcard .stepsrc { font-size:var(--fs-xs); color:var(--soft); }
/* Passive tracking S2: "Today's auto-tracked" (components/AutoTrackedCard.jsx) — words per metric, the two actions, the skip picker. */
.autocard { margin-bottom:var(--stack); }
.autocard .v2card-title { font-size:17px; }
.autorows { list-style:none; margin:2px 0 10px; padding:0; display:grid; grid-template-columns:1fr 1fr; gap:8px var(--gap); }
.autorow { display:flex; flex-direction:column; gap:1px; padding:9px 11px; border-radius:var(--r-inner); background:color-mix(in srgb, var(--primary) 6%, var(--card)); box-shadow:inset 0 0 0 1px var(--edge); min-width:0; }
.autolab { font-size:var(--fs-xs); font-weight:700; text-transform:uppercase; letter-spacing:.06em; color:var(--soft); }
.autoword { font-size:var(--fs-md); font-weight:700; color:var(--ink); line-height:1.3; }
.autorow.w-missing .autoword, .autorow.w-none .autoword { color:var(--soft); font-weight:600; }
.autonote { font-size:var(--fs-xs); color:var(--soft); line-height:1.4; }
.autohint { margin:0 0 8px; font-size:var(--fs-sm); color:var(--soft); }
.autoacts { display:flex; flex-wrap:wrap; gap:8px; }
.autook.done { background:color-mix(in srgb, var(--primary) 16%, var(--card)); color:var(--primary-text); box-shadow:none; }
.autook:disabled { cursor:default; }
.autoskip { margin:10px 0 2px; } .autoskip .linkbtn { min-height:44px; font-size:var(--fs-sm); }
.autopick { margin:10px 0 2px; } .autopick .lab { margin:0 0 6px; } .autopick .mc { font-size:var(--fs-sm); }
.autoskipped { margin:4px 0 2px; font-size:var(--fs-sm); color:var(--soft); line-height:1.5; } .autoskipped .linkbtn { min-height:44px; margin-left:4px; }
.autosince { margin:0 0 8px; font-size:var(--fs-md); color:var(--ink); }
.autoopen { display:block; text-align:center; text-decoration:none; }
.autodemo { margin-top:10px; }
.autocard .morewrap { margin:8px 0 -6px; }
.autocard .disclosure.more { border:none; border-top:var(--rule); border-radius:0; background:none; padding:8px 0; color:var(--primary-text); justify-content:space-between; }
.autocard .bodypanel.more { border:none; padding:2px 0 4px; } .autocard .bodypanel.more p { margin:0 0 6px; font-size:var(--fs-sm); line-height:1.5; }
/* Passive tracking S3: You → Devices & reminders → Data sources (components/DataSourcesCard.jsx). */
.srclist .modrow:first-child { border-top:none; padding-top:4px; }
.srcstatus { font-variant-numeric:tabular-nums; }
.srcrow.st-connected .srcstatus::before, .srcrow.st-paused .srcstatus::before, .srcrow.st-pending .srcstatus::before { content:""; display:inline-block; width:8px; height:8px; border-radius:50%; margin-right:6px; background:var(--primary); vertical-align:middle; }
.srcrow.st-paused .srcstatus::before { background:var(--soft); }
.srcrow.st-pending .srcstatus::before { background:var(--accent); }
.youpage .srcwhat, .youpage .srcwhere, .youpage .srcpaused { margin-left:0; color:var(--soft); } .youpage .srcwhat b, .youpage .srcwhere b { color:var(--ink); font-weight:700; }
.srcacts { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }
.srcclose { margin:10px 0 2px; } .srcclose .plain { margin:0 0 8px; } .srcclose .consentopt { margin-bottom:8px; } .srcclose .srcgo, .srcclose .srcno { width:auto; margin:0; padding:11px 16px; }
.srcprefer { margin:12px 0 2px; padding-top:10px; border-top:var(--rule); } .srcprefer .lab { margin:0 0 4px; } .srcprefer .hint { margin:0 0 8px; }
.srcpick { display:grid; gap:4px; margin:0 0 8px; } .srcpick-lab { font-size:var(--fs-sm); font-weight:700; color:var(--ink); } .srcpick .mc { font-size:var(--fs-sm); }
.srcgoing { margin:0 0 8px; padding-left:18px; font-size:var(--fs-sm); line-height:1.55; }
.srckept { display:flex; align-items:center; gap:6px; margin:0; }
/* the dev gallery's five-style strip and the notification mock */
.dgstyles { display:grid; gap:var(--gap); } .dgstyles > .cy { position:static; min-height:0; padding:10px; border-radius:var(--r-card); background:var(--paper); box-shadow:inset 0 0 0 1px var(--line); } .dgstyles .autocard { margin:0; }
.dgnotif { display:flex; flex-direction:column; gap:8px; padding:12px 14px; border-radius:18px; background:color-mix(in srgb, var(--ink) 6%, var(--card)); box-shadow:inset 0 0 0 1px var(--line); max-width:360px; }
.dgnotif-head { display:flex; justify-content:space-between; font-size:var(--fs-xs); color:var(--soft); text-transform:uppercase; letter-spacing:.06em; }
.dgnotif-body { margin:0; font-size:var(--fs-md); color:var(--ink); }
.dgnotif-acts { display:flex; gap:8px; } .dgnotif-acts .mc { flex:1; font-size:var(--fs-sm); }
.cycmark { flex-basis:100%; margin:0 0 2px; font-size:var(--fs-sm); color:var(--primary-text); font-weight:700; line-height:1.45; }
.cycttc { margin-top:8px; }
.railcards { display:grid; gap:var(--gap); margin-bottom:var(--stack); }
.railcard { display:grid; grid-template-columns:72px minmax(0, 1fr); align-items:center; gap:8px; padding:14px 12px 12px 16px; margin:0; }
.railcard[data-tint] { background:linear-gradient(120deg, var(--tintc) 0, color-mix(in srgb, var(--tintc) 55%, var(--card)) 60%, var(--card) 100%); }
.railtitle { margin:0; font-family:var(--ff-display); font-weight:560; font-size:21px; color:var(--ink); align-self:start; padding-top:4px; font-style:var(--disp-style); }
.railcard .steprail .stepdot { background:var(--card); }
.railcard .steprail .step.done .stepdot { background:var(--primary); }
.insightcard > .section-lab { margin:0 0 10px; }
.insightcard .card.insight { margin:0; padding:0; border:none; box-shadow:none; background:none; }
.insightcard .card.insight .num { font-size:30px; }
.insightcard .insightnote { margin:12px 0 0; padding-top:10px; border-top:var(--rule); font-size:var(--fs-xs); line-height:1.45; color:var(--soft); }
.insightcard .emptynote { padding:0; }
.homepatterns .hpmore { min-height:44px; font-size:var(--fs-sm); text-decoration:none; }
.hpswitch { margin:0 0 12px; }
.hpfig { position:relative; margin:0; }
.hpplot { position:relative; }
.hpspark { display:block; width:100%; height:76px; overflow:visible; }
.hpline { stroke-dasharray:1200; animation:cy-draw 1100ms var(--ease-std) both; }
@keyframes cy-draw { from { stroke-dashoffset:1200; } to { stroke-dashoffset:0; } }
.hpdot { position:absolute; width:12px; height:12px; border-radius:50%; background:var(--soft-3); box-shadow:0 0 0 3px var(--card), 0 0 0 6px color-mix(in srgb, var(--soft-2) 30%, transparent); transform:translate(-50%, -50%); }
.hpends { display:flex; justify-content:space-between; margin-top:4px; font-size:var(--fs-xs); color:var(--soft); }
.v2card .hpsentence { margin:10px 0 4px; font-family:var(--ff-display); font-weight:480; font-size:18px; line-height:1.35; color:var(--ink); font-style:var(--disp-style); }
.v2card .hplegend { margin:0; display:flex; align-items:center; gap:6px; font-size:var(--fs-xs); color:var(--soft); }
.hpkey { flex:none; width:16px; height:3px; border-radius:2px; background:linear-gradient(90deg, var(--soft-1), var(--soft-3)); }
.hpkey.bar { width:8px; height:12px; border-radius:3px 3px 1px 1px; background:var(--soft-2); }
.hpbars { display:flex; align-items:stretch; gap:10px; height:112px; }
.hpbar { flex:1; min-width:0; display:flex; flex-direction:column; justify-content:flex-end; align-items:center; gap:6px; }
.hpbar i { display:block; width:100%; max-width:56px; border-radius:12px 12px 5px 5px; background:var(--soft-2); transform-origin:bottom; animation:cy-rise 600ms var(--ease-std) both; }
.hpbar i.s1 { background:var(--soft-1); } .hpbar i.s3 { background:var(--soft-3); }
.hpbar i.none { background:none; border:1.5px dashed var(--line); }
.hpbar span { font-size:var(--fs-xs); color:var(--soft); white-space:nowrap; }
@keyframes cy-rise { from { transform:scaleY(.15); opacity:.4; } }
.hplately { margin-top:14px; padding-top:12px; border-top:var(--rule); }
.hplab { display:block; font-size:var(--fs-xs); font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--soft); margin-bottom:8px; }
.hplately ul { list-style:none; margin:0; padding:0; display:flex; flex-wrap:wrap; gap:6px; }
.hplately li { display:inline-flex; align-items:center; gap:6px; padding:6px 11px; border-radius:var(--r-chip); background:color-mix(in srgb, var(--ink) 4%, var(--card)); box-shadow:inset 0 0 0 1px var(--edge); font-size:var(--fs-sm); font-weight:600; color:var(--ink); }
.hplately .fdot { width:8px; height:8px; }
.recapfelt { margin:8px 0 2px; font-family:var(--ff-display); font-size:17px; line-height:1.35; color:var(--ink); }
.tilehint { margin:0 0 12px; }
.tilepick { display:grid; grid-template-columns:1fr 1fr; gap:var(--gap); }
.tilepick .mc.tileopt { margin:0; min-height:52px; display:flex; align-items:center; gap:10px; justify-content:flex-start; border-radius:var(--r-tile); font-weight:700; text-align:left; }
.tilepick .mc.tileopt[aria-disabled="true"] { opacity:.55; }
.tileopt-ico { flex:none; width:30px; height:30px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; background:var(--tintc, color-mix(in srgb, var(--primary) 13%, var(--card))); color:var(--primary-text); }
.tilepick .mc.tileopt.on .tileopt-ico { background:var(--card); }
.tilereset { display:flex; margin:14px auto 0; min-height:44px; font-size:var(--fs-md); }
.tiledone { margin-top:12px; }
@media (max-width:359px) { .homehero .greet { font-size:24px; } .herofig { height:212px; } .heroring { width:160px; } .heroring .ringmid b { font-size:34px; } .railcard { grid-template-columns:60px minmax(0, 1fr); padding-left:12px; } .railtitle { font-size:18px; } .homeqtiles .qtile-lab { font-size:11.5px; } }

/* ---- calm R4: Body → Logs (the fast log), its sheets, the calendar card and the cycles page ---- */
.bodylogs > .bodyhead { position:relative; padding:4px 0 6px; margin-bottom:6px; isolation:isolate; }
.bodyblob { position:absolute; z-index:-1; right:-18px; top:-14px; width:190px; height:116px; fill:color-mix(in srgb, var(--accent) 9%, transparent); animation:cy-drift 16s var(--ease-std) infinite alternate; pointer-events:none; }
.bodyeye { text-transform:uppercase; }
.bodyhead .disp { margin:2px 0 4px; }
.bodyhead .bodyphase { margin:0 0 4px; }
.checkhead { margin:22px 0 6px; font:600 21px/1.25 var(--ff-display); color:var(--ink); font-style:var(--disp-style); }
.bodyacts { grid-template-columns:repeat(var(--qcols, 4), minmax(0, 1fr)); margin:8px 0 var(--stack); }
.bodyacts .qtile { min-height:80px; }
.logcard { padding:14px 14px 8px; background:linear-gradient(180deg, color-mix(in srgb, var(--tintc, var(--tint-body)) 85%, var(--card)) 0, var(--card) 132px); }
.logcard-head { display:flex; align-items:center; gap:10px; margin-bottom:10px; }
.logcard-head .ibadge { background:var(--card); }
.logcard-head .v2card-title { margin:0; }
.daystrip { display:grid; grid-template-columns:repeat(7, minmax(44px, 1fr)); gap:4px; margin:0 0 6px; overflow-x:auto; scrollbar-width:none; padding:2px; }
.daystrip::-webkit-scrollbar { display:none; }
.dayb { min-height:56px; min-width:44px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; border:1px solid transparent; background:color-mix(in srgb, var(--card) 70%, transparent); border-radius:14px; cursor:pointer; color:var(--ink); padding:4px 0; transition:transform var(--t-fast) var(--ease-std), background-color var(--t-fast); }
.dayb:active { transform:scale(.95); }
.dayb-wd { font:700 10.5px var(--ff-body); letter-spacing:.06em; color:var(--soft); text-transform:uppercase; }
.dayb-dn { font:600 16px/1 var(--ff-display); }
.dayb-dot { width:5px; height:5px; border-radius:50%; background:transparent; }
.dayb-dot.on { background:var(--primary); }
.dayb.today { border-color:color-mix(in srgb, var(--primary) 45%, var(--edge)); }
.dayb.sel { background:var(--primary); border-color:var(--primary); color:var(--on-primary); box-shadow:var(--sh-lift); }
.dayb.sel .dayb-wd { color:var(--on-primary); } .dayb.sel .dayb-dot.on { background:var(--on-primary); }
.logrows { list-style:none; margin:0; padding:0; }
.logrow-li + .logrow-li { border-top:var(--rule); }
.logrow { width:100%; min-height:56px; display:grid; grid-template-columns:34px minmax(0, 1fr) auto; align-items:center; gap:12px; padding:8px 2px; background:none; border:none; text-align:left; cursor:pointer; color:var(--ink); font:inherit; border-radius:12px; }
.logrow:active { background:color-mix(in srgb, var(--primary) 6%, transparent); }
.logrow-txt { display:flex; flex-direction:column; gap:1px; min-width:0; }
.logrow-txt b { font-size:var(--fs-md); font-weight:700; }
.logrow-val { font-size:var(--fs-sm); color:var(--soft); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.logrow-li.is-logged .logrow-val { color:var(--ink); }
.logrow-li:not(.is-logged) .logrow { min-height:50px; padding:5px 2px; } .logrow-li:not(.is-logged) .logrow-val:empty, .logrow-li:not(.is-logged) .logrow-val.none { display:none; }
.logrow-add { display:inline-flex; align-items:center; gap:3px; font:700 12px var(--ff-body); color:var(--primary-text); padding:5px 10px; border-radius:var(--r-pbtn); box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--primary) 35%, var(--edge)); }
.medquick { display:flex; flex-wrap:wrap; gap:6px; padding:0 0 10px 46px; }
.medtake { display:inline-flex; align-items:center; gap:8px; min-height:44px; padding:6px 14px 6px 8px; border-radius:var(--r-pbtn); border:1px solid var(--line); background:var(--card); color:var(--ink); font:600 var(--fs-sm) var(--ff-body); cursor:pointer; transition:transform var(--t-fast) var(--ease-std), background-color var(--t-fast); }
.medtake:active { transform:scale(.96); }
.medtake-tick { width:22px; height:22px; flex:none; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; box-shadow:inset 0 0 0 1.5px var(--line); }
.medtake.on { background:color-mix(in srgb, var(--primary) 12%, var(--card)); border-color:var(--primary); }
.medtake.on .medtake-tick { background:var(--primary); color:var(--on-primary); box-shadow:none; animation:cy-pop 160ms var(--ease-std); }
.medtake-name { overflow-wrap:anywhere; text-align:left; }
.addweight { margin:2px 0 6px; font-size:var(--fs-sm); }
.sleephrs { margin:6px 0 0; font-size:var(--fs-sm); }
.bsheet-sub { margin:0 0 12px; color:var(--soft); font-size:var(--fs-md); line-height:1.45; }
.bsheet .lab { margin:14px 0 6px; }
.bigval { text-align:center; margin:2px 0 10px; }
.bigval .serif { font-size:44px; line-height:1; color:var(--primary-text); }
.hourchips, .typechips, .minchips, .pchips { display:flex; flex-wrap:wrap; gap:8px; }
.hourchips .mc { flex:1 1 0; min-width:52px; }
.bsheet .mc.on:not(.seg .mc) { background:var(--primary); border-color:var(--primary); color:var(--on-primary); }
.minchips .minchip { flex:1 1 0; min-width:54px; min-height:52px; font:700 16px var(--ff-body); border-radius:16px; background:color-mix(in srgb, var(--tint-body) 70%, var(--card)); }
.minchip small { font-size:11px; font-weight:600; color:var(--soft); }
.stepper { display:flex; align-items:center; justify-content:center; gap:14px; margin:12px 0 0; }
.stepper .sbtn { min-width:52px; font-size:22px; }
.stepper .hint { margin:0; }
.customrow { display:flex; gap:8px; align-items:stretch; margin-top:10px; }
.customrow .inp { flex:1 1 auto; min-width:0; margin:0; }
.customrow .sbtn { flex:none; padding:0 18px; }
.customrow .unitseg { flex:0 0 auto; width:auto; }
.unitseg .mc { padding:7px 12px; flex:0 0 auto; }
.fielderr { margin:6px 0 0; color:var(--bad); font-size:var(--fs-sm); font-weight:600; }
.sesslist { list-style:none; margin:14px 0 0; padding:0; }
.sesslist li { display:flex; align-items:center; gap:10px; min-height:44px; border-top:var(--rule); font-size:var(--fs-md); color:var(--ink); }
.sesslist li > span { flex:1; min-width:0; }
.sesslist li svg { color:var(--primary-text); flex:none; }
.sesslist .linkbtn { font-size:var(--fs-sm); }
.medtakes { display:flex; flex-direction:column; gap:8px; }
.medtake-row { display:flex; align-items:center; gap:8px; }
.medtake-row .medtake { flex:1; border-radius:16px; min-height:52px; }
.medadd { margin-top:12px; } .medadd .inp { margin:0 0 8px; } .medadd .seg { margin-bottom:8px; }
.bsheet-foot { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-top:18px; }
.bsheet-foot .cta { flex:1; margin:0; }
.pgroup + .pgroup { margin-top:4px; }
.pchip { display:inline-flex; align-items:center; gap:6px; }
.pgroup .morewrap { margin-top:8px; }
.labbox { margin-top:16px; padding:12px 14px 14px; border-radius:var(--r-inner); background:color-mix(in srgb, var(--tint-patterns) 70%, var(--card)); box-shadow:inset 0 0 0 1px var(--edge); }
.labbox .lab:first-child { margin-top:0; }
.labkinds .mc { font-size:11.5px; }
.labnote { margin:10px 0 0; }
.srcline { font-size:var(--fs-xs); color:var(--soft); }
/* Calendar (R4): the month in a v2 card, symptom markers under the day number. */
.calcard { padding:12px 12px 10px; }
.calcard .calgrid { margin-bottom:10px; } .calcard .gradlegend { margin-bottom:0; } .calcard .daycard { box-shadow:none; }
.c-symdot { position:absolute; top:4px; right:4px; width:6px; height:6px; border-radius:50%; background:var(--fc); box-shadow:0 0 0 1.5px var(--card); }
.callegend .d-sym { display:inline-block; width:8px; height:8px; border-radius:50%; margin-right:4px; background:var(--soft-3); vertical-align:0; }
.calpred { display:flex; gap:12px; align-items:flex-start; }
.calpred .num { flex:none; }
.pcoslong { margin:0 0 var(--stack); }
.pcoslong .bigcount { font:600 34px/1 var(--ff-display); color:var(--primary-text); margin-right:8px; }
.pcoslong p { margin:6px 0 0; }
@media (max-width:359px) { .bodyacts .qtile-lab { font-size:11px; } .dayb-dn { font-size:14px; } .medquick { padding-left:0; } }

/* ---- calm R5: Mind (Today check-in, Practices, Journey, the practice sheet, the breathing orb, the Pro sheet) ----
   Colours from tokens only; mood cells use the data-viz soft ramp (--soft-1..4), never the UI palette. All motion is
   transform/opacity, and off (or opacity only) under reduced motion. */
.mindtoday, .practicespage, .journey { padding-bottom:8px; }
.mindhead { position:relative; isolation:isolate; padding:4px 0 6px; margin-bottom:8px; }
.mindhead .disp { margin:2px 0 4px; } .mindhead .hint { margin:0; }
.mindblob { position:absolute; z-index:-1; right:-12px; top:-18px; width:200px; height:124px; fill:color-mix(in srgb, var(--primary) 9%, transparent); animation:cy-drift 17s var(--ease-std) infinite alternate; pointer-events:none; }
.journey .mindblob { fill:color-mix(in srgb, var(--accent) 9%, transparent); }
.flipx { transform:scaleX(-1); }
.subback { min-height:44px; gap:6px; text-decoration:none; font-size:var(--fs-sm); margin:0 0 2px; }
/* the check-in */
.checkcard .v2card-head { margin-bottom:14px; }
.moodrow { display:grid; grid-template-columns:repeat(5, minmax(0, 1fr)); gap:6px; margin:0 0 14px; }
.moodbtn { display:flex; flex-direction:column; align-items:center; gap:6px; min-height:76px; padding:9px 2px 8px; border-radius:var(--r-tile); border:1px solid var(--edge); background:var(--card); color:var(--soft); cursor:pointer; font:inherit; transition:transform var(--t-fast) var(--ease-std), background-color var(--t-fast), border-color var(--t-fast); }
.moodbtn:active { transform:scale(.95); }
.moodbtn .moodface { color:var(--soft); }
.moodface-bg { fill:color-mix(in srgb, var(--primary) 7%, var(--card)); }
.moodbtn.on { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 12%, var(--card)); color:var(--primary-text); box-shadow:0 6px 14px -10px var(--primary); }
.moodbtn.on .moodface { color:var(--primary-text); } .moodbtn.on .moodface-bg { fill:var(--card); }
.moodlab { font:700 11.5px/1.15 var(--ff-body); text-align:center; color:inherit; }
.moodbtn:not(.on) .moodlab { color:var(--soft); }
.mindlab { margin:0 0 8px; font:700 13px var(--ff-body); color:var(--ink); display:flex; align-items:center; gap:6px; }
.mindlab span { font-weight:500; color:var(--soft); }
.feelchips { display:flex; flex-wrap:wrap; gap:7px; margin:0 0 14px; }
.feelchip { min-height:44px; transition:transform var(--t-fast) var(--ease-std), background-color var(--t-fast); } .feelchip:active { transform:scale(.95); }
.levels { display:grid; gap:12px; }
.levelrow .mindlab { color:var(--ink); } .levelrow .mindlab svg { color:var(--primary-text); }
/* your next practice */
.nextbody { display:flex; align-items:center; gap:14px; }
.nextorb { flex:none; }
.nexttext { min-width:0; }
.nextwhy { margin:0 0 4px; font:600 14.5px/1.35 var(--ff-body); color:var(--ink); }
.nextshort { margin:0; font-size:var(--fs-sm); color:var(--soft); line-height:1.4; }
.nexttags { display:flex; flex-wrap:wrap; gap:6px; margin:8px 0 0; }
.nextmin { display:inline-block; padding:2px 9px; border-radius:var(--r-pbtn); background:var(--tint-mind); color:var(--primary-text); font-weight:700; font-size:11.5px; }
.nextacts { display:flex; align-items:center; gap:14px; margin-top:14px; }
.nextacts .cta { flex:1; }
.nextmore { min-height:44px; flex:none; font-size:var(--fs-sm); }
.nextline { margin:10px 0 0; font-size:12px; color:var(--soft); }
.cta.nextgo, .cta.psh-go, .cta.bhero-go { display:inline-flex; align-items:center; justify-content:center; gap:8px; }
/* which one helped */
.helpedlist { list-style:none; margin:0 0 6px; padding:0; }
.helpedrow { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; padding:8px 0; border-top:var(--rule); }
.helpedrow:first-child { border-top:none; padding-top:0; }
.helpedname { font:600 14.5px var(--ff-body); color:var(--ink); }
.helpedbtns { display:flex; gap:6px; } .helpedbtns .mc { min-height:44px; }
/* the breathing orb */
.orb { position:relative; width:var(--orb); height:var(--orb); max-width:100%; margin:0 auto; }
.orb-svg { display:block; width:100%; height:100%; overflow:visible; }
.orb-halo { fill:color-mix(in srgb, var(--primary) 6%, transparent); }
.orb-blob-a { fill:color-mix(in srgb, var(--accent) 15%, transparent); }
.orb-blob-b { fill:color-mix(in srgb, var(--primary) 15%, transparent); }
.orb-drift { transform-box:view-box; transform-origin:50% 50%; animation:cy-orb-turn 40s linear infinite; }
.orb-drift-b { animation-duration:56s; animation-direction:reverse; }
.orb-still .orb-drift { animation:none; }
.orb-core { transform-box:view-box; transform-origin:50% 50%; transform:scale(.64); opacity:.82; transition:transform var(--orb-t) cubic-bezier(.45,.05,.55,.95), opacity var(--orb-t) ease-in-out; }
.orb-big .orb-core { transform:scale(1); opacity:1; }
.orb-idle .orb-core, .orb-step .orb-core { transform:scale(.8); opacity:.95; animation:cy-orb-rest 7s ease-in-out infinite alternate; }
.orb-still .orb-core { animation:none; }
.orb-stop-a { stop-color:color-mix(in srgb, var(--primary) 16%, var(--card)); }
.orb-stop-b { stop-color:color-mix(in srgb, var(--accent) 30%, var(--card)); }
.orb-stop-c { stop-color:color-mix(in srgb, var(--primary) 42%, var(--card)); }
.orb-shine { fill:var(--card); opacity:.4; }
.cy[data-scheme="dark"] .orb-stop-a { stop-color:color-mix(in srgb, var(--primary) 34%, var(--card)); }
.cy[data-scheme="dark"] .orb-stop-b { stop-color:color-mix(in srgb, var(--accent) 48%, var(--card)); }
.cy[data-scheme="dark"] .orb-stop-c { stop-color:color-mix(in srgb, var(--primary) 66%, var(--card)); }
.cy[data-scheme="dark"] .orb-shine { fill:var(--ink); opacity:.16; }
.cy[data-scheme="dark"] .orb-blob-a { fill:color-mix(in srgb, var(--accent) 20%, transparent); }
.cy[data-scheme="dark"] .orb-blob-b { fill:color-mix(in srgb, var(--primary) 20%, transparent); }
.orb-dots circle { fill:color-mix(in srgb, var(--ink) 14%, transparent); }
.orb-dots circle.on { fill:var(--primary); }
.orb-mid { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; pointer-events:none; }
.orb-word { font-size:23px; font-weight:560; color:var(--ink); line-height:1.1; }
.orb-count { margin-top:6px; font:700 15px var(--ff-body); color:var(--primary-text); font-variant-numeric:tabular-nums; }
.orb-paused { margin-top:6px; font:700 12px var(--ff-body); letter-spacing:.12em; text-transform:uppercase; color:var(--soft); }
@keyframes cy-orb-turn { to { transform:rotate(360deg); } }
@keyframes cy-orb-rest { from { transform:scale(.78); } to { transform:scale(.84); } }
@media (prefers-reduced-motion: reduce) {
  .orb-core, .orb-big .orb-core, .orb-idle .orb-core, .orb-step .orb-core { transform:scale(.86) !important; }
  .orb-core { opacity:.55; } .orb-big .orb-core, .orb-idle .orb-core, .orb-step .orb-core { opacity:1; }
  .moodbtn:active, .feelchip:active { transform:none; }
}
/* the practice sheet */
.practicesheet .psh-eye { margin:-4px 0 6px; }
.psh-stage { display:flex; justify-content:center; padding:4px 0 8px; }
.psh-stage .orb { --orb:min(248px, 70vw) !important; }
.psh-step { margin:4px auto 6px; max-width:330px; min-height:3.9em; text-align:center; font-size:18px; line-height:1.35; color:var(--ink); }
.psh-step.idle { font-family:var(--ff-body); font-size:var(--fs-md); color:var(--soft); min-height:0; }
.psh-timer { margin:0 0 12px; text-align:center; font:700 14px var(--ff-body); color:var(--soft); font-variant-numeric:tabular-nums; letter-spacing:.04em; }
.psh-ctrls { display:flex; gap:10px; align-items:stretch; }
.psh-ctrls .cta { flex:2; margin:0; min-height:50px; }
.psh-ctrls .psh-stop { flex:1; margin:0; display:inline-flex; align-items:center; justify-content:center; gap:6px; min-height:50px; }
.psh-done { text-align:center; }
.psh-help { margin:0 0 10px; font-size:19px; font-weight:560; color:var(--ink); }
.psh-helpbtns { display:flex; gap:8px; justify-content:center; } .psh-helpbtns .mc { min-height:44px; }
.psh-helpnote { margin:8px 0 0; }
.psh-again { margin-top:10px; }
.psh-caution { display:flex; gap:8px; align-items:flex-start; margin:12px 0 0; padding:10px 12px; border-radius:var(--r-inner); background:color-mix(in srgb, var(--accent) 8%, var(--card)); font-size:var(--fs-sm); color:var(--ink); line-height:1.4; }
.psh-caution svg { flex:none; margin-top:2px; color:var(--accent-text); }
.psh-tools { display:flex; flex-wrap:wrap; gap:8px; margin:12px 0 0; }
.psh-tool { display:inline-flex; align-items:center; gap:6px; min-height:44px; padding:0 14px; border-radius:var(--r-pbtn); border:1px solid var(--line); background:var(--card); color:var(--ink); font:600 13px var(--ff-body); cursor:pointer; }
.psh-tool.on { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 12%, var(--card)); color:var(--primary-text); }
.psh-tool.on svg { fill:currentColor; }
.psh-ev { margin-top:14px; padding:14px; border-radius:var(--r-inner); background:var(--tint-mind); }
.psh-evhead { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:6px; }
.psh-evtitle { margin:0; font:600 15px var(--ff-display); color:var(--ink); font-style:var(--disp-style); }
.psh-strength { font:700 11px var(--ff-body); letter-spacing:.06em; text-transform:uppercase; padding:3px 9px; border-radius:var(--r-pill); background:var(--card); color:var(--primary-text); }
.psh-strength.s-comfort { color:var(--soft); }
.psh-evtext { margin:0 0 8px; font-size:var(--fs-sm); line-height:1.5; color:var(--ink); }
.psh-srcs { margin:0 0 8px; padding-left:18px; font-size:12px; line-height:1.45; color:var(--soft); } .psh-srcs li { margin-bottom:4px; } .psh-srcs b { color:var(--ink); font-weight:600; }
.psh-line { margin:0; font:700 12.5px var(--ff-body); color:var(--primary-text); }
/* the practices library */
.breathhero .bhero { display:flex; align-items:center; gap:12px; }
.breathhero .orb { flex:none; }
.bhero-txt { min-width:0; } .bhero-txt p { margin:0 0 10px; font-size:var(--fs-sm); color:var(--soft); line-height:1.4; }
.needcard .v2card-head { margin-bottom:6px; }
.prows { list-style:none; margin:0; padding:0; }
.prows li + li .prow-btn { border-top:var(--rule); }
.prow-btn { width:100%; display:flex; align-items:center; gap:12px; min-height:62px; padding:9px 2px; border:0; background:none; color:var(--ink); text-align:left; font:inherit; cursor:pointer; border-radius:var(--r-inner); transition:background-color var(--t-fast); }
.prow-btn:hover { background:color-mix(in srgb, var(--primary) 5%, transparent); }
.prow-txt { flex:1; min-width:0; } .prow-txt b { display:block; font:600 15px var(--ff-body); }
.prow-sub { display:block; margin-top:2px; font-size:12.5px; color:var(--soft); }
.prow-go { flex:none; color:var(--primary-text); }
.prowhy { margin:4px 2px 8px; }
.practfoot { margin:6px 2px 0; }
/* journey */
.moodsent { margin:0 0 10px; font-size:var(--fs-sm); color:var(--ink); }
.moodcard .emptynote { margin-bottom:10px; }
.moodrows { display:grid; gap:12px; }
.moodrow-lab { margin:0 0 5px; font-size:12.5px; color:var(--soft); } .moodrow-lab b { color:var(--ink); font-weight:700; margin-right:4px; }
.moodcells { display:grid; grid-template-columns:repeat(var(--n), minmax(0, 1fr)); gap:2px; height:30px; }
.mcell { display:block; border-radius:3px; background:color-mix(in srgb, var(--ink) 7%, var(--card)); }
.mcell.m1 { background:var(--soft-4); } .mcell.m2 { background:var(--soft-3); } .mcell.m3 { background:var(--soft-2); }
.mcell.m4 { background:var(--soft-1); } .mcell.m5 { background:color-mix(in srgb, var(--soft-1) 55%, var(--card)); }
.moodticks { position:relative; height:14px; margin:3px 0 0; font-size:10.5px; color:var(--soft); }
.moodticks span { position:absolute; left:calc(var(--at) * 100%); }
.moodkey { display:flex; flex-wrap:wrap; gap:4px 12px; margin:12px 0 0; font-size:11.5px; color:var(--soft); }
.moodkey span { display:inline-flex; align-items:center; gap:5px; } .moodkey .mcell { width:12px; height:12px; }
.journalcard .jwrite { min-height:44px; min-width:44px; justify-content:center; padding:0 4px; font-size:var(--fs-sm); }
.jform .jacts { display:flex; gap:8px; } .jform .jacts .cta, .jform .jacts .ghostbtn { flex:1; margin:0; }
.jlist { list-style:none; margin:0; padding:0; }
.jlist .jentry { padding:8px 0; border-top:var(--rule); } .jlist .jentry:first-child { border-top:none; padding-top:2px; }
.jlist .jentry b { font-size:12.5px; color:var(--primary-text); } .jlist .jentry p { margin:3px 0 0; font-size:var(--fs-sm); white-space:pre-wrap; color:var(--ink); }
.connopen { display:inline-flex; align-items:center; justify-content:center; gap:8px; margin-top:4px; }
.askpart { margin-top:calc(var(--stack) + 6px); padding-top:4px; }
.journeyh { display:flex; align-items:center; gap:10px; margin:0 0 6px; font:560 20px var(--ff-display); color:var(--ink); font-style:var(--disp-style); }
/* the Pro sheet */
.prolist { list-style:none; margin:0 0 12px; padding:0; }
.prolist li { display:flex; gap:12px; align-items:flex-start; padding:9px 0; border-top:var(--rule); } .prolist li:first-child { border-top:none; }
.prolist-ico { flex:none; width:34px; height:34px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; background:var(--tint-mind); color:var(--primary-text); }
.prolist b { display:block; font:600 14.5px var(--ff-body); color:var(--ink); }
.prolist-d { display:block; font-size:var(--fs-sm); color:var(--soft); margin-top:2px; }
.profree { margin:0 0 6px; font-size:var(--fs-sm); color:var(--ink); }
.pronote { margin:0 0 12px; }
.proaipaid { margin:10px 0 0; }
.proaiwait { margin:0 0 12px; }
.proplans { margin:4px 0 12px; }
/* The free week (lib/trial.js): one calm line on Home and in You, and the lead line of "Your free week is over". */
.trialbar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:4px 12px; margin:0 0 12px; padding:6px 6px 6px 14px; border:1px solid var(--line); border-radius:var(--r-inner); background:var(--card); font-size:var(--fs-sm); color:var(--ink); }
.trialbar .linkbtn { min-height:44px; padding:0 10px; font-size:var(--fs-sm); }
.guestbar { padding:10px 6px 4px 14px; }
.guestbar-story { color:var(--soft); }
.guestbar-acts { display:flex; align-items:center; justify-content:space-between; gap:4px; width:100%; margin-left:-10px; }
/* One-time tip at the top of a view (lib/guide.js). */
.viewtip { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; margin:0 0 12px; padding:10px 8px 10px 14px; border:1px solid var(--line); border-left:3px solid var(--primary); border-radius:var(--r-inner); background:var(--card); font-size:var(--fs-sm); color:var(--ink); }
.viewtip p { margin:0; line-height:1.45; } .viewtip b { margin-right:4px; }
.viewtip .linkbtn { flex:none; min-height:44px; padding:0 10px; font-size:var(--fs-sm); }
.youtrial { margin:6px 0 0; font-size:var(--fs-sm); color:var(--ink); font-weight:600; }
.protrial { margin:0 0 12px; color:var(--ink); }
/* 2026-11-25 (upgrade-enterprise Task 6): "You can subscribe now…" under the plan tiles during the free week. */
.profreeweek { margin:8px 0 4px; color:var(--ink); }
.proplanopts { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin:0 0 12px; }
.proplanopt { display:flex; flex-direction:column; align-items:flex-start; gap:2px; min-height:44px; text-align:left; padding:12px; border:1px solid var(--line); border-radius:var(--r-inner); background:var(--card); color:var(--ink); cursor:pointer; font:inherit; }
.proplanopt.on { border-color:var(--primary); box-shadow:inset 0 0 0 1px var(--primary); }
.proplanopt b { font:600 15px var(--ff-body); }
.proplanprice { font-size:var(--fs-sm); color:var(--ink); }
.proplannote { font-size:var(--fs-sm); color:var(--soft); }
.probuy { margin:0 0 8px; }
.proterms { margin:0 0 8px; }
.prolinks { display:flex; flex-wrap:wrap; gap:4px 16px; margin:4px 0 12px; }
.protips { margin:12px 0; padding-top:12px; border-top:var(--rule); }
.protipopts { display:flex; flex-wrap:wrap; gap:8px; }
.protip { min-height:44px; }
.protip span { color:var(--soft); font-weight:400; }
@media (max-width:359px) { .moodlab { font-size:10.5px; } .nextbody { gap:10px; } .breathhero .orb { --orb:100px !important; } }

/* ---- calm R6: Patterns — cycle timeline, Body and Mind rings, pattern cards, weekly review, Share ---- */
.patternspage > .pathead { position:relative; isolation:isolate; padding:4px 0 8px; margin-bottom:6px; }
.patblob { position:absolute; z-index:-1; right:-14px; top:-20px; width:210px; height:126px; fill:color-mix(in srgb, var(--accent) 10%, transparent); animation:cy-drift 18s var(--ease-std) infinite alternate; pointer-events:none; }
.pathead .disp { margin:2px 0 10px; }
.patacts { display:flex; gap:8px; }
.patact { display:inline-flex; align-items:center; gap:7px; min-height:44px; padding:0 16px; border-radius:var(--r-pbtn); border:1px solid var(--edge); background:var(--card); color:var(--ink); box-shadow:var(--sh-card); font:700 14px var(--ff-body); cursor:pointer; transition:transform var(--t-fast) var(--ease-std); }
.patact svg { color:var(--primary-text); } .patact:active { transform:scale(.97); }
.tl { margin-top:12px; }
.tlrows { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:12px; }
.tlhead { display:flex; justify-content:space-between; align-items:baseline; font-size:var(--fs-xs); color:var(--soft); margin-bottom:5px; }
.tldate { font-weight:700; color:var(--ink); letter-spacing:.02em; }
.tlrow.now .tldate { color:var(--primary-text); text-transform:uppercase; letter-spacing:.12em; }
.tllen b { font-family:var(--ff-display); font-size:17px; font-weight:600; color:var(--ink); font-variant-numeric:tabular-nums; }
.tltrack { position:relative; height:14px; border-radius:var(--r-pill); background:color-mix(in srgb, var(--ink) 5%, var(--card)); }
.tlbar { position:absolute; left:0; top:0; bottom:0; border-radius:var(--r-pill); background:linear-gradient(90deg, var(--soft-1), color-mix(in srgb, var(--soft-2) 70%, var(--soft-1))); overflow:hidden; transform-origin:left; animation:cy-grow 700ms var(--ease-std) both; }
.tlrow:nth-child(2) .tlbar { animation-delay:60ms; } .tlrow:nth-child(3) .tlbar { animation-delay:120ms; } .tlrow:nth-child(n+4) .tlbar { animation-delay:180ms; }
.tlper { position:absolute; left:0; top:0; bottom:0; background:var(--soft-4); border-radius:var(--r-pill) 0 0 var(--r-pill); }
.tlfert { position:absolute; top:3px; bottom:3px; border-radius:var(--r-pill); background:color-mix(in srgb, var(--card) 55%, transparent); box-shadow:inset 0 0 0 1.5px var(--soft-3); }
.tlexp { position:absolute; left:0; top:0; bottom:0; border-radius:var(--r-pill); border:1.5px dashed var(--soft-2); }
.tlrow.now .tlbar { background:linear-gradient(90deg, var(--soft-2), var(--soft-3)); }
.tllabs { display:flex; flex-wrap:wrap; gap:6px; margin-top:6px; }
.tllab { font:700 11px var(--ff-body); padding:3px 9px; border-radius:var(--r-pill); background:var(--tint-patterns); color:var(--ink); box-shadow:inset 0 0 0 1px var(--edge); }
.tlkey { display:flex; flex-wrap:wrap; gap:6px 14px; margin-top:14px; font-size:var(--fs-xs); color:var(--soft); }
.tlkey span { display:inline-flex; align-items:center; gap:6px; }
.tlkey i { display:inline-block; width:16px; height:8px; border-radius:var(--r-pill); }
.tlkey .k-per { background:var(--soft-4); } .tlkey .k-cyc { background:var(--soft-1); } .tlkey .k-fert { box-shadow:inset 0 0 0 1.5px var(--soft-3); background:var(--card); } .tlkey .k-exp { border:1.5px dashed var(--soft-2); }
.tlsent { margin:12px 0 0; font-family:var(--ff-display); font-weight:480; font-size:17px; line-height:1.4; color:var(--ink); }
.ringscard .patrings { margin:14px 0 4px; align-items:center; }
.ringins { margin:0; padding-left:18px; font-size:var(--fs-sm); line-height:1.5; } .ringins li + li { margin-top:6px; }
.learn { margin:24px 0 var(--stack); }
.learnhead { margin:0 0 12px; }
.sechead { margin:0; font:560 22px/1.25 var(--ff-display); color:var(--ink); font-style:var(--disp-style); }
.notadvice { margin:4px 0 0; font-size:var(--fs-sm); color:var(--soft); line-height:1.45; }
.patcard .v2card-title { font-size:17px; font-weight:520; line-height:1.35; }
.patcard .twobar, .patsheet .twobar { margin-top:14px; flex-direction:column; align-items:stretch; gap:10px; }
.patcard .twobar-diff, .patsheet .twobar-diff { flex-direction:row; align-items:baseline; gap:8px; min-width:0; }
.patcard .twobar-diff span, .patsheet .twobar-diff span { margin:0; font-size:var(--fs-sm); }
.patcard.st-notenough .v2card-title { color:var(--soft); }
.patbig { margin:12px 0 0; display:flex; align-items:baseline; gap:8px; color:var(--soft); font-size:var(--fs-sm); }
.patbig b { font-family:var(--ff-display); font-size:28px; font-weight:600; color:var(--ink); }
.patfoot { display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:12px; padding-top:10px; border-top:var(--rule); }
.patrecent { margin:0; font-size:var(--fs-xs); color:var(--soft); }
.patview { min-height:44px; flex-shrink:0; font-weight:700; }
.viewall { margin-top:2px; }
/* Pro "What's affecting me" (docs/plans/pro-insights.md): each item its own gentle shade (never monotone), alternating
   the patterns and mind tints; the per-cycle marks use the data-viz soft ramp, never a UI palette colour. */
.affcard { margin:0 0 var(--stack); }
.affline { margin:4px 0 12px; }
.affsee, .affall { min-height:44px; }
.afflead { margin:10px 0 12px; font-size:var(--fs-sm); color:var(--ink); line-height:1.45; }
.afflist { list-style:none; margin:0 0 12px; padding:0; display:grid; gap:10px; }
.affitem { padding:12px 14px; border-radius:var(--r-inner); background:color-mix(in srgb, var(--tint-patterns) 55%, var(--card)); border:1px solid color-mix(in srgb, var(--ink) 8%, transparent); }
.affitem:nth-child(even) { background:color-mix(in srgb, var(--tint-mind) 55%, var(--card)); }
.affitem .afftopic { margin:0 0 4px; }
.affsent { margin:0; font:520 16px/1.4 var(--ff-body); color:var(--ink); }
.afflines { margin:8px 0 0; padding-left:18px; font-size:var(--fs-sm); line-height:1.5; color:var(--ink); } .afflines li + li { margin-top:4px; }
.affitem .advice { margin-top:10px; }
.affdots { list-style:none; display:flex; flex-wrap:wrap; gap:6px 10px; margin:10px 0 0; padding:0; }
.affdots li { display:flex; flex-direction:column; align-items:center; gap:3px; font-size:var(--fs-xs); color:var(--soft); }
.affdots i { width:14px; height:14px; border-radius:50%; box-shadow:inset 0 0 0 2px var(--soft-2); background:var(--card); }
.affdots li.on i { background:var(--soft-4); box-shadow:none; }
.affhow { margin:0 0 8px; padding-left:18px; font-size:var(--fs-sm); line-height:1.5; } .affhow li + li { margin-top:6px; }
.daycard .pchart, .daycard .pchart-soon { margin:10px 0 0; border:none; box-shadow:none; padding:0; background:none; }
.pusual { fill:color-mix(in srgb, var(--soft-1) 22%, transparent); }
.patsheet .patq { margin:2px 0 8px; font:560 18px/1.35 var(--ff-display); color:var(--ink); font-style:var(--disp-style); }
.patsheet-chip { margin-bottom:6px; }
.patsheet .patsent { margin:0 0 12px; font-size:var(--fs-md); line-height:1.5; }
.patlines { margin:14px 0 12px; padding-left:18px; font-size:var(--fs-sm); line-height:1.5; } .patlines li + li { margin-top:6px; }
.patsheet .advice { margin:0 0 10px; }
.patacts2 { margin-top:10px; }
.sharelist { list-style:none; margin:6px 0 0; padding:0; display:flex; flex-direction:column; gap:10px; }
.sharerow { width:100%; display:flex; align-items:center; gap:14px; text-align:left; min-height:64px; padding:12px 14px; border-radius:var(--r-inner); border:1px solid var(--edge); background:var(--card); color:var(--ink); cursor:pointer; font:inherit; }
.sharerow > svg { flex-shrink:0; color:var(--primary-text); }
.sharerow b { display:block; font-size:var(--fs-md); } .sharerow span span { display:block; font-size:var(--fs-sm); color:var(--soft); margin-top:2px; }
.wrclosed { display:flex; align-items:center; gap:12px; background:linear-gradient(135deg, var(--tint-patterns), var(--card) 70%); }
.wrclosed-txt { flex:1; min-width:0; } .wrclosed-txt .hint { margin:2px 0 0; }
.wropen { width:auto; margin:0; padding:0 16px; min-height:44px; border-radius:var(--r-pbtn); flex-shrink:0; }
.wrlead { margin:10px 0 8px; font-size:var(--fs-md); }
.wrcounts { list-style:none; display:flex; flex-wrap:wrap; gap:8px; margin:0; padding:0; }
.wrcounts li { padding:6px 12px; border-radius:var(--r-chip); background:var(--tint-patterns); font:700 13px var(--ff-body); color:var(--ink); }
.wrh { margin:18px 0 6px; font:560 17px/1.3 var(--ff-display); color:var(--ink); font-style:var(--disp-style); }
.wrnotes { margin:0; padding-left:18px; font-size:var(--fs-md); line-height:1.5; }
.wrlast p { margin:0 0 6px; font-size:var(--fs-sm); line-height:1.5; }
.wrexp { margin-top:18px; padding:14px; border-radius:var(--r-inner); background:linear-gradient(160deg, var(--tint-body), color-mix(in srgb, var(--tint-mind) 60%, var(--card))); }
.wrexp:focus { outline:none; } .wrexp:focus-visible { outline:2px solid var(--primary); outline-offset:2px; }
.wrexp-t { margin:2px 0 4px; font:600 19px/1.3 var(--ff-display); color:var(--ink); font-style:var(--disp-style); }
.wrexp > p { margin:0 0 8px; font-size:var(--fs-md); line-height:1.5; }
.wracts { display:flex; gap:8px; margin-top:10px; }
.wracts .cta, .wracts .ghostbtn { flex:1; margin:0; min-height:48px; }
.wrpract { margin:8px 0 0; }
.wrcustom { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:12px; padding-top:10px; border-top:1px solid color-mix(in srgb, var(--ink) 10%, transparent); font-size:var(--fs-sm); color:var(--soft); }
.wrcustom .linkbtn { min-height:44px; }
.stepalt { margin:6px 0 0; } .stepalt .linkbtn { min-height:44px; }
@media (max-width:359px) { .patact { padding:0 12px; } .wracts { flex-direction:column; } .patfoot { flex-wrap:wrap; } }
/* ---- calm R7: You (switches, module rows, the page's cards) ---- */
.swt { display:inline-flex; align-items:center; gap:8px; flex-shrink:0; min-width:44px; min-height:44px; padding:0; border:none; background:none; cursor:pointer; color:var(--soft); font:700 12px var(--ff-body); }
.swt-word { min-width:22px; text-align:right; line-height:1; } .swt.on .swt-word { color:var(--primary-text); }
.swt-track { position:relative; display:block; width:52px; height:32px; border-radius:var(--r-pill); background:var(--line); box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--ink) 8%, transparent); transition:background-color var(--t-fast) var(--ease-std); }
.swt-knob { position:absolute; top:3px; left:3px; width:26px; height:26px; border-radius:50%; background:var(--knob); box-shadow:0 0 0 1px var(--knob-edge); transition:left var(--t-fast) var(--ease-std), transform var(--t-fast) var(--ease-std); }
.swt.on .swt-track { background:var(--primary); } .swt.on .swt-knob { left:23px; }
.swt:active .swt-knob { transform:scale(.94); }
.modlist { list-style:none; margin:0; padding:0; }
.modrow { padding:12px 0; border-top:var(--rule); }
.modrow:first-child { border-top:none; padding-top:2px; }
.modrow-main { display:flex; align-items:center; gap:12px; }
.modinfo { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; } .modinfo b { font-size:15px; line-height:1.3; } .modinfo span { font-size:var(--fs-sm); color:var(--soft); line-height:1.4; }
.youpage .modadds { margin:8px 0 0 52px; font-size:var(--fs-sm); line-height:1.5; color:var(--ink); }
.modadds-lab { display:block; margin-bottom:2px; font:700 var(--fs-xs) var(--ff-body); letter-spacing:.08em; text-transform:uppercase; color:var(--primary-text); }
.youpage .modnote { margin:6px 0 0 52px; }
.modrow .plaincard, .modrow .morewrap { margin-left:0; margin-top:10px; }
.youpage .rfoot { font-size:12.5px; }
.youstage { overflow:hidden; }
.youart { position:absolute; right:-6px; top:-4px; width:190px; height:142px; z-index:0; pointer-events:none; }
.youart-blob { fill:color-mix(in srgb, var(--primary) 12%, transparent); }
.youart-ring { fill:none; stroke:color-mix(in srgb, var(--accent) 38%, transparent); stroke-width:1.5; stroke-dasharray:2 5; stroke-linecap:round; } .youart-ring.r2 { stroke:color-mix(in srgb, var(--primary) 34%, transparent); stroke-dasharray:none; }
.youart-arc { fill:none; stroke:var(--primary); stroke-width:3.5; stroke-linecap:round; opacity:.55; }
.youart-dot { fill:var(--accent); opacity:.8; }
/* 2026-11-25 (critique-fixes Task 6): one illustration per life stage (components/StageArt.jsx, tokens only, decorative);
   faces on the quick check-in's answers; a tick on a picked answer or mood, so the choice never rests on colour. */
.stageart { display:block; }
.youstage .stageart.youart { width:124px; height:81px; right:10px; top:auto; bottom:12px; opacity:.9; }
.youstage2 .stageart-hero { width:100%; max-width:240px; height:auto; aspect-ratio:196 / 128; margin:2px auto 8px; }
.stagecard.hasart { padding-right:96px; }
.stagecard .stageart.small { position:absolute; right:30px; top:50%; width:58px; height:38px; transform:translateY(-50%); }
.seg .mc.qface { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; padding:6px 2px 7px; }
.seg .mc.qface .moodface { flex:none; color:currentColor; }
.seg .mc.qface .moodface-bg { fill:transparent; }
.qface-lab { display:inline-flex; align-items:center; justify-content:center; gap:2px; text-align:center; }
.qface-tick, .moodtick { flex:none; }
.moodlab { display:inline-flex; align-items:center; gap:2px; }
.youfact { display:flex; align-items:center; gap:6px; margin:6px 0 0; font-size:var(--fs-sm); color:var(--soft); } .youfact svg { color:var(--accent-text); }
.youreminders { margin-top:14px; padding-top:12px; border-top:var(--rule); }
.youstage > .v2card-head, .youstage > p, .youstage > button { position:relative; z-index:1; } .youstage > .hint { max-width:78%; }
.youprivacy { border-color:color-mix(in srgb, var(--primary) 20%, var(--edge)); }
.youprivacy .youlead { margin:0 0 12px; }
.youplan p { margin:0 0 8px; }
.youplan .youfree { color:var(--soft); }
.youplan .youprobtn { margin-top:4px; }
.youset .setgroup, .youinstall .setgroup { border-top:none; padding:0; }
.youset .cadgrid { margin-bottom:0; }
.youai .consentopt { margin-bottom:8px; }
.youlegals { display:flex; flex-wrap:wrap; gap:4px 18px; margin:0 0 4px; }
.youpage .youlegal.linkbtn { display:inline-flex; align-items:center; gap:6px; min-height:44px; padding:0; }
.youbuild { text-align:center; margin-top:14px; }
.youaccount p { margin:0 0 6px; }
.youlegal-card p { margin:0 0 8px; }
.youpage .carepart { margin-top:6px; } .youpage .sbtn { min-height:44px; }
/* ---- calm R8: Pro, Cyra's write-up and chat, "What Cyra will send" ---- */
.youplanacts { display:flex; flex-wrap:wrap; align-items:center; gap:6px 16px; margin-top:4px; }
.youplanacts .youprobtn { margin:0; }
.yourestore.linkbtn { min-height:44px; padding:0; }
.youaipro { margin-top:16px; padding:14px; border-radius:var(--r-inner); background:linear-gradient(160deg, var(--tint-mind), color-mix(in srgb, var(--tint-patterns) 55%, var(--card))); }
.youaipro-lab { display:flex; align-items:center; gap:8px; margin:0 0 6px; }
.youaipro .modadds { margin:8px 0 0; font-size:var(--fs-sm); line-height:1.5; color:var(--ink); }
.youaipro .modrow { border-top-color:color-mix(in srgb, var(--ink) 10%, transparent); }
.youaipro .consentopt { margin:10px 0 4px; }
.youaipro.locked .ghostbtn { margin-top:6px; }
.aicard { position:relative; overflow:hidden; }
.aicard > *:not(.aiart) { position:relative; z-index:1; }
.aiart { position:absolute; right:-18px; bottom:-14px; width:150px; height:100px; z-index:0; pointer-events:none; opacity:.8; }
.aiart-blob { fill:color-mix(in srgb, var(--primary) 11%, transparent); }
.aiart-spark { fill:var(--accent); opacity:.55; }
/* Home's Ask Solia card and the write-up on Home (2026-11-19, components/ai/AiParts.jsx). */
.asksolia .v2card-action { align-self:flex-start; margin:-8px -8px 0 0; }
.asksolia .section-lab { display:block; margin:2px 0 6px; }
.asksolia-acts { display:flex; flex-wrap:wrap; gap:8px; margin:8px 0 0; }
.asksolia-acts > button { flex:1 1 140px; margin:0; min-height:44px; }
.asksolia-off { margin:10px 0 0; }
.asksolia-off .linkbtn { min-height:44px; text-align:left; }
.asksolia > .ghostbtn { margin-top:10px; }
.homewriteup-open { min-height:44px; gap:6px; margin-top:4px; }
.aiout { margin:2px 0 10px; } .aiout:focus { outline:none; } .aiout:focus-visible { outline:2px solid var(--primary); outline-offset:3px; border-radius:6px; }
.aitext { margin:0 0 10px; font-size:var(--fs-md); line-height:1.6; color:var(--ink); }
.aichips { margin:8px 0 4px; }
.aisent { display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:var(--r-chip); background:color-mix(in srgb, var(--primary) 10%, var(--card)); color:var(--primary-text); font:700 var(--fs-xs)/1.4 var(--ff-body); }
.ainote { margin:8px 0; padding:10px 12px; border-radius:var(--r-inner); background:color-mix(in srgb, var(--tint-patterns) 70%, var(--card)); font-size:var(--fs-sm); line-height:1.5; color:var(--ink); }
.aigo { margin-top:6px; }
.ailist { list-style:none; margin:10px 0 12px; padding:0; display:flex; flex-direction:column; gap:10px; max-height:420px; overflow-y:auto; }
.aiempty { font-size:var(--fs-sm); color:var(--soft); padding:6px 0; }
.aimsg { max-width:88%; padding:10px 13px; border-radius:16px; font-size:var(--fs-md); line-height:1.5; animation:cy-ai-in var(--t-base) var(--ease-std); }
.aimsg p { margin:0 0 6px; } .aimsg p:last-of-type { margin-bottom:0; }
.aimsg.me { align-self:flex-end; background:color-mix(in srgb, var(--primary) 13%, var(--card)); border-bottom-right-radius:6px; color:var(--ink); }
.aimsg.cyra { align-self:flex-start; background:var(--tint-mind); border-bottom-left-radius:6px; color:var(--ink); }
.aimsg.urgent { background:var(--bad-bg); color:var(--ink); box-shadow:inset 3px 0 0 var(--bad); }
.aimsg .aisent { margin-top:6px; }
.aiask { font-size:var(--fs-sm); color:var(--soft); }
.aiwait { color:var(--soft); }
.aiq { width:100%; resize:none; font-family:inherit; margin-bottom:8px; }
.aiclear.linkbtn { min-height:44px; padding:0 4px; }
@keyframes cy-ai-in { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:none; } }
@media (prefers-reduced-motion: reduce) { .aimsg { animation:none; } }
.aisend-lead { display:flex; gap:8px; align-items:flex-start; margin:0 0 12px; font-size:var(--fs-sm); line-height:1.5; color:var(--ink); }
.aisend-lead svg { flex-shrink:0; margin-top:2px; color:var(--primary-text); }
.aisend-sec { margin:0 0 12px; }
.aisend-sec .section-lab { margin:0 0 6px; }
.aisend-plain { margin:0; display:flex; flex-direction:column; gap:6px; }
.aisend-row { display:grid; grid-template-columns:minmax(96px, 38%) 1fr; gap:8px; padding:6px 0; border-top:var(--rule); font-size:var(--fs-sm); line-height:1.45; }
.aisend-row:first-child { border-top:none; }
.aisend-row dt { color:var(--soft); font-weight:700; } .aisend-row dd { margin:0; color:var(--ink); overflow-wrap:anywhere; }
.aisend-q dd { font-weight:700; }
.aisend-json { margin:0; max-height:38vh; overflow:auto; padding:12px; border-radius:var(--r-inner); background:color-mix(in srgb, var(--ink) 5%, var(--card)); border:1px solid var(--edge); font:12px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color:var(--ink); white-space:pre-wrap; overflow-wrap:anywhere; }
.aisend-json:focus-visible { outline:2px solid var(--primary); outline-offset:2px; }
.aisend-acts { display:flex; gap:8px; position:sticky; bottom:0; padding-top:8px; background:var(--card); }
.aisend-acts .cta, .aisend-acts .ghostbtn { flex:1; margin:0; min-height:48px; }
.proplanned-lab { margin:14px 0 4px; }
.proplanned { margin:0 0 12px; padding-left:18px; font-size:var(--fs-sm); line-height:1.6; color:var(--soft); }
/* Plans (2026-11-15, Task 2, components/PlanTiles.jsx): Yearly and Monthly side by side, stacked under 360px; Home's small Pro note. */
.plantiles { list-style:none; display:grid; grid-template-columns:1fr 1fr; gap:10px; margin:0 0 12px; padding:0; }
@media (max-width:359px) { .plantiles { grid-template-columns:1fr; } }
.plantile { display:flex; flex-direction:column; align-items:flex-start; gap:4px; min-height:44px; text-align:left; padding:14px 12px; border:1px solid var(--line); border-radius:var(--r-inner); background:var(--card); color:var(--ink); font:inherit; }
.plantile.best { border-color:color-mix(in srgb, var(--primary) 55%, var(--line)); background:linear-gradient(160deg, var(--tint-patterns), var(--card) 75%); }
button.plantile { cursor:pointer; }
button.plantile.on { border-color:var(--primary); box-shadow:inset 0 0 0 1px var(--primary); }
.plantile-top { display:flex; flex-wrap:wrap; align-items:center; gap:4px 8px; }
.plantile-title { font:600 15px var(--ff-body); }
.plantile-best { font:700 var(--fs-xs) var(--ff-body); padding:2px 8px; border-radius:var(--r-pill); background:var(--card); color:var(--ink); box-shadow:inset 0 0 0 1px var(--edge); }
.plantile-price { font:600 var(--fs-md) var(--ff-body); color:var(--ink); }
.plantile-note { font-size:var(--fs-sm); color:var(--soft); }
.plantile-trial { display:inline-flex; align-items:center; gap:4px; margin-top:2px; padding:3px 9px; border-radius:var(--r-pill); background:var(--tint-mind); color:var(--primary-text); font:700 var(--fs-sm) var(--ff-body); }
.proplanstop { margin:0 0 14px; }
.proplanstop .prorestore { display:inline-flex; align-items:center; min-height:44px; margin-top:6px; }
.youplantiles { margin:10px 0 6px; }
/* Promotions (2026-11-15, portal subscriptions Task 3, components/PromoBanner.jsx): one calm banner tied to a store offer, on You → Plan and the Pro sheet only. */
.promobanner { position:relative; margin:0 0 12px; padding:12px 14px; border-radius:var(--r-inner); background:var(--card); box-shadow:inset 0 0 0 1px var(--edge); border-left:4px solid var(--primary); }
.promobanner-lab { margin:0 0 2px !important; font:700 var(--fs-xs) var(--ff-body); letter-spacing:.04em; text-transform:uppercase; color:var(--soft); }
.promobanner-title { margin:0 0 4px !important; font:600 var(--fs-md) var(--ff-body); color:var(--ink); }
.promobanner-body { margin:0 0 6px !important; font-size:var(--fs-sm); line-height:1.5; color:var(--ink); }
.promobanner-prices { list-style:none; margin:0 0 6px; padding:0; font:600 var(--fs-sm) var(--ff-body); color:var(--ink); }
.promobanner .rfoot { margin:0 !important; }
.promobanner-x { min-height:44px; font-size:var(--fs-sm); }
.procode { margin:14px 0 4px; }
.procode-row { display:flex; flex-wrap:wrap; gap:8px; align-items:flex-end; }
.procode-row label { display:flex; flex-direction:column; gap:4px; font:600 var(--fs-sm) var(--ff-body); color:var(--ink); flex:1 1 180px; }
.procode-row input { min-height:44px; padding:0 12px; border:1px solid var(--line); border-radius:var(--r-inner); background:var(--card); color:var(--ink); font:inherit; text-transform:uppercase; }
.procode .linkbtn { min-height:44px; font-size:var(--fs-sm); }
.prountil { margin:0 0 10px; font:600 var(--fs-md) var(--ff-body); color:var(--ink); }
.getinapp { margin:4px 0 0; padding:12px 14px; border-radius:var(--r-inner); background:color-mix(in srgb, var(--tint-you) 70%, var(--card)); box-shadow:inset 0 0 0 1px var(--edge); }
.getinapp-h { margin:0 0 6px !important; font-size:var(--fs-md); color:var(--ink); }
.getinapp-btns { display:flex; flex-wrap:wrap; gap:8px; margin:0 0 6px; }
.getinapp .storebtn { display:inline-flex; align-items:center; gap:8px; min-height:44px; }
.getinapp-soon { margin:0 0 4px !important; font-size:var(--fs-sm); color:var(--soft); }
.getinapp .rfoot { margin:0 !important; }
.prochip-hide { display:inline-flex; align-items:center; justify-content:center; width:44px; height:44px; border:0; background:none; color:var(--soft); cursor:pointer; border-radius:50%; }
/* ---------- calm R9: the optional account (You → Plan & account, its sheets, the splash sign-in) ---------- */
.acctcard { position:relative; overflow:hidden; }
.acctart { position:absolute; right:-6px; top:8px; width:120px; height:60px; pointer-events:none; }
.acctart-blob { fill:var(--primary); opacity:.10; }
.acctart-arc { fill:none; stroke:var(--accent); stroke-width:3; stroke-linecap:round; opacity:.55; stroke-dasharray:90; stroke-dashoffset:90; animation:cy-acct-arc .9s var(--ease-std) .1s forwards; }
.acctart-dot { fill:var(--primary); opacity:.7; }
@keyframes cy-acct-arc { to { stroke-dashoffset:0; } }
.acctwho { margin:0 0 4px; position:relative; overflow-wrap:anywhere; }
.acctstatus { display:inline-flex; align-items:center; gap:6px; margin:0 0 8px !important; padding:4px 10px; border-radius:var(--r-chip); background:var(--tint-you); font-size:var(--fs-sm); color:var(--ink); }
.acctstatus::before { content:""; width:8px; height:8px; border-radius:50%; background:var(--good); }
.acctstatus.busy::before { background:var(--primary); animation:cy-fade 1.2s ease-in-out infinite alternate; }
.acctstatus.failed::before, .acctstatus.offline::before, .acctstatus.gone::before { background:var(--soft); }
.acctacts { display:flex; flex-wrap:wrap; align-items:center; gap:6px 16px; margin:6px 0 4px; }
.acctacts .ghostbtn, .acctacts .cta { margin:0; width:auto; flex:1 1 auto; min-width:150px; }
.acctacts .linkbtn, .linkbtn.acctdel { min-height:44px; padding:0; }
.linkbtn.danger { color:var(--bad); }
.acctpro { margin:0 !important; flex-basis:100%; }
.acctdelcard { margin:6px 0 8px; }
.cta.danger { background:var(--bad); color:var(--on-bad); }
.acctchoice { margin:8px 0; padding:14px; border-radius:var(--r-inner); border:1px solid var(--edge); background:linear-gradient(160deg, var(--tint-patterns), var(--card) 70%); animation:cy-fade .3s var(--ease-std); }
.acctchoice-h { display:flex; align-items:center; gap:8px; margin:0 0 4px !important; font:600 17px var(--ff-display); color:var(--ink); font-style:var(--disp-style); }
.acctchoice-h svg { color:var(--primary-text); }
.acctchoice-opts { display:grid; gap:8px; margin-top:10px; }
.acctopt { display:flex; flex-direction:column; align-items:flex-start; gap:2px; width:100%; min-height:56px; text-align:left; padding:11px 14px; border-radius:var(--r-inner); border:1px solid var(--line); background:var(--card); color:var(--ink); font:400 var(--fs-sm) var(--ff-body); cursor:pointer; }
.acctopt b { font-size:var(--fs-md); }
.acctopt span { color:var(--soft); }
.acctopt:active { transform:scale(.98); }
.acctcancel { margin-top:6px; min-height:44px; }
.acctform { display:flex; flex-direction:column; gap:2px; }
.acctlead { margin:0 0 10px; }
.acctholds { margin:0 0 10px; padding:12px 14px; border-radius:var(--r-inner); background:var(--tint-mind); }
.acctholds .section-lab { margin:0 0 4px; }
.acctholds .rlist { margin:0; font-size:var(--fs-sm); line-height:1.55; }
.acctlost { display:flex; gap:8px; align-items:flex-start; margin:0 0 10px; padding:11px 13px; border-radius:var(--r-inner); border:1px solid var(--err-edge); background:var(--bad-bg); color:var(--ink); font-size:var(--fs-sm); line-height:1.5; }
.acctlost svg { flex:none; margin-top:2px; color:var(--bad); }
.acctform .consentopt { margin:8px 0 4px; }
.acctform .cta { margin-top:10px; }
.splashacct { margin-top:2px; }
/* ---- calm R10: You compaction, toasts above open sheets, logical properties where touched ---- */
.privfacts { list-style:none; margin:0 0 12px; padding:0; display:grid; gap:8px; }
.privfacts li { display:flex; align-items:flex-start; gap:10px; padding:10px 12px; border-radius:var(--r-inner); background:color-mix(in srgb, var(--tint-mind) 70%, var(--card)); font-size:var(--fs-sm); line-height:1.45; color:var(--ink); }
.privfacts li svg { flex:none; margin-top:1px; color:var(--primary-text); }
.privfacts .privstat span[aria-hidden] { margin-inline:6px; color:var(--soft); }
.modaddslist { list-style:none; margin:0 0 8px; padding:0; display:grid; gap:8px; font-size:var(--fs-sm); line-height:1.5; } .modaddslist b { display:block; }
.youpage .modaddslist .modadds { margin:0; }
.youprivacy .mcrow { margin-bottom:4px; }
.modmore { margin-inline-start:52px; } .modmore .morewrap { margin-top:4px; } .modmore .modadds { margin:0 !important; }
.youpage .modnote { margin:0; display:block; margin-top:6px; color:var(--soft); }
.yousum { margin:0 0 4px; }
.youpage .youreminders { margin-top:10px; padding-top:0; border-top:none; }
.youpage .v2card > .morewrap { margin-top:6px; }
.youpage .carepart .morewrap { margin-top:4px; }
.youpage .carepart .bodypanel .shelfc { margin-top:10px; }
.cy.cy.cy:has(.v2sheet-wrap) .toast { bottom:auto; top:calc(12px + var(--sa-t)); transform:translate(-50%, -8px); }
.cy.cy.cy:has(.v2sheet-wrap) .toast.show { transform:translate(-50%, 0); }
.num.numword { font-size:30px; letter-spacing:-.01em; }
.youpage .carepart { position:relative; background:linear-gradient(180deg, var(--tint-you) 0, var(--card) 92px) var(--card); border:1px solid var(--edge); border-radius:var(--r-card); box-shadow:var(--sh-card); padding:16px; margin:0 0 var(--stack); }
.youpage .carepart > h2.disp { font-size:18px; margin:0 0 6px; }
.cy[data-scheme=dark] .bodyblob, .cy[data-scheme=dark] .mindblob, .cy[data-scheme=dark] .journey .mindblob, .cy[data-scheme=dark] .patblob { fill:color-mix(in srgb, var(--primary) 9%, transparent); }
.journey .askpart { background:linear-gradient(180deg, var(--tint-mind) 0, var(--card) 92px) var(--card); border:1px solid var(--edge); border-radius:var(--r-card); box-shadow:var(--sh-card); padding:16px; margin-top:0; }
.cyclespage > .eyebrow { margin:4px 0 2px; }
/* ---- Mono style (Solia, 2026-11-01): a quieter single-colour skin of the same layout. The token layer is
   lib/constants.js MONO (neutral warm-grey paper and cards, one soft ink, one slate accent for every stage, domain tints
   resolved to one grey, no wash, no shadows); the few rules below make surfaces flat with hairlines, and icon badges
   and chips outlined instead of filled. Data-viz colours (--fam-*, --ramp-*, --soft-*) are untouched. The dark rule
   stays off paper so the print fallback above keeps its black-on-white. ---- */
${softPreview}
${skinRules()}
.cy[data-style="mono"] .v2card[data-tint] { background:var(--card); }
.cy[data-style="mono"] .v2card-head:not(:only-child) { padding-bottom:10px; border-bottom:var(--rule); }
.cy[data-style="mono"] .ibadge, .cy[data-style="mono"] .ibadge[data-tint], .cy[data-style="mono"] .v2card[data-tint] .ibadge, .cy[data-style="mono"] .qtile-ico { background:transparent; color:var(--primary-text); box-shadow:inset 0 0 0 1.5px var(--line); }
.cy[data-style="mono"] .vchip { background:transparent; box-shadow:inset 0 0 0 1px currentColor; }
.cy[data-style="mono"] .vchip.v-notenough { box-shadow:inset 0 0 0 1px var(--line); }
.cy[data-style="mono"] .ppill.later { opacity:1; }
.cy[data-style="mono"] .blob, .cy[data-style="mono"] .ringblob, .cy[data-style="mono"] .emptyblob { opacity:.2; }
/* ---- Styles: Bloom, Clear and Journal (2026-11-02). Their tokens are the generated rules above (lib/constants.js
   STYLE_SHAPE / STYLE_SKINS); the few rules below are what a token cannot say: surfaces, badge fill, chip shape. No
   screen has style code, and data-viz colours (--fam-*, --ramp-*, --soft-*) are never touched. ---- */
/* Atkinson Hyperlegible for Clear, served from the app itself (public/fonts, SIL OFL 1.1). The browser fetches a face
   only when text on screen uses it, so it is requested only while Clear is showing; nothing comes from another server. */
${["400", "700"].map((w) => `@font-face { font-family:'Atkinson Hyperlegible'; font-style:normal; font-weight:${w}; font-display:swap; src:url(${FONT_BASE}fonts/atkinson-hyperlegible-latin-${w}-normal.woff2) format('woff2'); unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD; }
@font-face { font-family:'Atkinson Hyperlegible'; font-style:normal; font-weight:${w}; font-display:swap; src:url(${FONT_BASE}fonts/atkinson-hyperlegible-latin-ext-${w}-normal.woff2) format('woff2'); unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF; }`).join("\n")}
@keyframes cy-bloom-in { from { opacity:0; transform:translateY(10px) scale(.985); } }
@keyframes cy-page-turn { from { opacity:0; transform:translateX(18px); } }
/* Bloom: tinted cards with a soft inner glow, a warm corner wash, filled icon badges, roomy pill controls. */
.cy[data-style="bloom"] :is(.v2card, .plaincard, .card) { background:radial-gradient(120% 90% at 0% 0%, color-mix(in srgb, var(--primary) 9%, var(--card)) 0, var(--card) 62%) var(--card); }
.cy[data-style="bloom"] .v2card[data-tint] { background:linear-gradient(165deg, var(--tintc) 0, color-mix(in srgb, var(--tintc) 45%, var(--card)) 110px, var(--card) 220px) var(--card); }
.cy[data-style="bloom"] :is(.ibadge, .ibadge[data-tint], .v2card[data-tint] .ibadge, .qtile-ico, .tileopt-ico) { background:var(--primary); color:var(--on-primary); box-shadow:0 6px 14px -8px var(--primary); }
.cy[data-style="bloom"] .qtile { background:linear-gradient(180deg, color-mix(in srgb, var(--primary) 7%, var(--card)) 0, var(--card) 100%) var(--card); gap:8px; }
.cy[data-style="bloom"] .vchip { padding:5px 12px; }
.cy[data-style="bloom"] .section-lab::before { width:8px; height:8px; vertical-align:2px; }
.cy[data-style="bloom"] :is(.disp, .greet) { letter-spacing:-.012em; }
.cy[data-style="bloom"] .navtab.on { background:var(--primary); color:var(--on-primary); }
/* Clear: flat white surfaces with hairlines, structured card heads, squared badges, quiet decoration. */
.cy[data-style="clear"] .v2card[data-tint] { background:var(--card); }
.cy[data-style="clear"] .v2card-head:not(:only-child) { padding-bottom:10px; border-bottom:var(--rule); }
.cy[data-style="clear"] .ibadge[data-tint], .cy[data-style="clear"] .v2card[data-tint] .ibadge { background:var(--tintc); }
.cy[data-style="clear"] .section-lab::before { display:none; }
.cy[data-style="clear"] .section-lab { padding-bottom:6px; border-bottom:var(--rule); }
.cy[data-style="clear"] :is(.blob, .ringblob, .emptyblob) { opacity:.12; }
.cy[data-style="clear"] :is(.disp, .greet) { font-weight:700; letter-spacing:-.01em; }
.cy[data-style="clear"] :is(.v2card-title, .v2sheet-title) { font-weight:700; }
.cy[data-style="clear"] .navtab.on { box-shadow:inset 0 -3px 0 var(--primary); }
/* Journal: ruled paper, paper-stack cards, outlined ink badges, stamp chips and dashed dividers. */
.cy[data-style="journal"] .v2card[data-tint] { background:linear-gradient(180deg, var(--tintc) 0, var(--tintc) 6px, var(--card) 6px) var(--card); }
/* Aura, Sky, Blush, Mint, Sunset (2026-11-19): what their tokens can't say. The pastel gradient runs the whole screen, not just the
   top 340px (it repeats seamlessly down a long page and scrolls with it); cards are frosted white over it; tinted cards hold a fuller slanted fade of their colour; quick-log and
   badge icons sit on colourful gradient circles (--ico-*, decorative: each has its text label beside it). */
.cy:is([data-style="aura"], [data-style="sky"], [data-style="blush"], [data-style="mint"], [data-style="sunset"]) { background:linear-gradient(100deg, transparent 0, color-mix(in srgb, var(--card) 45%, transparent) 55%, transparent 100%), repeating-linear-gradient(168deg, var(--wash-a) 0, var(--wash-b) 320px, var(--wash-c) 640px, var(--wash-a) 960px), var(--card); }
.cy:is([data-style="aura"], [data-style="sky"], [data-style="blush"], [data-style="mint"], [data-style="sunset"]) :is(.v2card, .plaincard, .qtile) { background:color-mix(in srgb, var(--card) 66%, transparent); border:1px solid color-mix(in srgb, var(--card) 80%, transparent); -webkit-backdrop-filter:blur(16px) saturate(140%); backdrop-filter:blur(16px) saturate(140%); }
.cy:is([data-style="aura"], [data-style="sky"], [data-style="blush"], [data-style="mint"], [data-style="sunset"]) .v2card[data-tint] { background:linear-gradient(150deg, color-mix(in srgb, var(--tintc) 92%, transparent) 0, color-mix(in srgb, var(--tintc) 55%, transparent) 55%, color-mix(in srgb, var(--card) 60%, transparent) 100%); border:1px solid color-mix(in srgb, var(--card) 75%, transparent); box-shadow:var(--sh-card); }
.cy:is([data-style="aura"], [data-style="sky"], [data-style="blush"], [data-style="mint"], [data-style="sunset"]) .railcard[data-tint] { background:linear-gradient(135deg, var(--tintc) 0, color-mix(in srgb, var(--tintc) 70%, transparent) 100%); }
.cy:is([data-style="aura"], [data-style="sky"], [data-style="blush"], [data-style="mint"], [data-style="sunset"]) :is(.qtile-ico, .v2card .ibadge) { color:var(--ico-ink); box-shadow:var(--sh-ico); background:var(--ico-0); }
.cy:is([data-style="aura"], [data-style="sky"], [data-style="blush"], [data-style="mint"], [data-style="sunset"]) :is(.qtile:nth-child(4n+1) .qtile-ico, .v2card[data-tint="body"] .ibadge) { background:var(--ico-1); }
.cy:is([data-style="aura"], [data-style="sky"], [data-style="blush"], [data-style="mint"], [data-style="sunset"]) :is(.qtile:nth-child(4n+2) .qtile-ico, .v2card[data-tint="mind"] .ibadge) { background:var(--ico-2); }
.cy:is([data-style="aura"], [data-style="sky"], [data-style="blush"], [data-style="mint"], [data-style="sunset"]) :is(.qtile:nth-child(4n+3) .qtile-ico, .v2card[data-tint="patterns"] .ibadge) { background:var(--ico-3); }
.cy:is([data-style="aura"], [data-style="sky"], [data-style="blush"], [data-style="mint"], [data-style="sunset"]) .qtile:nth-child(4n+4) .qtile-ico { background:var(--ico-4); }
@media (prefers-reduced-transparency: reduce) { .cy:is([data-style="aura"], [data-style="sky"], [data-style="blush"], [data-style="mint"], [data-style="sunset"]) :is(.v2card, .plaincard, .qtile) { background:var(--card); -webkit-backdrop-filter:none; backdrop-filter:none; } }
.cy[data-style="journal"] :is(.ibadge, .ibadge[data-tint], .v2card[data-tint] .ibadge, .qtile-ico, .tileopt-ico) { background:var(--card); color:var(--primary-text); box-shadow:inset 0 0 0 1.5px var(--primary); }
.cy[data-style="journal"] :is(.vchip, .tchip, .uchip, .ppill) { text-transform:uppercase; letter-spacing:.09em; font-size:10.5px; box-shadow:inset 0 0 0 1px currentColor; padding:4px 8px; }
.cy[data-style="journal"] .section-lab::before { content:'\\2014'; width:auto; height:auto; background:none; color:var(--accent-text); margin-right:6px; vertical-align:0; font-style:normal; }
.cy[data-style="journal"] .v2card-head:not(:only-child) { padding-bottom:10px; border-bottom:var(--rule); }
.cy[data-style="journal"] .navtab.on { background:none; color:var(--primary-text); text-decoration:underline; text-decoration-style:wavy; text-underline-offset:4px; text-decoration-thickness:1px; }
.cy[data-style="journal"] .cta { letter-spacing:.02em; }
@media print { .cy[data-style] { --paper-tex:none; } }
/* ---- The Style picker (You → Appearance → Style): five radio cards, each a live mini preview in its own style. ---- */
.stylepick { display:grid; grid-template-columns:repeat(auto-fill, minmax(96px, 1fr)); gap:var(--gap); margin:0 0 4px; }
.stylecard { min-height:44px; display:flex; flex-direction:column; align-items:stretch; gap:6px; padding:6px 6px 8px; border:1px solid var(--line); border-radius:var(--r-inner); background:var(--card); color:var(--ink); font:600 var(--fs-sm) var(--ff-body); text-align:left; cursor:pointer; transition:border-color var(--t-fast), box-shadow var(--t-fast); }
.stylecard[aria-checked="true"] { border-color:var(--primary); box-shadow:inset 0 0 0 1.5px var(--primary); }
.stylecard-name { display:flex; align-items:center; justify-content:space-between; gap:4px; padding:0 2px; line-height:1.2; }
.stylecard-name svg { color:var(--primary-text); flex:none; }
.stylecard-note { padding:0 2px; font-size:var(--fs-xs); font-weight:500; color:var(--soft); line-height:1.25; }
.stylepv { display:block; position:relative; height:76px; overflow:hidden; border-radius:calc(var(--r-inner) - 3px); background:var(--paper-tex), linear-gradient(105deg, var(--wash-a), var(--wash-b) 52%, var(--wash-c)), var(--paper); color:var(--ink); padding:7px 8px; font-family:var(--ff-body); }
.stylepv-mark { display:block; font:560 15px/1.1 var(--ff-display); font-style:var(--disp-style); color:var(--ink); }
.stylepv-chip { position:absolute; left:8px; top:30px; font:700 9.5px/1 var(--ff-body); padding:4px 7px; border-radius:var(--r-chip); background:color-mix(in srgb, var(--primary) 16%, var(--card)); color:var(--primary-text); }
.stylepv-btn { position:absolute; left:8px; bottom:8px; font:var(--label-wght) 10px/1 var(--ff-label); padding:6px 10px; border-radius:var(--r-btn); background:var(--primary); color:var(--on-primary); }
.stylepv-card { position:absolute; right:-14px; top:26px; width:38px; height:72px; border-radius:var(--r-card); background:var(--card); border:1px solid var(--edge); box-shadow:var(--sh-card); }
.stylepv[data-style="journal"] .stylepv-chip { text-transform:uppercase; letter-spacing:.08em; box-shadow:inset 0 0 0 1px currentColor; }
.stylepv[data-style="mono"] .stylepv-chip { background:transparent; box-shadow:inset 0 0 0 1px currentColor; }
/* ---- Readability (Solia C, 2026-11-01): fewer words on screen, and the ones left easier on the eyes. Prose in cards,
   panels, sheets and onboarding is at least 16px, line-height 1.55, a comfortable measure (60ch) and spaced paragraphs;
   labels, legends, chips and the one small disclaimer line per screen (.rfoot, .srcline, .notadvice) stay small.
   .ministat is the big-number + label row (PCOS long cycles), .trow the compact "What I'm trying" row, .tchip its
   status chip. ---- */
.cy :is(.v2card, .card, .plaincard, .bodypanel, .emptynote, .pcallout, .meaning, .finding, .readcard, .askpart, .carepart, .v2sheet, .mindhead, .bodyhead, .calpage, .practicespage, .report, .regstep, .consentcard, .pots) :is(p.hint, p.plain, p:not([class]), li:not([class]), p.tlsent, p.nextwhy, p.nextshort, p.wrlead, p.stepbody, p.msnext, p.moodkey, p.yousum, p.prowhy, p.phint, p.calhint, p.bodyphase, p.fsub, p.lead) { font-size:16px; line-height:1.55; max-width:60ch; }
.cy :is(.v2card, .card, .plaincard, .bodypanel, .v2sheet) p + p:not(.rfoot):not(.srcline) { margin-top:.6em; }
.ministat { display:flex; align-items:baseline; gap:10px; margin:2px 0 6px; }
.ministat .bigcount { font:600 40px/1 var(--ff-num); color:var(--primary-text); }
.ministat .ministat-lab { font-size:16px; line-height:1.4; font-weight:600; }
.trow { display:flex; align-items:center; gap:10px; padding:10px 0; border-bottom:var(--rule); }
.trow:last-of-type { border-bottom:0; }
.trow .tinfo { flex:1; min-width:0; display:flex; flex-direction:column; gap:3px; }
.trow .tinfo b { font-size:16px; }
.trow .tmeta { font-size:var(--fs-md); color:var(--soft); }
.tchip { align-self:flex-start; display:inline-flex; font:700 12px var(--ff-body); line-height:1.2; border-radius:var(--r-chip); padding:4px 10px; color:var(--soft); background:color-mix(in srgb, var(--ink) 5%, var(--card)); box-shadow:inset 0 0 0 1px var(--edge); }
.tchip.t-result { color:var(--primary-text); background:color-mix(in srgb, var(--primary) 12%, var(--card)); box-shadow:none; }
.cy[data-style="mono"] .tchip { background:transparent; box-shadow:inset 0 0 0 1px var(--line); }
.tintro { font-size:16px; line-height:1.55; margin:8px 0 4px; }
.jprompt { font:600 18px/1.35 var(--ff-display); margin:8px 0 10px; font-style:var(--disp-style); }
/* "Questions for my visit" (the Report, under the visit report). UI tokens only. */
.qcard { background:var(--card); border:1px solid var(--line); border-radius:var(--r-card); padding:14px 16px; margin:0 0 var(--stack); }
.qtitle { font:600 var(--fs-lg)/1.2 var(--ff-display); font-style:var(--disp-style); color:var(--ink); margin:0 0 4px; }
.qlist { list-style:none; margin:10px 0 0; padding:0; }
.qlist li { display:flex; align-items:flex-start; gap:10px; padding:8px 0; border-top:var(--rule); }
.qnum { flex:0 0 auto; min-width:24px; height:24px; border-radius:12px; display:inline-flex; align-items:center; justify-content:center; font:700 13px var(--ff-num); color:var(--primary-text); background:color-mix(in srgb, var(--primary) 12%, var(--card)); margin-top:2px; }
.qtext { flex:1; min-width:0; font-size:16px; line-height:1.5; overflow-wrap:anywhere; }
.qremove { min-height:44px; min-width:44px; justify-content:center; font-size:var(--fs-sm); }
.qadd { margin-top:8px; }
.qinput { width:100%; resize:vertical; min-height:64px; }
.qaddrow { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-top:6px; }
.qaddrow .hint { margin:0; font-size:var(--fs-sm); }
.qsave { min-height:44px; }
/* Task A (2026-11-14): Learn links and sheet, more feelings, Share with a partner. */
.learnrow-wrap { display:flex; flex-wrap:wrap; gap:4px 14px; margin:6px 0 0; }
.learnlink { min-height:44px; gap:6px; font-size:var(--fs-sm); text-align:left; }
.homehero .learnrow-wrap { justify-content:center; }
.learnbody p { font-size:16px; line-height:1.55; margin:0 0 10px; }
.learnsrc { margin:6px 0 0; padding-left:18px; } .learnsrc li { font-size:var(--fs-sm); line-height:1.5; margin:0 0 6px; overflow-wrap:anywhere; }
.learnlist { list-style:none; margin:8px 0 0; padding:0; }
.learnrow { display:flex; width:100%; align-items:center; justify-content:space-between; gap:10px; min-height:48px; padding:10px 2px; border:none; border-top:var(--rule); background:none; color:var(--ink); font:600 16px var(--ff-body); text-align:left; cursor:pointer; }
.learnlist li:first-child .learnrow { border-top:none; }
.learnrow svg { flex:0 0 auto; color:var(--primary-text); }
/* MedlinePlus summaries (lib/medlineplus.js): a second list under You → Learn and the summary sheet's credit and link. */
.mpsection { margin:16px 0 0; padding:14px 0 0; border-top:var(--rule); }
.mph { margin:0 0 4px; font:700 var(--fs-md) var(--ff-body); color:var(--ink); }
.mpnote { display:flex; flex-wrap:wrap; align-items:center; gap:6px 8px; margin:0 0 12px; padding:10px 12px; border-radius:var(--r-inner); background:color-mix(in srgb, var(--primary) 8%, var(--card)); font-size:var(--fs-sm); line-height:1.5; color:var(--ink); }
.mplist { margin:0 0 10px; padding-left:20px; } .mplist li { font-size:16px; line-height:1.55; margin:0 0 4px; }
.mplist.mpsub { margin:4px 0 2px; list-style:circle; }
.mph3 { margin:14px 0 6px; font:700 17px/1.35 var(--ff-body); color:var(--ink); } .mpbody .mph3:first-child { margin-top:0; }
.mpcredit { margin:12px 0 4px; padding:10px 12px; border-radius:var(--r-inner); background:color-mix(in srgb, var(--good) 8%, var(--card)); }
.mpsrc { margin:0 0 4px; font-weight:700; font-size:var(--fs-sm); color:var(--ink); }
.mpmeta { margin:0; font-size:var(--fs-sm); line-height:1.5; color:var(--soft); } .mpurl { overflow-wrap:anywhere; }
.mpout { margin:6px 0 0; } .mplink { min-height:44px; font-size:16px; text-align:left; overflow-wrap:anywhere; }
.mpleaves { margin:0 0 8px; font-size:var(--fs-sm); } .mptrim { margin:0 0 6px; font-size:var(--fs-sm); }
.mpmore { margin:4px 0 6px; }
.askmp { margin:8px 0 0; }
.feelmore { margin:-6px 0 12px; }
.feelgroup { margin:8px 0 0; } .feelgroup-lab { margin:0 0 6px; }
.feelmore .feelchips { margin:0 0 6px; }
.feelwords { min-height:44px; font-size:var(--fs-sm); margin-top:4px; }
.feelwords-g { margin:12px 0 0; } .feelwords-list { margin:6px 0 0; }
.feelword { padding:8px 0; border-top:var(--rule); } .feelword dt { font-weight:700; font-size:16px; } .feelword dd { margin:2px 0 0; font-size:16px; line-height:1.5; color:var(--soft); }
/* My pregnancy has ended (spec §3.5q): plain text on the sheet, a soft tinted safety line; no picture, no motion. */
.pregendsheet p { font-size:var(--fs-md); line-height:1.5; margin:0 0 10px; color:var(--ink); } .pregendsheet p.rfoot { font-size:var(--fs-sm); color:var(--soft); } .pregendsheet p.section-lab { margin-top:16px; }
.pregendsheet ul.pelist { margin:0 0 14px; padding-left:20px; font-size:var(--fs-md); line-height:1.5; color:var(--ink); } .pelist li + li { margin-top:4px; }
.peopts { margin-bottom:6px; } .peopts .obopt { min-height:56px; display:grid; gap:2px; } .peopts .obopt b { font-size:16px; } .peopts .obopt span { font-size:var(--fs-sm); color:var(--soft); }
.pregendsheet .pecare { background:color-mix(in srgb, var(--primary) 10%, var(--card)); border-radius:var(--r-inner); padding:12px 14px; margin:14px 0 8px; }
.pesupport { margin:0 0 16px; } .pecancel { width:100%; margin-top:10px; } .pregendsheet .linkbtn, .pregendlink { min-height:44px; }
.pregendsheet ul.pelines, .pregendsheet ul.peentries { list-style:none; margin:0 0 8px; padding:0; } .pregendsheet .ghostbtn + .rfoot { margin-top:10px; }
.pelines li { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:6px 0; color:var(--ink); } .pelines li + li, .peentries li + li { border-top:1px solid var(--line); }
.pelines li > span { display:grid; gap:1px; font-size:var(--fs-md); } .pelines li > span span { font-size:var(--fs-sm); color:var(--soft); }
.petel { flex:0 0 auto; min-height:44px; display:inline-flex; align-items:center; font-weight:700; font-size:16px; color:var(--primary-text); text-decoration:underline; text-underline-offset:3px; }
.peentries li { display:grid; gap:2px; padding:9px 0; font-size:var(--fs-md); color:var(--ink); overflow-wrap:anywhere; } .peentries li span { color:var(--soft); }
.partnerpicks { display:grid; gap:8px; margin:6px 0 12px; }
.partnerpicks .consentopt { min-height:48px; font-size:16px; } .partnerpicks .consentopt:disabled { opacity:.6; cursor:not-allowed; }
.partnersheet textarea.inp { width:100%; font-size:16px; resize:vertical; }
/* You → Help & about and the feedback sheet (components/Feedback.jsx) */
.youhelp .helplist p { margin:0 0 8px; }
.helpsend { margin-top:14px; }
.helpsend .section-lab { margin:0 0 4px; }
.helpsend .ghostbtn > svg { margin:0 6px 0 0; }
.helpmail { color:var(--primary-text); font-weight:700; display:inline-block; min-height:44px; line-height:44px; overflow-wrap:anywhere; }
.feedbacksheet textarea.inp { width:100%; font-size:16px; resize:vertical; }
.feedbacksheet .fbwarn { display:flex; gap:8px; align-items:flex-start; background:var(--warn-bg, color-mix(in srgb, var(--accent) 10%, var(--card))); border-radius:var(--r-inner); padding:10px 12px; }
.feedbacksheet .fbwarn svg { flex-shrink:0; margin-top:3px; }
.feedbacksheet .fbcount { text-align:right; margin:4px 0 8px; }
.feedbacksheet .fbreply { border-top:none; padding:4px 0 8px; }
.fbpreview { margin:8px 0; border:1.5px solid var(--line); border-radius:var(--r-inner); padding:4px 12px; background:var(--card); }
.fbpreview .fbrow { padding:8px 0; border-top:1px solid color-mix(in srgb, var(--ink) 10%, transparent); }
.fbpreview .fbrow:first-child { border-top:none; }
.fbpreview dt { font:700 12px var(--ff-body); color:var(--soft); margin:0 0 2px; }
.fbpreview dd { margin:0; white-space:pre-wrap; overflow-wrap:anywhere; }
.feedbacksheet .fbacts { margin-top:14px; }
.partnerpreview { border:1px dashed var(--line); border-radius:var(--r-card); padding:12px 14px; margin:6px 0 12px; background:var(--paper); }
.partnerpreview p { margin:0 0 4px; font-size:16px; line-height:1.5; overflow-wrap:anywhere; }
.partnergo { display:inline-flex; align-items:center; gap:8px; justify-content:center; width:100%; min-height:48px; }
.partnerremind { list-style:none; margin-top:10px; }
/* Task B (2026-11-14): devices any time, the Glucose card (data marks in the soft ramp only). */
.bodydevices { display:flex; justify-content:flex-end; margin:0 0 8px; }
.bodydevbtn { display:inline-flex; align-items:center; gap:6px; min-height:44px; width:auto; padding:0 16px; }
.logdevices { display:inline-flex; gap:8px; min-height:44px; margin-top:12px; font-size:var(--fs-sm); }
.setdevices .ghostbtn { width:100%; }
.devsub { margin:18px 0 4px; }
.gluc-latest { margin:2px 0 2px; font-size:16px; } .gluc-latest b { font:600 28px/1.15 var(--ff-num); color:var(--ink); }
.gluc-words { margin:0 0 8px; font-size:16px; }
.gluc-line { display:block; width:100%; height:84px; margin:4px 0 6px; }
.gluc-band { fill:var(--soft-1); opacity:.55; }
.gluc-mean { fill:none; stroke:var(--soft-4); stroke-width:2.5; stroke-linejoin:round; stroke-linecap:round; vector-effect:non-scaling-stroke; }
.gluc-dot { fill:var(--soft-4); }
/* Task C (2026-11-14): Shop by need; its own page since 2026-11-15 (components/Shop.jsx ShopPage), polished the same day:
   brand tiles, bands and placeholders take the shop's own hues ([data-hue] → --hue / --hue-ink, lib/constants.js
   SHOP_HUES; never a stage palette or a data-viz ramp). Phones: a brand's 2+ cards scroll sideways with snap; a wide
   screen widens the page past the 430px column for a 2–4 column grid. */
.shoptry, .shoplink { min-height:44px; gap:6px; font-size:var(--fs-sm); }
.shopgo { display:inline-flex; align-items:center; justify-content:center; gap:6px; min-height:44px; width:auto; padding:0 18px; text-decoration:none; }
.shopgo.cta { background:var(--ink); color:var(--on-ink); box-shadow:none; font-size:var(--fs-md); padding:0 18px; border-radius:12px; }
.shoppage { padding-bottom:24px; }
@media (min-width:700px) { .shoppage { width:min(1080px, calc(100vw - 48px)); margin-left:calc(50% - min(540px, 50vw - 24px)); } }
.shophero { position:relative; overflow:hidden; margin:0 0 14px; padding:8px 16px 16px; border-radius:var(--r-card); background:radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, var(--primary) 26%, var(--card)) 0, transparent 60%), linear-gradient(160deg, color-mix(in srgb, var(--primary) 14%, var(--card)), var(--card) 80%); box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--primary) 22%, var(--edge)); }
.shophero .disp { display:flex; align-items:center; gap:10px; margin:2px 0 4px; }
.shophero-ico { flex:none; display:inline-flex; align-items:center; justify-content:center; width:38px; height:38px; border-radius:12px; background:var(--primary); color:var(--on-primary); box-shadow:var(--sh-opt); }
.shoplead { margin:0 0 12px; font-size:var(--fs-md); line-height:1.45; color:var(--ink); max-width:60ch; }
.shopback { display:inline-flex; align-items:center; gap:4px; min-height:44px; padding:0 8px 0 0; font-size:var(--fs-sm); }
.shopback-ico { transform:rotate(90deg); }
.shopmode { max-width:320px; margin:0; }
.shopchips { display:flex; flex-wrap:nowrap; gap:8px; overflow-x:auto; margin:0 -16px 14px; padding:2px 16px 8px; scroll-padding:0 16px; scrollbar-width:thin; }
.shopchips .mc { flex:0 0 auto; min-height:44px; white-space:nowrap; display:inline-flex; align-items:center; gap:8px; }
.shopmono { flex:none; display:inline-flex; align-items:center; justify-content:center; width:26px; height:26px; border-radius:10px; background:var(--hue); color:var(--shop-on); font:800 11px var(--ff-body); letter-spacing:.03em; box-shadow:var(--sh-opt), inset 0 -1px 0 color-mix(in srgb, var(--hue) 70%, var(--ink)); }
.shopmono.xs { width:20px; height:20px; border-radius:7px; font-size:9px; }
.shopmono.lg { width:46px; height:46px; border-radius:12px; font-size:16px; }
.shopbrand { margin:0 0 24px; }
.shopband { display:flex; align-items:flex-start; gap:12px; margin:0 0 12px; padding:12px 14px; border-radius:var(--r-inner); border-left:4px solid var(--hue); background:linear-gradient(90deg, color-mix(in srgb, var(--hue) 18%, var(--card)), transparent); }
.shopband-text { min-width:0; }
.shopband-name { margin:0; font:700 var(--fs-lg) var(--ff-body); color:var(--ink); }
.shopband-tag { margin:2px 0 0; font:800 var(--fs-xs) var(--ff-body); letter-spacing:.09em; text-transform:uppercase; color:var(--hue-ink); }
.shopband-about { margin:4px 0 0; font-size:var(--fs-sm); line-height:1.45; color:var(--ink); }
.shopgrid { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 240px), 1fr)); gap:14px; }
@media (max-width:699px) {
  .shopgrid.multi { display:flex; gap:12px; overflow-x:auto; scroll-snap-type:x mandatory; margin:0 -16px; padding:2px 16px 12px; scroll-padding:0 16px; scrollbar-width:thin; }
  .shopgrid.multi > .shopcard { flex:0 0 85%; scroll-snap-align:start; }
}
.shopcard { display:flex; flex-direction:column; border-radius:16px; background:var(--card); box-shadow:var(--sh-card); border:1px solid var(--edge); overflow:hidden; }
.shopimg { cursor:pointer; position:relative; overflow:hidden; aspect-ratio:16 / 10; width:100%; background:linear-gradient(135deg, color-mix(in srgb, var(--hue) 25%, var(--card)), color-mix(in srgb, var(--hue) 7%, var(--card)) 75%); display:flex; align-items:center; justify-content:center; }
@media (min-width:700px) { .shopimg { aspect-ratio:4 / 3; } }
.shopimg img { width:100%; height:100%; object-fit:cover; display:block; }
.shopimg-blobs { position:absolute; inset:0; width:100%; height:100%; }
.shopimg-blobs .b1 { fill:color-mix(in srgb, var(--hue) 16%, transparent); }
.shopimg-blobs .b2 { fill:color-mix(in srgb, var(--hue) 11%, transparent); }
.shopimg-blobs .b3 { fill:color-mix(in srgb, var(--hue) 30%, transparent); }
.shopimg-ph { position:relative; display:inline-flex; align-items:center; justify-content:center; width:78px; height:78px; border-radius:50%; background:var(--card); color:var(--hue-ink); box-shadow:var(--sh-card); }
.shopimg-brand { position:absolute; right:10px; bottom:10px; display:inline-flex; align-items:center; gap:6px; padding:3px 10px 3px 3px; border-radius:var(--r-pill); background:var(--card); color:var(--ink); font:700 var(--fs-xs) var(--ff-body); box-shadow:var(--sh-opt); }
.shopcard-body { display:flex; flex-direction:column; gap:4px; padding:14px 14px 14px; flex:1; }
.shopmeta { display:flex; justify-content:space-between; align-items:center; gap:8px; margin:0; font-size:var(--fs-sm); color:var(--soft); }
.shopavail { display:inline-flex; align-items:center; gap:6px; }
.shopdot { width:8px; height:8px; border-radius:50%; background:var(--hue); flex:none; }
.shopprice { font-weight:700; color:var(--ink); white-space:nowrap; margin-left:auto; }
.shopcard .sname { display:block; margin:2px 0 0; font-size:19px; line-height:1.25; }
.shopcovers { margin:0; font-size:var(--fs-md); font-weight:600; color:var(--ink); }
.shopwhy { margin:2px 0 0; font-size:15px; line-height:1.5; color:var(--ink); }
.shopsold { margin:2px 0 0; font-size:var(--fs-sm); color:var(--soft); }
.shoppills { display:flex; flex-wrap:wrap; gap:6px; margin:4px 0 0; }
.shoppills .ev { margin:0; }
.shopacts { display:flex; flex-wrap:wrap; align-items:center; gap:8px 14px; margin-top:10px; }
.shopcard .morewrap { margin-top:8px; }
.shopcard .disclosure.more { min-height:44px; border:1px solid var(--line); border-radius:12px; background:var(--card); }
.shoplm-ev { margin:0 0 6px; font-size:var(--fs-sm); }
/* ---- Shop: "For this part of your cycle" (lib/shopPhase.js), the swipe shelves and the heart. UI tokens only (the ring
   is decoration in the stage's UI colours, not a data mark). Shelves are CSS scroll-snap: nothing moves by itself. ---- */
.shopfor { margin:0 0 18px; padding:14px 16px 14px; border-radius:var(--r-card); border:1px solid var(--edge); background:linear-gradient(165deg, color-mix(in srgb, var(--primary) 12%, var(--card)), var(--card) 70%); box-shadow:var(--sh-card); }
.shopfor-top { display:flex; align-items:center; gap:14px; margin:0 0 12px; }
.shopring { flex:none; width:56px; height:56px; }
.shopring-track { stroke:color-mix(in srgb, var(--ink) 14%, transparent); }
.shopring-arc { stroke:var(--primary); }
.shopring-dot { fill:var(--card); stroke:var(--primary); stroke-width:3; }
.shopfor-text { min-width:0; }
.shopfor-eyebrow { margin:0; font:800 var(--fs-xs) var(--ff-body); letter-spacing:.09em; text-transform:uppercase; color:var(--primary-text); }
.shopfor-h { margin:3px 0 2px; font:600 22px/1.2 var(--ff-display); color:var(--ink); }
.shopfor-sub { margin:0; font-size:var(--fs-sm); line-height:1.45; color:var(--ink); }
.shoppicks { list-style:none; display:flex; gap:10px; overflow-x:auto; scroll-snap-type:x mandatory; margin:0 -16px; padding:2px 16px 10px; scroll-padding:0 16px; scrollbar-width:thin; }
.shoppick { flex:0 0 80%; max-width:320px; scroll-snap-align:start; display:flex; flex-direction:column; gap:4px; padding:10px 12px 12px; border-radius:16px; background:var(--card); border:1px solid var(--edge); }
.shoppick-top { display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:44px; }
.shoppick-brand { display:inline-flex; align-items:center; gap:8px; min-width:0; font:700 var(--fs-sm) var(--ff-body); color:var(--ink); }
.shoppick .sname { margin:0; font-size:17px; line-height:1.25; }
.shoppick .shopwhy { margin:0; font-size:var(--fs-sm); line-height:1.45; color:var(--ink); }
.shoppick .shoppills { margin:4px 0 6px; }
.shoppick .shopgo { margin-top:auto; align-self:flex-start; }
.shopfor-trust { display:flex; align-items:flex-start; gap:6px; margin:6px 0 0; font-size:var(--fs-xs); line-height:1.45; color:var(--ink); }
.shopfor-trust svg { flex:none; margin-top:2px; color:var(--primary-text); }
.shoprail { margin:0 0 20px; }
.shoprail-head { display:flex; align-items:center; justify-content:space-between; gap:10px; margin:0 0 6px; }
.shoprail-h, .shoplist-h { margin:0; font:700 var(--fs-lg) var(--ff-body); color:var(--ink); }
.shoplist-h { margin:0 0 12px; }
.shoplist-h:focus-visible { outline:2px solid var(--primary); outline-offset:3px; border-radius:6px; }
.shopseeall { flex:none; display:inline-flex; align-items:center; gap:4px; min-height:44px; padding:0 2px 0 8px; font-size:var(--fs-sm); }
.shoprail-note { margin:-2px 0 8px; }
.shopcard { position:relative; }
.shopheart { flex:none; display:inline-flex; align-items:center; justify-content:center; width:44px; height:44px; padding:0; border-radius:50%; border:1px solid var(--edge); background:var(--card); color:var(--ink); cursor:pointer; }
.shopheart.oncard { position:absolute; top:8px; right:8px; z-index:1; box-shadow:var(--sh-opt); }
.shopheart.on { color:var(--primary-text); }
.shopheart.on svg { fill:currentColor; }
.shopfoot { margin:8px 0 0; padding:14px 16px; border-radius:var(--r-inner); background:color-mix(in srgb, var(--tint-you) 60%, var(--card)); }
.shopfoot-h { margin:0 0 6px; font:600 var(--fs-md) var(--ff-body); color:var(--ink); }
.youshopgo { display:inline-flex; align-items:center; gap:8px; }
.devshop { margin-top:10px; }
/* ---- The Library (You → Help & about; components/Library.jsx, lib/library.js; spec §3.5r). Tokens only. The bar with the
   five parts sticks to the top while a part scrolls; the ring is drawn in the style's own UI colours, never the data ramp. ---- */
.libpage p { margin:0; }
.libback { display:inline-flex; align-items:center; gap:4px; min-height:44px; font-size:var(--fs-sm); }
.libback-ico { transform:rotate(90deg); }
.libpage h1.disp { font-size:32px; line-height:1.12; margin:2px 0 6px; }
.libpage :is(h1, h3)[tabindex="-1"]:focus { outline:none; } .libpage h3[tabindex="-1"]:focus-visible { outline:3px solid var(--primary); outline-offset:4px; border-radius:6px; }
.libpage p.libsum { font-size:16px; line-height:1.5; color:var(--ink); margin:0 0 16px; }
.libpage p.libtext { font-size:16px; line-height:1.55; color:var(--ink); margin:0 0 12px; } .libpage .v2card p.libtext:last-child { margin:0; }
.libpage p.libfoot { font-size:13px; line-height:1.5; color:var(--ink); margin:12px 0 0; }
.libpage :is(.libpoints, .libhelps, .libtools, .librows, .libsee ul, .libsources ul) { list-style:none; margin:0; padding:0; }
.libown { display:flex; align-items:center; gap:14px; }
.libown-text { min-width:0; } .libown h2 { font:600 18px/1.25 var(--ff-display); color:var(--ink); margin:4px 0; }
.libpage .libown-text p:not(.eyebrow) { font-size:var(--fs-md); line-height:1.45; color:var(--ink); }
.libopen { min-height:44px; padding:0; }
.libring { flex:none; width:112px; height:112px; }
.libring-track { fill:none; stroke:color-mix(in srgb, var(--primary) 16%, var(--card)); stroke-width:11; } .libring-day { fill:var(--soft); }
.libring-arc { fill:none; stroke:var(--accent); stroke-width:11; stroke-linecap:round; } .libring-dot { fill:var(--card); stroke:var(--ink); stroke-width:1.4; } .libring-today { fill:var(--card); stroke:var(--primary); stroke-width:3; }
.libring-big { font:600 19px var(--ff-display); fill:var(--ink); } .libring-small { font:600 10.5px var(--ff-body); fill:var(--ink); }
.libacts { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px; margin:16px 0 0; } .libacts .qtile { min-height:88px; font-size:12.5px; }
.libbar { position:sticky; top:0; z-index:5; margin:0 -16px; padding:calc(8px + var(--sa-t)) 16px 8px; } .libbar.stuck { background:color-mix(in srgb, var(--card) 92%, transparent); -webkit-backdrop-filter:blur(14px); backdrop-filter:blur(14px); }
.libseg { gap:2px; margin:0; } .seg.libseg .mc { flex:1 1 auto; min-width:44px; padding:0 6px; font-size:12.5px; white-space:nowrap; overflow-wrap:normal; } .libseg .mc:focus-visible { outline-offset:-3px; } .libseg .mc.on:focus-visible { outline-color:var(--on-primary); }
.libpage p.libhelp { margin:4px 2px 8px; font-size:var(--fs-md); line-height:1.45; color:var(--ink); } .libhelp .linkbtn { min-height:44px; padding:0 2px; }
.libpart { scroll-margin-top:72px; border-radius:var(--r-card); } .libsee h3 { scroll-margin-top:84px; }
.libpoints li { display:flex; gap:12px; padding:11px 0; border-top:var(--rule); font-size:16px; line-height:1.45; color:var(--ink); } .libpoints li:first-child { border-top:none; padding-top:0; } .libpoints li:last-child { padding-bottom:0; } .libpoints svg { flex:none; margin-top:2px; color:var(--primary-text); }
.libhelps li { background:var(--card); border:1px solid var(--edge); border-radius:14px; padding:13px 14px; margin:0 0 8px; } .libhelps .ev { font-size:12px; margin:0 0 7px; } .libhelps h3 { font:600 16.5px/1.3 var(--ff-display); color:var(--ink); margin:0 0 4px; } .libpage .libhelps p { font-size:15px; line-height:1.5; color:var(--ink); }
.libsee { border-left:4px solid var(--accent); background:var(--card); border-radius:14px; padding:14px; margin-top:14px; } .libsee h3 { font:600 17px/1.3 var(--ff-display); color:var(--ink); margin:0 0 6px; } .libsee h4 { font:700 14px var(--ff-body); color:var(--ink); margin:12px 0 4px; }
.libsee h4.libalso { margin-top:16px; padding-top:14px; border-top:var(--rule); }
.libmore { margin-top:14px; padding-top:12px; border-top:var(--rule); } .libmore h3 { font:600 16.5px/1.3 var(--ff-display); color:var(--ink); margin:0 0 4px; }
.libsee li { position:relative; padding:0 0 0 16px; margin:6px 0; font-size:15px; line-height:1.45; color:var(--ink); } .libsee li::before { content:""; position:absolute; left:2px; top:.6em; width:6px; height:6px; border-radius:50%; background:var(--accent); }
.libtool { display:flex; width:100%; align-items:center; gap:12px; min-height:64px; padding:12px; margin:0 0 8px; border:1px solid var(--edge); border-radius:16px; background:var(--card); color:var(--ink); font-family:var(--ff-body); text-align:left; cursor:pointer; } .libtools li:last-child .libtool { margin:0; }
.libtool > svg, .librow > svg { flex:none; color:var(--primary-text); }
.libtool-ico { flex:none; display:inline-flex; align-items:center; justify-content:center; width:36px; height:36px; border-radius:var(--r-badge); background:var(--tintc); color:var(--primary-text); }
.libtool-text { flex:1; min-width:0; font-size:var(--fs-md); line-height:1.4; } .libtool-text > * { display:block; } .libtool-text b { font:600 16.5px/1.3 var(--ff-display); margin:1px 0 2px; } .libtool-tab { font-size:12px; font-weight:700; color:var(--primary-text); }
.libpage .libsources .bodypanel.more ul { padding-left:0; } .libpage .libsources li { margin:0; padding:0 0 10px; border-top:var(--rule); font-size:13px; line-height:1.4; color:var(--ink); } .libpage .libsources li:first-child { border-top:none; } .libsources li > * { display:block; } .libpage .libsources li > span { font-size:13px; line-height:1.4; }
.libsources li .linkbtn { display:flex; align-items:flex-end; min-height:44px; padding:0 0 4px; text-align:left; font-size:var(--fs-md); line-height:1.3; } .libsources li b { padding-top:16px; font-size:var(--fs-md); }
.libpage p.libchecked { margin:10px 0 0; font-size:13.5px; font-weight:700; color:var(--primary-text); }
.libsearch { display:flex; align-items:center; gap:10px; min-height:50px; padding:0 16px; margin:0 0 14px; border:1px solid var(--soft); border-radius:26px; background:var(--card); color:var(--soft); } .libsearch svg { flex:none; } .libsearch:focus-within { outline:3px solid var(--primary); outline-offset:2px; }
.libsearch input { flex:1; min-width:0; min-height:44px; padding:0; border:none; background:none; box-shadow:none; outline:none; color:var(--ink); font:400 16px var(--ff-body); } .libsearch input::placeholder { color:var(--soft); opacity:1; }
.librow { display:flex; width:100%; align-items:center; gap:12px; min-height:64px; padding:9px 0; border:none; border-top:var(--rule); background:none; color:var(--ink); font-family:var(--ff-body); text-align:left; cursor:pointer; } .librows li:first-child .librow { border-top:none; }
.librow-text { flex:1; min-width:0; } .librow-text b { display:block; font:600 16.5px/1.3 var(--ff-display); }
.libtags { display:flex; flex-wrap:wrap; gap:5px; margin-top:5px; } .libtag { font-size:12px; font-weight:600; line-height:1.2; padding:4px 8px; border-radius:9px; border:1px solid var(--edge); background:var(--card); color:var(--ink); } .libtag.first { color:var(--primary-text); }
.libpage .shopgrid { margin:0; }
@media (max-width:359px) { .seg.libseg .mc { padding:0 3px; font-size:11.5px; } .libring { width:92px; height:92px; } }
/* ---- The visit report (Patterns → Report; components/ProviderReport.jsx, lib/providerReport.js). Data marks wear the
   data ramp (--soft-1…4) only; every UI colour is a token. Motion is one draw-in, off under reduced motion. ---- */
.prep { background:linear-gradient(170deg, color-mix(in srgb, var(--tint-patterns) 70%, var(--card)) 0, var(--card) 220px) var(--card); border:1px solid var(--line); border-radius:var(--r-card); padding:16px 16px 14px; margin:0 0 var(--stack); }
.prep-title { margin:0; } .prep-lead { margin:6px 0 10px; }
.prep .lab { margin:10px 0 6px; }
.prep-range { margin:0 0 6px; }
.prep-range .mc.prep-lock { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; color:var(--soft); }
.prep-pro { font:700 9.5px/1.2 var(--ff-body); letter-spacing:.04em; text-transform:uppercase; color:var(--primary-text); }
.prep-covers { margin:0 0 10px; font-size:var(--fs-sm); }
.pfigs { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px; margin:0 0 8px; }
.pfig { margin:0; padding:10px 10px 9px; border-radius:var(--r-inner); border:1px solid var(--line); background:color-mix(in srgb, var(--tint-body) 55%, var(--card)); min-width:0; }
.pfig:nth-child(2) { background:color-mix(in srgb, var(--tint-mind) 55%, var(--card)); } .pfig:nth-child(3) { background:color-mix(in srgb, var(--tint-you) 55%, var(--card)); }
.pfig:nth-child(4) { background:color-mix(in srgb, var(--tint-patterns) 55%, var(--card)); } .pfig:nth-child(5) { background:color-mix(in srgb, var(--tint-mind) 35%, var(--card)); }
.pfig.wide { grid-column:span 2; } .pfigs > .pfig:only-child, .pfigs > .pfig:first-child:nth-last-child(3) ~ .pfig.wide { grid-column:span 1; }
.pfig dt { font-size:var(--fs-xs); font-weight:700; color:var(--soft); line-height:1.25; }
.pfig dd { margin:5px 0 0; }
.pfig-n { font:600 28px/1 var(--ff-num); color:var(--ink); } .pfig-n.sm { font-size:16px; line-height:1.25; }
.pfig-u { font-size:var(--fs-xs); font-weight:600; color:var(--soft); }
.pfig-wait { font:700 var(--fs-md)/1.2 var(--ff-body); color:var(--soft); }
.pfig-sub { display:block; margin-top:5px; font-size:var(--fs-xs); color:var(--soft); line-height:1.35; }
.prep p.prep-fine, .prep .bodypanel.more p.prep-fine { margin:6px 0 0; font-size:var(--fs-xs); line-height:1.45; } .prep p.prep-none, .prep .bodypanel.more p.prep-none { margin:6px 0; font-size:var(--fs-sm); line-height:1.5; }
.prep-sech { margin:0; font:inherit; }
.prep-sec .disclosure.more { width:100%; margin-top:10px; font-size:var(--fs-md); font-weight:700; background:color-mix(in srgb, var(--card) 80%, transparent); }
.prep-panel { padding:10px 2px 4px; }
.ptl, .pmap-rows, .ptrends, .pflow, .prep-legend { list-style:none; margin:0; padding:0; }
.bodypanel.more .ptl, .bodypanel.more .pmap-rows, .bodypanel.more .ptrends, .bodypanel.more .pflow, .bodypanel.more .prep-legend { padding-left:0; }
.bodypanel.more .ptl li, .bodypanel.more .pmap-rows li { margin:0; }
.ptl-row, .pmap-row { display:block; width:100%; min-height:44px; padding:6px 8px; border:1px solid transparent; border-radius:var(--r-chip); background:none; color:var(--ink); font:inherit; text-align:left; cursor:pointer; }
.ptl-row.on, .pmap-row.on { border-color:var(--primary); background:color-mix(in srgb, var(--primary) 7%, var(--card)); }
.ptl-top { display:flex; justify-content:space-between; align-items:baseline; gap:8px; }
.ptl-when { font-size:var(--fs-sm); font-weight:600; } .ptl-len { font:600 var(--fs-sm) var(--ff-num); color:var(--soft); white-space:nowrap; }
.ptl-svg { display:block; width:100%; height:14px; margin-top:4px; overflow:visible; }
.ptl-bar { fill:color-mix(in srgb, var(--soft-1) 26%, var(--card)); stroke:var(--soft-2); stroke-width:1; vector-effect:non-scaling-stroke; }
.ptl-bar.out { fill:none; stroke-dasharray:3 3; } .ptl-bar.open { stroke-dasharray:1 3; }
.ptl-day.s0 { fill:var(--card); stroke:var(--soft-4); stroke-width:1; vector-effect:non-scaling-stroke; }
.ptl-day.s1, .pflow-col i.s1, .pmap-cell.s1, .pmap-key.s1 { fill:var(--soft-1); background:var(--soft-1); }
.ptl-day.s2, .pflow-col i.s2, .pmap-cell.s2, .pmap-key.s2 { fill:var(--soft-2); background:var(--soft-2); }
.ptl-day.s3, .pflow-col i.s3 { fill:var(--soft-3); background:var(--soft-3); }
.ptl-day.s4, .pflow-col i.s4, .pmap-cell.s4, .pmap-key.s4 { fill:var(--soft-4); background:var(--soft-4); }
.pflow-col i.s0 { background:var(--card); border:1.5px solid var(--soft-4); box-sizing:border-box; }
.ptl-flags { display:flex; flex-wrap:wrap; gap:4px 6px; margin-top:5px; }
.ptl-flag { font:600 var(--fs-xs)/1.3 var(--ff-body); color:var(--ink); border:1px solid var(--line); border-radius:var(--r-chip); padding:2px 7px; background:var(--card); }
.prep-detail { margin:8px 0 0; padding:9px 11px; border-radius:var(--r-chip); background:color-mix(in srgb, var(--tint-patterns) 50%, var(--card)); border:1px solid var(--line); font-size:var(--fs-sm); line-height:1.5; color:var(--ink); }
.pmap-axis { position:relative; height:14px; margin:0 9px; }
.pmap-axis span { position:absolute; top:0; transform:translateX(-50%); font:500 10px var(--ff-body); color:var(--soft); white-space:nowrap; }
.pmap-axis span:last-child:not(:first-child) { transform:translateX(-100%); } .pmap[data-by] .pmap-axis span:first-child { transform:none; }
.pmap-svg { display:block; width:100%; height:16px; margin-top:4px; }
.pmap-cell.s-none, .pmap-key.s-none { fill:color-mix(in srgb, var(--soft-1) 16%, var(--card)); background:color-mix(in srgb, var(--soft-1) 16%, var(--card)); }
.pmap-sel { fill:none; stroke:var(--ink); stroke-width:2; vector-effect:non-scaling-stroke; }
.prep-legend { display:flex; flex-wrap:wrap; gap:4px 12px; margin:8px 0 0; font-size:var(--fs-xs); color:var(--soft); }
.bodypanel.more .prep-legend li { display:inline-flex; align-items:center; gap:5px; margin:0; font-size:var(--fs-xs); }
.pmap-key { display:inline-block; width:12px; height:12px; border-radius:3px; border:1px solid var(--line); }
.prep-steps { display:flex; gap:8px; } .prep-steps .ghostbtn { margin-top:8px; padding:10px; min-height:44px; }
.prep-steps .ghostbtn[aria-disabled="true"] { border-color:var(--line); color:var(--soft); cursor:default; }
.pflow { display:flex; align-items:flex-end; gap:6px; margin:4px 0 2px; }
.bodypanel.more .pflow li { flex:1 1 0; min-width:0; display:flex; flex-direction:column; align-items:center; gap:3px; margin:0; }
.pflow-col { display:flex; align-items:flex-end; justify-content:center; width:100%; height:76px; border-bottom:1px solid var(--line); }
.pflow-col i { display:block; width:100%; max-width:30px; border-radius:6px 6px 0 0; }
.pflow-l { font-size:10px; font-weight:600; color:var(--ink); text-align:center; line-height:1.15; overflow-wrap:anywhere; } .pflow-d { font-size:10px; color:var(--soft); white-space:nowrap; }
.pcounts { display:grid; grid-template-columns:1fr 1fr; gap:0 14px; margin:10px 0 0; }
.pcounts > div { display:flex; justify-content:space-between; align-items:baseline; gap:8px; padding:6px 0; border-bottom:1px solid var(--line); }
.pcounts dt { font-size:var(--fs-sm); color:var(--ink); } .pcounts dd { margin:0; font:600 var(--fs-lg) var(--ff-num); color:var(--ink); }
.ptrends { display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:8px; }
.bodypanel.more .ptrends li.ptrend { margin:0; padding:9px 10px; border:1px solid var(--line); border-radius:var(--r-inner); background:color-mix(in srgb, var(--tint-mind) 40%, var(--card)); min-width:0; }
.ptrend:nth-child(even) { background:color-mix(in srgb, var(--tint-body) 40%, var(--card)) !important; }
.ptrend-h { margin:0 !important; font-size:var(--fs-sm); font-weight:700; color:var(--ink); } .ptrend-s { margin:0 !important; font-size:var(--fs-xs); color:var(--soft); }
.pspark { display:block; width:100%; height:auto; margin:4px 0; overflow:visible; }
.pspark-line { fill:none; stroke:var(--soft-3); stroke-width:2; stroke-linejoin:round; stroke-linecap:round; }
.pspark-ring { fill:var(--card); } .pspark-dot { fill:var(--soft-4); }
.psum { margin:2px 0 4px; padding:10px 12px 10px 14px; border-radius:var(--r-inner); border:1px solid var(--line); border-left:4px solid var(--primary); background:color-mix(in srgb, var(--tint-you) 45%, var(--card)); }
.prep .psum .lab { margin:0 0 4px; } .psum ul { margin:0; padding-left:18px; font-size:var(--fs-sm); line-height:1.5; color:var(--ink); } .psum li { margin:2px 0; }
/* The curves and the calendar (data-viz colours only: --row is the symptom's family colour --fam-*, else the ramp). */
.pmap.curves .pmap-axis span:first-child { transform:none; } .pmap.curves .pmap-axis span:last-child:not(:first-child) { transform:translateX(-100%); }
.pcurve-svg { display:block; width:100%; height:34px; margin-top:4px; overflow:visible; }
.pcurve-band { fill:color-mix(in srgb, var(--soft-1) 34%, var(--card)); }
.pcurve-area { fill:var(--row, var(--soft-3)); opacity:.2; }
.pcurve-line { fill:none; stroke:var(--row, var(--soft-4)); stroke-width:2; stroke-linejoin:round; stroke-linecap:round; vector-effect:non-scaling-stroke; }
.pcurve-base { stroke:var(--line); stroke-width:1; vector-effect:non-scaling-stroke; }
.pcurve-peak { stroke:var(--ink); stroke-width:1.5; stroke-dasharray:2 2; vector-effect:non-scaling-stroke; }
.pcurve-sel { stroke:var(--ink); stroke-width:2.5; vector-effect:non-scaling-stroke; }
.pcurve-key { display:inline-block; width:14px; height:12px; box-sizing:border-box; }
.pcurve-key.line { border-bottom:2px solid var(--soft-4); border-radius:0 0 0 8px; } .pcurve-key.peak { width:0; border-left:1.5px dashed var(--ink); margin:0 6px; }
.pcurve-key.band { border-radius:3px; border:1px solid var(--line); background:color-mix(in srgb, var(--soft-1) 34%, var(--card)); }
.pshape { display:inline-block; flex:none; width:11px; height:11px; margin-right:5px; vertical-align:-1px; overflow:visible; }
.pshape * { fill:var(--row, var(--soft-4)); stroke:var(--card); stroke-width:.7; }
.pcal-head, .pcal-week { display:grid; grid-template-columns:repeat(7, minmax(0, 1fr)); gap:2px; width:100%; }
.pcal-week { position:relative; margin:2px 0 0; padding:0; border:0; background:none; color:inherit; font:inherit; text-align:left; cursor:pointer; border-radius:8px; }
.pcal-head span { font:600 10px var(--ff-body); color:var(--soft); text-align:center; padding-bottom:2px; }
.pcal-day { position:relative; display:flex; flex-direction:column; align-items:flex-start; gap:3px; min-width:0; min-height:44px; padding:4px 2px 12px 4px; border:1px solid var(--line); border-radius:8px; background:var(--card); color:var(--ink); overflow:hidden; box-sizing:border-box; }
.pcal-day.logged { background:color-mix(in srgb, var(--soft-1) 12%, var(--card)); }
.pcal-day.start { border:2px solid var(--ink); padding:3px 1px 11px 3px; }
.pcal-day.on { box-shadow:0 0 0 2px var(--primary); }
.pcal-n { font:600 11px/1.1 var(--ff-num); white-space:nowrap; } .pcal-n.mo { font-size:9px; letter-spacing:-.02em; line-height:1.35; }
.pcal-marks { display:flex; gap:1px; } .pcal-marks .pshape { width:9px; height:9px; margin:0; }
.pcal-flow { position:absolute; left:0; right:0; bottom:0; height:6px; }
.pcal-flow.s0 { background:var(--card); border-top:1.5px solid var(--soft-4); box-sizing:border-box; } .pcal-flow.s1 { height:4px; background:var(--soft-1); } .pcal-flow.s2 { height:6px; background:var(--soft-2); } .pcal-flow.s3 { height:8px; background:var(--soft-3); } .pcal-flow.s4 { height:10px; background:var(--soft-4); }
.pcal-flow.spot { height:3px; background:repeating-linear-gradient(90deg, var(--soft-3) 0 3px, transparent 3px 6px); }
.pmap-key.s3 { background:var(--soft-3); } .pmap-key.s0 { background:var(--card); border:1.5px solid var(--soft-4); } .pmap-key.start { background:var(--card); border:2px solid var(--ink); }
.prep-lines { margin:0; padding-left:18px; font-size:var(--fs-sm); line-height:1.5; }
.prep-inc { margin-top:14px; padding-top:4px; border-top:1px solid var(--line); }
.prep-para { margin:4px 0; font-size:var(--fs-sm); line-height:1.5; color:var(--ink); white-space:pre-line; } .prep-sub { margin-top:12px; }
.prep-under { display:block; font-size:12.5px; line-height:1.4; color:var(--soft); }
.prep-tscroll { overflow-x:auto; margin:4px 0 6px; border-radius:8px; } .prep-tscroll:focus-visible { outline:2px solid var(--focus, var(--primary)); outline-offset:2px; }
.prep-tab { min-width:100%; width:max-content; } .prep-tab th, .prep-tab td { padding-right:12px; white-space:nowrap; }
.qsug { list-style:none; margin:6px 0 0; padding:0; display:grid; gap:8px; } .qsug li { display:grid; gap:2px; font-size:var(--fs-sm); line-height:1.45; } .qsug .linkbtn { justify-self:start; min-height:44px; }
.prep-off { color:var(--soft); font-weight:500; }
.prep .routes { margin-top:14px; } .prep .route.primary { flex:1 1 100%; min-height:56px; }
.prep .route[aria-disabled="true"] { background:var(--card); color:var(--primary-text); border-style:dashed; cursor:default; } .prep .route[aria-disabled="true"] span { color:var(--soft); }
@keyframes prep-grow { from { transform:scaleX(0); } } @keyframes prep-rise { from { transform:scaleY(0); } } @keyframes prep-fade { from { opacity:0; } }
.prep-grow { transform-box:fill-box; transform-origin:left center; animation:prep-grow 520ms var(--ease-std) both; }
.prep-rise { transform-origin:center bottom; animation:prep-rise 520ms var(--ease-std) both; }
.prep-fade { animation:prep-fade 420ms var(--ease-std) both; }
@media print { .prep { display:none !important; } }
`;
