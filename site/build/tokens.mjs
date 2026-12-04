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

/* ---- dark-dusk: the website's dark scheme, "Dusk with light cards" (owner, 2026-12-03: "I like the lighter version but
   make more lively. The darker one is monotone and not inspiring"). The dark scheme is the light one at night: a
   mid-deep saturated page that flows from periwinkle-violet at the top to rose-plum at the foot, with LIGHT cards on it.
   Nothing is typed by hand. The page's four stops are blends of the app's own light-scheme primaries (Periwinkle,
   Lavender, Rose: the colours of My Cycle, Perimenopause and Pregnancy), each mixed a step toward the app's light ink so
   the page stays deep at night; text on the page is the app's white and its dark-scheme ink; inside a card the app's light tokens come
   back (--day-*), so text there is dark on light; and each of six app palettes arrives as a pair, its deep light-scheme
   primary (--<id>-deep) and its pastel dark-scheme primary (--<id>-pastel), for the pastel cards and icon circles.
   The app itself is unchanged. ---- */
export const DUSK = Object.freeze({ deepen: 0.16, violet: 0.5, plum: 0.45, rose: 0.8 });
/** The four stops of the page, top to foot: periwinkle-violet, violet, plum, rose-plum. */
export function duskStops(tokens) {
  const ink = tokens.palette.light.ink, periwinkle = tokens.palette.light.primary, lavender = tokens.stages.peri.light.primary, rose = tokens.stages.preg.light.primary;
  const deep = (c) => mixHex(c, ink, DUSK.deepen);
  return [deep(mixHex(periwinkle, lavender, DUSK.violet)), deep(lavender), deep(mixHex(lavender, rose, DUSK.plum)), deep(mixHex(lavender, rose, DUSK.rose))];
}
/** The site's dark scheme: the dusk page, light text on it, and the app's light tokens for the cards. */
export function siteDark(tokens) {
  const L = tokens.palette.light, D = tokens.palette.dark, dusk = duskStops(tokens);
  return {
    "--dusk-1": dusk[0], "--dusk-2": dusk[1], "--dusk-3": dusk[2], "--dusk-4": dusk[3], "--paper": dusk[0],
    // on the page: white ink, the app's dark-scheme ink for quiet text, white for the filled button and the focus ring
    "--ink": L.card, "--soft": D.ink, "--line": D.soft, "--primary": L.card, "--card": L.card,
    // in a card: the app's light scheme again
    "--day-ink": L.ink, "--day-soft": L.soft, "--day-line": L.line, "--day-paper": L.paper, "--day-edge": tokens.scheme.light["--edge"], "--day-primary": L.primary, "--day-accent": L.accent,
    // the deepest shade, for shadows under the cards: the app's dark paper
    "--night": D.paper,
    ...Object.fromEntries(Object.entries(tokens.hues).flatMap(([id, h]) => [[`--${id}-deep`, h.light], [`--${id}-pastel`, h.dark]])),
  };
}
/* each life-stage card: its own stage's deep colours for its drawing and its pastel ones for its surface */
const duskStage = (s) => `--hue-p:${s.light.primary};--hue-a:${s.light.accent};--pastel-p:${s.dark.primary};--pastel-a:${s.dark.accent}`;
/* ---- end dark-dusk ---- */

/* ---- design/light-glow: the website's light scheme, "Pastel glow" (owner, 2026-12-03: "I like the lighter version but
   make more lively") ----
   Nothing is typed by hand: every value is one the app's own gradient styles already use in LIGHT (constants.js
   STYLE_SKINS aura / sky / blush / mint / sunset, read by app-data.mjs). The page's pastel mesh is painted with their
   washes, the glass cards carry their frosted-card shadow, the icon chips are their gradient icon circles, and the glow
   under a card is the light end of one of those circles. Quiet text moves toward the ink, so it keeps AA on the deepest
   pastel of the mesh. The app itself is unchanged, and so is the dark scheme. */
const LIGHT_SOFT = 0.3;
const PASTEL = { gain: 1.5, cap: 0.62, light: 0.87 };
const ICO = ["iris", "rose", "sky", "sun", "mint"]; // the five icon circles, by hue: --ico-0 … --ico-4
const hexes = (v) => String(v).match(/#[0-9a-fA-F]{6}\b/g) || [];
/** A colour's own pastel: the same hue (HSL), fuller (saturation x gain, at most cap) and light, as #RRGGBB. A life-stage
    card is lit by the pastel of its own stage colours, so the tint stays clean beside the mesh instead of greying. */
export function pastelOf(hex, { gain = PASTEL.gain, cap = PASTEL.cap, light = PASTEL.light } = {}) {
  const [r, g, b] = rgbOf(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const l0 = (max + min) / 2, s0 = d === 0 ? 0 : d / (1 - Math.abs(2 * l0 - 1));
  const c = (1 - Math.abs(2 * light - 1)) * Math.min(cap, s0 * gain), x = c * (1 - Math.abs((h % 2) - 1)), m = light - c / 2;
  const rgb = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h) % 6];
  return `#${rgb.map((v) => hex2((v + m) * 255)).join("")}`;
}
/** The two pastels a life stage's card is lit by, from its LIGHT primary and accent. */
export const stageLight = (s) => ({ "--stage-lit": pastelOf(s.light.primary), "--stage-lit-2": pastelOf(s.light.accent) });
/** The site's own light values, taken from the app's light gradient styles. */
export function siteLight(tokens) {
  const p = tokens.palette.light, { aura, sky, blush, mint, sunset } = tokens.skins;
  return {
    "--soft": mixHex(p.soft, p.ink, LIGHT_SOFT),
    // the mesh: washes of the five gradient styles (lilac, sky and peach are Aura's own three)
    "--glow-lilac": aura["--wash-a"], "--glow-sky": aura["--wash-b"], "--glow-peach": aura["--wash-c"],
    "--glow-blush": blush["--wash-b"], "--glow-honey": blush["--wash-c"], "--glow-iris": sunset["--wash-c"], "--glow-mint": mint["--wash-a"], "--glow-mist": sky["--wash-b"], "--glow-peri": sky["--wash-c"],
    // the fuller domain tints of the gradient styles, for the top of a glass card
    "--pastel-sky": aura["--tint-mind"], "--pastel-blush": aura["--tint-body"], "--pastel-peach": aura["--tint-patterns"], "--pastel-lilac": aura["--tint-you"],
    // the gradient icon circles, their ink and their shadow, and the frosted card's shadow
    ...Object.fromEntries(ICO.map((_, i) => [`--ico-${i}`, aura[`--ico-${i}`]])), "--ico-ink": aura["--ico-ink"], "--sh-ico": aura["--sh-ico"], "--sh-glow": aura["--sh-card"],
    // the light end of each icon circle: the colour of a glow
    ...Object.fromEntries(ICO.map((name, i) => [`--lit-${name}`, hexes(aura[`--ico-${i}`])[0]])),
    // the gradient styles' own primaries (each AA under white text), for a filled gradient
    "--hue-iris": aura["--primary"], "--hue-blush": blush["--primary"],
  };
}
/** The colour at the top of the light mesh, for the browser's own chrome: the wash there (Sunset's lavender), at half its
    strength, over the card colour. */
export function meshTop(tokens) {
  const [r, g, b, a] = String(siteLight(tokens)["--glow-iris"]).match(/[\d.]+/g).map(Number);
  return mixHex(tokens.palette.light.card, `#${[r, g, b].map(hex2).join("")}`, a / 2);
}
/* ---- end design/light-glow ---- */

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
    // dark-dusk: the dusk page and the light cards' tokens, then each life-stage card's own colours
    `@media (prefers-color-scheme:dark){:root{${decls(siteDark(tokens))}}${stages.map(([k, s]) => `[data-stage="${k}"]{${duskStage(s)}}`).join("")}}`,
    // design/light-glow: the light scheme's own values, after the app's (so they win in light only)
    `@media (prefers-color-scheme:light){:root{${decls(siteLight(tokens))}}${stages.map(([k, s]) => `[data-stage="${k}"]{${decls(stageLight(s))}}`).join("")}}`,
  ].join("\n");
}

/** The two theme-color values for the browser's own chrome: in dark the site's paper; in light (design/light-glow) the top of
    the pastel mesh, which is its first wash at half strength over the card colour. */
export const themeColors = (tokens) => ({ light: meshTop(tokens), dark: siteDark(tokens)["--paper"] });
