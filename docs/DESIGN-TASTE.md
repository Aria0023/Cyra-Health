# Solia design taste

Read this before any visual change to the website (`site/`) or the app (`src/`).
It records what the owner has chosen and rejected. `CLAUDE.md` hard rules win over anything here.

## The look
- **Blended, soft, high-end.** Pastel tones that melt into each other, with clear contrast for text. The owner's reference is the original Soft style.
- **Never monotone.** Every card or box needs its own gentle shade or another cue so the eye can separate it from its neighbours.
- **Website by day:** Pastel glow (pastel mesh, frosted cards, gradient icon chips).
- **Website by night:** Dusk with light cards (periwinkle-violet into rose-plum page, light cards). Night must not read as dark, flat or one colour.
- **App:** Soft is the default. Nine styles stay. Bloom is gone and does not come back.
- **Rejected:** Cream, Bold contrast, heavy saturated blocks, flat grey or single-hue screens.

## Layout and words
- The five app tabs never change. Do not add a sixth.
- Keep screens light: do not hide important things (products, AI, membership), and do not pile everything on one page.
- Website copy is brief. Say what it does, not how it works. Keep the images.
- In messages to the owner, use plain words and **bold lead-ins**.

## Motion (GSAP, Three.js)
- Motion supports meaning: an entrance, a number counting up, a tap that answers back. No motion for decoration alone inside the app.
- Everything animated must have a still version under `prefers-reduced-motion: reduce`, and must not block reading or tapping.
- 3D is for the website's first screen only unless the owner says otherwise. It must pause when off screen and the page must read fine without it.
- Libraries are bundled into our own files. Never load them from another company's server (the site makes no third-party requests).
- Neither library is in the product until the owner approves it after seeing the demo. Adding one is a new dependency and needs a yes.
- Budget: the website's first screen should stay fast on a mid-range phone. Measure the size before and after, and report it.

## Always
- Colours come from the tokens. UI palettes and data-viz ramps stay separate.
- WCAG AA contrast, 44px targets, visible focus, ARIA kept. Run the axe audit after visual changes.
- Show the owner options side by side before a big visual change, and ask before merging.
