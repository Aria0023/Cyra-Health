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

/* ---- LIGHT-STAGES begin (design/light-stages, "Five-stage rainbow"; owner, 2026-12-03: "I like the lighter version but
   make more lively"). The light website wears the five life stages from top to bottom. Nothing is typed by hand: every
   value is one of the app's LIGHT colours (src/lib/constants.js PALETTES, the LIGHT primary and accent of a UI palette) or
   the app's light wash at full strength (SCHEME_TOKENS.light --wash-a/b/c are these three colours at 6%; site.css mixes
   them back into the card, so the page shows the app's own lavender, sky and pink, only stronger).
     --h-cycle / -2   My Cycle: Periwinkle & Rose (the brand's colour)
     --h-ttc / -2     Trying to conceive: Sky & Peach, the second palette the app offers the cycle stages, so the five
                      stage cards are five colours (in the app both cycle stages open in Periwinkle & Rose)
     --h-preg / -2    Pregnant: Rose & Lavender
     --h-peri / -2    Perimenopause: Lavender & Sky
     --h-meno / -2    Menopause & beyond: Soft Teal & Lilac
     --h-apricot, --h-lilac   Apricot & Sky and Lilac & Sage, for the pricing section
   Data-viz colours (RAMPS, SOFT_RAMP, FAMILIES) are never read here. */
/** An rgba() wash as the same colour at full strength, #RRGGBB. */
export const solidHex = (rgba) => { const m = String(rgba).match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/); if (!m) throw new Error(`[solia] not an rgb colour: ${rgba}`); return `#${m.slice(1, 4).map((n) => hex2(Number(n))).join("")}`; };
/** The light site's own tokens: the stage hues and the three bloom colours. */
export function siteLight(tokens) {
  const st = tokens.stages, h = tokens.hues, sc = tokens.scheme.light;
  const pair = (name, p) => ({ [`--h-${name}`]: p.primary, [`--h-${name}-2`]: p.accent });
  return {
    ...pair("cycle", st.cycle.light), ...pair("ttc", h.sky), ...pair("preg", st.preg.light), ...pair("peri", st.peri.light), ...pair("meno", st.meno.light),
    "--h-apricot": h.apricot.primary, "--h-lilac": h.lilac.primary,
    "--bloom-a": solidHex(sc["--wash-a"]), "--bloom-b": solidHex(sc["--wash-b"]), "--bloom-c": solidHex(sc["--wash-c"]),
  };
}
/* ---- LIGHT-STAGES end ---- */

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
    // LIGHT-STAGES: the light site's stage hues and bloom colours
    `@media (prefers-color-scheme:light){:root{${decls(siteLight(tokens))}}}`,
  ].join("\n");
}

/** The two theme-color values for the browser's own chrome: the paper of each scheme. */
export const themeColors = (tokens) => ({ light: tokens.palette.light.paper, dark: siteDark(tokens)["--paper"] });
