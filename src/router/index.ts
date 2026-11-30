import { nextTick } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import { isMoshmanUnlocked, recordVisitedPage } from '../state/progress';
import { recordPageAchievements } from '../state/achievements';

declare module 'vue-router' {
  interface RouteMeta {
    /** the tab title, before the site name */
    title?: string;
    /** the meta description */
    description?: string;
    /** a visually hidden <h1> (layouts/default.vue), for pages without a real one */
    heading?: string;
  }
}

const SITE_NAME = 'Josh Codes Things';
const DEFAULT_DESCRIPTION =
  'Portfolio of Joshua Martinez, a senior front end developer (Vue, React, TypeScript), built as a Mega Man X style game.';

const routes = [
  {
    path: '/',
    component: () => import('../pages/index.vue'),
    meta: { heading: 'Josh Codes Things: Joshua Martinez, Senior Front End Developer' }
  },
  {
    path: '/about-josh',
    component: () => import('../pages/about-josh.vue'),
    meta: {
      title: 'About Josh',
      description: 'Who Joshua Martinez is: how he got into front end development, what drives him, and the retro gamer behind it.',
      heading: 'About Josh'
    }
  },
  {
    path: '/art-gallery',
    component: () => import('../pages/art-gallery.vue'),
    meta: {
      title: 'Art Gallery',
      description: "A scrolling 3D gallery of Josh's AI-generated art.",
      heading: 'Art gallery'
    }
  },
  {
    path: '/juke-box',
    component: () => import('../pages/juke-box.vue'),
    meta: {
      title: 'Jukebox',
      description: "Josh's retro game lo-fi music videos, playable in a Mega Man style jukebox.",
      heading: 'Jukebox'
    }
  },
  {
    path: '/mystery',
    component: () => import('../pages/mystery.vue'),
    meta: { title: 'Mosh Man', heading: "Mosh Man's stage: Pong" }
  },
  {
    path: '/personal-projects',
    component: () => import('../pages/personal-projects.vue'),
    meta: {
      title: 'Personal Projects',
      description: 'Side projects by Joshua Martinez with live demos and source: Vue apps, dashboards and more.',
      heading: 'Personal projects'
    }
  },
  {
    path: '/stage-select',
    component: () => import('../pages/stage-select.vue'),
    meta: {
      title: 'Stage Select',
      description: "Pick a boss to explore Josh's work history, projects, art, music and bio.",
      heading: 'Stage select'
    }
  },
  {
    path: '/work-history',
    component: () => import('../pages/work-history.vue'),
    meta: {
      title: 'Work History',
      description: "Joshua Martinez's front end engineering roles and experience, year by year.",
      heading: 'Work history'
    }
  },
  {
    // has its own visible <h1>
    path: '/password',
    component: () => import('../pages/password.vue'),
    meta: { title: 'Password', description: 'Enter a password to unlock a hidden stage.' }
  },
  {
    // has its own visible <h1>
    path: '/options',
    component: () => import('../pages/options.vue'),
    meta: { title: 'Options', description: 'Trophies, contact links and the resume of Joshua Martinez.' }
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach((to) => {
  if (to.path === '/mystery' && !isMoshmanUnlocked()) {
    return '/stage-select';
  }
});

// index.html holds the home page's title and description; other pages swap in their own
const HOME_TITLE = document.title;
const descriptionTag = document.querySelector('meta[name="description"]');
// index.html's canonical points at the home page; without this every route would claim to be it
const canonicalTag = document.querySelector('link[rel="canonical"]');

router.afterEach((to, from) => {
  recordVisitedPage(to.path);
  recordPageAchievements(to.path);

  document.title = to.meta.title ? `${to.meta.title} | ${SITE_NAME}` : HOME_TITLE;
  descriptionTag?.setAttribute('content', to.meta.description ?? DEFAULT_DESCRIPTION);
  canonicalTag?.setAttribute('href', `https://joshcodesthings.com${to.path}`);

  // A SPA page change leaves focus on the old page's link. Move it to the new
  // page's <h1> so screen readers announce the page and keyboard users start
  // at the top. Skipped on first load and on query-only changes (Options tabs).
  if (from.matched.length && to.path !== from.path) {
    nextTick(() => {
      const heading = document.querySelector('h1');
      if (!heading) return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    });
  }
});

export default router;
