# Josh Codes Things

The portfolio of Joshua Martinez, a senior front end developer, built as a Mega Man X style game. Live at [joshcodesthings.com](https://joshcodesthings.com).

Each section of the portfolio is a stage guarded by a boss: work history, art gallery, about, personal projects and a jukebox, plus a hidden stage with a game of Pong. Along the way there are trophies to earn, a password screen, sound effects and an opening animation on every page.

## Stack

- Vue 3 with `<script setup>` and TypeScript
- Vite
- vue-router (routes declared by hand in `src/router/index.ts`)
- Hand-written CSS for every animation (no animation or UI library)
- Vitest and ESLint

No backend: progress, trophies and settings are saved in the browser's local storage.

## Getting started

```bash
npm install
npm run dev
```

The dev server runs at http://localhost:5173.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check the app and the Vite config |
| `npm run lint` | ESLint (correctness rules, not formatting) |
| `npm test` | Vitest |

Run the type check, lint and tests before pushing; there's no CI.

## Project layout

```
src/
  pages/          one component per route (stages, options, password, Pong)
  components/     grouped by the page they belong to; shared/ holds the retro UI kit
  router/         the route table and pages.ts (each page's title and description)
  state/          progress, trophies, settings and sound effects
  constants/      boss roster and gallery images
  data/           projects, work history and resume content
  styles/         breakpoints, the shared beam-in animation
public/           images, demo videos, sound effects, sitemap
```

## Link previews

The build writes a copy of `index.html` for each page (`about-josh.html` and so on) with that page's title, description and URL in its `<head>`, from `src/router/pages.ts`. Links shared on LinkedIn, Slack and similar sites then preview the right page. Static hosts such as Netlify and GitHub Pages serve `/about-josh` from `about-josh.html`, and the app starts as usual.

## Deployment

Build with `npm run build` and publish `dist/` to any static host. The host needs to fall back to `index.html` for unknown paths, since routing happens in the browser.
