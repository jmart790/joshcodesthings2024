import { nextTick } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import { isMoshmanUnlocked, recordVisitedPage } from '../state/progress';
import { recordPageAchievements } from '../state/achievements';
import { playedWithin } from '../state/sfx';
import { trackView } from '../state/analytics';
import { settings } from '../state/settings';
import { DEFAULT_DESCRIPTION, PAGES, SITE_URL, pageTitle, type PageMeta } from './pages';

// route.meta carries a page's PageMeta (module augmentation: the empty
// interface is the point)
declare module 'vue-router' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface RouteMeta extends PageMeta {}
}

// titles, descriptions and hidden headings live in pages.ts (the build uses them too)
const routes = [
  { path: '/', component: () => import('../pages/index.vue'), meta: PAGES['/'] },
  { path: '/about-josh', component: () => import('../pages/about-josh.vue'), meta: PAGES['/about-josh'] },
  { path: '/art-gallery', component: () => import('../pages/art-gallery.vue'), meta: PAGES['/art-gallery'] },
  { path: '/juke-box', component: () => import('../pages/juke-box.vue'), meta: PAGES['/juke-box'] },
  { path: '/mystery', component: () => import('../pages/mystery.vue'), meta: PAGES['/mystery'] },
  { path: '/personal-projects', component: () => import('../pages/personal-projects.vue'), meta: PAGES['/personal-projects'] },
  { path: '/stage-select', component: () => import('../pages/stage-select.vue'), meta: PAGES['/stage-select'] },
  { path: '/work-history', component: () => import('../pages/work-history.vue'), meta: PAGES['/work-history'] },
  { path: '/password', component: () => import('../pages/password.vue'), meta: PAGES['/password'] },
  { path: '/options', component: () => import('../pages/options.vue'), meta: PAGES['/options'] },
  // the page view counts, behind a key; not in PAGES, so no link preview or sitemap entry
  { path: '/analyze', component: () => import('../pages/analyze.vue'), meta: { title: 'Analyze' } },
  // any other address (a typo, an old link) goes home
  { path: '/:pathMatch(.*)*', redirect: '/' }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

// After a deploy, a tab opened before it still asks for the old build's page
// chunks, which no longer exist (Netlify answers with index.html), so the
// page change fails and the old page stays put. Load the page fresh instead,
// once per page so a truly broken chunk can't reload forever.
router.onError((error, to) => {
  const stale = /dynamically imported module|Importing a module script failed|MIME type/i.test(error?.message ?? '');
  if (!stale || sessionStorage.getItem('jct-reloaded') === to.fullPath) return;
  sessionStorage.setItem('jct-reloaded', to.fullPath);
  location.assign(to.fullPath);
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

// Whether the latest page change went back: the browser's Back (the entry it
// lands on remembers the page just left as its forward) or a Back button (its
// sound just played). The first page of a load never counts.
let wentBack = false;
export const arrivedBack = () => wentBack;

router.afterEach((to, from) => {
  wentBack = from.matched.length > 0 && (history.state?.forward === from.fullPath || playedWithin('back', 1500));
  // the welcome popup only greets a load that starts on the home page
  if (to.path !== '/') settings.value.welcomed = true;
  recordVisitedPage(to.path);
  recordPageAchievements(to.path);
  // a query-only change (the Options tabs) isn't a new page view; the first
  // page of a load always is (its "from" is a placeholder at '/')
  if (!from.matched.length || to.path !== from.path) trackView(to.path);

  document.title = pageTitle(to.meta) ?? HOME_TITLE;
  descriptionTag?.setAttribute('content', to.meta.description ?? DEFAULT_DESCRIPTION);
  canonicalTag?.setAttribute('href', `${SITE_URL}${to.path}`);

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
