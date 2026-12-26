/* The website's colours and faces, generated from the app's own tokens (src/lib/constants.js, read by app-data.mjs):
   the default Soft style's palette (Periwinkle & Rose, the brand's colour), its light and dark scheme tokens, the type
   faces, and each life stage's own palette for its illustration. site/css/site.css uses these variables and holds no
   colour of its own (src/lib/site.test.mjs scans it). UI palette tokens only: no data-viz ramp is used on the site.
   Pure: no imports. */

const decls = (o) => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(";");
const palette = (p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [`--${k}`, v]));
const stageDecls = (s) => `--primary:${s.primary};--accent:${s.accent}`;

const hex2 = (n) => Math.round(n).toString(16).padStart(2, "0").toUpperCase();
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** `amount` of `toward` mixed into `base` (both #RRGGBB), as #RRGGBB. */
export const mixHex = (base, toward, amount) => { const a = rgbOf(base), b = rgbOf(toward); return `#${a.map((v, i) => hex2(v + (b[i] - v) * amount)).join("")}`; };

/* ---- the website's look, "Tinted bands" (owner, 2026-12-25, shown three samples: "too childish? maybe tone it down more
   high end, with some seperation between section", keeping the colours; she chose B). Every section is one flat, very
   quiet tint from edge to edge, next to white; small tiles and accents wear the same hues, deep. The app is unchanged.
   Nothing is typed by hand. All of it comes from the app's own UI tokens (src/lib/constants.js):
     --fill-*   the quiet tints: a call-out box, a card, and by day the bands themselves. The same in both schemes, because
                a box keeps its light surface and dark words at night
     --band-*   what is painted from edge to edge behind a section. By day the fill, with white for "plain"; at night the
                same hue, deep, so the order of the bands reads there too and the page is never one colour
     --tile-*   the icon tiles: the deep hue under a white icon by day, its pastel under a dark icon at night
     --arc-*    the front page's arc, each hue let down with the card colour */
export const TONE = Object.freeze({
  fill: { iris: 0.62, sky: 0.62, rose: 0.5, peach: 0.56, mint: 0.1 }, // how much of the tint goes into the card colour
  blush: 0.78, foot: 0.12, // the closing band, and the footer (the brand's periwinkle)
  arc: { iris: 0.66, sky: 0.58, mint: 0.5, peach: 0.52, rose: 0.6 },
  // at night: how far the page's violet and each hue go into the ink, then how much of the hue goes into the page (so the bands are kin)
  night: { plain: 0.36, deep: 0.36, hue: 0.62, peach: 0.48, blush: 0.86, violet: 0.4, foot: 0.62 },
  soft: 0.3,
});
/** Which of the app's palettes each hue of the site is (tokens.hues). */
export const HUES = Object.freeze({ iris: "lavender", sky: "sky", rose: "rose", peach: "apricot", mint: "seafoam" });
const each = (prefix, f) => Object.fromEntries(Object.keys(HUES).map((h) => [`--${prefix}-${h}`, f(h)]));

/** The quiet tints and the deep hues, the same in both schemes: the app's domain tints (Aura's, the default style) let down into the card,
    and the light-scheme primaries of its palettes; the product pictures sit on the tint whole. */
export function siteFills(tokens) {
  const { card } = tokens.palette.light, t = tokens.tints;
  const from = { iris: t.you, sky: t.mind, rose: t.body, peach: t.patterns, mint: tokens.hues.seafoam.light };
  return { ...each("fill", (h) => mixHex(card, from[h], TONE.fill[h])), ...Object.fromEntries(Object.entries(HUES).map(([h, id]) => [`--${h}-deep`, tokens.hues[id].light])), "--pic-peach": t.patterns, "--pic-iris": t.you };
}
/** By day: white and the quiet tints in turn, deep tiles, dark ink. */
export function siteLight(tokens) {
  const p = tokens.palette.light, deep = (h) => tokens.hues[HUES[h]].light, fills = siteFills(tokens);
  return {
    // quiet text leans toward the ink, so it keeps its contrast on every band
    "--soft": mixHex(p.soft, p.ink, TONE.soft),
    "--band-plain": p.card, ...each("band", (h) => fills[`--fill-${h}`]),
    "--band-blush": mixHex(p.card, tokens.tints.body, TONE.blush), "--band-foot": mixHex(p.card, p.primary, TONE.foot),
    ...each("tile", deep), "--tile-ink": p.card,
    ...each("arc", (h) => mixHex(p.card, deep(h), TONE.arc[h])),
  };
}
/** At night: the same bands as deep, flat hues, light words on them, and the app's light tokens (--day-*) for the boxes. */
export function siteDark(tokens) {
  const L = tokens.palette.light, D = tokens.palette.dark, hue = (h) => tokens.hues[HUES[h]];
  const N = TONE.night, plain = mixHex(mixHex(L.primary, hue("iris").light, 0.5), L.ink, N.plain);
  const night = (h, share = N.hue) => mixHex(plain, mixHex(hue(h).light, L.ink, N.deep), share);
  return {
    "--band-plain": plain, ...each("band", (h) => night(h, N[h])),
    // the page is itself violet, so its violet band is the page, a step deeper
    "--band-iris": mixHex(plain, L.ink, N.violet),
    "--band-blush": night("rose", N.blush), "--band-foot": mixHex(L.primary, L.ink, N.foot), "--paper": plain,
    // on a band: white ink, the app's dark-scheme ink for quiet text, white for the filled button and the focus ring
    "--ink": L.card, "--soft": D.ink, "--line": D.soft, "--primary": L.card, "--card": L.card,
    // in a box: the app's light scheme again
    "--day-ink": L.ink, "--day-soft": mixHex(L.soft, L.ink, TONE.soft), "--day-line": L.line, "--day-paper": L.paper, "--day-edge": tokens.scheme.light["--edge"], "--day-primary": L.primary, "--day-accent": L.accent,
    // behind a dark screenshot while it loads: the app's dark paper
    "--night": D.paper,
    ...each("tile", (h) => hue(h).dark), "--tile-ink": L.ink,
    ...each("arc", (h) => hue(h).dark),
    // coloured words on a band: links a breath of periwinkle off white, the slogan a warm peach
    "--link-night": mixHex(L.card, tokens.hues.periwinkle.dark, 0.28), "--warm-night": mixHex(L.card, hue("peach").dark, 0.5),
  };
}

const PASTEL = { gain: 1.5, cap: 0.4, light: 0.87 };
/** A colour's own pastel: the same hue (HSL), fuller (saturation x gain, at most cap) and light, as #RRGGBB. */
export function pastelOf(hex, { gain = PASTEL.gain, cap = PASTEL.cap, light = PASTEL.light } = {}) {
  const [r, g, b] = rgbOf(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const l0 = (max + min) / 2, s0 = d === 0 ? 0 : d / (1 - Math.abs(2 * l0 - 1));
  const c = (1 - Math.abs(2 * light - 1)) * Math.min(cap, s0 * gain), x = c * (1 - Math.abs((h % 2) - 1)), m = light - c / 2;
  const rgb = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h) % 6];
  return `#${rgb.map((v) => hex2((v + m) * 255)).join("")}`;
}
/** The surface under a life stage's drawing, from its own LIGHT primary, and (for the light boxes at night) its deep colours. */
export const stageTile = (s, card) => ({ "--stage-fill": mixHex(card, pastelOf(s.light.primary), 0.42), "--stage-p": s.light.primary, "--stage-a": s.light.accent });

/** The :root tokens (light, then dark by the visitor's system setting) and one [data-stage] rule per life stage. */
export function tokensCss(tokens) {
  const { shape } = tokens;
  const faces = { "--ff-display": shape["--ff-display"], "--ff-body": shape["--ff-body"] };
  const light = { ...palette(tokens.palette.light), ...tokens.scheme.light, ...faces };
  const dark = { ...palette(tokens.palette.dark), ...tokens.scheme.dark };
  const stages = Object.entries(tokens.stages);
  return [
    `:root{color-scheme:light dark;${decls(light)}}`,
    ...stages.map(([k, s]) => `[data-stage="${k}"]{${stageDecls(s.light)}}`),
    `@media (prefers-color-scheme:dark){:root{${decls(dark)}}${stages.map(([k, s]) => `[data-stage="${k}"]{${stageDecls(s.dark)}}`).join("")}}`,
    // the site's own values, after the app's: what both schemes share, then each scheme's bands and tiles
    `:root{${decls(siteFills(tokens))}}`,
    ...stages.map(([k, s]) => `[data-stage="${k}"]{${decls(stageTile(s, tokens.palette.light.card))}}`),
    `@media (prefers-color-scheme:light){:root{${decls(siteLight(tokens))}}}`,
    `@media (prefers-color-scheme:dark){:root{${decls(siteDark(tokens))}}}`,
  ].join("\n");
}

/** The two theme-color values for the browser's own chrome: the header's band in each scheme. */
export const themeColors = (tokens) => ({ light: siteLight(tokens)["--band-plain"], dark: siteDark(tokens)["--band-plain"] });
