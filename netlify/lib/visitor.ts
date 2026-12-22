// Shared by the functions (netlify/functions only holds functions themselves).
// Turns a request's user agent into what the analytics page shows. Plain
// regex on purpose: the handful of browsers and apps people actually use.

export type Visitor = { device: string; browser: string; os: string };

const BROWSERS: [RegExp, string][] = [
  // in-app browsers first: links shared on social open in these
  [/LinkedInApp/i, 'LinkedIn app'],
  [/FBAN|FBAV|FB_IAB/, 'Facebook app'],
  [/Instagram/, 'Instagram app'],
  [/Barcelona/, 'Threads app'],
  [/Twitter/i, 'X app'],
  [/Edg(e|A|iOS)?\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/SamsungBrowser/, 'Samsung Internet'],
  [/FxiOS|Firefox/, 'Firefox'],
  [/CriOS|Chrome|Chromium/, 'Chrome'],
  [/Safari/, 'Safari']
];

const SYSTEMS: [RegExp, string][] = [
  [/iPhone|iPod/, 'iOS'],
  [/iPad/, 'iPadOS'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/CrOS/, 'ChromeOS'],
  [/Mac OS X|Macintosh/, 'macOS'],
  [/Linux/, 'Linux']
];

const match = (ua: string, list: [RegExp, string][]) => list.find(([re]) => re.test(ua))?.[1] ?? 'Other';

/** touch: navigator.maxTouchPoints, sent by the page (an iPad says it's a Mac) */
export const visitorFrom = (ua: string, touch = 0): Visitor => {
  let os = match(ua, SYSTEMS);
  if (os === 'macOS' && touch > 1) os = 'iPadOS';
  const tablet = os === 'iPadOS' || /Tablet/i.test(ua) || (os === 'Android' && !/Mobile/.test(ua));
  const device = tablet ? 'Tablet' : /Mobi|iPhone|iPod|Android/.test(ua) ? 'Mobile' : 'Desktop';
  return { device, browser: match(ua, BROWSERS), os };
};

export const isBot = (ua: string) => !ua || /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor/i.test(ua);

const SOURCES: [RegExp, string][] = [
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'LinkedIn'],
  [/(^|\.)google\./, 'Google'],
  [/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'X'],
  [/(^|\.)threads\.(net|com)$/, 'Threads'],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'Facebook'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'],
  [/(^|\.)reddit\.com$/, 'Reddit'],
  [/(^|\.)github\.com$/, 'GitHub'],
  [/(^|\.)bing\.com$/, 'Bing'],
  [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'],
  [/(^|\.)(chatgpt\.com|openai\.com)$/, 'ChatGPT'],
  [/(^|\.)claude\.ai$/, 'Claude']
];

/**
 * Where a visit came from: a ?ref= tag on a shared link wins as written,
 * else the referring site by name (or its address). In-app browsers often
 * hide the referrer, so the app itself is the next best answer.
 */
export const sourceFrom = (ref: string, referrer: string, browser: string) => {
  if (ref) return ref;
  if (referrer) return SOURCES.find(([re]) => re.test(referrer))?.[1] ?? referrer;
  return browser.endsWith(' app') ? browser.replace(/ app$/, '') : '';
};
