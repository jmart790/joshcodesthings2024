// Counts page views for the /analyze page (netlify/functions/track.mts).
// Live site only. A browser that has opened /analyze with the key isn't
// counted, so your own visits stay out of the numbers. Nothing is stored
// about the visitor here beyond a random id for this tab's visit.

export const ANALYZE_KEY = 'jct-analyze-key';
const VISIT_KEY = 'jct-visit';

const referrerHost = () => {
  try {
    const host = new URL(document.referrer).hostname.replace(/^www\./, '');
    return host === location.hostname.replace(/^www\./, '') ? '' : host;
  } catch {
    return '';
  }
};

export const trackView = (page: string) => {
  if (!import.meta.env.PROD || page === '/analyze' || localStorage.getItem(ANALYZE_KEY)) return;
  let visit = sessionStorage.getItem(VISIT_KEY);
  const first = !visit;
  if (!visit) {
    visit = Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem(VISIT_KEY, visit);
  }
  // a link you share can say where it was posted: joshcodesthings.com/?ref=resume
  const params = new URLSearchParams(location.search);
  const ref = first ? (params.get('ref') ?? params.get('utm_source') ?? '') : '';
  navigator.sendBeacon(
    '/api/track',
    JSON.stringify({ page, visit, first, ref, referrer: first ? referrerHost() : '', touch: navigator.maxTouchPoints })
  );
};
