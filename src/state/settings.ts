import { ref, watch, watchEffect } from 'vue';

// The visitor's choices, from the home page's welcome popup
// (WelcomeDialog.vue) and Options > Config. Saved in localStorage.
const STORAGE_KEY = 'jct-settings';

export type Settings = {
  /** sound effects on */
  sound: boolean;
  /** page music on */
  music: boolean;
  /** intros and motion on (off acts like the system's reduced motion) */
  animations: boolean;
  /** sound effects volume, 0-100 */
  sfxVolume: number;
  /** page music volume, 0-100 */
  musicVolume: number;
  /** keep trophies in this browser between visits (achievements.ts) */
  saveTrophies: boolean;
  /** the welcome popup has been answered on this page load. Never restored:
   * every load of the site asks again, on the first visit to the home page. */
  welcomed: boolean;
};

const systemPrefersLessMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

// A first visit starts silent: the visitor turns music and sound on in the
// welcome popup (or the corner toggle), and the choice is kept for next time.
export const defaultSettings = (): Settings => ({
  sound: false,
  music: false,
  animations: !systemPrefersLessMotion(),
  sfxVolume: 30,
  musicVolume: 60,
  saveTrophies: true,
  welcomed: false
});

const read = (): Settings => {
  const settings = defaultSettings();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    if (typeof saved.sound === 'boolean') settings.sound = saved.sound;
    if (typeof saved.music === 'boolean') settings.music = saved.music;
    if (typeof saved.animations === 'boolean') settings.animations = saved.animations;
    if (typeof saved.sfxVolume === 'number') settings.sfxVolume = Math.min(100, Math.max(0, saved.sfxVolume));
    if (typeof saved.musicVolume === 'number') settings.musicVolume = Math.min(100, Math.max(0, saved.musicVolume));
    if (typeof saved.saveTrophies === 'boolean') settings.saveTrophies = saved.saveTrophies;
  } catch {
    // corrupt or blocked storage: the defaults
  }
  return settings;
};

export const settings = ref<Settings>(read());

watch(
  settings,
  (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // storage blocked: the choices still hold for this visit
    }
  },
  { deep: true }
);

// Animations off: <html class="no-motion">, which App.vue's global rule and
// the components' own opt-outs key off.
watchEffect(() => document.documentElement.classList.toggle('no-motion', !settings.value.animations));

/** for JS-driven motion (typewriter, scramble text, the stage select spin) */
export const lessMotion = () => !settings.value.animations;
