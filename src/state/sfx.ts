import { settings } from './settings';

// Mega Man X sound effects (public/sfx, AAC). Every sound follows a click or
// key press, except the Pong points and the Mosh Man unlock, which happen
// during play the visitor started.
const SOUNDS = {
  shot: '/sfx/shot.m4a', // Reflection Man fires (About)
  'beam-in': '/sfx/beam-in.m4a', // a character beams in (home, About, Mosh Man's stage)
  'charge-shot': '/sfx/charge-shot.m4a', // choosing a home menu option (Yosh's swing)
  charge: '/sfx/charge.m4a', // going to another page (Go!, footer and resume links), Pong's START/REMATCH
  'big-hit': '/sfx/big-hit.m4a', // the player scores in Pong
  hurt: '/sfx/hurt.m4a', // Mosh scores in Pong
  die: '/sfx/die.m4a', // the player loses Pong
  win: '/sfx/win.m4a', // the player wins Pong
  option: '/sfx/option.m4a', // changing a setting: Pong's difficulty, the Config switches and volume, mute
  upgrade: '/sfx/upgrade.m4a', // the password works / Mosh Man unlocks / the home title's gold X sets
  back: '/sfx/back.m4a', // Back buttons
  cursor: '/sfx/cursor.m4a', // moving through menus: Prev/Next, tabs
  beep: '/sfx/beep.m4a', // the project wheel, Pong paddle hits, jukebox tracks, history markers, stage select's Select
  letter: '/sfx/letter.m4a', // changing a password cell
  reset: '/sfx/reset.m4a', // the password's RESET
  denied: '/sfx/denied.m4a' // a wrong password
} as const;

export type Sound = keyof typeof SOUNDS;

// The same sound again this soon plays once: a double click, or the password
// unlock that's also the Mosh Man unlock.
const REPEAT_MS = 120;

const sources = new Map<Sound, HTMLAudioElement>();
const lastPlayed = new Map<Sound, number>();

export const playSfx = (name: Sound) => {
  if (!settings.value.sound || !settings.value.sfxVolume) return;
  const now = performance.now();
  if (now - (lastPlayed.get(name) ?? -Infinity) < REPEAT_MS) return;
  lastPlayed.set(name, now);

  let source = sources.get(name);
  if (!source) {
    source = new Audio(SOUNDS[name]);
    sources.set(name, source);
  }
  // a fresh copy each time, so quick repeats overlap instead of cutting off
  const audio = source.cloneNode() as HTMLAudioElement;
  audio.volume = settings.value.sfxVolume / 100;
  try {
    // blocked (no interaction yet) or no audio support: stay silent
    void audio.play()?.catch(() => {});
  } catch {
    // ponytail: no audio, no sound
  }
};
