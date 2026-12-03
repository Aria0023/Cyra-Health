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
  ].join("\n");
}

/** The two theme-color values for the browser's own chrome: the paper of each scheme (in dark, the top of the dusk page). */
export const themeColors = (tokens) => ({ light: tokens.palette.light.paper, dark: siteDark(tokens)["--paper"] });
