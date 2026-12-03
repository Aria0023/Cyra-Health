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
/** The colour of one of the app's washes ("rgba(220,110,60,.36)"), without its strength, as #RRGGBB. */
export const washHex = (rgba) => `#${String(rgba).match(/\d+/g).slice(0, 3).map((n) => hex2(Number(n))).join("")}`;

/* ==== EVENING SKY: the website's dark scheme (design/dark-sunset; owner, 2026-12-03: "The darker one is monotone and
   not inspiring") ====
   The page is a sky after sunset: deep indigo at the top, through violet and magenta-rose, to a warm plum with an ember
   glow at the bottom, so every section has a different colour behind it. Cards are darker glass panels with light edges.
   Nothing is typed by hand. Every value is one of the app's own UI colours or a mix of two of them:
     the night    the app's dark paper (PALETTES, every palette's dark `paper`)
     the sky      five of the app's deeper colours, each at a share over the night (EVENING.sky)
     the glow     the Sunset style's own orange wash (STYLE_SKINS.sunset.dark)
     the hues     four more palettes' pastel dark-scheme primaries for light marks on dark, and the same palettes'
                  deeper light-scheme primaries for the light inside dark glass (--sky / --sky-deep and so on, named
                  by palette id), beside the brand's own two (--primary / --hue-p, --accent / --hue-a)
   UI palette and style tokens only: no data-viz ramp. The app itself is unchanged. */
export const EVENING = Object.freeze({
  // the sky, from the top of the page down: the share of an app colour over the night (which colour: siteDark below)
  sky: Object.freeze({ "--eve-1": 0.56, "--eve-2": 0.56, "--eve-3": 0.62, "--eve-4": 0.55, "--eve-5": 0.62 }),
  card: 0.2, // the brand's periwinkle in a solid dark surface (the skip link, a quiet button)
  soft: 0.75, // quiet text moves this far toward the ink, to keep AA on the sky
  // the hues, by palette id: its dark-scheme primary as --<id>, its light-scheme primary as --<id>-deep
  hues: Object.freeze(["sky", "lilac", "seafoam", "apricot"]),
});
/** The site's own dark tokens, derived from the app's. */
export function siteDark(tokens) {
  const p = tokens.palette, P = tokens.palettes, S = tokens.skins;
  const night = p.dark.paper;
  // deep indigo: the brand's periwinkle; violet: the Sunset style's violet wash; magenta-rose: the Aura style's accent;
  // warm plum, deeper then fuller: the Sunset style's rose wash
  const from = { "--eve-1": p.light.primary, "--eve-2": washHex(S.sunset.dark["--wash-c"]), "--eve-3": S.aura.light["--accent"], "--eve-4": washHex(S.sunset.dark["--wash-b"]), "--eve-5": washHex(S.sunset.dark["--wash-b"]) };
  const sky = Object.fromEntries(Object.entries(EVENING.sky).map(([k, share]) => [k, mixHex(night, from[k], share)]));
  const hues = Object.fromEntries(EVENING.hues.flatMap((id) => [[`--${id}`, P[id].dark.primary], [`--${id}-deep`, P[id].light.primary]]));
  return {
    "--card": mixHex(night, p.light.primary, EVENING.card), "--soft": mixHex(p.dark.soft, p.dark.ink, EVENING.soft),
    // --paper stays the app's dark paper (the text on a filled button); the page itself is the sky over the night
    "--night": night, ...sky, "--eve-glow": washHex(S.sunset.dark["--wash-a"]),
    // the brand palette's light-scheme primary and accent: deeper and more saturated, for the light inside dark glass
    "--hue-p": p.light.primary, "--hue-a": p.light.accent,
    ...hues,
  };
}
/* ==== end of EVENING SKY ==== */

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
    // each life-stage card is lit with its own stage's deeper (light-scheme) colours
    `@media (prefers-color-scheme:dark){:root{${decls(siteDark(tokens))}}${stages.map(([k, s]) => `[data-stage="${k}"]{--hue-p:${s.light.primary};--hue-a:${s.light.accent}}`).join("")}}`,
  ].join("\n");
}

/** The two theme-color values for the browser's own chrome: the light paper, and in dark the top of the evening sky. */
export const themeColors = (tokens) => ({ light: tokens.palette.light.paper, dark: siteDark(tokens)["--eve-1"] });
