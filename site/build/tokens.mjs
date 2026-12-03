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

/* ==== dark-jewel (design option "Jewel cards", 2026-12-03) ====
   The website's dark scheme (owner, 2026-12-03: "The darker one is monotone and not inspiring"; earlier: "each box should
   have a distinct shade"). The page is a calm neutral near-black and the colour lives in the boxes: every card is a gem,
   each a different one from its neighbours. Nothing is typed by hand: the page is the app's own Mono dark greys, and a
   gem is a hue the app already owns as a pair (site/build/app-data.mjs GEMS): its deeper light-scheme tone for the
   surface, its lighter dark-scheme tone for the rim and the icon chips. site/css/site.css mixes them; the one generated
   value is the quiet text, moved toward the ink. The app itself is unchanged. */
export const GEM_NAMES = ["sapphire", "amethyst", "ruby", "emerald", "amber"];
const SOFT_LIFT = 0.4;
const gemDecls = (g) => `--gem:${g.deep};--gem-lit:${g.lit}`;
/** The site's own dark tokens: the neutral page, the quiet text, white for the words on a gem, and the five gems. */
export function siteDark(tokens) {
  const p = tokens.palette.dark, j = tokens.jewel;
  return {
    "--paper": j.neutral["--paper"], "--card": j.neutral["--card"], "--edge": j.neutral["--edge"],
    // quiet text moves toward the ink: easier to read on the near-black page, and still plainly the second voice
    "--soft": mixHex(p.soft, p.ink, SOFT_LIFT),
    "--gem-ink": j.white,
    ...Object.fromEntries(GEM_NAMES.flatMap((n) => [[`--${n}`, j.gems[n].deep], [`--${n}-lit`, j.gems[n].lit]])),
  };
}
/** One rule per life stage: the gem its card is cut from (its own stage colour). */
export const stageGems = (tokens) => Object.entries(tokens.jewel.stages).map(([k, g]) => `[data-stage="${k}"]{${gemDecls(g)}}`).join("");
/* ==== end dark-jewel ==== */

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
    // dark-jewel: the site's own dark tokens, and each life-stage card's gem
    `@media (prefers-color-scheme:dark){:root{${decls(siteDark(tokens))}}${stageGems(tokens)}}`,
  ].join("\n");
}

/** The two theme-color values for the browser's own chrome: the paper of each scheme. */
export const themeColors = (tokens) => ({ light: tokens.palette.light.paper, dark: siteDark(tokens)["--paper"] });
