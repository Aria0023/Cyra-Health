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
const DARK_LIFT = { paper: 0.2, card: 0.21, edge: 0.26 };
const WASH_GAIN = 5.5;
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
  ].join("\n");
}

/** The two theme-color values for the browser's own chrome: the paper of each scheme. */
export const themeColors = (tokens) => ({ light: tokens.palette.light.paper, dark: siteDark(tokens)["--paper"] });
