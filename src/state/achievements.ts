import { ref, watch } from 'vue';
import { hasVisitedAllMoshmanPages, moshmanUnlocked } from './progress';
import { playSfx } from './sfx';
import { lessMotion, settings } from './settings';

// Trophies, PlayStation style: each unlocks the first time the visitor does
// something, pops a toast (AchievementToast.vue) and is remembered in
// localStorage. Platinum unlocks once every other trophy has.

export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum';

export const ACHIEVEMENTS = [
  // exploring
  { id: 'press-start', tier: 'bronze', title: 'Press Start', description: 'Boot up the site.' },
  { id: 'stage-select', tier: 'bronze', title: 'Choose Your Stage', description: 'Reach the stage select screen.' },
  { id: 'work-history', tier: 'bronze', title: 'History Lesson', description: "Visit History Man's stage." },
  { id: 'art-gallery', tier: 'bronze', title: 'Art Appreciation', description: "Visit Art Girl's gallery." },
  { id: 'about-josh', tier: 'bronze', title: 'Mirror, Mirror', description: "Visit Reflection Man's stage." },
  { id: 'personal-projects', tier: 'bronze', title: 'Under Construction', description: "Visit Construction Man's stage." },
  { id: 'juke-box', tier: 'bronze', title: 'Now Playing', description: "Visit Media Man's jukebox." },
  { id: 'password-screen', tier: 'bronze', title: 'Password?', description: 'Find the password screen.' },
  { id: 'boss-rush', tier: 'silver', title: 'Boss Rush', description: 'Visit all five boss stages.' },
  { id: 'pause-menu', tier: 'bronze', title: 'Pause Menu', description: 'Open the options screen.' },
  // secrets
  { id: 'secret-level', tier: 'gold', title: 'Secret Level', description: "Unlock Mosh Man's stage." },
  { id: 'cheat-code', tier: 'gold', title: 'Cheat Code', description: 'Enter the secret password.' },
  { id: 'access-denied', tier: 'bronze', title: 'Access Denied', description: 'Enter a wrong password.' },
  { id: 'old-school', tier: 'silver', title: 'Old School', description: 'Enter the classic code on your keyboard.' },
  { id: 'mosh-pit', tier: 'bronze', title: 'Into the Mosh Pit', description: "Enter Mosh Man's stage." },
  // pong
  { id: 'first-blood', tier: 'bronze', title: 'First Blood', description: 'Score a point on Mosh.' },
  { id: 'pong-win', tier: 'gold', title: 'Pong Champion', description: 'Beat Mosh at Pong.' },
  { id: 'pong-lose', tier: 'bronze', title: 'Game Over', description: 'Lose a game of Pong.' },
  { id: 'pong-draw', tier: 'bronze', title: 'Time Over', description: 'Run out the clock on a tie.' },
  { id: 'pong-hard', tier: 'gold', title: 'Maverick Hunter', description: 'Beat Mosh on hard.' },
  { id: 'pong-flawless', tier: 'gold', title: 'Flawless Victory', description: 'Win without giving up a point.' },
  { id: 'pong-rally', tier: 'silver', title: 'Rally Master', description: 'Return the ball 10 times in one rally.' },
  // pages
  { id: 'full-resume', tier: 'silver', title: 'Full Resume', description: "Reach the end of Josh's work history." },
  { id: 'time-traveler', tier: 'bronze', title: 'Time Traveler', description: 'Jump to a year with the monitors.' },
  { id: 'up-close', tier: 'bronze', title: 'Up Close', description: 'Open a piece of art in the viewer.' },
  { id: 'curator', tier: 'silver', title: 'Curator', description: 'Walk to the end of the gallery.' },
  { id: 'request-line', tier: 'bronze', title: 'Request Line', description: 'Pick a track from the playlist.' },
  { id: 'drop-the-beat', tier: 'bronze', title: 'Drop the Beat', description: 'Start the music on the jukebox.' },
  { id: 'next-track', tier: 'bronze', title: 'Next Track', description: 'Skip a track on the jukebox.' },
  { id: 'light-show', tier: 'bronze', title: 'Light Show', description: 'Make Reflection Man fire his staff 5 times.' },
  { id: 'project-manager', tier: 'silver', title: 'Project Manager', description: 'Browse every personal project.' },
  { id: 'say-hello', tier: 'bronze', title: 'Say Hello', description: 'Open one of the contact links.' },
  { id: 'hire-me', tier: 'gold', title: 'Team Up', description: "Download Josh's resume." },
  // all of the above
  { id: 'platinum', tier: 'platinum', title: 'Mega Collector', description: 'Unlock every other trophy.' }
] as const satisfies readonly { id: string; tier: Tier; title: string; description: string }[];

export type Achievement = (typeof ACHIEVEMENTS)[number];
export type AchievementId = Achievement['id'];

const STORAGE_KEY = 'jct-achievements';

// id -> when it unlocked (ISO date). Saved only while Options > Config's
// "Save trophies" is on; turning it off clears what's saved (this visit keeps
// its trophies), turning it on saves them again.
const save = () => {
  try {
    if (settings.value.saveTrophies) localStorage.setItem(STORAGE_KEY, JSON.stringify(unlocked.value));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage blocked: trophies still work for this visit
  }
};

const read = (): Partial<Record<AchievementId, string>> => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
  } catch {
    return {};
  }
};

export const unlocked = ref(read());
watch(() => settings.value.saveTrophies, save);

/** toasts waiting to show, oldest first (AchievementToast.vue shows and removes them) */
export const toastQueue = ref<Achievement[]>([]);

// Every page opens with an animated intro, so toasts hold for a moment after
// each navigation (router.afterEach) and then show; nothing is lost. With
// animations off there's no intro to wait for.
const INTRO_MS = 3000;
// held from the start: the first page's intro (its navigation sets the timer)
export const toastsHeld = ref(true);
let holdTimer = 0;
/** hold toasts until holdToastsForIntro (the home page's welcome popup) */
export const holdToasts = () => {
  clearTimeout(holdTimer);
  toastsHeld.value = true;
};
export const holdToastsForIntro = () => {
  toastsHeld.value = true;
  clearTimeout(holdTimer);
  holdTimer = window.setTimeout(() => (toastsHeld.value = false), lessMotion() ? 0 : INTRO_MS);
};

export const unlock = (id: AchievementId) => {
  if (unlocked.value[id]) return;
  unlocked.value = { ...unlocked.value, [id]: new Date().toISOString() };
  save();
  toastQueue.value = [...toastQueue.value, ACHIEVEMENTS.find((a) => a.id === id)!];

  if (ACHIEVEMENTS.every((a) => a.id === 'platinum' || unlocked.value[a.id])) unlock('platinum');
};

// stage-select unlocks once its longer intro finishes (stage-select.vue)
const PAGE_ACHIEVEMENTS: Record<string, AchievementId> = {
  '/': 'press-start',
  '/work-history': 'work-history',
  '/art-gallery': 'art-gallery',
  '/about-josh': 'about-josh',
  '/personal-projects': 'personal-projects',
  '/juke-box': 'juke-box',
  '/password': 'password-screen',
  '/options': 'pause-menu',
  '/mystery': 'mosh-pit'
};

/** router.afterEach: call after progress.recordVisitedPage */
export const recordPageAchievements = (path: string) => {
  holdToastsForIntro();
  const id = PAGE_ACHIEVEMENTS[path];
  if (id) unlock(id);
  if (hasVisitedAllMoshmanPages.value) unlock('boss-rush');
};

// both ways in (all five stages, or the password) count
watch(moshmanUnlocked, (isUnlocked) => isUnlocked && unlock('secret-level'), { immediate: true });
// and the power-up sound as it happens (not on load when it's already open)
watch(moshmanUnlocked, (isUnlocked) => isUnlocked && playSfx('upgrade'));

// the classic code, typed anywhere
const CLASSIC_CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let typed: string[] = [];
export const trackClassicCode = (key: string) => {
  typed = [...typed, key.length === 1 ? key.toLowerCase() : key].slice(-CLASSIC_CODE.length);
  if (typed.join() === CLASSIC_CODE.join()) unlock('old-school');
};
