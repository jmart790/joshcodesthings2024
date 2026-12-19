# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Mega Man X-themed personal portfolio site ("joshcodesthings"). Each portfolio section (work history, art gallery, about, personal projects, jukebox) is styled as a game "stage" guarded by a boss character. Currently a desktop-first POC; responsive support is being added incrementally.

This is **not a Nuxt app** (it once was named `nuxt-app`). It is a plain Vue 3 + TypeScript + Vite SPA using vue-router. There is no file-based routing — routes are declared manually in `src/router/index.ts`, with each page's title, description and hidden heading in `src/router/pages.ts`. The build's `pagePreviews` plugin (vite.config.ts) writes a copy of `index.html` per page with those in its `<head>` (`dist/about-josh.html`, ...) so shared links preview the right page; add a page to `PAGES` and it gets one.

## Commands

```bash
npm install        # install dependencies
npm run dev        # Vite dev server (defaults to http://localhost:5173)
npm run build      # production build
npm run preview    # preview the production build
npm run typecheck  # vue-tsc for src/, tsc for vite.config.ts
npm run lint       # ESLint (correctness rules only, no formatting)
npm test           # Vitest (happy-dom), tests live next to the code as *.test.ts
```

There is no CI; run these before pushing. Tests cover the unlock logic in `src/state/`.

## Gotchas

- `vite.config.ts` is the only Vite config. `tsconfig.node.json` type-checks it with `noEmit`, so don't run `tsc -b` expecting output (an old compiled `vite.config.js` used to shadow it).
- All animations are hand-written CSS (`@keyframes`, transitions, 3D transforms) in scoped SFC styles; there's no animation library. The shared Mega Man X beam-in (`.beam-streak` and the `beam` / `materialize` keyframes) and the site's `--ease-out` curve live in `src/styles/beam.css`. Animations off sets `html.no-motion` (see `settings.ts`); App.vue's global rule makes every animation land at its end state.
- CSS custom properties can't be used inside `@media` queries, so shared breakpoints are only *documented* in `src/styles/breakpoints.css` — component styles hard-code the pixel values. When adding responsive rules, mirror those values (desktop-lg 1600px, desktop 1200px, tablet 720px, mobile 420px, short-screen 620px height).

## Architecture

- **Entry**: `src/main.ts` → `src/App.vue`, which wraps `<router-view />` in `src/layouts/default.vue` (the retro green-grid background). Fonts ('Press Start 2P' for pixel text, 'Saira' for body text) are served from `public/fonts/` and declared and preloaded in `index.html`, and `main.ts` waits for them (and the first page's code, which loads alongside) before mounting so intros never play in a fallback font.
- **Routing**: `src/router/index.ts` holds the manual route table with lazy-loaded pages from `src/pages/`. It also owns two hooks central to the site's game mechanic:
  - `beforeEach` blocks `/mystery` (Mosh Man's stage) unless unlocked, redirecting to `/stage-select`.
  - `afterEach` calls `recordVisitedPage` to track stage-completion progress.
- **State**: module-level Vue `ref`s in `src/state/` (no Pinia/Vuex), persisted to `localStorage`: `progress.ts` (`jct-progress`, stage visits and the Mosh Man unlock), `achievements.ts` (`jct-achievements`, trophies and their toasts; saved only while the Save trophies setting is on), `settings.ts` (`jct-settings`, sound, music, animations, effects and music volumes, save trophies; music and sound start off on every load and aren't restored; `welcomed` is per page load, so the home page's welcome popup asks on every load that starts there), and `sfx.ts` (`playSfx`, the sound effects in `public/sfx/`, plus each page's looping song from `public/music/`, keyed by route in `MUSIC`; the WAV masters there are gitignored, the site serves the `.m4a` afconvert makes from each; nothing downloads until Sound or Music is switched on). Mosh Man unlocks either by visiting all five `REQUIRED_MOSHMAN_PAGES` or by entering the correct code on `/password` (which calls `unlockMoshman()`). `src/pages/stage-select.vue` reads `moshmanUnlocked` to enable/disable his slot in the character slider.
- **Content as code**: page content lives in plain TS modules — `src/constants/characters.ts` (boss roster: name, image, target route, lore text), `src/constants/galleryImages.ts`, `src/data/projects.ts`, `src/data/workHistoryData.ts`. Images are referenced by absolute path into `public/` (e.g. `/computerman.webp`).
- **Components**: organized by the page they belong to (`src/components/stage-select/`, `art-gallery/`, `jukebox/`, etc.), plus `src/components/shared/` for the retro UI kit reused across pages — `RetroButton`, `RetroTitle`, `RetroScroll`, `DialogCard`, `ScrambleText`, `TypeWriter`, `PixelArrowDown`, `SettingsControls`, `SoundToggle`, `AchievementToast`, `SphereGrid` (the turning canvas grid: a ball seen from outside behind every page, set in `layouts/default.vue`, and the inside view on stage select).

## Conventions

- SFCs use `<script setup lang="ts">` with type-only `defineProps<{...}>()`, and `<style scoped>` — no CSS frameworks or preprocessors.
- The `@` alias maps to `src/` (configured in both Vite config and `tsconfig.json`), though most existing imports use relative paths.
- Heavy use of CSS variables within components for tuning animations/layout (rotation, scale, positioning) — recent work adjusts these per-breakpoint rather than restructuring markup.
- Visual style: pixel/retro aesthetic — gradient-filled text via `background-clip: text`, step-end blink animations, drop-shadow "pixel" borders. Match this style when adding UI.
