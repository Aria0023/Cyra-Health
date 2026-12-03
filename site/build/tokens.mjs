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

/* ---- AURORA: the website's dark scheme (design/dark-aurora, 2026-12-03) ----
   Owner, after five rounds of one blue-purple family: "The darker one is monotone and not inspiring". So the dark site is
   night with coloured light in it: a very deep indigo page and six light sources, each a different hue. Nothing is typed
   by hand, and the app itself is unchanged:
   - the page is the app's Aura style after dark (STYLE_SKINS.aura.dark): its indigo paper, card, edge and ink;
   - each light source is one of the app's own palettes (PALETTES, by id): `--au-<hue>-glow` is the palette's light-scheme
     primary (deep and saturated: the glow fields and the glass tints) and `--au-<hue>-lit` its dark-scheme primary (a
     pastel: hairline edges, icon chips, small coloured words);
   - quiet text is Aura's own, moved toward its ink so it keeps AA over the glows (e2e/site-axe.spec.mjs measures it);
   - each life-stage card is glass in its own stage's colours. Trying to conceive shares My Cycle's palette in the app, so
     its glass takes the peach and sky of that stage's second palette (Sky & Peach): five cards, five colours.
   UI palettes only: no data-viz ramp. site/css/site.css decides where each light falls. */
export const AURORA = { violet: "lilac", rose: "rose", teal: "seafoam", sky: "sky", apricot: "apricot", lavender: "lavender" };
export const AURORA_SOFT = 0.6;
/** The glass of one life-stage card: its lead and companion (deep) and the pastel of its edge. */
export function stageGlass(tokens, key) {
  if (key === "ttc") { const p = tokens.palettes.sky; return { "--hue-p": p.light.accent, "--hue-a": p.light.primary, "--lit": p.dark.accent }; }
  const s = tokens.stages[key];
  return { "--hue-p": s.light.primary, "--hue-a": s.light.accent, "--lit": s.dark.primary };
}
/** The site's own dark surfaces and lights, all from the app's tokens. */
export function siteDark(tokens) {
  const night = tokens.aura.dark;
  return {
    "--paper": night["--paper"], "--card": night["--card"], "--edge": night["--edge"], "--ink": night["--ink"],
    "--soft": mixHex(night["--soft"], night["--ink"], AURORA_SOFT),
    // the base palette's light-scheme primary and accent: deeper and more saturated, for tinting dark surfaces
    "--hue-p": tokens.palette.light.primary, "--hue-a": tokens.palette.light.accent,
    ...Object.fromEntries(Object.entries(AURORA).flatMap(([hue, id]) => { const p = tokens.palettes[id]; return [[`--au-${hue}-glow`, p.light.primary], [`--au-${hue}-lit`, p.dark.primary]]; })),
  };
}
/* ---- end of AURORA ---- */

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
    // AURORA: the site's own night over the app's dark tokens, and each life-stage card's glass
    `@media (prefers-color-scheme:dark){:root{${decls(siteDark(tokens))}}${stages.map(([k]) => `[data-stage="${k}"]{${decls(stageGlass(tokens, k))}}`).join("")}}`,
  ].join("\n");
}

/** The two theme-color values for the browser's own chrome: the paper of each scheme. */
export const themeColors = (tokens) => ({ light: tokens.palette.light.paper, dark: siteDark(tokens)["--paper"] });
