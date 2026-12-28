# Solia design taste

Read this before any visual change to the website (`site/`) or the app (`src/`).
It records what the owner has chosen and rejected. `CLAUDE.md` hard rules win over anything here.

## The look
- **Blended, soft, high-end.** Pastel tones that melt into each other, with clear contrast for text. The owner's reference is the original Soft style.
- **Never monotone.** Every card or box needs its own gentle shade or another cue so the eye can separate it from its neighbours.
- **Website: Tinted bands** (owner's choice, 2026-12-25). The owner said of the earlier glowing pastel look: "i like the color scheme but too childish? maybe tone it down more high end, with some seperation between section.?" Three mock-ups were shown and the owner chose B.
  - **By day:** each section is a flat, very pale tinted band with a hard edge, with white between: violet, white, sky, white, blush, white, peach, white, violet. (The front page's round windows add a pale green band after the blush one.) Icons sit in small deep tiles (blue, rose, clay, green, violet).
  - **By night:** the same bands in deep violet, blue, plum and teal, with light boxes and pastel icon tiles. Night must not read as dark, flat or one colour.
  - **Long reading pages** (Library topics, legal) stay mostly white: a tinted band at the top and tinted boxes for what matters, "When to see a clinician" most of all.
  - **Gone from the website:** the full-page pastel wash, frosted glass, glows, gradient icon chips. Do not bring them back.
- **Website: one whole-app phone, in the hero, two round windows on each stage page, and four on the front page** (owner, 2026-12-27 and 28). The owner said: "i would be careful not to show too much of phone interface, otherwise others will rip it." After mock-ups: "no no i liked the circular attached before, i meant the rest of site like "Screens" revealed too much".
  - The front page hero stays as it is: the arc, the five stage drawings and the one phone with the cycle ring.
  - Tried and rejected: three cropped phones in a tinted panel ("i like the pics but that is too many pictures and you made it look like clue, want it to not be simliar"). No phone frames, no coloured rounded panel and no blob shapes in this band.
  - Chosen from mock-ups: a round window. "i like it but dont put sneak peak in there, just image can probably use 2 screens". So each stage page has one flat band with **two round windows and nothing else**: no heading, no text, no entry in "On this page". It has a name and picture descriptions for screen readers.
  - Left: the stage's dial on Home. Right: a part of a different screen (Calendar, Logs, Patterns or Cycles). White rim, and one open line in the hero arc's five hues that runs over the first window and on under the second. On a phone the two stand one above the other.
  - Each window shows about a fifth of its screen or less, never more than 55%. The hidden part must not exist on the site: a window is cropped and rounded as it is captured (`site/shots.mjs` WINDOWS). Never crop a full screenshot with CSS.
  - **The front page has one such band too**, after "What it does" (owner, 2026-12-28: "ok not bad, but maybe a bit more on main page? like few sneak peak of app but not too revealing?"). Four windows, one each from My Cycle (Calendar), Trying to conceive (Logs), Pregnancy (the week ring) and Perimenopause (the cycle timeline), on pale green. No heading, no text, no links. In a row the line runs over and under them in turn; on a phone they stand two by two, smaller, with the line once per pair.
  - The front page shows only windows a stage page already shows, never a new crop, and not the cycle dial, which the hero has.
  - A stage page's band is the stage's own tint, but never violet (My Cycle uses rose, PCOS sky).
  - No "Screens" section, no captions per screen, and no other app screenshot on any page. Features are described in words and icons.
  - The build publishes only the pictures a page uses. Do not add an app screenshot without asking the owner.
- **App:** Aura is the default (owner request 2026-12-20; was Soft). Nine styles stay. Bloom is gone and does not come back.
- **Rejected:** Cream, Bold contrast, heavy saturated blocks, flat grey or single-hue screens.

## Layout and words
- The five app tabs never change. Do not add a sixth.
- Keep screens light: do not hide important things (products, AI, membership), and do not pile everything on one page.
- Website copy is brief. Say what it does, not how it works. Keep the hero phone and the drawings.
- In messages to the owner, use plain words and **bold lead-ins**.

## Motion
- **No Three.js and no GSAP.** The owner saw a live demo of both on 2026-12-17 (3D spheres behind the website headline, staggered entrances, a self-drawing and a 3D cycle ring in the app) and rejected it. Do not propose them again unless the owner raises it.
- On the website nothing moves by itself since the Tinted bands look (2026-12-25): only soft hover changes and smooth scrolling. Anything animated needs a still version under `prefers-reduced-motion: reduce`.
- The site makes no third-party requests, so nothing is ever loaded from another company's server.

## Always
- Colours come from the tokens. UI palettes and data-viz ramps stay separate.
- WCAG AA contrast, 44px targets, visible focus, ARIA kept. Run the axe audit after visual changes.
- Show the owner options side by side before a big visual change, and ask before merging.
