# Solia design taste

Read this before any visual change to the website (`site/`) or the app (`src/`).
It records what the owner has chosen and rejected. `CLAUDE.md` hard rules win over anything here.

## The look
- **Blended, soft, high-end.** Pastel tones that melt into each other, with clear contrast for text. The owner's reference is the original Soft style.
- **Never monotone.** Every card or box needs its own gentle shade or another cue so the eye can separate it from its neighbours.
- **Website by day:** Pastel glow (pastel mesh, frosted cards, gradient icon chips).
- **Website by night:** Dusk with light cards (periwinkle-violet into rose-plum page, light cards). Night must not read as dark, flat or one colour.
- **App:** Aura is the default (owner request 2026-12-20; was Soft). Nine styles stay. Bloom is gone and does not come back.
- **Rejected:** Cream, Bold contrast, heavy saturated blocks, flat grey or single-hue screens.

## Layout and words
- The five app tabs never change. Do not add a sixth.
- Keep screens light: do not hide important things (products, AI, membership), and do not pile everything on one page.
- Website copy is brief. Say what it does, not how it works. Keep the images.
- In messages to the owner, use plain words and **bold lead-ins**.

## Motion
- **No Three.js and no GSAP.** The owner saw a live demo of both on 2026-12-17 (3D spheres behind the website headline, staggered entrances, a self-drawing and a 3D cycle ring in the app) and rejected it. Do not propose them again unless the owner raises it.
- Keep the gentle CSS motion the website already has. Anything animated needs a still version under `prefers-reduced-motion: reduce`.
- The site makes no third-party requests, so nothing is ever loaded from another company's server.

## Always
- Colours come from the tokens. UI palettes and data-viz ramps stay separate.
- WCAG AA contrast, 44px targets, visible focus, ARIA kept. Run the axe audit after visual changes.
- Show the owner options side by side before a big visual change, and ask before merging.
