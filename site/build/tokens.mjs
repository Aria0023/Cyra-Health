/* The website's colours and faces, generated from the app's own tokens (src/lib/constants.js, read by app-data.mjs):
   the default Soft style's palette (Periwinkle & Rose, the brand's colour), its light and dark scheme tokens, the type
   faces, and each life stage's own palette for its illustration. site/css/site.css uses these variables and holds no
   colour of its own (src/lib/site.test.mjs scans it). UI palette tokens only: no data-viz ramp is used on the site.
   Pure: no imports. */

const decls = (o) => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(";");
const palette = (p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [`--${k}`, v]));
const stageDecls = (s) => `--primary:${s.primary};--accent:${s.accent}`;

/* The website's dark scheme, a little lighter and less flat than the app's (owner, 2026-12-02: "too dark and monotone").
   Nothing is typed by hand: paper, card and edge are the app's dark tokens mixed toward its own dark primary, and the
   three washes across the top of the page are the app's washes at a stronger strength. The app itself is unchanged. */
const DARK_LIFT = { paper: 0.05, card: 0.24, edge: 0.3 };
const WASH_GAIN = 3;
const SOFT_LIFT = 0.75;
const hex2 = (n) => Math.round(n).toString(16).padStart(2, "0").toUpperCase();
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** `amount` of `toward` mixed into `base` (both #RRGGBB), as #RRGGBB. */
export const mixHex = (base, toward, amount) => { const a = rgbOf(base), b = rgbOf(toward); return `#${a.map((v, i) => hex2(v + (b[i] - v) * amount)).join("")}`; };
const stronger = (rgba) => String(rgba).replace(/([\d.]+)\)$/, (_, a) => `${Math.min(0.4, Number(a) * WASH_GAIN).toFixed(2).replace(/^0/, "")})`);
/** The site's own dark surfaces, derived from the app's dark tokens. */
export function siteDark(tokens) {
  const p = tokens.palette.dark, sc = tokens.scheme.dark;
  return {
    "--paper": mixHex(p.paper, p.primary, DARK_LIFT.paper), "--card": mixHex(p.card, p.primary, DARK_LIFT.card), "--edge": mixHex(sc["--edge"], p.primary, DARK_LIFT.edge),
    // quiet text moves toward the ink by the same step, so it keeps AA contrast on the lighter surfaces
    "--soft": mixHex(p.soft, p.ink, SOFT_LIFT),
    // the palette's light-scheme primary and accent: deeper and more saturated, for tinting dark surfaces
    "--hue-p": tokens.palette.light.primary, "--hue-a": tokens.palette.light.accent,
    "--wash-a": stronger(sc["--wash-a"]), "--wash-b": stronger(sc["--wash-b"]), "--wash-c": stronger(sc["--wash-c"]),
  };
}

/* ==== LIGHT, "Colour blocks" (design/light-bold; owner, 2026-12-03: "I like the lighter version but make more lively") ====
   The website's light scheme: every section is a full-width band in one of the app's own light tints at real strength, with
   white cards on it. Nothing is typed by hand. A band is an app tint pushed BAND_GAIN times as far from the white card as the
   app has it (the blue --tint-mind, the lavender --tint-body, the peach --tint-patterns). The app has no rose or mint tint,
   so those two are made the way its own are: the hue of its rose (--accent) and of its soft teal (the Menopause palette),
   at the lightness and saturation its three tints share (their mean), then pushed by the same gain. Quiet text moves a step
   toward the ink so it keeps AA on the bands. The solid colours (chips, card tops, header strips) are the app's light
   palette tones themselves: periwinkle and rose (--primary, --accent), the soft teal (--c-sea), the lavender (--c-iris),
   apricot and sky. (No token is named after a CSS colour keyword: src/lib/site.test.mjs reads such a name as a literal.) */
const BAND_GAIN = 2.6;
const SOFT_INK = 0.3;
const MINT_CALM = 0.7; // a cyan hue reads louder than the others at the same numbers, so the mint keeps this share of the saturation
/** `base` moved `gain` times as far as `tint` is from it (both #RRGGBB), each channel kept within 0..255, as #RRGGBB. */
export const gainHex = (base, tint, gain) => { const a = rgbOf(base), b = rgbOf(tint); return `#${a.map((v, i) => hex2(Math.max(0, Math.min(255, v + (b[i] - v) * gain)))).join("")}`; };
/** [hue 0..360, saturation 0..1, lightness 0..1] of #RRGGBB. */
export function hslOf(hex) {
  const [r, g, b] = rgbOf(hex).map((v) => v / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  if (!d) return [0, 0, l];
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, d / (1 - Math.abs(2 * l - 1)), l];
}
/** #RRGGBB of a hue, saturation and lightness. */
export function hslHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return `#${[r, g, b].map((v) => hex2((v + m) * 255)).join("")}`;
}
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** A tint for a colour the app has none for: that colour's hue, at the mean saturation and lightness of the tints it does have. */
export const tintLike = (hex, tints, calm = 1) => { const t = tints.map(hslOf); return hslHex(hslOf(hex)[0], mean(t.map((x) => x[1])) * calm, mean(t.map((x) => x[2]))); };
/** The site's own light surfaces and extra hues, derived from the app's light tokens. */
export function siteLight(tokens) {
  const p = tokens.palette.light, sc = tokens.scheme.light, st = tokens.stages;
  const tints = [sc["--tint-mind"], sc["--tint-body"], sc["--tint-patterns"]];
  const rose = tintLike(p.accent, tints), mint = tintLike(st.meno.light.primary, tints, MINT_CALM);
  const band = (tint) => gainHex(p.card, tint, BAND_GAIN);
  return {
    "--band-sky": band(sc["--tint-mind"]), "--band-lilac": band(sc["--tint-body"]), "--band-peach": band(sc["--tint-patterns"]),
    "--tint-rose": rose, "--tint-mint": mint, "--band-blush": band(rose), "--band-mint": band(mint),
    "--soft": mixHex(p.soft, p.ink, SOFT_INK),
    "--c-sea": st.meno.light.primary, "--c-iris": st.peri.light.primary, "--c-apricot": tokens.hues.apricot, "--c-sky": tokens.hues.sky,
  };
}
/* ==== end LIGHT, "Colour blocks" ==== */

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
    // each life-stage card is tinted with its own stage's deeper (light-scheme) colours
    `@media (prefers-color-scheme:dark){:root{${decls(siteDark(tokens))}}${stages.map(([k, s]) => `[data-stage="${k}"]{--hue-p:${s.light.primary};--hue-a:${s.light.accent}}`).join("")}}`,
    // LIGHT, "Colour blocks": the band colours and the extra hues, in the light scheme only
    `@media (prefers-color-scheme:light){:root{${decls(siteLight(tokens))}}}`,
  ].join("\n");
}

/** The two theme-color values for the browser's own chrome: what the top of the page shows in each scheme (the header's
    band in light, the paper in dark). */
export const themeColors = (tokens) => ({ light: siteLight(tokens)["--band-sky"], dark: siteDark(tokens)["--paper"] });
