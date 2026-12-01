// Each page's tab title, description and hidden heading. Plain data (no
// components), so both the router (index.ts) and the build (vite.config.ts)
// read it: the build writes a copy of index.html per page with these in its
// <head>, so links shared on LinkedIn, Slack and the like preview the right
// page (those bots don't run the app's JavaScript).

export const SITE_URL = 'https://joshcodesthings.com';
export const SITE_NAME = 'Josh Codes Things';
export const DEFAULT_DESCRIPTION =
  'Portfolio of Joshua Martinez, a senior front end developer (Vue, React, TypeScript), built as a Mega Man X style game.';

export type PageMeta = {
  /** the tab title, before the site name (the home page keeps index.html's) */
  title?: string;
  /** the meta description (defaults to DEFAULT_DESCRIPTION) */
  description?: string;
  /** a visually hidden <h1> (layouts/default.vue), for pages without a real one */
  heading?: string;
};

export const PAGES = {
  '/': { heading: 'Josh Codes Things: Joshua Martinez, Senior Front End Developer' },
  '/about-josh': {
    title: 'About Josh',
    description: 'Who Joshua Martinez is: how he got into front end development, what drives him, and the retro gamer behind it.',
    heading: 'About Josh'
  },
  '/art-gallery': {
    title: 'Art Gallery',
    description: "A scrolling 3D gallery of Josh's AI-generated art.",
    heading: 'Art gallery'
  },
  '/juke-box': {
    title: 'Jukebox',
    description: "Josh's retro game lo-fi music videos, playable in a Mega Man style jukebox.",
    heading: 'Jukebox'
  },
  '/mystery': { title: 'Mosh Man', heading: "Mosh Man's stage: Pong" },
  '/personal-projects': {
    title: 'Personal Projects',
    description: 'Side projects by Joshua Martinez with live demos and source: Vue apps, dashboards and more.',
    heading: 'Personal projects'
  },
  '/stage-select': {
    title: 'Stage Select',
    description: "Pick a boss to explore Josh's work history, projects, art, music and bio.",
    heading: 'Stage select'
  },
  '/work-history': {
    title: 'Work History',
    description: "Joshua Martinez's front end engineering roles and experience, year by year.",
    heading: 'Work history'
  },
  // these two have their own visible <h1>
  '/password': { title: 'Password', description: 'Enter a password to unlock a hidden stage.' },
  '/options': { title: 'Options', description: 'Trophies, contact links and the resume of Joshua Martinez.' }
} satisfies Record<string, PageMeta>;

export type PagePath = keyof typeof PAGES;

export const pageTitle = (meta: PageMeta) => (meta.title ? `${meta.title} | ${SITE_NAME}` : undefined);

const escapeAttr = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** index.html with one page's title, description and URLs in its <head> */
export const pageHtml = (html: string, path: string, meta: PageMeta) => {
  const title = escapeAttr(pageTitle(meta) ?? SITE_NAME);
  const description = escapeAttr(meta.description ?? DEFAULT_DESCRIPTION);
  const url = `${SITE_URL}${path}`;
  const swaps: [RegExp, string][] = [
    [/<title>[^<]*<\/title>/, `<title>${title}</title>`],
    [/(name="description"\s+content=")[^"]*/, `$1${description}`],
    [/(rel="canonical"\s+href=")[^"]*/, `$1${url}`],
    [/(property="og:url"\s+content=")[^"]*/, `$1${url}`],
    [/(property="og:title"\s+content=")[^"]*/, `$1${title}`],
    [/(property="og:description"\s+content=")[^"]*/, `$1${description}`],
    [/(name="twitter:title"\s+content=")[^"]*/, `$1${title}`],
    [/(name="twitter:description"\s+content=")[^"]*/, `$1${description}`]
  ];
  return swaps.reduce((out, [pattern, value]) => {
    // fail the build rather than ship a page that quietly kept the home page's tags
    if (!pattern.test(out)) throw new Error(`index.html has no match for ${pattern}`);
    return out.replace(pattern, value);
  }, html);
};
