```text
     ██╗ ██████╗ ███████╗██╗  ██╗   ██████╗ ██████╗ ██████╗ ███████╗███████╗
     ██║██╔═══██╗██╔════╝██║  ██║  ██╔════╝██╔═══██╗██╔══██╗██╔════╝██╔════╝
     ██║██║   ██║███████╗███████║  ██║     ██║   ██║██║  ██║█████╗  ███████╗
██   ██║██║   ██║╚════██║██╔══██║  ██║     ██║   ██║██║  ██║██╔══╝  ╚════██║
╚█████╔╝╚██████╔╝███████║██║  ██║  ╚██████╗╚██████╔╝██████╔╝███████╗███████║
 ╚════╝  ╚═════╝ ╚══════╝╚═╝  ╚═╝   ╚═════╝ ╚═════╝ ╚═════╝ ╚══════╝╚══════╝

              ████████╗██╗  ██╗██╗███╗   ██╗ ██████╗ ███████╗
              ╚══██╔══╝██║  ██║██║████╗  ██║██╔════╝ ██╔════╝
                 ██║   ███████║██║██╔██╗ ██║██║  ███╗███████╗
                 ██║   ██╔══██║██║██║╚██╗██║██║   ██║╚════██║
                 ██║   ██║  ██║██║██║ ╚████║╚██████╔╝███████║
                 ╚═╝   ╚═╝  ╚═╝╚═╝╚═╝  ╚═══╝ ╚═════╝ ╚══════╝

                              ▶ PRESS START ◀
```

<p align="center">
  <b>The portfolio of Joshua Martinez, senior front end developer, built as a game instead of a website.</b>
  <br>
  <a href="https://joshcodesthings.com">joshcodesthings.com</a>
</p>

<p align="center">
  <a href="#press-start">Press Start</a> ·
  <a href="#the-story">The Story</a> ·
  <a href="#stage-select">Stage Select</a> ·
  <a href="#the-soundtrack">The Soundtrack</a> ·
  <a href="#secrets-and-trophies">Secrets</a> ·
  <a href="#under-the-hood">Under the Hood</a> ·
  <a href="#running-it-locally">Run It</a> ·
  <a href="#credits-and-thanks">Credits</a>
</p>

---

## Press Start

Most portfolios follow the same format: a hero banner, an about section, a grid of projects and a contact form at the bottom. I wanted mine to play like a video game instead. 🎮

You boot up on a title screen, pick a stage from a lineup of bosses, and every part of my portfolio lives inside one of those stages. There's a soundtrack, sound effects on just about everything, trophies to earn, a password screen and a hidden boss waiting at the end (who is surprisingly good at Pong 😅).

And yes, it is very clearly, very heavily inspired by Mega Man X. I'm not even going to try to hide it.

## The Story

This has been an on and off project for about four years. It's been built in the gaps between everything else life throws at you, set down for months at a time, and picked back up every time an idea wouldn't leave me alone.

For the last year I've used AI to help boost my productivity and finally get this thing over the finish line. After four years, I'm really grateful to be able to share the whole thing. ❤️

## Stage Select

```text
╔════════════════════════════════════════════════════════════════════╗
║                      S T A G E   S E L E C T                       ║
╠══════════════════════╦══════════════════════╦══════════════════════╣
║                      ║                      ║                      ║
║     HISTORY MAN      ║       ART GIRL       ║    REFLECTION MAN    ║
║    [work history]    ║    [art gallery]     ║     [about josh]     ║
║                      ║                      ║                      ║
╠══════════════════════╬══════════════════════╬══════════════════════╣
║                      ║                      ║                      ║
║   CONSTRUCTION MAN   ║      MEDIA MAN       ║      ? ? ? ? ?       ║
║ [personal projects]  ║      [jukebox]       ║   [access denied]    ║
║                      ║                      ║                      ║
╚══════════════════════╩══════════════════════╩══════════════════════╝
```

| Stage | Boss | What's inside |
| --- | --- | --- |
| Work History | History Man | My front end roles, year by year. Jump between years with the monitors. |
| Art Gallery | Art Girl | A scrolling 3D gallery of my AI-generated art. |
| About Josh | Reflection Man | Who I am and what drives me. Click him and he fires his staff. |
| Personal Projects | Construction Man | My side projects on a turning gear, with live demos and details. |
| Jukebox | Media Man | My retro game lo-fi music videos, in a Mega Man style jukebox. |
| ??? | Mosh Man | Locked. Clear the other five stages (or know the password) to find out. |

Outside the stages there's the title screen, a password screen and an Options menu (L and R switch tabs) with Config, Contact, my Resume and your Trophies.

## The Soundtrack

Every page has its own song, and I made every one of them from scratch. Most of them are revised versions of songs I made 10 to 15 years ago, dusted off and brought back to life for this. 🎵

Turn on Music in the welcome popup (or any time in Options > Config) for the full experience.

| Screen | Track |
| --- | --- |
| Title screen | Timmy Returns 2026 v2 |
| Stage Select | lessons of the mind |
| Work History | beautiful |
| Art Gallery | Theme of Nico Southey remix v3 |
| About Josh | Demons |
| Personal Projects | Jungle Rules v2 |
| Jukebox | Plays its own videos |
| ??? | smooth sailing |
| Password | Under the Q v2 |
| Options | what are my options |

## Secrets and Trophies

- **34 trophies** to earn, from bronze all the way up to a platinum for collecting every other one. They're saved in your browser (you can switch that off in Config).
- **A password screen**, old school style. And yes, the classic code works too 😉
- **Mosh Man** unlocks once you've visited all five stages. Then it's you against him at Pong, on easy, normal or hard.
- **Animations** can be switched off in Config, and the site follows your system's reduced motion setting.

## Under the Hood

- **Vue 3, TypeScript and Vite**, with vue-router (routes declared by hand in `src/router/index.ts`)
- **Hand-written CSS** for every animation: keyframes, transitions and 3D transforms. No animation or UI library.
- **Web Audio API** for the music and sound effects. Songs loop seamlessly and are all levelled to -23 LUFS so no page is louder than the next, and nothing downloads until you switch sound or music on.
- **No backend.** Progress, trophies and settings live in your browser's local storage.
- **Self-hosted fonts**, and a link preview for every page when it's shared (see below).
- **Vitest and ESLint**, hosted on **Netlify**.

### Project layout

```text
src/
  pages/          one component per route (stages, options, password, Pong)
  components/     grouped by the page they belong to; shared/ holds the retro UI kit
  router/         the route table and pages.ts (each page's title and description)
  state/          progress, trophies, settings, sound effects and music
  constants/      boss roster and gallery images
  data/           projects, work history and resume content
  styles/         breakpoints, the shared beam-in animation
public/
  music/          each page's song (.m4a)
  sfx/            sound effects
  fonts/          self-hosted Press Start 2P and Saira
                  plus images, sprites, demo videos and the sitemap
```

### Link previews

The build writes a copy of `index.html` for each page (`about-josh.html` and so on) with that page's title, description and URL in its `<head>`, from `src/router/pages.ts`. Links shared on LinkedIn, Slack and similar sites then preview the right page. Static hosts such as Netlify and GitHub Pages serve `/about-josh` from `about-josh.html`, and the app starts as usual.

## Running It Locally

```bash
npm install
npm run dev
```

The dev server runs at http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check the app and the Vite config |
| `npm run lint` | ESLint (correctness rules, not formatting) |
| `npm test` | Vitest |

Run the type check, lint and tests before pushing; there's no CI.

### Adding a song

Each page's song is listed in `MUSIC` in `src/state/sfx.ts`, and the comment above it has the exact steps: level the WAV master to -23 LUFS with ffmpeg, encode it to AAC with afconvert, and set its exact length so the loop is seamless. WAV masters are gitignored; only the `.m4a` files ship.

### Deployment

Netlify builds and deploys `main` on every push (`netlify.toml`). Any static host works: run `npm run build`, publish `dist/`, and fall back to `index.html` for unknown paths, since routing happens in the browser. Built assets and fonts are cached for a year (`public/_headers`).

## Credits and Thanks

- **Mega Man X** and everything Mega Man belong to **Capcom**. This site is a fan-made tribute and isn't affiliated with or endorsed by Capcom in any way.
- **The sound effects** come from Mega Man X and belong to Capcom. They're used here only as a non-commercial nod to the game that inspired all of this.
- If you own the rights to anything here and want it changed or taken down, please reach out on [LinkedIn](https://www.linkedin.com/in/joshualeemartinez) or through the Contact tab on the site, and I'll take care of it right away. No hard feelings at all. 🙏
- **Fonts:** [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) by CodeMan38 and [Saira](https://fonts.google.com/specimen/Saira) by Omnibus-Type, both under the SIL Open Font License.
- **The music** is all mine, made from scratch.

And to you, for actually playing through a portfolio: thank you ❤️

```text
╔══════════════════════════════════╗
║                                  ║
║      THANK YOU FOR PLAYING       ║
║                                  ║
║            CONTINUE?             ║
║         > YES      NO            ║
║                                  ║
╚══════════════════════════════════╝
```
